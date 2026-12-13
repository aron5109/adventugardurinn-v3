// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const target=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
try{
 for(const [character,touch] of [['gully',false],['raven',true]]){
  const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:800},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href);
  await p.locator('#begin').click();
  if(touch)await p.locator('label[for=Raven]').tap();
  await p.locator('#confirm').click();
  const v=await p.evaluate(()=>{
   cancelAnimationFrame(animationId);resetPosition();
   const initial=player.energy;updateMotion(10);const rest=player.energy-initial;
   const beforeFood=player.energy;
   if(player.character==='gully'){const hut=PLACES.find(o=>o.id===3);Object.assign(player,{x:hut.x,y:hut.y});consumeNight('marshmallows');}
   const food=player.energy-beforeFood;
   needs.stress=80;snowmanPhase='done';renderTasks();
   const solved=needs.stress;renderTasks();const repeated=needs.stress;
   needs.stress=12;
   nightEvents.reset();nightEvents.tick(50);nightEvents.fixTree();
   extinguisherReturn='tree';renderTasks();const awaitingReturn=needs.stress;
   extinguisherReturn=null;renderTasks();const returned=needs.stress;
   const art=document.createElement('canvas');art.width=124;art.height=92;const a=art.getContext('2d');
   function frame(t,reduce){
    a.clearRect(0,0,124,92);CAMPFIRE_ART.draw(a,{x:62,y:92,width:124,height:92,time:t,reducedMotion:reduce});return a.getImageData(0,0,124,92).data;
   }
   const f=frame(0,false),g=frame(.38,false),m=frame(.4,true);
   const different=(a,b,x0,x1,y0,y1)=>{let total=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*124+x)*4;if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])total++;}return total;};
   const artCheck=[different(f,g,0,45,55,86),different(f,g,79,124,55,86),different(f,g,50,77,40,79),different(f,m,50,77,40,79)];
   const place=PLACES.find(o=>o.id===15);
   Object.assign(camera,{x:place.x,y:place.y,scale:2.8});clock=0;draw();
   return {initial,rest,food,solved,repeated,awaitingReturn,returned,artCheck};
  });
  assert.equal(v.initial,character==='gully'?42:56);
  assert.ok(Math.abs(v.rest-2.8)<1e-8);
  if(!touch)assert.equal(v.food,8);
  assert.deepEqual([v.solved,v.repeated,v.awaitingReturn,v.returned],[55,55,12,0]);
  assert.ok(v.artCheck.every(n=>n>3),'both children and flames change; fire animates under reduced motion');
  if(!touch&&process.env.CAMPFIRE_SCREENSHOT)await p.screenshot({path:process.env.CAMPFIRE_SCREENSHOT});
  assert.deepEqual(errors,[]);
  await p.close();console.log('PASS '+character+': 70% start, slow rest, food or stress completion, animated children and flames');
 }
}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
