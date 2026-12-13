// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const page=await browser.newPage({reducedMotion:'reduce'});
    await page.context().setOffline(true);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname,'../docs/samanburdur.html')).href);
    assert.equal(await page.locator('#group option').count(),11);
    assert.equal(await page.innerText('#toggle'),'Spila');
    for(const width of [1280,820,560,390,320]){
      await page.setViewportSize({width,height:850});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow at '+width);
      if(process.env.REVIEW_SHOTS&&[1280,390].includes(width)){
        await page.screenshot({path:path.resolve(process.env.REVIEW_SHOTS,'cast-'+width+'.png'),fullPage:true});
      }
    }
    for(let i=0;i<11;i++){
      await page.selectOption('#group',String(i));
      const ready=await page.evaluate(async()=>{
        const imgs=[...document.images];
        await Promise.all(imgs.map(img=>img.decode()));
        return imgs.every(img=>img.naturalWidth===340&&img.naturalHeight===108*Number(document.querySelector('#frame').max));
      });
      assert.ok(ready,'Four full strips for '+i);
      const still=i===4||i===5;
      assert.equal(await page.isDisabled('#toggle'),still);
      if(still)continue;
      await page.click('#next');assert.equal(await page.inputValue('#frame'),'2');
      await page.click('#prev');assert.equal(await page.inputValue('#frame'),'1');
    }
    await page.click('#toggle');
    await page.waitForFunction(()=>document.querySelector('#frame').value!=='1');
    await page.click('#toggle');
    assert.equal(await page.innerText('#toggle'),'Spila');
    assert.deepEqual(errors,[]);
    console.log('PASS all 11 groups, frame stepping, playback, reduced motion and 5 widths');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
