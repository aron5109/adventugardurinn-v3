// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const input=process.argv[2]||'demo/gonguprofun.html';
const url=/^(https?|file):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
const folder=process.env.ROAMERS_SCREENSHOTS;
if(folder)fs.mkdirSync(folder,{recursive:true});
(async()=>{
  const browser=await chromium.launch({
    ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),
    ...(process.env.PLAYWRIGHT_PROXY_SERVER?{proxy:{server:process.env.PLAYWRIGHT_PROXY_SERVER}}:{})
  });
  try{
    for(const [character,viewport] of [['gully',{width:1280,height:720}],['raven',{width:390,height:844}]]) {
      const mobile=viewport.width<500,errors=[];
      const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,
        ignoreHTTPSErrors:process.env.PLAYWRIGHT_IGNORE_HTTPS_ERRORS==='1'});
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(url,{waitUntil:'load',timeout:60000});
      await p.locator('#begin').click();
      if(character==='raven')await p.locator('label[for=Raven]').click();
      await p.locator('#confirm').click();
      await p.waitForFunction(()=>active&&images.sprites&&winterRoamers.entities().length>=3);
      const checkRaven=await p.evaluate(()=>winterRoamers.entities().find(o=>o.id==='raven'));
      assert.equal(!!checkRaven,character==='gully','idle Raven only on Gully shifts');
      if(checkRaven)assert.equal(checkRaven.character,'raven','Raven must select an actual character atlas');
      for(const [id,rgb] of [
        ['gryla',[189,139,114]],['cat',[44,53,77]],['mayor',[52,68,93]]
      ]){
        await p.evaluate(id=>{
          const e=winterRoamers.entities().find(a=>a.id===id);
          // Put the camera in normal following mode near the NPC; leave nominal RAF in control.
          const approach=[[e.x-30,e.y-25],[e.x+30,e.y+25],[e.x-32,e.y+16]].find(([x,y])=>canWalk(x,y));
          if(!approach)throw Error('No walkable viewing position for '+id);
          [player.x,player.y]=approach;[camera.x,camera.y]=approach;
        },id);
        await p.waitForFunction(({id,rgb})=>{
          const actor=winterRoamers.entities().find(a=>a.id===id),[cx,cy]=project(actor.x,actor.y);
          const image=ctx.getImageData(0,0,scene.width,scene.height).data;
          for(let y=Math.max(0,Math.floor(cy)-65);y<Math.min(scene.height,cy+3);y++)
            for(let x=Math.max(0,Math.floor(cx)-34);x<Math.min(scene.width,cx+34);x++){
              const i=4*(x+y*scene.width);
              if(image[i]===rgb[0]&&image[i+1]===rgb[1]&&image[i+2]===rgb[2])return true;
            }
          return false;
        },{id,rgb},{timeout:6000});
        if(folder)await p.screenshot({path:path.join(folder,character+'-'+id+'.png')});
        console.log('PASS '+viewport.width+'px: '+id+' original sprite visible in the play canvas');
      }
      assert.deepEqual(errors,[]);
      await p.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
