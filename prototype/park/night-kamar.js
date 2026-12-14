// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// The outside approach is the original mission marker, not a new collision
// opening. Entering the room never resets or changes the outdoor incident.
const NIGHT_KAMAR = Object.freeze({
  door: Object.freeze({ x: 1437, y: 1468 }),
  returnPoint: Object.freeze({ x: 1439, y: 1455 }),
  approachRadius: 17,
  room: Object.freeze({
    width: 128, height: 96, characterHeight: 31,
    spawn: Object.freeze({ x: 64, y: 80 }),
    left: 17, right: 111, top: 56, bottom: 91,
    exitX: 64, exitHalfWidth: 10, exitY: 90
  })
});

function createNightKamar({ canWalk }) {
  const room = NIGHT_KAMAR.room;
  let inside = false;
  const position = { ...room.spawn, facing: 'up', step: 0, moving: false };

  function reset() {
    inside = false;
    Object.assign(position, room.spawn, { facing: 'up', step: 0, moving: false });
  }
  function nearDoor(player) {
    if (inside || !player || player.y > NIGHT_KAMAR.door.y + 3) return false;
    const dx = NIGHT_KAMAR.door.x - player.x, dy = NIGHT_KAMAR.door.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (!Number.isFinite(distance) || distance > NIGHT_KAMAR.approachRadius) return false;
    const steps = Math.max(1, Math.ceil(distance / 2));
    for (let i = 0; i <= steps; ++i) {
      if (!canWalk(player.x + dx * i / steps, player.y + dy * i / steps)) return false;
    }
    return true;
  }
  function enter(player) {
    if (!nearDoor(player) || !canWalk(NIGHT_KAMAR.returnPoint.x, NIGHT_KAMAR.returnPoint.y)) return false;
    reset();
    inside = true;
    player.moving = false;
    return true;
  }
  function doorLane(x) { return Math.abs(x - room.exitX) <= room.exitHalfWidth; }
  function canStand(x, y) {
    if (!Number.isFinite(x) || !Number.isFinite(y) || x < room.left ||
        x > room.right || y < room.top || y > room.bottom) return false;
    // Furniture, front walls, and the narrower escape through the doorway.
    if ((x <= 46 && y < 65) || (x >= 83 && y < 62)) return false;
    return y < 85 || doorLane(x);
  }
  function nearExit() { return inside && doorLane(position.x) && position.y >= 83; }
  function atThreshold() { return inside && doorLane(position.x) && position.y >= room.exitY; }
  function exit(player) {
    const { x, y } = NIGHT_KAMAR.returnPoint;
    if (!nearExit() || !canWalk(x, y)) return false;
    inside = false;
    Object.assign(player, { x, y, facing: 'down', moving: false });
    position.moving = false;
    return true;
  }
  function move(dx, dy, amount) {
    position.moving = false;
    const length = Math.hypot(dx, dy);
    if (!inside || !Number.isFinite(length) || length <= 0 || !Number.isFinite(amount) || amount <= 0) return 0;
    position.facing = dx && !dy ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    const beforeX = position.x, beforeY = position.y;
    // At most half a logical pixel per collision sample. Bound huge deltas
    // defensively and clamp at the bottom so crossing the exit can't be missed.
    const travel = Math.min(amount, 20), steps = Math.ceil(travel * 2);
    const xStep = dx / length * travel / steps, yStep = dy / length * travel / steps;
    for (let i = 0; i < steps; i++) {
      const x = position.x + xStep, y = Math.min(room.bottom, position.y + yStep);
      if (canStand(x, position.y)) position.x = x;
      if (canStand(position.x, y)) position.y = y;
    }
    const distance = Math.hypot(position.x - beforeX, position.y - beforeY);
    position.moving = distance > .001;
    position.step += distance;
    return distance;
  }
  return { get inside() { return inside; }, position, reset, nearDoor, enter,
    canStand, move, nearExit, atThreshold, exit };
}

