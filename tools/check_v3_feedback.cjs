// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
    page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(7500);
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'demo/gonguprofun.html')).href);
    await page.tap('#begin');await page.tap('#confirm');
    await page.waitForFunction(()=>effectsContext?.state==='running');
    const snapshots=await page.evaluate(()=>{
      const visible=()=>['task-intro','night-alert','need-notice','call-overlay']
        .filter(id=>!document.getElementById(id).hidden);
      const out=[];reports.reset();
      let needed=true;
      announceNight('Ná í tækið','urgent',()=>needed);
      announceNight('Gullstjarna','success');
      reports.post('need-notice',5,4,'Þorsti');
      out.push([visible(),$('#status-feed').textContent]);
      flagCallElapsed=0;renderCallOverlay();
      out.push(visible());
      flagCallElapsed=null;renderCallOverlay();reports.present(0);
      out.push(visible());
      needed=false;reports.present(0);
      out.push([visible(),$('#status-feed').textContent]);
      reports.present(4.1);out.push(visible());
      flagCallElapsed=0;renderCallOverlay();
      return out;
    });
    assert.deepEqual(snapshots,[[['night-alert'],'Ná í tækið'],['call-overlay'],['night-alert'],[['need-notice'],'Þorsti'],[]]);
    await page.waitForFunction(()=>music.volume<=.175);
    await page.evaluate(()=>{flagCallElapsed=null;renderCallOverlay();});
    await page.waitForFunction(()=>music.volume>=.385);
    console.log('PASS call interruption, music fade and recovery, priority, stale instruction removal and live text');
    const sounds=await page.evaluate(()=>{
      playCue('all');const playing=activeCues.size;
      openPanel($('#settings'));const paused=activeCues.size;
      $('#settings').close();playCue('job');const after=activeCues.size;
      effectsEnabled.click();playCue('all');
      return [playing,paused,after,activeCues.size];
    });
    assert.deepEqual(sounds,[4,0,2,0]);
    await page.evaluate(()=>{const saved=JSON.parse(localStorage.getItem(preferences)||'{}');localStorage.setItem(preferences,JSON.stringify({...saved,fire:false,deer:false}));});
    await page.reload();
    assert.deepEqual(await page.evaluate(()=>[!!$('#fire-motion'),!!$('#deer-motion'),effectsEnabled.checked]),[false,false,false]);
    await page.emulateMedia({reducedMotion:'reduce'});await page.reload();
    assert.deepEqual(await page.evaluate(()=>[!!$('#fire-motion'),!!$('#deer-motion')]),[false,false]);
    assert.deepEqual(errors,[]);
    console.log('PASS short audio cues stop on pause and mute, sound settings persist, obsolete motion controls stay absent');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
