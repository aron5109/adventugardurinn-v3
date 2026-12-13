// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(/^https?:/.test(input)?input:pathToFileURL(path.resolve(input)).href);
  await p.locator('#begin').tap();await p.locator('#confirm').tap();
  await p.evaluate(()=>{
   const m=winterRoamers.entities().find(e=>e.id==='mayor');
   const pos=[[m.x+23,m.y+20],[m.x-23,m.y-20]].find(([x,y])=>canWalk(x,y));
   if(!pos)throw Error('No walkable flag approach');
   [player.x,player.y]=pos;[camera.x,camera.y]=pos;
   const original=ctx.fillText;window.linesPainted=[];
   ctx.fillText=function(text,...args){window.linesPainted.push(text);return original.call(this,text,...args);};
  });
  await p.waitForFunction(()=>window.linesPainted.includes('Það vantar fleiri fána hérna'),{},{timeout:18000});
  for(const expected of ['Stærsti fáninn','Bær tækifæranna']){
    await p.evaluate(()=>{nextMayorSpeech=clock;});
    await p.waitForFunction(word=>window.linesPainted.includes(word),expected);
  }
  assert.ok(await p.evaluate(()=>window.linesPainted.includes('Bæjarstjórinn')));
  await p.evaluate(()=>{updateNightEvents(33);updateMayorSpeech();});
  assert.equal(await p.evaluate(()=>mayorSpeech),'');
  assert.equal(await p.locator('#call-name').textContent(),'Bæjarstjórinn');
  assert.deepEqual(errors,[]);
  console.log('PASS 390×844: all three mayor lines paint on game canvas; ambient speech yields to the flag call.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
