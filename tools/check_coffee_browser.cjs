// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
const url=/^https?:/.test(input)?input:pathToFileURL(path.resolve(input)).href;
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  for(const [character,touch] of [['gully',false],['raven',true]]){
   const p=await b.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   const press=async loc=>touch?loc.tap():loc.click();
   p.setDefaultTimeout(6500);await p.goto(url);
   await press(p.locator('#begin'));
   if(character==='raven')await press(p.locator('label[for=Raven]'));
   await press(p.locator('#confirm'));
   await p.evaluate(()=>{
    Object.assign(player,HOTDOG_SHOP.door,{energy:35});
    if(!hotdogShop.enter(player))throw Error('Cannot enter test fixture');
    enteredShop();
    Object.assign(hotdogShop.position,HOTDOG_SHOP.room.counterTarget);
    Object.assign(needs,{hunger:65,thirst:70,stress:20});
    renderShopUI();renderNightActions();
   });
   const open=()=>press(p.locator('#shop-action'));
   const state=()=>p.evaluate(()=>({wallet:hotdogShop.wallet,kind:hotdogShop.consumingKind,hunger:needs.hunger,thirst:needs.thirst,energy:player.energy,speech}));
   await open();
   assert.deepEqual(await p.locator('#shop-options input').evaluateAll(inputs=>inputs.map(v=>v.value)),['all','ketchup','coffee']);
   assert.equal(await p.locator('#shop-options label').filter({hasText:'Kaffi'}).locator('strong').textContent(),'750 kr.');
   if(character==='gully'){
    const before=await state();
    await press(p.getByRole('button',{name:'Kaupa pylsu',exact:true}));
    assert.equal(await p.locator('#shop-dialog').getAttribute('open'),null);
    const after=await state();
    assert.deepEqual([after.wallet,after.kind,after.speech],[before.wallet,null,'Oj, ég vil frekar sykurpúða!']);
    assert.ok(after.energy>=before.energy&&after.energy-before.energy<.2,'refusal has no energy effect apart from normal resting ticks');
   }else{
    const before=await state();
    await press(p.getByRole('button',{name:'Kaupa pylsu',exact:true}));
    const eating=await state();
    assert.deepEqual([eating.wallet,eating.kind,eating.energy],[before.wallet-750,'hotdog',before.energy]);
    await p.waitForFunction(()=>!hotdogShop.eating);
    const after=await state();
    assert.ok(after.energy>=before.energy+25 && after.energy<before.energy+25.2,'meal grants 25 plus any normal rest ticks');
    assert.ok(after.hunger<before.hunger-40);
   }
   await p.evaluate(()=>{player.energy=characters[player.character].maxEnergy;needs.thirst=5;updateVitals();});
   await open();await p.locator('input[value=coffee]').check();
   assert.ok(await p.getByRole('button',{name:'Kaupa kaffi',exact:true}).isDisabled());
   await press(p.locator('#shop-dialog .close'));
   await p.evaluate(()=>{needs.thirst=70;updateVitals();});
   await open();await p.locator('input[value=coffee]').check();
   const beforeCoffee=await state();
   const buy=p.getByRole('button',{name:'Kaupa kaffi',exact:true});
   assert.ok(await buy.isEnabled(),'Coffee remains buyable at full energy when thirsty');
   await press(buy);
   const drinking=await state();
   assert.deepEqual([drinking.wallet,drinking.kind,drinking.energy],[beforeCoffee.wallet-750,'coffee',beforeCoffee.energy]);
   assert.match(await p.locator('#shop-description').textContent(),/drekkur kaffið/);
   await p.waitForFunction(()=>!hotdogShop.eating);
   const afterCoffee=await state();
   assert.equal(afterCoffee.energy,beforeCoffee.energy);
   assert.ok(afterCoffee.hunger>=beforeCoffee.hunger,'Coffee does not satiate hunger');
   assert.ok(afterCoffee.thirst<beforeCoffee.thirst-40,'Coffee reduces thirst');
   assert.deepEqual(errors,[]);
   console.log('PASS',character,touch?'390×844 touch':'1280×800','actual shop menu, role rule and coffee effects');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
