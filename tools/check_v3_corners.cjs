// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// Test what a player using the eight physical directions can actually follow.
// A clear geometric segment can still brush a fence after direction rounding.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844}});
    await page.goto(pathToFileURL(path.resolve(process.argv[2]||'demo/gonguprofun.html')).href);
    const role=process.env.WALK_CHARACTER||'Raven';
    const hz=Number(process.env.WALK_HZ||60),rate=Number(process.env.WALK_RATE||15);
    assert.ok(['Gully','Raven'].includes(role)&&[30,60,120].includes(hz)&&[5,10,15,30].includes(rate));
    await page.click('#begin');await page.click('label[for="'+role+'"]');await page.click('#confirm');
    const results=await page.evaluate(({hz,rate})=>{
      cancelAnimationFrame(animationId);
      const graph=createGuideRoute(canWalk,(a,b)=>winterRoamers.detour(a,b));
      const results={cases:0,failed:[]};
      function trace(from,to,name,hz,repeat,radius=12){
        resetPosition();Object.assign(player,{x:from.x,y:from.y});
        if(name.startsWith('16-')){
          // Use the actual exit, not the entrance trigger, as an origin.
          if(!hotdogShop.enter(player))throw Error('The shop door is inaccessible');
          hotdogShop.move(0,1,7);
          if(!hotdogShop.exit(player))throw Error('The shop exit is inaccessible');
        }
        results.cases++;
        let idle=0,last,points;
        for(let i=0;i<hz*75/repeat;i++){
          if(hotdogShop.inside&&name.endsWith('-16'))return;
          if(Math.hypot(player.x-to.x,player.y-to.y)<=radius)return;
          points=graph.path(player,to,name,winterDeer.gateClosed);
          if(!points.length)break;
          const dx=points[0].x-player.x,dy=points[0].y-player.y;
          const x=dx*rotationCos-dy*rotationSin,y=depth(dx,dy);
          keys.clear();
          if(Math.abs(x)>Math.abs(y)*.415)keys.add(x>0?'d':'a');
          if(Math.abs(y)>Math.abs(x)*.415)keys.add(y>0?'s':'w');
          last=[player.x,player.y];
          for(let j=0;j<repeat;j++)updateMotion(1/hz);
          idle=Math.hypot(last[0]-player.x,last[1]-player.y)<.02?idle+1:0;
          if(idle>10)break;
        }
        results.failed.push({name,hz,repeat,x:player.x,y:player.y,next:points?.[0]});
      }
      for(const hz of [30,60,120]){
        for(const repeat of [1,hz/15,hz/10]){
          trace({x:1198.7682296467303,y:994.5428416119936},
            {x:886.3615771341981,y:1055.6058534174103},'reindeer-corner',hz,repeat,23);
        }
      }
      const places=[WORLD.spawn,...PLACES.map(placeApproach)];
      for(const [i,from] of places.entries())for(let j=1;j<places.length;j++){
        if(i!==j)trace(from,places[j],i+'-'+j,hz,hz/rate);
      }
      return results;
    },{hz,rate});
    console.log(role,hz+'Hz',rate+' inputs/sec',results.cases+' walking tests, '+results.failed.length+' failures');
    if(results.failed.length)console.log(JSON.stringify(results.failed));
    assert.equal(results.cases,265);assert.equal(results.failed.length,0);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
