// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// © 2026 Aron Þór Guðmundsson. Service lane by the southern park boundary.
const WINTER_TRAILER = (() => {
  // Stable ground contact on the side of the trailer bed, not by the cab.
  const workPosition = Object.freeze({ x: 1396, y: 1509 });
  const returnPoint = Object.freeze({ x: 1220, y: 1642 });
  const config = Object.freeze({
    park: Object.freeze({ x: 1290, y: 1608 }), workPosition, returnPoint,
    interactionRadius: 36, travelInSeconds: 6.4, walkingSpeed: 58,
    workSeconds: 8, departureSpeed: 44, trailerGap: 39
  });

  const anchors = [
    [1290, 1608], [1334, 1555], [1378, 1516], [1393, 1478],
    [1382, 1450], [1344, 1450], [1298, 1487], [1260, 1576],
    [1220, 1642], [1190, 1708], [1165, 1757]
  ].map(([x, y]) => ({ x, y }));
  const stageIndex = 3, returnIndex = 8;
  function pointing(a, b) {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    return length ? { dx: (b.x - a.x) / length, dy: (b.y - a.y) / length } : { dx: 0, dy: -1 };
  }
  function component(a, b, c, d, t) {
    return .5 * (2*b + (-a+c)*t + (2*a-5*b+4*c-d)*t*t + (-a+3*b-3*c+d)*t*t*t);
  }
  const samples = [{ ...anchors[0], distance: 0 }];
  let stageDistance, returnDistance;
  for (let i=0; i<anchors.length-1; i++) {
    const a=anchors[i-1]||anchors[i], b=anchors[i], c=anchors[i+1], d=anchors[i+2]||c;
    for (let j=1; j<=22; j++) {
      const t=j/22, prev=samples[samples.length-1];
      const x=component(a.x,b.x,c.x,d.x,t), y=component(a.y,b.y,c.y,d.y,t);
      samples.push({ x,y,distance:prev.distance+Math.hypot(x-prev.x,y-prev.y) });
    }
    if (i+1===stageIndex) stageDistance=samples[samples.length-1].distance;
    if (i+1===returnIndex) returnDistance=samples[samples.length-1].distance;
  }
  const maxDistance=samples[samples.length-1].distance;
  function sample(s) {
    if (s<=0) {
      const a=samples[0], {dx,dy}=pointing(a,samples[1]);
      return {x:a.x+dx*s,y:a.y+dy*s};
    }
    if (s>=maxDistance) return {...samples[samples.length-1]};
    let low=0, high=samples.length-1;
    while (high-low>1) {
      const mid=(high+low)>>1;
      if(samples[mid].distance<s) low=mid; else high=mid;
    }
    const a=samples[low], b=samples[high], t=(s-a.distance)/(b.distance-a.distance);
    return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
  }
  function facing(dx,dy) {
    // Same 170° plan direction as the player; retain a fallback for standalone tests.
    const theta=typeof rotationRadians==='number'?rotationRadians:170*Math.PI/180;
    const x=dx*Math.cos(theta)-dy*Math.sin(theta);
    const y=dx*Math.sin(theta)+dy*Math.cos(theta);
    return Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down');
  }
  const cycleSeconds=1.6;
  const lerp=(a,b,t)=>a+(b-a)*t;
  function blend(a,b,t) {
    return {x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t)};
  }
  function shovelPose(person,trailer,elapsed) {
    if(!person||!trailer||trailer.kind!=='winter-tow-trailer'||!Number.isFinite(elapsed))return null;
    const t=Math.max(0,elapsed)%cycleSeconds/cycleSeconds;
    const target={x:trailer.x,y:trailer.y,z:7.5};
    const {dx,dy}=pointing(person,target);
    const at=(distance,z)=>({x:person.x+dx*distance,y:person.y+dy*distance,z});
    const scoop=at(-9,2), lift=at(7,16), release=at(13,19), ready=at(4,10);
    let blade, crouch=0, reach=0, airborne=null;
    if(t<.28){
      const u=t/.28; blade=blend(ready,scoop,u); crouch=u; reach=-u*.5;
    } else if(t<.58){
      const u=(t-.28)/.30; blade=blend(scoop,lift,u); crouch=1-u; reach=lerp(-.5,.65,u);
    } else if(t<.68){
      const u=(t-.58)/.10; blade=blend(lift,release,u); reach=lerp(.65,1,u);
    } else {
      const u=(t-.68)/.32; blade=blend(release,ready,u); reach=1-u;
      const flight=(t-.68)/.23;
      if(flight<=1) {
        airborne=blend(release,target,flight);
        airborne.z+=Math.sin(flight*Math.PI)*7;
      }
    }
    return {blade,target,hand:at(2+reach*3,12-crouch*4),airborne,
      facing:facing(dx,dy),crouch,reach,loaded:t>=.28&&t<.68};
  }
  function create({canWalk=()=>true}={}) {
    let character='gully', phase='parked', mode=null, distance=0, elapsed=0, walker=null;
    let loading=0, workFinished=false;
    function reset(nextCharacter='gully') {
      character=nextCharacter; phase='parked'; mode=null; distance=elapsed=loading=0;
      walker=null; workFinished=false;
    }
    function near(player) {
      if (character!=='raven'||phase!=='parked'||player?.character!=='raven') return false;
      const dx=config.park.x-player.x, dy=config.park.y-player.y;
      const length=Math.hypot(dx,dy);
      if (!Number.isFinite(length)||length>config.interactionRadius) return false;
      const steps=Math.max(1,Math.ceil(length/3));
      for(let i=0;i<=steps;i++) if(!canWalk(player.x+dx*i/steps,player.y+dy*i/steps)) return false;
      return true;
    }
    function begin(player) {
      if(!near(player)) return false;
      mode='manual'; phase='approach'; elapsed=distance=0;
      return true;
    }
    function dispatch() {
      if(character!=='gully'||phase!=='parked') return false;
      mode='helper'; phase='approach'; elapsed=distance=0;
      return true;
    }
    function finishWork() {
      if(mode!=='helper' || !['approach','walk_to_work','staged'].includes(phase)) return false;
      workFinished=true; loading=1;
      if(phase==='staged') {phase='walk_to_car';elapsed=0;}
      return true;
    }
    function makeWalker(x,y) {
      return {x,y,character:'raven',id:'winter-trailer-raven',step:0,facing:'down',moving:false};
    }
    function setPlayer(player, position, moving=false) {
      if (!player) return;
      player.x=position.x; player.y=position.y; player.moving=moving;
      if(position.facing)player.facing=position.facing;
      if(moving)player.step=position.step||0;
    }
    function walkTo(goal, dt) {
      const d=Math.hypot(goal.x-walker.x,goal.y-walker.y), used=Math.min(dt,d/config.walkingSpeed);
      const {dx,dy}=pointing(walker,goal), advance=used*config.walkingSpeed;
      walker.x+=dx*advance; walker.y+=dy*advance; walker.step+=advance;
      walker.facing=facing(dx,dy); walker.moving=d-advance>1e-7;
      if(!walker.moving){walker.x=goal.x;walker.y=goal.y;}
      return used;
    }
    function update(dt,{player,helperProgress}={}) {
      if(!Number.isFinite(dt)||dt<=0||phase==='parked'||phase==='gone')return [];
      if(mode==='helper'&&phase==='staged'&&Number.isFinite(helperProgress)) loading=Math.max(0,Math.min(1,helperProgress));
      const result=[];
      let remaining=dt;
      while(remaining>1e-8) {
        if(phase==='approach') {
          const used=Math.min(remaining,config.travelInSeconds-elapsed);
          elapsed+=used;remaining-=used;
          distance=stageDistance*Math.min(1,elapsed/config.travelInSeconds);
          if(mode==='manual')setPlayer(player,sample(distance));
          if(elapsed+1e-8<config.travelInSeconds)break;
          const pos=sample(stageDistance);
          walker=makeWalker(pos.x,pos.y);
          phase='walk_to_work';elapsed=0;
          result.push('Kerra komin að kamrinum.');
        } else if(phase==='walk_to_work'||phase==='walk_to_car') {
          const goingToWork=phase==='walk_to_work';
          remaining-=walkTo(goingToWork?workPosition:sample(stageDistance),remaining);
          if(mode==='manual')setPlayer(player,walker,walker.moving);
          if(walker.moving)break;
          elapsed=0;
          if(goingToWork) {
            const bed=getPoses()[1];
            const dir=pointing(workPosition,bed);
            walker.facing=facing(dir.dx,dir.dy);
            if(mode==='manual')setPlayer(player,walker);
            phase=mode==='manual'?'shovelling':workFinished?'walk_to_car':'staged';
            if(mode==='manual')result.push('Raven mokar í kerruna.');
          } else {
            phase='depart'; walker=null;
            result.push('Raven keyrir af stað með kerruna.');
          }
        } else if(phase==='staged') break;
        else if(phase==='shovelling') {
          const used=Math.min(remaining,config.workSeconds-elapsed);
          elapsed+=used; remaining-=used;
          loading=Math.min(1,elapsed/config.workSeconds);
          if(elapsed+1e-8<config.workSeconds)break;
          phase='walk_to_car';elapsed=0;
        } else if(phase==='depart') {
          const used=Math.min(remaining,(maxDistance-distance)/config.departureSpeed);
          distance+=used*config.departureSpeed;remaining-=used;
          if(mode==='manual')setPlayer(player,sample(Math.min(returnDistance,distance)));
          if(distance+1e-7<maxDistance)break;
          phase='gone'; distance=maxDistance;
          if(mode==='manual'){setPlayer(player,returnPoint); result.push('Kamarinn er klár. Raven er kominn aftur inn í garðinn.');}
          break;
        } else break;
      }
      return result;
    }
    function getPoses() {
      if(phase==='gone')return [];
      const car=sample(distance), direction=pointing(sample(distance-2),sample(distance+2));
      const rear=sample(distance-config.trailerGap), rearHeading=pointing(rear,car);
      const hitch={x:car.x-direction.dx*22,y:car.y-direction.dy*22};
      const inMotion=phase==='approach'||phase==='depart';
      const carPose={...car,...direction,kind:'winter-tow-car',driving:inMotion};
      return [carPose,
        {...rear,...rearHeading,kind:'winter-tow-trailer',hitch,car:carPose,loading}];
    }
    reset();
    return {
      reset,near,begin,dispatch,finishWork,update,
      get phase(){return phase;},
      get locksPlayer(){return mode==='manual'&&phase!=='parked'&&phase!=='gone';},
      get playerHidden(){return mode==='manual'&&(phase==='approach'||phase==='depart');},
      get playerWorkPose(){return mode==='manual'&&phase==='shovelling'?{elapsed,progress:loading}:null;},
      workPose(person,elapsed){return shovelPose(person,getPoses()[1],elapsed);},
      get helper(){return mode==='helper'&&['walk_to_work','staged','walk_to_car'].includes(phase)?walker:null;},
      get poses(){return getPoses();}
    };
  }

  const trailerSprites = (() => {
    const map = {};
    if (typeof Image !== 'function') return map;
    const paths = {
      car: '../assets/park/trailer/aygo.png',
      trailer: '../assets/park/trailer/trailer.png'
    };
    for (const [k, src] of Object.entries(paths)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      map[k] = img;
    }
    return map;
  })();

  function draw(ctx, pose, {project, scale}) {
    const {x,y,dx,dy}=pose;
    const car=pose.kind==='winter-tow-car';
    if(!car&&pose.kind!=='winter-tow-trailer')return;
    function at(t,l,z=0){return project(x+dx*t-dy*l,y+dy*t+dx*l,z);}
    function poly(color,points) {
      ctx.beginPath();
      points.forEach(([t,l,z],i)=>{const p=at(t,l,z); if(i)ctx.lineTo(...p);else ctx.moveTo(...p);});
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    function stroke(color,a,b,thickness=1) {
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);
      ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,Math.round(thickness*scale));ctx.stroke();
    }
    function surface(bottom, top, sideColors, topColor) {
      const edgeY=i=>at(...bottom[i])[1]+at(...bottom[(i+1)%4])[1];
      for(const i of [0,1,2,3].sort((a,b)=>edgeY(a)-edgeY(b))) {
        const j=(i+1)%4;
        poly(sideColors[i], [bottom[i],bottom[j],top[j],top[i]]);
      }
      poly(topColor,top);
    }
    function rect(back,front,wide,z){return [[back,-wide,z],[front,-wide,z],[front,wide,z],[back,wide,z]];}
    const [sx,sy]=at(0,0);
    const sprite=trailerSprites[car?'car':'trailer'];
    if(sprite&&sprite.complete&&sprite.naturalWidth>0) {
      const clamp=(v,lim)=>Math.max(-lim,Math.min(lim,v));
      const carMetrics=(cp)=>{
        const [cx,cy]=project(cp.x,cp.y,0);
        const [fx,fy]=project(cp.x+cp.dx*12,cp.y+cp.dy*12,0);
        const [bx,by]=project(cp.x-cp.dx*12,cp.y-cp.dy*12,0);
        const vx=fx-bx, vy=fy-by, len=Math.hypot(vx,vy)||1;
        const faceRight=(vx/len)>0.25;
        const rawTilt=faceRight?Math.atan2(vy,vx):Math.atan2(-vy,-vx);
        const tilt=clamp(rawTilt,0.68);
        const w=Math.round(48*scale), h=Math.round(w*156/260);
        const lx=(faceRight?-0.46:0.46)*w, ly=-0.10*h;
        const towX=cx+lx*Math.cos(tilt)-ly*Math.sin(tilt);
        const towY=cy+lx*Math.sin(tilt)+ly*Math.cos(tilt);
        return {cx,cy,faceRight,tilt,w,h,towX,towY};
      };
      ctx.save();
      if(car) {
        const m=carMetrics(pose);
        ctx.save();
        ctx.translate(Math.round(m.cx),Math.round(m.cy));
        ctx.rotate(m.tilt);
        ctx.beginPath();
        ctx.ellipse(0,Math.round(1.5*scale),Math.max(5,20*scale),Math.max(2,5.5*scale),0,0,Math.PI*2);
        ctx.fillStyle='rgba(32,45,69,.26)';
        ctx.fill();
        if(m.faceRight)ctx.scale(-1,1);
        ctx.imageSmoothingEnabled=true;
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(sprite,Math.round(-m.w/2),Math.round(-m.h*0.86),m.w,m.h);
        ctx.restore();
        ctx.restore();
        return;
      }
      // Trailer: pin its hitch coupler directly onto the Toyota Aygo's rear towball!
      const cm=pose.car?carMetrics(pose.car):null;
      let towX, towY;
      if(cm) {
        towX=cm.towX; towY=cm.towY;
      } else if(pose.hitch) {
        [towX,towY]=project(pose.hitch.x,pose.hitch.y,3);
      } else {
        [towX,towY]=at(12,0,3);
      }
      const rx=sx-towX, ry=sy-towY;
      const faceRight=cm?cm.faceRight:(rx<0);
      const rawTrlTilt=faceRight?Math.atan2(-ry,-rx):Math.atan2(ry,rx);
      let tilt;
      if(cm) {
        let delta=rawTrlTilt-cm.tilt;
        while(delta>Math.PI)delta-=Math.PI*2;
        while(delta<-Math.PI)delta+=Math.PI*2;
        tilt=clamp(cm.tilt+clamp(delta,0.36),0.72);
      } else {
        tilt=clamp(rawTrlTilt,0.68);
      }
      const w=Math.round(38*scale), h=Math.round(w*156/260);
      const couplerU=14/260, couplerV=94/156;
      const cosT=Math.cos(tilt), sinT=Math.sin(tilt);
      const bedLocalX=(faceRight?-0.52:0.52)*w, bedLocalY=0.28*h;
      const shX=towX+bedLocalX*cosT-bedLocalY*sinT;
      const shY=towY+bedLocalX*sinT+bedLocalY*cosT;
      ctx.save();
      ctx.translate(Math.round(shX),Math.round(shY));
      ctx.rotate(tilt);
      ctx.beginPath();
      ctx.ellipse(0,0,Math.max(4,13*scale),Math.max(2,4.5*scale),0,0,Math.PI*2);
      ctx.fillStyle='rgba(32,45,69,.26)';
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(towX,towY);
      ctx.rotate(tilt);
      if(faceRight)ctx.scale(-1,1);
      ctx.imageSmoothingEnabled=true;
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(sprite,Math.round(-couplerU*w),Math.round(-couplerV*h),w,h);
      if(pose.loading>0) {
        const fill=Math.min(1,pose.loading);
        const mw=w*(0.32+0.24*fill), mh=h*(0.11+0.13*fill);
        const mx=w*(0.58-couplerU), my=h*(0.42-couplerV);
        ctx.fillStyle='#bfd5e2';
        ctx.beginPath();
        ctx.ellipse(mx,my,mw*0.52,mh*0.55,0,Math.PI,0);
        ctx.fill();
        ctx.fillStyle='#eef6fa';
        ctx.beginPath();
        ctx.ellipse(mx-w*0.02,my-h*0.02,mw*0.44,mh*0.46,0,Math.PI,0);
        ctx.fill();
      }
      ctx.fillStyle='#243040';
      ctx.beginPath();
      ctx.arc(0,0,Math.max(1.2,1.5*scale),0,Math.PI*2);
      ctx.fill();
      ctx.restore();
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.beginPath(); ctx.ellipse(sx,sy,Math.max(5,(car?21:14)*scale),Math.max(2,(car?8:6)*scale),0,0,Math.PI*2);
    ctx.fillStyle='rgba(32,45,69,.26)';ctx.fill();
    const wheelT=car?[-11,11]:[-3];
    for(const t of wheelT)for(const l of [-1,1]){
      const w=car?9:7, outer=l*(w+1), inner=l*(w-2);
      poly('#202b3b',[[t-3,outer,1],[t+3,outer,1],[t+3,outer,7],[t-3,outer,7]]);
      poly('#3c4c5d',[[t-1,outer,3],[t+1,outer,3],[t+1,outer,5],[t-1,outer,5]]);
      poly('#172434',[[t-3,outer,1],[t+3,outer,1],[t+3,inner,1],[t-3,inner,1]]);
    }
    if(car) {
      surface(rect(-18,18,8.5,4),rect(-18,18,8.5,9),['#244d58','#2d6365','#3d8482','#203f4e'],'#448d85');
      stroke('#aad5c4',at(10,-6.4,9.3),at(17,-6.4,9.3));
      surface(rect(-10,8,7.4,9),rect(-7,4,6,16),['#719fb4','#365675','#698fab','#2f455e'],'#5faaa0');
      stroke('#8ed6c8',at(-7,-5,16.1),at(4,-5,16.1));
      stroke('#21344a',at(-6,6.8,12),at(5,6.8,12));
      if(pose.driving)poly('#c8a58b',[[6,-3,12],[6,-.7,12],[5,-.6,14],[5,-2.8,14]]);
      for(const l of [-6.4,4.5]){
        poly('#fff0b3',[[18,l,7],[18,l+2,7],[18,l+2,9],[18,l,9]]);
        poly('#f07d77',[[-18,l,6],[-18,l+2,6],[-18,l+2,8],[-18,l,8]]);
      }
      stroke('#afb6b1',at(18,-6,4.5),at(18,6,4.5),1.3);
      stroke('#afb6b1',at(-18,-6,4.5),at(-18,6,4.5),1.3);
    } else {
      const hitch=project(pose.hitch.x,pose.hitch.y,5);
      stroke('#374659',at(11,-4,5),hitch,1.7);
      stroke('#374659',at(11,4,5),hitch,1.7);
      stroke('#aab6b4',at(11,0,6),hitch,1.2);
      surface(rect(-12,11,7.1,3),rect(-12,11,7.1,7),['#4b575d','#666d6f','#7e8586','#44535d'],'#acb6ba');
      poly('#6f797e',rect(-10,9,5.3,7.1));
      if(pose.loading>0) {
        const lift=1+pose.loading*2, end=-8+15*pose.loading;
        poly('#acc2cb',[[-9,-4,7.3],[end,-4,7.3],[end,4,7.3],[-9,4,7.3]]);
        poly('#e1edf0',[[-9,-3,7.5],[Math.min(end,-3),-3,7.6+lift],[end,-1,7.5],[end,2,7.5],[-6,3,7.6+lift]]);
        stroke('#b7d1da',at(-8,-1,8.2),at(Math.min(end,-1),-1,8.2));
      }
      for(const l of [-7,7])stroke('#d3d9d5',at(-12,l,8),at(11,l,8));
      stroke('#d3d9d5',at(-12,-7,8),at(-12,7,8));
      stroke('#9e484b',at(-12,-6,5),at(-12,-4,5),1.5);
      stroke('#9e484b',at(-12,4,5),at(-12,6,5),1.5);
    }
    ctx.restore();
  }

  // Gameplay motion: always show the scoop, throw and landing on both player paths.
  function drawShovel(ctx, pose, {project,scale,reducedMotion=false}) {
    if(!pose)return;
    const at=p=>project(p.x,p.y,p.z);
    const [hx,hy]=at(pose.hand), [bx,by]=at(pose.blade);
    const s=Math.max(.6,scale);
    ctx.save();
    ctx.lineCap='square';
    ctx.beginPath();ctx.moveTo(hx,hy);ctx.lineTo(bx,by);
    ctx.lineWidth=Math.max(1.8,2.15*s);ctx.strokeStyle='#293246';ctx.stroke();
    ctx.lineWidth=Math.max(1,1.2*s);ctx.strokeStyle='#bc8653';ctx.stroke();
    const rect=(color,x,y,w,h)=>{
      ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
    };
    rect('#263447',bx-3.1*s,by-1.2*s,6.3*s,4.3*s);
    rect('#9ab8c8',bx-2.1*s,by-.7*s,4.3*s,2.2*s);
    // Mitt over the handle keeps the shovel rooted to the worker.
    rect('#263447',hx-1.7*s,hy-1.7*s,3.4*s,3.4*s);
    rect('#d6aea1',hx-1.0*s,hy-1.0*s,2.0*s,2.0*s);
    if(pose.loaded)rect('#f5fcff',bx-2*s,by-2.5*s,4*s,2*s);
    if(pose.airborne){
      const [sx,sy]=at(pose.airborne);
      rect('#f5fcff',sx-1.8*s,sy-1.2*s,3.6*s,3*s);
      if(!reducedMotion){
        rect('#d9eff6',sx-3.2*s,sy+1*s,1.6*s,1.6*s);
        rect('#d9eff6',sx+2.6*s,sy-2.2*s,1.4*s,1.4*s);
      }
    }
    ctx.restore();
  }
  return Object.freeze({create,draw,drawShovel,shovelPose,cycleSeconds,config});
})();
