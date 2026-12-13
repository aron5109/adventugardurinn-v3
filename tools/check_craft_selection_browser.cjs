// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'), {chromium}=require('playwright');
const {pathToFileURL}=require('node:url'), path=require('node:path');
const target=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
 const bp=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  for(const [name,touch] of [['Gully',false],['Raven',true]]){
   const page=await bp.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:850},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(7000);
   const use=el=>touch?el.tap():el.click();
   const sel=s=>page.locator(s);
   const tracked=()=>page.evaluate(()=>trackedTask);
   const mapOpen=()=>sel('#map-dialog').evaluate(el=>el.open);
   await page.goto((/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href)+'?debug=1');
   await use(sel('#begin')); if(touch)await use(sel('label[for=Raven]'));await use(sel('#confirm'));
   const initial=touch?'snowman':'toilet';
   await page.evaluate(touch=>{
     if(touch)startSnowman();else {toiletIncident.reset('gully');renderIncidentUI();}
     nightEvents.tick(18);renderTasks();
   },touch);
   await use(sel('#tasks-toggle'));await use(sel('[data-task="'+initial+'"] .select-task'));
   assert.equal(await tracked(),initial);
   assert.equal(await mapOpen(),false);
   await use(sel('#tasks-toggle'));
   if(touch)await use(sel('[data-task="tree"] p')); // tapping body, not map
   else {await sel('[data-task="tree"] .select-task').focus();await page.keyboard.press('Enter');}
   assert.equal(await tracked(),'tree');
   assert.equal(await mapOpen(),false);
   assert.equal(await sel('[data-task="tree"]').getAttribute('aria-current'),'true');
   assert.equal(await sel('[data-task="'+initial+'"]').getAttribute('aria-current'),null);
   assert.match(await sel('#tracked-task-label').textContent(),/Jólatréð/);
   await use(sel('#open-map'));
   assert.match(await sel('#map-task').textContent(),/Jólatréð|Slökkvitæki/);
   await use(sel('#map-dialog .close'));
   await use(sel('#tasks-toggle'));await use(sel('[data-task="tree"] [data-task-map]'));
   assert.equal(await mapOpen(),true);
   await use(sel('#map-dialog .close'));
   await use(sel('#open-settings'));await use(sel('#test-craft'));
   assert.equal(await page.evaluate(()=>craftHasOrnament()),false);
   await page.waitForFunction(()=>craftPhase==='lost');
   const start=await page.evaluate(()=>{
    const objective=mapObjectives().find(o=>o.id==='craft');
    const approaches=[];for(let i=0;i<8;i++){const a=i*Math.PI/4;approaches.push([craftTree.x+16*Math.cos(a),craftTree.y+16*Math.sin(a)]);}
    const point=approaches.find(([x,y])=>canWalk(x,y));
    return [objective.point===craftOrnament,canWalk(craftOrnament.x,craftOrnament.y),Boolean(point),
      taskDeadlines.get('craft'),point];
   });
   assert.deepEqual(start.slice(0,3),[true,true,true]);
   await use(sel('#tasks-toggle'));await use(sel('[data-task="craft"] .select-task'));
   assert.equal(await tracked(),'craft');
   const move=async(xy)=>page.evaluate(xy=>{Object.assign(player,{x:xy[0],y:xy[1]});Object.assign(camera,{x:xy[0],y:xy[1]});renderNightActions();draw();},xy);
   const pickup=await page.evaluate(()=>[craftOrnament.x,craftOrnament.y]);
   await move(pickup);
   if(process.env.CRAFT_SCREENSHOTS)await page.screenshot({path:'/tmp/craft-'+name+'.png'});
   const act=async(str)=>{const el=page.getByRole('button',{name:str,exact:true});await el.waitFor();if(touch)await use(el);else await page.keyboard.press('f');};
   await act('Taka upp jólaskrautið · F');
   assert.deepEqual(await page.evaluate(()=>[craftPhase,mapObjectives().find(o=>o.id==='craft').point===craftTree,taskDeadlines.get('craft')]),['carried',true,start[3]]);
   await move(start[4]);await act('Hengja skrautið aftur á tréð · F');
   assert.deepEqual(await page.evaluate(()=>[craftPhase,craftHasOrnament(),taskDeadlines.has('craft'),mapObjectives().some(o=>o.id==='craft'),rewardedTasks.has('craft')]),['done',true,false,false,true]);
   await use(sel('#open-settings'));await use(sel('#restart'));
   assert.deepEqual(await page.evaluate(()=>[craftPhase,craftHasOrnament(),rewardedTasks.has('craft')]),['waiting',true,false]);
   const scheduled=await page.evaluate(()=>{
    cancelAnimationFrame(animationId);clock=vaktStartsAt+11;Object.assign(player,{x:craftTree.x+24,y:craftTree.y+14});updateTaskStarts(0);
    const queued=taskQueue.has('craft')&&craftPhase==='waiting';
    clock=vaktStartsAt+70.99;releaseNextTask();
    const waits=craftPhase==='waiting';
    clock=vaktStartsAt+71;releaseNextTask();
    return [queued,waits,craftPhase];
   });
   assert.deepEqual(scheduled,[true,true,'wind']);
   assert.deepEqual(errors,[]);
   console.log('PASS '+name+': select cards, map, pickup/return, same deadline, reset, normal trigger');
   await page.close();
  }
 }finally{await bp.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
