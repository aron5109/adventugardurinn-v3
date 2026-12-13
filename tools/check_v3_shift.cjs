// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs'),{createHash}=require('node:crypto');
const repeats=Number(process.env.REALTIME_PAIRS||0);
const realtime=repeats>0;
const viewports=[[1280,720],[390,844],[690,320],[320,568],[1440,900],[1024,768]];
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
    const url=/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href;
    const modes=realtime?Array.from({length:repeats},()=>['all','all-raven']).flat():['gully','raven','all','all-raven'];
    let build=null;
    for(const [index,mode] of modes.entries()){
      if(realtime){
        const [width,height]=viewports[index%viewports.length];
        await page.setViewportSize({width,height});
        await page.emulateMedia({reducedMotion:Math.floor(index/viewports.length)%2?'reduce':'no-preference'});
      }
      const hash=url.startsWith('file:')?createHash('sha256').update(fs.readFileSync(target)).digest('hex').slice(0,12):url;
      if(hash!==build||(realtime&&index%viewports.length===0)){
        await page.goto(url);await page.click('#begin');build=hash;
      }
      console.log('START',new Date().toISOString(),index+1,mode,build,page.viewportSize());
      const role=mode.includes('raven')?'raven':'gully';
      await page.locator('label[for="'+(role==='raven'?'Raven':'Gully')+'"]').click();
      await page.click('#confirm');
      const run=await page.evaluate(async({all,realtime})=>{
        let now=lastTime||1000,frames=0;
        const paint=draw,overlays=drawSpeech;
        if(!realtime){
          cancelAnimationFrame(animationId);
          // Sample rendering as the test clock advances, retaining the full simulation.
          draw=()=>{if(frames%10===0)paint();};
          drawSpeech=()=>{if(frames%10===0)overlays();};
        }
        const tickOnce=async(dt=.1)=>{
          if(!realtime){
            frames++;tick(now+=dt*1000);cancelAnimationFrame(animationId);return;
          }
          // In endurance mode the renderer owns the clock, including every
          // frame, audio cue and overlay. Use only button and keyboard input.
          const until=clock+dt-.005,wall=performance.now();
          do{
            await new Promise(requestAnimationFrame);
            frames++;
            if(performance.now()-wall>5000)throw Error('Unexpected pause or modal at '+clock);
          }while(active&&clock<until);
        };
        const elapsed=()=>+(clock-vaktStartsAt).toFixed(2);
        const verify=(ok,reason)=>{
          if(!ok)throw Error(JSON.stringify({reason,role:player.character,t:elapsed(),x:player.x,y:player.y,
            current:trackedTask,options:nightChoices.map(c=>c.id),completed:[...rewardedTasks],quests:[...activeTasks],
            trailer:winterTrailer.phase,incident:toiletIncident.phase,dialog:document.querySelector('dialog[open]')?.id}));
        };
        const wait=async(ready,limit=90)=>{
          for(let i=0;i<limit*10&&active&&!ready();i++)await tickOnce();
          verify(ready(),'Timed out waiting for '+ready);
        };
        const key=(k,down)=>scene.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{key:k,bubbles:true,cancelable:true}));
        const press=k=>{key(k,true);key(k,false);};
        const log=name=>console.log('ROUTE '+player.character+' '+elapsed()+' s '+name);
        const nav=createGuideRoute(canWalk,(a,b)=>winterRoamers.detour(a,b));
        const moveTo=async(goal,radius,name)=>{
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
            await tickOnce(points.length>1&&Math.hypot(dx,dy)<12?.024:.066);
          }
          for(const k of held)key(k,false);
          await tickOnce(.02);log(name);
        };
        await tickOnce();
        verify(starWalk.count===0&&hotdogShop.wallet===1500&&rewardedTasks.size===0&&!hasExtinguisher,'Clean start');
        for(const [i,star] of starWalk.lights.entries()){
          await moveTo(star,11,'Star '+(i+1));
          verify(starWalk.count===i+1&&hotdogShop.wallet===(i===4?2250:1500),'Star reward');
        }
        await wait(()=>activeTasks.has('toilet'));
        const gully=player.character==='gully';
        await moveTo(gully?NIGHT_KAMAR.door:WINTER_TRAILER.config.park,13,'First job');
        press('e');
        if(gully){
          verify($('#phone-dialog').open,'Phone opens');
          $('#call-raven').click();
        }
        await wait(()=>rewardedTasks.has('toilet'));log('First job completed');
        await moveTo(PLACES.find(p=>p.id===1),25,'Tree');
        await wait(()=>nightEvents.tree==='sparks');
        press('f');await tickOnce();verify(rewardedTasks.has('tree'),'Tree saved');
        if(all){
          // Long route. Every event starts from its normal scheduler. Complete
          // all nine jobs before the final hand-in without setting any flags.
          const act=async id=>{
            const n=nightChoices.findIndex(o=>o.id===id&&!o.disabled);
            verify(n>=0&&n<=2,'Missing action '+id);
            press(String(n+1));await tickOnce(.02);
          };
          const hold=async(k,until)=>{
            key(k,true);
            for(let i=0;i<240&&!until();i++)await tickOnce(.05);
            key(k,false);await tickOnce(.02);verify(until(),'Indoor movement '+k);
          };
          const costume=async()=>{
            await moveTo(NIGHT_KAMAR.door,11,'Cabin');
            await act('kamar');
            verify(kamar.inside,'Enter cabin');
            await hold('d',()=>kamar.position.x>=93);
            await hold('w',()=>kamar.position.y<=68);
            await act('bear');
            await hold('a',()=>kamar.position.x<=64);
            await hold('s',()=>!kamar.inside);
            log('Costume '+winterBear.phase);
          };
          await moveTo(PLACES.find(p=>p.id===14),21,'Flag');
          await wait(()=>activeTasks.has('flag'));
          await act('flag');await wait(()=>rewardedTasks.has('flag'),5);
          const latch={x:deerGate.x+16,y:deerGate.y};
          await moveTo(latch,9,'Pen');
          await wait(()=>snowballQuest.phase==='leader'&&!winterStorm.active,180);
          await moveTo(snowLeader(),23,'Snowball leader');
          await act('snowballs');await wait(()=>snowballQuest.phase==='cat',4);
          for(let attempt=0;attempt<3&&snowballQuest.phase==='cat';attempt++){
            await moveTo(yuleCat(),22,'Cat');
            await act('snowballs');await wait(()=>!snowballQuest.followCat,27);
          }
          verify(rewardedTasks.has('snowballs'),'Cat completed pursuit');
          await wait(()=>winterBear.phase==='reported');
          await costume();verify(winterBear.wearing,'Wearing costume');
          await moveTo(latch,9,'Gate');
          await wait(()=>winterDeer.phase==='broken',120);
          await act('deer');await wait(()=>winterDeer.phase==='herd',4);
          for(let i=0;i<3;i++){
            await wait(()=>winterDeer.deer.some(d=>d.state==='loose'),10);
            const goal=nextObjective({id:'deer'});
            await moveTo(goal,13,'Reindeer '+(i+1));await act('deer');
            await moveTo(latch,8,'Return '+(i+1));
            await wait(()=>winterDeer.count===i+1,12);
          }
          await act('deer');verify(rewardedTasks.has('deer'),'Pen closed');
          await moveTo(PLACES.find(p=>p.id===11),22,'Little tree');
          await wait(()=>craftPhase==='lost'&&!winterStorm.active,160);
          await moveTo(craftOrnament,11,'Red star');await act('craft');
          await moveTo(craftTree,17,'Hang star');await act('craft');
          verify(rewardedTasks.has('craft'),'Ornament returned');
          await moveTo(PLACES.find(p=>p.id===3),19,'Cocoa hut');
          await act('drink');await act('snack');
          verify(hotdogShop.wallet===(gully?750:1500),'Correct purchases after bonus, including Raven refusing the snack');
          await moveTo(fallenCarrot,9,'Carrot');
          await wait(()=>snowmanPhase==='lost',120);
          await act('snowman');await moveTo(snowman,10,'Snowman');await act('snowman');
          verify(rewardedTasks.has('snowman'),'Carrot returned');
          await wait(()=>winterBear.phase==='return',210);
          await costume();verify(rewardedTasks.has('bear'),'Costume returned');
        }
        await moveTo(extinguisherStand,18,'Tool');
        press('f');await tickOnce();verify(hasExtinguisher,'Tool picked up');
        await wait(()=>grylaTaskActive(),160);
        await moveTo(roamingGryla(),24,'Grýla');
        press('f');await wait(()=>extinguisherReturn==='gryla',3);
        await moveTo(extinguisherStand,19,'Hand-in');
        press('f');await tickOnce();
        verify(!active&&lossDialog.open&&lossDialog.dataset.outcome==='win','Win');
        if(!realtime){draw=paint;drawSpeech=overlays;}
        return {role:player.character,frames,time:elapsed(),stars:starWalk.count,jobs:[...rewardedTasks],distance:Math.round(player.step)};
      },{all:mode.startsWith('all'),realtime});
      assert.deepEqual(errors,[]);
      console.log('PASS',new Date().toISOString(),JSON.stringify(run));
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
