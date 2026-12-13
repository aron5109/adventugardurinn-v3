// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
const url=/^(file|https?):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
  try{
    for(const viewport of [{width:320,height:690},{width:390,height:844},{width:690,height:320}]){
      const page=await browser.newPage({viewport,isMobile:true,hasTouch:true,reducedMotion:viewport.width===390?'reduce':'no-preference'});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto((url)+'?debug=1');await page.locator('#begin').tap();await page.locator('#confirm').tap();
      await page.evaluate(()=>{toiletIncident.reset('gully');renderIncidentUI();renderTasks();});
      const toggle=page.locator('#tasks-toggle'), count=page.locator('#tasks-count'), list=page.locator('#task-list'), intro=page.locator('#task-intro');
      await intro.waitFor();assert.match(await intro.innerText(),/Nýtt verkefni: Kamarinn/);
      assert.equal(await count.textContent(),'1');assert.equal(await toggle.getAttribute('aria-expanded'),'false');
      await intro.waitFor({state:'hidden',timeout:13000});
      assert.ok(await list.isHidden());
      assert.ok((await toggle.boundingBox()).height<=45);
      await page.locator('#open-settings').tap();await page.locator('#test-bear').tap();
      await intro.waitFor();assert.match(await intro.innerText(),/Ísbjarnavaktin/);
      assert.equal(await count.textContent(),'2');
      await page.locator('#open-settings').tap();await page.locator('#test-storm').tap();
      assert.equal(await count.textContent(),'3');
      // Advance the independent scheduled events, not the park or quest clocks.
      await page.evaluate(()=>{updateNightEvents(33);updateNightEvents(flagCallDuration);snowballQuest.report();renderTasks();});
      assert.equal(await count.textContent(),'6');assert.match(await intro.innerText(),/Jólatréð.*Fáninn/s);
      await toggle.tap();
      assert.ok(await intro.isHidden());assert.equal(await toggle.getAttribute('aria-expanded'),'true');
      assert.deepEqual(await list.locator('[data-task] h2:visible').allTextContents(),['Kamarinn við svellið','Hreindýrahliðið','Ísbjarnavaktin','Jólatréð','Snjóboltar á gesti','Fáninn']);
      const layout=await page.evaluate(()=>{
        const r=s=>document.querySelector(s).getBoundingClientRect(), list=document.querySelector('#task-list');
        const overlaps=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
        const area=r('#task-list');
        return {panelFits:area.right<=innerWidth&&area.bottom<=innerHeight&&area.top>r('.rail').bottom,
          scrolls:list.scrollHeight>list.clientHeight,clear:!overlaps(area,r('.profile'))&&!overlaps(area,r('.pad')),
          railClear:!overlaps(r('#tasks-toggle'),r('#open-settings')),stormClear:!overlaps(r('#tasks-toggle'),r('#storm-banner'))};
      });
      assert.deepEqual(layout,{panelFits:true,scrolls:true,clear:true,railClear:true,stormClear:true});
      await list.locator('#incident-action').focus();
      const playerBefore=await page.evaluate(()=>[player.x,player.y]);
      const scrollBefore=await list.evaluate(el=>el.scrollTop);
      for(let i=0;i<5;i++)await page.keyboard.press('ArrowDown');
      await page.waitForFunction(before=>document.querySelector('#task-list').scrollTop>before,scrollBefore);
      assert.deepEqual(await page.evaluate(()=>[player.x,player.y]),playerBefore);
      await page.keyboard.press('Escape');assert.ok(await list.isHidden());
      assert.ok(await toggle.evaluate(el=>el===document.activeElement));
      await page.keyboard.press('Enter');assert.ok(await list.isVisible());
      await toggle.tap();assert.ok(await list.isHidden());assert.equal(await count.textContent(),'6');
      await toggle.tap();await page.locator('[data-task="flag"] [data-task-map]').tap();
      assert.ok(await page.locator('#map-dialog').isVisible());assert.ok(await list.isHidden());
      assert.match(await page.locator('#map-task').innerText(),/^14 · Fánastöngin/);
      assert.match(await page.locator('#place-list [aria-current=location]').innerText(),/fánastöng/i);
      await page.locator('#map-dialog .close').tap();
      await page.waitForFunction(()=>document.activeElement?.id==='scene');
      await page.keyboard.press('j');
      if(viewport.width===390){
        for(const [id,label] of [['deer',/^13 · Hreindýrahliðið/],['bear',/^10 · Ísbjarnarbúningurinn/],['tree',/^1 · Jólatréð/],['snowballs',/^S · Snjóboltaforinginn/]]){
          await list.locator('[data-task="'+id+'"] [data-task-map]').tap();
          assert.match(await page.locator('#map-task').innerText(),label);
          await page.locator('#map-dialog .close').tap();
          await page.waitForFunction(()=>document.activeElement?.id==='scene');
          await page.keyboard.press('j');
        }
        await page.evaluate(()=>{snowballQuest.askLeader();snowballQuest.update(2.3);renderTasks();});
        await list.locator('[data-task="snowballs"] [data-task-map]').tap();
        assert.match(await page.locator('#map-task').innerText(),/^K · Jólakötturinn/);
        await page.evaluate(()=>{snowballQuest.askCat();drawMap('snowballs');});
        assert.match(await page.locator('#map-task').innerText(),/^K · Jólakötturinn er að elta/);
        await page.locator('#map-dialog .close').tap();
        await page.waitForFunction(()=>document.activeElement?.id==='scene');
        await page.keyboard.press('j');
        await page.evaluate(()=>{snowballQuest.update(23);renderTasks();});
      }
      await list.locator('[data-task="tree"] [data-task-map]').focus();
      await page.evaluate(()=>{nightEvents.fixTree();renderTasks();});
      assert.ok(await toggle.evaluate(el=>el===document.activeElement));
      await page.keyboard.press('Escape');await page.keyboard.press('ArrowUp');
      assert.equal(await page.evaluate(()=>document.activeElement?.id),'scene');
      assert.equal(await count.textContent(),'5');assert.ok(await intro.isHidden());
      await page.locator('#open-settings').tap();await page.locator('#restart').tap();
      assert.equal(await count.textContent(),'0');assert.ok(await list.isHidden());
      assert.ok(await intro.isHidden());
      if(viewport.width===390){
        await page.locator('#open-settings').tap();await page.locator('#quit').tap();
        await page.locator('label[for="Raven"]').tap();await page.locator('#confirm').tap();
        await page.evaluate(()=>{updateNightEvents(33);updateNightEvents(flagCallDuration);renderTasks();});
        await page.locator('#open-map').tap();
        assert.match(await page.locator('#map-task').innerText(),/^1 · Jólatréð/);
        assert.equal(await page.locator('#place-list [aria-current]').count(),1);
        await page.locator('#map-dialog .close').tap();
      }
      assert.deepEqual(errors,[]);
      console.log('PASS '+viewport.width+'×'+viewport.height+': six simultaneous quests, five-second intro, compact count, scrollable details, map and reset.');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
