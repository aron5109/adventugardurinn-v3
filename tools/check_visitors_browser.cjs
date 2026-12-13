// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  for(const [name,touch] of [['Gully',false],['Raven',true]]){
   const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:850},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'});
   const use=x=>touch?x.tap():x.click(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(/^https?:/.test(input)?input:pathToFileURL(path.resolve(input)).href);await use(p.locator('#begin'));
   if(touch)await use(p.locator('label[for=Raven]'));await use(p.locator('#confirm'));
   const result=await p.evaluate(()=>{
    cancelAnimationFrame(animationId);
    const list=()=>winterRoamers.entities().filter(o=>Number.isInteger(o.visitorId)),sample=list(),moved=new Map(sample.map(o=>[o.visitorId,0]));
    for(let i=0;i<400;i++){
      winterRoamers.update(.2,{player});
      for(const o of list())if(o.moving)moved.set(o.visitorId,moved.get(o.visitorId)+.2);
    }
    const walkable=sample.every(o=>canWalk(o.x,o.y));
    const tree=PLACES.find(p=>p.id===1),nearTree=sample.every(o=>o.stops.every(stop=>Math.hypot(stop.x-tree.x,stop.y-tree.y)<132)&&Math.hypot(o.x-tree.x,o.y-tree.y)<150);
    winterRoamers.update(.05,{player,visitorsClosed:true});const hid=list().length===0;
    winterRoamers.update(.05,{player,visitorsClosed:false});
    const guest=list().find(o=>o.visitorId===0&&!o.scared)||list().find(o=>o.visitorId===2&&!o.scared);
    Object.assign(player,{x:guest.x+10,y:guest.y});Object.assign(camera,{x:guest.x,y:guest.y,scale:1.45});
    clock=100;nextSpeech=200;nextVisitorSpeech=0;taskIntro.hidden=true;setTaskList(false);updateVisitorSpeech();
    const line=visitorBubble?.line,chosen=visitorBubble?.guest;
    draw();drawSpeech();
    // Opening the list suppresses the bubble instead of letting it compete with controls.
    setTaskList(true);updateVisitorSpeech();setTaskList(false);
    return {count:list().length,walkable,nearTree,hid,moved:[...moved.values()],line,chosen:chosen?.visitorId,bubbleCleared:visitorBubble===null};
   });
   assert.equal(result.count,7);
   assert.ok(result.walkable&&result.nearTree&&result.hid&&result.bubbleCleared);
   assert.ok(result.moved.every(t=>t>45),JSON.stringify(result));
   assert.equal(typeof result.line,'string');
   assert.ok([0,2,3,5,6].includes(result.chosen));
   assert.deepEqual(errors,[]);
   console.log('PASS '+name+': seven walkable routes, speech, task overlay and storm behavior');
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
