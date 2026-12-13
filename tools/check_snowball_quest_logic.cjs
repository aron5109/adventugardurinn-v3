// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const script = fs.readFileSync(path.resolve(__dirname,'../prototype/park/snowball-quest.js'),'utf8');
const {create} = vm.runInNewContext(script+'\nSNOWBALL_QUEST;');
const checks = [];
function check(name, test) {test(); checks.push(name); console.log('PASS '+name);}
const events = value => Array.from(value);
function untilCat(q) {
  assert.equal(q.report(),true); assert.equal(q.askLeader(),true);
  q.update(2.2); assert.equal(q.phase,'cat');
}
check('Only the leader conversation starts the laugh and unlocks the cat',()=>{
  const q=create();
  assert.equal(q.active,false);assert.equal(q.askLeader(),false);assert.equal(q.askCat(),false);
  assert.equal(q.report(),true);assert.equal(q.report(),false);assert.equal(q.active,true);
  assert.equal(q.askLeader(),true);assert.equal(q.laughing,true);
  assert.equal(q.askLeader(),false); assert.equal(q.askCat(),false);
  for(const dt of [-1,0,NaN,Infinity,2.19])assert.deepEqual(events(q.update(dt)),[]);
  assert.deepEqual(events(q.update(.02)),['seek-cat']); assert.equal(q.laughing,false);
  assert.deepEqual(events(q.update(100)),[]);
});
check('Cat follows the actual leader, not another nearby child',()=>{
  const q=create();untilCat(q);
  assert.equal(q.askCat(),true);assert.equal(q.askCat(),false);
  assert.equal(q.followCat,true);assert.equal(q.stopThrowing,true);assert.equal(q.hideTarget,false);
  const other={id:'snow-child-2',x:0,y:0}, leader={id:q.target,x:40,y:0},cat={x:0,y:0};
  assert.deepEqual(events(q.update(1,{cat,kids:[other,leader]})),[]);
  leader.x=45;cat.x=34;
  assert.deepEqual(events(q.update(1,{cat,kids:[other,leader]})),['puff']);
  assert.equal(q.puff.x,45);assert.equal(q.puff.y,0);assert.equal(q.hideTarget,true);
});
check('Puff lingers on the cat camera before one completion; restart restores play',()=>{
  const q=create();untilCat(q);q.askCat();
  const cat={x:10,y:14},leader={id:q.target,x:16,y:18};
  q.update(.05,{cat,kids:[leader]});
  assert.equal(q.followCat,true);assert.equal(q.puff.progress,0);
  assert.deepEqual(events(q.update(50,{enabled:false})),[]);
  assert.equal(q.puff.progress,0);
  q.update(.75); assert.equal(q.puff.progress,.5);
  assert.deepEqual(events(q.update(.76)),['complete']);
  assert.equal(q.active,false);assert.equal(q.followCat,false);assert.equal(q.hideTarget,true);
  assert.equal(q.stopThrowing,true);assert.equal(q.puff,null);
  assert.deepEqual(events(q.update(100)),[]);
  q.reset();assert.equal(q.phase,'waiting');assert.equal(q.hideTarget,false);assert.equal(q.stopThrowing,false);
});
check('Blocked or missing target never disappears and permits a retry',()=>{
  const q=create();untilCat(q);q.askCat();
  for(const dt of [5,16.9])assert.deepEqual(events(q.update(dt)),[]);
  assert.deepEqual(events(q.update(.11)),['retry']);
  assert.equal(q.phase,'cat');assert.equal(q.followCat,false);assert.equal(q.hideTarget,false);
  assert.equal(q.stopThrowing,false);assert.equal(q.askCat(),true);
});
console.log(checks.length+'/'+checks.length+' snowball quest checks passed.');
