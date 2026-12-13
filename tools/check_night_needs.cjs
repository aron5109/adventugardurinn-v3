// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const needs=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../prototype/park/night-needs.js'),'utf8')+'\nNIGHT_NEEDS;');
let checks=0;
const check=(title,fn)=>{fn();checks++;console.log('PASS '+title);};
check('reset is independent',()=>{const a=needs.initial(), b=needs.initial();a.hunger=99;assert.equal(b.hunger,20)});
check('moving builds hunger and thirst faster',()=>{const a=needs.initial(),b=needs.initial();needs.tick(a,30,{moving:true});needs.tick(b,30);assert(a.thirst>b.thirst&&a.hunger>b.hunger)});
check('work increases stress; fire reduces it',()=>{const a=needs.initial();needs.tick(a,20,{trouble:2});assert(a.stress>20);needs.tick(a,60,{byFire:true});assert.equal(a.stress,0)});
check('menu/hidden tick zero preserves needs',()=>{const a=needs.initial();const before=JSON.stringify(a);needs.tick(a,0,{moving:true,trouble:2});assert.equal(JSON.stringify(a),before)});
check('food and drinks are distinct and clamp',()=>{const a={hunger:60,thirst:60,stress:4};assert.equal(needs.satisfy(a,'drink','gully'),'heitt kakó');assert.equal(a.thirst,12);assert.equal(a.hunger,60);assert.equal(a.stress,0);assert.equal(needs.satisfy(a,'marshmallows','raven'),null);assert.equal(needs.satisfy(a,'marshmallows','gully'),'sykurpúðar');assert.equal(a.hunger,34);assert.equal(needs.satisfy(a,'hotdog','raven'),'pylsa');assert.equal(a.hunger,0);assert.equal(needs.satisfy(a,'drink','raven'),'kaffi');assert.equal(needs.satisfy(a,'drink','raven'),null)});
check('limits and invalid time',()=>{const a=needs.initial();needs.tick(a,10000,{moving:true,trouble:2});assert.deepEqual(Object.values(a),[100,100,100]);needs.tick(a,NaN);assert.deepEqual(Object.values(a),[100,100,100])});
console.log(checks+' needs checks passed');
