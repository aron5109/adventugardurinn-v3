// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
const url=/^https?:/.test(input)?input:pathToFileURL(path.resolve(input)).href;
const opts=process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined;
(async()=>{
 const b=await chromium.launch(opts);
 try{
  for(const [character,name,touch] of [['gully','Gully',false],['raven','Raven',true]]){
   const p=await b.newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'}:{viewport:{width:1280,height:800}});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(5000);
   await p.goto(url);
   await p.locator('#begin').click();
   if(character==='raven')await p.locator('label[for=Raven]').tap();
   await p.locator('#confirm').click();
   await p.evaluate(()=>cancelAnimationFrame(animationId));
   const set=(id,val,t=0)=>p.evaluate(([id,val,t])=>{
    clock+=t;reports.present(t);needs[id]=val;updateVitals();reports.present(0);
    const n=document.querySelector('#need-notice'),m=document.querySelector('#'+id);
    return {at:clock,expiry:reports.expires('need-notice'),hidden:n.hidden,severity:n.dataset.level,text:n.textContent,hud:m.parentElement.dataset.needLevel||'',aria:m.getAttribute('aria-valuetext')};
   },[id,val,t]);
   const baseline=await p.evaluate(()=>walkingPace());
   for(const [id,label,warning,critical,pace] of [
     ['hunger','Hungur','Fáðu þér eitthvað að borða.','þarf að borða!',.95],
     ['thirst','Þorsti','Fáðu þér eitthvað að drekka.','þarf að drekka!',.92],
     ['stress','Stress','Taktu þér smá pásu.','þarf að ná ró!',.98]
   ]){
    await p.evaluate(()=>{needs=NIGHT_NEEDS.initial();resetNeedFeedback();updateVitals();announceNight('Verkefni óbreytt','weather');});
    assert.equal((await set(id,89)).hud,'');
    const initial=await set(id,90);
    assert.deepEqual([initial.hidden,initial.hud,initial.text,initial.aria],[false,'warning',warning,'90%, hátt'],label);
    const wobble=await set(id,89,.3);
    assert.equal(wobble.expiry,initial.expiry);
    assert.equal((await set(id,90,.3)).expiry,initial.expiry);
    const max=await set(id,100,.3);
    assert.deepEqual([max.hidden,max.hud,max.text,max.aria],[false,'critical',name+' '+critical,'100%, brýnt'],label);
    assert.equal(await p.locator('#night-alert').textContent(),'Verkefni óbreytt');
    assert.ok(Math.abs(await p.evaluate(()=>walkingPace())-baseline*pace)<1e-9);
    const css=await p.locator('#need-notice').evaluate(el=>({pointer:getComputedStyle(el).pointerEvents,top:el.getBoundingClientRect().top,visible:el.getBoundingClientRect().height>0}));
    assert.ok(css.visible&&css.top>0&&css.pointer==='none');
    const move=await p.evaluate(()=>{
     const x=player.x,y=player.y;
     touches.set(-1,'right');updateMotion(.05);touches.delete(-1);
     const far=Math.hypot(player.x-x,player.y-y);
     draw();
     return far;
    });
    assert.ok(move>0,'input remains effective at maximum '+label);
    const plateau=await set(id,99,4);
    assert.equal(plateau.hud,'critical');assert.equal(plateau.hidden,true);
    assert.equal((await set(id,100)).hidden,true);
    assert.equal((await set(id,85)).hud,'');
    assert.equal((await set(id,90)).hidden,false);
   }
   await p.evaluate(()=>resetPosition());
   const cleared=await p.evaluate(()=>({any:NIGHT_NEEDS.names.some(id=>needFeedback.levels[id]),hidden:document.querySelector('#need-notice').hidden}));
   assert.deepEqual(cleared,{any:false,hidden:true});assert.deepEqual(errors,[]);
   console.log('PASS',name,touch?'390×844 / reduced motion':'1280×800','all three thresholds, no repeat, movement, weather separation, reset');
   await p.close();
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
