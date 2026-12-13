// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const target=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(7000);
  await p.goto((/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href)+'?debug=1');
  await p.locator('#begin').tap();await p.locator('#confirm').tap();
  await p.locator('#open-settings').tap();
  const paused=await p.evaluate(()=>clock);
  await p.waitForTimeout(350);
  assert.equal(await p.evaluate(()=>clock),paused,'settings pause active game time');
  await p.locator('#settings .close').tap();
  const report=await p.evaluate(()=>{
   cancelAnimationFrame(animationId);
   resetPosition();
   const start=clock,origin={x:player.x,y:player.y};
   const at={};let brief=null,sparks=null,snowballEffect=false;
   for(let i=1;i<=1436;i++){
    clock=start+i/4;
    if(i===20)Object.assign(player,{x:deerGate.x+16,y:deerGate.y});
    if(i===22)Object.assign(player,origin);
    if(mayorCalling())flagCallElapsed=Math.min(flagCallDuration,flagCallElapsed+.25);
    updateTaskStarts(.25);renderTasks();
    for(const id of introducedTasks)if(!(id in at))at[id]=i/4;
    if(nightEvents.tree==='sparks')sparks??=i/4;
    if(flagBriefed())brief??=i/4;
    if(snowballQuest.phase!=='waiting')snowballEffect=true;
   }
   return {at,brief,sparks,snowballEffect};
  });
  assert.equal(report.at.toilet,60);
  assert.equal(report.at.deer,95);
  assert.ok(report.at.tree>=77&&report.at.snowballs>=72&&report.at.flag>=92&&report.at.bear>=140);
  assert.equal(report.at.gryla,195,'the one-minute delay does not apply to Grýla');
  assert.ok(report.at.snowman>=270, JSON.stringify(report));
  const ordered=Object.values(report.at).sort((a,b)=>a-b);
  assert.ok(ordered.slice(1).every((v,i)=>v-ordered[i]>=35));
  assert.equal(report.sparks,report.at.tree);
  assert.ok(report.brief>report.at.flag);
  assert.equal(report.snowballEffect,true);
  await p.locator('#open-settings').tap();
  await p.locator('#restart').tap();
  assert.deepEqual(await p.evaluate(()=>[...introducedTasks]),[]);
  assert.equal(await p.evaluate(()=>taskQueue.size),0);
  await p.locator('#open-settings').tap();await p.locator('#test-storm').tap();
  assert.ok(await p.evaluate(()=>winterStorm.active&&introducedTasks.has('deer')));
  assert.deepEqual(errors,[]);
  console.log('PASS: 60-second buffer except Grýla, 35-second spacing, fresh tree fuse, flag briefing, restart and manual testing.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
