// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path'),fs=require('node:fs');
const target=process.argv[2]||'demo/gonguprofun.html';
async function fit(page,selector){
 const v=await page.locator(selector).evaluate(el=>{
  const r=el.getBoundingClientRect(),screen=el.querySelector('.call-camera').getBoundingClientRect();
  const pad=document.querySelector('.pad').getBoundingClientRect(),profile=document.querySelector('.profile').getBoundingClientRect();
  const overlap=(a,b)=>a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;
  return {fits:r.left>=3&&r.top>=3&&r.right<=innerWidth-3&&r.bottom<=innerHeight-3,
    content:el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1,
    bezel:Number.parseFloat(getComputedStyle(el).borderRadius),camera:screen.width,layout:[r.toJSON(),pad.toJSON(),profile.toJSON()],controlOverlap:overlap(r,pad)||overlap(r,profile)};
 });
 assert.ok(v.fits&&v.content&&v.bezel<=3&&v.camera===0,JSON.stringify(v));
 if(selector==='#call-overlay')assert.equal(v.controlOverlap,false,'temporary call screen must not cover touch controls or player profile: '+JSON.stringify(v.layout));
}
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 const proof=process.env.PHONE_PROOF;if(proof)fs.mkdirSync(proof,{recursive:true});
 try{
  await Promise.all([
   [{width:390,height:844},'Gully','no-preference'],
   [{width:320,height:568},'Raven','reduce'],
   [{width:690,height:320},'Gully','reduce'],
  ].map(async ([viewport,name,reducedMotion])=>{
   const p=await b.newPage({viewport,isMobile:true,hasTouch:true,reducedMotion});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href);
   await p.locator('#begin').tap();await p.locator('label[for="'+name+'"]').tap();await p.locator('#confirm').tap();
   const shot=(phase)=>proof&&p.screenshot({path:path.join(proof,phase+'-'+viewport.width+'.png')});
   if(name==='Gully'){
    await p.evaluate(()=>{toiletIncident.reset('gully');Object.assign(player,TOILET_TASK.target);renderIncidentUI();renderTasks();});
    const open=async()=>{
     await p.locator('#tasks-toggle').tap();await p.locator('#incident-action').tap();
     assert.equal(await p.evaluate(()=>document.activeElement.id),'call-raven');
     await fit(p,'#phone-dialog');
    };
    await open();await shot('contact');
    await p.locator('#phone-dialog .close').tap();
    assert.equal(await p.evaluate(()=>toiletIncident.phase),'reported');
    await open();await p.locator('#call-raven').tap();
    assert.equal(await p.locator('#call-name').textContent(),'Raven');
    assert.match(await p.locator('#call-direction').textContent(),/Úthringing/);
    await fit(p,'#call-overlay');await shot('outgoing');
    await p.locator('#call-overlay').waitFor({state:'hidden'});
    assert.match(await p.evaluate(()=>toiletIncident.phase),/enroute|working|complete/);
   }
   await p.evaluate(()=>{updateNightEvents(33);renderTasks();});
   const overlay=p.locator('#call-overlay');
   assert.equal(await overlay.getAttribute('aria-label'),'Sími '+name);
   assert.equal(await p.locator('#call-name').textContent(),'Bæjarstjórinn');
   assert.equal(await p.locator('#call-direction').textContent(),'Símtal berst');
   assert.equal(await p.evaluate(()=>!!document.querySelector('dialog[open]')),false);
   assert.equal(await p.evaluate(()=>flagBriefed()),false);
   await p.waitForFunction(()=>document.querySelector('#call-phase').textContent.includes('Fáninn er dottinn'));
   assert.equal(await p.locator('#call-direction').textContent(),'Símtal í gangi');
   await fit(p,'#call-overlay');await shot('mayor');
   await overlay.waitFor({state:'hidden'});
   assert.equal(await p.evaluate(()=>flagBriefed()),true);
   assert.deepEqual(errors,[]);
   console.log('PASS '+viewport.width+'×'+viewport.height+' / '+name+': compact portrait and call layout, call flow and flag briefing');
   await p.close();
  }));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
