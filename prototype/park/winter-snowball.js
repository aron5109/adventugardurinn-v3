// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson — sjálfstæð börn, snjóboltar og tímaáhrif.
const WINTER_SNOWBALL = (() => {
  const DURATION = 30;
  const PACE = .75;
  const WINDUP = .46;
  const RELEASE_POSE = .29;
  const BALL_SPEED = 98;
  const THROW_RANGE = 76;
  const BODY_RADIUS = 5.5;
  const KIDS = [
    {id:'snow-child-1', x:887,y:1052, coat:'#ad435a', bright:'#e4747f', shade:'#79364e', hat:'#7a3e86', scarf:'#f2ce65', pants:'#30445e', skin:'#f1b78a', hair:'#664333', route:[[0,0],[8,1],[10,10],[-2,11]], first:1.25, speed:11.4, rest:3.7},
    {id:'snow-child-2', x:925,y:1053, coat:'#337d88', bright:'#68b1b3', shade:'#295966', hat:'#b44f55', scarf:'#f7b985', pants:'#364059', skin:'#cc8a67', hair:'#543229', route:[[0,0],[5,-9],[13,-3],[9,10]], first:2.65, speed:10.6, rest:4.6},
    {id:'snow-child-3', x:899,y:1082, coat:'#ae783b', bright:'#dfac58', shade:'#805534', hat:'#344889', scarf:'#ebedb9', pants:'#4c435d', skin:'#e7ac89', hair:'#5e3a32', route:[[0,0],[-9,-5],[-14,4],[-3,7]], first:4.1, speed:12, rest:5.2},
    {id:'snow-child-4', x:941,y:1089, coat:'#544b91', bright:'#8477ba', shade:'#423a6d', hat:'#318376', scarf:'#caf0e0', pants:'#3e5874', skin:'#ad735e', hair:'#422b2c', route:[[0,0],[5,10],[14,7],[12,-4]], first:5.6, speed:10.8, rest:4.2}
  ];

  const key = t => t.id ?? t.character ?? t;
  const valid = t => t && Number.isFinite(t.x) && Number.isFinite(t.y);
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const clamp01 = n => Math.max(0,Math.min(1,n));
  function height(ball,t) {
    return 12 + (ball.endHeight-12)*t + 12*Math.sin(Math.PI*t);
  }

  function create({canWalk=()=>true}={}) {
    const kids=[], balls=[], flakes=[], slowed=new Map(), reactions=new Map();
    let clock=0;
    function reset() {
      clock=0;
      kids.splice(0,kids.length,...KIDS.map(k=>({...k,kind:'winter-kid',homeX:k.x,homeY:k.y,walkIndex:1,step:0,
        dx:1,dy:0,nextThrow:k.first,readyAt:Infinity,releaseUntil:0,waitingUntil:0,aim:null,fleeUntil:0,fleeCooldown:0,fleeX:0,fleeY:0})));
      balls.length=0;flakes.length=0;slowed.clear();reactions.clear();
    }
    reset();
    function nearest(k,candidates,range) {
      let found=null, best=range;
      for(const t of candidates) {
        if(!valid(t)||t===k)continue;
        const d=distance(k,t);
        if(d>6&&d<best){best=d;found=t;}
      }
      return found;
    }
    function walk(k,dt) {
      if(clock<k.waitingUntil)return;
      const [rx,ry] = k.route[k.walkIndex], x=k.x-k.homeX, y=k.y-k.homeY;
      const dx=rx-x,dy=ry-y,d=Math.hypot(dx,dy),move=Math.min(d,k.speed*dt);
      if(d<.18){k.walkIndex=(k.walkIndex+1)%k.route.length;k.waitingUntil=clock+.27;return;}
      const nx=k.x+dx/d*move,ny=k.y+dy/d*move;
      if(!canWalk(nx,ny)){k.walkIndex=(k.walkIndex+1)%k.route.length;k.waitingUntil=clock+.2;return;}
      k.x=nx;k.y=ny;k.dx=dx/d;k.dy=dy/d;k.step+=move;
    }
    function scare(k,threat,dt) {
      if(valid(threat)&&clock>=k.fleeCooldown&&distance(threat,k)<40){
        const x=k.x-threat.x,y=k.y-threat.y,d=Math.hypot(x,y);
        k.fleeX=d>.1?x/d:1;k.fleeY=d>.1?y/d:0;
        k.fleeUntil=clock+.86;k.fleeCooldown=clock+8;
        k.aim=null;k.readyAt=Infinity;k.releaseUntil=0;k.nextThrow=clock+2;
      }
      if(clock>=k.fleeUntil)return false;
      const move=dt*27,nx=k.x+k.fleeX*move,ny=k.y+k.fleeY*move;
      if(canWalk(nx,ny)){
        k.x=nx;k.y=ny;k.dx=k.fleeX;k.dy=k.fleeY;k.step+=move;
      }
      return true;
    }
    function aimAt(k,target) {
      const d=distance(k,target);
      if(d>.05){k.dx=(target.x-k.x)/d;k.dy=(target.y-k.y)/d;}
    }
    function burst(x,y,z) {
      for(let i=0;i<7;i++){
        const a=i*2.39996, speed=5+i;
        flakes.push({x,y,z,dx:Math.cos(a)*speed,dy:Math.sin(a)*speed,up:5+(i%4)*4,age:0});
      }
    }
    function update(dt,{targets=[],onHit=()=>{},enabled=true,throwing=true,hiddenKid=null,threat=null}={}) {
      if(!Number.isFinite(dt)||dt<=0)return;
      clock+=dt;
      for(const [id,until] of slowed)if(until<=clock)slowed.delete(id);
      for(const [id,until] of reactions)if(until<=clock)reactions.delete(id);
      // Never let an invisible projectile hit during a park closure. An
      // existing penalty still expires after 30 seconds of active game time.
      if(!enabled){
        balls.length=0;flakes.length=0;
        for(const k of kids){k.aim=null;k.readyAt=Infinity;k.nextThrow=Math.max(k.nextThrow,clock+.5);}
        return;
      }
      if(!throwing){
        balls.length=0;flakes.length=0;
        for(const k of kids){k.aim=null;k.releaseUntil=0;if(k.id!==hiddenKid&&!scare(k,threat,dt))walk(k,dt);}
        return;
      }
      const people=targets.filter(valid);
      const possibleHits=[...people,...kids];
      for(const k of kids){
        if(scare(k,threat,dt))continue;
        if(k.aim){
          const target=possibleHits.find(t=>key(t)===k.aim.id);
          if(clock>=k.readyAt){
            if(target&&distance(k,target)<THROW_RANGE+7){
              aimAt(k,target);
              const startX=k.x+k.dx*3,startY=k.y+k.dy*3, d=Math.hypot(target.x-startX,target.y-startY);
              balls.push({x:startX,y:startY,toX:target.x,toY:target.y, owner:k.id,
                endHeight:target.kind==='winter-kid'?9:13,life:Math.max(.16,d/BALL_SPEED),age:0});
              k.releaseUntil=clock+RELEASE_POSE;
            }
            k.nextThrow=clock+k.rest;k.readyAt=Infinity;k.aim=null;
          }
          continue;
        }
        if(clock<k.releaseUntil)continue;
        if(clock>=k.nextThrow){
          const target=nearest(k,people,THROW_RANGE)||nearest(k,kids,THROW_RANGE);
          if(target){k.aim={id:key(target)};k.readyAt=clock+WINDUP;aimAt(k,target);continue;}
        }
        walk(k,dt);
      }
      for(let i=balls.length-1;i>=0;i--){
        const ball=balls[i], from=clamp01(ball.age/ball.life);
        ball.age+=dt;
        const progress=clamp01(ball.age/ball.life);
        const vx=ball.toX-ball.x, vy=ball.toY-ball.y, norm=vx*vx+vy*vy;
        let hit=null;
        for(const target of possibleHits){
          const id=key(target);
          if(id===ball.owner)continue;
          const fraction=norm?((target.x-ball.x)*vx+(target.y-ball.y)*vy)/norm:progress;
          const t=Math.max(from,Math.min(progress,fraction));
          const z=height(ball,t);
          const isChild=target.kind==='winter-kid';
          if(z<3||z>(isChild?14.5:20))continue;
          const d=Math.hypot(target.x-ball.x-vx*t,target.y-ball.y-vy*t);
          if(d>BODY_RADIUS||(hit&&hit.t<t))continue;
          hit={target,id,t,z,isChild};
        }
        if(hit){
          const {target,id,t,z,isChild}=hit;
          burst(ball.x+vx*t,ball.y+vy*t,z);
          reactions.set(id,clock+.37);
          if(!isChild){
            const newSlow=!slowed.has(id);
            // Hits during the penalty neither stack nor move the expiry.
            if(newSlow)slowed.set(id,clock+DURATION);
            onHit(target,newSlow);
          }
          balls.splice(i,1);
        } else if(progress>=1){
          burst(ball.toX,ball.toY,4);
          balls.splice(i,1);
        }
      }
      for(let i=flakes.length-1;i>=0;i--){
        const f=flakes[i];
        f.age+=dt;
        if(f.age>=.48)flakes.splice(i,1);
      }
    }
    function remaining(target) {return target ? Math.max(0,(slowed.get(key(target))||0)-clock) : 0;}
    function pace(target) {return remaining(target)>0?PACE:1;}

    const kidSprites = (() => {
      const paths = {
        'snow-child-1:idle': '../assets/park/kids/kid1_idle.png',
        'snow-child-1:walk1': '../assets/park/kids/kid1_walk1.png',
        'snow-child-1:walk2': '../assets/park/kids/kid1_walk2.png',
        'snow-child-1:throw': '../assets/park/kids/kid1_throw.png',
        'snow-child-2:idle': '../assets/park/kids/kid2_idle.png',
        'snow-child-2:walk1': '../assets/park/kids/kid2_walk1.png',
        'snow-child-2:walk2': '../assets/park/kids/kid2_walk2.png',
        'snow-child-2:throw': '../assets/park/kids/kid2_throw.png',
        'snow-child-3:idle': '../assets/park/kids/kid3_idle.png',
        'snow-child-3:walk1': '../assets/park/kids/kid3_walk1.png',
        'snow-child-3:walk2': '../assets/park/kids/kid3_walk2.png',
        'snow-child-3:throw': '../assets/park/kids/kid3_throw.png',
        'snow-child-4:idle': '../assets/park/kids/kid4_idle.png',
        'snow-child-4:walk1': '../assets/park/kids/kid4_walk1.png',
        'snow-child-4:walk2': '../assets/park/kids/kid4_walk2.png',
        'snow-child-4:throw': '../assets/park/kids/kid4_throw.png'
      };
      const map = {};
      if (typeof Image !== 'function') return map;
      for (const [k, src] of Object.entries(paths)) {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
        map[k] = img;
      }
      return map;
    })();
    function kidSprite(id, pose) {
      const img = kidSprites[id + ':' + pose];
      return img && img.complete && img.naturalWidth > 0 ? img : null;
    }

    function drawKid(ctx,k,{project,scale}) {
      const [sx,sy]=project(k.x,k.y);
      if(ctx.canvas && (sx<-40||sx>ctx.canvas.width+40||sy<-30||sy>ctx.canvas.height+45))return;
      const aim=k.aim!==null, release=clock<k.releaseUntil, flinch=reactions.has(k.id);
      const [toX,toY]=project(k.x+k.dx*6,k.y+k.dy*6);
      const dx=toX-sx, dy=toY-sy;
      const facing=Math.abs(dx)>Math.abs(dy)?(dx>0?'E':'W'):(dy<0?'N':'S');
      const moving=clock>=k.waitingUntil&&!aim&&!release;
      const step=moving?Math.floor(k.step/.95)%8:0;
      const progress=aim?1-(k.readyAt-clock)/WINDUP:release?1-(k.releaseUntil-clock)/RELEASE_POSE:-1;
      const unit=Math.max(.65,scale*.87);
      ctx.save();
      ctx.fillStyle='rgba(40,61,101,.20)';ctx.beginPath();
      ctx.ellipse(sx,sy,5.5*unit,1.55*unit,0,0,Math.PI*2);ctx.fill();
      const walkPoses=['walk1','idle','walk2','idle'];
      const pose=(aim||release)?'throw':(moving?walkPoses[Math.floor(k.step/2.1)%4]:'idle');
      const img=kidSprite(k.id,pose)||kidSprite(k.id,'idle');
      if(img){
        const h=23*scale, w=h*220/330;
        const bob=moving?-Math.abs(Math.sin(k.step*1.1))*1.1*scale:(flinch?-1.6*scale:0);
        // Wind up over the back foot, then recover from the follow-through.
        const t=clamp01(progress);
        const lean=aim?-.16*t:release?.22*(1-t):0;
        ctx.translate(Math.round(sx),Math.round(sy+bob));
        ctx.rotate((dx>=0?1:-1)*lean);
        if(dx>0)ctx.scale(-1,1);
        ctx.imageSmoothingEnabled=true;
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(img,-w/2,-h*308/330,w,h);
      } else {
        globalThis.WinterChildrenArt.draw(ctx,Math.round(sx),Math.round(sy),k,step,aim,release,scale*.86,facing,flinch,progress,moving);
      }
      ctx.restore();
    }
    function drawEffects(ctx,{project,scale,reducedMotion=false}) {
      const p=Math.max(1,Math.round(scale));
      ctx.save();
      for(const ball of balls){
        const t=clamp01(ball.age/ball.life);
        const x=ball.x+(ball.toX-ball.x)*t,y=ball.y+(ball.toY-ball.y)*t;
        const [px,py]=project(x,y,height(ball,t)), [gx,gy]=project(x,y);
        ctx.fillStyle='#425c7550';ctx.fillRect(gx-p,gy,2*p,p);
        ctx.fillStyle='#9ebcd5';ctx.fillRect(px-2*p,py-p,4*p,3*p);
        ctx.fillStyle='#fbfdff';ctx.fillRect(px-p,py-2*p,2*p,3*p);
        ctx.fillStyle='#e1f3ff';ctx.fillRect(px-2*p,py-p,p,p);
      }
      for(const f of flakes){
        const elapsed=reducedMotion?0:f.age;
        const [x,y]=project(f.x+f.dx*elapsed,f.y+f.dy*elapsed,Math.max(1,f.z+elapsed*f.up-22*elapsed**2));
        ctx.globalAlpha=1-f.age/.48;
        ctx.fillStyle='#e7f9ff';ctx.fillRect(x+ (reducedMotion?f.dx*.18:0),y+(reducedMotion?f.dy*.18:0),p,p);
      }
      ctx.restore();
    }
    const api = {kids,balls,reset,update,remaining,pace,drawKid,drawEffects,reacting:t=>!!t&&reactions.has(key(t))};
    return api;
  }
  return {DURATION,PACE,create};
})();
