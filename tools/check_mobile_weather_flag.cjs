// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const target=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
 const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  for(const [name,reducedMotion] of [['Gully','reduce'],['Raven','no-preference']]){
   const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto((/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href)+'?debug=1');
   await page.locator('#begin').tap();await page.locator('label[for="'+name+'"]').tap();await page.locator('#confirm').tap();
   const ambient=await page.evaluate(async()=>{
     const original=ctx.fillRect,points=[];
     ctx.fillRect=function(x,y,w,h){
       if((this.fillStyle==='rgba(248, 252, 255, 0.66)'||this.fillStyle==='rgba(248, 252, 255, 0.82)')&&points.length<2000)points.push([x,y]);
       return original.call(this,x,y,w,h);
     };
     await new Promise(r=>setTimeout(r,340));ctx.fillRect=original;
     const perFrame=motionOK?42:22;
     return points.length>=2*perFrame&&points.some((pt,i)=>i>=perFrame&&(pt[0]!==points[i%perFrame][0]||pt[1]!==points[i%perFrame][1]));
   });
   assert.ok(ambient,'ambient snow actually paints new positions on the play canvas');
   const visuals=await page.evaluate(()=>{
    function sample(draw){
     const c=document.createElement('canvas');c.width=320;c.height=640;const g=c.getContext('2d');draw(g);
     return g.getImageData(0,0,c.width,c.height).data;
    }
    function difference(a,b){let n=0;for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])n++;return n;}
    function under(goldFrame){let n=0;for(let y=357;y<363;y++)for(let x=156;x<165;x++){let i=(y*320+x)*4;if(goldFrame[i]>230&&goldFrame[i+3]>170)n++;}return n;}
    const r=e=>WINTER_DEER.strikeDuration-e;
    const on=e=>sample(g=>WINTER_DEER.drawStrike(g,160,360,r(e),1,!motionOK));
    const off=e=>sample(g=>WINTER_DEER.drawDistantStrike(g,600,-100,320,640,r(e),!motionOK));
    const gust=(t,small)=>sample(g=>WINTER_STORM.draw(g,320,640,t,small));
    return {groundEarly:under(on(.05)),groundLate:under(on(.65)),edge:difference(off(.04),off(.65)),
      gust:difference(gust(1,!motionOK),gust(1.4,!motionOK))};
   });
   assert.equal(visuals.groundEarly,0);assert.ok(visuals.groundLate>0);
   assert.ok(visuals.edge>15&&visuals.gust>500);
   await page.locator('#open-settings').tap();await page.locator('#test-storm').tap();
   assert.match(await page.locator('#deer-task').textContent(),/Elding/);
   assert.equal(await page.locator('#storm-remaining').textContent(),'1:00');
   await page.evaluate(()=>{updateNightEvents(32.1);renderNightActions();renderTasks();});
   const call=page.locator('#call-overlay');
   await call.waitFor();assert.equal(await call.getAttribute('data-incoming'),'mayor');
   assert.match(await call.innerText(),new RegExp('Hringir í '+name));
   assert.equal(await page.evaluate(()=>mapObjectives().some(o=>o.id==='flag')),false);
   await page.waitForFunction(()=>document.querySelector('#call-phase').textContent.includes('Fáninn er dottinn'));
   assert.ok(await page.evaluate(()=>winterRoamers.entities().find(e=>e.id==='mayor').phone));
   const box=await call.boundingBox();
   assert.ok(box.x>=0&&box.x+box.width<=390&&box.y+box.height<=844);
   await call.waitFor({state:'hidden',timeout:10000});
   assert.equal(await page.evaluate(()=>mapObjectives().some(o=>o.id==='flag')),true);
   await page.evaluate(()=>{const p=PLACES.find(p=>p.id===14);Object.assign(player,{x:p.x,y:p.y});renderNightActions();});
   await page.getByRole('button',{name:'Hífa fánann · F'}).tap();
   await page.waitForFunction(()=>nightEvents.flag==='restored');
   assert.deepEqual(errors,[]);
   console.log('PASS '+name+'/'+reducedMotion+': moving snow, bolt descends, edge animates, mayor calls before flag unlock and hoist');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
