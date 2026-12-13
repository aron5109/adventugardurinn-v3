// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
const url=/^(file|https?):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
  try{
    for(const [character,reducedMotion] of [['gully','no-preference'],['raven','reduce']]){
      const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto((url)+'?debug=1');await page.locator('#begin').tap();
      await page.locator(character==='gully'?'label[for=Gully]':'label[for=Raven]').tap();
      await page.locator('#confirm').tap();
      await page.locator('#open-settings').tap();await page.locator('#test-bear').tap();
      assert.match(await page.locator('#bear-task').textContent(),/stað 10/);
      async function approach(){
        await page.evaluate(()=>{Object.assign(player,NIGHT_KAMAR.returnPoint);renderNightActions();});
        await page.getByRole('button',{name:'Fara inn í kamar · K'}).tap();
        await page.evaluate(()=>{Object.assign(kamar.position,{x:94,y:67});renderNightActions();});
      }
      async function exit(){
        await page.evaluate(()=>{Object.assign(kamar.position,{x:64,y:84});renderNightActions();});
        await page.getByRole('button',{name:'Fara út · K'}).tap();
      }
      await approach();
      await page.getByRole('button',{name:'Klæðast ísbjarnarbúningnum · F'}).tap();
      assert.equal(await page.evaluate(()=>winterBear.wearing),true);
      assert.equal(await page.evaluate(()=>winterBear.remaining),180);
      assert.equal(await page.getByRole('button',{name:'Skila ísbjarnarbúningnum · F'}).count(),0);
      await exit();
      await page.evaluate(()=>{const p=PLACES.find(v=>v.id===8);player.x=p.x+11;player.y=p.y+9;renderNightActions();});
      await page.getByRole('button',{name:'Veifa til gestanna · F'}).tap();
      await page.waitForFunction(()=>bearWaveGuests.length>0&&winterBear.remaining<180);
      assert.ok(await page.evaluate(()=>clock-bearWaveFrom<1.4));
      await page.locator('#open-settings').tap();
      const remaining=await page.evaluate(()=>winterBear.remaining);
      await page.waitForTimeout(220);
      assert.equal(await page.evaluate(()=>winterBear.remaining),remaining);
      await page.locator('#test-storm').tap();
      await page.waitForFunction(()=>winterStorm.active);
      await page.waitForTimeout(180);
      assert.equal(await page.evaluate(()=>winterBear.remaining),remaining);
      assert.match(await page.locator('#bear-task').textContent(),/í hléi/);
      for(const size of [{width:320,height:690},{width:690,height:320},{width:390,height:844}]){
        await page.setViewportSize(size);
        const contained=await page.evaluate(()=>{
          const bounds=[...document.querySelectorAll('#storm-banner, #tasks-toggle, #task-intro')].filter(el=>el.getClientRects().length).map(el=>el.getBoundingClientRect());
          const overlaps=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
          return bounds.length>=2&&bounds.every((b,i)=>b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&bounds.slice(0,i).every(a=>!overlaps(a,b)));
        });
        assert.equal(contained,true,'simultaneous notices do not overlap at '+size.width+'×'+size.height);
      }
      await page.evaluate(()=>{winterStorm.update(60);renderStorm();winterBear.update(180,{elapsed:400,outdoors:true,visitorsClosed:false});renderBearTask();});
      assert.match(await page.locator('#bear-task').textContent(),/skilaðu/);
      assert.equal(await page.evaluate(()=>winterBear.wearing),true);
      await approach();
      await page.getByRole('button',{name:'Skila ísbjarnarbúningnum · F'}).tap();
      assert.equal(await page.evaluate(()=>winterBear.phase),'done');
      assert.equal(await page.evaluate(()=>winterBear.wearing),false);
      assert.ok(await page.locator('#bear-task').isHidden());
      assert.deepEqual(errors,[]);
      console.log('PASS '+character+' / '+reducedMotion+': store-room rack, costume, wave, timer pause in menu and storm, rack return.');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
