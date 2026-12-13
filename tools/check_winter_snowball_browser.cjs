// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const input=process.argv[2]||path.join(__dirname,'../demo/gonguprofun.html');
const url=/^(https?|file):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
const screenshots=process.env.SNOWBALL_SCREENSHOTS;
async function main(){
  if(screenshots)fs.mkdirSync(screenshots,{recursive:true});
  const browser=await chromium.launch({
    ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
    ...(process.env.PLAYWRIGHT_PROXY_SERVER?{proxy:{server:process.env.PLAYWRIGHT_PROXY_SERVER}}:{})
  });
  let checks=0;
  const pass=text=>{checks++;console.log('PASS '+text);};
  try{
    for(const [character,viewport] of [['gully',{width:1280,height:720}],['raven',{width:390,height:844}]]){
      const page=await browser.newPage({viewport,ignoreHTTPSErrors:process.env.PLAYWRIGHT_IGNORE_HTTPS_ERRORS==='1'});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url,{waitUntil:'load',timeout:60000});
      await page.locator('#begin').click();
      if(character==='raven')await page.locator('label[for=Raven]').click();
      await page.locator('#confirm').click();
      await page.waitForFunction(c=>active&&images.sprites&&player.character===c,character);
      // Scope positioning to the outdoor snowball mechanic. Plays on real RAF
      // after setup; no timer or projectile injection in the hit test.
      const initial=await page.evaluate(()=>{
        snowballQuest.report();renderTasks();
        const x=877,y=1038;
        if(!canWalk(x,y))throw Error('Snowball test destination is not walkable');
        Object.assign(player,{x,y});Object.assign(camera,{x,y});
        return winterSnowball.kids.map(k=>[k.x,k.y]);
      });
      await page.waitForFunction(()=>{
        const image=ctx.getImageData(0,0,scene.width,scene.height).data;
        return winterSnowball.kids.every(k=>{
          const [cx,cy]=project(k.x,k.y);
          const rgb=[[155,53,77],[33,103,109],[151,96,51],[103,81,138]][Number(k.id.slice(-1))-1];
          for(let y=Math.max(0,Math.floor(cy)-38);y<Math.min(scene.height,cy);y++){
            for(let x=Math.max(0,Math.floor(cx)-19);x<Math.min(scene.width,cx+14);x++){
              const i=4*(x+y*scene.width);
              if(image[i]===rgb[0]&&image[i+1]===rgb[1]&&image[i+2]===rgb[2])return true;
            }
          }
          return false;
        });
      });
      await page.waitForFunction(before=>winterSnowball.kids.every((k,i)=>Math.hypot(k.x-before[i][0],k.y-before[i][1])>.5),initial);
      pass(`${viewport.width} px: all four independently animated kids are visibly drawn on canvas`);
      if(screenshots)await page.screenshot({path:path.join(screenshots,character+'-kids.png')});
      await page.locator('#snowball-effect').waitFor({state:'visible',timeout:12000});
      const effect=await page.evaluate(()=>({
        pace:walkingPace()/characters[player.character].pace,
        t:winterSnowball.remaining(player),label:$('#snowball-effect').textContent
      }));
      assert.equal(effect.pace,.75);
      assert.ok(effect.t>=29&&effect.t<=30,'Unexpected duration at first visible collision: '+effect.t);
      assert.match(effect.label,/−25%/);
      pass(character+': visible real hit, pace multiplied by 0.75, and countdown starts at 30');
      if(screenshots)await page.screenshot({path:path.join(screenshots,character+'-hit.png')});
      // With a modal open simulation time stops even though RAF still draws.
      await page.locator('#open-settings').click();
      const halted=await page.evaluate(()=>winterSnowball.remaining(player));
      await page.waitForTimeout(350);
      assert.equal(await page.evaluate(()=>winterSnowball.remaining(player)),halted);
      await page.locator('#settings .close').click();
      await page.waitForFunction(t=>winterSnowball.remaining(player)<t,halted);
      assert.deepEqual(errors,[]);
      pass(character+': penalty pauses in settings and resumes without browser errors');
      await page.close();
    }
  }finally{await browser.close();}
  console.log(checks+' integrated snowball browser checks passed.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
