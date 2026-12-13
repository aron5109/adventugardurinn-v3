// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const files=['camera.js','world.js','hotdog.js','night-characters.js','winter-snowball.js'];
const load=files.map(n=>fs.readFileSync(path.join(root,'prototype/park',n),'utf8')).join('\n');
const {WINTER_SNOWBALL,walkable}=vm.runInNewContext(load+`
  function insideTest(x,y,polygon) {
    let yes=false;
    for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
      const [ax,ay]=polygon[i],[bx,by]=polygon[j];
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)yes=!yes;
    }
    return yes;
  }
  const walkable=(x,y)=>insideTest(x,y,PARK_BOUNDARY)&&!insideTest(x,y,RINK)&&
    !BUILDINGS.some(poly=>insideTest(x,y,poly))&&!hotdogBlocksWorld(x,y,rotationRadians)&&!NIGHT_CHARACTERS.blocksPen(x,y)&&
    !PLACES.filter(p=>p.foot).some(p=>((x-p.x)/(p.foot[0]+1.4))**2+((y-p.y+1)/(p.foot[1]+1.4))**2<1);
  ({WINTER_SNOWBALL,walkable});
`);
const {create,PACE,DURATION}=WINTER_SNOWBALL;
function run(model,secs,options,step=.05){
  for(let end=secs;end>1e-8;end-=step)model.update(Math.min(step,end),options);
}
let count=0;
function pass(name){console.log('PASS '+name);count++;}
{
  const m=create({canWalk:walkable});
  assert.equal(m.kids.length,4);
  assert.equal(new Set(m.kids.map(k=>k.coat)).size,4);
  const before=m.kids.map(k=>[k.x,k.y]);
  const armed=new Set();
  for(let i=0;i<150;i++){
    m.update(.05);
    for(const k of m.kids){assert.ok(walkable(k.x,k.y));if(k.aim)armed.add(k.id);}
  }
  assert.equal(armed.size,4);
  m.kids.forEach((k,i)=>assert.ok(Math.hypot(k.x-before[i][0],k.y-before[i][1])>.5));
  pass('Four independent children move on the actual walkable map, all with their own visible windups');
}
for(const character of ['gully','raven']){
  const m=create(), person={character,x:877,y:1038};
  const hits=[];
  const options={targets:[person],onHit:(t,first)=>hits.push({t,first,remaining:m.remaining(t)})};
  let wasAirborne=false;
  for(let i=0;i<100&&!hits.length;i++){
    m.update(.05,options);
    wasAirborne ||= m.balls.length>0;
  }
  assert.ok(wasAirborne&&hits.length);
  assert.equal(hits[0].t,person);
  assert.equal(hits[0].first,true);
  assert.equal(DURATION,30);assert.equal(PACE,.75);
  assert.ok(Math.abs(hits[0].remaining-30)<1e-9);
  assert.equal(m.pace(person),.75);
  run(m,8,options);
  assert.ok(hits.some(h=>!h.first));
  assert.equal(hits.filter(h=>h.first).length,1);
  assert.ok(Math.abs(m.remaining(person)-22)<1e-8);
  run(m,21.9,{enabled:false});
  assert.equal(m.pace(person),.75);
  run(m,.12,{enabled:false});
  assert.equal(m.pace(person),1);
  pass(character+' slows exactly 25% for 30 active seconds with no stacking or extension');
}
{
  const m=create(), player={id:'player',x:877,y:1038}, npc={id:'mayor',x:883,y:1045};
  let hits=[];
  run(m,5,{targets:[player,npc],onHit:t=>hits.push(t)});
  assert.ok(hits.includes(npc));assert.equal(m.pace(npc),.75);
  m.reset();
  assert.equal(m.pace(npc),1);assert.equal(m.balls.length,0);
  pass('Nearby NPCs are hittable and reset removes all effects');
}
{
  const m=create(), p={character:'gully',x:875,y:1028};
  run(m,5,{targets:[p],enabled:false});
  assert.equal(m.pace(p),1);assert.equal(m.balls.length,0);
  const k=m.kids[0], x=k.x,y=k.y, threat={x:x-3,y:y-3};
  run(m,.6,{threat});
  assert.ok(Math.hypot(k.x-x,k.y-y)>8);
  run(m,6,{enabled:true});
  assert.ok(Math.hypot(k.x-x,k.y-y)<17);
  pass('Closed park pauses new throws, and a scared child flees then returns to its own route');
}
{
  const m=create(), p={character:'raven',x:875,y:1037};
  let hits=0;
  const opts={targets:[p],onHit:()=>hits++};
  for(let i=0;i<80&&!m.balls.length;i++)m.update(.05,opts);
  assert.ok(m.balls.length);
  run(m,2,{...opts,enabled:false});
  assert.equal(m.balls.length,0);assert.equal(hits,0);
  pass('A storm cancels airborne snowballs so no invisible impact remains');
}
{
  const m=create(), p={character:'raven',x:875,y:1037};
  let fired=false,hits=0;
  const opts={targets:[p],onHit:()=>hits++};
  for(let i=0;i<80;i++){
    m.update(.05,opts);
    if(m.balls.some(b=>b.toX===p.x&&b.toY===p.y)){
      fired=true;p.x+=200;p.y-=180;break;
    }
  }
  assert.ok(fired);
  run(m,3,opts);
  assert.equal(hits,0);assert.equal(m.pace(p),1);
  pass('A player can dodge an airborne snowball; proximity alone never slows them');
}
console.log(count+' winter snowball checks passed.');
