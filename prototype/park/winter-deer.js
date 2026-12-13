// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

const WINTER_DEER=(()=>{
  const strikeDuration=2.6;
  const places=[[1250,905],[1290,946],[1255,1000]], distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const point=([x,y])=>({x,y});
  function create({animals,gate,canWalk}){
    const inside={x:gate.x-14,y:gate.y}, outside={x:gate.x+16,y:gate.y};
    let phase,deer,delay,flash,leader;
    function reset(){phase='idle';deer=[];delay=0;flash=0;leader=null;}
    reset();
    function start(clock,still){if(phase!=='idle')return false;deer=animals(clock,still).map((d,i)=>({...d,state:'flee',route:[inside,outside,point(places[i])],stride:i*.13}));phase='broken';flash=strikeDuration;return true;}
    function step(d,p,dt,speed,check=false){
      const len=distance(d,p),n=Math.min(len,dt*speed);
      if(len<.01)return true;
      const dx=(p.x-d.x)/len,dy=(p.y-d.y)/len;
      const x=d.x+dx*n,y=d.y+dy*n;
      if(check&&!canWalk(x,y))return false;
      d.x=x;d.y=y;d.dx=dx;d.dy=dy;d.stride+=n*.037;d.frame=Math.floor(d.stride*12)%12;
      return n>=len-.01;
    }
    const count=()=>deer.filter(d=>d.state==='home').length;
    function update(dt,player,patrol=true){
      if(!Number.isFinite(dt)||dt<=0)return [];
      flash=Math.max(0,flash-dt);
      const notes=[];
      if(phase==='repairing'&&(delay-=dt)<=1e-6){phase='herd';notes.push('Hliðið er heilt. Sæktu hreindýrin eitt í einu.');}
      for(const d of deer){
        if(['flee','return'].includes(d.state)&&d.route.length){
          if(step(d,d.route[0],dt,d.state==='flee'?57:43))d.route.shift();
          if(!d.route.length){d.state=d.state==='flee'?'loose':'home';d.frame=0;
            if(d.state==='home'){d.home={x:d.x,y:d.y};d.orbit=0;leader=null;const returned=count();if(returned===deer.length){phase='close';notes.push('Öll þrjú hreindýrin eru komin heim. Lokaðu hliðinu!');}else notes.push(returned+' af 3 hreindýrum komin heim.');}}
        }else if(d.state==='follow'&&player){
          if(distance(player,outside)<24&&distance(d,outside)<34){d.state='return';d.route=[outside,inside,{x:gate.x-45-d.i*15,y:gate.y+(d.i-1)*23}];}
          else if(distance(d,player)>11) step(d,player,dt,56,true);
          else d.frame=0;
        }else if(d.state==='home'&&patrol){
          d.orbit+=dt*(.65+d.i*.07);
          step(d,{x:d.home.x+12*Math.sin(d.orbit),y:d.home.y+7*(1-Math.cos(d.orbit))},dt,15);
        }else if(d.state==='home')d.frame=0;
      }
      return notes;
    }
    function choice(player){
      if(!player)return null;
      if(phase==='broken'&&distance(player,outside)<=25)return {text:'Gera við hliðið · F',run:()=>{if(phase!=='broken'||distance(player,outside)>25)return;phase='repairing';delay=2.5;}};
      const nearLatch=()=>player.x>=gate.x+6&&distance(player,outside)<=25;
      if(phase==='close'&&nearLatch())return {text:'Loka hreindýrahliðinu · F',run:()=>{
        if(phase!=='close'||!nearLatch())return null;
        phase='done';return 'Hliðinu er lokað. Hreindýrin eru örugg.';
      }};
      if(phase==='repairing'&&distance(player,outside)<=25)return {text:'Geri við hliðið …',disabled:true};
      if(phase==='herd'&&!leader){
        const d=deer.filter(o=>o.state==='loose'&&distance(player,o)<=20).sort((a,b)=>distance(a,player)-distance(b,player))[0];
        if(d)return {text:'Leiða hreindýr að hliðinu · F',run:()=>{if(phase!=='herd'||leader||d.state!=='loose'||distance(player,d)>20)return;leader=d;d.state='follow';return 'Hreindýrið fylgir þér. Gakktu að hliðinu.';}};
      }
      return null;
    }
    return {start,update,choice,reset,get phase(){return phase;},get count(){return count();},get deer(){return deer;},get flash(){return flash;},get gateBroken(){return phase==='broken'||phase==='repairing';},get gateClosed(){return phase==='done';},get active(){return ['broken','repairing','herd','close'].includes(phase);}};
  }
  function marker(ctx,x,y,label){
    ctx.save();ctx.fillStyle='#13243b';ctx.strokeStyle='#ffe2a0';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(x,y,7,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#ffe2a0';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 10px system-ui';ctx.fillText(label,x,y+.4);ctx.restore();
  }
  function drawStrike(ctx,x,y,remaining,scale,still){
    if(remaining<=0)return;
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    const elapsed=Math.max(0,strikeDuration-remaining);
    const reveal=Math.min(1,.16+elapsed/(still?.55:.27));
    const points=[[-6,-68],[1,-54],[-9,-43],[4,-31],[-6,-17],[2,-11],[0,0]];
    ctx.beginPath();ctx.moveTo(...points[0]);
    const visible=(points.length-1)*reveal;
    for(let i=1;i<points.length;i++){
      const u=Math.min(1,Math.max(0,visible-i+1));
      if(u<=0)break;
      const [ax,ay]=points[i-1],[bx,by]=points[i];
      ctx.lineTo(ax+(bx-ax)*u,ay+(by-ay)*u);
    }
    ctx.globalAlpha=Math.min(1,remaining/.65);
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.lineWidth=7;ctx.strokeStyle='#89baff';ctx.stroke();
    ctx.lineWidth=3;ctx.strokeStyle='#fff4b6';ctx.stroke();
    if(reveal===1&&elapsed<1.35){
      const r=4+Math.min(1,Math.max(0,elapsed-(still?.47:.23)))*18;
      ctx.globalAlpha=Math.max(0,(1.35-elapsed)/1.35)*(still?.44:.74);
      ctx.beginPath();ctx.ellipse(0,0,r,r*.42,0,0,Math.PI*2);
      ctx.lineWidth=2;ctx.strokeStyle='#ffe4a1';ctx.stroke();
    }
    ctx.restore();
  }
  function drawDistantStrike(ctx,x,y,width,height,remaining,still){
    if(remaining<=0)return;
    // Edge marker gives the direction of the gate even when it is off-camera.
    const edgeX=Math.max(24,Math.min(width-24,x));
    const edgeY=Math.max(92,Math.min(height-98,y));
    ctx.save();
    ctx.fillStyle='#1c3152';ctx.strokeStyle='#ffdc83';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(edgeX,edgeY,18,0,Math.PI*2);ctx.fill();ctx.stroke();
    drawStrike(ctx,edgeX+3,edgeY+13,remaining,.42,still);
    const angle=Math.atan2(y-edgeY,x-edgeX);
    ctx.translate(edgeX,edgeY);ctx.rotate(angle);ctx.fillStyle='#ffdc83';
    ctx.beginPath();ctx.moveTo(27,0);ctx.lineTo(17,-5);ctx.lineTo(17,5);ctx.closePath();ctx.fill();
    ctx.restore();
  }
  return Object.freeze({create,marker,drawStrike,drawDistantStrike,strikeDuration});
})();
