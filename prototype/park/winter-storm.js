// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// The venue closes to visitors, but the player is on the maintenance crew.
const WINTER_STORM = (() => {
  const duration=60, approachDistance=34;
  function nearPen({x,y},{minX,maxX,minY,maxY}){
    return Math.hypot(Math.max(minX-x,0,x-maxX),Math.max(minY-y,0,y-maxY))<=approachDistance;
  }
  function create(){
    let remaining = 0, untriggered = true;
    function start(){if(remaining>0)return false;remaining=duration;untriggered=false;return true;}
    return {
      get remaining(){ return remaining; },
      get active(){ return remaining > 0; },
      start,
      maybeStart(near){ return near===true && untriggered && start(); },
      reset(){ remaining = 0; untriggered = true; },
      update(dt){
        if (!Number.isFinite(dt) || dt <= 0 || remaining <= 0) return false;
        remaining = Math.max(0, remaining - dt);
        if (remaining < 1e-8) remaining = 0;
        return remaining === 0;
      }
    };
  }
  function draw(ctx,width,height,time,reducedMotion){
    const t = time * (reducedMotion ? .25 : 1);
    ctx.save();
    // Contrasting wind streaks remain legible on a small, snowy screen.
    // Reduced motion keeps slower, sparser motion as a cue that the park is closed.
    const veil=ctx.createLinearGradient(0,0,width*.5,height);
    veil.addColorStop(0,'#203e66aa');veil.addColorStop(.53,'#577c9f70');veil.addColorStop(1,'#6d94b088');
    ctx.fillStyle=veil;ctx.fillRect(0,0,width,height);
    const cloud=ctx.createLinearGradient(0,0,0,height*.24);
    cloud.addColorStop(0,'#21385499');cloud.addColorStop(1,'#21385400');
    ctx.fillStyle=cloud;ctx.fillRect(0,0,width,height*.24);
    const base=Math.max(1,Math.min(width,height)/330);
    for(let layer=0;layer<2;layer++){
      ctx.beginPath();
      for(let i=0;i<(reducedMotion?36:85);i++){
        const x=(i*277.51+layer*124.71+t*(135+layer*80+i%9*11))%width;
        const y=(i*117.37+layer*76.35+t*(65+layer*28+i%7*5))%height;
        const span=base*(layer?10+i%13:5+i%8);
        ctx.moveTo(x,y);ctx.lineTo(x+span,y+span*.34);
      }
      ctx.strokeStyle=layer?'#f4fbffdf':'#c3e3f4b5';
      ctx.lineWidth=base*(layer?1.9:.9);ctx.stroke();
    }
    ctx.restore();
  }
  return Object.freeze({duration,approachDistance,nearPen,create,draw});
})();
