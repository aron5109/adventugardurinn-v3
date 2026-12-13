// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const target=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await p.goto((/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href)+'?debug=1');
  await p.locator('#begin').tap();await p.locator('label[for=Raven]').tap();await p.locator('#confirm').tap();
  const far=await p.evaluate(()=>{
   const started=vaktStartsAt;vaktStartsAt=clock-600;updateStorm(.05);vaktStartsAt=started;
   return winterStorm.active;
  });
  assert.equal(far,false,'time alone must never start the storm');
  await p.evaluate(()=>{
   const pen=NIGHT_CHARACTERS.bounds;
   const x=pen.minX-WINTER_STORM.approachDistance-5;
   const y=Array.from({length:20},(_,i)=>pen.minY+25+i*3).find(y=>
     Array.from({length:10},(_,i)=>canWalk(x+i,y+i*.17)).every(Boolean));
   if(y===undefined)throw Error('no open approach to pen');
   Object.assign(player,{x,y});camera.x=x;camera.y=y;
  });
  assert.ok(await p.locator('#storm-banner').isHidden());
  const box=await p.locator('.pad [data-dir="left"]').boundingBox();
  const cdp=await p.context().newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});
  await p.waitForFunction(()=>taskQueue.has('deer'));
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.deepEqual(await p.evaluate(()=>{
    const ready=taskQueue.get('deer').ready;let hi=clock+61,lo=clock;cancelAnimationFrame(animationId);
    if(ready())return [false,false];
    while(hi-lo>.001){clock=(hi+lo)/2;if(ready())hi=clock;else lo=clock;}
    clock=lo;releaseNextTask();const waited=!winterStorm.active;
    clock=hi;releaseNextTask();return [waited,winterStorm.active];
  }),[true,true]);
  assert.equal(await p.evaluate(()=>winterDeer.phase),'broken');
  assert.equal(await p.locator('#storm-remaining').textContent(),'1:00');
  await p.evaluate(()=>updateStorm(60));
  assert.ok(await p.locator('#storm-banner').isHidden());
  await p.evaluate(()=>{player.x-=100;updateStorm(.05);player.x+=100;updateStorm(.05);});
  assert.ok(await p.locator('#storm-banner').isHidden());
  await p.locator('#open-settings').tap();await p.locator('#restart').tap();
  assert.equal(await p.evaluate(()=>winterDeer.phase),'idle');
  await p.locator('#open-settings').tap();await p.locator('#test-storm').tap();
  assert.equal(await p.locator('#storm-remaining').textContent(),'1:00');
  assert.equal(await p.evaluate(()=>winterDeer.phase),'broken');
  console.log('PASS mobile touch: walk into the reindeer approach to queue one minute before the storm; no repeat, manual test still works.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
