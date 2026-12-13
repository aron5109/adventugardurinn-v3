// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const target=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
try{
 for(const [width,height,touch] of [[1497,1000,false],[390,844,true],[690,320,true]]){
  const p=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
  const action=loc=>touch?loc.tap():loc.click();
  await p.goto(/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href);
  await action(p.locator('#begin'));await action(p.locator('#confirm'));
  const stage=which=>p.evaluate(which=>{
   const point=which==='tool'?extinguisherStand:PLACES.find(x=>x.id===3);
   Object.assign(player,{x:point.x,y:point.y});Object.assign(camera,{x:point.x,y:point.y});
   renderNightActions();positionNightActions();draw();
  },which);
  await stage('tool');
  await p.getByRole('button',{name:'Taka slökkvitæki · F',exact:true}).waitFor();
  const bounds=()=>p.evaluate(()=>{
   const actions=document.querySelector('#night-actions').getBoundingClientRect(),rect=scene.getBoundingClientRect();
   const [,feet]=project(player.x,player.y);
   const btn=[...document.querySelectorAll('#night-actions button:not([hidden])')].map(n=>({height:n.getBoundingClientRect().height,font:parseFloat(getComputedStyle(n).fontSize)}));
   return {top:actions.top,bottom:actions.bottom,x:(actions.left+actions.right)/2,feet:rect.top+feet*rect.height/scene.height,btn};
  });
  let b=await bounds();
  assert.ok(Math.abs(b.x-width/2)<=2);
  assert.ok(b.top>=55&&b.bottom<=b.feet-18&&b.bottom>=height*.35,'buttons sit in the central band above the character');
  assert.ok(b.btn.every(o=>o.height>=48&&o.font>=16));
  await action(p.getByRole('button',{name:'Taka slökkvitæki · F',exact:true}));
  await stage('kiosk');await p.getByRole('button',{name:'Fá sykurpúða · 750 kr.',exact:true}).waitFor();
  b=await bounds();
  assert.equal(b.btn.length,2,'both choices fit together');
  assert.ok(b.btn.every(o=>o.height>=48&&o.font>=16));
  assert.ok(Math.abs(b.x-width/2)<=2&&b.bottom<=b.feet-18);
  if(process.env.ACTION_SCREENSHOT&&!touch)await p.screenshot({path:process.env.ACTION_SCREENSHOT});
  await p.close();
  console.log('PASS centered and legible context actions at '+width+'×'+height);
 }
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
