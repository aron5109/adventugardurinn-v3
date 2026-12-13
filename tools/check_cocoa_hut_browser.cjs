// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright'), {pathToFileURL}=require('node:url'), path=require('node:path');
const target=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
 for(const [character,touch] of [['gully',false],['raven',true]]){
  const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:850},isMobile:touch,hasTouch:touch});
  const click=loc=>touch?loc.tap():loc.click();const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href);
  await click(p.locator('#begin'));
  if(character==='raven')await click(p.locator('label[for=Raven]'));
  await click(p.locator('#confirm'));
  const initial=await p.evaluate(()=>{const h=PLACES.find(p=>p.id===3);Object.assign(player,{x:h.x,y:h.y,energy:42});needs.hunger=75;needs.thirst=80;renderNightActions();return hotdogShop.wallet;});
  assert.equal(initial,1500);
  await click(p.getByRole('button',{name:'Fá sykurpúða · 750 kr.',exact:true}));
  const after=await p.evaluate(()=>({wallet:hotdogShop.wallet,energy:player.energy,hunger:needs.hunger,speech}));
  if(character==='gully'){assert.equal(after.wallet,750);assert.ok(after.hunger<=50&&after.energy>=50);}
  else {assert.equal(after.wallet,1500);assert.ok(after.hunger>=75);assert.equal(after.speech,'Oj, ég vil frekar pylsu!');}
  await click(p.getByRole('button',{name:'Fá heitt kakó · 750 kr.',exact:true}));
  const drink=await p.evaluate(()=>({wallet:hotdogShop.wallet,thirst:needs.thirst}));
  assert.equal(drink.wallet,after.wallet-750);assert.ok(drink.thirst<34);
  assert.deepEqual(errors,[]);await p.close();console.log('PASS '+character+' cocoa and marshmallow counter');
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
