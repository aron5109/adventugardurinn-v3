// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// Run consecutive real-time shifts in the same tab. This deliberately does
// not mock the clock. Exercise timeouts, pausing, focus changes and replay.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const file=path.resolve(__dirname,'../demo/gonguprofun.html');
const version=()=>createHash('sha256').update(readFileSync(file)).digest('hex').slice(0,12);
const duration=Number(process.argv[2]||425);
assert.ok(Number.isFinite(duration)&&duration>=10,'Use seconds, minimum 10');
const stop=Date.now()+duration*1000;
const log=data=>console.log(JSON.stringify({time:new Date().toISOString(),...data}));
const viewports=[[1280,720],[390,844],[690,320],[1024,768],[320,568],[1440,900]];
const keys=['a','w','d','s','d','w','a','s'];
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('crash',()=>errors.push('Renderer crashed'));
    page.setDefaultTimeout(7000);
    const session=await page.context().newCDPSession(page);
    let build='',round=0;
    while(Date.now()<stop){
      const [width,height]=viewports[round%viewports.length];
      await page.setViewportSize({width,height});
      const hash=version();
      if(hash!==build){
        build=hash;
        await page.goto(pathToFileURL(file).href);
        await page.click('#begin');
        await page.evaluate(()=>{
          let prev=null;
          window.frameTimes=[];
          function record(t){
            if(prev!==null)frameTimes.push(t-prev);
            prev=t;requestAnimationFrame(record);
          }
          requestAnimationFrame(record);
        });
      }
      const role=round%2?'Raven':'Gully';
      await page.click('label[for="'+role+'"]');
      await page.click('#confirm');
      await page.waitForFunction(()=>active);
      assert.ok(await page.evaluate(()=>!taskDeadlines.size&&!rewardedTasks.size&&!keys.size&&!touches.size&&starWalk.count===0&&hotdogShop.wallet===1500));
      log({round,width,height,build,role,start:true});
      let steps=0,prior=-1,nextLog=0;
      while(Date.now()<stop){
        const state=await page.evaluate(()=>{
          const notices=['task-intro','night-alert','need-notice','call-overlay'].filter(id=>!document.getElementById(id).hidden);
          return {elapsed:+(clock-vaktStartsAt).toFixed(2),active,notices,valid:[player.x,player.y,camera.x,camera.y,player.energy,camera.scale].every(Number.isFinite),
            tasks:[...activeTasks],outcome:lossDialog.open?lossDialog.dataset.outcome:null};
        });
        assert.deepEqual(errors,[]);
        assert.ok(state.valid&&state.notices.length<=1,JSON.stringify(state));
        if(!state.active){
          assert.equal(state.outcome,'loss');assert.ok(state.elapsed>=359.98,JSON.stringify(state));
          log({round,finished:true,...state});
          await page.click('#game-loss-restart');await page.waitForSelector('#picker');
          break;
        }
        assert.ok(state.elapsed>prior,'Unexpected freeze '+JSON.stringify(state));
        prior=state.elapsed;
        if(prior>=nextLog){
          const metrics=await page.evaluate(()=>{
            const times=frameTimes.splice(0).sort((a,b)=>a-b);
            return {frames:times.length,medianMs:times[Math.floor(times.length*.5)],p95Ms:times[Math.floor(times.length*.95)],slow:times.filter(t=>t>100).length,
              nodes:document.getElementsByTagName('*').length};
          });
          const heap=await session.send('Runtime.getHeapUsage');
          log({round,...state,...metrics,heapMB:+(heap.usedSize/1048576).toFixed(2)});
          nextLog+=60;
        }
        if(steps%18===7&&state.elapsed<352){
          const panel=steps%54===7?'m':steps%54===25?'p':'j';
          await page.keyboard.press(panel);
          const frozen=await page.evaluate(()=>document.querySelector('dialog[open]')||!taskList.hidden?clock:null);
          if(frozen!==null){
            await page.waitForTimeout(900);
            assert.equal(await page.evaluate(()=>clock),frozen);
            await page.keyboard.press('Escape');
            await page.waitForFunction(()=>!document.querySelector('dialog[open]')&&taskList.hidden);
          }
        }
        const dir=keys[(steps+round)%keys.length];
        await page.keyboard.down(dir);
        await page.waitForTimeout(450+(steps%5)*120);
        await page.keyboard.up(dir);
        await page.waitForTimeout(1000);
        steps++;
      }
      round++;
    }
    assert.deepEqual(errors,[]);log({sessions:round,pass:true});
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
