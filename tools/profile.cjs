// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// Comparative CPU sample. This runs without waiting for presentation and
// cannot predict display frame rates on a physical device.
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const page=await b.newPage({viewport:{width:1280,height:720}});
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'demo/gonguprofun.html')).href);
    await page.click('#begin');await page.click('#confirm');
    const profile=await page.evaluate(()=>{
      cancelAnimationFrame(animationId);
      let now=lastTime||1,totals={};
      function timed(fn){
        const label=fn.name;
        return function(...args){
          const time=performance.now();
          const value=fn.apply(this,args);
          totals[label]=(totals[label]||0)+performance.now()-time;
          return value;
        };
      }
      tick=timed(tick);draw=timed(draw);drawSpeech=timed(drawSpeech);
      drawObject=timed(drawObject);renderTasks=timed(renderTasks);
      updateVitals=timed(updateVitals);drawStarWalk=timed(drawStarWalk);updateMotion=timed(updateMotion);
      renderNightActions=timed(renderNightActions);drawArch=timed(drawArch);drawRinkSkaters=timed(drawRinkSkaters);
      taskGuide=timed(taskGuide);canWalk=timed(canWalk);updateTaskStarts=timed(updateTaskStarts);
      lightSnow=timed(lightSnow);
      const run=n=>{
        totals={};const times=[];
        for(let i=0;i<n;i++){
          const start=performance.now();
          tick(now+=1000/60);cancelAnimationFrame(animationId);
          times.push(performance.now()-start);
        }
        times.sort((a,b)=>a-b);
        const means=Object.fromEntries(Object.entries(totals).map(([k,t])=>[k,+(t/n).toFixed(3)]));
        return {p50:+times[n/2].toFixed(3),p95:+times[n*.95].toFixed(3),...means};
      };
      run(40);
      const idle=run(180);
      toiletIncident.reset('gully');renderIncidentUI();renderTasks();
      keys.add('w');const walk=run(240);keys.clear();
      Object.assign(player,{x:741,y:543});lens.cut(player);nightEvents.tick(55);renderTasks();
      return {idle,walk,fire:run(240)};
    });
    console.log(JSON.stringify(profile));
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
