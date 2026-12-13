// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const target=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  await p.goto(/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href);
  await p.locator('#begin').tap();await p.locator('#confirm').tap();
  const result=await p.evaluate(()=>{
   // Invert the phone camera's rotation and pitch to get a screen-diagonal route.
   const dx=rotationCos+rotationSin/camera.pitch,dy=-rotationSin+rotationCos/camera.pitch;
   const result={};
   for(const id of ['gryla','cat']){
    const npc=createWinterRoamers({canWalk:()=>true,project});
    const actor=npc.entities().find(e=>e.id===id);
    const {x,y}=actor;
    const run=sign=>{
     actor.path=[{x:actor.x+dx*sign*160,y:actor.y+dy*sign*160}];
     const headings=new Set();
     for(let i=0;i<180;i++){
      // Move camera by fractions of a pixel along a straight track.
      camera.x=x+i*.21;camera.y=y+i*.14;
      npc.update(1/60,{player:{character:'raven'}});
      headings.add(actor.facing);
     }
     return [...headings];
    };
    result[id]=[run(1),run(-1)];
   }
   return result;
  });
  for(const [id,[a,b]] of Object.entries(result)){
   assert.equal(a.length,1,id+' holds one direction on a straight diagonal: '+a);
   assert.equal(b.length,1,id+' holds one direction on the reverse diagonal: '+b);
   assert.equal(({left:'right',right:'left',up:'down',down:'up'})[a[0]],b[0]);
  }
  console.log('PASS 390×844: stable straight diagonal directions and real reversal for Grýla and Jólaköttur');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
