#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const input=process.argv[2]||path.join(__dirname,'../demo/gonguprofun.html');
const url=/^(https?|file):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
const dir=process.env.WINTER_SCREENSHOTS;
let checks=0;
const pass=s=>{checks++; console.log('PASS '+s);};
async function shot(page,name) {
  if(!dir)return;
  fs.mkdirSync(dir,{recursive:true});await page.screenshot({path:path.join(dir,name+'.png')});
}
async function jump(page,point){
  await page.evaluate(([x,y])=>{if(!canWalk(x,y))throw Error('bad test placement');Object.assign(player,{x,y});Object.assign(camera,{x,y});},point);
}
async function main(){
  const browser=await chromium.launch({...process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}});
  const errors=[];
  try{
    const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    phone.on('pageerror',e=>errors.push(e.message));
    await phone.goto((url)+'?debug=1',{waitUntil:'load'});await phone.locator('#begin').click();await phone.locator('#confirm').click();
    await phone.waitForFunction(()=>active&&winterRoamers.entities().some(e=>e.id==='raven'));
    assert.equal(await phone.evaluate(()=>winterRoamers.entities().filter(e=>e.id==='raven').length),1);
    pass('Gully spawns exactly one idle Raven in the middle of the park');
    await phone.locator('#open-settings').click();await phone.locator('#music-enabled').uncheck();
    await phone.locator('#test-storm').click();await phone.locator('#storm-banner').waitFor();
    assert.match(await phone.locator('#storm-remaining').innerText(),/^1:00$/);
    await shot(phone,'snjobylur-farsimaskjar');
    await phone.locator('#open-settings').click();
    const before=await phone.evaluate(()=>winterStorm.remaining);
    await new Promise(r=>setTimeout(r,300));
    assert.equal(await phone.evaluate(()=>winterStorm.remaining),before);
    await phone.locator('#settings .close').click();
    await phone.evaluate(()=>{updateStorm(winterStorm.remaining-.08);});
    await phone.locator('#storm-banner').waitFor({state:'hidden'});
    await phone.locator('#night-alert').filter({hasText:'opinn aftur'}).waitFor({state:'visible',timeout:9000});
    pass('mobile settings start a one-minute storm, pause it, and reopen');
    await phone.evaluate(()=>{toiletIncident.reset(player.character);renderIncidentUI();renderTasks();});
    await jump(phone,[1437,1468]);await phone.keyboard.press('e');
    await phone.locator('#phone-dialog').waitFor();await phone.locator('#call-raven').click();
    await phone.locator('#call-overlay').waitFor();
    await shot(phone,'simtal-farsimaskjar');
    await phone.locator('#call-overlay').waitFor({state:'hidden', timeout:9000});
    assert.equal(await phone.evaluate(()=>winterTrailer.phase),'approach');
    assert.equal(await phone.evaluate(()=>winterRoamers.entities().some(e=>e.id==='raven')),false);
    pass('Gully call displays a phone, then dispatches the attached trailer without a duplicate Raven');
    await phone.evaluate(()=>{
      const dt=.05;
      for(let i=0;i<510;i++){
        updateIncident(dt);
        winterTrailer.update(dt,{player,helperProgress:toiletIncident.phase==='working'?toiletIncident.elapsed/TOILET_TASK.workDuration:null});
      }
    });
    assert.equal(await phone.evaluate(()=>toiletIncident.phase),'complete');
    const state=await phone.evaluate(()=>winterTrailer.phase);
    assert.ok(['walk_to_car','depart','gone'].includes(state),state);
    pass('Gully call work finishes and sends Raven off with the trailer');
    const desktop=await browser.newPage({viewport:{width:1280,height:720}});
    desktop.on('pageerror',e=>errors.push(e.message));
    await desktop.goto((url)+'?debug=1',{waitUntil:'load'});await desktop.locator('#begin').click();
    await desktop.locator('label[for=Raven]').click();await desktop.locator('#confirm').click();
    await desktop.waitForFunction(()=>active&&player.character==='raven');
    const park=await desktop.evaluate(()=>Object.values(WINTER_TRAILER.config.park));
    await jump(desktop,park);
    assert.equal(await desktop.evaluate(()=>winterRoamers.entities().some(e=>e.id==='raven')),false);
    await desktop.locator('#night-primary').waitFor();
    await shot(desktop,'bill-og-kerra');
    await desktop.keyboard.press('e');
    assert.equal(await desktop.evaluate(()=>winterTrailer.phase),'approach');
    const phases=await desktop.evaluate(()=>{
      const phases=new Set();
      for(let i=0;i<850;i++){
        winterTrailer.update(.05,{player});phases.add(winterTrailer.phase);
      }
      return [...phases];
    });
    for(const phase of ['walk_to_work','shovelling','walk_to_car','depart','gone'])assert.ok(phases.includes(phase),phases.join(','));
    assert.equal(await desktop.evaluate(()=>canWalk(player.x,player.y)&&!winterTrailer.locksPlayer&&winterTrailer.poses.length===0),true);
    pass('Raven takes the trailer, shovels, drives it away, and gets controls back');
    await desktop.evaluate(()=>{ Object.assign(player,{x:940,y:929});Object.assign(camera,{x:940,y:929}); });
    assert.deepEqual(await desktop.evaluate(()=>winterRoamers.entities().map(e=>e.id).sort()),['cat','gryla','guest-a','guest-b',...Array.from({length:7},(_,i)=>'guest-park-'+i),'gully','mayor']);
    assert.deepEqual(errors,[]);
    pass('both screen sizes render without script errors');
    console.log(checks+'/'+checks+' passed ('+browser.version()+')');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
