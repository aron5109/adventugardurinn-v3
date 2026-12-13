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
  const woods = ['#765444','#6b4c41','#805b48','#715044'];
  // Cutaway side walls and the lined, rough-sawn back of the cabin.
  poly([[6,23],[19,8],[109,8],[122,23],[122,88],[6,88]], '#201e29');
  poly([[9,24],[21,12],[107,12],[119,24],[119,84],[9,84]], '#4b3540');
  for(let j=0;j<9;j++){
    const y=14+j*4;
    r(21,y,86,3,woods[j%4]);r(22+(j*19)%70,y+1,11+(j%3)*3,1,'#956b53');
    r(91-(j*11)%64,y+2,12,1,'#513a36');
  }
  poly([[9,24],[21,13],[21,52],[9,84]],'#473846');
  poly([[107,13],[119,24],[119,84],[107,52]],'#514050');
  r(21,49,86,3,'#412d31');
  poly([[21,52],[107,52],[117,82],[76,92],[52,92],[11,82]],'#684b44');
  for(let j=0;j<8;j++){
    const y=54+j*4, x=20-j;
    r(x,y,128-x*2,1,'#4c373c');
    for(let i=0;i<4;i++){
      const x2=x+((i*25+j*11)%(126-x*2));
      r(x2,y+2,Math.min(7+(i+j)%6,122-x2),1,'#866051');
    }
  }
  r(13,81,40,3,'#382c39');r(75,81,40,3,'#382c39');
  r(12,84,41,3,'#201e29');r(75,84,41,3,'#201e29');
  r(53,84,22,3,'#a47b56');r(54,87,20,2,'#bb9567');
  r(54,89,20,3,'#abc4d6');r(56,91,16,2,'#e3e8e3');
  r(57,81,14,4,'#402f39');r(58,81,12,1,'#725348');
  // Frosted four-pane cabin window and warm hanging light.
  r(51,19,26,23,'#3c3036');r(53,20,22,19,'#d8bd91');r(55,22,18,15,'#7390a9');
  poly([[55,31],[60,28],[64,32],[68,29],[73,32],[73,37],[55,37]],'#b3c6d1');
  r(63,22,2,15,'#d6b990');r(55,28,18,1,'#d6b990');r(51,38,26,2,'#d0a678');
  r(63,9,2,6,'#27252c');r(60,14,8,2,'#42353a');r(59,16,10,2,'#edac62');
  r(61,18,6,1,'#ffe4a1');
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
  r(16,56,2,16,'#936050');r(110,56,2,16,'#936050');
  // Snow tracked in near the low cutaway threshold.
  r(61,78,2,2,'#a49894');r(67,76,1,2,'#b0a09a');
  r(64,87,1,4,'#fdf1bf');r(63,89,3,1,'#fdf1bf');
  return art;
}

function drawNightKamar(ctx, scene, kamar, player, drawSprite, costume=null) {
  const room = NIGHT_KAMAR.room;
  const scale = Math.max(.1, Math.min((scene.width-14)/room.width,(scene.height-76)/room.height));
  const left=(scene.width-room.width*scale)/2, top=(scene.height-room.height*scale)/2+8;
  const { x, y, facing, moving, step } = kamar.position;
  const px=left+x*scale, py=top+y*scale;
  const height=room.characterHeight*scale, width=height*2/3;
  const pose=moving?Math.floor(step/.9)%4:1;
  const frame=facing==='down'&&!moving?'idle0':'walk_'+facing+pose;
  ctx.save();
  ctx.fillStyle='#172333';
  ctx.fillRect(0,0,scene.width,scene.height);
  ctx.imageSmoothingEnabled=false;
  if (!nightKamarArt) nightKamarArt=buildNightKamarArt();
  ctx.drawImage(nightKamarArt,Math.round(left),Math.round(top),Math.round(room.width*scale),Math.round(room.height*scale));
  if(costume)WINTER_BEAR.drawRack(ctx,{x:left+WINTER_BEAR.rack.x*scale,y:top+WINTER_BEAR.rack.drawY*scale,height:26*scale,occupied:!costume.wearing});
  ctx.fillStyle='#302536'; ctx.beginPath();
  ctx.ellipse(px,py,width*.28,Math.max(1,width*.07),0,0,Math.PI*2); ctx.fill();
  if(costume?.wearing)WINTER_BEAR.drawWear(ctx,{x:px,y:py,height:height*1.09,facing,moving,step:step*2.7,waving:false});
  else drawSprite(player.character+'_'+frame,px-width/2,py-height*352/384,width,height);
  ctx.fillStyle='#fff0bd'; ctx.font='bold '+Math.max(8,Math.round(scale*3.4))+'px system-ui';
  ctx.textAlign='center'; ctx.fillText('ÚT',Math.round(left+room.exitX*scale),Math.round(top+room.height*scale+Math.max(9,scale*4.5)));
  ctx.restore();
}
