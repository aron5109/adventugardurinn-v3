// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson — four original, direction-aware snowball character sprites.
// Hand-plotted pixel contours; no source photos or interpolation at runtime.
window.WinterChildrenArt = (() => {
  'use strict';
  const W=50,H=51,OX=24,OY=49,INK='#252438';
  // Each costume has its own crown, jacket hem, pockets, accents and face shape.
  const kids=[
    {hat:['#4a294d','#7d3d73','#ac578d','#ec96b8'], coat:['#622b42','#9b354d','#ce5261','#f1837f'], scarf:['#8b482d','#ca873c','#ffca63'], skin:['#a65c57','#dd9276','#ffbd95','#ffdbad'], hair:['#533145','#8a4661','#c07679'], boots:'#593b55', pants:'#43405d', w:8, hem:-7, top:-22, face:0},
    {hat:['#542f3c','#91424b','#cb6355','#faa079'], coat:['#204754','#21676d','#339494','#73c5b6'], scarf:['#943d41','#db6957','#ffac7a'], skin:['#713c42','#ab6050','#de936d','#ffd1a1'], hair:['#362a3c','#584053','#86534f'], boots:'#2d4e62', pants:'#3b414f', w:10, hem:-8, top:-20, face:1},
    {hat:['#4b394a','#876045','#c89d68','#fbe0a5'], coat:['#61403f','#976033','#cd8941','#f5b763'], scarf:['#3d4058','#667590','#a8c4cf'], skin:['#924f4e','#c57c61','#f5b08a','#ffd6a8'], hair:['#463141','#754b47','#a56f58'], boots:'#414564', pants:'#5c4659', w:9, hem:-5, top:-21, face:2},
    {hat:['#23464b','#386d69','#63a38a','#9cd1ab'], coat:['#433652','#67518a','#9071ae','#bfa7d4'], scarf:['#3c6972','#6cac9e','#b5e3cc'], skin:['#613b3b','#885747','#bb7e59','#eda77a'], hair:['#2e253c','#50313e','#89514f'], boots:'#35475d', pants:'#465d76', w:9, hem:-7, top:-22, face:3},
  ];
  const cache=new Map();
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const gait=[
    // near boot offset, far offset, lifts, torso bounce, hand swing
    [0,0,0,0,0,0],[3,-3,0,1,-1,2],[4,-4,1,0,-1,3],[2,-2,2,0,0,2],
    [-1,1,0,0,0,0],[-3,3,1,0,-1,-2],[-4,4,0,1,-1,-3],[-2,2,0,2,0,-2],
  ];
  const armAim=[[-5,-7],[-8,-10],[-11,-11],[-12,-10]];
  const armCast=[[15,-9],[18,-5],[15,0],[11,5]];
  const armFrontAim=[[8,-6],[9,-9],[10,-11],[12,-10]];
  const armFrontCast=[[11,-8],[13,-2],[10,4],[6,8]];
  function make(id,view,pose,frame){
    const c=document.createElement('canvas');c.width=W;c.height=H;
    const ctx=c.getContext('2d'), p=kids[id];
    const [cs,cm,cl,ch]=p.coat,[hs,hm,hl,hh]=p.hat,[ss,sm,sh]=p.scarf;
    const [fs,fm,fl,fh]=p.skin,[ds,dm,dh]=p.hair;
    const side=view==='side', back=view==='back', aiming=pose==='aim', casting=pose==='throw', hit=pose==='hit';
    const [near,far,nearLift,farLift,bob,swing]=pose==='walk'?gait[frame]:gait[0];
    const lean=casting?(side?[2,3,2,0][frame]:[2,2,0,-1][frame]):aiming?(side?-1-Number(frame>0):-1):hit?-2:0;
    const t=p.top+bob+Number(hit)+(casting?[0,-1,1,0][frame]:0), b=p.hem+bob, crown=t-15-Number(id===1);
    const r=(color,x,y,w=1,h=1)=>{ctx.fillStyle=color;ctx.fillRect(OX+x,OY+y,w,h);};
    const poly=(color,points,ox=0,oy=0)=>{
      const min=Math.min(...points.map(v=>v[1])), max=Math.max(...points.map(v=>v[1]));
      for(let i=min;i<max;i++){
        const y=i+.5, hits=[];
        for(let u=0,v=points.length-1;u<points.length;v=u++){
          const [ax,ay]=points[v],[bx,by]=points[u];
          if((ay>y)!==(by>y))hits.push(ax+(y-ay)*(bx-ax)/(by-ay));
        }
        hits.sort((a,b)=>a-b);
        for(let j=0;j<hits.length;j+=2){
          const x=Math.ceil(hits[j]-.5), x1=Math.ceil(hits[j+1]-.5);
          if(x1>x)r(color,ox+x,oy+i,x1-x);
        }
      }
    };
    function leg(x,offset,lift,distant){
      const a=side?x+offset:x+Math.round(offset/4),
        f=-lift+(side?0:Math.round(offset*.46)), point=side?4:1;
      poly(INK,[[x-3,b-2],[x+3,b-2],[a+3,f-4],[a+point+2,f-2],[a+point+2,f],[a-4,f],[a-4,f-3]]);
      poly(distant?'#37334a':p.pants,[[x-2,b-2],[x+2,b-2],[a+2,f-3],[a-3,f-3]]);
      poly(p.boots,[[a-3,f-4],[a+2,f-4],[a+point+1,f-2],[a+point+1,f-1],[a-3,f-1]]);
      r(distant?'#666175':'#8c8395',a-3,f-1,point+4);r(distant?'#6a6278':'#a296a7',a-1,f-3,2);
      if(!distant){
        r('#2d263e',a-3,f-2,point+4);
        r('#c4d3df',a-2,f-3,2);
        r('#8ba1b5',a-2,f-4,2);
      }
      if(!distant&&id===2)r('#b78e78',a-2,f-4,3);
    }
    const nudge=casting?2:aiming?-1:0;
    leg(side?-2:-5,far-nudge,farLift,true);
    leg(side?1:4,near+nudge,nearLift,false);

    function mitten(x,y,behind,snow){
      poly(INK,[[-2,-2],[2,-2],[4,0],[3,3],[-1,3],[-3,1]],x,y);
      const glove=[cs,ss,'#38465f','#4b5269'][id];
      poly(glove,[[-1,-1],[2,-1],[3,1],[2,2],[-1,2],[-2,1]],x,y);
      if(!behind){r(id<2?sh:hl,x-1,y-1,3);r(id<2?sm:hm,x-2,y,4);}
      if(snow){
        poly('#748da8',[[-3,-1],[-2,-4],[1,-6],[4,-5],[5,-2],[4,0],[1,1],[-2,0]],x,y-1);
        poly('#c1dfeb',[[-2,-1],[-1,-4],[1,-5],[4,-4],[4,-1],[2,0],[-1,0]],x,y-1);
        r('#f6fbff',x,y-5,3,2);r('#e2f2f7',x-1,y-3,4);
      }
    }
    function sleeve(x,y,hx,hy,distant,snow=false){
      // Overlapping tapered segments keep sleeve/elbow/mitten contiguous at full extension.
      const dx=hx-x,dy=hy-y;
      const ex=x+Math.round(dx*.49)+(dx>2?1:-1), ey=y+Math.round(dy*.53)+(dy<1?2:0);
      function segment(color,x0,y0,x1,y1,a,b){
        const d=Math.hypot(x1-x0,y1-y0)||1;
        const nx=(y0-y1)/d, ny=(x1-x0)/d;
        const gx=x0===x1&&y0===y1?1:nx;
        poly(color,[[Math.round(x0+gx*a),Math.round(y0+ny*a)],[Math.round(x1+gx*b),Math.round(y1+ny*b)],
          [Math.round(x1-gx*b),Math.round(y1-ny*b)],[Math.round(x0-gx*a),Math.round(y0-ny*a)]]);
      }
      r(INK,ex-3,ey-2,6,5);
      segment(INK,x,y,ex,ey,3.5,3.1);segment(INK,ex,ey,hx,hy,3.1,2.5);
      r(distant?cs:cm,ex-2,ey-1,4,3);
      segment(distant?cs:cm,x,y,ex,ey,2.8,2.3);segment(distant?cs:cm,ex,ey,hx,hy,2.3,1.9);
      if(!distant){
        segment(cl,x,y-1,ex,ey-1,1.5,1);segment(cl,ex,ey-1,hx,hy,1,1);
        r(ch,x-1,y-1,2);if(id===1)r(sh,ex-1,ey+1,3);
      }
      mitten(hx,hy,distant,snow);
    }
    const farX=side?-7:-p.w-1, closeX=side?5:p.w-2;
    const [armX,armY]=aiming?(side?armAim:armFrontAim)[frame]:casting?(side?armCast:armFrontCast)[frame]:
      hit?[closeX+5,0]:[closeX+(side?swing:1),8-Math.abs(swing)];
    sleeve(lean+(side?-5:-p.w+2),t+3,farX+(side?-swing:Math.min(0,-swing)),t+(casting?4:8),true);
    const mainArm=()=>{
      const hx=back&&casting?armX-3:armX;
      sleeve(lean+closeX-1,t+2,hx+lean,t+armY,false,aiming);
    };
    if(back)mainArm();

    const w=p.w-(side?2:0), hood=id===2&&!side;
    poly(INK,[[-w+3,-1],[-3,-3],[4,-3],[w-1,-1],[w+2,3],[w+1,b-t-2],[w-1,b-t+1],
      [-w+1,b-t+1],[-w-1,b-t-1],[-w-1,4]],lean,t);
    poly(cs,[[-w+3,0],[-3,-2],[4,-2],[w-2,0],[w+1,3],[w,b-t-3],[w-2,b-t],[-w+1,b-t],[-w,b-t-2],[-w,4]],lean,t);
    poly(cm,[[-w+2,1],[w-1,1],[w,4],[w-1,b-t-4],[-w+1,b-t-2],[-w+1,4]],lean,t);
    poly(cl,[[-w+3,1],[w-2,1],[w-2,3],[w-4,7],[-w+2,8],[-w+1,4]],lean,t);
    r(ch,lean-w+3,t+2,w-1);r(cl,lean-w+1,t+9,3,2);
    if(id===0){
      // Bright scarf, diagonal slope of parka pockets, warm fleecy edge.
      if(!back){r(cs,lean,t+4,1,b-t-2);r(ch,lean+1,t+4,1,b-t-4);}
      poly(cs,[[-w+2,8],[-2,10],[-2,13],[-w+2,11]],lean,t);
      r(ch,lean-w+3,t+8,3);r(cm,lean+w-5,t+10,3,2);
    }else if(id===1){
      r('#e9986b',lean-w+1,t+5,2*w-1,2);r('#f8c389',lean-w+2,t+5,w+1);
      r(cs,lean-w+2,t+9,2*w-4,2);r(cl,lean-w+1,t+9,2);
      if(!back){r('#b4ced0',lean,t+2,2,3);r('#456d79',lean+1,t+7,1,4);}
    }else if(id===2){
      if(!back)for(const ay of [5,8,11]){r(cs,lean-2,t+ay,5,2);r(hh,lean-1,t+ay,3);}
      r(cs,lean-w+1,t+11,3,3);r(cl,lean-w+1,t+11,3);
      if(back){r(cm,lean-4,t+5,9,6);r(cs,lean-3,t+10,7);}
    }else{
      for(const ay of [5,8,11]){r(cs,lean-w+2,t+ay,2*w-4);r(cl,lean-w+2,t+ay+1,2*w-5);}
      if(!back){r(cs,lean+1,t+3,1,10);r('#e7cbf1',lean+1,t+4,2,2);}
    }
    if(!back)mainArm();

    // A high soft collar leaves the jaw visible; the long scarf tail follows the shoulder.
    poly(INK,[[-w+1,-3],[-3,-6],[4,-6],[w-1,-3],[w-2,1],[-w+2,1]],lean,t);
    poly(ss,[[-w+2,-3],[-3,-5],[4,-5],[w-2,-3],[w-3,0],[-w+3,0]],lean,t);
    r(sm,lean-w+3,t-3,2*w-5,2);r(sh,lean-w+3,t-3,w);
    if(id===0||id===3){
      const tail=lean+(back?-4:side?-5:3), shift=casting?(side?-3:2):Math.sign(swing);
      poly(ss,[[0,0],[4,-1],[4+shift,4],[3+shift,9],[shift,9],[shift-1,6]],tail,t);
      poly(sm,[[1,0],[3,0],[3+shift,4],[2+shift,8],[shift,7]],tail,t);
      r(sh,tail+shift,t+6,3);r(sm,tail+shift,t+9);r(sm,tail+shift+2,t+9);
    }

    const cx=lean+(side?2:0), y=crown+7, faceW=[8,9,7,8][id], edge=side?faceW-1:faceW;
    if(hood){
      poly(INK,[[-10,4],[-10,-3],[-7,-8],[-2,-9],[5,-8],[9,-5],[10,3],[8,9],[-8,9]],cx,y);
      poly(hm,[[-9,4],[-9,-3],[-6,-7],[-1,-8],[5,-7],[8,-5],[9,3],[7,8],[-7,8]],cx,y);
      poly(hl,[[-9,-2],[-7,-6],[-3,-7],[6,-6],[7,-3],[4,-4],[-4,-4],[-7,0],[-7,6],[-8,7]],cx,y);
      r(hh,cx-6,y-5,4);r(hh,cx-8,y-2,2,3);
    }
    poly(INK,[[-edge,-3],[-edge+2,-6],[edge-2,-6],[edge,-3],[edge+1,0],
      [edge+2,side?4:3],[edge,6],[3,9],[-4,9],[-edge,6],[-edge-1,2]],cx,y);
    if(back){
      poly(dm,[[-edge+1,-2],[-edge+2,-4],[edge-2,-4],[edge-1,-1],[edge,3],[edge-1,5],[2,8],[-4,8],[-edge+1,5]],cx,y);
      poly(ds,[[-edge+1,1],[-edge+4,3],[edge-2,2],[edge-2,5],[2,8],[-4,8],[-edge+1,5]],cx,y);
      r(dh,cx-edge+2,y+1,5,2);r(fm,cx-2,y+7,5,2);
    }else{
      poly(fm,[[-edge+1,-2],[-edge+2,-4],[edge-2,-4],[edge-1,-1],[edge,2],[edge+1,3],[edge-1,5],[3,8],[-3,8],[-edge+1,5]],cx,y);
      poly(fl,[[-edge+2,-1],[-3,-3],[edge-3,-3],[edge-1,1],[edge,3],[edge-1,4],[2,7],[-3,7],[-edge+2,5]],cx,y);
      r(fh,cx-edge+3,y,edge+2,2);r(fm,cx-edge+1,y+4,2,2);
      r(dm,cx-edge+1,y-1,2,id===3?4:3);
      // The eyes must sit below every hat, even in the throw wind-up.
      // Keep two dark pixels together so the pupil survives downsampling.
      const eye=(x)=>{
        r(ds,x-1,y+1,4);
        r(INK,x,y+2,2,hit?1:3);
        if(!hit)r('#fff8d2',x,y+2);
        r(fs,x-1,y+5,3);
        r(fm,x,y+5,2);
      };
      if(side){
        eye(cx+2);
        r(fh,cx+edge-1,y+3,2);
        r(INK,cx+3,y+6,3,aiming?2:1);
        if(!aiming)r(ds,cx+5,y+5);
      }else{
        eye(cx-4);eye(cx+3);
        r(fh,cx-1,y+4,2);r(fm,cx,y+5,2);
        r(ds,cx-2,y+6,4,aiming?2:1);
        if(!aiming)r(ds,cx+2,y+5);
      }
    }
    switch(id){
      case 0: {
        poly(INK,[[-9,5],[-9,1],[-7,-3],[-3,-5],[4,-5],[8,-2],[9,3],[9,8],[-9,8]],cx,crown);
        poly(hm,[[-8,5],[-8,1],[-6,-2],[-3,-4],[4,-4],[7,-2],[8,3],[8,7],[-8,7]],cx,crown);
        poly(hl,[[-8,3],[-7,0],[-4,-3],[2,-3],[5,-1],[5,2],[0,2],[-4,4]],cx,crown);
        r(hh,cx-4,crown-2,4);
        for(const n of [-5,0,5]){r('#ffe5bd',cx+n-1,crown+2,3);r('#ffe5bd',cx+n,crown+1,1,3);}
        r(hs,cx-8,crown+5,16,2);r(hl,cx-7,crown+5,14);
        for(let i=-6;i<8;i+=3)r(i<0?hh:hm,cx+i,crown+6,1,2);
        poly(INK,[[-4,-4],[-4,-7],[-2,-9],[2,-9],[4,-7],[4,-4],[2,-3],[-3,-3]],cx,crown);
        poly(hl,[[-3,-4],[-3,-7],[-1,-8],[2,-8],[3,-6],[2,-4]],cx,crown);
        r(hh,cx-2,crown-7,3,2);r(hm,cx,crown-5,2);
        for(const x of side?[cx-8]:[cx-8,cx+6]){
          poly(ds,[[0,0],[3,-1],[3,4],[2,8],[0,9],[-1,7],[-1,3]],x,y+2);
          r(dm,x,y+3,2);r(dh,x+1,y+6,2);r(dm,x,y+8,2);r(sh,x,y+9,2,2);
        }
        break;
      }
      case 1: {
        // Blocky trapper cap, contrasting fleece rim and oversize earflaps.
        poly(INK,[[-10,4],[-9,0],[-6,-3],[5,-3],[9,-1],[10,3],[10,12],[7,14],[5,12],[5,7],[-5,7],[-6,14],[-9,13]],cx,crown);
        poly(hm,[[-9,3],[-8,0],[-5,-2],[5,-2],[8,0],[9,3],[8,6],[-8,6]],cx,crown);
        r(hl,cx-7,crown,11,3);r(hh,cx-6,crown,6);r(hs,cx-9,crown+4,18,2);
        r('#b18b79',cx-7,crown+4,14,3);r('#e7b491',cx-7,crown+4,12);r('#fbcfa1',cx-5,crown+4,5);
        for(const x of side?[-8]:[-8,6]){r(hs,cx+x,crown+7,3,6);r(hm,cx+x,crown+7,2,4);r(hl,cx+x,crown+8);}
        if(side)r(hm,cx+7,crown+2,4,3);
        break;
      }
      case 2: {
        // Shearling hood surrounds a low navy beanie, rather than a third recolor.
        const [a,m,l]=p.scarf;
        if(side){
          poly(INK,[[-10,-1],[-8,-5],[-4,-7],[2,-6],[6,-4],[7,0],[5,4],[4,2],[1,-1],[-3,1],[-5,5],[-5,9],[-9,8]],cx,y);
          poly(hm,[[-9,-1],[-7,-4],[-4,-6],[2,-5],[5,-4],[6,0],[4,0],[1,-2],[-4,0],[-6,4],[-6,8],[-8,7]],cx,y);
          r(hl,cx-6,y-4,4);r(hh,cx-8,y,2,3);
        }
        poly(a,[[-6,6],[-6,4],[-3,1],[3,1],[6,4],[6,7],[-6,7]],cx,crown);
        if(!back){r(m,cx-5,crown+4,10,2);r(l,cx-3,crown+3,5);r(a,cx-5,crown+6,11);}
        break;
      }
      default: {
        // Cypress-green bobble beret with a dimpled plaid brim and curling hair.
        poly(INK,[[-9,5],[-9,2],[-5,-3],[-1,-4],[4,-4],[7,-2],[9,2],[9,7],[6,8],[-8,8]],cx,crown);
        poly(hm,[[-8,5],[-8,2],[-5,-2],[-1,-3],[4,-3],[6,-2],[8,2],[8,6],[6,7],[-7,7]],cx,crown);
        poly(hl,[[-8,2],[-5,-2],[-1,-3],[4,-3],[5,-1],[0,1],[-4,4]],cx,crown);
        r(hh,cx-4,crown-1,5);r(hs,cx-8,crown+5,16,2);r(hl,cx-7,crown+5,14);
        for(let n=-6;n<7;n+=3)r(hh,cx+n,crown+6,1,2);
        r('#fff3d1',cx-2,crown+1,2,3);r('#fff3d1',cx-3,crown+2,4);
        r(hs,cx+3,crown-5,3,2);r(hh,cx+3,crown-5,2);
        for(const x of side?[-8]:[-8,6]){
          r(ds,cx+x,y+3,3,5);r(dm,cx+x,y+4,2,3);r(dh,cx+x+1,y+5);
          r(ds,cx+x-1,y+7,3,2);r(dm,cx+x-1,y+7,2);
        }
      }
    }
    return c;
  }
  // The first nine arguments keep the old sprite preview and tools compatible.
  function draw(ctx,x,y,kid,frame=0,windup=false,release=false,scale=1,facing=null,flinch=false,phaseProgress=-1,moving=true){
    if(!(scale>0)||!Number.isFinite(x+y+scale))return;
    const id=clamp((Number(kid.id?.slice(-1))||1)-1,0,3);
    const dir=facing||(Math.abs(kid.dx)>=Math.abs(kid.dy)?kid.dx<0?'W':'E':kid.dy<0?'N':'S');
    const view=dir==='N'?'back':dir==='S'?'front':'side';
    const pose=windup?'aim':release?'throw':flinch?'hit':moving?'walk':'idle';
    const f=windup||release?(phaseProgress<0?1:clamp(Math.floor(phaseProgress*4),0,3)):moving&&!flinch?(Math.floor(frame)||0)&7:0;
    const key=[id,view,pose,f].join(':');
    if(!cache.has(key))cache.set(key,make(id,view,pose,f));
    const unit=scale*.79;
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.translate(Math.round(x),Math.round(y));if(dir==='W')ctx.scale(-1,1);
    ctx.drawImage(cache.get(key),-Math.round(OX*unit),-Math.round(OY*unit),Math.max(1,Math.round(W*unit)),Math.max(1,Math.round(H*unit)));
    ctx.restore();
  }
  return {draw};
})();
