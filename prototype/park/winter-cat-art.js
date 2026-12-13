// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// Original game-resolution pixel plates. At runtime they are blitted as
// integer colour runs, not anti-aliased vectors; no matte or baked backdrop.
(function () {
  const P = {
    ink: '#101322', low: '#181d30', dark: '#21283c', fur: '#2c354d',
    mid: '#39455d', rim: '#4e5d73', silk: '#69788a', eye: '#ffbd36',
    eyeLight: '#fff1a3', eyeShade: '#a95e33', nose: '#946778', ear: '#865570',
    fang: '#e4cc9c'
  };
  const minX = -33, maxX = 30, minY = -41, maxY = 1;
  const motions = [5, 3, 1, -1, -3, -5, -1, 4];
  const lifts = [0, 0, 0, 0, 0, 1, 6, 4];
  const sway = [0, 1, 2, 1, 0, -1, -2, -1];

  function plate() {
    const grid = Array.from({length: maxY-minY+1}, () => Array(maxX-minX+1).fill(null));
    const pixel = (x,y,color) => {
      if (x>=minX && x<=maxX && y>=minY && y<=maxY) grid[y-minY][x-minX]=color;
    };
    function poly(color, vertices) {
      let low=Math.max(minY,Math.floor(Math.min(...vertices.map(v=>v[1]))));
      let high=Math.min(maxY,Math.ceil(Math.max(...vertices.map(v=>v[1]))));
      for (let y=low; y<=high; y++) {
        const edges=[];
        for (let i=0,j=vertices.length-1; i<vertices.length; j=i++) {
          const [a,b]=vertices[j], [c,d]=vertices[i];
          if ((b>y+.5)!==(d>y+.5)) edges.push(a+(y+.5-b)*(c-a)/(d-b));
        }
        edges.sort((a,b)=>a-b);
        for (let i=0;i+1<edges.length;i+=2)
          for(let x=Math.ceil(edges[i]-.5);x<edges[i+1]-.5;x++) pixel(x,y,color);
      }
    }
    function line(color, points, radius=0) {
      for(let i=1;i<points.length;i++){
        let [x,y]=points[i-1]; const [a,b]=points[i];
        const dx=Math.abs(a-x),dy=-Math.abs(b-y),sx=a>x?1:-1,sy=b>y?1:-1;
        for(let err=dx+dy;;){
          for(let u=-radius;u<=radius;u++)for(let v=-radius;v<=radius;v++)
            if(Math.abs(u)+Math.abs(v)<=radius+1)pixel(x+u,y+v,color);
          if(x===a&&y===b)break;
          const e=2*err;
          if(e>=dy){err+=dy;x+=sx;}
          if(e<=dx){err+=dx;y+=sy;}
        }
      }
    }
    function seal(){
      const runs=[];
      for(let row=0;row<grid.length;row++)for(let x=0;x<grid[row].length;){
        const color=grid[row][x];let end=x+1;
        while(end<grid[row].length&&grid[row][end]===color)end++;
        if(color)runs.push([x+minX,row+minY,end-x,P[color]]);
        x=end;
      }
      return runs;
    }
    return {pixel,poly,line,seal};
  }

  function side(frame) {
    const art=plate(),{pixel,poly,line}=art;
    const beat=frame<0?0:frame;
    const bob=frame<0?0:[0,0,1,1,0,0,1,1][beat];
    const p=(c,coords,x=0,y=0)=>poly(c,coords.map(([a,b])=>[a+x,b+y+bob]));
    // The raised tail is rooted behind the hips. Its ink layer is thicker
    // around the crook; sparse highlights preserve the shaggy silhouette.
    const wag=frame<0?0:sway[beat];
    const t=[[-14,-20],[-19,-21],[-23,-26],[-25,-32],[-25-wag,-36],[-23-wag,-38],[-21-wag,-37],[-20-wag,-35]];
    line('ink',t,2);
    line('dark',t.slice(1),1);
    line('rim',t.slice(2,6).map(([x,y])=>[x-1,y]),0);
    for(const [x,y] of [[-24,-32],[-22,-26],[-20,-23]]) pixel(x-1,y-1,'mid');

    function leg(x,y,order,front,near){
      const k=(beat+order)%8;
      const g=frame<0?0:motions[k], lift=frame<0?0:lifts[k];
      const foot=[x+g,-lift-(near?0:2)], ankle=[x+Math.round(g*.7)-(front?0:1),foot[1]-4];
      const elbow=[x+(front?-2:3)+Math.round(g*.5),-9+bob];
      const top=[x,y+bob];
      poly('ink',[[top[0]-4,top[1]], [top[0]+4,top[1]-1],[elbow[0]+3,elbow[1]],
        [ankle[0]+2,ankle[1]],[foot[0]+4,foot[1]-2],[foot[0]+4,foot[1]+1],
        [foot[0]-3,foot[1]+1],[ankle[0]-2,ankle[1]+1],[elbow[0]-3,elbow[1]]]);
      line(near?'fur':'dark',[top,elbow,ankle],1);
      line(near?'mid':'low',[[foot[0]-1,foot[1]-1],[foot[0]+2,foot[1]-1]]);
      if(near) line('rim',[[elbow[0],elbow[1]],[ankle[0],ankle[1]+1]]);
    }
    leg(-10,-19,3,false,false);leg(8,-18,6,true,false);
    // Overlapping colour clusters describe the haunch, uphill back, belly
    // and shoulder; tuft points break the contour rather than noise dots.
    p('ink',[[-18,-22],[-15,-26],[-12,-27],[-10,-29],[-8,-28],[-5,-31],[-2,-30],[0,-32],[3,-31],[7,-28],[10,-28],[14,-24],[15,-17],[11,-13],[6,-14],[3,-12],[-1,-14],[-4,-12],[-8,-13],[-12,-10],[-16,-14],[-19,-17]]);
    p('dark',[[-17,-21],[-14,-25],[-9,-27],[-5,-29],[1,-30],[5,-28],[10,-26],[13,-21],[12,-16],[8,-15],[5,-16],[1,-14],[-3,-15],[-8,-15],[-12,-12],[-16,-15]]);
    p('fur',[[-16,-21],[-13,-25],[-9,-26],[-6,-28],[0,-29],[5,-27],[10,-24],[8,-23],[8,-20],[5,-21],[2,-19],[-3,-20],[-5,-18],[-9,-19],[-11,-16],[-14,-16]]);
    p('mid',[[-15,-21],[-13,-24],[-10,-25],[-7,-27],[-4,-27],[0,-29],[4,-27],[6,-26],[1,-27],[-3,-25],[-7,-25],[-10,-22],[-13,-22],[-14,-20]]);
    for(const [x,y] of [[-14,-23],[-10,-25],[-7,-26],[-3,-27],[0,-28],[2,-27],[6,-26]])
      pixel(x,y+bob,'rim');
    p('mid',[[8,-24],[12,-22],[13,-19],[11,-17],[12,-19],[10,-19],[8,-17],[9,-20],[6,-20]]);
    p('low',[[-9,-17],[-4,-19],[1,-18],[5,-19],[4,-16],[0,-15],[-4,-15],[-7,-14]]);
    leg(-13,-17,7,false,true);leg(11,-17,2,true,true);
    p('mid',[[-16,-19],[-13,-21],[-10,-19],[-10,-16],[-13,-14],[-15,-15],[-14,-17],[-16,-16]]);
    p('rim',[[-15,-19],[-13,-20],[-11,-19],[-13,-18]]);

    const headBob=frame<0?0:([0,0,1,1,0,0,1,1][(beat+2)%8]);
    const h=(c,coords)=>poly(c,coords.map(([a,b])=>[a,b+headBob]));
    h('ink',[[10,-27],[11,-33],[12,-35],[16,-30],[19,-29],[22,-33],[24,-34],[24,-27],[26,-24],[26,-22],[28,-20],[27,-17],[24,-15],[21,-14],[18,-12],[14,-14],[12,-13],[12,-17],[8,-17],[10,-20],[8,-21]]);
    h('dark',[[11,-25],[13,-29],[12,-33],[16,-29],[19,-28],[23,-32],[23,-26],[25,-24],[24,-22],[27,-20],[25,-17],[22,-16],[19,-14],[16,-15],[13,-16],[11,-18],[13,-20],[10,-20]]);
    h('ear',[[13,-31],[16,-28],[14,-28]]);
    h('mid',[[20,-27],[23,-31],[22,-27],[22,-25]]);
    h('fur',[[11,-25],[15,-28],[19,-27],[22,-26],[24,-24],[21,-24],[19,-22],[16,-22],[13,-20],[11,-20],[13,-22]]);
    h('rim',[[14,-26],[16,-27],[19,-26],[21,-25],[18,-25],[16,-24],[14,-24]]);
    h('low',[[16,-23],[20,-25],[24,-24],[24,-22],[22,-20],[19,-20],[16,-21]]);
    h('eyeShade',[[17,-23],[20,-24],[24,-23],[22,-21],[19,-21]]);
    h('eye',[[18,-23],[23,-23],[22,-21],[19,-21]]);
    pixel(20,-23+headBob,'eyeLight');pixel(21,-23+headBob,'ink');pixel(21,-22+headBob,'ink');
    h('mid',[[19,-20],[22,-21],[26,-21],[26,-19],[24,-18],[22,-17],[19,-18],[17,-18]]);
    pixel(26,-20+headBob,'nose');
    line('ink',[[21,-17+headBob],[24,-17+headBob],[26,-18+headBob]]);
    // A warm glint, whiskers and a little reflected snow on the jaw.
    line('rim',[[23,-18+headBob],[28,-17+headBob],[29,-16+headBob]]);
    line('mid',[[22,-16+headBob],[26,-14+headBob]]);
    line('fur',[[16,-15+headBob],[19,-13+headBob],[22,-15+headBob]]);
    line('eye',[[18,-23+headBob],[22,-23+headBob],[21,-21+headBob],[19,-21+headBob]]);
    line('ink',[[21,-23+headBob],[21,-21+headBob]]);
    pixel(20,-23+headBob,'eyeLight');
    pixel(24,-17+headBob,'fang');pixel(17,-19+headBob,'rim');pixel(18,-18+headBob,'silk');
    return art.seal();
  }

  function endView(frame, back) {
    const {pixel,poly,line,seal}=plate();
    const f=frame<0?0:frame;
    const bob=frame<0?0:[0,1,1,0,0,1,1,0][f];
    const w=frame<0?0:sway[f];
    const p=(c,a)=>poly(c,a.map(([x,y])=>[x,y+bob]));
    const tail=[[2,-22],[6,-26],[7,-31],[6+w,-36],[5+w,-39],[3+w,-40],[1+w,-38]];
    if(!back){line('ink',tail,2);line('dark',tail.slice(1),1);line('rim',tail.slice(3).map(([x,y])=>[x+1,y]));}
    function paw(x,phase,far){
      const k=(f+phase)%8;
      const lift=frame<0?0:lifts[k], du=frame<0?0:Math.floor(motions[k]/2);
      const y=-lift-(far?3:0);
      poly('ink',[[x-3,-17+bob],[x+3,-17+bob],[x+du+2,y-5],[x+du+4,y-2],[x+du+3,y+1],[x+du-3,y+1],[x+du-4,y-2]]);
      line(far?'dark':'fur',[[x,-13+bob],[x+du,y-2]],1);
      line('mid',[[x+du-1,y-1],[x+du+1,y-1]]);
      if(!far)pixel(x+du,y-2,'rim');
    }
    paw(-5,3,true);paw(5,6,true);
    p('ink',[[-2,-32],[4,-32],[8,-29],[11,-24],[11,-19],[13,-13],[10,-14],[9,-10],[6,-9],[4,-11],[0,-11],[-4,-10],[-7,-9],[-10,-12],[-12,-13],[-10,-17],[-12,-19],[-10,-25],[-8,-29]]);
    p('dark',[[-3,-31],[3,-31],[7,-28],[10,-24],[9,-20],[11,-15],[8,-15],[7,-11],[3,-12],[-1,-12],[-4,-11],[-8,-12],[-9,-17],[-10,-21],[-8,-27]]);
    p('fur',[[-3,-30],[2,-30],[6,-27],[8,-24],[6,-23],[10,-19],[8,-19],[7,-15],[4,-17],[2,-13],[-1,-16],[-4,-14],[-6,-16],[-8,-15],[-7,-19],[-9,-19],[-8,-24],[-6,-27]]);
    p('mid',[[-6,-26],[-4,-29],[1,-30],[5,-27],[3,-28],[1,-27],[-2,-28],[-4,-26]]);
    paw(-7,7,false);paw(7,2,false);
    // Front eyes peer beneath a heavy brow. The back plate has different
    // ear interiors, a broad shoulder shadow and a foreground tail.
    p('ink',[[-12,-28],[-13,-34],[-11,-34],[-6,-30],[-4,-30],[-2,-31],[2,-31],[4,-30],[6,-30],[11,-34],[13,-34],[12,-28],[12,-23],[14,-19],[11,-19],[12,-17],[9,-17],[10,-15],[6,-15],[4,-12],[-4,-12],[-6,-15],[-10,-15],[-9,-17],[-12,-17],[-11,-19],[-14,-19],[-12,-23]]);
    p('dark',[[-11,-27],[-12,-33],[-7,-29],[-3,-29],[0,-30],[3,-29],[7,-29],[12,-33],[11,-27],[11,-23],[12,-20],[9,-20],[10,-18],[7,-18],[7,-16],[3,-13],[-3,-13],[-7,-16],[-7,-18],[-10,-18],[-9,-20],[-12,-20],[-11,-23]]);
    if(back) {
      p('fur',[[-10,-28],[-7,-27],[-3,-29],[3,-29],[7,-27],[10,-28],[9,-25],[11,-21],[8,-22],[7,-20],[4,-23],[1,-21],[-2,-23],[-4,-22],[-8,-20],[-7,-23],[-10,-22]]);
      p('mid',[[-7,-27],[-2,-29],[2,-29],[6,-27],[3,-27],[1,-26],[-2,-27],[-4,-26]]);
      const reverse=[[0,-12],[4,-17],[7,-23],[8,-29],[7+w,-34],[5+w,-37],[2+w,-37]];
      line('ink',reverse,2);line('dark',reverse,1);line('rim',reverse.map(([x,y])=>[x+1,y]));
    } else {
      for(const sign of [-1,1]){
        const q=(c,a)=>p(c,a.map(([x,y])=>[x*sign,y]));
        q('ear',[[8,-29],[11,-32],[10,-28]]);
        q('fur',[[1,-29],[4,-29],[8,-27],[10,-24],[9,-22],[10,-21],[7,-22],[6,-24],[4,-24],[1,-26]]);
        q('rim',[[1,-29],[5,-28],[8,-26],[5,-27],[2,-27]]);
        q('low',[[2,-25],[6,-25],[10,-23],[8,-20],[4,-20],[2,-22]]);
        q('eyeShade',[[3,-24],[6,-24],[9,-23],[7,-21],[4,-21]]);
        q('eye',[[3,-24],[6,-24],[8,-23],[7,-21],[4,-21]]);
        pixel(5*sign,-23+bob,'ink');pixel(5*sign,-22+bob,'ink');
        pixel(4*sign,-24+bob,'eyeLight');
        q('mid',[[1,-20],[4,-21],[7,-19],[10,-20],[8,-18],[5,-17],[3,-17],[1,-16]]);
        pixel(8*sign,-19+bob,'rim');pixel(10*sign,-18+bob,'silk');
        line('ink',[[sign,-16+bob],[4*sign,-16+bob],[7*sign,-18+bob]]);
        line('rim',[[6*sign,-18+bob],[12*sign,-17+bob],[15*sign,-16+bob]]);
        line('mid',[[6*sign,-17+bob],[12*sign,-14+bob]]);
        pixel(4*sign,-16+bob,'fang');
      }
      p('nose',[[-2,-20],[2,-20],[2,-19],[0,-17],[-2,-19]]);
      pixel(0,-20+bob,'silk');
    }
    return seal();
  }

  // Grounded haunches, planted far paw and a separately jointed near foreleg.
  // The sequence moves the muzzle down to the mitt, not the whole sprite.
  function rest(dir, pose, frame) {
    const {pixel,poly,line,seal}=plate();
    const side=dir==='right', back=dir==='up';
    const rise=pose==='settle'?[5,3,1][frame]:pose==='rise'?[1,3,5][frame]:0;
    const clean=pose==='groom';
    const dip=clean?[0,1,3,5,5,3,1,0][frame]:0;
    const lift=clean?[0,3,7,10,11,9,5,0][frame]:0;
    const tail=[[-10,-6],[-17,-5],[-22,-2],[-18,-1],[-10,0],[-4,-1]];
    const shift=side?0:4;
    const t=tail.map(([x,y],i)=>[x+shift,y-(i<3?rise:0)]);
    line('ink',t,2);line('dark',t,1);line('mid',t.slice(1,-1));
    const h=side?-7:0;
    const body=(c,a)=>poly(c,a.map(([x,y])=>[x+h,y-Math.round(rise*Math.min(1,-y/18))]));
    body('ink',[[-12,0],[-14,-3],[-13,-9],[-11,-13],[-10,-18],[-7,-23],[-8,-25],[-4,-24],[-2,-27],[2,-25],[5,-26],[8,-23],[9,-17],[12,-12],[12,-8],[15,-5],[14,0],[7,1],[-6,1]]);
    body('dark',[[-11,-1],[-12,-5],[-11,-9],[-8,-13],[-9,-17],[-7,-21],[-3,-23],[2,-24],[6,-22],[8,-15],[10,-11],[10,-6],[13,-4],[11,-1],[5,0]]);
    body('fur',[[-11,-6],[-9,-11],[-8,-16],[-6,-21],[-2,-23],[3,-22],[6,-20],[6,-16],[8,-12],[6,-13],[6,-10],[1,-12],[-1,-8],[-4,-9],[-6,-5],[-8,-6],[-10,-3]]);
    body('mid',[[-8,-13],[-7,-17],[-6,-21],[-2,-23],[2,-22],[0,-21],[-4,-20],[-6,-17],[-5,-15]]);
    body('mid',[[1,-6],[3,-10],[6,-10],[8,-7],[6,-8],[4,-7],[3,-4]]);
    const headX=side?9+(clean?Math.round(dip/3):0):clean?(back?-2:2):0;
    const headY=-rise+dip;
    const head=(c,a)=>poly(c,a.map(([x,y])=>[x+headX,y+headY]));
    head('ink',[[-10,-24],[-10,-30],[-9,-33],[-4,-29],[-1,-29],[3,-30],[7,-33],[9,-28],[8,-24],[11,-21],[10,-18],[12,-16],[9,-13],[5,-13],[2,-11],[-4,-12],[-7,-14],[-10,-14],[-9,-17],[-12,-18],[-9,-20]]);
    head('dark',[[-9,-24],[-9,-31],[-4,-28],[2,-28],[7,-31],[8,-27],[7,-24],[9,-21],[8,-18],[10,-16],[8,-14],[4,-14],[1,-12],[-4,-13],[-8,-15],[-8,-18],[-10,-19]]);
    head('fur',[[-8,-24],[-6,-28],[-3,-27],[1,-28],[6,-27],[7,-24],[5,-24],[6,-22],[3,-23],[2,-21],[-2,-22],[-5,-21],[-8,-22]]);
    head('rim',[[-7,-25],[-5,-27],[-2,-26],[1,-27],[5,-26],[4,-25],[1,-25],[-1,-24],[-3,-25]]);
    if(!back){
      for(const x of side?[4]:[-5,5]){
        head('low',[[x-4,-22],[x+3,-22],[x+4,-20],[x+2,-18],[x-2,-18]]);
        line('eyeShade',[[x-2+headX,-21+headY],[x+2+headX,-20+headY]]);
        if(dip<3)line('eye',[[x-2+headX,-20+headY],[x+2+headX,-20+headY]]);
        if(dip<3)pixel(x+headX,-20+headY,'ink');
      }
      const n=side?9:1;
      head('mid',[[n-6,-17],[n-2,-19],[n+1,-17],[n+1,-14],[n-2,-13],[n-5,-14]]);
      pixel(n+headX,-17+headY,'nose');
      if(side)line('rim',[[headX+2,-15+headY],[headX+6,-14+headY]]);
    }
    // Dark far paw stays on the ground; the highlighted near paw lifts and
    // rolls inward so the pads reach the muzzle in the middle lick frames.
    const pawX=side?11:5;
    const jointX=pawX+(side?Math.round(lift/3):0), pawY=-lift;
    const fore=[[pawX-2,-13-rise],[pawX-2,-7-Math.ceil(lift/4)],[jointX,pawY-2]];
    if(!side)line('ink',[[-5,-13-rise],[-6,-4],[-7,-1]],2);
    line('ink',fore,2);line('fur',fore,1);line('mid',fore.slice(1));
    poly('ink',[[jointX-4,pawY-1],[jointX-2,pawY-4],[jointX+3,pawY-4],[jointX+5,pawY-2],[jointX+3,pawY+1],[jointX-3,pawY+1]]);
    line('rim',[[jointX-2,pawY-2],[jointX+2,pawY-2]]);
    pixel(jointX+1,pawY-1,'mid');
    if(!back&&clean&&(frame===3||frame===4)){
      const px=side?headX+6:headX+1;
      const py=-14+headY;
      line('nose',[[px,py],[jointX+1,pawY-3]]);
      pixel(jointX+1,pawY-3,'ear');
    }
    return seal();
  }

  const cells={right:new Map(),up:new Map(),down:new Map()};
  for(const dir of Object.keys(cells))for(let i=-1;i<8;i++){
    cells[dir].set(i,dir==='right'?side(i):endView(i,dir==='up'));
  }
  const restCells=Object.fromEntries(Object.keys(cells).map(dir=>[dir,
    Object.fromEntries(Object.entries({settle:3,sit:1,groom:8,rise:3}).map(([pose,count])=>
      [pose,Array.from({length:count},(_,i)=>rest(dir,pose,i))]))]));
  // Resolve each row once at native resolution. Scaling individual fillRect
  // runs leaves translucent seams between rows at fractional camera zoom.
  const tiles=new WeakMap();
  function tileFor(runs){
    if(tiles.has(runs))return tiles.get(runs);
    const tile=document.createElement('canvas');
    tile.width=maxX-minX+1;tile.height=maxY-minY+1;
    const brush=tile.getContext('2d');
    for(const [u,v,n,color] of runs){
      brush.fillStyle=color;
      brush.fillRect(u-minX,v-minY,n,1);
    }
    tiles.set(runs,tile);
    return tile;
  }
  const draw=(ctx,x,y,dir,frame,pose='walk')=>{
    const phase=Number.isFinite(frame)&&frame>=0?Math.floor(frame)%8:-1;
    const flip=dir==='left';
    const type=flip?'right':Object.hasOwn(cells,dir)?dir:'down';
    const plates=Object.hasOwn(restCells[type],pose)?restCells[type][pose]:null;
    const runs=plates?plates[Math.max(0,phase)%plates.length]:cells[type].get(phase);
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.translate(x,y);
    if(flip)ctx.scale(-1,1);
    ctx.drawImage(tileFor(runs),minX,minY);
    ctx.restore();
  };
  window.WinterCatArt=Object.freeze({draw});
})();
