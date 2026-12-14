// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson. Original hand-plotted 16-bit ice skaters.
const drawSkaterArt=(()=>{
  const X=27,Y=47,W=56,H=53,INK='#292a40',frames=new Map(),TAU=2*Math.PI;
  const designs=[
    {h:38, shoulder:7, hips:6, head:5, hat:['#202733','#30638d','#78aeca'],coat:['#222b39','#2e547c','#447da7','#95c2d3'],pants:['#252a3a','#404954','#75828b'],skin:['#8b5244','#b87552','#dea575','#f2be8b'], mitt:'#374752'},
    {h:30, shoulder:5, hips:4, head:4, hat:['#463040','#b84460','#ff8b92'],coat:['#5a3947','#973251','#da5768','#ffb096'],pants:['#373044','#585168','#7d7889'],skin:['#81534b','#bf8063','#dfa87c','#f3bf91'],mitt:'#604954'},
    {h:35, shoulder:6, hips:5, head:5, hat:['#423948','#b07432','#f9ba4d'],coat:['#243c3d','#22645d','#348d79','#90d9b1'],pants:['#272b3d','#405064','#6c8390'],skin:['#663b37','#a36347','#c4875c','#e0a579'],mitt:'#66564d'}
  ];
  // A supported blade stays planted while the other pushes back and recovers.
  const gait=[
    [2,0,0],[4,1,0],[6,2,1],[7,2,1],[6,1,1],[4,1,0],
    [-2,0,0],[-4,1,0],[-6,2,1],[-7,2,1],[-6,1,1],[-4,1,0],
  ];
  const mod=(v,n)=>((v%n)+n)%n;
  function make(id,dir,frame){
    const cvs=document.createElement('canvas');cvs.width=W;cvs.height=H;
    const c=cvs.getContext('2d'),s=designs[id];
    const left=dir>2&&dir<6,mirror=left?-1:1;
    const nearSide=dir===0||dir===4,back=dir>=5&&dir<=7;
    const viewedFront=dir===2||dir===6;
    const [raw,up,bob]=gait[frame], push=raw>0?1:-1, reach=Math.abs(raw);
    const lean=nearSide?3:viewedFront?Math.round(raw/5):2;
    const head=-s.h+bob, neck=head+(id===1?9:10);
    const hip=Math.round(-s.h*.4)-2+bob;
    const xFlip=(x,w=1)=>X+(mirror>0?x:-x-w+1);
    const r=(color,x,y,w=1,h=1)=>{c.fillStyle=color;c.fillRect(xFlip(x,w),Y+y,w,h)};
    function p(color,...v){
      const ys=v.filter((_,i)=>i%2);
      for(let y=Math.min(...ys);y<Math.max(...ys);y++){
        const xs=[];for(let i=0;i<v.length;i+=2){
          const j=(i+2)%v.length,a=v[i+1],b=v[j+1];
          if((a>y+.5)!==(b>y+.5))xs.push(v[i]+(y+.5-a)*(v[j]-v[i])/(b-a));
        }
        xs.sort((a,b)=>a-b);
        for(let i=0;i<xs.length;i+=2){const a=Math.ceil(xs[i]-.5),b=Math.ceil(xs[i+1]-.5);if(b>a)r(color,a,y,b-a);}
      }
    }
    function line(color,x,y,X1,Y1,w=1){
      const n=Math.max(Math.abs(X1-x),Math.abs(Y1-y),1);
      for(let i=0;i<=n;i++)r(color,Math.round(x+(X1-x)*i/n),Math.round(y+(Y1-y)*i/n),w,w);
    }
    // Draw overlapping pixel strokes around each joint. The outside skate
    // pushes away and lifts, while the other blade carries the weight.
    function limb(points,base,light){
      for(const [paint,radius] of [[INK,3],[base,2]]){
        for(let i=2;i<points.length;i+=2){
          line(paint,points[i-2]-radius,points[i-1]-radius,
            points[i]-radius,points[i+1]-radius,2*radius);
        }
      }
      line(light,points[0]-1,points[1]-2,points[2]-1,points[3]-2);
      line(light,points[2]-1,points[3]-2,points[4]-1,points[5]-2);
    }
    function leg(side){
      const far=side<0, free=side===push;
      const lift=free?up:0;
      const base=side*(nearSide?2:3), extend=free?reach:0;
      const knee=viewedFront?base+side*Math.round(extend*.5):base+3-Math.round(extend*.45);
      const ky=hip+5;
      const foot=viewedFront?base+side*extend:nearSide?(free?-Math.round(extend*1.6):3):base+(free?-extend:2);
      const last=-5-lift;
      limb([base,hip,knee,ky,foot,last-1],far?s.pants[0]:s.pants[1],far?s.pants[1]:s.pants[2]);
      const toe=viewedFront?3:5,heel=viewedFront?2:3;
      const leather=far?'#474956':id===1?'#e5d5ba':'#636579';
      p('#252933',foot-heel-1,last-3,foot+2,last-3,foot+3,last,foot+toe+1,last+1,foot+toe+1,last+3,foot-heel-1,last+3);
      p(leather,foot-heel,last-2,foot+1,last-2,foot+2,last+1,foot+toe,last+1,foot+toe,last+2,foot-heel,last+2);
      r('#cbd5d5',foot-1,last-1,2);r('#a5b5ba',foot,last+1,2);
      r('#32485c',foot-heel+1,last+3,1);r('#32485c',foot+toe-1,last+3,1);
      r('#273a51',foot-heel,last+4,toe+heel+2,2);
      r('#e7faff',foot-heel+1,last+4,toe+heel);r('#415667',foot+toe+1,last+3);
    }
    function sleeve(far){
      const sign=far?-1:1, pivot=lean+(s.shoulder-2)*sign;
      const extension=(id===0?6:id===1?8:9)+Math.round(reach*.35);
      const hand=pivot+sign*extension;
      const sy=neck+4, ey=sy+(id===1?2:4)+sign*Math.round(raw/4);
      const elbow=pivot+sign*Math.ceil(extension*.5);
      const hy=ey+(id===0&&far?3:id===1?-4:far?0:-3);
      limb([pivot,sy,elbow,ey,hand,hy],far?s.coat[0]:s.coat[1],far?s.coat[1]:s.coat[2]);
      r(s.coat[3],elbow-2,ey-2,2);
      r(INK,hand-3,hy-2,6,5);r(s.mitt,hand-2,hy-2,4,4);
      r(s.coat[2],hand-2,hy-2,3);r(s.coat[3],hand-2,hy-2);
    }
    // Legs are staggered below the crouch. The far arm passes behind the coat.
    leg(-1);leg(1);sleeve(true);
    const a=s.shoulder,b=s.hips,l=lean;
    p(INK,l-a-1,neck+1,l-a+3,neck-2,l+a-2,neck-2,l+a+2,neck+2,b+2,hip+2,b-1,hip+4,-b-2,hip+3,-b-2,hip-1);
    p(s.coat[0],l-a,neck+2,l-a+3,neck-1,l+a-2,neck-1,l+a+1,neck+2,b+1,hip+2,b-1,hip+3,-b-1,hip+2,-b-1,hip);
    p(s.coat[1],l-a+3,neck+1,l+a-2,neck,l+a,neck+3,b,hip+1,-b+1,hip+1,-b+1,hip-2);
    p(s.coat[2],l-a+3,neck+1,l-1,neck,l+a-2,neck+1,l+a-2,neck+3,l+1,neck+3,l-1,neck+5,l-a+2,neck+6);
    line(s.coat[3],l-a+3,neck+2,l-1,neck+1);
    if(!back){line(s.coat[3],l+1,neck+5,1,hip);r(s.coat[3],l+2,neck+5,1,2);}
    else {line(s.coat[2],l-a+1,neck+5,l+a-1,neck+5);line(s.coat[3],l-a+1,neck+4,l+a-1,neck+4);}
    // Quiet tonal seams, pocket, vent and folded hem instead of graphic decals.
    const rib=([x,y,w,h])=>r(s.coat[2],x,y,w,h);
    [[l-a+2,neck+6,3,1],[l-a+1,neck+8,2,1],[l+a-5,neck+5,2,1],[l+a-6,neck+8,2,1]].filter(q=>q[1]<hip).forEach(rib);
    if(!back){
      p(s.coat[0],l-4,neck+7,l-1,neck+6,l-1,neck+8,l-5,neck+10);
      r(s.coat[3],l-3,neck+7,2);
      if(id===0)r('#8b9798',l+3,neck+4,2,1);
      if(id===1){r('#ca918c',l-4,neck+4);r('#c2988b',l+2,neck+6);}
      if(id===2)r('#a19979',l+3,neck+5,2);
    }
    r(s.coat[2],-b+2,hip+1,b);sleeve(false);
    // Knitted caps and turned faces. Keep a full row between the eyebrows
    // and hat, including the low crouch in the second half of the stride.
    const nx=lean+(viewedFront?0:2),ny=head-3,hw=s.head+1;
    const [shadow,skin,cheek,light]=s.skin;
    const [wool,knit,frost]=s.hat;
    const hair=['#54353b','#783b31','#372941'][id];
    const scarf=['#e2473b','#ffb83c','#eca535'][id];
    const trim=['#ff995c','#ffefb2','#ffe697'][id];
    const wind=[0,1,2,1,0,0,-1,-2,-2,-1,0,0][frame];
    if(!viewedFront){
      const tip=nx-(nearSide?17:13),y=neck-1+wind;
      p(INK,nx-3,neck-2,nx-10,neck-3,tip,y-3,tip-1,y+2,nx-10,neck+2,nx,neck+3);
      p(scarf,nx-3,neck-1,nx-10,neck-2,tip+1,y-2,tip,y+1,nx-10,neck+1,nx,neck+2);
      r(trim,tip+2,y-2,1,3);r(scarf,tip-2,y-2,3);r(scarf,tip-2,y,2);
    }
    p(INK,nx-hw-1,ny+3,nx-hw+1,ny,nx+hw-1,ny,nx+hw+1,ny+4,nx+hw+1,ny+9,
      nx+hw+(nearSide?3:1),ny+11,nx+hw-1,ny+14,nx-3,ny+14,nx-hw-1,ny+10);
    p(hair,nx-hw,ny+4,nx+hw,ny+4,nx+hw,ny+10,nx+hw-2,ny+13,nx-3,ny+13,nx-hw,ny+9);
    if(back){
      r(id===1?'#be6948':'#71504a',nx-hw+1,ny+8,hw,2);
      r(hair,nx-hw,ny+9,3,4);r(hair,nx+hw-3,ny+9,3,4);
    }else{
      const offset=nearSide?3:viewedFront?0:1;
      p(skin,nx-hw+1+offset,ny+5,nx+hw,ny+5,nx+hw,ny+9,nx+hw+(nearSide?2:0),ny+10,
        nx+hw-1,ny+12,nx+1,ny+13,nx-hw+1+offset,ny+11);
      r(cheek,nx-hw+2+offset,ny+6,2*hw-2-offset,5);
      r(light,nx+1,ny+7,3);r(light,nx+offset,ny+10,2);
      const eye=x=>{
        r(hair,x-1,ny+7,3);r(INK,x,ny+8,2,2);r('#fff7d6',x,ny+8);
        r('#d67359',x-1,ny+10,2);
      };
      if(!nearSide)eye(nx-3+offset);
      eye(nx+(nearSide?3:2)+Number(!nearSide&&!viewedFront));
      r(shadow,nx-1+offset,ny+11,3);r(INK,nx+1+offset,ny+11,1);
      if(nearSide){r(hair,nx-hw+1,ny+6,2,5);r(cheek,nx-hw+2,ny+8,2,2);}
    }
    p(INK,nx-hw-2,ny+6,nx-hw-1,ny+1,nx-3,ny-2,nx+2,ny-2,nx+hw+1,ny+1,nx+hw+2,ny+7,nx-hw-2,ny+7);
    p(knit,nx-hw-1,ny+5,nx-hw,ny+1,nx-2,ny-1,nx+2,ny-1,nx+hw,ny+2,nx+hw+1,ny+6,nx-hw-1,ny+6);
    r(frost,nx-hw+2,ny+1,hw+2);r(frost,nx-hw+1,ny+2,3);
    r(wool,nx-hw-1,ny+4,2*hw+2,2);
    if(id===0){
      r('#a9d8ed',nx-hw,ny+4,hw*2);
      r('#f5f6dc',nx-2,ny+2,3,3);r('#4b8aab',nx-1,ny+3);
    }else{
      const x=nx-1+Math.round(wind/2);
      r(INK,x-2,ny-5,5,4);r(frost,x-1,ny-5,3,3);r(trim,x-1,ny-5,2);
      for(let z=-hw+1;z<hw;z+=3)r(id===1?'#ffd3bd':'#ffe499',nx+z,ny+4,1,2);
      if(id===1)for(const z of (nearSide?[-hw]:[-hw,hw-1])){
        r(hair,nx+z,ny+8,2,7);r('#c97947',nx+z,ny+10,1,4);r(scarf,nx+z,ny+13,2);
      }
    }
    r(INK,nx-hw,neck+1,hw*2,3);r(scarf,nx-hw+1,neck+1,hw*2-1,2);
    r(trim,nx-hw+1,neck+1,hw);
    if(viewedFront&&!back){
      r(scarf,nx+1,neck+3,3,5);r(trim,nx+1,neck+6,3);
    }
    return cvs;
  }
  const spriteSheet=(()=>{
    const map={};
    if(typeof Image!=='function')return map;
    const paths={
      '0:0':'../assets/park/skaters/skater_0_glide1.png',
      '0:1':'../assets/park/skaters/skater_0_glide2.png',
      '1:0':'../assets/park/skaters/skater_1_glide1.png',
      '1:1':'../assets/park/skaters/skater_1_glide2.png',
      '2:0':'../assets/park/skaters/skater_2_glide1.png',
      '2:1':'../assets/park/skaters/skater_2_glide2.png'
    };
    for(const [k,src] of Object.entries(paths)){
      const img=new Image();img.decoding='async';img.src=src;map[k]=img;
    }
    return map;
  })();
  const spriteHeights=[27.5,21.5,25.5];
  return (ctx,x,y,scale,id,heading=0,glidePhase=0)=>{
    const person=(id===0||id==='adult'||id==='instructor')?0:(id===1||id==='child'||id==='pink')?1:2;
    const stride=Math.sin(glidePhase);
    const pose=Math.abs(stride)>0.42?0:1;
    const img=spriteSheet[person+':'+pose]||spriteSheet[person+':0'];
    if(img&&img.complete&&img.naturalWidth>0){
      const facingLeft=Math.cos(heading)<0;
      const h=spriteHeights[person]*scale,w=h*240/280;
      const bob=(pose===0?-0.85:0.25)*scale;
      ctx.save();
      ctx.translate(Math.round(x),Math.round(y+bob));
      if(facingLeft)ctx.scale(-1,1);
      if(pose===0)ctx.rotate(0.035);
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      ctx.drawImage(img,-w/2,-h*274/280,w,h);
      ctx.restore();
      return;
    }
    const dir=mod(Math.round(heading/TAU*8),8),frame=mod(Math.floor(glidePhase/TAU*12),12);
    const key=person+':'+dir+':'+frame;
    if(!frames.has(key))frames.set(key,make(person,dir,frame));
    // The atlas player's visible silhouette is ~25 world units. Keep the ice
    // contact point, not the bitmap edge, aligned with the unscaled world anchor.
    scale*=.615;
    ctx.save();ctx.imageSmoothingEnabled=false;
    const tile=frames.get(key),w=Math.max(1,Math.round(W*scale)),h=Math.max(1,Math.round(H*scale));
    const left=Math.round(x-X*scale),top=Math.round(y-Y*scale);
    // Reflect only the boots and hem. The reflection starts at the blade.
    ctx.save();ctx.translate(left,Math.round(y)+1);ctx.scale(1,-1);
    ctx.globalAlpha*=.18;
    ctx.drawImage(tile,0,Y-16,W,16,0,0,w,Math.max(1,Math.round(8*scale)));
    ctx.restore();
    ctx.drawImage(tile,left,top,w,h);
    ctx.restore();
  };
})();
