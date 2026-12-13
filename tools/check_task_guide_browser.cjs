// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try {
  for(const viewport of [{width:390,height:844},{width:690,height:320}]){
   const p=await browser.newPage({viewport,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
   await p.goto(/^https?:/.test(input)?input:pathToFileURL(path.resolve(input)).href);
   await p.locator('#begin').tap();await p.locator('#confirm').tap();
   await p.evaluate(()=>{updateNightEvents(33);updateNightEvents(flagCallDuration);renderTasks();});
   const track=async id=>{
    await p.locator('#tasks-toggle').tap();
    await p.locator('[data-task="'+id+'"] [data-task-map]').tap();
    await p.locator('#map-dialog .close').tap();
    // The browser queues a dialog close event. Wait for the game to take
    // focus back and paint the new guide before checking actual pixels.
    await p.waitForFunction(()=>!document.querySelector('#map-dialog').open&&document.activeElement===scene);
    await p.evaluate(()=>new Promise(requestAnimationFrame));
    return p.evaluate(()=>taskGuide());
   };
   const tree=await track('tree'), flag=await track('flag');
   assert.equal(tree.id,'tree');assert.equal(flag.id,'flag');
   assert.ok(tree.edge&&flag.edge,'both objectives are outside the starting view');
   assert.ok(Math.abs(tree.angle-flag.angle)>.2,'choosing a different task redirects the arrow');
   assert.match(await p.locator('#task-guide-status').textContent(),/Fáninn/);
   const golden=await p.evaluate(()=>{
    const {x,y}=taskGuide(),d=ctx.getImageData(Math.round(x)-6,Math.round(y)-6,12,12).data;
    return Array.from({length:d.length/4},(_,i)=>i*4).filter(i=>d[i]===255&&d[i+1]===223&&d[i+2]===141).length;
   });
   assert.ok(golden>=20,'guide appears on the actual play canvas');
   await p.evaluate(()=>{
    const target=PLACES.find(o=>o.id===14);
    Object.assign(player,{x:target.x+22,y:target.y});camera.x=target.x;camera.y=target.y;
    renderNightActions();
   });
   const visible=await p.evaluate(()=>{
    const o=PLACES.find(o=>o.id===14),frame=SPRITES[o.art];
    return {g:taskGuide(),feet:project(o.x,o.y),half:o.h*frame[2]/frame[3]*camera.scale/2,height:o.h*camera.scale*camera.elevation};
   });
   assert.equal(visible.g.edge,false,'visible destination still has a nearby arrow');
   const [fx,fy]=visible.feet,g=visible.g;
   if(viewport.height>480)assert.ok(g.y>fy+17,'portrait prefers a marker below the sprite');
   assert.ok(g.x+16<fx-visible.half||g.x-16>fx+visible.half||g.y+16<fy-visible.height||g.y-16>fy,'arrow can move to the side in landscape but must stay clear');
   await p.evaluate(()=>{
    const target=PLACES.find(o=>o.id===14);
    Object.assign(player,{x:target.x,y:target.y});renderNightActions();
   });
   assert.equal(await p.evaluate(()=>taskGuide()),null,'hide the arrow at the interaction point');
   await p.getByRole('button',{name:'Hífa fánann · F'}).tap();
   await p.waitForFunction(()=>nightEvents.flag==='restored'&&trackedTask==='tree');
   assert.match(await p.locator('#task-guide-status').textContent(),/Jólatréð/);
   const samples=await p.evaluate(()=>{
    cancelAnimationFrame(animationId);
    startSnowman();snowmanPhase='carried';renderTasks();setTrackedTask('snowman');
    Object.assign(player,{x:snowman.x+35,y:snowman.y});
    const result=[];
    for(const scale of [1.0,1.7,3.3])for(const dx of [-160,-65,0,65,160])for(const dy of [-190,-80,0,80,190]){
     Object.assign(camera,{x:snowman.x+dx,y:snowman.y+dy,scale});
     const [x,y]=project(snowman.x,snowman.y),g=taskGuide();
     if(g)result.push({g,x,y,scale});
    }
    return result;
   });
   assert.ok(samples.length>25&&samples.some(x=>x.g.edge)&&samples.some(x=>!x.g.edge));
   for(const {g,x,y,scale} of samples){
    const radius=15;
    assert.ok(g.x+radius<x-17*scale||g.x-radius>x+17*scale||g.y+radius<y-36*scale||g.y-radius>y+3*scale,'full arrow stays clear of the snowman sprite and its feet');
   }
   await p.close();
   console.log('PASS '+viewport.width+'px: redirects, clears nearby and keeps the arrow outside the sprite across zoom and at screen edges');
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
