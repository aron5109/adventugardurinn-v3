#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const input=process.argv[2]||path.join(__dirname,'../demo/gonguprofun.html');
const url=/^(https?|file):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
const shots=process.env.NIGHT_SCREENSHOTS;
let checks=0;
const pass=(name)=>{checks++;console.log('PASS '+name);};
async function start(page,character){
  await page.goto(url,{waitUntil:'load',timeout:60000});
  await page.locator('#title-sound').click();
  await page.locator('#begin').click();
  if(character==='raven')await page.locator('label[for=Raven]').click();
  await page.locator('#confirm').click();
  await page.waitForFunction(()=>active&&images.sprites);
}
async function stageAt(page,id){
  // Focused checks place the character at a verified walkable approach; they
  // don't count as real-time navigation or substitute for the route suites.
  await page.evaluate(id=>{
    const p=PLACES.find(place=>place.id===id);
    const points=Array.from({length:32},(_,i)=>[p.x+Math.cos(i/32*2*Math.PI)*20,p.y+Math.sin(i/32*2*Math.PI)*20]);
    const point=points.find(([x,y])=>canWalk(x,y));
    if(!point)throw Error('no walkable approach to #'+id);
    [player.x,player.y]=point;camera.x=player.x;camera.y=player.y;
    renderNightActions();
  },id);
}
const snap=(page,name)=>shots?page.screenshot({path:path.join(shots,name+'.png'),animations:'disabled'}):Promise.resolve();
async function main(){
  if(shots)fs.mkdirSync(shots,{recursive:true});
  const browser=await chromium.launch({
    ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
    ...(process.env.PLAYWRIGHT_PROXY_SERVER?{proxy:{server:process.env.PLAYWRIGHT_PROXY_SERVER}}:{})
  });
  const errors=[],opts={ignoreHTTPSErrors:process.env.PLAYWRIGHT_IGNORE_HTTPS_ERRORS==='1'};
  const page=await browser.newPage({...opts,viewport:{width:1280,height:720}});
  const watch=p=>p.on('pageerror',e=>errors.push(e.message));
  watch(page);
  try{
    await start(page,'gully');
    assert.equal(await page.locator('#thirst').getAttribute('aria-valuetext'),'25%');
    const before=await page.evaluate(()=>needs.thirst);
    await page.waitForTimeout(500);
    assert(await page.evaluate(()=>needs.thirst)>before);
    await page.keyboard.press('m'); await page.locator('#map-dialog').waitFor({state:'visible'});
    const paused=await page.evaluate(()=>[clock,needs.thirst,nightEvents.flag].join(':'));
    await page.waitForTimeout(200);
    assert.equal(await page.evaluate(()=>[clock,needs.thirst,nightEvents.flag].join(':')),paused);
    await page.keyboard.press('m');await page.locator('#map-dialog').waitFor({state:'hidden'});
    pass('needs update during play and freeze when map is open');
    await stageAt(page,3);
    await page.locator('#night-primary').click();
    assert(await page.evaluate(()=>needs.thirst)<3);
    await page.locator('#night-secondary').click();
    assert(await page.evaluate(()=>needs.hunger)<3);
    pass('Gully can drink cocoa and eat marshmallows');
    await stageAt(page,1);
    await page.evaluate(()=>{updateNightEvents(18);renderNightActions();});
    await page.locator('#night-primary').filter({hasText:'Slökkva á jólaljósunum'}).waitFor();
    await snap(page,'tree-sparks');
    await page.keyboard.press('f');
    assert.equal(await page.evaluate(()=>nightEvents.tree),'fixed');
    await page.evaluate(()=>updateNightEvents(55));
    assert.equal(await page.evaluate(()=>nightEvents.tree),'fixed');
    pass('the nearby player can cut tree lights before ignition');
    await page.evaluate(()=>{resetPosition();updateNightEvents(51);});
    await stageAt(page,1);
    await page.locator('#night-primary').filter({hasText:'Sækja slökkvitæki'}).waitFor();
    await snap(page,'tree-fire');
    await page.evaluate(()=>{player.x=extinguisherStand.x;player.y=extinguisherStand.y;renderNightActions();});
    await page.getByRole('button',{name:'Taka slökkvitæki · F',exact:true}).click();
    await stageAt(page,1);
    await page.getByRole('button',{name:'Nota slökkvitæki · F',exact:true}).click();
    await page.waitForFunction(()=>nightEvents.tree==='fixed');
    pass('unattended electrical fault progresses to a separately extinguishable fire');
    await stageAt(page,14);
    await page.locator('#night-primary').filter({hasText:'Hífa fánann'}).waitFor();
    await snap(page,'flag-down');
    await page.locator('#night-primary').click();
    await page.waitForFunction(()=>nightEvents.flag==='hoisting'&&nightEvents.lift>0);
    await page.waitForFunction(()=>nightEvents.flag==='restored',null,{timeout:6500});
    await snap(page,'flag-up');
    pass('Gully can hoist the fallen flag and see it restored');
    await page.evaluate(()=>resetPosition());
    assert.deepEqual(await page.evaluate(()=>[nightEvents.tree,nightEvents.flag,Math.round(needs.thirst)]),['normal','raised',25]);
    await page.locator('#open-settings').click();
    assert.match(await page.locator('#settings .credit').innerText(),/Aron Þór Guðmundsson/);
    pass('restart restores statuses and settings display credit');
    const compact=await browser.newPage({...opts,viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    watch(compact); await start(compact,'raven');
    await stageAt(compact,3);
    await compact.locator('#night-primary').filter({hasText:'Fá heitt kakó'}).tap();
    assert(await compact.evaluate(()=>needs.thirst)<3);
    await compact.evaluate(()=>updateNightEvents(33));
    await stageAt(compact,14);
    await compact.locator('#night-primary').filter({hasText:'Hífa fánann'}).tap();
    await compact.waitForFunction(()=>nightEvents.flag==='restored',null,{timeout:6500});
    pass('Raven can drink cocoa and hoist the flag using mobile-sized touch');
    assert.deepEqual(errors,[]);
    pass('no uncaught browser errors');
    console.log(checks+'/8 overnight browser checks passed; Chromium '+browser.version());
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
