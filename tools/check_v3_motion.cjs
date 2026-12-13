// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const errors=[];
    const target=process.argv[2]||'demo/gonguprofun.html';
    const url=/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href;
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);
    await page.click('#begin');await page.click('#confirm');
    const runs=await page.evaluate(()=>{
      cancelAnimationFrame(animationId);
      // Drive the actual loop at controlled frame intervals. Keep input,
      // simulation, camera and HUD code live. Sample the rendered projection.
      const originalDraw=draw;
      draw=()=>{};
      function test(hz){
        resetPosition();
        let time=1000;
        function step(){
          tick(time+=1000/hz);cancelAnimationFrame(animationId);
        }
        function send(key,down){
          scene.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key,cancelable:true,bubbles:true}));
        }
        const gap=()=>Math.hypot(camera.x-player.x,camera.y-player.y);
        const origin={x:player.x,y:player.y};
        const sample=()=>[player.x,player.y,camera.x,camera.y];
        step();send('a',true);step();send('a',false);
        const tapPan=Math.hypot(camera.x-origin.x,camera.y-origin.y);
        resetPosition();step();
        const deltas=new Set();
        let maxTravel=0,maxLag=0;
        function walk(key,seconds){
          send(key,true);
          for(let i=0;i<hz*seconds;i++){
            const {x,y}=camera;
            step();
            const a=project(710,540),b=project(630,511);
            deltas.add([a[0]-b[0],a[1]-b[1]].join(','));
            maxLag=Math.max(maxLag,gap());
            maxTravel=Math.max(maxTravel,hz*Math.hypot(camera.x-x,camera.y-y));
          }
          send(key,false);
        }
        walk('ArrowUp',1);
        const forward=sample();
        walk('s',1);
        const reversed=sample();
        for(let i=0;i<hz*2;i++)step();
        const resting=sample();
        for(let i=0;i<hz;i++)step();
        const still=sample();
        send('a',true);step();
        const before=sample().concat(clock);
        openPanel($('#map-dialog'));
        for(let i=0;i<20;i++)step();
        const paused=sample().concat(clock);
        $('#map-dialog').close();
        step();
        const released=keys.size===0&&!player.moving;
        return {hz,origin,tapPan,forward,reversed,resting,still,maxLag,maxTravel,deltas:deltas.size,before,paused,released};
      }
      const results=[30,60,120].map(test);
      draw=originalDraw;draw();
      return results;
    });
    const ref=runs[1];
    for(const run of runs){
      assert.equal(run.tapPan,0,'One frame tap remains inside dead zone');
      assert.equal(run.deltas,1,'Stationary landmarks never shimmer relative to each other');
      assert.ok(Math.abs(Math.hypot(run.forward[0]-run.origin.x,run.forward[1]-run.origin.y)-67)<.001);
      assert.ok(Math.hypot(run.reversed[0]-run.origin.x,run.reversed[1]-run.origin.y)<.01);
      for(const field of ['forward','reversed']){
        assert.ok(Math.hypot(run[field][2]-ref[field][2],run[field][3]-ref[field][3])<.9,'Camera should agree within one world unit');
      }
      assert.ok(run.maxLag<25&&run.maxTravel<165,JSON.stringify(run));
      assert.equal(Math.round(run.resting[3]*1000),Math.round(run.still[3]*1000));
      assert.deepEqual(run.before,run.paused);
      assert.ok(run.released);
      console.log('PASS '+run.hz+' Hz, 67 units in one second. Max lead/lag '+run.maxLag.toFixed(2)+', peak camera speed '+run.maxTravel.toFixed(2));
    }
    await page.close();
    const touch=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
    touch.on('pageerror',e=>errors.push(e.message));
    await touch.addInitScript(()=>{
      Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Private session','SecurityError');}});
      HTMLMediaElement.prototype.play=()=>Promise.reject(new DOMException('Muted test','NotAllowedError'));
    });
    await touch.goto(url);await touch.tap('#begin');await touch.tap('#confirm');
    const session=await touch.context().newCDPSession(touch);
    const rect=await touch.locator('.pad').boundingBox();
    const pt=(dx,dy,id=1)=>({id,x:rect.x+rect.width/2+dx,y:rect.y+rect.height/2+dy});
    const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
    const held=()=>touch.evaluate(()=>Array.from(document.querySelectorAll('.pad [data-held]'),n=>n.dataset.dir).sort());
    await send('touchStart',pt(0,-47));await touch.waitForFunction(()=>player.moving);
    assert.deepEqual(await held(),['up']);
    await send('touchMove',pt(-38,-38));await touch.waitForFunction(()=>document.querySelectorAll('.pad [data-held]').length===2);
    assert.deepEqual(await held(),['left','up']);
    await send('touchMove',pt(0,0));await touch.waitForFunction(()=>!player.moving);
    await send('touchMove',pt(-44,0));
    await send('touchStart',pt(-44,0),pt(0,44,2));
    await touch.waitForFunction(()=>document.querySelectorAll('.pad [data-held]').length===2);
    assert.deepEqual(await held(),['down','left']);
    await send('touchCancel');
    await touch.waitForFunction(()=>touches.size===0&&!player.moving);
    assert.deepEqual(await held(),[]);
    assert.ok(await touch.evaluate(()=>camera.x===player.x&&camera.y===player.y&&!motionOK));
    await touch.tap('#open-settings');
    assert.ok(await touch.locator('#lab').isHidden());
    await touch.evaluate(()=>saveOptions());
    await touch.tap('#settings .close');
    assert.deepEqual(errors,[]);
    console.log('PASS drag, diagonal, multi-touch, cancellation, reduced motion, blocked audio and storage');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
