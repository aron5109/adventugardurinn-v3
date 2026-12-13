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
   const p=await b.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}:{viewport:{width:1280,height:800}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   const press=async loc=>touch?loc.tap():loc.click();
   const action=async text=>{
    const button=p.getByRole('button',{name:text,exact:true});
    await button.waitFor();
    if(touch)await button.tap();else await p.keyboard.press('f');
   };
   const state=()=>p.evaluate(()=>({soda:sodaState,wallet:hotdogShop.wallet,inside:hotdogShop.inside,lost:lossDialog.open,clock}));
   p.setDefaultTimeout(6500);await p.goto(url);
   await press(p.locator('#begin'));
   if(character==='raven')await press(p.locator('label[for=Raven]'));
   await press(p.locator('#confirm'));
   const enter=()=>p.evaluate(()=>{
    Object.assign(player,HOTDOG_SHOP.door);
    if(!hotdogShop.enter(player))throw Error('Cannot enter test fixture');
    enteredShop();renderNightActions();
   });
   const near=()=>p.evaluate(()=>{Object.assign(hotdogShop.position,{x:80,y:43});renderNightActions();});
   await enter();
   const glint=await p.evaluate(()=>{
     const old=clock,[x,y]=shopProject(76.0,27.6);
     const sample=t=>{clock=t;drawShopInterior();return [...ctx.getImageData(Math.round(x)-2,Math.round(y)-2,5,5).data];};
     const dark=sample(0),bright=sample(1.36),clear=sample(2.1);clock=old;
     return {appears:bright.some((n,i)=>n!==dark[i]),goesAway:clear.every((n,i)=>n===dark[i])};
   });
   assert.deepEqual(glint,{appears:true,goesAway:true},'fridge has a brief visual clue without opening');
   assert.equal(await p.getByRole('button',{name:/gos/i}).count(),0,'no secret actions at the entrance');
   await near();
   await action('Opna goskælinn · F');
   assert.equal((await state()).soda,'open');
   assert.equal((await state()).lost,false);
   await press(p.getByRole('button',{name:'Loka kælinum',exact:true}));
   assert.equal((await state()).soda,'sealed');
   assert.equal((await state()).lost,false);
   await action('Opna goskælinn · F');
   await action('Stela gosi · F');
   assert.equal((await state()).soda,'stolen');
   assert.equal((await state()).lost,false,'consequence starts as a movie, not a loss dialog');
   assert.equal((await state()).wallet,1500);
   await p.locator('#police-caption[data-phase=arrive]').waitFor();
   assert.ok(await p.evaluate(()=>!!parkEffects.get('siren').playing));
   assert.equal(await p.locator('#game-loss-restart').isVisible(),false);
   assert.equal(await p.locator('#hud').evaluate(el=>el.inert),true);
   const stopped=await state();
   await p.keyboard.press('Escape');
   await p.locator('#police-caption[data-phase=approach]').waitFor();
   assert.equal(await p.evaluate(()=>parkEffects.get('siren').playing),null);
   await p.locator('#police-caption[data-phase=escort]').waitFor();
   assert.match(await p.locator('#police-caption').textContent(),new RegExp(character,'i'));
   assert.ok(await p.evaluate(()=>policeSprites.car.naturalWidth>0&&policeSprites.officer.naturalWidth>0));
   if(process.env.POLICE_SCREENSHOTS)await p.screenshot({path:process.env.POLICE_SCREENSHOTS+'-'+character+'-escort.png'});
   await p.locator('#police-caption[data-phase=depart]').waitFor();
   assert.ok(await p.evaluate(()=>!!parkEffects.get('siren').playing));
   assert.equal((await state()).lost,false,'departure completes before jail');
   await p.locator('#game-loss-jail').waitFor();
   assert.match(await p.locator('#game-loss-text').textContent(),/fangelsi.*stela gosi/);
   assert.equal((await state()).clock,stopped.clock);
   assert.equal((await state()).lost,true,'escape does not bypass the loss');
   assert.equal(await p.evaluate(()=>document.activeElement.id),'game-loss-restart');
   if(touch)await press(p.locator('#game-loss-restart'));else await p.keyboard.press('Enter');
   await p.locator('#game-loss').waitFor({state:'hidden'});
   assert.ok(await p.locator('#character-screen').isVisible());
   await press(p.locator(touch?'label[for=Gully]':'label[for=Raven]'));
   await press(p.locator('#confirm'));
   assert.equal(await p.evaluate(()=>player.character),touch?'gully':'raven');
   assert.equal((await state()).soda,'sealed');
   assert.equal((await state()).lost,false);
   assert.equal(await p.getByRole('button',{name:/drekka gosið/i}).count(),0);
   await enter();await near();
   assert.ok(await p.getByRole('button',{name:'Opna goskælinn · F',exact:true}).isVisible(),'can discover it again after a restart');
   assert.deepEqual(errors,[]);
   console.log('PASS',character,touch?'390×844 touch/reduced motion':'1280×800 keyboard','hidden fridge, car, jail, restart');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
