// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson. Animate the original stage atlas cell in place.
const STAGE_MOTION = (() => {
  'use strict';
  const fps=9, count=24, tau=2*Math.PI;
  // Atlas-local actor centres, independent sway/bob phases, and foot anchors.
  // The falloff leaves the scenery, floor, microphones and speaker stands intact.
  const actors=Object.freeze([
    {headX:54,headY:77,neckX:53,bodyX:52,bodyY:101,phase:0,foot:133},
    {headX:81,headY:77,neckX:80,bodyX:79,bodyY:101,phase:1.7,foot:132},
    {headX:104,headY:76,neckX:103,bodyX:108,bodyY:99,phase:3.1,foot:131},
  ].map(Object.freeze));
  const cache=new WeakMap();
  function frameAt(seconds,reducedMotion=false){
    return Math.floor(Math.max(0,Number.isFinite(seconds)?seconds:0)*fps*(reducedMotion?.48:1))%count;
  }
  function oval(x,y,cx,cy,rx,ry){
    const d=((x-cx)/rx)**2+((y-cy)/ry)**2;
    return d<1?(1-d)**1.2:0;
  }
  // A pixel's distance from each actor is constant across the whole
  // animation. Cache its seven weights once and share the frame phases.
  const weights=new Float64Array(98*66*7);
  const phases=Array.from({length:count},(_,frame)=>{
    const t=frame*tau/count;
    return {
      blend:Math.min(1,frame/3,(count-frame)/3),
      sway:actors.map(a=>Math.sin(t+a.phase)*2.4),
      bend:actors.map(a=>Math.cos(2*t+a.phase)*1.65),
      strumX:Math.cos(t*4)*1.3,strumY:Math.sin(t*4)*2.9
    };
  });
  function prepare(){
    for(let y=62;y<=127;y++)for(let x=38;x<=135;x++){
      const start=((y-62)*98+x-38)*7;
      for(let i=0;i<3;i++){
        const a=actors[i];
        const torso=oval(x,y,a.bodyX,a.bodyY,i===2?15:13,24);
        const head=oval(x,y,a.headX,a.headY,i===1?11:13,17);
        const shoulders=oval(x,y,a.neckX,87,13,13);
        weights[start+2*i]=Math.max(head,.84*shoulders,.63*torso);
        weights[start+2*i+1]=Math.max(head,.35*torso,.55*shoulders)*Math.min(1,(a.foot-y)/19);
      }
      weights[start+6]=oval(x,y,108,94,10,12);
    }
  }
  prepare();
  function displacement(x,y,frame){
    const phase=phases[frame];
    if(!phase||frame===0||x<38||x>135||y<62||y>127)return [0,0];
    const k=((y-62)*98+x-38)*7;
    let dx=0,dy=0;
    for(let i=0;i<3;i++){
      dx+=phase.sway[i]*weights[k+i*2];
      dy+=phase.bend[i]*weights[k+i*2+1];
    }
    dx+=phase.strumX*weights[k+6];
    dy+=phase.strumY*weights[k+6];
    return [Math.round(dx*phase.blend),Math.round(dy*phase.blend)];
  }
  function renderFrame(atlas,cell,index){
    let frames=cache.get(atlas);
    if(!frames){frames=new Map();cache.set(atlas,frames);}
    const [sx,sy,w,h]=cell,key=cell.join(',')+':'+index;
    if(frames.has(key))return frames.get(key);
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
    // Start with the original pixels and resample just the actor regions using
    // integer scanline strips. Clearing each strip prevents double silhouettes.
    c.drawImage(atlas,sx,sy,w,h,0,0,w,h);
    if(index!==0)for(let y=62;y<=127;y++){
      for(let x=38;x<=135;){
        const [dx,dy]=displacement(x,y,index);
        let n=x+1;
        while(n<=135){
          const [nx,ny]=displacement(n,y,index);
          if(nx!==dx||ny!==dy)break;
          n++;
        }
        if(dx||dy){
          c.clearRect(x,y,n-x,1);
          c.drawImage(atlas,sx+x-dx,sy+y-dy,n-x,1,x,y,n-x,1);
        }
        x=n;
      }
    }
    frames.set(key,canvas);return canvas;
  }
  function draw(ctx,atlas,cell,{x,y,width,height,time=0,reducedMotion=false}){
    const frame=renderFrame(atlas,cell,frameAt(time,reducedMotion));
    ctx.drawImage(frame,Math.round(x-width/2),Math.round(y-height),Math.max(1,Math.round(width)),Math.max(1,Math.round(height)));
  }
  return Object.freeze({actors,fps,count,frameAt,displacement,renderFrame,draw});
})();