let nightKamarArt;
function buildNightKamarArt() {
  const art = document.createElement('canvas');
  art.width = NIGHT_KAMAR.room.width;
  art.height = NIGHT_KAMAR.room.height;
  const p = art.getContext('2d');
  const r = (x,y,w,h,color) => { p.fillStyle=color; p.fillRect(x,y,w,h); };
  const poly = (pts,color) => {
    p.fillStyle=color; p.beginPath();
    pts.forEach(([x,y], i) => i ? p.lineTo(x,y) : p.moveTo(x,y));
    p.closePath(); p.fill();
  };
  const wood=['#a0603f','#925033','#9c583b','#824633'];
  const dark='#291e2c',steel='#55536b',oak='#63382e';
  // Sawn wall boards. Each bevel catches the light from the lamp.
  poly([[5,23],[19,7],[109,7],[123,23],[123,88],[5,88]],dark);
  r(18,10,92,43,'#482830');
  for(let j=0;j<10;j++){
    const y=12+j*4;
    r(20,y,88,3,wood[j%4]);r(21,y,86,1,'#bd7850');
    r(22+(j*19)%60,y+1,11+(j%3)*3,1,'#c88856');
    r(91-(j*11)%64,y+2,12,1,'#713e32');
    r(25,y+1,1,1,oak);r(102,y+1,1,1,oak);
  }
  r(21,49,86,4,'#492633');r(21,49,86,1,'#efae68');
  // Mitred side walls, iron strapping and corner posts.
  function side(right){
    const rect=(x,y,w,h,c)=>r(right?128-x-w:x,y,w,h,c);
    for(let j=0;j<13;j++){
      const x=8+j,top=23-j,last=83-2*j;
      rect(x,top,1,last-top,['#58303a','#673832','#5a302f','#7d4633'][j%4]);
      for(let row=top+4;row<last;row+=5)rect(x,row,1,1,'#3c2634');
      rect(x,top,1,1,'#bf794b');
      rect(x,top+1,1,2,'#945433');
    }
    for(const [x,y,w,height] of [[18,11,6,45],[6,23,5,63]]){
      rect(x,y,w,height,dark);
      rect(x+1,y+1,w-2,height-2,oak);rect(x+2,y+1,1,height-2,'#9e5737');
      rect(x+1,y+2,1,height-9,'#da8b4d');
      for(const yy of [y+4,y+height-11]){
        rect(x,yy,w,5,dark);rect(x,yy+1,w,3,steel);
        rect(x+1,yy+1,w-2,1,'#85869a');rect(x+2,yy+2,1,1,'#d8bd87');
      }
    }
  }
  r(20,8,88,5,oak);r(20,9,88,1,'#be7243');r(20,12,88,1,'#44242c');
  // Perspective floor with staggered joints and slashes of warm light.
  for(let j=0;j<7;j++){
    const y=53+j*4,x=20-j;
    r(x,y,128-2*x,4,'#482833');
    r(x,y,128-2*x,3,['#81503c','#90553b','#83503c'][j%3]);
    r(x+1,y,126-2*x,1,'#b07149');
    for(let i=0;i<4;i++){
      const xx=x+((i*23+j*11)%(118-x*2));
      r(xx,y+1,7+(i+j)%4,1,'#aa6340');
    }
    for(let xx=x+6+(11*j)%28;xx<124-x;xx+=30){
      r(xx,y,1,3,'#4a2b31');r(xx+1,y+1,1,1,'#d09a68');
    }
  }
  side(false);side(true);
  for(let j=0;j<2;j++){
    const x=j?75:7;
    r(x,81,46,7,dark);r(x,81,46,1,'#e4a05e');r(x,82,46,3,'#8b4c34');
    r(x+2,83,42,1,oak);r(x+3,82,1,1,'#fece82');
    r(j?73:49,80,6,8,dark);r(j?74:50,80,4,5,oak);r(j?74:50,80,4,2,'#ba7652');
  }
  r(55,81,18,7,'#652431');r(56,82,16,5,'#b3393c');
  r(57,83,14,1,'#f0b260');r(57,86,14,1,'#e17348');
  r(54,88,20,2,'#dc9252');r(54,90,20,2,'#93b5ce');r(55,91,18,2,'#daeaf4');
  // Through a frosty window the sky above the pines is turning blue.
  r(49,18,30,24,dark);r(50,18,28,22,'#b67848');r(51,19,26,20,'#edb36c');
  r(53,21,22,16,'#253565');r(53,25,22,12,'#324c80');r(53,29,22,8,'#688bc1');
  for(const [x,y] of [[54,23],[58,27],[61,22],[68,24],[71,26],[73,22],[62,31],[66,33]])r(x,y,1,1,'#fffff0');
  for(const [x,y] of [[57,26],[70,28],[60,31]]){
    for(let n=0;n<4;n++){r(x-n,y+2*n,1+2*n,3,'#193555');r(x-n,y+2*n,1+n,1,'#93bfd8');}
  }
  r(53,35,22,2,'#accfe0');r(54,34,7,1,'#dff5fc');r(65,34,10,1,'#dff5fc');
  r(63,21,2,16,'#e5a567');r(53,28,22,1,'#e5a567');r(49,38,30,3,'#b46b40');
  r(49,38,30,1,'#ffe09d');r(50,41,28,2,'#532e32');
  // Narrow garland above the window and a red hand towel on the wall.
  for(let i=0;i<80;i++){
    const x=24+i,y=12+Math.round(Math.abs(Math.sin(i*Math.PI/40))*3);
    r(x,y,1,3+i%2,'#213137');r(x,y,1,2,'#21513e');r(x,y+i%2,1,1,i%3?'#397052':'#6d9660');
    if(i%9===4){r(x-1,y+2,3,3,dark);r(x-1,y+2,2,2,i%2?'#dd3542':'#ffbe45');r(x-1,y+2,1,1,'#fff4bd');}
  }
  r(27,24,16,3,dark);r(28,24,14,1,'#f9c779');r(30,25,10,11,'#782631');
  r(31,25,8,10,'#c5413a');r(32,25,1,10,'#fc7652');r(34,26,1,8,'#942437');r(31,33,8,1,'#ffc578');
  // Shelf and a small stack of spare paper rolls.
  r(85,25,15,2,'#472632');r(85,25,15,1,'#db954f');
  for(const x of [86,92]){
    r(x,20,5,5,'#b5a195');r(x,20,4,4,'#fff1d6');r(x+1,20,2,1,'#905346');
  }
  r(63,8,2,6,dark);r(60,12,8,4,dark);r(59,14,10,2,'#d7943d');
  r(58,16,12,1,'#ffe38a');r(60,17,8,2,'#fff5bd');
  const glow=p.createRadialGradient(64,17,1,64,17,32);
  glow.addColorStop(0,'#ffdf8070');glow.addColorStop(.45,'#ffc25430');glow.addColorStop(1,'#d98d4000');
  r(17,9,94,45,glow);
  // Perspective shadows soften the jump between fixtures and the floor.
  r(25,62,20,3,'#50333a');r(28,65,18,2,'#55343a');r(85,58,18,4,'#522f32');
  // Toilet silhouette and paper holder. Dark forms ground the ceramics.
  r(26,47,20,16,'#503c42');
  r(28,39,15,12,'#34323c');r(29,40,13,10,'#b7bdba');
  r(29,40,12,2,'#efebdb');r(38,44,2,1,'#d6a56f');r(33,57,8,8,'#8f989d');
  poly([[28,49],[44,49],[47,53],[45,57],[41,59],[32,59],[28,55]],'#d6dad3');
  r(32,50,11,2,'#eeeeea');r(31,52,13,2,'#768592');r(34,54,7,2,'#9daaaa');
  r(33,59,10,2,'#afb5b5');r(32,65,13,1,'#4c393b');
  r(23,40,4,5,'#ded5b8');r(23,40,1,5,'#faf0d7');
  // Hand-wash basin, brass taps, and a little soap shelf.
  r(83,41,19,13,'#42323c');r(85,46,14,4,'#a5adaa');r(87,49,10,4,'#c7cecb');
  r(87,46,10,1,'#f1e7d9');r(88,47,9,1,'#718893');
  r(91,41,2,5,'#ceae86');r(94,42,4,1,'#b59777');r(85,43,3,2,'#779a83');
  r(91,53,4,7,'#939da0');r(89,60,8,1,'#42323c');
  r(86,31,13,8,'#594750');r(87,32,11,5,'#89989d');r(88,32,1,4,'#b8c6ca');
  r(28,42,1,7,'#9e9188');r(29,42,12,1,'#ffefc4');
  r(34,54,7,1,'#8ac3cf');r(30,56,3,1,'#fdf6dc');r(35,61,2,3,'#e2dbcd');
  // Snow tracked in near the low cutaway threshold.
  r(61,78,2,2,'#a49894');r(67,76,1,2,'#b0a09a');
  r(64,87,1,4,'#fdf1bf');r(63,89,3,1,'#fdf1bf');
  return art;
}

