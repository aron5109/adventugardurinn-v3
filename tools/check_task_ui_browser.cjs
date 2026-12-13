// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
const url=/^https?:/.test(input)?input:pathToFileURL(path.resolve(input)).href;
(async()=>{
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
 for(const [width,height,mobile] of [[1593,1219,false],[1366,660,false],[390,844,true],[690,320,true]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile});
  await p.goto(url);
  await p.locator('#begin').click();await p.locator('#confirm').click();
  await p.evaluate(()=>{
   updateNightEvents(33);updateNightEvents(flagCallDuration);snowballQuest.report();startSnowman();winterBear.report();
   winterStorm.start();strikeDeerGate();renderStorm();renderDeerTask();renderTasks();
  });
  await p.locator('#tasks-toggle').click();
  await p.locator('[data-task=flag] [data-task-map]').click();
  await p.locator('#map-dialog .close').click();
  assert.match(await p.locator('#tracked-task-label').textContent(),/^Valið verkefni: Fáninn$/);
  await p.locator('#tasks-toggle').click();
  assert.equal(await p.locator('[data-task=flag]').getAttribute('aria-current'),'true');
  const layout=await p.evaluate(()=>{
   const list=$('#task-list'),rect=list.getBoundingClientRect();
   const rail=$('.rail').getBoundingClientRect();
   return {fits:rect.left>=0&&rect.right<=innerWidth&&rect.bottom<=innerHeight&&rect.top>=rail.bottom,
    horizontal:list.scrollWidth<=list.clientWidth+1,
    scrollable:list.scrollHeight<=list.clientHeight||getComputedStyle(list).overflowY==='auto',
    padHidden:!$('.pad').getClientRects().length,clock};
  });
  assert.ok(layout.fits&&layout.horizontal&&layout.scrollable&&layout.padHidden,JSON.stringify(layout));
  await p.waitForTimeout(200);
  assert.equal(await p.evaluate(()=>clock),layout.clock,'reading a task pauses its deadline');
  await p.locator('#close-book').click();
  await p.evaluate(()=>{reports.hide('task-intro');announceNight('Fleiri verkefni eru í gangi á meðan bylurinn stendur.');});
  const concurrent=await p.evaluate(()=>{
    const a=$('#night-alert').getBoundingClientRect(),b=$('#storm-banner').getBoundingClientRect();
    return a.width>0&&b.width>0&&(a.left>=b.right||a.right<=b.left||a.bottom<=b.top||a.top>=b.bottom);
  });
  assert.ok(concurrent,'a storm clock stays clear of announcements');
  await p.evaluate(()=>{updateStorm(61,true);renderTasks()});
  assert.ok(await p.locator('#storm-banner').isHidden());
  assert.match(await p.locator('#night-alert').innerText(),/opinn aftur/);
  await p.close();
  console.log('PASS',width,height);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
