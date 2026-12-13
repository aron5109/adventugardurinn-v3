// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson. Original hand-plotted 16-bit ice skaters.
const drawSkaterArt=(()=>{
  const X=27,Y=47,W=56,H=53,INK='#292a40',frames=new Map(),TAU=2*Math.PI;
  const designs=[
    {h:37, shoulder:7, hips:6, head:5, hat:['#202733','#3d5269','#78949c'],coat:['#222b39','#365366','#557688','#899f9e'],pants:['#252a3a','#404954','#75828b'],skin:['#8b5244','#b87552','#dea575','#f2be8b'], scarf:'#9f6550',mitt:'#374752'},
    {h:27, shoulder:5, hips:4, head:4, hat:['#463040','#86545f','#c17c79'],coat:['#5a3947','#8c5366','#b47a80','#d0a097'],pants:['#373044','#585168','#7d7889'],skin:['#81534b','#bf8063','#dfa87c','#f3bf91'],scarf:'#ab864c',mitt:'#604954'},
    {h:33, shoulder:6, hips:5, head:5, hat:['#423948','#886a48','#c5a357'],coat:['#243c3d','#3d675e','#669687','#8eaea0'],pants:['#272b3d','#405064','#6c8390'],skin:['#663b37','#a36347','#c4875c','#e0a579'],scarf:'#ba7853',mitt:'#66564d'}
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
    const hip=Math.round(-s.h*.33)+bob;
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
    function leg(side){
      const far=side<0, skating=side===push;
      const lift=skating?up:0;
      const base=side*(nearSide?3:4);
      const knee=base+(nearSide?3:1)+(skating?Math.round(reach*.38):0);
      const foot=viewedFront?base+(skating?side*reach:0):base+(skating?-reach:2);
      const ky=Math.min(-6,hip+5);
      const last=-5-lift;
      p(INK,base-3,hip-3,base+3,hip-3,knee+3,ky-1,foot+3,last+1,foot+6,last+2,foot+6,last+4,foot-4,last+4,foot-4,last-1,knee-3,ky+2);
      p(far?s.pants[0]:s.pants[1],base-2,hip-2,base+2,hip-2,knee+2,ky,foot+2,last+1,foot-3,last+1,foot-2,last-1,knee-2,ky+1);
      line(far?s.pants[1]:s.pants[2],base+1,hip-1,knee+1,ky);line(far?s.pants[1]:s.pants[2],knee+1,ky,foot+1,last);
      const toe=viewedFront?3:5,heel=viewedFront?2:3;
      const leather=far?'#545960':id===1?'#928b87':'#535557';
      p('#252933',foot-heel-1,last-2,foot+1,last-2,foot+2,last,foot+toe,last+1,foot+toe+1,last+2,foot+toe,last+3,foot-heel,last+3,foot-heel-1,last+1);
      p(leather,foot-heel,last-1,foot+1,last-1,foot+2,last+1,foot+toe,last+1,foot+toe,last+2,foot-heel,last+2);
      r('#929999',foot-1,last,2);r('#77828c',foot,last+1,2);
      r('#788690',foot-heel+1,last+3,1);r('#697b88',foot+toe-1,last+3,1);
      r('#637987',foot-heel,last+4,toe+heel+1);
      r('#a9b7bd',foot-heel+1,last+4,toe+heel-1);
      if(!skating&&frame%4===1)r('#9fb7c6',foot-heel-2,last+5,1);

    }
    function sleeve(far){
      const sign=far?-1:1,q=lean+s.shoulder*sign;
      const extent=(id===0?5:id===1?6:6)+Math.round(reach*.35);
      const elbow=q+sign*extent*.55, hand=q+sign*extent;
      const sy=neck+3, ey=sy+(far?4:3)+(far?Math.round(raw/3):-Math.round(raw/4));
      const hy=ey+(id===0&&far?4:id===1?-3:far?1:-2);
      const a=Math.round(elbow), m=Math.round(hand);
      p(INK,q-3,sy-1,q+3,sy-1,a+3,ey-1,m+3,hy-2,m+3,hy,m+2,hy+3,a-2,ey+4,q-3,sy+6);
      p(far?s.coat[0]:s.coat[1],q-2,sy,q+2,sy,a+2,ey,m+2,hy-1,m+2,hy+2,a-1,ey+3,q-2,sy+5);
      p(far?s.coat[1]:s.coat[2],q,sy,q+2,sy,a+2,ey,a+1,ey+2,a-1,ey,q-1,sy+1);
      r(s.coat[0],a,ey+2,2);r(s.coat[2],m,hy,1,2);
      p(s.mitt,m-2,hy-1,m+2,hy-1,m+3,hy+1,m+1,hy+3,m-2,hy+2);
      r(far?s.coat[2]:s.coat[3],m-1,hy-1,2,1);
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
    // Lean head with a shaded jaw and lifted near-side brow rather than a round face.
    const nx=lean+1,hw=s.head,ny=head-1,profile=nearSide;
    p(INK,nx-hw-1,ny+3,nx-hw+1,ny,nx+hw-1,ny,nx+hw,ny+3,nx+hw+1,ny+6,nx+hw+(profile?2:1),ny+8,nx+hw-1,ny+9,nx+hw-2,ny+11,nx-hw+2,ny+11,nx-hw-1,ny+7);
    if(back){
      p('#493839',nx-hw,ny+5,nx+hw,ny+5,nx+hw,ny+9,nx+2,ny+10,nx-hw+2,ny+10);
      r('#825943',nx-2,ny+8,3);
    } else {
      p(s.skin[0],nx-hw,ny+5,nx-hw+2,ny+3,nx+hw-1,ny+5,nx+hw,ny+7,nx+hw+(profile?1:0),ny+8,nx+hw-1,ny+9,nx+hw-2,ny+10,nx-hw+2,ny+10);
      p(s.skin[1],nx-hw+1,ny+5,nx+hw-1,ny+5,nx+hw-1,ny+7,nx+hw,ny+8,nx+hw-2,ny+9,nx-1,ny+10,nx-hw+1,ny+8);
      p(s.skin[2],nx-1,ny+5,nx+hw-1,ny+5,nx+hw-1,ny+7,nx+hw,ny+8,nx+hw-2,ny+9,nx,ny+8);
      r(s.skin[3],nx+2,ny+6,2);r('#49353a',nx+2,ny+7,1);
      if(!profile)r('#49353a',nx-2,ny+7,1);
      r(s.skin[0],nx+Math.max(1,hw-3),ny+9,2);r(s.skin[1],nx,ny+8,2);
      if(profile)r('#946653',nx-hw+1,ny+7,1,2);
    }
    // Knit / helmet: stepped edge, scarce highlights. Each cap has a distinct shape.
    p(s.hat[0],nx-hw-1,ny+5,nx-hw,ny+1,nx-hw+2,ny-1,nx+1,ny-2,nx+hw-2,ny-1,nx+hw,ny+2,nx+hw+1,ny+4,nx+2,ny+5,nx-2,ny+6,nx-hw-1,ny+6);
    p(s.hat[1],nx-hw,ny+4,nx-hw+1,ny+1,nx-2,ny,nx+2,ny-1,nx+hw-2,ny,nx+hw,ny+3,nx+1,ny+4,nx-2,ny+5,nx-hw,ny+5);
    p(s.hat[2],nx-hw+1,ny+3,nx-2,ny+1,nx+2,ny,nx+hw-2,ny+1,nx+1,ny+2,nx-2,ny+3);
    if(id===1){
      r('#d3a09b',nx-2,ny+1,2);r('#594051',nx-3,ny+4,4);r('#6a4747',nx-hw+1,ny+6,1,3);
    }else if(id===2){
      r('#b09053',nx-hw+1,ny+4,hw*2-1);r('#624f43',nx-1,ny+2,2);r('#c5a369',nx-1,ny-3,3,2);
    }else{line('#607985',nx-hw+1,ny+4,nx+hw-1,ny+3);r('#89a0a5',nx+1,ny+1,2);}
    p(s.scarf,nx-hw+1,neck,nx+hw-1,neck-1,nx+hw,neck+1,nx+2,neck+3,nx-4,neck+3);
    if(id===2){p('#a68056',nx-3,neck+2,nx-7,neck+6,nx-5,neck+10,nx-2,neck+8,nx,neck+3);r('#e1b972',nx-5,neck+7,2,3);}
    return cvs;
  }
  return (ctx,x,y,scale,id,heading=0,glidePhase=0)=>{
    const person=(id===0||id==='adult'||id==='instructor')?0:(id===1||id==='child'||id==='pink')?1:2;
    const dir=mod(Math.round(heading/TAU*8),8),frame=mod(Math.floor(glidePhase/TAU*12),12);
    const key=person+':'+dir+':'+frame;
    if(!frames.has(key))frames.set(key,make(person,dir,frame));
    // The atlas player's visible silhouette is ~25 world units. Keep the ice
    // contact point, not the bitmap edge, aligned with the unscaled world anchor.
    scale*=.615;
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.drawImage(frames.get(key),Math.round(x-X*scale),Math.round(y-Y*scale),Math.max(1,Math.round(W*scale)),Math.max(1,Math.round(H*scale)));
    ctx.restore();
  };
})();
