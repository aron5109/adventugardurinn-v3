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
  function drawBoltPath(ctx, pts, reveal, outerW, midW, coreW, alpha) {
    const visible = (pts.length - 1) * reveal;
    if (visible <= 0) return;
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        const u = Math.min(1, Math.max(0, visible - i + 1));
        if (u <= 0) break;
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
        ctx.lineTo(ax + (bx - ax) * u, ay + (by - ay) * u);
      }
    };
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = alpha * 0.32;
    ctx.lineWidth = outerW * 2.1; ctx.strokeStyle = '#4ea2ff'; trace(); ctx.stroke();
    ctx.globalAlpha = alpha * 0.85;
    ctx.lineWidth = outerW; ctx.strokeStyle = '#6cc6ff'; trace(); ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.lineWidth = midW; ctx.strokeStyle = '#c4f4ff'; trace(); ctx.stroke();
    ctx.lineWidth = coreW; ctx.strokeStyle = '#fffef0'; trace(); ctx.stroke();
  }
  function drawStrike(ctx,x,y,remaining,scale,still){
    if(remaining<=0)return;
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    const elapsed=Math.max(0,strikeDuration-remaining);
    const reveal=Math.min(1,.18+elapsed/(still?.44:.18));
    const fade=Math.min(1,remaining/.75);
    const pulse=still?1:(elapsed<.9?(.82+.18*Math.sin(elapsed*42)):(.72+.28*Math.cos(elapsed*22)));
    const alpha=fade*pulse;
    const alt=!still&&Math.floor(elapsed*14)%2===1;

    // Localized storm illumination column around impact and sky entry.
    const glow=ctx.createRadialGradient(0,-24,4,0,-36,115);
    glow.addColorStop(0,'rgba(198,238,255,'+(alpha*.42).toFixed(3)+')');
    glow.addColorStop(.45,'rgba(98,176,255,'+(alpha*.18).toFixed(3)+')');
    glow.addColorStop(1,'rgba(98,176,255,0)');
    ctx.fillStyle=glow;
    ctx.beginPath();ctx.arc(0,-36,115,0,Math.PI*2);ctx.fill();

    // Primary forked sky-to-gate lightning bolt (reaches high into the night sky).
    const main=alt
      ?[[-14,-280],[-4,-242],[-18,-204],[6,-168],[-12,-132],[10,-98],[-9,-66],[6,-38],[-5,-18],[0,0]]
      :[[-10,-280],[4,-240],[-14,-202],[9,-166],[-9,-130],[12,-96],[-7,-64],[8,-36],[-4,-16],[0,0]];
    const forkA=alt
      ?[[6,-168],[22,-146],[16,-126],[31,-108]]
      :[[9,-166],[26,-142],[19,-122],[34,-104]];
    const forkB=alt
      ?[[-12,-132],[-28,-108],[-22,-88],[-36,-72]]
      :[[-9,-130],[-26,-106],[-19,-86],[-33,-68]];
    const forkC=alt
      ?[[10,-98],[24,-78],[18,-62],[29,-48]]
      :[[12,-96],[26,-76],[20,-58],[32,-44]];

    drawBoltPath(ctx,main,reveal,8.2,4.2,2.0,alpha);
    if(reveal>.42)drawBoltPath(ctx,forkA,Math.min(1,(reveal-.42)/.35),4.2,2.1,1.0,alpha*.82);
    if(reveal>.56)drawBoltPath(ctx,forkB,Math.min(1,(reveal-.56)/.32),3.8,1.9,.9,alpha*.78);
    if(reveal>.70)drawBoltPath(ctx,forkC,Math.min(1,(reveal-.70)/.25),3.2,1.6,.8,alpha*.72);

    // Impact starburst, double electric shockwave ring, and flying sparks at the gate.
    if(reveal>=.95){
      const impact=Math.max(0,elapsed-(still?.36:.14));
      const burstAlpha=Math.max(0,1-impact/1.75)*fade;
      if(burstAlpha>0){
        const r1=6+Math.min(1,impact/.85)*26;
        const r2=3+Math.min(1,Math.max(0,impact-.12)/.95)*19;
        ctx.globalAlpha=burstAlpha*(still?.5:.85);
        ctx.lineWidth=2.6;ctx.strokeStyle='#a8ecff';
        ctx.beginPath();ctx.ellipse(0,1,r1,r1*.42,0,0,Math.PI*2);ctx.stroke();
        ctx.lineWidth=1.8;ctx.strokeStyle='#ffe99e';
        ctx.beginPath();ctx.ellipse(0,1,r2,r2*.42,0,0,Math.PI*2);ctx.stroke();

        // Crisp 8-ray electric flash star at impact point.
        const starR=(still?11:13+Math.sin(elapsed*46)*3)*Math.min(1,burstAlpha*1.4);
        ctx.globalAlpha=Math.min(1,burstAlpha*1.1);
        ctx.strokeStyle='#fffef2';ctx.lineWidth=2;
        for(let i=0;i<8;i++){
          const ang=i*Math.PI/4+(alt?.16:0), len=i%2===0?starR:starR*.58;
          ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(ang)*len,Math.sin(ang)*len*.68);ctx.stroke();
        }
        ctx.fillStyle='#fffef2';ctx.beginPath();ctx.arc(0,0,4.2*Math.min(1,burstAlpha*1.5),0,Math.PI*2);ctx.fill();

        // 10 crisp pixel sparks arcing outward from the struck gate.
        const sparks=[[-1,-1.1],[1,-1.2],[-1.3,-.6],[1.3,-.7],[-.6,-1.4],[.7,-1.5],[-1.5,-.2],[1.4,-.3],[-.9,-.9],[.9,-.8]];
        const t=Math.min(1.2,impact);
        for(let i=0;i<sparks.length;i++){
          const [vx,vy]=sparks[i];
          const px=vx*(12+t*26), py=vy*(10+t*20)+t*t*18;
          ctx.globalAlpha=Math.max(0,burstAlpha*(1-i*.05));
          ctx.fillStyle=i%2===0?'#fff5b8':'#9beeff';
          ctx.fillRect(Math.round(px-1.5),Math.round(py-1.5),3,3);
        }
      }
    }
    ctx.restore();
  }
  function drawDistantStrike(ctx,x,y,width,height,remaining,still){
    if(remaining<=0)return;
    // Edge marker gives the direction of the gate even when it is off-camera.
    const edgeX=Math.max(26,Math.min(width-26,x));
    const edgeY=Math.max(92,Math.min(height-98,y));
    const elapsed=Math.max(0,strikeDuration-remaining);
    const pulse=still?1:.8+.2*Math.sin(elapsed*18);
    ctx.save();
    ctx.globalAlpha=Math.min(1,remaining/.65);
    ctx.fillStyle='rgba(88,180,255,.26)';
    ctx.beginPath();ctx.arc(edgeX,edgeY,23*pulse,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#162844';ctx.strokeStyle='#ffe28a';ctx.lineWidth=2.2;
    ctx.beginPath();ctx.arc(edgeX,edgeY,18,0,Math.PI*2);ctx.fill();ctx.stroke();
    // Crisp contained mini lightning bolt inside the circular badge.
    const reveal=Math.min(1,.22+elapsed/(still?.55:.24));
    ctx.save();ctx.translate(edgeX,edgeY);
    drawBoltPath(ctx,[[3,-12],[-5,-1],[1,-1],[-4,12]],reveal,4.2,2.2,1.1,1);
    ctx.restore();
    const angle=Math.atan2(y-edgeY,x-edgeX);
    ctx.translate(edgeX,edgeY);ctx.rotate(angle);ctx.fillStyle='#ffe28a';
    ctx.beginPath();ctx.moveTo(28,0);ctx.lineTo(18,-5.5);ctx.lineTo(18,5.5);ctx.closePath();ctx.fill();
    ctx.restore();
  }
  return Object.freeze({create,marker,drawStrike,drawDistantStrike,strikeDuration});
})();
