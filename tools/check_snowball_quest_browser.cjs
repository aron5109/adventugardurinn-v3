// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
const url=/^(file|https?):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
(async()=>{
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  for(const [character,reducedMotion] of [['Gully','no-preference'],['Raven','reduce']]){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url);await page.locator('#begin').tap();await page.locator('label[for="'+character+'"]').tap();await page.locator('#confirm').tap();
   await page.evaluate(()=>{
     snowballQuest.report();renderTasks(); // Isolate this quest; global pacing has its own test.
     window.snowSpeech=[];const original=ctx.fillText;
     ctx.fillText=function(text,...rest){if(text==='Ha ha ha!'||text==='GLÚPS!')window.snowSpeech.push(text);return original.call(this,text,...rest);};
   });
   await page.waitForFunction(()=>snowballQuest.phase==='leader');
   assert.ok(await page.evaluate(()=>winterRoamers.entities().filter(e=>e.kind==='winter-guest').length===9));
   await page.waitForFunction(()=>winterSnowball.balls.some(b=>winterRoamers.entities().filter(e=>e.kind==='winter-guest').some(guest=>Math.hypot(b.toX-guest.x,b.toY-guest.y)<8)),{},{timeout:14000});
   await page.locator('#tasks-toggle').tap();
   assert.ok(await page.locator('[data-task=snowballs]').isVisible());
   await page.locator('[data-task=snowballs] [data-task-map]').tap();
   assert.ok(await page.locator('#map-dialog').isVisible());
   await page.locator('#map-dialog .close').tap();
   // Set up contact positions; the cat runs its actual route, with no teleport or time jump.
   await page.evaluate(()=>{const k=winterSnowball.kids[1];player.x=k.x+8;player.y=k.y+22;renderNightActions();});
   assert.ok(await page.getByRole('button',{name:/Biðja krakkana/}).isHidden());
   await page.evaluate(()=>{const k=snowLeader();player.x=k.x-8;player.y=k.y;renderNightActions();camera.x=player.x;camera.y=player.y;});
   await page.getByRole('button',{name:/Biðja krakkana/}).tap();
   await page.waitForFunction(()=>window.snowSpeech.includes('Ha ha ha!'));
   await page.waitForFunction(()=>snowballQuest.phase==='cat');
   const start=await page.evaluate(()=>{const k=yuleCat();player.x=k.x+8;player.y=k.y;camera.x=player.x;camera.y=player.y;renderNightActions();return {x:k.x,y:k.y};});
   await page.getByRole('button',{name:/Tala við Jólaköttinn/}).tap();
   await page.waitForFunction(({x,y})=>snowballQuest.followCat&&Math.hypot(yuleCat().x-x,yuleCat().y-y)>15&&Math.hypot(camera.x-yuleCat().x,camera.y-yuleCat().y)<16,start,{timeout:13000});
   await page.waitForFunction(()=>window.snowSpeech.includes('GLÚPS!')&&snowballQuest.hideTarget,undefined,{timeout:26000});
   assert.ok(await page.evaluate(()=>snowballQuest.followCat));
   await page.waitForFunction(()=>snowballQuest.phase==='done'&&Math.hypot(camera.x-player.x,camera.y-player.y)<5);
   assert.ok(await page.evaluate(()=>snowballQuest.hideTarget&&snowballQuest.stopThrowing&&winterSnowball.balls.length===0));
   assert.ok(await page.locator('[data-task=snowballs]').isHidden());
   await page.locator('#open-settings').tap();await page.locator('#restart').tap();
   assert.ok(await page.evaluate(()=>snowballQuest.phase==='waiting'&&!snowballQuest.hideTarget&&!snowballQuest.stopThrowing));
   assert.deepEqual(errors,[]);console.log('PASS '+character+': guests, correct leader, laugh, cat, camera, GLÚPS, no more throws, restart.');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
