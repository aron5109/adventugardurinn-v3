// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');

// Exercise real walking, collisions, needs, job scheduling, action dispatch,
// rewards, victory and replay. No character placement or task flags are set.
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const page=await browser.newPage({viewport:{width:840,height:550}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.text().startsWith('ROUTE '))console.log(m.text());});
    const target=process.argv[2]||'demo/gonguprofun.html';
    await page.goto(/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href);
    await page.click('#begin');
    for(const role of ['gully','raven']){
      await page.locator('label[for="'+(role==='raven'?'Raven':'Gully')+'"]').click();
      await page.click('#confirm');
      const run=await page.evaluate(()=>{
        cancelAnimationFrame(animationId);
        // Run the simulated clock faster than real time. Paint one sample per
        // second. Keep every simulation and DOM update, including deadlines.
        let now=lastTime||1000,frames=0;
        const paint=draw,overlays=drawSpeech;
        draw=()=>{if(frames%10===0)paint();};
        drawSpeech=()=>{if(frames%10===0)overlays();};
        const tickOnce=(dt=.1)=>{
          frames++;tick(now+=dt*1000);cancelAnimationFrame(animationId);
        };
        const elapsed=()=>+(clock-vaktStartsAt).toFixed(2);
        const verify=(ok,reason)=>{
          if(!ok)throw Error(JSON.stringify({reason,role:player.character,t:elapsed(),x:player.x,y:player.y,
            current:trackedTask,options:nightChoices.map(c=>c.id),completed:[...rewardedTasks],quests:[...activeTasks],
            trailer:winterTrailer.phase,incident:toiletIncident.phase,dialog:document.querySelector('dialog[open]')?.id}));
        };
        const wait=(ready,limit=90)=>{
          for(let i=0;i<limit*10&&active&&!ready();i++)tickOnce();
          verify(ready(),'Timed out waiting for '+ready);
        };
        const key=(k,down)=>scene.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:k,bubbles:true,cancelable:true}));
        const press=k=>{key(k,true);key(k,false);};
        const log=name=>console.log('ROUTE '+player.character+' '+elapsed()+' s '+name);
        const nav=createGuideRoute(canWalk,(a,b)=>winterRoamers.detour(a,b));
        const moveTo=(goal,radius,name)=>{
          nav.reset();
          const held=new Set();
          let count=0;
          while(Math.hypot(player.x-goal.x,player.y-goal.y)>radius){
            const points=nav.path(player,goal,name,winterDeer.gateClosed);
            const next=points[0]||goal;
            verify(active&&++count<850,'Blocked on '+name+' via '+JSON.stringify(points.map(p=>[p.x,p.y])));
            const dx=next.x-player.x,dy=next.y-player.y;
            const x=dx*rotationCos-dy*rotationSin,y=depth(dx,dy);
            const desired=new Set();
            if(Math.abs(x)>Math.abs(y)*.415)desired.add(x>0?'d':'a');
            if(Math.abs(y)>Math.abs(x)*.415)desired.add(y>0?'s':'w');
            for(const k of [...held])if(!desired.has(k)){key(k,false);held.delete(k);}
            for(const k of desired)if(!held.has(k)){key(k,true);held.add(k);}
            tickOnce(points.length>1&&Math.hypot(dx,dy)<12?.024:.066);
          }
          for(const k of held)key(k,false);
          tickOnce(.02);log(name);
        };
        tickOnce();
        verify(starWalk.count===0&&hotdogShop.wallet===1500&&rewardedTasks.size===0&&!hasExtinguisher,'Clean start');
        for(const [i,star] of starWalk.lights.entries()){
          moveTo(star,11,'Star '+(i+1));
          verify(starWalk.count===i+1&&hotdogShop.wallet===(i===4?2250:1500),'Star reward');
        }
        wait(()=>activeTasks.has('toilet'));
        const gully=player.character==='gully';
        moveTo(gully?NIGHT_KAMAR.door:WINTER_TRAILER.config.park,13,'First job');
        press('e');
        if(gully){
          verify($('#phone-dialog').open,'Phone opens');
          $('#call-raven').click();
        }
        wait(()=>rewardedTasks.has('toilet'));log('First job completed');
        moveTo(PLACES.find(p=>p.id===1),25,'Tree');
        wait(()=>nightEvents.tree==='sparks');
        press('f');tickOnce();verify(rewardedTasks.has('tree'),'Tree saved');
        moveTo(extinguisherStand,18,'Tool');
        press('f');tickOnce();verify(hasExtinguisher,'Tool picked up');
        wait(()=>grylaTaskActive(),160);
        moveTo(roamingGryla(),24,'Grýla');
        press('f');wait(()=>extinguisherReturn==='gryla',3);
        moveTo(extinguisherStand,19,'Hand-in');
        press('f');tickOnce();
        verify(!active&&lossDialog.open&&lossDialog.dataset.outcome==='win','Win');
        draw=paint;drawSpeech=overlays;
        return {role:player.character,time:elapsed(),stars:starWalk.count,jobs:[...rewardedTasks],distance:Math.round(player.step)};
      });
      console.log('PASS',run);
      assert.equal(run.role,role);
      assert.deepEqual(run.jobs,['toilet','tree','gryla']);
      assert.equal(run.stars,5);
      assert.ok(run.distance>1500);
      await page.click('#game-loss-restart');
      assert.ok(await page.isVisible('#picker'));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
