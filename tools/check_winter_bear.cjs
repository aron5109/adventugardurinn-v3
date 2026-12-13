// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../prototype/park/winter-bear.js'),'utf8');
const Bear=vm.runInNewContext(source+'\n WINTER_BEAR;');
const active={elapsed:100,outdoors:true,visitorsClosed:false};
const parked={inside:true,position:Bear.rack};
for(const character of ['gully','raven']){
  const model=Bear.create();
  const byRack={...parked,character};
  assert.equal(model.phase,'waiting');
  assert.equal(model.choice(byRack),null);
  assert.equal(model.update(.05,{...active,elapsed:79.99}),null);
  assert.match(model.update(.05,{...active,elapsed:80}),/svaf yfir/);
  assert.equal(model.report(),null);
  assert.equal(model.choice({...byRack,inside:false}),null);
  assert.equal(model.choice({...byRack,position:{x:30,y:82}}),null);
  assert.equal(model.choice({...byRack,character:'someone'}),null);
  const putOn=model.choice(byRack);
  assert.match(putOn.run(),/þrjár mínútur/);
  assert.equal(putOn.run(),null,'old pickup action cannot duplicate access');
  assert.equal(model.remaining,180);
  assert.equal(model.wearer,character);
  assert.equal(model.wearing,true);
  assert.equal(model.choice(byRack),null,'cannot return early');
  for(const interruption of [{...active,outdoors:false},{...active,visitorsClosed:true},active]){
    model.update(interruption===active?NaN:170,interruption);
    assert.equal(model.remaining,180,'time cannot elapse indoors, in closure, or on invalid ticks');
  }
  for(let i=0;i<3599;i++)assert.equal(model.update(.05,active),null);
  assert.ok(Math.abs(model.remaining-.05)<1e-8);
  assert.match(model.update(.05,active),/Skilaðu/);
  assert.equal(model.remaining,0);
  assert.equal(model.wearing,true,'costume remains worn until physically returned');
  assert.equal(model.choice({...byRack,character:character==='gully'?'raven':'gully'}),null);
  assert.equal(model.choice({...byRack,inside:false}),null);
  const returnIt=model.choice(byRack);
  assert.match(returnIt.run(),/sinn stað/);
  assert.equal(returnIt.run(),null);
  assert.equal(model.phase,'done');
  assert.equal(model.wearing,false);
  assert.equal(model.update(5,active),null);
  model.reset();
  assert.equal(model.phase,'waiting');
  assert.equal(model.remaining,180);
  assert.match(model.report(),/hangir/);
  console.log('PASS '+character+': oversleep report, indoor rack, 180 open/outside seconds and required return');
}
