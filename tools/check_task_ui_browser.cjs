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
  const r=await p.evaluate(()=>{
   const list=document.querySelector('#task-list');
   const center=e=>{const r=e.getBoundingClientRect();return (r.left+r.right)/2};
   return {scrolls:list.scrollHeight>list.clientHeight,overflow:getComputedStyle(list).overflowY,centered:Math.abs(center(document.querySelector('#storm-banner'))-innerWidth/2)<2};
  });
  assert.deepEqual(r,{scrolls:mobile,overflow:mobile?'auto':'visible',centered:true});
  if(height===320){
   const concurrent=await p.evaluate(()=>{
    announceNight('Fleiri verkefni eru í gangi á meðan bylurinn stendur.');
    const r=s=>document.querySelector(s).getBoundingClientRect();
    return {visible:!document.querySelector('#storm-banner').hidden&&!document.querySelector('#night-alert').hidden,
      panelClear:r('#task-list').bottom<=r('.pad').top};
   });
   assert.deepEqual(concurrent,{visible:true,panelClear:true},'landscape controls remain clear with both notices');
  }
  await p.evaluate(()=>{updateStorm(61,true);renderTasks()});
  const end=await p.evaluate(()=>{
   const a=document.querySelector('#night-alert');const r=a.getBoundingClientRect(), l=document.querySelector('#task-list').getBoundingClientRect();
   return {show:!a.hidden,centered:Math.abs((r.left+r.right)/2-innerWidth/2)<2,above:r.bottom<=l.top};
  });
  assert.deepEqual(end,{show:true,centered:true,above:true},width+'x'+height);
  await p.close();
  console.log('PASS',width,height);
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
