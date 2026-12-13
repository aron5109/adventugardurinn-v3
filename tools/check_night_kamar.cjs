// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const load = name => fs.readFileSync(path.resolve(__dirname,'../prototype/park',name),'utf8');
const context = vm.createContext({});
for(const file of ['world.js','camera.js','hotdog.js','incident.js','night-kamar.js']){
  vm.runInContext(load(file),context,{filename:file});
}
const worldGeometry = load('gardur.js').match(/function inside\(x,y,polygon\) \{[\s\S]*?\n\}(?=\s*function canWalk)/)?.[0];
assert.ok(worldGeometry, 'existing polygon function not found');
vm.runInContext(worldGeometry,context);
const run = code=>vm.runInContext(code,context);
const test = (name,fn)=>{fn(); console.log('ok '+name);};
run(`
  const blocked = PLACES.filter(place=>place.foot);
  const canWalk = (x,y) => inside(x,y,PARK_BOUNDARY) && !inside(x,y,RINK) &&
    !BUILDINGS.some(poly=>inside(x,y,poly)) && !hotdogBlocksWorld(x,y,rotationRadians) &&
    !blocked.some(p=>((x-p.x)/(p.foot[0]+1.4))**2+((y-p.y+1)/(p.foot[1]+1.4))**2<1);
  const room = createNightKamar({canWalk});
  const player = { ...TOILET_TASK.target, character:'gully', moving:true, energy:41 };
`);

test('door and return anchor are outside obstacles',()=>{
  assert.equal(run('canWalk(NIGHT_KAMAR.door.x,NIGHT_KAMAR.door.y)'),true);
  assert.equal(run('canWalk(NIGHT_KAMAR.returnPoint.x,NIGHT_KAMAR.returnPoint.y)'),true);
  assert.equal(run('room.nearDoor(NIGHT_KAMAR.returnPoint)'),true);
});
test('rejects distant, invalid, rear, and obstructed approaches',()=>{
  assert.equal(run('room.nearDoor({x:0,y:0})'),false);
  assert.equal(run('room.nearDoor({x:NaN,y:1468})'),false);
  assert.equal(run('room.nearDoor({x:1437,y:1480})'),false);
  assert.equal(run('createNightKamar({canWalk:(x)=>x!==1437}).nearDoor(player)'),false);
});
test('entry loads indoor state but preserves outdoor incident and vitals',()=>{
  assert.equal(run('const mission=createToiletIncident({canWalk}); mission.reset(player.character); mission.phase'),'reported');
  assert.equal(run('mission.near(player)'),true);
  assert.equal(run('room.enter(player)'),true);
  assert.equal(run('room.inside && room.position.y === 80 && !player.moving'),true);
  assert.equal(run('player.energy === 41 && mission.phase === "reported"'),true);
  assert.equal(run('room.enter(player)'),false);
  assert.equal(run('room.exit(player)'),false);
});
test('furniture and side boundaries constrain indoor motion',()=>{
  assert.equal(run('room.move(-1,0,40)>0 && room.move(-1,0,40)>0 && room.position.x>=17'),true);
  assert.equal(run('room.move(0,-1,50)>0 && room.position.y>=65'),true);
  run('room.move(0,1,40); room.move(0,1,40);');
  assert.equal(run('room.position.y<85 && !room.nearExit() && !room.atThreshold()'),true);
  assert.equal(run('room.canStand(88,57)'),false);
});
test('centered exit is reachable and cannot be skipped by large deltas',()=>{
  run('room.move(1,0,20); room.move(1,0,18); room.move(0,1,999);');
  assert.equal(run('room.nearExit() && room.atThreshold() && room.position.y<=91'),true);
  assert.equal(run('room.exit(player) && !room.inside && player.x===1439 && player.y===1455 && player.facing==="down" && !player.moving'),true);
  assert.equal(run('mission.near(player) && mission.beginCall(player)'),true);
});
test('Raven can enter and reset clears indoor state',()=>{
  assert.equal(run('player.character="raven"; room.enter(player) && room.position.facing==="up"'),true);
  assert.equal(run('room.move(NaN,1,3)'),0);
  assert.equal(run('room.move(1,0,Infinity)'),0);
  run('room.move(1,0,9); room.reset();');
  assert.equal(run('!room.inside && room.position.x===64 && room.position.y===80 && !room.position.moving'),true);
});
console.log('6/6 próf á rökum kamarsins standast.');
