// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const target=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
try{
 for(const [character,touch] of [['gully',false],['raven',true]]){
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:850},isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const act=(locator)=>touch?locator.tap():locator.click();
  await page.goto((/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href)+'?debug=1');
  await act(page.locator('#begin'));
  if(character==='raven')await act(page.locator('label[for=Raven]'));
  await act(page.locator('#confirm'));
  await act(page.locator('#open-settings'));
  await act(page.locator('#test-snowman'));
  assert.equal(await page.evaluate(()=>snowmanPhase),'lost');
  assert.deepEqual(await page.evaluate(()=>[snowman.x,snowman.y,canWalk(fallenCarrot.x,fallenCarrot.y)]),[1115,1402,true]);
  const obj=await page.evaluate(()=>mapObjectives().find(o=>o.id==='snowman').point);
  assert.deepEqual([obj.x,obj.y],[1108,1388]);
  assert.equal(await page.evaluate(()=>nightChoices.some(o=>o.id==='snowman')),false);
  const place=()=>page.evaluate(()=>{const goal=snowmanObjective();Object.assign(player,{x:goal.x,y:goal.y});Object.assign(camera,{x:player.x,y:player.y});renderNightActions();draw();});
  await place();
  if(!touch&&process.env.SNOWMAN_SCREENSHOT)await page.screenshot({path:process.env.SNOWMAN_SCREENSHOT});
  async function use(s){
    const control=page.getByRole('button',{name:s});
    await control.waitFor();
    if(touch)await act(control);
    else await page.keyboard.press('f');
  }
  await use('Tína upp gulrótina · F');
  assert.equal(await page.evaluate(()=>snowmanPhase),'carried');
  assert.equal(await page.evaluate(()=>mapObjectives().find(o=>o.id==='snowman').point===snowman),true);
  await place();await use('Setja nefið aftur á · F');
  assert.equal(await page.evaluate(()=>snowmanPhase),'done');
  assert.equal(await page.evaluate(()=>mapObjectives().some(o=>o.id==='snowman')),false);
  await act(page.locator('#open-settings'));
  await act(page.locator('#restart'));
  assert.equal(await page.evaluate(()=>snowmanPhase),'waiting');
  if(!touch){
   const timing=await page.evaluate(()=>{
    cancelAnimationFrame(animationId);
    const start=clock;const started={};
    for(let i=1;i<=1440;i++){
     clock=start+i*.25;
     if(mayorCalling())flagCallElapsed=Math.min(flagCallDuration,flagCallElapsed+.25);
    updateTaskStarts(.25);
     for(const id of introducedTasks)if(!(id in started))started[id]=i*.25;
    }
    return Object.values(started).sort((a,b)=>a-b).map((t,i,a)=>i?t-a[i-1]:t).concat(snowmanPhase);
   });
   assert.ok(timing.slice(1,-1).every(gap=>gap>=35));
   assert.equal(timing.at(-1),'lost');
  }
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log('PASS snowman position, pickup, route, replacement and reset for Gully keyboard and Raven touch.');
}finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
