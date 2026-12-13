// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
(async()=>{
  const server=spawn(process.execPath,['server.js'],{cwd:root,env:{...process.env,HOST:'127.0.0.1',PORT:'0'}});
  let browser;
  try{
    const [start]=await once(server.stdout,'data');
    const url=String(start).match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
    assert.ok(url,'Server reports its listening port');
    assert.equal((await fetch(url+'/LICENSE')).status,404);
    assert.equal((await fetch(url+'/server.js')).status,404);
    assert.equal((await fetch(url+'/assets/menu/ljos.woff')).headers.get('content-type'),'font/woff');
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
    const builds=[url+'/',url+'/prototype/gardur.html',pathToFileURL(path.join(root,'demo/gonguprofun.html')).href];
    for(const build of builds){
      const page=await browser.newPage({viewport:{width:1280,height:720}});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url().slice(0,120));});
      page.on('request',req=>{if(/^https?:/.test(req.url())&&!req.url().startsWith(url+'/'))errors.push('External request');});
      if(build.startsWith('file:'))await page.context().setOffline(true);
      await page.goto(build);
      await page.click('#begin');await page.click('#confirm');
      await page.waitForFunction(()=>active&&images.ground&&scene.width>100);
      const loaded=await page.evaluate(async()=>{
        await document.fonts.ready;
        return [document.fonts.check('16px Ljos'),Object.values(images).filter(i=>i.complete&&i.naturalWidth>0).length,
          player.character,document.documentElement.lang,document.getElementById('lab').hidden];
      });
      assert.deepEqual(loaded,[true,5,'gully','is',true]);
      await page.keyboard.press('m');assert.equal(await page.locator('#mini').isVisible(),true);
      await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('dialog[open]'));
      assert.deepEqual(errors,[]);
      console.log('PASS',build.startsWith('file:')?'single file without networking':new URL(build).pathname,'font, artwork, first start, map and no external requests');
      await page.close();
    }
  }finally{
    server.kill();if(browser)await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
