// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict'),path=require('node:path');
const E=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../prototype/park/night-events.js'),'utf8')+'\nNIGHT_EVENTS');
const check=(name,fn)=>{fn();console.log('PASS '+name)};
check('tree transitions from normal to sparks to fire, then extinguishes',()=>{const e=E.create();e.tick(16.9);assert.equal(e.tree,'normal');e.tick(.11);assert.equal(e.tree,'sparks');e.tick(32);assert.equal(e.tree,'fire');assert.equal(e.fixTree(),'fire');assert.equal(e.tree,'fixed');assert.equal(e.fixTree(),null)});
check('early switch-off prevents the fire',()=>{const e=E.create();e.tick(18);assert.equal(e.fixTree(),'sparks');e.tick(60);assert.equal(e.tree,'fixed')});
check('fallen flag can only be hoisted once, separately from the tree',()=>{const e=E.create();assert.equal(e.hoistFlag(),false);e.tick(32);assert.equal(e.flag,'down');assert.equal(e.pressure,2);assert(e.hoistFlag());assert(!e.hoistFlag());e.tick(1.3);assert.equal(e.lift,.5);assert.equal(e.flag,'hoisting');e.tick(1.3);assert.equal(e.flag,'restored');assert.equal(e.pressure,1);assert.equal(e.tree,'sparks')});
check('zero or invalid time pauses both events; fresh run resets',()=>{const e=E.create();e.tick(100);e.tick(NaN);e.tick(0);assert.equal(e.flag,'down');assert.equal(e.tree,'fire');e.reset();assert.equal(e.flag,'raised');assert.equal(e.tree,'normal');assert.equal(e.pressure,0)});
