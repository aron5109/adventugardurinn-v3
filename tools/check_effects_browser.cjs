// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  for(const touch of [false,true]){
   const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:850},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'});
   const use=x=>touch?x.tap():x.click(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(7000);
   await p.goto((/^https?:/.test(input)?input:pathToFileURL(path.resolve(input)).href)+'?debug=1');
   await use(p.locator('#begin'));if(touch)await use(p.locator('label[for=Raven]'));await use(p.locator('#confirm'));
   await p.waitForFunction(()=>parkEffects.get('lightning').buffer&&parkEffects.get('mayor-ring').buffer&&parkEffects.get('tree-fire').buffer&&effectsContext.state==='running');
   await use(p.locator('#open-settings'));await use(p.locator('#test-storm'));
   const strike=await p.evaluate(()=>[!!parkEffects.get('lightning').playing,winterDeer.phase,parkEffects.get('lightning').buffer.duration]);
   assert.deepEqual(strike.slice(0,2),[true,'broken']);assert.ok(strike[2]>4&&strike[2]<5);
   await use(p.locator('#open-settings'));await use(p.locator('#effects-enabled'));
   assert.equal(await p.evaluate(()=>parkEffects.get('lightning').playing),null);
   await use(p.locator('#restart'));await use(p.locator('#open-settings'));await use(p.locator('#test-storm'));
   assert.deepEqual(await p.evaluate(()=>[winterDeer.phase,parkEffects.get('lightning').playing]),['broken',null]);
   await use(p.locator('#open-settings'));await use(p.locator('#effects-enabled'));await use(p.locator('#restart'));
   const ring=await p.evaluate(()=>{
     cancelAnimationFrame(animationId);updateNightEvents(32); // Starts the mayor call outside of the pacing queue.
     const playing=parkEffects.get('mayor-ring').playing;
     renderCallOverlay();
     return [!!playing,playing===parkEffects.get('mayor-ring').playing,$('#call-phase').textContent,player.character];
   });
   assert.deepEqual(ring,[true,true,touch?'Hringir í Raven …':'Hringir í Gully …',touch?'raven':'gully']);
   assert.equal(await p.evaluate(()=>{
     flagCallElapsed=flagCallRing;renderCallOverlay();return parkEffects.get('mayor-ring').playing;
   }),null);
   const fire=await p.evaluate(()=>{
     Object.assign(player,{x:firePlace.x+16,y:firePlace.y});
     updateTreeFireEffect();
     const item=parkEffects.get('tree-fire');
     const quietBefore=!item.playing;
     nightEvents.tick(34);updateTreeFireEffect();
     const node=item.playing,duration=item.buffer.duration;
     updateTreeFireEffect();
     const same=node===item.playing;
     Object.assign(player,{x:firePlace.x+180,y:firePlace.y});updateTreeFireEffect();
     const quietFar=!item.playing;
     Object.assign(player,{x:firePlace.x+16,y:firePlace.y});updateTreeFireEffect();
     const heardAgain=!!item.playing;
     nightEvents.fixTree();updateTreeFireEffect();
     return [duration,quietBefore,node?.loop,same,quietFar,heardAgain,!item.playing];
   });
   assert.deepEqual(fire,[5,true,true,true,true,true,true]);
   assert.deepEqual(errors,[]);
   console.log('PASS '+(touch?'touch':'desktop')+': decoded effects; lightning sync, mute, single mayor ringtone and exact five-second fire loop');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
