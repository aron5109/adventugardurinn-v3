#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,'prototype','park',file+'.js'),'utf8');
const game=read('gardur');
function extract(name) {
  const start=game.indexOf('function '+name+'(');
  assert.notEqual(start,-1);
  let depth=1, cursor=game.indexOf('{',start)+1;
  while(depth>0&&cursor<game.length){
    if(game[cursor]==='{')depth++;
    else if(game[cursor]==='}')depth--;
    cursor++;
  }
  assert.equal(depth,0);
  return game.slice(start,cursor);
}
const sandbox=vm.createContext({});
const {trailer,canWalk,toilet}=vm.runInContext(
  ['world','camera','hotdog','night-characters','incident','winter-trailer'].map(read).join('\n')
  +'\nlet winterDeer=null;const blocked=PLACES.filter(place=>place.foot);\n'+extract('inside')+'\n'+extract('createWalkGrid')+'\nconst walkGrid=createWalkGrid();\n'+extract('canWalk')
  +'\n({trailer:WINTER_TRAILER,canWalk,toilet:createToiletIncident({canWalk})});',sandbox);
const result=[];
function check(name,fn){fn();result.push(name);console.log('PASS '+name);}
function vehicle(sim,kind){return sim.poses.find(p=>p.kind==='winter-tow-'+kind);}
const keys=(p)=>[p.x,p.y];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function ensureRig(sim) {
  const car=vehicle(sim,'car'), rear=vehicle(sim,'trailer');
  assert.ok(car&&rear);
  assert.ok(distance(car,rear)>21&&distance(car,rear)<42);
  assert.ok(Math.abs(distance(car,rear.hitch)-22)<1e-7);
  assert.ok(Math.abs(Math.hypot(rear.dx,rear.dy)-1)<1e-7);
  return {car,rear};
}

check('Parked convoy starts on an accessible edge, with a finite attached hitch',()=>{
  const sim=trailer.create({canWalk}), {car,rear}=ensureRig(sim);
  assert.ok(canWalk(car.x,car.y));assert.ok(canWalk(rear.x,rear.y));
  assert.deepEqual(keys(car),keys(trailer.config.park));
  assert.equal(sim.locksPlayer,false);
});

check('Only nearby controlled Raven can start this interaction, never twice',()=>{
  const p={...trailer.config.park,character:'raven'};
  const sim=trailer.create({canWalk});
  assert.equal(sim.begin(p),false);
  sim.reset('raven');
  assert.equal(sim.begin({...p,character:'gully'}),false);
  assert.equal(sim.begin({...p,x:p.x+37}),false);
  assert.equal(sim.begin(p),true);
  assert.equal(sim.begin(p),false);
  assert.equal(sim.locksPlayer,true);
  assert.equal(sim.playerHidden,true);
});

check('Both vehicles follow continuous accessible lane before Raven shovels',()=>{
  const p={...trailer.config.park,character:'raven'};
  const sim=trailer.create({canWalk});sim.reset('raven');sim.begin(p);
  let previous=ensureRig(sim);let i=0;
  while(sim.phase==='approach'&&i++<800){
    sim.update(.01,{player:p});
    const next=ensureRig(sim);
    for(const k of ['car','rear']){
      assert.ok(canWalk(next[k].x,next[k].y),k+' left lane at '+keys(next[k]));
      assert.ok(distance(next[k],previous[k])<.6,k+' jumped');
    }
    previous=next;
  }
  assert.equal(sim.phase,'walk_to_work');
  assert.ok(distance(vehicle(sim,'car'),trailer.config.workPosition)<45);
  assert.equal(sim.playerHidden,false);
  sim.update(1,{player:p});
  assert.equal(sim.phase,'shovelling');
  assert.deepEqual(keys(p),keys(trailer.config.workPosition));
  assert.ok(sim.playerWorkPose.progress>0);
});

check('Shovelling increases visible cargo, then car takes attached loaded trailer away',()=>{
  const p={...trailer.config.park,character:'raven'};
  const sim=trailer.create({canWalk});sim.reset('raven');sim.begin(p);
  sim.update(10,{player:p});
  assert.equal(sim.phase,'shovelling');
  const partial=vehicle(sim,'trailer').loading;
  sim.update(3,{player:p});
  assert.ok(vehicle(sim,'trailer').loading>partial);
  sim.update(4,{player:p});
  assert.equal(sim.phase,'depart');
  let previous=ensureRig(sim),i=0;
  while(sim.phase==='depart'&&i++<3000){
    sim.update(.01,{player:p});
    if(sim.phase==='gone')break;
    const next=ensureRig(sim);
    assert.equal(next.rear.loading,1);
    for(const k of ['car','rear']) assert.ok(distance(next[k],previous[k])<1,k+' jumped');
    previous=next;
  }
  assert.ok(!canWalk(previous.rear.x,previous.rear.y),'Trailer has crossed the boundary before removal');
  assert.equal(sim.phase,'gone');assert.equal(sim.poses.length,0);
  assert.equal(sim.locksPlayer,false);assert.equal(sim.playerHidden,false);
  assert.deepEqual(keys(p),keys(trailer.config.returnPoint));assert.ok(canWalk(p.x,p.y));
});

check('Gully dispatch arrives before old work timer, follows it and returns no duplicate rig',()=>{
  const p={x:1437,y:1468,character:'gully'};
  const sim=trailer.create({canWalk});toilet.reset('gully');assert.ok(toilet.beginCall(p));
  let i=0;
  while(toilet.phase!=='working'&&i++<3000){
    for(const event of toilet.update(.01)) if(event.type==='dispatched')assert.ok(sim.dispatch());
    sim.update(.01,{player:p});
  }
  assert.equal(toilet.phase,'working');assert.equal(sim.phase,'staged');
  assert.equal(sim.dispatch(),false);
  assert.equal(sim.locksPlayer,false);assert.equal(sim.playerHidden,false);
  assert.deepEqual(keys(sim.helper),keys(trailer.config.workPosition));
  sim.update(.1,{helperProgress:.4});assert.equal(vehicle(sim,'trailer').loading,.4);
  assert.ok(sim.finishWork());assert.equal(sim.finishWork(),false);
  sim.update(35,{player:p});
  assert.equal(sim.phase,'gone');assert.deepEqual(keys(p),[1437,1468]);
});

check('Pause delta inputs do not move the rig and a reset restores it unloaded',()=>{
  const p={...trailer.config.park,character:'raven'};
  const sim=trailer.create({canWalk});sim.reset('raven');sim.begin(p);
  for(const dt of [0,-1,NaN,Infinity])assert.equal(sim.update(dt,{player:p}).length,0);
  assert.deepEqual(keys(vehicle(sim,'car')),keys(trailer.config.park));
  sim.update(1000,{player:p});assert.equal(sim.phase,'gone');
  sim.reset('raven');ensureRig(sim);
  assert.equal(vehicle(sim,'trailer').loading,0);
  assert.equal(sim.phase,'parked');
});
console.log(result.length+'/'+result.length+' trailer checks passed');