const nightKamarSprite=(()=>{
  if(typeof Image!=='function')return null;
  const img=new Image();img.decoding='async';img.src='../assets/park/kamar/kamar_room.png';
  return img;
})();
function drawNightKamar(ctx, scene, kamar, player, drawSprite, costume=null) {
  const room = NIGHT_KAMAR.room;
  const scale = Math.max(.1, Math.min((scene.width-14)/room.width,(scene.height-76)/room.height));
  const left=(scene.width-room.width*scale)/2, top=(scene.height-room.height*scale)/2+8;
  const { x, y, facing, moving, step } = kamar.position;
  const px=left+x*scale, py=top+y*scale;
  const height=room.characterHeight*scale, width=height*2/3;
  const pose=moving?Math.floor(step/2.2)%4:1;
  const frame=facing==='down'&&!moving?'idle0':'walk_'+facing+pose;
  ctx.save();
  ctx.fillStyle='#172333';
  ctx.fillRect(0,0,scene.width,scene.height);
  if(nightKamarSprite&&nightKamarSprite.complete&&nightKamarSprite.naturalWidth>0){
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(nightKamarSprite,Math.round(left),Math.round(top),Math.round(room.width*scale),Math.round(room.height*scale));
  }else{
    ctx.imageSmoothingEnabled=false;
    if (!nightKamarArt) nightKamarArt=buildNightKamarArt();
    ctx.drawImage(nightKamarArt,Math.round(left),Math.round(top),Math.round(room.width*scale),Math.round(room.height*scale));
  }
  if(costume){
    if(costume.phase==='reported'||costume.phase==='return'){
      ctx.save();
      ctx.fillStyle='rgba(255,224,132,.18)';
      ctx.strokeStyle='rgba(255,224,132,.55)';
      ctx.lineWidth=Math.max(1.5,scale*.6);
      ctx.beginPath();
      ctx.ellipse(left+(WINTER_BEAR.rack.x-8)*scale,top+(WINTER_BEAR.rack.y+5)*scale,18*scale,9*scale,0,0,Math.PI*2);
      ctx.fill();ctx.stroke();
      ctx.restore();
    }
    WINTER_BEAR.drawRack(ctx,{x:left+(WINTER_BEAR.rack.x-10)*scale,y:top+(WINTER_BEAR.rack.drawY-4)*scale,height:24*scale,occupied:!costume.wearing});
  }
  ctx.fillStyle='rgba(30,24,42,.34)'; ctx.beginPath();
  ctx.ellipse(px,py,width*.28,Math.max(1,width*.07),0,0,Math.PI*2); ctx.fill();
  if(costume?.wearing)WINTER_BEAR.drawWear(ctx,{x:px,y:py,height:height*1.09,facing,moving,step:step*1.6,waving:false});
  else drawSprite(player.character+'_'+frame,px-width/2,py-height*352/384,width,height);
  ctx.fillStyle='#fff0bd'; ctx.font='bold '+Math.max(8,Math.round(scale*3.4))+'px system-ui';
  ctx.textAlign='center'; ctx.fillText('ÚT',Math.round(left+room.exitX*scale),Math.round(top+room.height*scale+Math.max(9,scale*4.5)));
  ctx.restore();
}
