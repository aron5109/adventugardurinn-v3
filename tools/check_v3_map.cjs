// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  const errors=[];
  try{
    const page=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(7000);
    const input=process.argv[2]||'demo/gonguprofun.html';
    await page.goto(/^https?:/.test(input)?input:pathToFileURL(path.resolve(input)).href);
    await page.tap('#begin');await page.tap('#confirm');
    const paths=await page.evaluate(()=>{
      const points=[WORLD.spawn,...PLACES.map(placeApproach)];
      const fails=[];
      let pairs=0;
      const graph=createGuideRoute(canWalk,(a,b)=>winterRoamers.detour(a,b));
      for(const [i,start] of points.entries())for(let j=1;j<points.length;j++){
        if(i===j)continue;
        const goal=points[j];
        const route=graph.path(start,goal,i+'-'+j,false);
        pairs++;
        if(!route.length||!canWalk(goal.x,goal.y)||!route.every((p,n)=>graph.clear(n?route[n-1]:start,p)&&canWalk(p.x,p.y))){
          fails.push([i,j]);
        }
      }
      return {pairs,fails};
    });
    assert.deepEqual(paths,{pairs:256,fails:[]});
    console.log('PASS 256 routes from spawn and between all 16 places, each checked against the park collision function');
    await page.evaluate(()=>{toiletIncident.reset('gully');renderIncidentUI();renderTasks();});
    await page.tap('#open-map');
    assert.equal(await page.locator('#place-list button').count(),16);
    await page.locator('#place-list button').nth(15).tap();
    assert.deepEqual(await page.evaluate(()=>[mapPins.selected?.placeId,trackedTask,taskGuide()?.id]),[16,'toilet','pin-16']);
    await page.tap('#open-map');
    await page.tap('#cancel-pin');
    assert.equal(await page.evaluate(()=>taskGuide()?.id),'toilet');
    await page.tap('#open-map');
    const pos=await page.evaluate(()=>{
      const r=$('#mini').getBoundingClientRect(),p=mapPins.markers.find(o=>o.place.id===15);
      return [r.left+p.x*r.width/$('#mini').width,r.top+p.y*r.height/$('#mini').height];
    });
    await page.touchscreen.tap(...pos);
    await page.waitForFunction(()=>mapPins.selected?.placeId===15);
    await page.evaluate(()=>{
      Object.assign(player,mapPins.selected.point);lens.cut(player);
    });
    await page.waitForFunction(()=>!mapPins.selected);
    assert.equal(await page.evaluate(()=>taskGuide()?.id),'toilet');
    await page.tap('#open-map');await page.locator('#place-list button').nth(13).tap();
    await page.tap('#tasks-toggle');
    await page.locator('#incident-card .select-task').tap();
    assert.equal(await page.evaluate(()=>!mapPins.selected&&trackedTask==='toilet'),true);
    await page.tap('#open-map');await page.locator('#place-list button').nth(4).tap();
    await page.tap('#open-settings');await page.tap('#restart');
    assert.equal(await page.evaluate(()=>!mapPins.selected&&!trackedTask&&$('#tracked-task-label').hidden),true);
    assert.deepEqual(errors,[]);
    console.log('PASS direct marker tap, place list, cancel, arrival, return to task, manual task selection and reset');
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
