// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson — Næturútlit: jaðargróður, ljós og hátalarar svellsins, og fánastöng.
const NIGHT_SCENERY = (() => {
  'use strict';
  const point = ([ax, ay], [bx, by], f) => [ax+(bx-ax)*f, ay+(by-ay)*f];
  const between = (a,b,c,d,u,v) => point(point(a,b,u),point(d,c,u),v);
  const center = polygon => polygon.reduce(([sx,sy],[x,y])=>[sx+x/polygon.length,sy+y/polygon.length],[0,0]);
  const polygonArea = polygon => polygon.reduce((sum,[x,y],i)=>{
    const [nx,ny]=polygon[(i+1)%polygon.length]; return sum+x*ny-y*nx;
  },0)/2;
  // Trees reuse the map's own spruce and bare-tree sprites. The forest line is just
  // scenery: the paths, building footprints and walkable area stay unchanged.
  function perimeter(boundary, places, oldTrees = []) {
    let cursor=10, seed=22471;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const planted=[];
    const sign = Math.sign(polygonArea(boundary));
    for(let i=0;i<boundary.length;i++){
      const a=boundary[i], b=boundary[(i+1)%boundary.length];
      const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
      if(!length) continue;
      const nx=-dy/length*sign, ny=dx/length*sign;
      while(cursor<length){
        const edge=point(a,b,cursor/length), jitter=random()*11-5.5;
        for(let row=0;row<2;row++){
          const depth=row===0?14+random()*9:-17-random()*15;
          const shift=row===0?jitter:jitter+13+random()*9;
          const x=edge[0]+nx*depth+dx/length*shift, y=edge[1]+ny*depth+dy/length*shift;
          if(places.some(p=>Math.hypot(x-p.x,y-p.y)<47))continue;
          if(oldTrees.some(p=>p.kind==='plant'&&Math.hypot(x-p.x,y-p.y)<13))continue;
          planted.push(Object.freeze({x,y,h:32+Math.round(random()*21)+(row===1?4:0),
            art:random()<.83?'pine':'bare',kind:'plant',perimeter:true}));
        }
        cursor+=37+random()*9;
      }
      cursor-=length;
    }
    return Object.freeze(planted);
  }
  // One speaker centered beyond each rail, all offset the same distance outward.
  function speakerPoints(rink) {
    const c=center(rink);
    return Object.freeze(rink.map((p,i)=>{
      const q=rink[(i+1)%rink.length], [mx,my]=point(p,q,.5);
      const dx=q[0]-p[0],dy=q[1]-p[1], length=Math.hypot(dx,dy);
      let nx=-dy/length,ny=dx/length;
      if((mx-c[0])*nx+(my-c[1])*ny<0){nx=-nx;ny=-ny;}
      return Object.freeze({x:mx+nx*7,y:my+ny*7,kind:'night-rink-speaker',side:i});
    }));
  }
  const rinkLightHeight=48, rinkLightSag=7;
  function lightPoints(rink) {
    const [a,b,c,d]=rink;
    return Array.from({length:8},(_,i)=>Array.from({length:17},(_,j)=>{
      const u=.11+j/16*.78,v=.11+i/7*.78;
      return [...between(a,b,c,d,u,v),rinkLightHeight-rinkLightSag*Math.sin(Math.PI*j/16)];
    }));
  }
  const rect=(ctx, color, x,y,w,h)=>{
    ctx.fillStyle=color;
    const left=Math.round(x),top=Math.round(y);
    ctx.fillRect(left,top,Math.max(1,Math.round(x+w)-left),Math.max(1,Math.round(y+h)-top));
  };
  function drawSpeaker(ctx,speaker,project,scale,elevation) {
    const [x,y]=project(speaker.x,speaker.y), p=Math.max(.7,scale*.95);
    const top=y-17*scale*elevation;
    ctx.save();
    rect(ctx,'#60768d',x-3*p,y-1.5*p,6*p,2*p);
    rect(ctx,'#344653',x-p,top+9*p,2*p,y-top-9*p+1);
    rect(ctx,'#111f31',x-5*p,top,10*p,11*p);
    rect(ctx,'#526982',x-4*p,top+p,8*p,p);
    rect(ctx,'#263b50',x-3*p,top+2*p,6*p,7*p);
    rect(ctx,'#0e1929',x-2*p,top+4*p,4*p,4*p);
    rect(ctx,'#728ca6',x-p,top+5*p,2*p,2*p);
    rect(ctx,'#bcdfcf',x+2*p,top+8*p,p,p);
    ctx.restore();
  }
  function drawRink(ctx,rink,project,scale,drawSkaters=()=>{},lightsOn=true) {
    const corners=rink.map(([x,y])=>project(x,y));
    const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]);
    if(ctx.canvas&&(Math.max(...xs)<0||Math.min(...xs)>ctx.canvas.width||Math.max(...ys)<0||Math.min(...ys)-64*scale>ctx.canvas.height))return;
    const strands=rink===RINK?rinkLights:lightPoints(rink), p=Math.max(.8,scale*.78);
    // Only reflections are clipped to the ice. Bodies and upper wires can rise
    // beyond that screen-space polygon while staying over the rink in world space.
    if(lightsOn){
      ctx.save();
      ctx.beginPath();corners.forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y));ctx.closePath();ctx.clip();
      for(const line of strands)for(const [x,y] of line){
        const [gx,gy]=project(x,y);
        rect(ctx,'rgba(155,125,228,.21)',gx-p*1.65,gy-p,3.3*p,2*p);
      }
      ctx.restore();
    }
    drawSkaters();
    // Anchor the suspended lights at low-contrast posts along both rails.
    ctx.save();
    const [a,b,c,d]=rink;
    for(const end of [[a,d],[b,c]]){
      const start=point(...end,.11),finish=point(...end,.89);
      const [x,y]=project(...start,rinkLightHeight+2),[X,Y]=project(...finish,rinkLightHeight+2);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle='#4e6478';ctx.lineWidth=Math.max(.7,.58*scale);ctx.stroke();
    }
    for(const [lineIndex,line] of strands.entries()){
      const v=.11+lineIndex/(strands.length-1)*.78;
      const ends=[between(a,b,c,d,0,v),between(a,b,c,d,1,v)];
      const top=ends.map(([x,y])=>project(x,y,rinkLightHeight+2));
      if([0,3,strands.length-1].includes(lineIndex))for(const [i,[x,y]] of ends.entries()){
        const [gx,gy]=project(x,y),[tx,ty]=top[i];
        ctx.fillStyle='#4a667b';ctx.fillRect(Math.round(tx-p*.72),Math.round(ty),Math.max(1,Math.round(p*1.44)),Math.max(1,gy-ty));
        rect(ctx,'#839cb2',tx-p*.4,ty+1,p*.4,gy-ty-2);
        rect(ctx,'#d5e5ec',gx-p,gy-p,2*p,p);
      }
      const lights=line.map(([x,y,z])=>project(x,y,z));
      ctx.beginPath();[top[0],...lights,top[1]].forEach(([x,y],i)=>i===0?ctx.moveTo(x,y):ctx.lineTo(x,y));
      ctx.strokeStyle='#655b77';ctx.lineWidth=Math.max(.65,.62*scale);ctx.stroke();
      if(lightsOn)for(const [i,[x,y]] of lights.entries()){
        rect(ctx,'rgba(251,190,117,.38)',x-p*1.32,y-p*1.32,2.64*p,2.64*p);
        rect(ctx,(i+lineIndex)%4===1?'#fff5ce':'#ffe395',x-p*.52,y-p*.58,p*1.13,p*1.25);
      }
    }
    ctx.restore();
  }
  const WIND_FRAMES=10;
  const clamp=v=>Math.max(0,Math.min(1,v));
  // Art is rasterized one fabric column at a time, keeping the cross bordered and
  // anchored while the far edge ripples. Its 25:18 design includes the correct
  // 7:1:2:1:14 horizontal and 7:1:2:1:7 vertical Nordic cross proportions.
  function flagColumns(time=0,reducedMotion=false){
    const frame=reducedMotion?2:Math.floor((Number.isFinite(time)?time:0)*8)%WIND_FRAMES;
    const phase=frame/WIND_FRAMES*2*Math.PI;
    return Array.from({length:25},(_,u)=>{
      const edge=u/24, angle=phase-edge*4.5;
      return {
        y:Math.round(Math.sin(angle)*edge*3+edge*1.3),
        shade:Math.cos(angle)*edge,
        width:Math.max(.83,1-Math.sin(phase)*edge*.13)
      };
    });
  }
  function drawFabric(ctx,x,y,w,h,time,reducedMotion){
    const colors=[['#002e68','#064384','#1656a0'],['#c2d4e7','#f2f5f8','#fff8eb'],['#a91e35','#cd2d42','#e54755']];
    const columns=flagColumns(time,reducedMotion);
    const sy=h/18,sx=w/25;
    let left=x;
    for(const [u,c] of columns.entries()){
      const cw=sx*c.width, top=y+c.y*sy, tone=c.shade>.28?2:c.shade<-.34?0:1;
      for(let v=0;v<18;v++){
        const white=(u>=7&&u<=10)||(v>=7&&v<=10), red=(u>=8&&u<=9)||(v>=8&&v<=9);
        rect(ctx,colors[red?2:white?1:0][tone],left,top+v*sy,cw,sy);
      }
      left+=cw;
    }
  }
  const FOLDED_FLAG=[
    '..bBBBBb......','bBBBBWWRbb....','BBBBWWRRWBBb..','bBBWWRRWBBBBb.',
    '.bwwrRWBBBBbb.','...bbBBBBbb...'
  ];
  const foldColors={b:'#124278',B:'#2861a0',w:'#aec0da',W:'#e5edf4',r:'#a42139',R:'#cf3147'};
  function drawFold(ctx,x,y,width,height){
    const cw=width/14,ch=height/6;
    for(const [j,row] of FOLDED_FLAG.entries())for(const [i,k] of [...row].entries()){
      if(foldColors[k])rect(ctx,foldColors[k],x+i*cw,y+j*ch,cw,ch);
    }
  }
  const flagSprites=(()=>{
    const map={};
    if(typeof Image!=='function')return map;
    const paths={wave:'../assets/park/flag/flag_wave.png',fallen:'../assets/park/flag/flag_fallen.png'};
    for(const [k,src] of Object.entries(paths)){
      const img=new Image();img.decoding='async';img.src=src;map[k]=img;
    }
    return map;
  })();
  function drawFlagSprite(ctx,img,x,y,w,h,time,reducedMotion){
    const columns=flagColumns(time,reducedMotion);
    const n=columns.length, sw=img.naturalWidth/n, sh=img.naturalHeight, sxStep=w/n;
    let left=x;
    ctx.save();
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    for(let u=0;u<n;u++){
      const c=columns[u];
      const cw=sxStep*c.width, top=y+c.y*(h/26);
      ctx.drawImage(img,u*sw,0,sw,sh,left,top,cw+.55,h);
      if(c.shade>.32){
        ctx.fillStyle='rgba(255,252,240,.11)';ctx.fillRect(left,top+h*.08,cw,h*.82);
      }else if(c.shade<-.36){
        ctx.fillStyle='rgba(6,18,46,.14)';ctx.fillRect(left,top+h*.08,cw,h*.82);
      }
      left+=cw;
    }
    ctx.restore();
  }
  function drawFlag(ctx,{x,y,width,height,time=0,state='raised',lift=0,reducedMotion=false,drawPole}){
    const left=x-width/2,top=y-height;
    if(drawPole){
      ctx.save();ctx.beginPath();
      ctx.rect(left-1,top-1,width*.492+1,height+2);
      ctx.rect(left+width*.492,top+height*.237,width*.512+1,height*.763+1);
      ctx.clip();drawPole();ctx.restore();
    }
    const px=left+width*.488, flagW=width*.56, flagH=height*.145;
    const baseTop=y-height*.19;
    const atop=top+height*.028;
    const waveImg=flagSprites.wave, fallenImg=flagSprites.fallen;
    if(state==='down'){
      if(fallenImg&&fallenImg.complete&&fallenImg.naturalWidth>0){
        const fw=flagW*1.04, fh=fw*110/200;
        ctx.save();
        ctx.fillStyle='rgba(30,48,80,.24)';ctx.beginPath();
        ctx.ellipse(px+fw*.54,y-height*.018,fw*.44,Math.max(1.5,fh*.16),0,0,Math.PI*2);ctx.fill();
        ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
        ctx.drawImage(fallenImg,px+width*.015,y-fh-height*.012,fw,fh);
        ctx.restore();
      }else{
        drawFold(ctx,px+width*.04,y-height*.056,width*.51*1.07,height*.122*.50);
      }
      return;
    }
    const progress=state==='hoisting'?clamp(Number.isFinite(lift)?lift:0):1;
    const flagTop=baseTop+(atop-baseTop)*progress;
    const dw=flagW*(.58+.42*progress), dh=flagH*(.78+.22*progress);
    if(waveImg&&waveImg.complete&&waveImg.naturalWidth>0){
      drawFlagSprite(ctx,waveImg,px,flagTop,dw,dh,time,reducedMotion);
    }else{
      drawFabric(ctx,px,flagTop,width*.51*(.57+.43*progress),height*.122*(.78+.22*progress),time,reducedMotion);
    }
  }
  const trees=perimeter(PARK_BOUNDARY,PLACES,SCENERY);
  const speakers=speakerPoints(RINK);
  const rinkLights=lightPoints(RINK);
  return Object.freeze({trees,speakers,perimeter,speakerPoints,lightPoints,drawSpeaker,drawRink,drawFlag,flagColumns});
})();
