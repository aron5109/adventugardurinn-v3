// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const { chromium }=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
const target=/^https?:/.test(input)?input:pathToFileURL(path.resolve(input)).href;
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  for(const [character,touch] of [['gully',false],['raven',true]]){
   const p=await b.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}:{viewport:{width:1280,height:800}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   const click=async l=>touch?l.tap():l.click();
   p.setDefaultTimeout(4500);await p.goto(target);
   await click(p.locator('#begin'));
   if(character==='raven')await click(p.locator('label[for=Raven]'));
   await click(p.locator('#confirm'));
   await p.waitForFunction(()=>parkEffects.get('extinguisher').buffer&&effectsContext.state==='running');
   const prepare=seconds=>p.evaluate(seconds=>{
     const tree=PLACES.find(o=>o.id===1);
     Object.assign(player,{x:tree.x+20,y:tree.y,step:0,moving:false});
     Object.assign(camera,{x:player.x,y:player.y});
     nightEvents.reset();nightEvents.tick(seconds);
     // Do not introduce an unrelated call in the middle of a fire fixture.
     if(nightEvents.flag==='down'){nightEvents.hoistFlag();nightEvents.tick(3);}
     renderNightActions();renderTasks();
     return player.character;
   },seconds);
   assert.equal(await prepare(20),character);
   await click(p.getByRole('button',{name:'Slökkva á jólaljósunum · F',exact:true}));
   assert.deepEqual(await p.evaluate(()=>[nightEvents.tree,treeSprayElapsed]),['fixed',null]);
   await prepare(65);
   assert.equal(await p.evaluate(()=>canWalk(extinguisherStand.x,extinguisherStand.y)),true);
   assert.equal(await p.evaluate(()=>mapObjectives().find(e=>e.id==='tree').point===extinguisherStand),true);
   const both=await p.evaluate(()=>{
     snowballQuest.report();
     const objectives=mapObjectives();
     drawMap();
     const legend=document.querySelector('#map-task').textContent;
     return {marks:objectives.filter(e=>['tree','snowballs'].includes(e.id)).map(e=>[e.id,e.mark]),legend};
   });
   assert.deepEqual(both.marks,[['tree','T'],['snowballs','S']]);
   assert.match(both.legend,/T · Slökkvitæki/);
   assert.match(both.legend,/S · Snjóboltaforinginn/);
   assert.deepEqual(await p.evaluate(()=>[beginTreeSpray(),parkEffects.get('extinguisher').playing]),[false,null]);
   await p.evaluate(()=>{
     Object.assign(player,{x:extinguisherStand.x,y:extinguisherStand.y});
     Object.assign(camera,{x:player.x,y:player.y});renderNightActions();
   });
   await click(p.getByRole('button',{name:'Taka slökkvitæki · F',exact:true}));
   assert.equal(await p.evaluate(()=>hasExtinguisher),true);
   assert.equal(await p.evaluate(()=>mapObjectives().find(e=>e.id==='tree').point.id),1);
   await prepare(65);
   const fire=p.getByRole('button',{name:'Nota slökkvitæki · F',exact:true});
   if(touch)await fire.tap();else await p.keyboard.press('f');
   assert.deepEqual(await p.evaluate(()=>[nightEvents.tree,treeSprayElapsed!==null,player.moving]),['fire',true,false]);
   assert.deepEqual(await p.evaluate(()=>[!!parkEffects.get('extinguisher').playing,parkEffects.get('extinguisher').buffer.duration]),[true,.85]);
   await p.waitForFunction(()=>nightEvents.tree==='fixed');
   assert.equal(await p.evaluate(()=>parkEffects.get('extinguisher').playing),null);
   assert.equal(await p.evaluate(()=>treeSprayElapsed),null);
   assert.match(await p.locator('#night-alert').textContent(),/^Eldurinn er slökktur/);
   const afterFire=await p.evaluate(()=>{
     renderTasks();setTrackedTask('tree');
     return {track:trackedTask,row:activeTasks.has('tree'),stand:mapObjectives().find(e=>e.id==='tree').point===extinguisherStand,owed:extinguisherReturn};
   });
   assert.deepEqual(afterFire,{track:'tree',row:true,stand:true,owed:'tree'});
   const stand=()=>p.evaluate(()=>{
     Object.assign(player,{x:extinguisherStand.x,y:extinguisherStand.y});
     Object.assign(camera,{x:player.x,y:player.y});renderNightActions();
   });
   await stand();await click(p.getByRole('button',{name:'Skila slökkvitækinu · F',exact:true}));
   assert.deepEqual(await p.evaluate(()=>[hasExtinguisher,extinguisherReturn,activeTasks.has('tree'),trackedTask]),[false,null,false,'snowballs']);
   const briefing=await p.evaluate(()=>{
     clock=vaktStartsAt+195;recordTaskStart('test-spacing');
     updateTaskStarts(.05);
     const queued=taskQueue.has('gryla'),notActive=!grylaTaskActive();
     for(const key of [...taskQueue.keys()])if(key!=='gryla')taskQueue.delete(key);
     clock=tasksHeldUntil;releaseNextTask();renderTasks();
     const entry=mapObjectives().find(e=>e.id==='gryla');setTrackedTask('gryla');
     return {queued,notActive,visible:activeTasks.has('gryla'),text:entry.description,toolTarget:entry.point===extinguisherStand,row:document.querySelector('[data-task="gryla"]').textContent};
   });
   assert.deepEqual([briefing.queued,briefing.notActive,briefing.visible,briefing.toolTarget],[true,true,true,true]);
   assert.match(briefing.row,/Stöðva Grýlu.*Sæktu slökkvitækið/);
   assert.match(briefing.text,/slökkvitæk/i);
   await stand();await click(p.getByRole('button',{name:'Taka slökkvitæki · F',exact:true}));
   await p.evaluate(()=>{
     const gry=winterRoamers.entities().find(e=>e.id==='gryla');
     Object.assign(player,{x:gry.x+18,y:gry.y});Object.assign(camera,{x:player.x,y:player.y});renderNightActions();
   });
   await click(p.getByRole('button',{name:'Reyna að stöðva Grýlu · F',exact:true}));
   assert.ok(await p.evaluate(()=>!!parkEffects.get('extinguisher').playing));
   await p.waitForFunction(()=>winterRoamers.entities().find(e=>e.id==='gryla').frozen);
   assert.equal(await p.evaluate(()=>parkEffects.get('extinguisher').playing),null);
   const frozen=await p.evaluate(()=>{
     const gry=winterRoamers.entities().find(e=>e.id==='gryla'),x=gry.x,y=gry.y;
     for(let i=0;i<20;i++)winterRoamers.update(.05,{player});
     return {still:gry.x===x&&gry.y===y,panic:winterRoamers.panicOffset(x+8,y,'test')};
   });
   assert.deepEqual(frozen,{still:true,panic:[0,0]});
   assert.deepEqual(await p.evaluate(()=>[extinguisherReturn,activeTasks.has('gryla'),activeTasks.has('returnTool'),mapObjectives().find(e=>e.id==='returnTool').point===extinguisherStand]),['gryla',false,true,true]);
   assert.equal(await p.evaluate(()=>trackedTask),'returnTool');
   await stand();await click(p.getByRole('button',{name:'Skila tækinu og ljúka vakt · F',exact:true}));
   assert.deepEqual(await p.evaluate(()=>[hasExtinguisher,extinguisherReturn,activeTasks.has('returnTool'),!!roamingGryla().frozen]),[false,null,false,true]);
   assert.equal(await p.locator('#game-loss').getAttribute('data-outcome'),'win');
   assert.equal(await p.locator('#game-loss-title').textContent(),'Þú vannst!');
   assert.equal(await p.evaluate(()=>active),false);
   await click(p.getByRole('button',{name:'Byrja nýja vakt'}));
   assert.ok(await p.locator('#character-screen').isVisible());
   await click(p.locator('#confirm'));
   assert.equal(await p.evaluate(()=>active&&!grylaResolved),true);
   assert.deepEqual(await p.evaluate(()=>[grylaReported,extinguisherReturn,activeTasks.has('returnTool')]),[false,null,false]);
   assert.deepEqual(await p.evaluate(()=>[hasExtinguisher,!!winterRoamers.entities().find(e=>e.id==='gryla').frozen]),[false,false]);
   assert.deepEqual(errors,[]);
   console.log('PASS',character,touch?'mobile touch (reduced motion)':'desktop F');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
