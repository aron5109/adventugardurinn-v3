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
    for(const mode of ['gully','raven','all','all-raven']){
      const role=mode.includes('raven')?'raven':'gully';
      await page.locator('label[for="'+(role==='raven'?'Raven':'Gully')+'"]').click();
      await page.click('#confirm');
      const run=await page.evaluate(all=>{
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
        if(all){
          // Long route. Every event starts from its normal scheduler. Complete
          // all nine jobs before the final hand-in without setting any flags.
          const act=id=>{
            const n=nightChoices.findIndex(o=>o.id===id&&!o.disabled);
            verify(n>=0&&n<=2,'Missing action '+id);
            press(String(n+1));tickOnce(.02);
          };
          const hold=(k,until)=>{
            key(k,true);
            for(let i=0;i<240&&!until();i++)tickOnce(.05);
            key(k,false);tickOnce(.02);verify(until(),'Indoor movement '+k);
          };
          const costume=()=>{
            moveTo(NIGHT_KAMAR.door,11,'Cabin');
            act('kamar');
            verify(kamar.inside,'Enter cabin');
            hold('d',()=>kamar.position.x>=93);
            hold('w',()=>kamar.position.y<=68);
            act('bear');
            hold('a',()=>kamar.position.x<=64);
            hold('s',()=>!kamar.inside);
            log('Costume '+winterBear.phase);
          };
          moveTo(PLACES.find(p=>p.id===14),21,'Flag');
          wait(()=>activeTasks.has('flag'));
          act('flag');wait(()=>rewardedTasks.has('flag'),5);
          const latch={x:deerGate.x+16,y:deerGate.y};
          moveTo(latch,9,'Pen');
          wait(()=>snowballQuest.phase==='leader'&&!winterStorm.active,180);
          moveTo(snowLeader(),23,'Snowball leader');
          act('snowballs');wait(()=>snowballQuest.phase==='cat',4);
          for(let attempt=0;attempt<3&&snowballQuest.phase==='cat';attempt++){
            moveTo(yuleCat(),22,'Cat');
            act('snowballs');wait(()=>!snowballQuest.followCat,27);
          }
          verify(rewardedTasks.has('snowballs'),'Cat completed pursuit');
          wait(()=>winterBear.phase==='reported');
          costume();verify(winterBear.wearing,'Wearing costume');
          moveTo(latch,9,'Gate');
          wait(()=>winterDeer.phase==='broken',120);
          act('deer');wait(()=>winterDeer.phase==='herd',4);
          for(let i=0;i<3;i++){
            wait(()=>winterDeer.deer.some(d=>d.state==='loose'),10);
            const goal=nextObjective({id:'deer'});
            moveTo(goal,13,'Reindeer '+(i+1));act('deer');
            moveTo(latch,8,'Return '+(i+1));
            wait(()=>winterDeer.count===i+1,12);
          }
          act('deer');verify(rewardedTasks.has('deer'),'Pen closed');
          moveTo(PLACES.find(p=>p.id===11),22,'Little tree');
          wait(()=>craftPhase==='lost'&&!winterStorm.active,160);
          moveTo(craftOrnament,11,'Red star');act('craft');
          moveTo(craftTree,17,'Hang star');act('craft');
          verify(rewardedTasks.has('craft'),'Ornament returned');
          moveTo(PLACES.find(p=>p.id===3),19,'Cocoa hut');
          act('drink');act('snack');
          verify(hotdogShop.wallet===(gully?750:1500),'Correct purchases after bonus, including Raven refusing the snack');
          moveTo(fallenCarrot,9,'Carrot');
          wait(()=>snowmanPhase==='lost',120);
          act('snowman');moveTo(snowman,10,'Snowman');act('snowman');
          verify(rewardedTasks.has('snowman'),'Carrot returned');
          wait(()=>winterBear.phase==='return',210);
          costume();verify(rewardedTasks.has('bear'),'Costume returned');
        }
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
      },mode.startsWith('all'));
      console.log('PASS',run);
      assert.equal(run.role,role);
      if(mode.startsWith('all'))assert.deepEqual(run.jobs,['toilet','tree','flag','snowballs','deer','craft','snowman','bear','gryla']);
      else assert.deepEqual(run.jobs,['toilet','tree','gryla']);
      assert.equal(run.stars,5);
      assert.ok(run.distance>1500);
      await page.click('#game-loss-restart');
      assert.ok(await page.isVisible('#picker'));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
