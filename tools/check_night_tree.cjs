// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson. Self-contained render contract test for tree art.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const tree=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../prototype/park/night-tree.js'),'utf8')+'\nNIGHT_TREE;');
function render(state,time,reducedMotion=false,width=127,height=160){
  const draws=[];
  const ctx={fillRect(...args){draws.push([this.fillStyle,...args]);}};
  tree.draw(ctx,{x:63.5,y:160,width,height,state,time,reducedMotion});
  return draws;
}
for(const [mode,interval,count] of [['normal',.64,4],['sparks',.55,4],['fire',.11,16]]) {
  const frames=Array.from({length:count},(_,i)=>render(mode,(i+.1)*interval));
  assert.equal(new Set(frames.map(f=>JSON.stringify(f))).size,count,mode+' has distinct visual frames');
  for(const f of frames) for(const [color,x,y,w,h] of f) {
    assert.match(color,/^#[0-9a-f]{6}([0-9a-f]{2})?$/);
    assert.ok([x,y,w,h].every(Number.isInteger));
    assert.ok(w>0&&h>0&&x>=0&&x+w<=127&&y>=0&&y+h<=160);
  }
  for(const t of [0,1,57])assert.deepEqual(render(mode,t,true),render(mode,100,true),mode+' reduced motion image is static');
}
assert.notDeepEqual(render('normal',0),render('sparks',0));
assert.notDeepEqual(render('fire',0),render('sparks',0));
assert.ok(render('sparks',0).some(([c])=>c==='#a3edff'));
assert.ok(render('fire',0).some(([c])=>c==='#ffaf4d'));
assert.deepEqual(render('fixed',1),render('fixed',5),'isolated circuit never blinks');
assert.notDeepEqual(render('fixed',1),render('normal',1),'isolated circuit uses dim branch-colored pixels');
assert.ok(render('fixed',1).every(([c])=>['#24334992','#29364bec'].includes(c)));
assert.deepEqual(render('invalid',0),render('normal',0));
assert.deepEqual(render('normal',0,false,0),[]);
assert.ok(render('normal',0,false,39.5,52.5).every(([_,x,y,w,h])=>w>=1&&h>=1));
console.log('Christmas tree: 24 animated frames checked for registration and reduced motion, plus stable dimmed isolation.');
