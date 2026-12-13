// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

const mapRotationDegrees = 170;
const rotationRadians = mapRotationDegrees * Math.PI / 180;
const rotationCos = Math.cos(rotationRadians), rotationSin = Math.sin(rotationRadians);
const cameraTiltDegrees = 40;
const groundPitch = Math.sin(cameraTiltDegrees * Math.PI / 180);
// Preserve the sprite proportions chosen during the camera trials.
const spriteElevation = 1 - (cameraTiltDegrees - 38) * .01;

// The focus lives in world space. A short tap is absorbed by the inner box.
// Look-ahead is based on travel, so walking into a wall never pans past it.
function createParkCamera(view) {
  let lastX, lastY, leadX=0, leadY=0, movingFor=0, subject=null;
  const damp=(rate,dt)=>1-Math.exp(-rate*dt);
  const clamp=(n,b)=>Math.min(b,Math.max(-b,n));
  function cut(actor,scale=view.scale) {
    subject=actor;
    view.x=lastX=actor.x;
    view.y=lastY=actor.y;
    leadX=leadY=movingFor=0;
    view.scale=scale;
  }
  function follow(actor,dt,scale,width,height,smooth=true) {
    if(!smooth || !subject || Math.hypot(actor.x-lastX,actor.y-lastY)>Math.min(110,width/view.scale*.39)) {
      cut(actor,scale);
      return;
    }
    if(dt<=0)return;
    if(subject!==actor) {
      subject=actor;
      lastX=actor.x;lastY=actor.y;
      movingFor=leadX=leadY=0;
    }
    const dx=actor.x-lastX, dy=actor.y-lastY;
    lastX=actor.x;lastY=actor.y;
    view.scale+=(scale-view.scale)*damp(10,dt);
    if(Math.abs(scale-view.scale)<.001)view.scale=scale;
    const distance=Math.hypot(dx,dy);
    const walking=distance>.0001;
    movingFor=walking?movingFor+dt:0;
    const limit=Math.min(26,width*.106/view.scale,height*.098/(view.scale*groundPitch));
    const gain=walking?Math.min(limit,distance/dt*.29)*Math.min(1,Math.max(0,(movingFor-.075)*8))/distance:0;
    const ease=damp(walking?7.6:10,dt);
    leadX+=(dx*gain-leadX)*ease;
    leadY+=(dy*gain-leadY)*ease;
    const tx=actor.x+leadX-view.x, ty=actor.y+leadY-view.y;
    const band=Math.min(5,limit*.36);
    const gap=Math.hypot(tx,ty);
    const fraction=gap<=band?0:(1-band/gap)*damp(12,dt);
    view.x+=tx*fraction;view.y+=ty*fraction;
    // A fast subject stays visible even on a narrow display.
    view.x=actor.x+clamp(view.x-actor.x,limit*1.45);
    view.y=actor.y+clamp(view.y-actor.y,limit*1.45);
  }
  return {cut,follow};
}
