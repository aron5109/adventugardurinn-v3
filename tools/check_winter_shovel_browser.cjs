#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const source=process.argv[2]||path.join(__dirname,'../demo/gonguprofun.html');
const url=/^(file|https?):/.test(source)?source:pathToFileURL(path.resolve(source)).href;

async function examine(browser,character,reducedMotion){
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,
    isMobile:true,hasTouch:true,reducedMotion});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  try{
    await page.goto(url);
    await page.locator('#begin').tap();
    if(character==='raven')await page.locator('label[for=Raven]').tap();
    await page.locator('#confirm').tap();
    await page.waitForFunction(key=>active&&player.character===key,character);
    await page.evaluate(key=>{
      // Fixture positioning only; use the same visible controls as a phone.
      const point=key==='raven'?WINTER_TRAILER.config.park:TOILET_TASK.target;
      if(!canWalk(point.x,point.y))throw Error('Test site must be walkable');
      Object.assign(player,point);Object.assign(camera,point);
      if(key==='gully')toiletIncident.reset('gully');
      renderNightActions();renderIncidentUI();
    },character);
    if(character==='raven')await page.getByRole('button',{name:'Færa kerruna · E'}).tap();
    else{
      await page.locator('#tasks-toggle').tap();
      await page.locator('#incident-action').tap();
      await page.locator('#call-raven').tap();
    }
    await page.waitForFunction(()=>parkEffects.get('shovel').buffer&&effectsContext.state==='running');
    const rv=await page.evaluate((key)=>{
      cancelAnimationFrame(animationId);
      const ready=()=>key==='raven'?winterTrailer.phase==='shovelling':
        winterTrailer.phase==='staged'&&toiletIncident.phase==='working';
      function advance(dt){
        if(key==='gully')updateIncident(dt);
        const helperProgress=toiletIncident.phase==='working'?toiletIncident.elapsed/TOILET_TASK.workDuration:null;
        winterTrailer.update(dt,{player,helperProgress});
      }
      // Advance deterministic game time to the arrival. No character or render mocks.
      for(let i=0;i<300&&!ready();i++)advance(.1);
      if(!ready())throw Error('The convoy failed to reach its work phase');
      const who=key==='raven'?player:winterTrailer.helper;
      const [car,bed]=winterTrailer.poses;
      // Normal focus: Raven when controlled; still Gully when she calls the helper.
      Object.assign(camera,{x:player.x,y:player.y});
      const begin={x:who.x,y:who.y}, poses=[], artwork=[];
      const fill=ctx.fillRect,realSfx=playParkEffect, sounds=[];
      playParkEffect=(name,gain)=>{if(name==='shovel')sounds.push({elapsed:shovelWorkState().elapsed,gain});realSfx(name,gain);};
      let paint=[];
      ctx.fillRect=function(x,y,w,h){
        if(['#9ab8c8','#f5fcff'].includes(this.fillStyle))paint.push([this.fillStyle,x,y,w,h]);
        return fill.call(this,x,y,w,h);
      };
      try{
        for(let i=0;i<35;i++){
          advance(.055);updateShovelEffect();
          paint=[];draw();
          const time=key==='raven'?winterTrailer.playerWorkPose.elapsed:toiletIncident.elapsed;
          const pose=winterTrailer.workPose(who,time);
          poses.push(pose);artwork.push(paint);
        }
      }finally{ctx.fillRect=fill;playParkEffect=realSfx;}
      return {reduced:!motionOK,begin,end:{x:who.x,y:who.y},car,bed,poses,artwork,sounds,playing:!!parkEffects.get('shovel').playing,width:scene.width,height:scene.height};
    },character);
    assert.equal(rv.reduced,reducedMotion==='reduce');
    assert.deepEqual(rv.begin,rv.end,'Raven plants his feet while shovelling');
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    assert.ok(distance(rv.begin,rv.bed)<distance(rv.begin,rv.car),'Raven stands beside the trailer, not the cab');
    assert.ok(rv.poses.every(p=>p.target.x===rv.bed.x&&p.target.y===rv.bed.y));
    const airborne=rv.poses.map(p=>p.airborne).filter(Boolean);
    assert.ok(airborne.length>=5,'Visible flight sequence');
    assert.ok(Math.min(...airborne.map(p=>distance(p,rv.bed)))<1,'Payload lands in trailer');
    assert.ok(airborne.every(p=>distance(p,rv.bed)<distance(p,rv.car)),'Payload never heads toward the car');
    const shovelCoordinates=rv.artwork.map(frame=>frame.find(p=>p[0]==='#9ab8c8')).filter(Boolean);
    assert.ok(new Set(shovelCoordinates.map(p=>p.slice(1,3).join(','))).size>=8,'Mobile canvas painted moving shovel blade');
    assert.ok(shovelCoordinates.every(p=>p[1]>0&&p[1]<rv.width&&p[2]>0&&p[2]<rv.height),'Shovel stays on the mobile canvas');
    const snowCoordinates=rv.artwork.flat().filter(p=>p[0]==='#f5fcff');
    assert.ok(new Set(snowCoordinates.map(p=>p.slice(1,3).join(','))).size>=6,'Mobile canvas painted moving snow');
    assert.equal(rv.sounds.length,2,'one sample per shovel stroke');
    for(let i=0;i<rv.sounds.length;i++){
      assert.ok(rv.sounds[i].elapsed>=i*1.6+.16&&rv.sounds[i].elapsed<i*1.6+.31);
      assert.ok(rv.sounds[i].gain>0&&rv.sounds[i].gain<=.64);
    }
    assert.equal(rv.playing,true,'audio is decoded and actually started');
    await page.locator('#open-settings').tap();
    assert.equal(await page.evaluate(()=>parkEffects.get('shovel').playing),null,'paused work stops the sample');
    assert.deepEqual(errors,[]);
    console.log('PASS '+character+' / '+reducedMotion+' (390×844 simulated touch): grounded shovel, snow lands in trailer');
  }finally{await page.close();}
}
(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
  try{
    for(const character of ['raven','gully'])
      for(const reducedMotion of ['no-preference','reduce'])await examine(browser,character,reducedMotion);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
