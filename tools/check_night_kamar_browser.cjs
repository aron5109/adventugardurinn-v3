#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const input=process.argv[2] || path.join(__dirname,'../demo/gonguprofun.html');
const url=/^(https?|file):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
const screenshots=process.env.KAMAR_SCREENSHOTS;
const errors=[];
let passed=0;
const report=name=>{passed++;console.log('PASS '+name);};
const frames=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
const inRoom=page=>page.waitForFunction(()=>kamar.inside && $('#play').dataset.room==='kamar');
const outside=page=>page.waitForFunction(()=>!kamar.inside && !$('#play').dataset.room);
const snap=(page,name)=>screenshots? page.screenshot({path:path.join(screenshots,name+'.png')}):Promise.resolve();

async function start(page,character){
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url,{waitUntil:'load',timeout:60000});
  await page.locator('#begin').click();
  if(character==='raven')await page.locator('label[for=Raven]').click();
  await page.locator('#confirm').click();
  await page.waitForFunction(character=>active&&images.sprites&&player.character===character,character);
  // Scope this suite to door activation/indoor gameplay. Navigation to the
  // same naturally walkable doorway is covered by check_incident.cjs.
  await page.evaluate(()=>{
    if(!canWalk(NIGHT_KAMAR.door.x,NIGHT_KAMAR.door.y)) throw new Error('Door is blocked');
    toiletIncident.reset(player.character);renderIncidentUI();renderTasks();
    Object.assign(player,NIGHT_KAMAR.door);camera.x=player.x;camera.y=player.y;
  });
  await page.locator('#night-primary').waitFor({state:'visible'});
}

async function heldUntil(page,key,predicate,timeout=5000){
  await page.keyboard.down(key);
  try{await page.waitForFunction(predicate,undefined,{timeout});}
  finally{await page.keyboard.up(key);}
}

async function main(){
  if(screenshots)fs.mkdirSync(screenshots,{recursive:true});
  const browser=await chromium.launch({
    ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
    ...(process.env.PLAYWRIGHT_PROXY_SERVER?{proxy:{server:process.env.PLAYWRIGHT_PROXY_SERVER}}:{})
  });
  try{
    const opts={ignoreHTTPSErrors:process.env.PLAYWRIGHT_IGNORE_HTTPS_ERRORS==='1'};
    const desktop=await browser.newPage({...opts,viewport:{width:1280,height:720}});
    await start(desktop,'gully');
    assert.match(await desktop.locator('[data-action=kamar]').innerText(),/Fara inn í kamar/);
    await desktop.keyboard.press('k');
    await inRoom(desktop);
    assert.equal(await desktop.evaluate(()=>toiletIncident.phase),'reported');
    assert.equal(await desktop.locator('#phone-dialog').getAttribute('open'),null);
    assert.match(await desktop.locator('#scene').getAttribute('aria-label'),/Inni í útikamrinum/);
    await frames(desktop);
    assert.equal(await desktop.evaluate(()=>nightKamarArt.width),128);
    await snap(desktop,'gully-interior');
    report('Gully enters with K and the reported mission remains available');
    await heldUntil(desktop,'ArrowUp',()=>kamar.position.y<73);
    assert.ok(await desktop.evaluate(()=>kamar.position.step>5));
    await heldUntil(desktop,'ArrowDown',()=>!kamar.inside);
    await outside(desktop);
    assert.ok(await desktop.evaluate(()=>canWalk(player.x,player.y)&&toiletIncident.phase==='reported'));
    report('Indoor keyboard movement exits through the centered threshold to a walkable spot');
    await desktop.keyboard.press('e');
    await desktop.waitForFunction(()=>$('#phone-dialog').open);
    await desktop.locator('#call-raven').click();
    await desktop.waitForFunction(()=>toiletIncident.phase==='calling');
    report('E still opens the mission phone and Gully can call Raven after exiting');
    await desktop.close();

    for(const viewport of [{width:390,height:844},{width:844,height:390}]){
      const phone=await browser.newPage({...opts,viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1});
      await start(phone,'raven');
      await phone.locator('#night-primary').tap();
      await inRoom(phone);
      assert.equal(await phone.evaluate(()=>player.character==='raven'&&toiletIncident.phase==='inactive'),true);
      await snap(phone,'raven-'+viewport.width+'x'+viewport.height);
      await heldUntil(phone,'ArrowDown',()=>kamar.nearExit()); // move into reach of the touch exit
      assert.match(await phone.locator('#night-primary').innerText(),/Fara út/);
      await phone.locator('#night-primary').tap();
      await outside(phone);
      assert.ok(await phone.evaluate(()=>canWalk(player.x,player.y)));
      await phone.close();
      report('Raven touch entry and touch exit at '+viewport.width+'×'+viewport.height);
    }
    assert.deepEqual(errors,[]);
    report('No uncaught browser errors');
    console.log(passed+'/6 integrated kamar checks passed; Chromium '+browser.version());
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
