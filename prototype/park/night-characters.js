// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson. Hreyfanlegar persónur Aðventugarðsins.
const NIGHT_CHARACTERS = (() => {
  'use strict';
  const TAU = Math.PI * 2;
  const rect = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
  function poly(c, color, points) {
    c.fillStyle = color; c.beginPath();
    points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
    c.closePath(); c.fill();
  }
  function stroke(c, color, width, points) {
    c.strokeStyle = color; c.lineWidth = width; c.beginPath();
    points.forEach(([x,y],i) => i ? c.lineTo(x,y) : c.moveTo(x,y)); c.stroke();
  }
  const imageCache = new Map();
  function drawFrame(ctx, key, w, h, render, x, y, dw, dh) {
    let frame = imageCache.get(key);
    if (!frame) {
      frame = document.createElement('canvas'); frame.width = w; frame.height = h;
      const c = frame.getContext('2d'); c.imageSmoothingEnabled = false; render(c);
      imageCache.set(key, frame);
    }
    ctx.drawImage(frame, Math.round(x), Math.round(y), Math.max(1, Math.round(dw)), Math.max(1, Math.round(dh)));
  }
  const hutJobs = {
    2: {coat:'#9a3930', light:'#c45840', hat:'#ae3439', band:'#7d6b40', face:'#ffc889', hair:'#733d29', job:'cookie'},
    3: {coat:'#2b405e', light:'#466785', hat:'#304665', band:'#c5a47d', face:'#e7ab76', hair:'#ead0aa', job:'cocoa'},
    4: {coat:'#43504a', light:'#6b7760', hat:'#9b8c79', band:'#e4c3a1', face:'#ffc895', hair:'#ddd0bb', job:'knit'},
    5: {coat:'#7f4053', light:'#a95d73', hat:'#593330', band:'#c98c45', face:'#d68c60', hair:'#5b3027', job:'bauble'}
  };
  function jar(c,x,y,w,h,color) {
    rect(c,'#36231e',x,y,w,h); rect(c,color,x+1,y+2,w-2,h-3);
    rect(c,'#b78762',x+1,y+1,w-2,1); rect(c,'#f4d292',x+1,y+3,1,h-5);
  }
  function hutWindow(c,id,frame) {
    const j = hutJobs[id], f = frame % 8;
    // Keep the original chalet's frame, garland, pendant lights and sill.
    poly(c,'#4d2b20',[[24,38],[87,38],[89,78],[15,78]]);
    poly(c,'#76502d',[[25,40],[85,40],[87,76],[19,76]]);
    poly(c,'#ab6b33',[[26,42],[83,42],[85,72],[21,72]]);
    for (let x=29;x<85;x+=7) rect(c, x%3 ? '#a16433' : '#bc7940',x,43,1,29);
    rect(c,'#c98745',25,44,58,2); rect(c,'#6c3a23',23,58,61,3);
    rect(c,'#e0a355',23,58,61,1);
    for (let k=0;k<4;k++) {
      if(id===2) {
        rect(c,'#da9a55',27+k*3,52+(k%2),4,3);
        jar(c,22+k*4,66,4,10,['#d4a962','#e6bd81','#b67841','#cb854a'][k]);
      } else if (id===3) {
        jar(c,28+k*3,47-k%2,3,10,['#efd2a3','#bc5c36','#dd9546','#ead1a4'][k]);
        rect(c,'#e19d63',22+k*3,70-k%2,3,6);
      } else if (id===4) {
        rect(c,['#bd6745','#644956','#545e4a','#dcad70'][k],27,48+k*2,12-k%2,3);
        jar(c,21+k*4,66,4,11,['#a63d34','#5a78a1','#e0bc81','#ae8060'][k]);
      } else {
        rect(c,'#eac56e',27+k*3,49+k%2,2,6);
        rect(c,['#b34538','#d4a145','#557357','#be4643'][k],23+k*3,68-k%2,3,3);
      }
    }
    jar(c,77,65,8,12,id===3?'#d9b79b':'#d38952');
    rect(c,'#a16b39',19,76,66,2);
    const x=54+(f===3||f===4?1:0), y=53+(f===7?1:0), reach=[0,2,4,6,6,4,2,0][f];
    poly(c,'#302324',[[x-8,y+8],[x+8,y+8],[x+13,y+23],[x-12,y+23]]);
    poly(c,j.coat,[[x-7,y+10],[x+7,y+10],[x+11,y+23],[x-10,y+23]]);
    rect(c,j.light,x-4,y+14,9,2); rect(c,j.band,x-4,y+17,8,1);
    if (id!==5) for(let k=-3;k<=3;k+=3) rect(c,'#dbc3a0',x+k,y+14,1,3);
    poly(c,j.hair,[[x-7,y-7],[x+6,y-8],[x+8,y-1],[x+7,y+8],[x-6,y+8],[x-8,y+3]]);
    rect(c,j.face,x-5,y-4,11,12); rect(c,'#d48a61',x+4,y-3,2,9);
    if(id===3) { poly(c,j.hair,[[x-6,y+1],[x-2,y+5],[x+3,y+4],[x+7,y+1],[x+6,y+8],[x-4,y+9]]); }
    if(id===4) rect(c,j.hair,x-7,y-5,3,9);
    rect(c,'#372124',x-2,y,2,f===6?1:2); rect(c,'#372124',x+3,y,2,f===6?1:2);
    rect(c,'#a04c38',x+1,y+5,3,1); rect(c,'#e48865',x-4,y+3,2,1);
    if(id!==5) {
      poly(c,'#3d2925',[[x-8,y-5],[x-7,y-10],[x-1,y-13],[x+5,y-12],[x+8,y-7],[x+8,y-4]]);
      poly(c,j.hat,[[x-7,y-6],[x-5,y-10],[x,y-12],[x+5,y-10],[x+7,y-6]]);
      rect(c,j.band,x-7,y-6,14,2);
    } else {
      for(const [ox,oy] of [[-7,-7],[-4,-10],[1,-10],[5,-8],[6,-4],[-7,1]]) rect(c,j.hat,x+ox,y+oy,4,4);
      rect(c,j.band,x-1,y+9,9,2);
    }
    const tx = x-14+Math.round(reach*.45), ty=y+16-reach;
    stroke(c,'#342522',5,[[x-7,y+13],[tx+1,ty+2]]);
    stroke(c,j.coat,3,[[x-7,y+13],[tx+1,ty+2]]);
    rect(c,j.face,tx-1,ty-1,4,3); rect(c,j.face,x+4,y+21,5,2);
    if(j.job==='cookie') {
      rect(c,'#744524',tx-4,ty-6,5,5);
      rect(c,'#e6a954',tx-3,ty-7,4,7); rect(c,'#f2bc65',tx-5,ty-4,7,2);
      rect(c,'#6f3d2d',tx-2,ty-6,1,1); rect(c,'#6f3d2d',tx-1,ty-2,1,1);
    } else if(j.job==='cocoa') {
      poly(c,'#ffe0b0',[[tx-4,ty-3],[tx,ty-3],[tx-1,ty+3],[tx-3,ty+3]]);
      if(f>=2 && f<=5) rect(c,'#ce945f',tx-3,ty+2,1,5);
      rect(c,'#702b2c',tx-7,73,6,4); rect(c,'#f49a73',tx-7,72,6,1);
    } else if(j.job==='knit') {
      rect(c,'#dbab8b',tx-4,ty+3,8,5); rect(c,'#b86551',tx-3,ty+3,6,2);
      stroke(c,'#fae7b9',1,[[tx-5,ty-5],[tx+1,ty+5]]);
      stroke(c,'#f8e5ac',1,[[tx+4,ty-2],[tx-2,ty+4]]);
    } else {
      rect(c,'#c3a45b',tx-2,ty-6,2,2); rect(c,'#bc323a',tx-4,ty-4,6,5);
      rect(c,'#e5684f',tx-4,ty-4,3,2); rect(c,'#ffb17b',tx-3,ty-4,1,1);
    }
    if(f%4===2) rect(c,'#fff4af',31,39,1,2);
    if(f%4===3) rect(c,'#fff4af',81,41,1,2);
    if(id===2||id===3) { // Steam over warm stall counters.
      for(let n=0;n<2;n++) {
        const ySteam=70-(f+n*3)%8; const xSteam=30+n*42+(f%4===0?1:0);
        rect(c,'rgba(254,226,195,.55)',xSteam,ySteam,2,1);
        rect(c,'rgba(254,226,195,.4)',xSteam+1,ySteam-1,1,1);
      }
    }
  }

  // Archived 13-character art set for reproducible exports. It is not drawn on the stage.
  const lads = Object.freeze([
    ['Stekkjastaur','#9b3946','#d56a5c','#a3c5bd','staff',20],
    ['Giljagaur','#555779','#7887b4','#d2d9d8','milk',18],
    ['Stúfur','#666d47','#8e995a','#e4d293','pan',14],
    ['Þvörusleikir','#823945','#c46a60','#dfbd84','spoon',22],
    ['Pottaskefill','#635675','#9c79a9','#e2b189','pot',18],
    ['Askasleikir','#35556b','#6097a1','#cae1eb','bowl',17],
    ['Hurðaskellir','#893d35','#c5654c','#e1c493','knock',20],
    ['Skyrgámur','#4e6855','#78a66e','#e1ddc0','skyr',19],
    ['Bjúgnakrækir','#7d474f','#b96c73','#e9ad87','sausage',19],
    ['Gluggagægir','#4f5869','#8296b9','#bbd4e7','peek',18],
    ['Gáttaþefur','#6f466c','#a56e9a','#e0b584','nose',19],
    ['Ketkrókur','#746445','#aaa061','#d7c89c','hook',20],
    ['Kertasníkir','#854441','#cd7972','#f6d68f','candle',17]
  ].map(([name,coat,trim,scarf,prop,height])=>Object.freeze({name,coat,trim,scarf,prop,height})));
  function prop(c,p,x,y) {
    switch(p) {
      case 'staff': rect(c,'#c69567',x,y-6,1,12); break;
      case 'milk': rect(c,'#d5e3de',x-1,y-3,4,5); rect(c,'#81aebb',x-1,y+1,4,1); break;
      case 'pan': rect(c,'#b8ae9d',x-3,y-1,6,1); rect(c,'#534d55',x-3,y,5,3); break;
      case 'spoon': rect(c,'#d0a577',x,y-5,1,8); rect(c,'#e0b687',x-1,y-6,3,3); break;
      case 'pot': rect(c,'#8099a5',x-3,y-2,6,4); rect(c,'#d4ded7',x-3,y-3,6,1); break;
      case 'bowl': rect(c,'#e1b374',x-3,y-1,6,1); rect(c,'#8f593d',x-2,y,4,3); break;
      case 'knock': rect(c,'#c58c6c',x-1,y-2,3,2); break;
      case 'skyr': rect(c,'#eee3d0',x-2,y-3,4,5); rect(c,'#7f9bb6',x-2,y-3,4,1); break;
      case 'sausage': poly(c,'#d1806a',[[x-3,y-2],[x-1,y+2],[x+1,y+2],[x+3,y-3],[x+1,y-3],[x,y],[x-1,y-2]]); break;
      case 'hook': stroke(c,'#c9bfac',1,[[x,y+5],[x,y-4],[x+2,y-5],[x+4,y-4],[x+4,y-2]]); break;
      case 'candle': rect(c,'#ffd27f',x,y-4,2,6); rect(c,'#ffefae',x,y-7,1,2); break;
    }
  }
  function lad(c,l,x,y,phase) {
    const swing=[-1,0,1,1,0,-1,-1,0][phase%8], step=phase%4<2?1:-1;
    const beat=phase%8===2||phase%8===3,singing=phase%4!==0;
    x+=swing; y-=Number(beat)*2;
    rect(c,'rgba(29,19,32,.5)',x-4,y,9,2);
    rect(c,'#322731',x-3+step,y-4,3,4); rect(c,'#322731',x+1-step,y-4,3,4);
    rect(c,'#725043',x-4+step,y-1,3,2); rect(c,'#725043',x+2-step,y-1,3,2);
    const head=y-l.height+6;
    poly(c,'#42282c',[[x-4,head+3],[x+4,head+3],[x+5,y-4],[x-5,y-4]]);
    rect(c,l.coat,x-4,head+4,8,y-head-8); rect(c,l.trim,x-3,head+6,2,Math.max(2,y-head-11));
    rect(c,'#e5cfb7',x-4,y-5,8,1); rect(c,l.scarf,x-3,head+5,6,2);
    const armY=head+6+swing;
    stroke(c,'#382630',3,[[x+3,head+6],[x+6,armY]]);
    stroke(c,l.trim,2,[[x+3,head+6],[x+6,armY]]);
    rect(c,'#f1c791',x+6,armY-1,2,2); prop(c,l.prop,x+8,armY);
    stroke(c,l.coat,2,[[x-4,head+6],[x-6,head+8-swing]]);
    rect(c,l.scarf,x-7,head+7-swing,2,2);
    rect(c,'#eeb685',x-3,head-2,7,6);
    if(l.prop==='nose') rect(c,'#eeb685',x+3,head,2,2);
    rect(c,'#412831',x+(l.prop==='peek'?-2:-1),head,1,1);
    if (l.prop==='peek') rect(c,'#412831',x+2,head,1,1);
    poly(c,'#ebdcbe',[[x-3,head+2],[x+3,head+2],[x+3,head+4],[x,head+6],[x-3,head+4]]);
    if(singing) rect(c,'#643843',x,head+3,2,1+(phase%3===0?1:0));
    poly(c,l.trim,[[x-4,head-2],[x-3,head-5],[x-1,head-6],[x+2,head-5],[x+4,head-2]]);
    rect(c,l.scarf,x-4,head-2,8,1); rect(c,'#f3e2c5',x-1+(l.height%3),head-6,2,1);
  }
  // Archived redraw retained for reproducible exports. Live art comes from stage-motion.js.
  const stageLeads=Object.freeze([
    {x:56,w:11,h:34,coat:'#a82f37',light:'#df5c50',scarf:true},
    {x:87,w:9,h:38,coat:'#922d38',light:'#ce514b'},
    {x:118,w:11,h:36,coat:'#aa372f',light:'#e46b49',guitar:true}
  ]);
  function lead(c,p,i,frame) {
    const f=(frame+i*2)%8,sway=[0,1,2,1,0,-1,-2,-1][f];
    const x=p.x+sway,y=130,h=y-p.h+4-Number(f===2||f===3)*2,w=p.w;
    const dark='#33232c',fur='#f5dcad';
    rect(c,'#3e2b31',p.x-11,y-2,23,3);
    for(const side of [-1,1]){
      const foot=p.x+side*(4+(f%3));
      stroke(c,dark,6,[[x+side*4,y-13],[foot,y-4]]);
      stroke(c,'#70383d',3,[[x+side*4,y-13],[foot,y-5]]);
      rect(c,'#24212a',foot-3,y-5,6,5);rect(c,'#76534a',foot-3,y-1,6,1);
    }
    poly(c,dark,[[x-w+3,h+6],[x+w-3,h+6],[x+w,y-9],[x-w,y-9]]);
    poly(c,p.coat,[[x-w+4,h+7],[x+w-4,h+7],[x+w-1,y-10],[x-w+1,y-10]]);
    stroke(c,p.light,2,[[x-w+5,h+10],[x-w+3,y-12]]);
    rect(c,'#a17767',x-w+1,y-12,2*w-2,3);rect(c,fur,x-w+2,y-12,2*w-4,1);
    rect(c,'#482b32',x-w+2,y-17,2*w-4,3);rect(c,'#d6a861',x-2,y-17,4,3);
    rect(c,dark,x-1,y-16,2,1);
    const side=i===0?-1:1, hx=x+side*11, hy=h+15+sway;
    stroke(c,dark,6,[[x+side*6,h+10],[hx,hy]]);
    stroke(c,p.light,3,[[x+side*6,h+10],[hx,hy]]);
    rect(c,fur,hx-2,hy-1,4,2);rect(c,'#ecb18b',hx-1,hy+1,3,2);
    poly(c,dark,[[x-7,h-2],[x-5,h-8],[x+4,h-9],[x+8,h-2],[x+7,h+6],[x+3,h+11],[x-5,h+10],[x-7,h+5]]);
    poly(c,p.light,[[x-6,h-3],[x-3,h-8],[x+3,h-8],[x+7,h-3]]);
    rect(c,fur,x-6,h-3,13,2);rect(c,'#fff1d7',x-4,h-8,4,1);
    rect(c,'#eab183',x-5,h-1,10,6);rect(c,'#ffc49b',x+2,h+1,5,3);
    rect(c,'#49323a',x+1,h,1,2);rect(c,'#c27a6e',x-4,h+2,2,2);
    poly(c,'#b49984',[[x-6,h+2],[x+6,h+3],[x+6,h+7],[x+2,h+12],[x-3,h+10],[x-6,h+7]]);
    poly(c,fur,[[x-5,h+3],[x+5,h+4],[x+3,h+9],[x-2,h+9],[x-5,h+6]]);
    if(f>1)rect(c,'#642f3e',x+2,h+5,2,2);
    if(p.scarf)stroke(c,'#e2c897',2,[[x-5,h+10],[x-3,h+14],[x-4,h+19]]);
    if(p.guitar){
      const gy=h+18,strum=frame%4-1;
      stroke(c,'#45303b',4,[[x-3,gy+1],[x+15,gy-7]]);
      stroke(c,'#c69c62',2,[[x-3,gy+1],[x+15,gy-7]]);
      poly(c,'#583232',[[x-10,gy-3],[x-4,gy-6],[x+3,gy-5],[x+6,gy-1],[x+3,gy+4],[x-4,gy+6],[x-10,gy+3]]);
      poly(c,'#d59043',[[x-9,gy-2],[x-3,gy-5],[x+3,gy-4],[x+5,gy-1],[x+2,gy+3],[x-4,gy+5],[x-9,gy+2]]);
      rect(c,'#7b4735',x-2,gy-2,4,4);stroke(c,'#ffcb75',.7,[[x-5,gy+2],[x+14,gy-7]]);
      rect(c,'#f6bf90',x-4,gy+strum,3,2);rect(c,'#f6bf90',x+9,gy-6,3,2);
    }else{
      const mx=p.x+9,my=h+5;
      stroke(c,'#42313d',2,[[mx,my+3],[mx,128],[mx-4,131]]);
      stroke(c,'#a38884',1,[[mx,my+3],[mx,128]]);
      stroke(c,'#332634',3,[[x+5,my],[mx+1,my+2]]);
      rect(c,'#ae9994',mx-2,my+1,2,1);
    }
  }
  function drawStageLead(c,p,i,frame){
    // Compensate for the stage atlas shrinking more than the walking sprites.
    // Keep each performer's feet registered to the same plank in every pose.
    c.save();c.translate(p.x,130-i);c.scale(1.12,1.76);c.translate(-p.x,-130);
    lead(c,p,i,frame);
    c.restore();
  }
  function drawBuilding(ctx, place, {x,y,width,height,time=0,reducedMotion=false}) {
    if(!hutJobs[place.id])return false;
    const frame=reducedMotion?0:Math.floor(Math.max(0,time)*5)%8;
    drawFrame(ctx,'building'+place.id+':'+frame,120,103,
      c=>hutWindow(c,place.id,frame),x-width/2,y-height,width,height);
    return true;
  }

  const bounds = Object.freeze({minX:1066,maxX:1198,minY:881,maxY:992});
  const profiles=Object.freeze([
    Object.freeze({cx:1101,cy:914,rx:22,ry:16,period:9.6,phase:.7,coat:'#765448',gloss:'#a0785d',mane:'#d0ad89',antlers:2,size:0.96}),
    Object.freeze({cx:1164,cy:914,rx:20,ry:17,period:10.8,phase:3.6,coat:'#8c6553',gloss:'#b78b6a',mane:'#e1bea0',antlers:3,size:1.08}),
    Object.freeze({cx:1133,cy:960,rx:34,ry:16,period:12.9,phase:1.4,coat:'#684c49',gloss:'#906859',mane:'#c6a083',antlers:1,size:.89})
  ]);
  const DEER_FRAMES=12, DEER_CYCLES_PER_SECOND=1.4;
  function reindeer(time=0,reducedMotion=false) {
    const elapsed=reducedMotion?0:Math.max(0,time);
    return profiles.map((p,i)=>{
      // Each deer occupies its own part of the paddock and varies pace and heading.
      const t=p.phase+elapsed/p.period*TAU;
      const turn=t+.23*Math.sin(t+i), turnRate=1+.23*Math.cos(t+i);
      const x=p.cx+p.rx*Math.cos(turn)+2*Math.sin(2*t+i);
      const y=p.cy+p.ry*Math.sin(turn)+3*Math.sin(2*t+i);
      const dx=-Math.sin(turn)*p.rx*turnRate+4*Math.cos(2*t+i);
      const dy=Math.cos(turn)*p.ry*turnRate+6*Math.cos(2*t+i);
      const stride=elapsed*DEER_CYCLES_PER_SECOND+.17*Math.sin(t+i)+i/3;
      return {kind:'night-reindeer',i,x,y,dx:dx/20,dy:dy/20,
        frame:reducedMotion?0:Math.floor(stride*DEER_FRAMES+DEER_FRAMES)%DEER_FRAMES};
    });
  }
  function legPose(frame,offset,hipX,hind) {
    const t=((frame+offset)%DEER_FRAMES)/DEER_FRAMES;
    // Plant: a flat, rear-moving hoof. Swing: lifted hoof follows an arc forward.
    const swing=t>=.625, u=(t-.625)/.375;
    const stride=swing?-6+12*u:6-12*t/.625;
    const lift=swing?Math.sin(Math.PI*u)*7:0;
    return {
      x:Math.round(hipX+(hind?-1:2)+stride),
      y:Math.round(48-lift),
      kneeX:Math.round(hipX+stride*.35+(hind?3:-1)+lift*(hind?.32:-.33)),
      kneeY:Math.round(40-lift*.48)
    };
  }
  // Draw the herd on a 56×51 grid. All joint coordinates end on whole pixels.
  // Caching the twelve poses per coat keeps this work off the animation loop.
  function deerArt(c,p,frame) {
    const ink='#352536', deep='#523543', cream='#ffe6b6', white='#fff5db';
    const [band,trim]=[
      ['#215157','#50cbbb'],['#713041','#ef5860'],['#3b395f','#9a94ef']
    ][p.antlers-1];
    const nod=[0,1,2,2,1,0,-1,-1,-2,-1,-1,0][frame];
    const reach=[0,0,1,1,1,1,0,-1,-1,-1,0,0][frame];
    const sway=[0,0,1,1,1,0,0,0,-1,-1,-1,0][frame];
    const dot=(color,x,y,w=1,h=1)=>rect(c,color,x,y,w,h);
    function patch(color,...pts){
      const rows=pts.filter((_,i)=>i%2);
      for(let y=Math.min(...rows);y<Math.max(...rows);y++){
        const hits=[];
        for(let i=0;i<pts.length;i+=2){
          const j=(i+2)%pts.length, ay=pts[i+1],by=pts[j+1];
          if((ay>y+.5)!==(by>y+.5))hits.push(Math.round(pts[i]+(pts[j]-pts[i])*(y+.5-ay)/(by-ay)));
        }
        hits.sort((a,b)=>a-b);
        for(let i=0;i<hits.length;i+=2)dot(color,hits[i],y,hits[i+1]-hits[i]);
      }
    }
    function thread(color,width,...points){
      for(let i=2;i<points.length;i+=2){
        const x=points[i-2],y=points[i-1],dx=points[i]-x,dy=points[i+1]-y;
        const n=Math.max(1,Math.abs(dx),Math.abs(dy));
        for(let j=0;j<=n;j++)dot(color,Math.round(x+j*dx/n),Math.round(y+j*dy/n),width,width);
      }
    }
    function leg(hip,hind,far,offset){
      const q=legPose(frame,offset,hip,hind);
      const x=q.x, y=q.y-Number(far), k=q.kneeX, h=q.kneeY-Number(far);
      const coat=far?deep:p.coat, hi=far?p.coat:p.gloss;
      const thigh=hip+(hind?1:0);
      // The hind hock angles back, the front fetlock bends forward.
      const ankle=k+(hind?-2:1), ay=h+2;
      thread(ink,3,k-1,h-1,ankle-1,ay-1,x-1,y-2);
      thread(hi,1,k,h,ankle,ay,x,y-2);
      patch(ink,thigh-4,29+sway,thigh+4,29+sway,k+2,h+1,k-2,h+1);
      patch(coat,thigh-3,29+sway,thigh+3,29+sway,k+1,h,k-1,h);
      thread(hi,2,thigh-2,31+sway,k-1,h-2);
      dot(far?p.gloss:p.mane,x-1,y-3,3,2);
      dot(ink,x-1,y-1,4,2);dot(ink,x,y,4,1);
      dot(far?deep:'#916867',x+1,y-1,2);
    }
    leg(14,true,true,6);leg(30,false,true,9);
    c.save();c.translate(0,sway);
    // Rump, saddle and a short tail that flicks up on the last stride.
    const flick=frame>8?2:0;
    patch(ink,11,23,2,21-flick,3,26-flick,8,30,13,29);
    patch(cream,10,24,3,22-flick,5,26-flick,9,27);
    patch(ink,6,26,8,22,14,19,21,19,27,20,33,19,38,23,38,31,32,37,23,37,16,35,12,36,8,33);
    patch(deep,7,26,10,22,15,20,20,20,27,21,33,20,37,24,36,31,31,36,22,36,17,34,12,35,9,32);
    patch(p.coat,8,26,11,22,15,20,20,20,27,21,33,20,35,25,30,33,22,34,14,31,10,32);
    patch(p.gloss,9,26,11,23,15,20,21,21,30,22,27,25,22,25,17,26,13,29);
    thread(p.mane,1,11,23,15,21,20,21,25,22);
    patch(cream,8,25,10,23,11,27,14,29,13,32,10,31);
    patch(p.mane,18,32,24,34,32,32,30,35,23,36,20,35);
    dot(p.mane,14,23,2);dot(p.mane,18,24,2);dot(p.mane,21,23);
    dot(p.gloss,22,27,3);dot(p.gloss,16,28,2);
    c.restore();
    leg(13,true,false,0);leg(31,false,false,3);
    // The mane overlaps the shoulder but the chest follows the moving head.
    const chin=20+nod;
    patch(ink,26,24+sway,34+reach,14+nod,42+reach,15+nod,43,chin+3,41,29,38,30,38,33,34,33,32,37,28,34);
    patch(p.gloss,25,24+sway,36+reach,14+nod,42+reach,17+nod,41,chin+3,39,28,34,32,32,35,27,32);
    patch(p.coat,24,25+sway,35+reach,16+nod,39,chin,33,27,30,33,28,31);
    patch(p.mane,31,28,38,chin-3,42,chin,41,26,38,28,39,30,35,30,33,34,30,33);
    patch(cream,36,25,40,chin-1,42,chin,40,26,37,29,37,27,34,29);
    thread(white,1,41,chin,40,24,37,26);
    // The coloured bands identify the same animals after the gate opens.
    const sy=21+Math.round(nod/2);
    thread(band,3,31,sy-2,36,sy+1,41,sy+2);
    thread(trim,1,31,sy-1,36,sy+2,42,sy+3);
    dot(ink,38,sy+4,5,5);dot('#c17631',39,sy+4,3,4);
    dot('#ffd054',39,sy+5,3,2);dot(white,39,sy+5);dot('#ffe599',38,sy+7,5);
    c.save();c.translate(reach,nod);
    // Swept antlers, each silhouette legible against the snow.
    const rack=p.antlers;
    function tine(...points){
      thread('#4d3034',2,...points);
      thread('#ce9860',1,...points);
      dot(cream,points.at(-2),points.at(-1));
    }
    tine(42,14,43,9,46,8,47,5);
    if(rack>=2)tine(43,10,41,6,41,4);
    tine(39,14,37,10,30,8,27,5,27,3);
    tine(32,8,32,5,30,3);
    if(rack>=2)tine(37,10,35,6,36,3);
    if(rack===3){tine(30,8,24,8,21,5);tine(46,8,50,7,50,4);}
    patch(ink,40,14,35,12,31,12,32,17,36,19,39,18);
    patch(p.mane,38,15,32,13,34,17,37,18);
    dot('#a35d54',34,15,3,2);
    patch(ink,36,15,39,11,45,11,48,15,49,17,53,18,54,21,51,24,45,24,40,22,37,19);
    patch(p.coat,37,15,40,12,44,12,47,15,48,18,52,19,52,22,49,23,44,22,39,19);
    patch(p.gloss,38,15,40,12,44,12,46,15,42,14,39,18);
    patch(p.mane,41,19,46,17,51,19,51,22,48,23,43,22);
    dot(cream,42,14,4);dot(ink,42,15,3,4);dot(white,42,15);dot('#a96937',44,18);
    dot('#edac79',40,19,3);
    dot(ink,49,18,5,3);dot(ink,50,20,3,2);dot('#967073',50,18,2);
    dot(cream,45,20,4);dot(ink,46,21,4);dot(white,47,22,3);
    c.restore();
  }
  const deerSprites = (() => {
    const paths = [
      ['../assets/park/reindeer/deer_0_walk1.png', '../assets/park/reindeer/deer_0_walk2.png'],
      ['../assets/park/reindeer/deer_1_walk1.png', '../assets/park/reindeer/deer_1_walk2.png'],
      ['../assets/park/reindeer/deer_2_walk1.png', '../assets/park/reindeer/deer_2_walk2.png']
    ];
    if (typeof Image !== 'function') return [];
    return paths.map(pair => pair.map(src => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      return img;
    }));
  })();
  function drawReindeer(ctx, deer, {x,y,scale=1,flip=false}) {
    const p=profiles[deer.i]; if(!p) return false;
    const w=38*scale*p.size, h=w*240/320;
    ctx.save(); ctx.translate(Math.round(x),Math.round(y));
    ctx.fillStyle='rgba(43,56,80,.23)';ctx.beginPath();ctx.ellipse(0,0,w*.37,h*.09,0,0,TAU);ctx.fill();
    if(flip) ctx.scale(-1,1);
    const pair=deerSprites[deer.i];
    const phase=Math.floor((deer.frame||0)/3)%2;
    const img=pair&&pair[phase]&&pair[phase].complete&&pair[phase].naturalWidth>0
      ? pair[phase]
      : (pair&&pair[0]&&pair[0].complete&&pair[0].naturalWidth>0?pair[0]:null);
    if(img){
      const bob=(deer.frame||0)>0?-Math.abs(Math.sin((deer.frame/DEER_FRAMES)*TAU))*1.15*scale*p.size:0;
      ctx.imageSmoothingEnabled=true;
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(img,-w*.50,-h*226/240+bob,w,h);
    } else {
      const pw=36*scale*p.size, ph=33*scale*p.size;
      drawFrame(ctx,'deer'+deer.i+':'+deer.frame,56,51,c=>deerArt(c,p,deer.frame),-pw*.50,-ph*.95,pw,ph);
    }
    ctx.restore();
    return true;
  }

  // The fence is segmented for depth sorting; near-facing rails hide the deer/player naturally.
  const penPosts = [];
  const penCorners=[[1066,881],[1198,881],[1198,992],[1066,992],[1066,881]];
  for(let s=0;s<4;s++) {
    const a=penCorners[s],b=penCorners[s+1],n=s%2===0?7:6;
    for(let j=0;j<n;j++) {
      const t=j/n,u=(j+1)/n;
      const ax=a[0]+t*(b[0]-a[0]),ay=a[1]+t*(b[1]-a[1]);
      const bx=a[0]+u*(b[0]-a[0]),by=a[1]+u*(b[1]-a[1]);
      penPosts.push(Object.freeze({kind:'night-pen',x:(ax+bx)/2,y:(ay+by)/2,ax,ay,bx,by,gate:s===1&&j===3}));
    }
  }
  function drawPenPart(ctx,part,project,scale=1,gateState='idle') {
    if(part.gate&&gateState!=='idle'&&gateState!=='done'){
      const split=gateState==='broken'||gateState==='repairing';
      for(const z of [4,9]){
        const a=project(part.ax,part.ay,z), b=project(part.ax+(split?7:14),part.ay+(split?4:2),split?1:z);
        stroke(ctx,split?'#705653':'#694c49',1.9*scale,[a,b]);
        stroke(ctx,split?'#c29672':'#b39178',.65*scale,[[a[0],a[1]-.7*scale],[b[0],b[1]-.7*scale]]);
      }
    }
    if(!part.gate||gateState==='done') {
      for(const z of [4,9]) {
        const a=project(part.ax,part.ay,z),b=project(part.bx,part.by,z);
        stroke(ctx,'#694c49',1.6*scale,[a,b]);
        stroke(ctx,'#a5846c',.65*scale,[[a[0],a[1]-scale*.55],[b[0],b[1]-scale*.55]]);
      }
    }
    if(part.gate&&gateState==='done'){
      const latch=project(part.bx,part.by,8);
      rect(ctx,'#f3c275',latch[0]-2*scale,latch[1]-scale,4*scale,2*scale);
    }
    const bottom=project(part.ax,part.ay),top=project(part.ax,part.ay,13);
    stroke(ctx,'#503c41',2.4*scale,[bottom,top]);
    stroke(ctx,'#9b7c68',.8*scale,[[bottom[0]+scale*.4,bottom[1]],[top[0]+scale*.4,top[1]]]);
    rect(ctx,'#dfe9f1',top[0]-scale,top[1],2*scale,Math.max(1,scale*.9));
  }
  // Optional: add to canWalk() if the fence should keep foot traffic at the gate.
  function blocksPen(x,y,gateClosed=false) {
    if (!Number.isFinite(x)||!Number.isFinite(y)) return false;
    const radius=2.6;
    return penPosts.some(p=>{
      if(p.gate&&!gateClosed) return Math.hypot(x-p.ax,y-p.ay)<radius;
      const dx=p.bx-p.ax,dy=p.by-p.ay;
      const t=Math.min(1,Math.max(0,((x-p.ax)*dx+(y-p.ay)*dy)/(dx*dx+dy*dy)));
      return Math.hypot(x-p.ax-t*dx,y-p.ay-t*dy)<radius;
    });
  }

  // Original mini-carol, intentionally quiet beside the park soundtrack.
  // Browser permission is obtained only via the caller's existing Start/input gesture.
  function createStageChoir() {
    const tune=[62,65,67,69,67,65,62,null,65,67,69,72,70,67,65,null];
    let audio=null, master=null, step=-1, previousLevel=-1;
    function unlock() {
      const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
      if(!Audio) return;
      try {
        if(!audio){
          audio=new Audio();master=audio.createGain();master.gain.value=0;master.connect(audio.destination);
        }
        if(audio.state==='suspended') audio.resume().catch(()=>{});
      } catch { /* The scene remains visual if Web Audio is unavailable. */ }
    }
    function note(pitch,at,gain,minor=false) {
      const tone=audio.createOscillator(), envelope=audio.createGain();
      tone.type=minor?'sine':'triangle';
      tone.frequency.value=440*Math.pow(2,(pitch-69)/12);
      envelope.gain.setValueAtTime(0,at);
      envelope.gain.linearRampToValueAtTime(gain,at+.055);
      envelope.gain.exponentialRampToValueAtTime(.001,at+.31);
      tone.connect(envelope);envelope.connect(master);tone.start(at);tone.stop(at+.33);
    }
    function update({time=0,distance=Infinity,enabled=false,paused=false}={}) {
      const d=Math.max(0,Math.min(1,(128-distance)/110));
      const level=enabled&&!paused?.32*d*d:0;
      if(!audio||audio.state!=='running'||!master) return 0;
      if(Math.abs(previousLevel-level)>.005||(!level&&previousLevel>0)) {
        master.gain.setTargetAtTime(level,audio.currentTime,.045);
        previousLevel=level;
      }
      if(level<=.005) { step=-1;return 0; }
      const current=Math.floor(time*2);
      if(current===step) return level;
      step=current;
      const pitch=tune[current%tune.length];
      if(pitch!=null){
        const now=audio.currentTime+.012;
        note(pitch,now,.21);note(pitch-12,now+.013,.13,true);
        if(current%2===0) note(pitch-5,now+.025,.08,true);
      }
      return level;
    }
    return Object.freeze({unlock,update});
  }
  // Maintainer export: same native pixel art that the live scenery renders.
  const spriteArt = Object.freeze({
    stage: Object.freeze({width:190,height:150,frames:24,count:stageLeads.length,
      draw(ctx,index,frame){drawStageLead(ctx,stageLeads[index],index,frame);}}),
    lad: Object.freeze({width:30,height:28,frames:24,count:lads.length,
      draw(ctx,index,frame){lad(ctx,lads[index],14,25,frame+index*3);}}),
    deer: Object.freeze({width:56,height:51,frames:DEER_FRAMES,count:profiles.length,
      draw(ctx,index,frame){deerArt(ctx,profiles[index],frame);}})
  });
  return Object.freeze({drawBuilding,reindeer,drawReindeer,penParts:Object.freeze(penPosts),drawPenPart,blocksPen,bounds,lads,createStageChoir,spriteArt});
})();
