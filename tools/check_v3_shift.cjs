// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs'),{createHash}=require('node:crypto');
const touch=process.env.TOUCH_ONLY==='1';
const repeats=Number(process.env.REALTIME_PAIRS||(touch?1:0));
assert.ok(Number.isInteger(repeats)&&repeats>=(touch?1:0),'Use a whole number of pairs. Touch runs use real time.');
const realtime=repeats>0;
const viewports=touch?
  [[390,844],[690,320],[320,568],[844,390],[568,320],[412,915]]:
  [[1280,720],[390,844],[690,320],[320,568],[1440,900],[1024,768]];
const {pathToFileURL}=require('node:url');

// Exercise real walking, collisions, needs, job scheduling, action dispatch,
// rewards, victory and replay. No character placement or task flags are set.
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const page=await browser.newPage(touch?
      {viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2}:
      {viewport:{width:840,height:550}});
    const choose=selector=>touch?page.tap(selector):page.click(selector);
    let events=0;
    if(touch){
      const cdp=await page.context().newCDPSession(page);
      let touching=false;
      await page.exposeFunction('padAt',async point=>{
        const type=point?(touching?'touchMove':'touchStart'):'touchEnd';
        if(!point&&!touching)return;
        touching=!!point;
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{x:point.x,y:point.y,id:1}]:[]});
        events++;
      });
      await page.exposeFunction('tapAt',async({x,y})=>{
        if(touching)throw Error('Tap while holding the pad');
        await page.touchscreen.tap(x,y);
        events++;
      });
    }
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
        await page.goto(url);await choose('#begin');build=hash;
      }
      console.log('START',new Date().toISOString(),index+1,mode,build,page.viewportSize());
      const role=mode.includes('raven')?'raven':'gully';
      await choose('label[for="'+(role==='raven'?'Raven':'Gully')+'"]');
      await choose('#confirm');
      const run=await page.evaluate(async({all,realtime,touch})=>{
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
          // frame, audio cue and overlay. Use touch or keyboard input.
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
        let prev='';
        async function padMove(set){
          const dirs=[...set].sort().join('');
          if(prev===dirs)return;
          if(!touch){
            for(const k of prev)if(!dirs.includes(k))key(k,false);
            for(const k of dirs)if(!prev.includes(k))key(k,true);
            prev=dirs;return;
          }
          prev=dirs;
          const b=pad.getBoundingClientRect();
          verify(b.width>0&&b.height>0,'Pad visible');
          const x=b.x+b.width*(.5+(Number(dirs.includes('d'))-Number(dirs.includes('a')))*.31);
          const y=b.y+b.height*(.5+(Number(dirs.includes('s'))-Number(dirs.includes('w')))*.31);
          await window.padAt(dirs?{x,y}:null);
        }
        async function tap(node){
          verify(!!node,'Button is present');
          if(!touch){node.click();return;}
          const box=node.getBoundingClientRect(),x=box.x+box.width/2,y=box.y+box.height/2;
          const top=document.elementFromPoint(x,y);
          verify(box.width&&box.height&&node.contains(top),'Button is obscured '+node.textContent+' by '+top?.outerHTML.slice(0,110));
          await window.tapAt({x,y});
        }
        const press=async k=>{
          if(!touch){key(k,true);key(k,false);return;}
          const n=nightChoices.findIndex((o,i)=>!o.disabled&&(k==='e'?['trailer','phone','kamar'].includes(o.id):k==='f'?!['trailer','phone','kamar'].includes(o.id):String(i+1)===k));
          verify(n>=0,'Action unavailable '+k);await tap(nightButtons[n]);
        };
        const log=name=>console.log('ROUTE '+player.character+' '+elapsed()+' s '+name);
        const nav=createGuideRoute(canWalk,(a,b)=>winterRoamers.detour(a,b));
        const moveTo=async(goal,radius,name)=>{
          nav.reset();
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
            await padMove(desired);
            await tickOnce(points.length>1&&Math.hypot(dx,dy)<12?.024:.066);
          }
          await padMove([]);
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
        await press('e');
        if(gully){
          verify($('#phone-dialog').open,'Phone opens');
          await tap($('#call-raven'));
        }
        await wait(()=>rewardedTasks.has('toilet'));log('First job completed');
        await moveTo(PLACES.find(p=>p.id===1),25,'Tree');
        await wait(()=>nightEvents.tree==='sparks');
        await press('f');await tickOnce();verify(rewardedTasks.has('tree'),'Tree saved');
        if(all){
          // Long route. Every event starts from its normal scheduler. Complete
          // all nine jobs before the final hand-in without setting any flags.
          const act=async id=>{
            const n=nightChoices.findIndex(o=>o.id===id&&!o.disabled);
            verify(n>=0&&n<=2,'Missing action '+id);
            await press(String(n+1));await tickOnce(.02);
          };
          const hold=async(k,until)=>{
            await padMove([k]);
            for(let i=0;i<240&&!until();i++)await tickOnce(.05);
            await padMove([]);await tickOnce(.02);verify(until(),'Indoor movement '+k);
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
        await press('f');await tickOnce();verify(hasExtinguisher,'Tool picked up');
        await wait(()=>grylaTaskActive(),160);
        await moveTo(roamingGryla(),24,'Grýla');
        await press('f');await wait(()=>extinguisherReturn==='gryla',3);
        await moveTo(extinguisherStand,19,'Hand-in');
        await press('f');await tickOnce();
        verify(!active&&lossDialog.open&&lossDialog.dataset.outcome==='win','Win');
        if(!realtime){draw=paint;drawSpeech=overlays;}
        return {role:player.character,frames,time:elapsed(),stars:starWalk.count,jobs:[...rewardedTasks],distance:Math.round(player.step)};
      },{all:mode.startsWith('all'),realtime,touch});
      assert.deepEqual(errors,[]);
      if(touch){
        assert.ok(events>0,'Expected touch events');
        run.touchEvents=events;
        events=0;
      }
      console.log('PASS',new Date().toISOString(),JSON.stringify(run));
      assert.equal(run.role,role);
      if(mode.startsWith('all'))assert.deepEqual(run.jobs,['toilet','tree','flag','snowballs','deer','craft','snowman','bear','gryla']);
      else assert.deepEqual(run.jobs,['toilet','tree','gryla']);
      assert.equal(run.stars,5);
      assert.ok(run.distance>1500);
      await choose('#game-loss-restart');
      assert.ok(await page.isVisible('#picker'));
    }
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
