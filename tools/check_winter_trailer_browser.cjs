#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
// Use localhost HTTP for prototype assets to avoid a tainted file:// canvas.
const input=process.argv[2]||path.join(__dirname,'../demo/gonguprofun.html');
const url=/^(https?|file):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
const screenshots=process.env.TRAILER_SCREENSHOTS;
if(screenshots)fs.mkdirSync(screenshots,{recursive:true});

async function open(browser,character,viewport){
  const page=await browser.newPage({viewport,ignoreHTTPSErrors:process.env.PLAYWRIGHT_IGNORE_HTTPS_ERRORS==='1'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url,{waitUntil:'load',timeout:60000});
  await page.locator('#begin').click();
  if(character==='raven')await page.locator('label[for=Raven]').click();
  await page.locator('#confirm').click();
  await page.waitForFunction(key=>active&&player.character===key,character);
  await page.evaluate(character=>{
    // Position the character to exercise the actual E interaction and natural RAF playback.
    toiletIncident.reset(character);renderIncidentUI();renderTasks();
    const park=WINTER_TRAILER.config.park;
    const pos=character==='raven'?{x:park.x+19,y:park.y+5}:TOILET_TASK.target;
    if(!canWalk(pos.x,pos.y))throw Error('Invalid test placement');
    Object.assign(player,{x:pos.x,y:pos.y});Object.assign(camera,{x:pos.x,y:pos.y});
  },character);
  return {page,errors};
}
async function proof(page,name){
  if(screenshots)await page.screenshot({path:path.join(screenshots,name+'.png')});
}
async function runRaven(browser){
  const {page,errors}=await open(browser,'raven',{width:1280,height:720});
  try {
    await page.getByRole('button',{name:'Færa kerruna · E'}).waitFor();
    await page.waitForFunction(()=>{
      const data=ctx.getImageData(0,0,scene.width,scene.height).data;
      let teal=0,steel=0;
      for(const p of winterTrailer.poses){
        const [cx,cy]=project(p.x,p.y);
        for(let y=Math.max(0,cy-30);y<Math.min(scene.height,cy+13);y++){
          for(let x=Math.max(0,cx-37);x<Math.min(scene.width,cx+37);x++){
            const i=4*(x+y*scene.width);
            if(data[i]===68&&data[i+1]===141&&data[i+2]===133)teal++;
            if(data[i]===172&&data[i+1]===182&&data[i+2]===186)steel++;
          }
        }
      }
      return teal>=5&&steel>=5;
    });
    await proof(page,'raven-car-parked');
    console.log('PASS Raven reaches the E action; painted car and steel trailer are both visible');
    await page.keyboard.press('e');
    await page.waitForFunction(()=>winterTrailer.phase==='approach'&&winterTrailer.playerHidden);
    const before=await page.evaluate(()=>winterTrailer.poses.map(p=>[p.x,p.y]));
    await page.waitForFunction(initial=>winterTrailer.poses.every((p,i)=>Math.hypot(p.x-initial[i][0],p.y-initial[i][1])>7),before);
    await page.locator('#open-settings').click();
    const paused=await page.evaluate(()=>winterTrailer.poses.map(p=>[p.x,p.y]));
    await page.waitForTimeout(400);
    assert.deepEqual(await page.evaluate(()=>winterTrailer.poses.map(p=>[p.x,p.y])),paused);
    await page.locator('#settings .close').click();
    await page.waitForFunction(()=>winterTrailer.phase==='shovelling'&&winterTrailer.playerWorkPose.progress>.4,{},{timeout:20000});
    assert.equal(await page.evaluate(()=>winterTrailer.playerHidden),false);
    await proof(page,'raven-shovels');
    console.log('PASS Raven drives both pieces continuously, pauses with settings, and shovels with visible cargo');
    await page.waitForFunction(()=>winterTrailer.phase==='depart'&&winterTrailer.poses[1].loading===1,{},{timeout:16000});
    await proof(page,'raven-drives-away');
    await page.waitForFunction(()=>!winterTrailer.locksPlayer&&winterTrailer.phase==='gone',{},{timeout:19000});
    assert.deepEqual(await page.evaluate(()=>({clear:winterTrailer.poses.length===0,walkable:canWalk(player.x,player.y),hidden:winterTrailer.playerHidden})),
      {clear:true,walkable:true,hidden:false});
    await page.locator('#open-settings').click();
    await page.locator('#restart').click();
    await page.waitForFunction(()=>winterTrailer.phase==='parked'&&winterTrailer.poses[1].loading===0);
    console.log('PASS Loaded rig drives away before disappearing; Raven can walk and restart restores parked rig');
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}
async function runGully(browser){
  const {page,errors}=await open(browser,'gully',{width:390,height:844});
  try {
    await page.keyboard.press('e');
    await page.locator('#phone-dialog').waitFor({state:'visible'});
    await page.locator('#call-raven').click();
    await page.locator('#call-overlay').waitFor({state:'visible'});
    await page.waitForFunction(()=>winterTrailer.phase==='approach'&&!winterTrailer.locksPlayer);
    await page.waitForFunction(()=>toiletIncident.phase==='working'&&winterTrailer.phase==='staged');
    assert.deepEqual(await page.evaluate(()=>[winterTrailer.helper.x,winterTrailer.helper.y]),await page.evaluate(()=>[WINTER_TRAILER.config.workPosition.x,WINTER_TRAILER.config.workPosition.y]));
    assert.equal(await page.evaluate(()=>winterRoamers.entities().some(p=>p.id==='raven')),false);
    await proof(page,'gully-raven-at-work-mobile');
    console.log('PASS Gully’s phone dispatches one Raven and convoy; mobile view continues without duplicate Raven');
    await page.waitForFunction(()=>toiletIncident.phase==='complete'&&winterTrailer.phase==='depart',{},{timeout:19000});
    assert.equal(await page.evaluate(()=>winterTrailer.poses[1].loading),1);
    await page.waitForFunction(()=>winterTrailer.phase==='gone',{},{timeout:19000});
    console.log('PASS Gully’s helper finishes, drives a loaded rig out and releases it only after departure');
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}
(async()=>{
  const browser=await chromium.launch({
    ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
    ...(process.env.PLAYWRIGHT_PROXY_SERVER?{proxy:{server:process.env.PLAYWRIGHT_PROXY_SERVER}}:{})
  });
  try {await Promise.all([runRaven(browser),runGully(browser)]);}
  finally {await browser.close();}
  console.log('5/5 integrated trailer browser checks passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
