// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=name=>fs.readFileSync(path.resolve(__dirname,'../prototype/park',name+'.js'),'utf8');
const main=src('gardur');
const collision=main.match(/function inside\(x,y,polygon\) \{[\s\S]*?\n\}\nlet winterDeer=null;\nfunction canWalk\(x,y\) \{[\s\S]*?\n\}/);
assert.ok(collision,'load the actual production walk collision functions');
// Canvas test double identifies prepared sprites by their pixel commands.
const env={document:{createElement(){
  const pixels=[];
  return {pixels,getContext:()=>({fillRect(...coords){pixels.push([this.fillStyle,...coords]);}})};
}}};
env.window=env;
vm.createContext(env);
vm.runInContext([src('world'),src('camera'),src('hotdog'),src('night-characters'),
  'const blocked = PLACES.filter(place=>place.foot);',collision[0],src('winter-cat-art'),src('winter-mayor-art'),src('winter-roamers'),
  'Object.assign(globalThis,{createWinterRoamers, canWalk});'].join('\n'),env);
const ravenRender=[];
const game=env.createWinterRoamers({canWalk:env.canWalk,project:(x,y)=>[x,y],
  drawPatrol:e=>ravenRender.push(e.id)});
const gully={character:'gully',x:829,y:718}, raven={...gully,character:'raven'};
const names=()=>Array.from(game.entities(),a=>a.id), roamer=id=>game.entities().find(a=>a.id===id);
const initial=[885,795];
game.update(0,{player:gully});
assert.equal(game.patrol().id,'raven');
assert.equal(names().filter(id=>id==='raven'||id==='gully').length,1);
assert.deepEqual([roamer('raven').x,roamer('raven').y],initial);
game.update(0,{player:gully,helperActive:true});
assert.ok(!names().includes('raven'),'no second Raven when already helping');
game.update(0,{player:raven});
assert.ok(!names().includes('raven'),'no NPC copy when Raven is the player');
assert.equal(game.patrol().id,'gully');
const gullyStart=[game.patrol().x,game.patrol().y];
let traveled=false;
for(let i=0;i<90;i++){
  game.update(.1,{player:raven});const p=game.patrol();
  assert.ok(env.canWalk(p.x,p.y));
  if(Math.hypot(p.x-gullyStart[0],p.y-gullyStart[1])>10)traveled=true;
}
assert.ok(traveled,'Gully patrols the central area on Raven shifts');
screenshotSignature(game.patrol(),true);
assert.equal(ravenRender.at(-1),'gully');
console.log('✓ Both patrol around the center only when not controlled');

game.reset();
let sawFlee=false,sawReturn=false,resumedPatrol=false,movedGrylaDuringFlee=false,phoneTime=0;
let scareAnchor=null,sawPatrol=false,sawPause=false;
const seen={gryla:{x:[],y:[]},cat:{x:[],y:[]},mayor:{x:[],y:[]}};
const kidsPost=[918,1051];let stagedOffset=false, clearedOffset=false;
let lastG=null;
for(let i=0;i<1450;i++){
  game.update(.1,{player:gully});
  for(const e of game.entities()){
    assert.ok(env.canWalk(e.x,e.y),e.id+' unwalkable at '+e.x+' '+e.y);
    if(seen[e.id]){seen[e.id].x.push(e.x);seen[e.id].y.push(e.y);}
  }
  const r=roamer('raven'),gg=roamer('gryla'), mm=roamer('mayor');
  const [ox,oy]=game.panicOffset(...kidsPost,'test-fixed-post');
  if(Math.hypot(ox,oy)>10)stagedOffset=true;
  if(stagedOffset&&Math.hypot(ox,oy)<.01)clearedOffset=true;
  assert.ok(Math.hypot(r.x-initial[0],r.y-initial[1])<64,'Raven stays close to the central rally point');
  if(!r.scared&&Math.hypot(r.x-initial[0],r.y-initial[1])>10){sawPatrol=true;if(!r.moving)sawPause=true;}
  if(!scareAnchor&&r.scared)scareAnchor=[r.groundX,r.groundY];
  if(!sawReturn&&r.scared&&Math.hypot(r.x-r.groundX,r.y-r.groundY)>15){
    sawFlee=true;if(lastG&&Math.hypot(gg.x-lastG[0],gg.y-lastG[1])>2)movedGrylaDuringFlee=true;
  }
  if(sawFlee&&!r.scared&&Math.hypot(r.x-scareAnchor[0],r.y-scareAnchor[1])<.01)sawReturn=true;
  if(sawReturn&&!r.scared&&Math.hypot(r.x-scareAnchor[0],r.y-scareAnchor[1])>8)resumedPatrol=true;
  if(mm.phone)phoneTime+=.1;
  assert.ok(Math.hypot(mm.x-1527,mm.y-1095)<125,'mayor stays by flag');
  lastG=[gg.x,gg.y];
}
assert.ok(sawPatrol&&sawPause,'Raven patrols off-duty with pauses');
assert.ok(sawFlee&&sawReturn&&resumedPatrol&&movedGrylaDuringFlee,'Raven flees, returns to his patrol point, then resumes while Grýla keeps walking');
assert.ok(stagedOffset&&clearedOffset,'fixed-position NPC panic offset visibly leaves and returns');
assert.ok(phoneTime>145*.55&&phoneTime<145*.8,'mayor alternates phone and walking');
const span=vals=>Math.max(...vals)-Math.min(...vals);
assert.ok(span(seen.gryla.x)>720&&span(seen.gryla.y)>1100,'Grýla covers the park');
assert.ok(span(seen.cat.x)>200&&span(seen.cat.y)>400,'Yule Cat is not static');
assert.ok(span(seen.mayor.x)>50&&span(seen.mayor.y)>50,'mayor is not static');
console.log('✓ Actual park collision, full Grýla circuit, distinct cat and mayor paths, scare + return, frequent phone');

const testPace=(pace)=>{
  const r=env.createWinterRoamers({canWalk:env.canWalk,project:(x,y)=>[x,y]});
  r.update(.5,{player:gully,pace});return r.entities().find(e=>e.id==='mayor').step;
};
assert.ok(Math.abs(testPace(e=>e.id==='mayor'?.75:1)/testPace(()=>1)-.75)<1e-8);
console.log('✓ Mayor pacing can be reduced by a snowball without changing Grýla');

function screenshotSignature(e,reducedMotion){
  const draws=[];
  const mock={save(){},restore(){},translate(){},scale(){},
    fillRect(...args){draws.push([this.fillStyle,...args]);},
    drawImage(img,...args){draws.push([img.pixels,...args]);}};
  game.draw(mock,e,{reducedMotion});
  return JSON.stringify(draws);
}
for(const id of ['gryla','cat','mayor']){
  const e=roamer(id),p={...e,step:0,moving:true,phone:id==='mayor'};
  const q={...p,step:6};
  assert.ok(screenshotSignature(p,false).length>600,id+' should have a detailed sprite');
  assert.notEqual(screenshotSignature(p,false),screenshotSignature(q,false),id+' should have animation');
  assert.ok(screenshotSignature(p,true)!==screenshotSignature(q,true),id+' walking must not glide under reduced motion');
}
screenshotSignature(roamer('raven'),true);
assert.equal(ravenRender.at(-1),'raven');
console.log('✓ Every original sprite draws, animates with and without reduced decorative motion');
