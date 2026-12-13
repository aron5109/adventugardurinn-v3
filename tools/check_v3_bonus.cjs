// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors=[];
  try{
    for(const mobile of [false,true]){
      const page=await browser.newPage({viewport:mobile?{width:320,height:568}:{width:1280,height:720},
        hasTouch:mobile,isMobile:mobile,reducedMotion:mobile?'reduce':'no-preference'});
      page.on('pageerror',e=>errors.push(e.message));
      const input=process.argv[2]||'demo/gonguprofun.html';
      await page.goto(/^https?:/.test(input)?input:pathToFileURL(path.resolve(input)).href);
      await page.click('#begin');await page.click('label[for=Raven]');await page.click('#confirm');
      const initial=await page.evaluate(()=>{
        cancelAnimationFrame(animationId);
        Object.assign(player,WINTER_TRAILER.config.park);
        if(!beginTrailer())throw Error('Trailer unavailable');
        const advance=dt=>{winterTrailer.update(dt,{player});renderNightActions();draw();};
        window.advance=advance;
        for(let i=0;i<100&&winterTrailer.phase!=='shovelling';i++)advance(.1);
        const moveTo=(i,t)=>advance((i+t)*WINTER_TRAILER.cycleSeconds-winterTrailer.playerWorkPose.elapsed);
        window.moveToBeat=moveTo;
        moveTo(0,.59);
        return {energy:player.energy,ready:$('#throw-bonus').dataset.beat};
      });
      assert.equal(initial.ready,'ready');
      const button=page.locator('#throw-bonus');
      assert.equal(await page.isVisible('#throw-marker'),!mobile);
      const hit=()=>mobile?button.tap():page.keyboard.press('Space');
      await hit();await hit();
      assert.equal(await page.evaluate(()=>throwBonus.count),1);
      await page.evaluate(()=>moveToBeat(1,.18));await hit();
      await page.evaluate(()=>moveToBeat(1,.68));await hit();
      assert.equal(await page.evaluate(()=>throwBonus.count),1,'No spamming a missed stroke');
      await page.evaluate(()=>moveToBeat(2,.68));
      await page.click('#open-map');await page.keyboard.press('f');
      assert.equal(await page.evaluate(()=>throwBonus.count),1,'Map pauses timing');
      await page.click('#map-dialog .close');await hit();
      for(const cycle of [3,4]){await page.evaluate(i=>moveToBeat(i,.67),cycle);await hit();}
      const after=await page.evaluate(()=>{advance(.7);return [throwBonus.count,player.energy,$('#throw-bonus').hidden];});
      assert.deepEqual(after,[4,initial.energy+8,true]);
      const records=await page.evaluate(()=>{
        const results=[
          shiftRecord('gully',3,3,210),shiftRecord('gully',2,5,202),shiftRecord('gully',3,4,211),
          shiftRecord('gully',3,4,212),shiftRecord('gully',3,4,210),shiftRecord('raven',2,0,353)];
        resetPosition();
        return [results.map(r=>r.improved),throwBonus.count,$('#throw-bonus').hidden];
      });
      assert.deepEqual(records,[[true,false,true,false,true,true],0,true]);
      assert.deepEqual(errors,[]);
      console.log('PASS',mobile?'touch, reduced motion':'keyboard','timing, early input, repeat input, pause, replay and per-character records');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
