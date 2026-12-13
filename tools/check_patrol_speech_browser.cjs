// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  await Promise.all([['Gully','raven','no-preference'],['Raven','gully','reduce']].map(async ([chosen,partner,reducedMotion])=>{
   const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(/^https?:/.test(input)?input:pathToFileURL(path.resolve(input)).href);
   await p.locator('#begin').tap();await p.locator('label[for="'+chosen+'"]').tap();await p.locator('#confirm').tap();
   const start=await p.evaluate(()=>{
    const npc=winterRoamers.patrol(),home=[npc.x,npc.y];
    const pos=[[npc.x-33,npc.y+20],[npc.x+33,npc.y+22]].find(([x,y])=>canWalk(x,y));
    if(!pos)throw Error('No walkable approach to partner');
    [player.x,player.y]=pos;[camera.x,camera.y]=pos;
    const fill=ctx.fillText;window.charWords=new Set();
    ctx.fillText=function(text,...args){window.charWords.add(text);return fill.call(this,text,...args);};
    const draw=drawCharacterSpeech;window.traces=[];
    drawCharacterSpeech=function(character,text,x,y,h){
     const npc=winterRoamers.patrol();
     if(character===npc?.id)window.traces.push([character,text,x,y,...project(npc.x,npc.y)]);
     return draw(character,text,x,y,h);
    };
    return {home,actor:npc.id};
   });
   assert.equal(start.actor,partner);
   await p.waitForFunction(({home,partner})=>{
    const npc=winterRoamers.patrol();
    return npc?.id===partner&&Math.hypot(npc.x-home[0],npc.y-home[1])>8;
   },{home:start.home,partner});
   await p.waitForFunction(()=>window.traces.length>0,{},{timeout:16000});
   const traces=await p.evaluate(()=>window.traces.slice());
   for(const [id,text,x,y,ax,ay] of traces){
    assert.equal(id,partner);assert.ok(text);assert.equal(x,ax);assert.equal(y,ay);
   }
   const observed=await p.evaluate(()=>{
    const npc=winterRoamers.patrol();
    return {rendered:charWords.has(npc.name),copy:winterRoamers.entities().filter(o=>o.character===player.character).length,
      authentic:dialogue[npc.character].idle.includes(traces[0][1]),clear:canWalk(npc.x,npc.y)};
   });
   assert.deepEqual(observed,{rendered:true,copy:0,authentic:true,clear:true});
   await p.locator('#open-map').tap();
   assert.match(await p.locator('#map-task').innerText(),new RegExp('Blágrænn punktur: '+(partner==='gully'?'Gully':'Raven')));
   await p.locator('#map-dialog .close').tap();
   const during=await p.evaluate(()=>{
    winterRoamers.update(.02,{player,helperActive:true});updatePatrolSpeech();
    return {id:winterRoamers.patrol()?.id||null,quiet:!patrolSpeech};
   });
   if(chosen==='Gully')assert.deepEqual(during,{id:null,quiet:true});
   else assert.equal(during.id,'gully','Gully stays on patrol when Raven runs his own errand');
   assert.deepEqual(errors,[]);
   console.log('PASS '+chosen+': '+partner+' walks, paints their own speech, tracks their actor position and appears on map; no duplicate.');
   await p.close();
  }));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
