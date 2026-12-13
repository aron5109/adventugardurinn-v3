// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
const url=/^https?:/.test(input)?input:pathToFileURL(path.resolve(input)).href;
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
  await p.goto(url);await p.locator('#begin').tap();await p.locator('#confirm').tap();
  assert.equal(await p.evaluate(()=>taskDeadlines.size),0);
  await p.evaluate(()=>{toiletIncident.reset('gully');renderIncidentUI();renderTasks();});
  assert.equal(await p.locator('#next-task-timer').textContent(),'Næst 5:00');
  for(const [id,dialog] of [['open-settings','settings'],['open-map','map-dialog']]){
    await p.locator('#'+id).tap();
    const before=await p.evaluate(()=>({clock,deadline:taskDeadlines.get('toilet')}));
    await p.waitForTimeout(320);
    assert.deepEqual(await p.evaluate(()=>({clock,deadline:taskDeadlines.get('toilet')})),before,id+' pauses active time');
    await p.locator('#'+dialog+' .close').tap();
  }
  const timeline=await p.evaluate(()=>{
    cancelAnimationFrame(animationId);
    const orig=taskDeadlines.get('toilet');
    clock=orig-253;startSnowman();renderTasks();setTrackedTask('snowman');
    const start=taskDeadlines.get('snowman'),first=nextTaskTimer.textContent;
    clock+=47;snowmanPhase='carried';renderTasks();
    setTrackedTask('toilet');setTrackedTask('snowman');
    return {orig,start,same:taskDeadlines.get('snowman')===start,
      nearest:nextTaskDeadline(),first,snow:taskTimers.get('snowman').textContent};
  });
  assert.equal(timeline.start-timeline.orig,47);
  assert.deepEqual([timeline.same,timeline.nearest,timeline.first,timeline.snow],[true,timeline.orig,'Næst 4:13','4:13']);
  await p.locator('#tasks-toggle').tap();
  assert.ok(await p.locator('[data-task="toilet"] .quest-timer').isVisible());
  assert.ok(await p.locator('[data-task="snowman"] .quest-timer').isVisible());
  await p.locator('#tasks-toggle').tap();
  const exact=await p.evaluate(()=>{
    // Isolate the snowman exact-boundary case from the earlier toilet deadline.
    toiletIncident.reset('raven');renderTasks();
    clock=taskDeadlines.get('snowman');
    Object.assign(player,{x:snowman.x,y:snowman.y});snowmanAction();renderTasks();
    return [active,taskDeadlines.has('snowman'),rewardedTasks.has('snowman')];
  });
  assert.deepEqual(exact,[true,false,true],'completion on exact clock tick wins');
  const inherited=await p.evaluate(()=>{
    reportGryla();renderTasks();const due=taskDeadlines.get('gryla');
    const start=taskTimers.get('gryla').textContent;
    clock+=19;winterRoamers.freezeGryla();extinguisherReturn='gryla';renderTasks();
    return [taskDeadlines.has('gryla'),taskDeadlines.get('returnTool')===due,taskTimers.get('returnTool').textContent,start];
  });
  assert.deepEqual(inherited,[false,true,'14:41','15:00']);
  const expired=await p.evaluate(()=>{
    const due=taskDeadlines.get('returnTool');
    clock=due-.01;lastTime=1000;tick(1050);
    return {active,clock,due,timeout:taskTimers.get('returnTool').textContent};
  });
  assert.deepEqual(expired,{active:false,clock:expired.due,due:expired.due,timeout:'0:00'});
  const timeout=p.getByText('Tíminn er útrunninn',{exact:true});
  await timeout.waitFor();
  assert.match(await p.getByRole('dialog').textContent(),/Stöðva Grýlu.*15 mínútum/);
  const still=await p.evaluate(()=>clock);
  await p.waitForTimeout(250);
  assert.equal(await p.evaluate(()=>clock),still);
  await p.getByRole('button',{name:/Byrja (aftur|nýja vakt)/i}).tap();
  assert.ok(await p.locator('#character-screen').isVisible());
  assert.equal(await p.evaluate(()=>active),false);
  await p.locator('#confirm').tap();
  assert.equal(await p.evaluate(()=>active),true);
  assert.equal(await p.evaluate(()=>taskDeadlines.has('returnTool')),false);
  assert.equal(await p.evaluate(()=>taskDeadlines.size),0);
  const ordinary=await p.evaluate(()=>{
    toiletIncident.reset('gully');renderIncidentUI();renderTasks();
    const due=taskDeadlines.get('toilet');clock=due;renderTasks();
    return [active,lossDialog.dataset.outcome,lossText.textContent];
  });
  assert.deepEqual(ordinary,[false,'loss','Þú náðir ekki að klára „Kamarinn við svellið“ á 5 mínútum.']);
  assert.deepEqual(errors,[]);
  console.log('PASS: 300 active seconds, paused settings/map, independent deadlines, phase + tracking stability, exact boundary, 15-minute Grýla + inherited return, one-shot loss and clean retry (390×844 touch).');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
