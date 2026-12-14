// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const $ = selector => document.querySelector(selector);
const scene = $('#scene'), ctx = scene.getContext('2d', {alpha:false});
const characters = {
  gully: {name: 'Gully', pace: 3, maxEnergy: 60},
  raven: {name: 'Raven', pace: 4, maxEnergy: 80}
};
const speedPerPoint = 67 / 3; // Keep Gully's rested speed in map units per second.
const walkingEnergyPerSecond = .5;
const restingEnergyPerSecond = .28;
const startingEnergy = character=>Math.round(characters[character].maxEnergy*.70);
const energyMeter = $('#energy'), energyReadout = $('#energy-readout'), paceReadout = $('#speed-readout');
const player = {...WORLD.spawn, character:'gully', energy:startingEnergy('gully'), facing:'up', moving:false, step:0};
const titleScreen = $('#title-screen');
const characterScreen = $('#character-screen');
const selection = $('#selection');
const confirmChoice = $('#confirm');
const pickerOptions = Array.from(selection.elements.character);
const zoomInput = $('#zoom');
const baseScale = 1.42;
let targetScale = baseScale * zoomInput.valueAsNumber / 100;
const camera = {x:player.x, y:player.y, pitch:groundPitch, scale:targetScale, elevation:spriteElevation};
const lens=createParkCamera(camera);
const keys = new Set(), touches = new Map(), prints = [];
const scenery = [...PLACES.filter(place=>place.art&&place.id!==11&&place.id!==12&&place.id!==13), ...SCENERY, ...ARCHES, ...NIGHT_CHARACTERS.penParts, ...NIGHT_SCENERY.trees, ...NIGHT_SCENERY.speakers];
const blocked = PLACES.filter(place=>place.foot);
const directions = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
let animationId;
let active=false, lastTime=0, printDistance=0, clock=0, locationText='';
const images = {};
const music = $('#walk-music');
const stageChoir=NIGHT_CHARACTERS.createStageChoir();
const musicEnabled = $('#music-enabled');
const effectsEnabled=$('#effects-enabled');
const parkEffects=new Map(Array.from(document.querySelectorAll('audio[data-park-effect]'),el=>[el.dataset.parkEffect,{el,playing:null}]));
let effectsContext=null;
function unlockParkEffects(){
  if(!effectsEnabled.checked)return;
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  if(!AudioContextClass)return;
  try{
    if(!effectsContext)effectsContext=new AudioContextClass();
    effectsContext.resume().catch(()=>{});
    for(const item of parkEffects.values()){
      if(!item.load)item.load=fetch(item.el.src).then(response=>response.arrayBuffer())
        .then(bytes=>effectsContext.decodeAudioData(bytes)).then(buffer=>{item.buffer=buffer;}).catch(()=>{});
    }
  }catch{}
}
function stopParkEffect(name){
  const item=parkEffects.get(name);
  if(!item)return;
  if(item.playing){item.playing.stop();item.playing=null;}
  item.gain=null;item.volume=null;item.el.pause();
}
function stopParkEffects(){stopCues();for(const name of parkEffects.keys())stopParkEffect(name);}
function playParkEffect(name,volume=.67,loop=false){
  if(!effectsEnabled.checked||document.hidden)return;
  const item=parkEffects.get(name);
  if(!item)return;
  if(item.playing){item.playing.stop();item.playing=null;}
  if(item.buffer&&effectsContext?.state==='running'){
    const node=effectsContext.createBufferSource(),gain=effectsContext.createGain();
    gain.gain.value=volume;node.buffer=item.buffer;node.loop=loop;node.connect(gain).connect(effectsContext.destination);
    item.gain=gain.gain;item.volume=volume;item.playing=node;
    node.onended=()=>{node.disconnect();gain.disconnect();if(item.playing===node){item.playing=null;item.gain=null;}};node.start();
  }else{
    item.el.pause();item.el.volume=volume;item.el.loop=loop;item.el.currentTime=0;item.el.play().catch(()=>{});
  }
}
const firePlace=PLACES.find(p=>p.id===1);
function updateTreeFireEffect(){
  const item=parkEffects.get('tree-fire');
  const distance=Math.hypot(player.x-firePlace.x,player.y-firePlace.y);
  const volume=.82*Math.max(0,1-distance/140);
  if(!effectsEnabled.checked||nightEvents.tree!=='fire'||kamar.inside||hotdogShop.inside||volume<.025){
    if(item.playing||!item.el.paused)stopParkEffect('tree-fire');
    return;
  }
  if(!item.playing&&item.el.paused){playParkEffect('tree-fire',volume,true);return;}
  if(item.gain){
    if(Math.abs(volume-item.volume)>=.025){
      const now=effectsContext.currentTime;
      item.gain.cancelScheduledValues(now);item.gain.setTargetAtTime(volume,now,.055);item.volume=volume;
    }
  }else item.el.volume=volume;
}
effectsEnabled.addEventListener('change',()=>{if(effectsEnabled.checked)unlockParkEffects();else stopParkEffects();});

const loopStart = 45.38, loopEnd = 67.68;
let waitingForGesture = false;
music.volume = .4;

function canSeekMusicLoop() {
  if (!Number.isFinite(music.duration) || music.duration <= loopEnd) return false;
  for (let i = 0; i < music.seekable.length; i++) {
    if (music.seekable.start(i) <= loopStart && music.seekable.end(i) >= loopEnd) return true;
  }
  return false;
}
function ensureMusicLoop() {
  if (!active || document.hidden || !musicEnabled.checked) return;
  if (music.ended) {
    try { music.currentTime = canSeekMusicLoop() ? loopStart : 0; } catch {}
    syncMusic();
    return;
  }
  if (!music.paused && !music.seeking && music.currentTime >= loopEnd && canSeekMusicLoop()) {
    music.currentTime = loopStart + (music.currentTime - loopEnd) % (loopEnd - loopStart);
    if (music.paused) syncMusic();
  }
}
music.addEventListener('timeupdate', ensureMusicLoop);
music.addEventListener('ended', () => {
  if (!active || document.hidden || !musicEnabled.checked) return;
  try { music.currentTime = canSeekMusicLoop() ? loopStart : 0; } catch {}
  syncMusic();
});

function syncMusic() {
  waitingForGesture = false;
  if (!active || document.hidden || !musicEnabled.checked || document.querySelector('dialog[open]') || !taskList.hidden) {
    music.pause();
    return;
  }
  music.play().catch(error => {
    if (error.name === 'NotAllowedError') waitingForGesture = true;
  });
}
function unlockMusic() {
  if(active&&musicEnabled.checked)stageChoir.unlock();
  if (waitingForGesture) syncMusic();
}
document.addEventListener('pointerup', unlockMusic);
document.addEventListener('keydown', unlockMusic);
function updateMusicControl() {
  $('#title-sound').setAttribute('aria-pressed', String(musicEnabled.checked));
  $('#title-sound').disabled = musicEnabled.disabled;
  syncMusic();
}
musicEnabled.addEventListener('change', updateMusicControl);
$('#title-sound').addEventListener('click', () => {
  musicEnabled.checked = !musicEnabled.checked;
  updateMusicControl();
});
music.addEventListener('error', () => {
  musicEnabled.checked = false;
  musicEnabled.disabled = true;
  updateMusicControl();
  const status = $('#music-status');
  status.textContent = 'Ekki tókst að hlaða tónlistinni.';
  status.hidden = false;
});
const motionOK = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fireMotion = $('#fire-motion');
fireMotion.checked = motionOK;
const deerMotion = $('#deer-motion');
deerMotion.checked = motionOK;
function loadImage(url) {
  return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error(url));im.src=url;});
}
async function loadArt() {
  try {
    [images.ground,images.sprites,images.incident,images.shopExterior,images.shopInterior]=await Promise.all([loadImage('../assets/park/walk/grunnur.webp'),loadImage('../assets/park/walk/sprites.webp'),loadImage('../assets/park/walk/incident.webp'),loadImage('../assets/park/shop/exterior.webp'),loadImage('../assets/park/shop/interior.webp')]);
    confirmChoice.disabled = false;
    $('#load-status').textContent = '';
    if (legacyGully && !characterScreen.hidden) start('gully');
  } catch {
    $('#load-status').textContent='Leikmyndirnar hlóðust ekki. Opnaðu sjálfstæðu HTML-skrána eða sæktu alla leikjamöppuna.';
  }
}
function resize() {
  const box=scene.getBoundingClientRect();
  const unit=Math.max(1,Math.min(2.4,box.height/330,Math.max(1.16,box.width/720)));
  if(!box.width||!box.height)return;
  scene.width=Math.max(1,Math.round(box.width/unit));scene.height=Math.max(1,Math.round(box.height/unit));
  ctx.imageSmoothingEnabled=false;
  if(active&&!sodaCinema){
    hudClearance.invalidate();
    draw();drawSpeech();
  }
}
new ResizeObserver(resize).observe(scene);
function inside(x,y,polygon) {
  let yes=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const [ax,ay]=polygon[i],[bx,by]=polygon[j];
    if((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) yes=!yes;
  }
  return yes;
}
let winterDeer=null;
// Index the static geometry once. Each cell lists only the shapes
// that may touch it. The exact polygon, gate and ellipse tests still
// decide every collision. A moving gate never requires a grid rebuild.
function createWalkGrid(){
  const size=32,cols=Math.ceil(WORLD.width/size),rows=Math.ceil(WORLD.height/size);
  const cells=Array.from({length:rows*cols},()=>({border:false,park:false,pen:false,shop:false,
    polygons:[],feet:[]}));
  function mark(x0,y0,x1,y1,apply){
    const right=Math.min(cols-1,Math.floor(x1/size)),bottom=Math.min(rows-1,Math.floor(y1/size));
    for(let j=Math.max(0,Math.floor(y0/size));j<=bottom;j++)
      for(let i=Math.max(0,Math.floor(x0/size));i<=right;i++)apply(cells[j*cols+i]);
  }
  for(let i=0;i<PARK_BOUNDARY.length;i++){
    const [x,y]=PARK_BOUNDARY[i],[a,b]=PARK_BOUNDARY[(i+1)%PARK_BOUNDARY.length];
    mark(Math.min(a,x),Math.min(b,y),Math.max(a,x),Math.max(b,y),cell=>cell.border=true);
  }
  cells.forEach((cell,index)=>{
    if(!cell.border)cell.park=inside((index%cols+.5)*size,(Math.floor(index/cols)+.5)*size,PARK_BOUNDARY);
  });
  for(const poly of [RINK,...BUILDINGS]){
    const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);
    mark(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys),cell=>cell.polygons.push(poly));
  }
  for(const p of blocked){
    const w=p.foot[0]+1.4,h=p.foot[1]+1.4;
    mark(p.x-w,p.y-1-h,p.x+w,p.y-1+h,cell=>cell.feet.push(p));
  }
  const pen=NIGHT_CHARACTERS.bounds,door=HOTDOG_SHOP.door;
  mark(pen.minX-3,pen.minY-3,pen.maxX+3,pen.maxY+3,cell=>cell.pen=true);
  // Cover the full shop footprint (72 by 25 from its door) at any rotation.
  mark(door.x-80,door.y-80,door.x+80,door.y+80,cell=>cell.shop=true);
  return function walkable(x,y,closed){
    if(!(x>=0&&x<WORLD.width&&y>=0&&y<WORLD.height))return false;
    const cell=cells[Math.floor(y/size)*cols+Math.floor(x/size)];
    if(cell.border?!inside(x,y,PARK_BOUNDARY):!cell.park)return false;
    if(cell.pen&&NIGHT_CHARACTERS.blocksPen(x,y,closed))return false;
    if(cell.shop&&hotdogBlocksWorld(x,y,rotationRadians))return false;
    for(const poly of cell.polygons)if(inside(x,y,poly))return false;
    for(const p of cell.feet)if(((x-p.x)/(p.foot[0]+1.4))**2+((y-p.y+1)/(p.foot[1]+1.4))**2<1)return false;
    return true;
  };
}
const walkGrid=createWalkGrid();
function canWalk(x,y) {
  return walkGrid(x,y,winterDeer?.gateClosed);
}
const kamar = createNightKamar({canWalk});
const hotdogShop = createHotdogShop({canWalk, rotation:rotationRadians});
const shopCard = $('#shop-card'), shopAction = $('#shop-action');
let shopUIKey = '';
let needs = NIGHT_NEEDS.initial(), vaktStartsAt=0;
const needFeedback=NIGHT_NEEDS.createFeedback();
const reports=createReports(),starWalk=createStarWalk();
function resetNeedFeedback(){
  needFeedback.reset();reports.hide("need-notice");
  $('#need-notice').hidden=true;$('#need-notice').textContent='';
}
function renderNeedFeedback(){
  const entered=needFeedback.update(needs), character=characters[player.character].name;
  const notice=$('#need-notice');
  if(entered.length){
    const critical=entered.filter(e=>e.level===2);
    const items=critical.length?critical:entered;
    const text=items.map(({id,level})=>level===2?character+' '+NIGHT_NEEDS.readout[id].critical:NIGHT_NEEDS.readout[id].warning).join(' ');
    if(critical.length||notice.hidden||notice.dataset.level!=='critical'){
      notice.dataset.level=critical.length?'critical':'warning';
      reports.post('need-notice',critical.length?5:3.5,critical.length?4:3,text,'',
        ()=>items.some(({id,level})=>needFeedback.levels[id]>=level));
    }
  }

}
const nightEvents = NIGHT_EVENTS.create();
const treeSprayDuration=.85;
let treeSprayElapsed=null, sprayTarget=null, hasExtinguisher=false, extinguisherReturn=null;
// At the exposed end of the screen-right hut (Baksturskofinn).
const extinguisherStand={x:628,y:501,kind:'extinguisher-stand'};
const canReachExtinguisher=()=>Math.hypot(player.x-extinguisherStand.x,player.y-extinguisherStand.y)<=24;
const grylaQuestText='Sæktu slökkvitækið við Baksturskofann (2) og stöðvaðu Grýlu.';
let grylaReported=false, grylaResolved=false;
const roamingGryla=()=>winterRoamers.entities().find(e=>e.id==='gryla');
const grylaTaskActive=()=>grylaReported&&!roamingGryla()?.frozen;
const canStartGryla=()=>!winterStorm.active&&!kamar.inside&&!hotdogShop.inside&&!winterTrailer.locksPlayer;
function reportGryla(){
  if(grylaReported||roamingGryla()?.frozen)return false;
  grylaReported=true;
  return true;
}
const nearGryla=e=>e?.id==='gryla'&&!e.frozen&&Math.hypot(player.x-e.x,player.y-e.y)<=32;
function beginTreeSpray(target=null){
  if(!hasExtinguisher||extinguisherReturn||treeSprayElapsed!==null||kamar.inside||hotdogShop.inside)return false;
  if(target?!nearGryla(target):nightEvents.tree!=='fire'||!closeToPlace(1,31))return false;
  sprayTarget=target||PLACES.find(p=>p.id===1);
  treeSprayElapsed=0;clearMovement();player.moving=false;playParkEffect('extinguisher',.72);
  const [x,y]=project(player.x,player.y),[tx,ty]=project(sprayTarget.x,sprayTarget.y);
  player.facing=Math.abs(tx-x)>Math.abs(ty-y)*.6?(tx<x?'left':'right'):(ty<y?'up':'down');
  return true;
}
function updateTreeSpray(dt){
  if(treeSprayElapsed===null)return;
  treeSprayElapsed+=dt;
  if(treeSprayElapsed<treeSprayDuration)return;
  stopParkEffect('extinguisher');treeSprayElapsed=null;
  const target=sprayTarget;sprayTarget=null;
  if(target?.id==='gryla'){
    if(winterRoamers.freezeGryla()){
      extinguisherReturn='gryla';
      if(trackedTask==='gryla')setTrackedTask('returnTool');
      announceNight('Grýla fraus! Skilaðu slökkvitækinu við Baksturskofann.');
    }
  }else if(nightEvents.fixTree()==='fire'){
    extinguisherReturn='tree';
    reports.hide('task-intro');announceNight('Eldurinn er slökktur. Skilaðu slökkvitækinu við Baksturskofann.','urgent',()=>extinguisherReturn==='tree');
  }
}
// A quest can become eligible before it starts. Spacing uses active game time.
const minimumTaskGap=35, taskLeadIn=60, grylaAt=195;
const taskQueue=new Map(), introducedTasks=new Set();
let tasksHeldUntil=-Infinity;
function recordTaskStart(id,extra=0){
  taskQueue.delete(id);introducedTasks.add(id);
  tasksHeldUntil=Math.max(tasksHeldUntil,clock+minimumTaskGap+extra);
}
function queueTask(id,run,ready=()=>true,extra=0){
  if(!taskQueue.has(id)&&!introducedTasks.has(id))taskQueue.set(id,{run,ready,extra});
}
function releaseNextTask(){
  if(clock+1e-7<tasksHeldUntil)return;
  const gryla=taskQueue.get('gryla');
  const elapsed=clock-vaktStartsAt;
  // Keep the original Grýla slot rather than filling it with a delayed quest.
  if(elapsed>grylaAt-minimumTaskGap&&elapsed<grylaAt&&!introducedTasks.has('gryla')&&canStartGryla())return;
  const queue=gryla?.ready()?[['gryla',gryla],...Array.from(taskQueue).filter(([id])=>id!=='gryla')]:taskQueue;
  for(const [id,task] of queue){
    if(!task.ready())continue;
    taskQueue.delete(id);
    if(task.run()){
      recordTaskStart(id,task.extra);
      return;
    }
  }
}
function resetTaskPace(){
  taskQueue.clear();introducedTasks.clear();tasksHeldUntil=-Infinity;
  if(toiletIncident.phase!=='inactive')recordTaskStart('toilet');
}

// The flag can be down before the call; the job unlocks after the briefing.
const flagCallDuration=6.5,flagCallRing=2.86;
let incomingRingActive=false;
let flagCallElapsed=null;
const mayorCalling=()=>flagCallElapsed!==null&&flagCallElapsed<flagCallDuration;
const flagBriefed=()=>flagCallElapsed===flagCallDuration;
const toiletIncident = createToiletIncident({canWalk});
const winterStorm = WINTER_STORM.create();
const deerGate=NIGHT_CHARACTERS.penParts.find(p=>p.gate);
winterDeer=WINTER_DEER.create({animals:NIGHT_CHARACTERS.reindeer,gate:deerGate,canWalk});
let lightningCam=null;
function focusStrike(kind,target,strike){
  if(!motionOK||kamar.inside||hotdogShop.inside||winterTrailer.locksPlayer||
     snowballQuest.followCat||lightningCam||mayorCalling()||toiletIncident.phase==='calling'){
    strike();
    return;
  }
  // Suspend travel, but preserve held keys and fingers until the player releases them.
  player.moving=false;
  const end={x:target.x,y:target.y-(kind==='tree'?26:10)};
  lightningCam={kind,end,from:{x:camera.x,y:camera.y},strike,time:0,flash:0,
    pan:Math.hypot(camera.x-end.x,camera.y-end.y)<20?.12:.68,
    hold:kind==='tree'?1.7:1.95};
}
function updateLightningCam(dt){
  const shot=lightningCam;
  if(!shot)return;
  shot.time+=dt;
  const elapsed=shot.time-shot.pan, returning=elapsed-shot.hold;
  const t=Math.min(1,returning>0?returning/.55:shot.time/shot.pan);
  const f=t*t*(3-2*t);
  const start=returning>0?shot.end:shot.from, end=returning>0?player:shot.end;
  camera.x=start.x+(end.x-start.x)*f;
  camera.y=start.y+(end.y-start.y)*f;
  if(elapsed>=0&&shot.strike){
    shot.strike();
    shot.strike=null;
  }
  shot.flash=elapsed<0?0:Math.max(0,WINTER_DEER.strikeDuration-elapsed);
  if(returning>=.55){
    lightningCam=null;
    lens.cut(player,targetScale);
  }
}
function strikeDeerGate(){
  if(winterDeer.start(clock,!deerMotion.checked)){
    playParkEffect('lightning');
    announceNight('Elding í hreindýrahliðið! Farðu á stað 13 og lagaðu hliðið.');
  }
}
function showElement(node,visible){
  if(node.hidden===visible)node.hidden=!visible;
}
function renderDeerTask(){
  const panel=$('#deer-task'), shown=winterDeer.active;
  showElement(panel,shown);
  if(shown){
    const text=winterDeer.gateBroken?(winterDeer.flash>0?'⚡ Elding við hreindýrin · staður 13':'Hreindýrin sluppu · lagaðu hliðið á stað 13')
      :winterDeer.phase==='close'?'3/3 komin inn · lokaðu hreindýrahliðinu':'Hreindýr komin heim: '+winterDeer.count+'/3';
    if(panel.textContent!==text)panel.textContent=text;
  }
}
const winterBear=WINTER_BEAR.create();
let bearWaveFrom=-10,bearWaveGuests=[];
function bearGuests(){
  if(winterStorm.active||snowballQuest.followCat)return [];
  const guests=[...winterSnowball.kids.filter(k=>!snowballQuest.hideTarget||k.id!==snowballQuest.target),
    ...winterRoamers.entities().filter(e=>e.kind==='winter-guest'||e.id==='mayor'||e.character),
    {...craftChild,id:'craft-child'}];
  return guests.filter(g=>!g.scared&&!winterBear.hasGreeted(g));
}
const guestDistance=g=>Math.hypot(g.x-player.x,g.y-player.y);
function nearbyBearGuests(){return bearGuests().filter(g=>guestDistance(g)<66);}
function nextBearGuest(){
  return bearGuests().reduce((closest,g)=>!closest||guestDistance(g)<guestDistance(closest)?g:closest,null);
}
function renderBearTask(){
  const p=$('#bear-task'), phase=winterBear.phase;
  const count=winterBear.waves, goal=winterBear.waveGoal;
  const labels={
    reported:kamar.inside?'Ísbjörninn hangir á snaganum hægra megin. Klæddu þig í hann og veifaðu til '+goal+' gesta.'
      :'Ísbjörninn mætti ekki · sæktu búninginn á stað 10 og veifaðu til '+goal+' gesta.',
    performing:kamar.inside||hotdogShop.inside?'Farðu út og veifaðu til gesta ('+count+'/'+goal+').'
      :winterStorm.active?'Ísbjarnavakt í hléi á meðan garðurinn er lokaður ('+count+'/'+goal+').'
      :'Veifaðu til '+goal+' gesta í garðinum: '+count+'/'+goal,
    return:kamar.inside?goal+'/'+goal+' gestir glaðir · skilaðu búningnum á snagann.'
      :goal+'/'+goal+' gestir glaðir · skilaðu búningnum á stað 10.'
  };
  showElement(p,['reported','performing','return'].includes(phase));
  $('#test-bear').disabled=phase!=='waiting';
  if(p.hidden)return;
  const msg=labels[phase];
  if(msg&&p.textContent!==msg)p.textContent=msg;
}
const snowman={kind:'snowman',x:1115,y:1402};
const fallenCarrot={kind:'snowman-carrot',x:1108,y:1388};
let snowmanPhase='waiting';
const snowmanActive=()=>snowmanPhase==='lost'||snowmanPhase==='carried';
const snowmanObjective=()=>snowmanPhase==='lost'?fallenCarrot:snowman;
function startSnowman(){
  if(snowmanPhase!=='waiting')return false;
  snowmanPhase='lost';
  $('#test-snowman').disabled=true;
  return true;
}
function snowmanAction(){
  if(!snowmanActive()||Math.hypot(player.x-snowmanObjective().x,player.y-snowmanObjective().y)>14)return;
  if(snowmanPhase==='lost'){
    snowmanPhase='carried';
    announceNight('Gulrótin er fundin. Settu hana aftur á snjókarlinn.');
  }else{
    snowmanPhase='done';
    announceNight('Snjókarlinn er kominn með nefið aftur!');
  }
  renderTasks();
}
const craftTree={...PLACES.find(p=>p.id===11),art:null,kind:'craft-tree'};
const craftChild={kind:'craft-child',x:craftTree.x+32,y:craftTree.y-15};
const craftOrnament={kind:'craft-ornament',x:craftTree.x+52,y:craftTree.y+27};
const craftFlight=1.35;
let craftPhase='waiting',craftStarted=0;
const craftHasOrnament=()=>craftPhase==='waiting'||craftPhase==='done';
const craftActive=()=>!craftHasOrnament();
const craftObjective=()=>craftPhase==='carried'?craftTree:craftOrnament;
const craftReach=()=>craftPhase==='carried'?20:15;
const craftNearGoal=()=>Math.hypot(player.x-craftObjective().x,player.y-craftObjective().y)<=craftReach();
function startCraft(){
  if(craftPhase!=='waiting')return false;
  craftPhase='wind';craftStarted=clock;
  $('#test-craft').disabled=true;
  return true;
}
function craftAction(){
  if(!['lost','carried'].includes(craftPhase)||!craftNearGoal())return;
  if(craftPhase==='lost'){
    craftPhase='carried';
    announceNight('Jólaskrautið er fundið. Settu það aftur á litla tréð.');
  }else{
    craftPhase='done';
    announceNight('Jólaskrautið er aftur komið á tréð!');
  }
  renderTasks();
}
const winterSnowball = WINTER_SNOWBALL.create({canWalk});
const snowballQuest=SNOWBALL_QUEST.create();
const snowLeader=()=>winterSnowball.kids.find(k=>k.id===snowballQuest.target);
const yuleCat=()=>winterRoamers.entities().find(o=>o.id==='cat');
const winterTrailer = WINTER_TRAILER.create({canWalk});
const winterRoamers = createWinterRoamers({canWalk,project,drawPatrol:drawPerson});
const incidentCard = $('#incident-card'), incidentAction = $('#incident-action');
let incidentUIKey = '';

const labEnabled=new URLSearchParams(location.search).get('debug')==='1';
const manualJob=()=>player.character==='raven'&&introducedTasks.has('toilet')&&winterTrailer.phase!=='gone';
function renderIncidentUI() {
  if(manualJob()){
    const parked=winterTrailer.phase==='parked';
    const key='manual:'+parked;
    if(incidentUIKey===key)return;
    incidentUIKey=key;incidentCard.hidden=false;incidentCard.dataset.phase='manual';
    $('#incident-stage').textContent='Viðhald · staður 10';
    $('#incident-title .select-task').textContent=taskNames.toilet;
    $('#incident-description').textContent=parked?'Sæktu bílinn og kerruna sunnan við svellið.':'Raven sér um verkið. Hann skilar svo kerrunni.';
    incidentAction.textContent='Finna á korti';incidentAction.disabled=!parked;
    return;
  }
  const phase = toiletIncident.phase;
  const near = phase === 'reported' && toiletIncident.near(player);
  const indoors = kamar.inside || hotdogShop.inside;
  const key = phase + ':' + near + ':' + indoors;
  if (key === incidentUIKey) return;
  incidentUIKey = key;
  incidentCard.hidden = phase === 'inactive'||(phase==='complete'&&!labEnabled);
  incidentCard.dataset.phase = phase;
  if (phase === 'inactive') return;
  const copy = {
    reported: ['Verkefni · staður 10', 'Kamarinn við svellið', near&&!indoors
      ? 'Þú ert við dyrnar. Hringdu í Raven eftir aðstoð.'
      : 'Skautagestur: „Kamarinn er að fyllast!“ Farðu að stað 10 á kortinu.', near&&!indoors ? 'Hringja í Raven · E' : 'Finna á korti'],
    calling: ['Símtal', 'Hringt í Raven', 'Raven: „' + dialogue.raven.events[2] + '“ Ég sæki kerruna.', 'Símtal í gangi …'],
    enroute: ['Aðstoð á leiðinni', 'Raven er á leiðinni með kerruna', 'Raven: „' + dialogue.raven.events[0] + '“ Þú getur gengið áfram.', 'Sjá á korti'],
    working: ['Verk í vinnslu', 'Raven tæmir kamarinn', 'Kerran er komin að kantinum. Þú getur sinnt garðinum á meðan.', 'Sjá á korti'],
    complete: ['Verkefni lokið', 'Kamarinn er klár!', 'Raven: „' + dialogue.raven.events[4] + '“ Gestirnir geta notað kamarinn aftur.', 'Endurtaka verkefnið']
  }[phase];
  $('#incident-stage').textContent = copy[0];
  $('#incident-title .select-task').textContent = copy[1];
  $('#incident-description').textContent = copy[2];
  incidentAction.textContent = copy[3];
  incidentAction.disabled = phase === 'calling' || (phase==='complete'&&indoors);
  if (near&&!indoors) incidentAction.setAttribute('aria-keyshortcuts', 'E');
  else incidentAction.removeAttribute('aria-keyshortcuts');
}
const tasksToggle=$('#tasks-toggle'), taskList=$('#task-list'), taskIntro=$('#task-intro');
const taskRows=[...taskList.querySelectorAll('.quest-row[data-task]')];
const taskNames={storm:'Snjóbylur',toilet:'Kamarinn við svellið',deer:'Hreindýrahliðið',bear:'Ísbjarnavaktin',tree:'Jólatréð',gryla:'Stöðva Grýlu',returnTool:'Slökkvitækið',flag:'Fáninn',snowballs:'Snjóboltar á gesti',snowman:'Nef snjókarlsins',craft:'Fokið jólaskraut'};
const taskCopy={storm:'Garðurinn lokar í eina mínútu. Athugaðu hreindýrahliðið á stað 13.',toilet:'Kamarinn er að fyllast. Farðu að stað 10 og hringdu í Raven.',
  deer:'Elding í hliðið! Lagaðu það á stað 13 áður en þú leiðir hreindýrin heim.',
  bear:'Sæktu búninginn á stað 10, veifaðu til fimm gesta og skilaðu honum.',
  tree:'Það neistar í jólatrénu. Athugaðu ljósin á stað 1.',
  snowballs:'Krakkar kasta í gesti. Finndu foringjann við stað 12.',
  snowman:'Gulrótin datt af snjókarlinum. Taktu hana upp og settu nefið aftur á.',
  craft:'Eitt skrautið fauk af litla jólatrénu. Finndu það og hengdu það aftur á tréð.',
  gryla:grylaQuestText,
  returnTool:'Skilaðu tækinu við Baksturskofann (2) til að ljúka vaktinni.',
  flag:'Bæjarstjórinn bað þig að hífa fánann upp. Farðu á stað 14.'};
let activeTasks=new Set(), trackedTask=null;
const rewardedTasks=new Set();
const taskMinutes=id=>id==='gryla'||id==='returnTool'?15:5;
const deadlineEpsilon=1e-7;
const taskDeadlines=new Map();
const taskTimers=new Map([incidentCard,...taskRows].map(row=>{
  const timer=document.createElement('span');
  timer.className='quest-timer';
  timer.hidden=true;
  row.querySelector('h2').after(timer);
  return [row.dataset.task,timer];
}));
const nextTaskTimer=$('#next-task-timer');
function nextTaskDeadline(){
  return Math.min(Infinity,...taskDeadlines.values());
}
function taskTimeLabel(remaining){
  const whole=Math.max(0,Math.ceil(remaining-deadlineEpsilon));
  return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0');
}
function renderTaskDeadline(el,deadline,collapsed=false){
  const shown=Number.isFinite(deadline);
  showElement(el,shown);
  if(!shown)return;
  const remaining=deadline-clock, text=(collapsed?'Næst ':'')+taskTimeLabel(remaining);
  if(el.textContent!==text)el.textContent=text;
  const severity=remaining<=15?'critical':remaining<=60?'warning':'';
  if((el.dataset.deadlineLevel||'')!==severity)el.dataset.deadlineLevel=severity;
}
function updateTaskDeadlines(ids){
  // The hidden-tool return is a phase of Grýla's quest when that quest was already underway.
  const grylaDue=taskDeadlines.get('gryla');
  if(ids.has('returnTool')&&!taskDeadlines.has('returnTool')&&Number.isFinite(grylaDue))
    taskDeadlines.set('returnTool',grylaDue);
  for(const id of taskDeadlines.keys())if(!ids.has(id))taskDeadlines.delete(id);
  for(const id of ids)if(id!=='storm'&&!taskDeadlines.has(id))taskDeadlines.set(id,clock+taskMinutes(id)*60);
  for(const [id,timer] of taskTimers){
    const deadline=id==='storm'&&winterStorm.active?clock+winterStorm.remaining:taskDeadlines.get(id);
    renderTaskDeadline(timer,deadline);
  }
  renderTaskDeadline(nextTaskTimer,nextTaskDeadline(),true);
  let first=null;
  for(const [id,deadline] of taskDeadlines){
    if(clock>=deadline-deadlineEpsilon&&(!first||deadline<first[1]))first=[id,deadline];
  }
  return first?.[0]||null;
}
function awardResolvedTasks(){
  const resolved={
    toilet:toiletIncident.phase==='complete'||(player.character==='raven'&&winterTrailer.phase==='gone'),deer:winterDeer.phase==='done',bear:winterBear.phase==='done',
    tree:nightEvents.tree==='fixed'&&extinguisherReturn!=='tree',flag:nightEvents.flag==='restored',
    snowballs:snowballQuest.phase==='done',snowman:snowmanPhase==='done',craft:craftPhase==='done',gryla:grylaResolved
  };
  let changed=false;
  for(const [id,done] of Object.entries(resolved)){
    if(!done||rewardedTasks.has(id))continue;
    rewardedTasks.add(id);
    needs.stress=Math.max(0,needs.stress-25);
    if(id!=='gryla')playCue('job');
    announceNight(id==='flag'?'Fáninn er kominn upp! Bæjarstjórinn greiðir þér 1.500 kr.':'Lokið · '+taskNames[id]+'  ✓','success');
    changed=true;
  }
  if(changed)updateVitals();
}
function setTrackedTask(id){
  if(trackedTask===id)return;
  trackedTask=id;
  mapPins.label();
  for(const row of [incidentCard,...taskRows]){
    if(row.dataset.task===id)row.setAttribute('aria-current','true');
    else row.removeAttribute('aria-current');
  }
}
function setTaskList(open){
  taskList.hidden=!open;
  tasksToggle.setAttribute('aria-expanded',String(open));
  if(open){
    clearMovement();stopParkEffects();reports.hide('task-intro');
    taskList.scrollTop=0;
    taskList.focus({preventScroll:true});
  }else if(active)scene.focus({preventScroll:true});
  lastTime=0;syncMusic();
}
function renderTasks(){
  const flag=nightEvents.flag, tree=nightEvents.tree, phase=toiletIncident.phase;
  const ids=new Set();
  if(manualJob()||!['inactive','complete'].includes(phase))ids.add('toilet');
  if(winterStorm.active)ids.add('storm');
  if(winterDeer.active)ids.add('deer');
  if(snowballQuest.active)ids.add('snowballs');
  if(snowmanActive())ids.add('snowman');
  if(craftActive())ids.add('craft');
  if(['reported','performing','return'].includes(winterBear.phase))ids.add('bear');
  if(tree==='sparks'||tree==='fire'||extinguisherReturn==='tree')ids.add('tree');
  if(extinguisherReturn==='gryla')ids.add('returnTool');
  if(grylaTaskActive())ids.add('gryla');
  if(flagBriefed()&&(flag==='down'||flag==='hoisting'))ids.add('flag');
  const expired=updateTaskDeadlines(ids);
  awardResolvedTasks();
  if(expired&&active){
    const name=expired==='returnTool'?taskNames.gryla:taskNames[expired];
    loseGame({title:'Tíminn er útrunninn',message:'Þú náðir ekki að klára „'+name+'“ á '+taskMinutes(expired)+' mínútum.'});
    return;
  }
  let removedFocusedTask=false;
  for(const row of taskRows){
    const show=ids.has(row.dataset.task);
    if(!show&&!row.hidden&&row.contains(document.activeElement))removedFocusedTask=true;
    if(row.hidden===show)row.hidden=!show;
  }
  const msg=(sel,value)=>{const el=$(sel);if(el.textContent!==value)el.textContent=value;};
  if(ids.has('storm'))msg('#storm-task',winterDeer.phase==='done'?'Gestirnir snúa aftur þegar bylnum slotar.':'Garðurinn er lokaður gestum. Athugaðu hreindýrahliðið á stað 13.');
  if(ids.has('snowballs'))msg('#snowballs-task',snowballQuest.phase==='leader'?'Finndu foringjann við stað 12 og biddu krakkana að hætta.':snowballQuest.laughing?'Krakkarnir hlæja.':'cat'===snowballQuest.phase?'Finndu Jólaköttinn. Hann er merktur á kortinu.':'Myndavélin fylgir Jólakettinum.');
  if(ids.has('snowman'))msg('#snowman-task',snowmanPhase==='lost'?'Gulrótin liggur í snjónum hjá snjókarlinum.':'Gulrótin er fundin. Settu nefið aftur á snjókarlinn.');
  if(ids.has('craft'))msg('#craft-task',craftPhase==='wind'?'Vindhviða feykti skrautinu af trénu!':craftPhase==='lost'?'Taktu upp rauðu stjörnuna í snjónum.':'Hengdu skrautið aftur á litla tréð við stað 11.');
  if(ids.has('tree')){
    const message=extinguisherReturn==='tree'?'Eldurinn er slökktur. Skilaðu slökkvitækinu við Baksturskofann (2).'
      :tree==='fire'?(extinguisherReturn?'Skilaðu slökkvitækinu við Baksturskofann (2) áður en þú notar það aftur.'
        :hasExtinguisher?'Það kviknaði í trénu. Notaðu slökkvitækið á stað 1.':'Það kviknaði í trénu! Sæktu slökkvitækið við enda Baksturskofans (2).')
        :'Það neistar í trénu. Slökktu á jólaljósunum á stað 1.';
    msg('#tree-task',message);
    const mapButton=$('[data-task="tree"] [data-task-map]');
    const mapLabel='Finna á korti · '+((extinguisherReturn==='tree'||tree==='fire'&&(!hasExtinguisher||extinguisherReturn))?'2':'1');
    if(mapButton.textContent!==mapLabel)mapButton.textContent=mapLabel;
  }
  if(ids.has('flag'))msg('#flag-task',flag==='hoisting'?'Fáninn er á leiðinni upp.':'Fáninn féll niður. Hífðu hann upp á stað 14.');
  const added=[...ids].filter(id=>!activeTasks.has(id));
  activeTasks=ids;
  if(trackedTask&&!ids.has(trackedTask))setTrackedTask(null);
  // Follow actionable jobs ahead of weather and work that is already underway.
  const needsGuide=id=>!(id==='toilet'&&!manualJob()&&phase!=='reported')&&
    id!=='storm'&&!(id==='bear'&&winterBear.phase==='performing'&&winterStorm.active);
  if(ids.size&&(!trackedTask||!needsGuide(trackedTask))) {
    const next=[...ids].sort((a,b)=>(taskDeadlines.get(a)??Infinity)-(taskDeadlines.get(b)??Infinity))
      .find(needsGuide);
    if(next||!trackedTask)setTrackedTask(next||null);
  }
  if(ids.has('gryla'))msg('[data-task="gryla"] p',hasExtinguisher&&!extinguisherReturn?
    'Finndu Grýlu og notaðu slökkvitækið.':grylaQuestText);
  if(ids.has('returnTool'))msg('[data-task="returnTool"] p',taskCopy.returnTool);
  showElement(tasksToggle,!!ids.size||labEnabled&&phase==='complete');
  msg('#tasks-count',String(ids.size));
  showElement($('#tasks-count'),!!ids.size);
  if(tasksToggle.hidden&&!taskList.hidden)setTaskList(false);
  if(removedFocusedTask&&active)(tasksToggle.hidden?scene:tasksToggle).focus({preventScroll:true});
  if(added.length&&taskList.hidden){
    if(added.includes('toilet'))renderIncidentUI();
    msg('#task-intro-title',added.length===1?'Nýtt verkefni: '+taskNames[added[0]]:'Ný verkefni');
    msg('#task-intro-copy',added.length===1?(added[0]==='toilet'&&manualJob()?'Sæktu kerruna sunnan við svellið og tæmdu kamarinn.':taskCopy[added[0]]):added.map(id=>taskNames[id]).join(' · '));
    if(!reports.urgent())reports.hide('night-alert');
    reports.post('task-intro',4,5,$('#task-intro-title').textContent+'. '+$('#task-intro-copy').textContent,'',
      ()=>added.some(id=>activeTasks.has(id)));
  }
  reports.present(0);
  if(grylaResolved&&active){
    finishGame({title:'Þú vannst!',message:characters[player.character].name+' stöðvaði Grýlu og bjargaði Aðventugarðinum.',won:true});
    return;
  }
}
tasksToggle.addEventListener('click',()=>setTaskList(taskList.hidden));
$('#close-book').addEventListener('click',()=>setTaskList(false));
for(const row of [incidentCard,...taskRows]){
  const heading=row.querySelector('h2');
  const select=document.createElement('button');
  select.type='button';select.className='select-task';select.textContent=heading.textContent;
  heading.replaceChildren(select);
  row.addEventListener('click',event=>{
    // The map/incident buttons keep their own action. The rest of the card tracks it directly.
    if(event.target.closest('button:not(.select-task)')||!activeTasks.has(row.dataset.task))return;
    clearMovement();mapPins.clear();setTrackedTask(row.dataset.task);setTaskList(false);
    scene.focus({preventScroll:true});draw();
  });
}
taskList.querySelectorAll('[data-task-map]').forEach(btn=>btn.addEventListener('click',()=>openPanel($('#map-dialog'),btn.closest('[data-task]').dataset.task)));
function openPhone() {
  if (mayorCalling()||snowballQuest.followCat||!active || kamar.inside || hotdogShop.inside || document.querySelector('dialog[open]') || toiletIncident.phase !== 'reported' || !toiletIncident.near(player)) return;
  openPanel($('#phone-dialog'));
  $('#call-raven').focus();
}
function updateIncident(dt) {
  for (const event of toiletIncident.update(dt)) {
    if (event.type === 'dispatched') {
      winterTrailer.dispatch();
      clearMovement();
      sayLine(dialogue.gully.events[6]);
    } else if (event.type === 'complete') {
      winterTrailer.finishWork();
      sayLine(dialogue.gully.events[7]);
    }
  }
  renderIncidentUI();
  renderCallOverlay();
}
function renderCallOverlay(){
  const overlay=$('#call-overlay'), incoming=mayorCalling(), calling=incoming||toiletIncident.phase==='calling';
  const willRing=incoming&&flagCallElapsed<flagCallRing;
  if(willRing!==incomingRingActive){
    incomingRingActive=willRing;
    if(willRing)playParkEffect('mayor-ring',.55);
    else stopParkEffect('mayor-ring');
  }
  if (overlay.hidden===calling) overlay.hidden=!calling;
  if (!calling) return;
  reports.present(0);
  if(incoming&&overlay.dataset.incoming!=='mayor')overlay.dataset.incoming='mayor';
  if(!incoming&&overlay.dataset.incoming)delete overlay.dataset.incoming;
  showElement($('#call-overlay img'),!incoming);
  showElement($('#call-mayor-icon'),incoming);
  const name=incoming?'Bæjarstjórinn':'Raven',phone='Sími '+characters[player.character].name;
  if($('#call-name').textContent!==name)$('#call-name').textContent=name;
  if(overlay.getAttribute('aria-label')!==phone)overlay.setAttribute('aria-label',phone);
  const elapsed=incoming?flagCallElapsed:toiletIncident.elapsed;
  const ringing=elapsed<(incoming?flagCallRing:TOILET_TASK.phoneDrawDuration);
  const direction=incoming?(ringing?'Símtal berst':'Símtal í gangi'):'Úthringing · Gully';
  const directionLabel=$('#call-direction');
  if(directionLabel.textContent!==direction)directionLabel.textContent=direction;
  if(overlay.dataset.ringing!==String(ringing))overlay.dataset.ringing=String(ringing);
  const label=incoming?(elapsed<flagCallRing?'Hringir í '+characters[player.character].name+' …':
    '„Fáninn er dottinn niður! Geturðu híft hann upp?“'):
    elapsed<TOILET_TASK.phoneDrawDuration?'Hringir …':
    elapsed<TOILET_TASK.callDuration-TOILET_TASK.phonePocketDuration?'Raven svarar':'Símtali lýkur';
  if ($('#call-phase').textContent!==label) $('#call-phase').textContent=label;
  const duration=incoming?flagCallDuration:TOILET_TASK.callDuration;
  if($('#call-progress').max!==duration)$('#call-progress').max=duration;
  $('#call-progress').value=elapsed;
}
function renderStorm(){
  const panel=$('#storm-banner'), remaining=Math.ceil(winterStorm.remaining);
  if(panel.hidden===winterStorm.active)panel.hidden=!winterStorm.active;
  if(!winterStorm.active)return;
  const count=Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
  if($('#storm-remaining').textContent!==count)$('#storm-remaining').textContent=count;
}
function startNaturalStorm(cinematic=false){
  if(!winterStorm.maybeStart(true))return false;
  $('#test-storm').disabled=true;
  if(cinematic)focusStrike('deer',deerGate,strikeDeerGate);
  else strikeDeerGate();
  renderStorm();renderDeerTask();
  return true;
}
function updateStorm(dt,paced=false){
  const approaching=!kamar.inside&&!hotdogShop.inside&&!winterTrailer.playerHidden&&
    WINTER_STORM.nearPen(player,NIGHT_CHARACTERS.bounds);
  const automaticAt=vaktStartsAt+taskLeadIn+95;
  if(paced&&(approaching||clock>=automaticAt)){
    const readyAt=Math.min(clock+taskLeadIn,automaticAt);
    queueTask('deer',()=>startNaturalStorm(true),()=>clock+1e-7>=readyAt&&
      !kamar.inside&&!hotdogShop.inside&&!winterTrailer.locksPlayer);
  }
  if(!paced&&approaching&&startNaturalStorm())return;
  if(winterStorm.update(dt)){
    $('#test-storm').disabled=false;
    announceNight('Bylnum slotaði. Garðurinn er opinn aftur!','weather');
  }
  renderStorm();
}
function clearMovement(){keys.clear();touches.clear();paintPad();player.moving=false;hotdogShop.position.moving=false;kamar.position.moving=false;}
function walkingPace() {
  const {pace, maxEnergy} = characters[player.character];
  const halfEnergy = maxEnergy / 2;
  const fatigue = Math.max(0, (halfEnergy - player.energy) / halfEnergy);
  return pace * (1 - .2 * fatigue) * winterSnowball.pace(player) * needFeedback.pace();
}
function updateVitals() {
  const {maxEnergy} = characters[player.character];
  const energy = Math.round(player.energy);
  if (energyMeter.max !== maxEnergy || energyMeter.value !== energy) {
    energyMeter.max = maxEnergy;
    energyMeter.value = energy;
    energyMeter.setAttribute('aria-valuetext', energy + ' af ' + maxEnergy);
    energyReadout.textContent = energy + '/' + maxEnergy;
  }
  renderNeedFeedback();
  for(const id of NIGHT_NEEDS.names){
    const meter=$('#'+id), value=Math.round(needs[id]), label=value+'%', level=needFeedback.levels[id];
    const text=level===2?label+', brýnt':level===1?label+', hátt':label;
    const row=meter.parentElement, severity=level===2?'critical':level===1?'warning':'';
    if((row.dataset.needLevel||'')!==severity){
      row.dataset.needLevel=severity;
      row.querySelector('.need-indicator').textContent=level===2?'Brýnt':level===1?'Hátt':'';
    }
    if(meter.value!==value){meter.value=value;meter.previousElementSibling.textContent=label;}
    if(meter.getAttribute('aria-valuetext')!==text)meter.setAttribute('aria-valuetext',text);
  }
  const remaining=Math.ceil(winterSnowball.remaining(player)), effect=$('#snowball-effect');
  if(effect.hidden===Boolean(remaining))effect.hidden=!remaining;
  if(remaining&&$('#snowball-countdown').textContent!==remaining+' s')$('#snowball-countdown').textContent=remaining+' s';
  const roundedPace = Math.round(walkingPace() * 10) / 10;
  const pace = String(roundedPace).replace('.', ',') + '/5';
  if (paceReadout.textContent !== pace) paceReadout.textContent = pace;
}

const localActions=$('#night-actions');
const nightButtons=['#night-primary','#night-secondary','#night-third'].map($);
const closeToPlace=(id,radius)=>{const p=PLACES.find(place=>place.id===id);return Math.hypot(player.x-p.x,player.y-p.y)<=radius;};
// An optional discovery, never an assigned task or a shop menu item.
const sodaFridge=Object.freeze({x:80,y:43,radius:9});
let sodaState='sealed', sodaCinema=null;
const lossDialog=$('#game-loss'), lossTitle=$('#game-loss-title'), lossText=$('#game-loss-text');
const lossJail=$('#game-loss-jail'), lossRestart=$('#game-loss-restart');
const policeCaption=$('#police-caption');
const officerArt=$('#police-officer-art').cloneNode(true);
officerArt.setAttribute('xmlns','http://www.w3.org/2000/svg');
const policeSprites={car:$('#police-car-art'),officer:new Image()};
policeSprites.officer.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(officerArt));
const policeCarSprite=(()=>{
  if(typeof Image!=='function')return null;
  const img=new Image();img.decoding='async';img.src='../assets/park/police/police_car.png';
  return img;
})();
const policeOfficerSprite=(()=>{
  if(typeof Image!=='function')return null;
  const img=new Image();img.decoding='async';img.src='../assets/park/police/police_officer.png';
  return img;
})();
const extinguisherSprite=(()=>{
  if(typeof Image!=='function')return null;
  const img=new Image();img.decoding='async';img.src='../assets/park/props/extinguisher.png';
  return img;
})();
function stopSodaCinema(){
  stopParkEffect('siren');sodaCinema=null;
  delete $('#play').dataset.cinema;
  $('#hud').inert=false;
  policeCaption.hidden=true;
}
function resetSodaSecret(){
  sodaState='sealed';stopSodaCinema();
  if(lossDialog.open)lossDialog.close();
}
function loseGame(details){
  return finishGame(typeof details==='string'?{message:details}:details);
}
function finishGame({title='Leiknum er lokið',message,jail=false,won=false}){
  if(!active||lossDialog.open)return false;
  clearMovement();setTaskList(false);
  const otherDialog=document.querySelector('dialog[open]');
  if(otherDialog)otherDialog.close();
  stopSodaCinema();stopParkEffects();
  lossJail.toggleAttribute('hidden',!jail);
  lossDialog.dataset.outcome=won?'win':'loss';
  lossTitle.textContent=title;lossText.textContent=message;
  $('#result-time').textContent=taskTimeLabel(Math.floor(clock-vaktStartsAt));
  $('#result-jobs').textContent=String(rewardedTasks.size);
  $('#result-stars').textContent=starWalk.count+'/5';
  const record=won&&!labEnabled?shiftRecord(player.character,rewardedTasks.size,starWalk.count,Math.floor(clock-vaktStartsAt)):null;
  const best=$('#best-shift');
  best.hidden=!record;
  if(record)best.textContent=record.improved?'Nýtt met · '+characters[player.character].name:
    'Besta vakt · '+characters[player.character].name+
    '  /  '+record.jobs+' verkefni  /  '+record.stars+' ★  /  '+taskTimeLabel(record.seconds);
  const stars=$('#end-stars');
  stars.hidden=!won;
  if(won){
    const brush=stars.getContext('2d');brush.clearRect(0,0,stars.width,stars.height);
    for(let i=0;i<5;i++){
      brush.globalAlpha=i<starWalk.count?1:.26;starSprite(brush,14+32*i,i===2?13:i%2?17:21,2);
    }
    brush.globalAlpha=1;
  }
  reports.reset();lossDialog.showModal();
  if(won)playCue('all');
  active=false;cancelAnimationFrame(animationId);
  stageChoir.update({paused:true});syncMusic();
  lossRestart.focus({preventScroll:true});
  return true;
}
function beginSodaCinema(){
  if(!active||sodaCinema||sodaState!=='open'||!nearSodaFridge())return false;
  sodaState='stolen';stopParkEffect('tree-fire');stopParkEffect('shovel');
  sodaCinema={elapsed:0,phase:null};
  clearMovement();setTaskList(false);
  $('#play').dataset.cinema='police';$('#hud').inert=true;
  policeCaption.textContent='Lögreglubíll nálgast Pylsubarinn.';
  policeCaption.hidden=false;policeCaption.focus({preventScroll:true});
  stageChoir.update({paused:true});
  return true;
}
const policeLerp=(a,b,t)=>a+(b-a)*t;
function drawSodaCinema(dt){
  if(!document.hidden)sodaCinema.elapsed+=dt;
  const t=sodaCinema.elapsed;
  const phase=t<1.45?'arrive':t<3?'approach':t<4.8?'escort':t<5.35?'board':t<7.2?'depart':'finish';
  if(phase!==sodaCinema.phase){
    sodaCinema.phase=phase;
    policeCaption.dataset.phase=phase;
    if(phase==='arrive')playParkEffect('siren',.56);
    else if(phase==='depart')playParkEffect('siren',.43);
    else if(phase==='approach'||phase==='finish')stopParkEffect('siren');
    const captions={approach:'Lögregluþjónn gengur að Pylsubarnum.',escort:'Lögregluþjónn fylgir '+characters[player.character].name+' út í bíl.',board:'Þau fara inn í bílinn.',depart:'Lögreglubíllinn ekur af stað.'};
    if(captions[phase])policeCaption.textContent=captions[phase];
  }

  // Frame the real cart on the existing map, independent of the player's zoom.
  const door=HOTDOG_SHOP.door, narrow=scene.width<430;
  const scale=Math.min(1.68,Math.max(.96,scene.width/335));
  const shift=(narrow?scene.width*.13:scene.width*.15)/scale;
  const depthShift=22;
  Object.assign(camera,{x:door.x+shift*rotationCos+depthShift*rotationSin,y:door.y-shift*rotationSin+depthShift*rotationCos,scale});
  const [ox,oy]=project(0,0);
  ctx.fillStyle='#98b2cd';ctx.fillRect(0,0,scene.width,scene.height);
  ctx.save();ctx.transform(rotationCos*scale,rotationSin*camera.pitch*scale,-rotationSin*scale,rotationCos*camera.pitch*scale,ox,oy);
  ctx.drawImage(images.ground,0,0,WORLD.width,WORLD.height);ctx.restore();
  // Match the regular landscape; put cinematic actors in front of the cart.
  for(const o of scenery){
    if(Math.hypot(o.x-door.x,o.y-door.y)>310)continue;
    if(o.kind==='arch')drawArch(o);
    else if(o.kind==='night-rink-speaker')NIGHT_SCENERY.drawSpeaker(ctx,o,project,scale,camera.elevation);
    else if(o.kind==='night-pen')NIGHT_CHARACTERS.drawPenPart(ctx,o,project,scale,winterDeer.phase);
    else drawObject(o);
  }

  const [doorX,doorY]=project(door.x,door.y);
  const width=Math.round(98*scale),height=Math.round(width*48/104);
  const parkX=scene.width*(narrow?.72:.66), carY=doorY+36*scale;
  const ease=f=>f*f*(3-2*f), frac=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)));
  const arrival=ease(frac(0,1.45)), departure=ease(frac(5.35,7.2));
  const carX=phase==='depart'||phase==='finish'?policeLerp(parkX,-width,departure):policeLerp(scene.width+width,parkX,arrival);
  const left=Math.round(carX-width/2), top=Math.round(carY-height);
  const car=(policeCarSprite&&policeCarSprite.complete&&policeCarSprite.naturalWidth)?policeCarSprite:policeSprites.car;
  const officer=(policeOfficerSprite&&policeOfficerSprite.complete&&policeOfficerSprite.naturalWidth)?policeOfficerSprite:policeSprites.officer;
  shadow(carX,carY-2*scale,width*.44,Math.max(3,height*.11),.28);
  if(car.complete&&car.naturalWidth){
    ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(car,left,top,width,height);
    ctx.restore();
  }
  if(motionOK&&Math.floor(t*4)%2===0){
    // Two soft, localized blue pulses per second; no full-screen flash.
    const x=left+Math.floor(width*.58), y=top+Math.floor(height*.11);
    ctx.fillStyle='#49beff3d';ctx.fillRect(x-7*scale,y-4*scale,14*scale,9*scale);
    ctx.fillStyle='#70d4ff';ctx.fillRect(x-7*scale,y,3*scale,2*scale);ctx.fillRect(x+4*scale,y,3*scale,2*scale);
  }

  const officerDoorX=doorX+10*scale, officerDoorY=doorY+8*scale;
  const boardX=parkX-width*.11,boardY=carY+3*scale;
  if(['approach','escort','board'].includes(phase)){
    const walk=phase==='approach'?frac(1.45,3):1-frac(3,4.8);
    const oxp=policeLerp(boardX,officerDoorX,walk),oyp=policeLerp(boardY,officerDoorY,walk);
    const walking=phase!=='board', capAlpha=phase==='board'?1-frac(5.03,5.30):1;
    const isPng=officer===policeOfficerSprite;
    const h=Math.round((isPng?37:34)*scale), w=Math.round(h*(isPng?200/300:35/54));
    const step=motionOK&&walking?Math.sin(t*24)*.85*scale:0;
    shadow(oxp,oyp,w*.45,Math.max(2,h*.065),.23*capAlpha);
    ctx.save();ctx.globalAlpha=capAlpha;
    if(officer.complete&&officer.naturalWidth){
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      ctx.translate(Math.round(oxp),Math.round(oyp+step));
      if(isPng&&phase==='approach')ctx.scale(-1,1);
      ctx.drawImage(officer,Math.round(-w/2),Math.round(-h*(isPng?290/300:1)),w,h);
    }
    ctx.restore();
  }
  if(phase==='escort'||phase==='board'){
    const progress=frac(3,4.94), playerX=policeLerp(doorX-7*scale,boardX+20*scale,progress);
    const playerY=policeLerp(doorY+2*scale,boardY+2*scale,progress);
    const h=Math.round(36*scale),w=Math.round(h*2/3), frame=phase==='escort'&&motionOK?Math.floor(t*8)%4:1;
    const boarding=frac(4.92,5.16);
    if(boarding<1){
      shadow(playerX,playerY,w*.38,Math.max(2,h*.067),.23*(1-boarding));
      ctx.save();ctx.globalAlpha=1-boarding;
      drawSprite(player.character+'_walk_right'+frame,Math.round(playerX-w/2),Math.round(playerY-h*352/384),w,h);
      ctx.restore();
    }
  }

  if(phase==='finish'){
    loseGame({message:characters[player.character].name+' endaði í fangelsi fyrir að stela gosi.',jail:true});
  }
}
lossDialog.addEventListener('cancel',event=>event.preventDefault());
lossRestart.addEventListener('click',()=>{
  if(!lossDialog.open)return;
  stopCues();lossDialog.close();
  scene.hidden=true;$('#hud').hidden=true;
  music.currentTime=0;showPicker();
});
function nearSodaFridge(){
  const p=hotdogShop.position;
  return hotdogShop.inside&&!hotdogShop.eating&&Math.hypot(p.x-sodaFridge.x,p.y-sodaFridge.y)<=sodaFridge.radius;
}
function sodaChoice(){
  if(!nearSodaFridge())return null;
  if(sodaState==='sealed')return {id:'open-fridge',text:'Opna goskælinn · F',run:()=>{if(nearSodaFridge()&&sodaState==='sealed')sodaState='open';}};
  if(sodaState==='open')return {id:'take-soda',text:'Stela gosi · F',run:()=>{beginSodaCinema();}};
  return null;
}
const throwBonus=createThrowBonus();
let nightChoices=[];
function renderNightActions(){
  throwBonus.render();
  const options=[];
  const questCanSpeak=!winterStorm.active&&!snowballQuest.followCat&&!winterTrailer.locksPlayer&&!kamar.inside&&!hotdogShop.inside&&toiletIncident.phase!=='calling';
  if(questCanSpeak&&snowmanActive()&&Math.hypot(player.x-snowmanObjective().x,player.y-snowmanObjective().y)<=14){
    options.push({id:'snowman',text:snowmanPhase==='lost'?'Tína upp gulrótina · F':'Setja nefið aftur á · F',run:snowmanAction});
  }
  if(questCanSpeak&&['lost','carried'].includes(craftPhase)&&craftNearGoal()){
    options.push({id:'craft',text:craftPhase==='lost'?'Taka upp jólaskrautið · F':'Hengja skrautið aftur á tréð · F',run:craftAction});
  }
  const questPerson=snowballQuest.phase==='leader'?snowLeader():snowballQuest.phase==='cat'?yuleCat():null;
  if(questCanSpeak&&questPerson&&Math.hypot(player.x-questPerson.x,player.y-questPerson.y)<=32){
    options.push({id:'snowballs',text:snowballQuest.phase==='leader'?'Biðja krakkana að hætta · F':'Tala við Jólaköttinn · F',run:()=>{
      if(snowballQuest.phase==='leader')snowballQuest.askLeader();
      else if(snowballQuest.askCat()){clearMovement();setTaskList(false);speech='';}
      renderTasks();
    }});
  }
  if(!kamar.inside&&!hotdogShop.inside&&toiletIncident.phase!=='calling'){
    if(!winterTrailer.locksPlayer){
      const deerChoice=winterDeer.choice(player);
      if(deerChoice)options.push({...deerChoice,id:'deer',run:()=>{const notice=deerChoice.run?.();if(notice)announceNight(notice);}});
    }
    if(!winterTrailer.locksPlayer&&canReachExtinguisher()){
      if(hasExtinguisher&&extinguisherReturn)options.unshift({id:'return-extinguisher',text:extinguisherReturn==='gryla'?'Skila tækinu og ljúka vakt · F':'Skila slökkvitækinu · F',run:()=>{
        if(!hasExtinguisher||!extinguisherReturn||!canReachExtinguisher())return;
        grylaResolved=extinguisherReturn==='gryla';
        hasExtinguisher=false;extinguisherReturn=null;
        announceNight('Slökkvitækið er aftur komið á sinn stað.');
        renderTasks();
      }});
      else if(!hasExtinguisher)options.unshift({id:'extinguisher',text:'Taka slökkvitæki · F',run:()=>{
        if(hasExtinguisher||!canReachExtinguisher())return;
        hasExtinguisher=true;announceNight('Slökkvitækið er komið með þér.');
      }});
    }
    if(closeToPlace(1,31)&&(nightEvents.tree==='sparks'||nightEvents.tree==='fire')){
      const fire=nightEvents.tree==='fire';
      options.unshift({id:'tree',text:treeSprayElapsed!==null?'Slökkvitæki í notkun …':fire?(extinguisherReturn?'Skila slökkvitækinu fyrst · F':hasExtinguisher?'Nota slökkvitæki · F':'Sækja slökkvitæki við Baksturskofann · F'):'Slökkva á jólaljósunum · F',
        disabled:treeSprayElapsed!==null,run:()=>{
          if(fire&&(!hasExtinguisher||extinguisherReturn))openPanel($('#map-dialog'),'tree');
          else if(fire)beginTreeSpray();
          else if(nightEvents.fixTree())announceNight('Slökkt á ljósunum. Tréð er öruggt.');
        }});
    }else if(!winterStorm.active&&!winterTrailer.locksPlayer&&hasExtinguisher&&!extinguisherReturn){
      const gryla=winterRoamers.entities().find(nearGryla);
      if(gryla&&grylaReported)options.unshift({id:'freeze-gryla',text:treeSprayElapsed!==null?'Slökkvitæki í notkun …':'Reyna að stöðva Grýlu · F',
        disabled:treeSprayElapsed!==null,run:()=>beginTreeSpray(gryla)});
    }
    if(flagBriefed()&&closeToPlace(14,28)&&(nightEvents.flag==='down'||nightEvents.flag==='hoisting')){
      options.push({id:'flag',text:nightEvents.flag==='down'?'Hífa fánann · F':'Fáninn fer upp …',
        disabled:nightEvents.flag==='hoisting',run:()=>nightEvents.hoistFlag()});
    }
  }
  if(!kamar.inside&&!hotdogShop.inside&&winterTrailer.near(player)){
    options.unshift({id:'trailer',text:'Færa kerruna · E',run:beginTrailer});
  }
  if(kamar.inside){
    const c=winterBear.choice({inside:true,position:kamar.position,character:player.character});
    if(c)options.unshift({...c,id:'bear',run:()=>{const notice=c.run();if(notice){renderBearTask();renderTasks();if(winterBear.phase==='done')sayLine('Búningurinn er kominn á sinn stað!');}}});
  }else if(!hotdogShop.inside&&!winterStorm.active&&!winterTrailer.locksPlayer&&toiletIncident.phase!=='calling'&&winterBear.phase==='performing'){
    const fresh=nearbyBearGuests();
    if(fresh.length&&clock-bearWaveFrom>=1.2)options.push({id:'bear-wave',text:'Veifa til gesta ('+winterBear.waves+'/'+winterBear.waveGoal+') · F',run:()=>{
      const res=winterBear.wave(fresh);
      bearWaveGuests=fresh.slice(0,res.added);bearWaveFrom=clock;
      if(res.completed){announceNight(res.notice);sayLine('Gleðileg jól! '+res.count+'/'+res.goal+' 🐾');}
      else sayLine('Gleðileg jól! ('+res.count+'/'+res.goal+') 🐾');
      renderBearTask();renderTasks();
    }});
  }
  if(kamar.inside){if(kamar.nearExit())options.push({id:'kamar',text:'Fara út · K',run:interactKamar});}
  else if(!hotdogShop.inside&&kamar.nearDoor(player)&&toiletIncident.phase!=='calling'){
    options.push({id:'kamar',text:'Fara inn í kamar · K',run:interactKamar});
  }
  if(canBuyAtCocoaHut()){
    options.push({id:'drink',text:'Fá heitt kakó · '+money(cocoaHutPrice),disabled:needs.thirst<8,run:()=>consumeNight('drink')});
    options.push({id:'snack',text:'Fá sykurpúða · '+money(cocoaHutPrice),disabled:player.character==='gully'&&needs.hunger<8,run:()=>consumeNight('marshmallows')});
  }

  const soda=sodaChoice();
  if(soda){
    if(soda.id==='take-soda')options.unshift(soda,{id:'close-fridge',text:'Loka kælinum',run:()=>{
      if(nearSodaFridge()&&sodaState==='open')sodaState='sealed';
    }});
    else options.unshift(soda);
  }
  if(toiletIncident.phase==='reported'&&toiletIncident.near(player)&&!mayorCalling()&&!kamar.inside&&!hotdogShop.inside)
    options.unshift({id:'phone',text:'Hringja í Raven · E',run:openPhone});
  if(lightningCam||snowballQuest.followCat||winterTrailer.locksPlayer||toiletIncident.phase==='calling')options.length=0;
  nightChoices=options;
  showElement($('#night-actions'),!!options.length);
  nightButtons.forEach((btn,i)=>{
    const o=options[i];showElement(btn,!!o);
    if(!o)return;
    if(btn.textContent!==o.text){
      const shortcut=o.text.match(/ · ([FEK])$/);
      if(shortcut){
        const key=document.createElement('span');key.className='key-prompt';key.textContent=shortcut[0];
        btn.replaceChildren(o.text.slice(0,-shortcut[0].length),key);
      }else if(o.id==='drink'||o.id==='snack'){
        const [item,amount]=o.text.split(' · ');
        const price=document.createElement('span');price.className='cost';price.textContent=' · '+amount;
        btn.replaceChildren(item,price);
      }else btn.textContent=o.text;
      btn.setAttribute('aria-label',o.text);
    }
    const digit=String(i+1);
    if(btn.dataset.slot!==digit)btn.dataset.slot=digit;
    const shortcut=o.text.match(/ · ([FEK])$/);
    const hints=digit+(shortcut?' '+shortcut[1]:'');
    if(btn.getAttribute('aria-keyshortcuts')!==hints)btn.setAttribute('aria-keyshortcuts',hints);
    if(btn.disabled!==!!o.disabled)btn.disabled=!!o.disabled;
    if(btn.dataset.action!==o.id)btn.dataset.action=o.id;
  });
}
function announceNight(message,kind='general',valid){
  const priority={hint:1,general:2,weather:3,success:4,urgent:6}[kind]||2;
  reports.post('night-alert',priority,kind==='success'?2.8:4.6,message,kind,valid);
}
function canStartMayorCall(){
  return !kamar.inside&&!hotdogShop.inside&&toiletIncident.phase!=='calling'&&
    !snowballQuest.followCat&&!winterTrailer.playerHidden;
}
function updateNightEvents(dt,paced=false){
  const request=paced?(id,start)=>{
    const eligible=()=>clock+1e-7>=vaktStartsAt+taskLeadIn+NIGHT_EVENTS.timing[id==='tree'?'faultAt':'flagAt'];
    if(id==='tree')queueTask(id,()=>{
      focusStrike('tree',firePlace,()=>{
        start();
        playParkEffect('lightning');
        announceNight('Elding í jólatréð! Slökktu á ljósunum á stað 1.');
      });
      return true;
    },eligible);
    else queueTask(id,()=>{
      start();flagCallElapsed=0;renderCallOverlay();return true;
    },()=>eligible()&&canStartMayorCall(),flagCallDuration);
  }:null;
  for(const event of nightEvents.tick(dt,request)){
    if(event==='tree-fault')announceNight('Neistar í jólatrénu! Farðu að stað 1.');
    if(event==='tree-fire'){
      const carrying=hasExtinguisher;
      const text=carrying?'Eldur í jólatrénu! Farðu að stað 1.':'Eldur í jólatrénu! Sæktu slökkvitækið við Baksturskofann (2).';
      announceNight(text,'urgent',()=>nightEvents.tree==='fire'&&carrying===hasExtinguisher);
    }
    if(event==='flag-raised'){
      hotdogShop.earn(1500);
      renderShopUI();
    }
  }
  if(mayorCalling()){
    flagCallElapsed=Math.min(flagCallDuration,flagCallElapsed+dt);
  }else if(flagCallElapsed===null&&nightEvents.flag==='down'&&canStartMayorCall()){
    flagCallElapsed=0;
  }
  renderCallOverlay();
}
function updateTaskStarts(dt){
  updateStorm(dt,true);
  const elapsed=clock-vaktStartsAt;
  if(elapsed>=taskLeadIn&&player.character==='gully'&&toiletIncident.phase==='inactive')
    queueTask('toilet',()=>{toiletIncident.reset(player.character);renderIncidentUI();return true;},()=>!kamar.inside&&!hotdogShop.inside);
  if(elapsed>=taskLeadIn&&player.character==='raven'&&winterTrailer.phase==='parked')
    queueTask('toilet',()=>winterTrailer.phase==='parked',()=>!kamar.inside&&!hotdogShop.inside);
  if(elapsed>=taskLeadIn+12)queueTask('snowballs',()=>{snowballQuest.report();return true;},()=>!winterStorm.active);
  updateNightEvents(dt,true);
  if(elapsed>=taskLeadIn+WINTER_BEAR.scheduledAt&&winterBear.phase==='waiting')queueTask('bear',()=>{
    const notice=winterBear.report();
    if(!notice)return false;
    announceNight(notice);renderBearTask();return true;
  });
  if(elapsed>=grylaAt&&!grylaReported&&!roamingGryla()?.frozen)queueTask('gryla',reportGryla,canStartGryla);
  if(elapsed>=taskLeadIn+210&&snowmanPhase==='waiting')queueTask('snowman',startSnowman,()=>!winterStorm.active&&!kamar.inside&&!hotdogShop.inside&&!winterTrailer.locksPlayer);
  if(craftPhase==='waiting'&&!kamar.inside&&!hotdogShop.inside&&(elapsed>=taskLeadIn+135||(elapsed>=taskLeadIn&&closeToPlace(11,88)))){
    queueTask('craft',startCraft,()=>!winterStorm.active&&!kamar.inside&&!hotdogShop.inside&&!winterTrailer.locksPlayer&&(clock-vaktStartsAt>=taskLeadIn+135||(canStartGryla()&&closeToPlace(11,110))));
  }
  if(craftPhase==='wind'&&clock-craftStarted>=craftFlight)craftPhase='lost';
  // Do not launch a fresh task over the active call or the cat cutscene.
  if(!mayorCalling()&&toiletIncident.phase!=='calling'&&!snowballQuest.followCat)releaseNextTask();
}
function beginTrailer(){
  if(snowballQuest.followCat||!active||kamar.inside||hotdogShop.inside||document.querySelector('dialog[open]')||!winterTrailer.begin(player))return false;
  clearMovement();
  announceNight('Raven keyrir bílinn með kerruna að kantinum.');
  renderNightActions();
  return true;
}
let doorUntil=-Infinity;
function crossDoor(){
  // Settle at the threshold before moving in the new coordinate space.
  // The next held direction stays buffered during this short transition.
  doorUntil=clock+.105;
  clearMovement();lens.cut(player,targetScale);
  if(motionOK&&scene.animate)scene.animate([{opacity:.38},{opacity:1}],{duration:135,easing:'steps(5,end)'});
}
function interactKamar(){
  if(snowballQuest.followCat)return false;
  if(!active||hotdogShop.inside||winterTrailer.locksPlayer||toiletIncident.phase==='calling'||document.querySelector('dialog[open]'))return false;
  if(kamar.inside){if(!kamar.exit(player))return false;delete $('#play').dataset.room;}
  else {if(!kamar.enter(player))return false;$('#play').dataset.room='kamar';}
  crossDoor();speech='';speechUntil=clock;nextSpeech=clock+5;
  scene.setAttribute('aria-label',kamar.inside?'Inni í útikamrinum. Útgangurinn er neðst.':'Göngusvæði '+characters[player.character].name+'.');
  renderIncidentUI();renderNightActions();updateLocation();renderBearTask();return true;
}
const cocoaHutPrice=750;
function canBuyAtCocoaHut(){
  return !kamar.inside&&!hotdogShop.inside&&!winterTrailer.locksPlayer&&!snowballQuest.followCat&&closeToPlace(3,22);
}
function consumeNight(kind){
  if(!canBuyAtCocoaHut()||!['drink','marshmallows'].includes(kind))return false;
  if(kind==='marshmallows'&&player.character==='raven'){
    sayLine('Oj, ég vil frekar pylsu!');
    return false;
  }
  if((kind==='drink'?needs.thirst:needs.hunger)<8)return false;
  if(!hotdogShop.spend(cocoaHutPrice)){
    sayLine('Ekki nóg í veskinu. Ég á '+money(hotdogShop.wallet)+'.');
    return false;
  }
  NIGHT_NEEDS.satisfy(needs,kind,player.character);
  if(kind==='marshmallows')player.energy=Math.min(characters[player.character].maxEnergy,player.energy+8);
  updateVitals();renderNightActions();
  sayLine(kind==='drink'?'Heitt kakó! Þorstinn minnkaði.':'Sykurpúðar! Hungrið minnkaði.');
  return true;
}
nightButtons.forEach((btn,i)=>btn.addEventListener('click',()=>{
  if(!active||document.hidden||!taskList.hidden||document.querySelector('dialog[open]'))return;
  const id=btn.dataset.action;
  renderNightActions();
  const option=nightChoices.find(item=>item.id===id);
  if(!option||option.disabled)return;
  option.run();
  if(active&&!sodaCinema&&!document.querySelector('dialog[open]')){
    renderNightActions();renderTasks();
    if(active)scene.focus({preventScroll:true});
  }
}));

function money(value){return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')+' kr.';}
function renderShopUI() {
  const near=hotdogShop.nearDoor(player),counter=hotdogShop.nearCounter(),exit=hotdogShop.nearExit();
  const key=[hotdogShop.inside,near,counter,exit,hotdogShop.eating,hotdogShop.wallet,hotdogShop.receipt].join(':');
  if(key===shopUIKey)return;
  shopUIKey=key;
  shopCard.hidden=!hotdogShop.inside&&!near;
  $('#shop-wallet').textContent=money(hotdogShop.wallet);
  $('#shop-balance').textContent=money(hotdogShop.wallet);
  shopAction.hidden=false;shopAction.disabled=false;
  $('#shop-title').textContent=hotdogShop.inside?'Velkomin á Pylsubarinn':'Hlýtt inni og heitar pylsur';
  if(!hotdogShop.inside){
    $('#shop-description').textContent='Gakktu inn um upplýstu dyrnar.';
    shopAction.textContent='Ganga inn · E';
  }else if(hotdogShop.eating){
    $('#shop-description').textContent=characters[player.character].name+(hotdogShop.consumingKind==='coffee'?' drekkur kaffið …':' borðar pylsuna …');
    shopAction.textContent='Verði þér að góðu!';shopAction.disabled=true;
  }else if(counter){
    $('#shop-description').textContent=hotdogShop.receipt||'Starfsmaður: „Má bjóða þér pylsu eða kaffi?“';
    shopAction.textContent='Skoða matseðil · E';
  }else if(exit){
    $('#shop-description').textContent='Gakktu út um dyrnar til að halda áfram í garðinum.';
    shopAction.textContent='Ganga út · E';
  }else{
    $('#shop-description').textContent=hotdogShop.receipt||'Gakktu að afgreiðsluborðinu til að kaupa pylsu eða kaffi.';
    shopAction.hidden=true;
  }
  const text=shopAction.textContent;
  if(text.endsWith(' · E')){
    const key=document.createElement('span');key.className='key-prompt';key.textContent=' · E';
    shopAction.replaceChildren(text.slice(0,-4),key);
  }
  shopAction.setAttribute('aria-label',text);
}
function enteredShop(){
  crossDoor();speech='';speechUntil=clock;nextSpeech=clock+8;
  $('#play').dataset.room='shop';
  scene.setAttribute('aria-label','Pylsubarinn. Gakktu að afgreiðsluborðinu og ýttu á E. Útgangur er neðst í rýminu.');
  renderShopUI();renderIncidentUI();updateLocation();
}
function leaveShop(){
  if(!hotdogShop.exit(player))return false;
  crossDoor();speech='';speechUntil=clock;nextSpeech=clock+8;
  delete $('#play').dataset.room;
  scene.setAttribute('aria-label','Göngusvæði '+characters[player.character].name+'. Notaðu örvar, WASD eða snertistýringuna.');
  renderShopUI();renderIncidentUI();updateLocation();
  return true;
}
function buildShopMenu(){
  const list=$('#shop-options');
  for(const [i,item] of HOTDOG_SHOP.items.entries()){
    const label=document.createElement('label'),choice=document.createElement('input'),
      name=document.createElement('span'),cost=document.createElement('strong');
    choice.type='radio';choice.name='hotdog';choice.value=item.id;choice.defaultChecked=i===0;
    name.textContent=item.name;cost.textContent=money(item.price);label.append(choice,name,cost);list.append(label);
  }
  list.addEventListener('change',updateShopMenu);
}
function updateShopMenu(){
  const choice=$('#shop-menu input:checked');
  const result=hotdogShop.quote(player,characters[player.character].maxEnergy,choice?.value,needs.thirst);
  const buy=$('#buy-hotdog'),coffee=choice?.value==='coffee';
  buy.textContent=coffee?'Kaupa kaffi':'Kaupa pylsu';
  buy.disabled=!result.ok&&result.reason!=='refused';
  $('#shop-balance').textContent=money(hotdogShop.wallet);
  $('#shop-purchase-status').textContent=result.reason==='full'?'Orkan er full. Komdu aftur þegar þig vantar orku.'
    :result.reason==='not-thirsty'?'Þú ert ekki þyrst.':result.reason==='funds'?'Það eru ekki nægir peningar í veskinu.':'';
}
function openShopMenu(){
  if(!active||!hotdogShop.inside||!hotdogShop.nearCounter()||hotdogShop.eating||document.querySelector('dialog[open]'))return false;
  updateShopMenu();openPanel($('#shop-dialog'));
  $('#shop-menu input:checked').focus();
  return true;
}
function interactShop(){
  if(snowballQuest.followCat)return false;
  if(!active||document.querySelector('dialog[open]')||hotdogShop.eating)return false;
  if(!hotdogShop.inside){if(hotdogShop.enter(player)){enteredShop();return true;}return false;}
  if(hotdogShop.nearExit())return leaveShop();
  return openShopMenu();
}
function shopLayout(){
  const scale=Math.max(.1,Math.min((scene.width-20)/100,(scene.height-100)/75));
  return {scale,left:(scene.width-100*scale)/2,top:Math.max(42,(scene.height-75*scale)*.47)};
}
function shopProject(x,y){const layout=shopLayout();return [layout.left+x*layout.scale,layout.top+y*layout.scale];}
function drawShopExterior(){
  const [x,y]=project(HOTDOG_SHOP.door.x,HOTDOG_SHOP.door.y),art=HOTDOG_SHOP.exterior;
  const h=art.height*camera.scale*camera.elevation,w=h*images.shopExterior.width/images.shopExterior.height;
  const left=Math.round(x-w*art.doorU),top=Math.round(y-h*art.doorV);
  if(left>scene.width||left+w<0||top>scene.height||top+h<0)return;
  ctx.save();
  canopy(left+w/2,y,w,h);
  shadow(x-w*.25,y-h*.04,w*.43,Math.max(2,h*.05),.16);
  ctx.drawImage(images.shopExterior,left,top,Math.round(w),Math.round(h));
  ctx.restore();
  const near=hotdogShop.nearDoor(player);
  if(near){
    ctx.save();ctx.strokeStyle='#ffe3a2';ctx.lineWidth=1;
    ctx.strokeRect(x-7*camera.scale,y-2*camera.scale,14*camera.scale,4*camera.scale);
    ctx.restore();
  }
}
const cashierGreeting='Góðan daginn! Get ég aðstoðað?';
let cashierVisitClock=-1,cashierNear=false,cashierGreetingsUntil=-1;
let cashierArtCanvas;
function drawCashierMotion(left,top,width,height){
  if(!motionOK)return;
  // Use the real painted clerk, feathering only the surrounding background and
  // keeping the counter fixed. The original illustration remains the base frame.
  const sx=344,sy=143,sw=86,sh=91;
  cashierArtCanvas??=document.createElement('canvas');
  if(cashierArtCanvas.width!==sw||cashierArtCanvas.height!==sh){
    cashierArtCanvas.width=sw;cashierArtCanvas.height=sh;
  }
  const art=cashierArtCanvas.getContext('2d');
  const nod=cashierNear&&clock<cashierGreetingsUntil?Math.max(0,1-(clock-(cashierGreetingsUntil-4.6))*1.7):0;
  const dx=Math.sin(clock*1.85)*.72,dy=Math.sin(clock*2.17)*.83+Math.sin(nod*Math.PI)*1.2;
  art.clearRect(0,0,sw,sh);
  art.drawImage(images.shopInterior,sx-3,sy-3,sw+6,sh+6,dx-3,dy-3,sw+6,sh+6);
  const blink=(clock+1.73)%4.35;
  if(blink<.16){
    art.save();art.translate(dx-sx,dy-sy);
    // Close the eyes over the existing highlights, leaving brows and nose intact.
    for(const [x,y] of [[386.1,187.3],[400.4,187.4]]){
      const skin=art.createLinearGradient(0,y-3,0,y+3);
      skin.addColorStop(0,'#c78357');skin.addColorStop(1,'#efaf7a');
      art.fillStyle=skin;art.beginPath();art.ellipse(x,y,2.7,3.8,0,0,Math.PI*2);art.fill();
      art.strokeStyle='#62402b';art.lineWidth=1.3;
      art.beginPath();art.moveTo(x-2.05,y+.1);art.quadraticCurveTo(x,y+1.45,x+2.05,y-.15);art.stroke();
    }
    art.restore();
  }
  art.globalCompositeOperation='destination-in';
  for(const [ex,ey,near,far] of [[sw,0,.055,.945],[0,sh,.08,.935]]){
    const fade=art.createLinearGradient(0,0,ex,ey);
    fade.addColorStop(0,'transparent');fade.addColorStop(near,'black');
    fade.addColorStop(far,'black');fade.addColorStop(1,'transparent');
    art.fillStyle=fade;art.fillRect(0,0,sw,sh);
  }
  art.globalCompositeOperation='source-over';
  ctx.drawImage(cashierArtCanvas,left+sx*width/800,top+sy*height/600,sw*width/800,sh*height/600);
}
function updateCashierGreeting(){
  if(!hotdogShop.inside||clock<cashierVisitClock){
    cashierNear=false;cashierGreetingsUntil=-1;
  }
  cashierVisitClock=clock;
  if(!hotdogShop.inside)return;
  const near=hotdogShop.nearCounter();
  if(near&&!cashierNear&&!hotdogShop.eating)cashierGreetingsUntil=clock+4.6;
  if(!near)cashierGreetingsUntil=-1;
  cashierNear=near;
}
function drawShopInterior(){
  const {scale,left,top}=shopLayout();
  ctx.fillStyle='#172333';ctx.fillRect(0,0,scene.width,scene.height);
  const paintedLeft=Math.round(left),paintedTop=Math.round(top),paintedWidth=Math.round(100*scale),paintedHeight=Math.round(75*scale);
  ctx.drawImage(images.shopInterior,paintedLeft,paintedTop,paintedWidth,paintedHeight);
  drawCashierMotion(paintedLeft,paintedTop,paintedWidth,paintedHeight);
  const glint=clock%7.5-1.1;
  if(sodaState==='sealed'&&glint>=0&&glint<.52){
    // A brief reflected sparkle at the handle; not an objective or hint text.
    const [gx,gy]=shopProject(76.0,27.6), size=Math.max(2,Math.round(scale*.53));
    ctx.save();ctx.globalAlpha=motionOK?.30+.65*Math.sin(Math.PI*glint/.52):.48;
    ctx.fillStyle='#c4ecff';ctx.fillRect(Math.round(gx)-size,Math.round(gy),size*2+1,1);
    ctx.fillRect(Math.round(gx),Math.round(gy)-size,1,size*2+1);
    ctx.fillStyle='#fff7d5';ctx.fillRect(Math.round(gx)-1,Math.round(gy)-1,3,3);ctx.restore();
  }
  if(sodaState==='open'){
    // The open door overlays the baked glass and swings to the right.
    ctx.save();ctx.translate(paintedLeft,paintedTop);ctx.scale(paintedWidth/100,paintedHeight/75);
    ctx.fillStyle='#2d2635';ctx.fillRect(75.7,16.1,8.2,18.9);
    ctx.fillStyle='#394658';ctx.fillRect(76.25,16.8,7.05,17.6);
    ctx.fillStyle='#8facbd';ctx.fillRect(76.45,17,6.65,.45);
    for(const [y,colors] of [[21,['#e75e41','#f0b64d','#71a167']],[27,['#718db5','#c45438','#dbaa5a']],[33,['#d6a654','#d96036','#75a075']]]){
      ctx.fillStyle='#acb7b4';ctx.fillRect(76.3,y,7,.42);
      for(let i=0;i<3;i++){
        const x=76.8+2*i;ctx.fillStyle=colors[i];ctx.fillRect(x,y-2.8,1.25,2.7);
        ctx.fillStyle='#f8dcab';ctx.fillRect(x+.22,y-2.92,.8,.22);
        ctx.fillStyle='#ffedc0';ctx.fillRect(x+.1,y-1.75,1.05,.44);
      }
    }
    ctx.fillStyle='#30303a';ctx.beginPath();ctx.moveTo(84,16.1);ctx.lineTo(89,18.3);ctx.lineTo(89,36.2);ctx.lineTo(84,35);ctx.fill();
    ctx.fillStyle='#88a5b5';ctx.beginPath();ctx.moveTo(84.5,17.1);ctx.lineTo(88.4,18.8);ctx.lineTo(88.4,35.2);ctx.lineTo(84.5,34.35);ctx.fill();
    ctx.fillStyle='#c5d7dc';ctx.fillRect(87.75,25,.4,3.4);
    ctx.restore();
  }
  // Keep the destination readable at every viewport; menu choices are real DOM text.
  const [ex,ey]=shopProject(50,70);
  ctx.save();ctx.fillStyle='#fff0bd';ctx.font='bold '+Math.max(8,Math.round(scale*2.8))+'px system-ui';ctx.textAlign='center';ctx.fillText('ÚT',ex,ey);ctx.restore();
  const position=hotdogShop.position,[x,y]=shopProject(position.x,position.y);
  const h=HOTDOG_SHOP.room.characterHeight*scale,w=h*2/3;
  const pose=position.moving?Math.floor(position.step/.8)%4:1;
  const frame=position.facing==='down'&&!position.moving?'idle0':'walk_'+position.facing+pose;
  shadow(x,y,w*.25,Math.max(1,w*.065),.27);
  const bob=hotdogShop.eating&&motionOK?Math.sin(hotdogShop.eatingElapsed*14)*.35*scale:0;
  if(winterBear.wearing)WINTER_BEAR.drawWear(ctx,{x,y,height:h*1.08,facing:position.facing,moving:position.moving,step:position.step*2.7,waving:false});
  else drawSprite(player.character+'_'+frame,x-w/2,y-h*352/384+bob,w,h);
  if(hotdogShop.eating){
    const progress=hotdogShop.eatingElapsed/HOTDOG_SHOP.eatingDuration;
    const lift=Math.min(1,hotdogShop.eatingElapsed/.35);
    const fx=Math.round(x+w*.03),fy=Math.round(y-h*(.39+.22*lift)+bob);
    const bite=Math.floor(progress*3),foodWidth=Math.max(3,Math.round(h*.19-bite*h*.035));
    const pixel=Math.max(1,Math.round(scale*.45));
    // A short sleeve and hand raise the food to the mouth; each bite shortens it.
    ctx.fillStyle=player.character==='gully'?'#727242':'#353239';
    ctx.fillRect(Math.round(x+w*.18),Math.round(y-h*.49),pixel*2,Math.max(pixel,Math.round(h*.11)));
    if(hotdogShop.consumingKind==='coffee'){
      ctx.fillStyle='#e3b383';ctx.fillRect(fx+pixel*3,fy+pixel*3,pixel*3,pixel*2);
      ctx.fillStyle='#48363a';ctx.fillRect(fx-1,fy-1,pixel*5+2,pixel*5+1);
      ctx.fillStyle='#f6e5be';ctx.fillRect(fx,fy,pixel*5,pixel);ctx.fillRect(fx+pixel,fy+pixel,pixel*3,pixel*4);
      ctx.fillStyle='#a55a39';ctx.fillRect(fx+pixel,fy+pixel*2,pixel*3,pixel);
      ctx.fillStyle='#704435';ctx.fillRect(fx+pixel,fy,pixel*3,1);
      ctx.fillStyle='#fff0d7';ctx.fillRect(fx+pixel*2,fy-pixel*3,1,pixel*2);
    }else{
      ctx.fillStyle='#e3b383';ctx.fillRect(fx+foodWidth-2,fy+pixel,pixel*2,pixel*2);
      ctx.fillStyle='#65412b';ctx.fillRect(fx-1,fy-1,foodWidth+2,pixel*3+2);
      ctx.fillStyle='#eac887';ctx.fillRect(fx,fy,foodWidth,pixel*3);
      ctx.fillStyle='#b75732';ctx.fillRect(fx,fy+pixel,foodWidth,pixel);
      ctx.fillStyle='#f1d46b';ctx.fillRect(fx+pixel,fy+pixel,Math.max(1,foodWidth-pixel*2),1);
      if(progress>.35){ctx.fillStyle='#eac887';ctx.fillRect(fx-2,fy+pixel*4+Math.round((progress%.3)*8),1,1);}
    }
    ctx.fillStyle='#3b4c40';ctx.fillRect(x-12,y+4,24,3);
    ctx.fillStyle='#b7df91';ctx.fillRect(x-12,y+4,24*progress,3);
  }
}

const dialogue = {"gully":{"idle":["Þetta verður nú ljómandi hjá okkur.","Gaman að sjá svona líf hérna.","Hvar lagði ég nú hanskana?","Ég átti einhvers staðar heitt kakó.","Það er nú ansi notalegt hérna.","Þetta reddast. Ég er með límband.","Aðeins að anda. Svo áfram!","Ætli ég nái einum kakósopa?","Ég ætti að telja skrefin mín.","Mikið eru þessi ljós nú falleg.","Mikið væri nú gott að setjast aðeins.","Jæja, tökum einn hring í viðbót."],"events":["Já, ég kem! Hvar ertu?","Haldið í húfurnar!","Ó, ekki þessi sería líka.","Æ, grípið þetta áður en það fer lengra!","Ég þarf eiginlega að vera tvær.","Svona! Nú er þetta jólalegt.","Við náum þessu. Bara aðeins áfram!","Okkur tókst það! Hver vill kakó?"]},"raven":{"idle":["Þetta er létt.","Ég er með þetta.","Hvar eru pylsurnar?","Það vantar aðeins meiri bassa í þetta jólalag.","Ég væri til í einn tvöfaldan espresso.","Engin pressa.","Þetta er bara góð upphitun.","Ég er eiginlega of svalur fyrir þennan kulda.","Einn með öllu, takk.","Góður fílingur hérna.","Ég vinn best undir pressu.","Spurning um að setja upp sólhlífðargleraugun.","Kaffi fyrst. Svo heimsyfirráð.","Þetta er minn heimavöllur.","Ég er í mínu elementi.","Jólasveinninn mætti taka sér mig til fyrirmyndar.","Pylsa væri ekki vitlaus núna.","Smooth.","Easy peasy.","Það er ákveðinn stíll yfir þessu.","Hver er DJ hérna?","Kaffi er lykillinn að árangri.","Bara business as usual.","Living the dream.","Ekki amalegt að vera ég."],"events":["Challenge accepted.","Ekki í minni vakt.","Raven speaking.","Bring it on.","Like a boss.","Smá gola.","Vantar eldsneyti á vélina.","Þetta er orðið pylsumál.","Kaffi. Svart. Strax.","Stay cool, Raven.","That's what I'm talking about.","Og þá erum við mættir aftur.","Full power, baby.","Let's finish this.","Einhver hissa?","Við tölum ekkert um þetta."]}};
let speech='', speechUntil=0, nextSpeech=0, recentSpeech=[], testIndex=0;
let patrolSpeech='', patrolSpeechUntil=0, nextPatrolSpeech=0, recentPatrolSpeech=[];
const mayorLines=['Það vantar fleiri fána hérna','Stærsti fáninn','Bær tækifæranna'];
let mayorSpeech='',mayorSpeechUntil=0,nextMayorSpeech=0,mayorLine=0;
const visitorLines={
  0:['Jólin eru að koma!','Sástu öll ljósin?'],
  2:['Þetta er frábær garður!','Ég vil einn hring í viðbót!'],
  3:['Hvað það er huggulegt hérna.','Mikið eru ljósin falleg í snjónum.'],
  5:['Reykjanesbær er bestur!','Eigum við að ná okkur í kakó?'],
  6:['Það er svo jólalegt hérna.','Sjáðu hvað garðurinn er fallegur.']
};
let visitorBubble=null,nextVisitorSpeech=0,recentVisitorLines=[];
function updateVisitorSpeech(){
  const protectedSpeech=(speech&&clock<speechUntil)||(patrolSpeech&&clock<patrolSpeechUntil)||(mayorSpeech&&clock<mayorSpeechUntil);
  if(visitorBubble&&(clock>=visitorBubble.until||protectedSpeech||!visibleParkSpeaker(visitorBubble.guest)))visitorBubble=null;
  if(visitorBubble||protectedSpeech||clock<nextVisitorSpeech||nextSpeech<=clock+2.8)return;
  if(document.querySelector('dialog[open]')||!taskIntro.hidden||mayorCalling())return;
  const eligible=winterRoamers.entities().filter(e=>visitorLines[e.visitorId]&&visibleParkSpeaker(e)&&Math.hypot(e.x-player.x,e.y-player.y)<145);
  const choices=eligible.flatMap(guest=>visitorLines[guest.visitorId].filter(line=>!recentVisitorLines.includes(line)).map(line=>({guest,line})));
  if(!choices.length){nextVisitorSpeech=clock+1.2;return;}
  visitorBubble={...choices[Math.floor(Math.random()*choices.length)],until:clock+3.15};
  recentVisitorLines.push(visitorBubble.line);if(recentVisitorLines.length>4)recentVisitorLines.shift();
  nextVisitorSpeech=visitorBubble.until+10+Math.random()*11;
}
function resetSpeech(){speech='';speechUntil=0;nextSpeech=clock+3;recentSpeech=[];testIndex=0;
  patrolSpeech='';patrolSpeechUntil=0;nextPatrolSpeech=clock+7;recentPatrolSpeech=[];
  mayorSpeech='';mayorSpeechUntil=0;nextMayorSpeech=clock+9;mayorLine=0;
  visitorBubble=null;nextVisitorSpeech=clock+6;recentVisitorLines=[];
}
function visibleParkSpeaker(npc){
  if(!npc||npc.scared||winterStorm.active||snowballQuest.followCat||mayorCalling()||toiletIncident.phase==='calling'||
      kamar.inside||hotdogShop.inside||winterTrailer.playerHidden||!taskList.hidden)return null;
  const [x,y]=project(npc.x,npc.y);
  return x>=20&&x<=scene.width-20&&y>=72&&y<=scene.height-28?npc:null;
}
function patrolSpeaker(){return visibleParkSpeaker(winterRoamers.patrol());}
function mayorSpeaker(){return visibleParkSpeaker(winterRoamers.entities().find(e=>e.id==='mayor'));}
function updatePatrolSpeech(){
  const npc=patrolSpeaker();
  if(!npc||(speech&&clock<speechUntil)){patrolSpeech='';return;}
  if(clock<nextPatrolSpeech||nextSpeech<=clock+3.2||(mayorSpeech&&clock<mayorSpeechUntil))return;
  const pool=dialogue[npc.character].idle.filter(line=>!recentPatrolSpeech.includes(line));
  patrolSpeech=pool[Math.floor(Math.random()*pool.length)];
  recentPatrolSpeech.push(patrolSpeech);if(recentPatrolSpeech.length>5)recentPatrolSpeech.shift();
  patrolSpeechUntil=clock+3.2;
  nextPatrolSpeech=patrolSpeechUntil+22+Math.random()*13;
}
function sayLine(line){speech=line;speechUntil=clock+Math.max(3,Math.min(5,line.length/12));nextSpeech=speechUntil+25+Math.random()*20;}
function randomSpeech(){
 const lines=dialogue[player.character].idle;
 const pool=lines.filter(line=>!recentSpeech.includes(line));
 const line=pool[Math.floor(Math.random()*pool.length)];
 recentSpeech.push(line);if(recentSpeech.length>5)recentSpeech.shift();sayLine(line);
}
function updateMayorSpeech(){
  if(!mayorSpeaker()||(speech&&clock<speechUntil)){mayorSpeech='';return;}
  if(clock<nextMayorSpeech||nextSpeech<=clock+3.2||(patrolSpeech&&clock<patrolSpeechUntil))return;
  mayorSpeech=mayorLines[mayorLine++%mayorLines.length];
  mayorSpeechUntil=clock+3.2;
  nextMayorSpeech=mayorSpeechUntil+24+Math.random()*12;
}
function drawSpeech(){
 updateCashierGreeting();
 if(hotdogShop.eating||mayorCalling()||toiletIncident.phase==='calling'||snowballQuest.followCat||kamar.inside)return;
 if(reports.visible&&!(speech&&clock<speechUntil)&&!hotdogShop.inside)return;
 if(hotdogShop.inside&&cashierNear&&clock<cashierGreetingsUntil){
   const [px,py]=shopProject(48.7,19.3);
   drawCharacterSpeech('cashier',cashierGreeting,px,py,0);
   return;
 }
 if(clock>=nextSpeech&&toiletIncident.phase!=='calling')randomSpeech();
 if(speech&&clock<speechUntil){
   const [px,py]=hotdogShop.inside?shopProject(hotdogShop.position.x,hotdogShop.position.y):project(player.x,player.y);
   const h=hotdogShop.inside?HOTDOG_SHOP.room.characterHeight*shopLayout().scale:27*camera.scale*(.8+.2*camera.elevation);
   drawCharacterSpeech(player.character,speech,px,py,h);
 }else if(patrolSpeech&&clock<patrolSpeechUntil){
   const npc=patrolSpeaker();
   if(npc)drawCharacterSpeech(npc.character,patrolSpeech,...project(npc.x,npc.y),27*camera.scale*(.8+.2*camera.elevation));
 }else if(mayorSpeech&&clock<mayorSpeechUntil){
   const mayor=mayorSpeaker();
   if(mayor)drawCharacterSpeech('mayor',mayorSpeech,...project(mayor.x,mayor.y),27*camera.scale*(.8+.2*camera.elevation));
 }else if(visitorBubble&&clock<visitorBubble.until&&!document.querySelector('dialog[open]')){
   const guest=visibleParkSpeaker(visitorBubble.guest);
   if(guest)drawCharacterSpeech('visitor',visitorBubble.line,...project(guest.x,guest.y),(guest.visitorId<=2?20:27)*camera.scale);
 }
}
function drawCharacterSpeech(character,text,px,py,h){
 ctx.save();ctx.font='600 14px system-ui, sans-serif';
 const maxWidth=Math.min(220,scene.width-28), lines=[];let line='';
 for(const word of text.split(' ')){const candidate=line?line+' '+word:word;if(line&&ctx.measureText(candidate).width>maxWidth-20){lines.push(line);line=word;}else line=candidate;}if(line)lines.push(line);
 const w=Math.min(maxWidth,Math.max(110,...lines.map(t=>ctx.measureText(t).width+20)));
 const bh=lines.length*19+29,x=Math.max(5,Math.min(scene.width-w-5,px-w/2));
 let y=Math.max(5,py-h-16-bh);
 // Keep speech clear of the task details or short introduction.
  const taskOverlay=!taskList.hidden?taskList:!taskIntro.hidden?taskIntro:null;
  if(taskOverlay){
   const box=scene.getBoundingClientRect(),card=taskOverlay.getBoundingClientRect(),unit=scene.width/box.width;
   const left=(card.left-box.left)*unit,right=(card.right-box.left)*unit,bottom=(card.bottom-box.top)*unit;
   if(x<right&&x+w>left&&y<bottom+6&&bottom+6+bh+9<py)y=bottom+6;
 }
 ctx.fillStyle='#fff6e3';ctx.strokeStyle='#42372c';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(x+5,y);ctx.lineTo(x+w-5,y);ctx.lineTo(x+w-5,y+5);ctx.lineTo(x+w,y+5);ctx.lineTo(x+w,y+bh-5);ctx.lineTo(x+w-5,y+bh-5);ctx.lineTo(x+w-5,y+bh);ctx.lineTo(Math.max(x+18,Math.min(x+w-18,px))+7,y+bh);ctx.lineTo(Math.max(x+18,Math.min(x+w-18,px)),y+bh+9);ctx.lineTo(Math.max(x+18,Math.min(x+w-18,px))-7,y+bh);ctx.lineTo(x+5,y+bh);ctx.lineTo(x+5,y+bh-5);ctx.lineTo(x,y+bh-5);ctx.lineTo(x,y+5);ctx.lineTo(x+5,y+5);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle=character==='gully'?'#8a5b12':character==='mayor'?'#563d76':'#176577';ctx.font='bold 11px system-ui';ctx.fillText(character==='mayor'?'Bæjarstjórinn':character==='cashier'?'Starfsmaður':character==='visitor'?'Gestur':characters[character].name,x+10,y+15);
 ctx.font='600 14px system-ui, sans-serif';ctx.fillStyle='#30271e';lines.forEach((t,i)=>ctx.fillText(t,x+10,y+33+i*19));ctx.restore();
}

function resetPosition() {
  doorUntil=-Infinity;
  stopParkEffects();lastShovelStroke=null;resetSodaSecret();
  hotdogShop.reset();kamar.reset();treeSprayElapsed=null;sprayTarget=null;hasExtinguisher=false;extinguisherReturn=null;grylaReported=false;grylaResolved=false;
  delete $('#play').dataset.room;
  if($('#shop-dialog').open)$('#shop-dialog').close();
  resetSpeech();mapPins.clear();guidance.reset();reports.reset();starWalk.reset();throwBonus.reset();
  $('#star-count').textContent='0/5';$('#shift-time').textContent='0:00';
  toiletIncident.reset('raven');resetTaskPace(); // No incident is active at the start of a fresh shift.
  vaktStartsAt=clock;lightningCam=null;winterStorm.reset();winterDeer.reset();renderDeerTask();winterBear.reset();bearWaveFrom=-10;bearWaveGuests=[];renderBearTask();winterSnowball.reset();snowballQuest.reset();winterTrailer.reset(player.character);winterRoamers.reset();flagCallElapsed=null;$('#test-storm').disabled=false;renderStorm();renderCallOverlay();
  snowmanPhase='waiting';$('#test-snowman').disabled=false;
  craftPhase='waiting';craftStarted=0;$('#test-craft').disabled=false;
  player.energy = startingEnergy(player.character);
  rewardedTasks.clear();taskDeadlines.clear();
  needs=NIGHT_NEEDS.initial();resetNeedFeedback();nightEvents.reset();activeTasks=new Set();if(trackedTask)setTrackedTask(null);setTaskList(false);
  updateVitals();
  Object.assign(player,WORLD.spawn,{facing:'up',step:0,moving:false});
  scene.setAttribute('aria-label','Göngusvæði '+characters[player.character].name+'. Notaðu örvar, WASD eða snertistýringuna.');
  lens.cut(player,targetScale);prints.length=0;printDistance=0;clearMovement();updateLocation();renderIncidentUI();renderShopUI();renderNightActions();renderTasks();
  nextSpeech=clock+9;
  announceNight(matchMedia('(pointer:coarse)').matches?'Gakktu að gullstjörnunni með stýripúðanum. Fimm stjörnur gefa 750 kr.':'Gakktu með örvum eða WASD. Safnaðu fimm stjörnum og fáðu 750 kr.','hint');
}
function updateSelection() {
  const key = selection.elements.character.value;
  confirmChoice.textContent = 'Velja ' + characters[key].name;
}
function showPicker() {
  titleScreen.hidden = true;
  characterScreen.hidden = false;
  updateSelection();
  pickerOptions.find(option => option.checked).focus({preventScroll:true});
}
function start(key) {
  if (active || !images.ground || !characters[key]) return;
  player.character = key;
  const {name} = characters[key];
  $('#player-name').textContent = name;
  $('#profile-art').src = document.getElementById('art-' + name).src;
  $('#map-marker').textContent = name + ' er hér';
  $('#mini').setAttribute('aria-label', 'Kort með stöðu ' + name + ' og númerum staðanna');
  scene.setAttribute('aria-label', 'Göngusvæði ' + name + '. Notaðu örvar, WASD eða snertistýringuna.');
  active = true;
  unlockParkEffects();
  if(musicEnabled.checked)stageChoir.unlock();
  titleScreen.hidden = true;
  characterScreen.hidden = true;
  scene.hidden = false;
  $('#hud').hidden = false;
  resetPosition();
  resize();
  scene.focus();
  lastTime = 0;
  animationId = requestAnimationFrame(tick);
  syncMusic();
}
function depth(dx,dy) {
  return dx*rotationSin+dy*rotationCos;
}
function project(x,y,z=0) {
  // Quantize the camera translation separately so stationary neighbours
  // move by exactly the same number of pixels as the snow under them.
  const c=camera.scale;
  return [
    Math.round(scene.width/2-(camera.x*rotationCos-camera.y*rotationSin)*c)+Math.round((x*rotationCos-y*rotationSin)*c),
    Math.round(scene.height*.55-depth(camera.x,camera.y)*camera.pitch*c)+Math.round((depth(x,y)*camera.pitch-z*camera.elevation)*c)
  ];
}
function updateMotion(dt) {
  if(clock<doorUntil||lightningCam)return;
  if (toiletIncident.phase === 'calling'||winterTrailer.locksPlayer||snowballQuest.followCat||treeSprayElapsed!==null) { clearMovement(); return; }
  const dirs=new Set([...Array.from(keys,key=>directions[key]),...Array.from(touches.values()).flat()]);
  const dx=Number(dirs.has('right'))-Number(dirs.has('left')),dy=Number(dirs.has('down'))-Number(dirs.has('up'));
  if(kamar.inside){
    const distance=kamar.move(dx,dy,dt*speedPerPoint*walkingPace()*.62);
    player.moving=distance>.001;
    if(player.moving)player.energy=Math.max(0,player.energy-dt*walkingEnergyPerSecond);
    else if(!dirs.size)player.energy=Math.min(characters[player.character].maxEnergy,player.energy+dt*restingEnergyPerSecond);
    if(dy>0&&kamar.atThreshold())interactKamar();
    return;
  }
  if(hotdogShop.inside){
    if(hotdogShop.eating){clearMovement();return;}
    const distance=hotdogShop.move(dx,dy,dt*speedPerPoint*walkingPace()*.22);
    player.moving=distance>.001;
    const before=player.energy;
    if(player.moving)player.energy=Math.max(0,player.energy-dt*walkingEnergyPerSecond);
    else if(!dirs.size)player.energy=Math.min(characters[player.character].maxEnergy,player.energy+dt*restingEnergyPerSecond);
    if(before!==player.energy)updateVitals();
    if(hotdogShop.position.y>=HOTDOG_SHOP.room.exitTarget.y-.5&&hotdogShop.nearExit()&&dy>0)leaveShop();
    return;
  }
  const length=Math.hypot(dx,dy), beforeX=player.x,beforeY=player.y;
  if(length) {
    player.facing=dx!==0&&dy===0?(dx<0?'left':'right'):(dy<0?'up':'down');
    const delta=dt*speedPerPoint*walkingPace()/length;
    const walkX=(dx*rotationCos+dy*rotationSin)*delta;
    const walkY=(-dx*rotationSin+dy*rotationCos)*delta;
    const steps=Math.ceil(delta/1.5);
    for(let n=0;n<steps;n++){
      const x=player.x+walkX/steps,y=player.y+walkY/steps;
      if(canWalk(x,y)){player.x=x;player.y=y;}
      else if(canWalk(x,player.y))player.x=x;
      else if(canWalk(player.x,y))player.y=y;
    }
  }
  const distance=Math.hypot(player.x-beforeX,player.y-beforeY);
  player.moving=distance>.001;player.step+=distance;printDistance+=distance;

  if (player.moving) {
    player.energy = Math.max(0, player.energy - dt * walkingEnergyPerSecond);
  } else if (!dirs.size) {
    player.energy = Math.min(characters[player.character].maxEnergy, player.energy + dt * restingEnergyPerSecond);
  }

  if(printDistance>=6 && distance>0) {
    const side=(Math.floor(player.step/6)%2?1:-1)*1.5/distance;
    prints.push({x:player.x+(player.y-beforeY)*side,y:player.y-(player.x-beforeX)*side,at:clock});
    if(prints.length>45) prints.shift();
    printDistance%=6;
  }
  if(player.moving&&hotdogShop.checkEntrance(player))enteredShop();
}
// Short labels preserve a full place name in the accessible description.
const shortNames=['Stígar','Jólatréð','Bakstur','Kakó','Prjón','Jólaskraut','Svellið',
  'Ljósbogar','Sviðið','Skiltið','Kamarinn','Skraut','Snjóboltar','Hreindýr','Fáninn','Eldstæðið','Pylsubar'];
function updateLocation() {
  let id=0,caption='Stígar garðsins';
  if(kamar.inside){caption='Inni í útikamrinum';id=10;}
  else if(hotdogShop.inside){caption='Pylsubarinn';id=16;}
  else{
    let best=84;
    for(const p of PLACES){
      const d=Math.hypot(player.x-p.x,player.y-p.y);
      if(d<best){caption=p.name;id=p.id;best=d;}
    }
  }
  if(caption===locationText)return;
  locationText=caption;
  const label=$('#location-name');
  label.title=label.textContent=caption;
  label.dataset.compact=shortNames[id];
}
function drawSprite(name,x,y,w,h) {
  const [sx,sy,sw,sh]=SPRITES[name];ctx.drawImage(images.sprites,sx,sy,sw,sh,Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
}
function shadow(x,y,rx,ry,alpha=.17) {
  ctx.fillStyle='rgba(39,59,96,'+alpha+')';ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
}
// Fade an occluding roof over a few world units and re-ink the actor
// above overlapping roofs. Neighbouring huts may cover the same walker.
let covered=0;
function canopy(x,y,width,height){
  if(winterTrailer.playerHidden)return;
  const [px,py]=project(player.x,player.y);
  if(y<py)return;
  const horizontal=(width*.46+camera.scale*4-Math.abs(x-px))/(camera.scale*7);
  const vertical=(height*.96-(y-py))/(camera.scale*9);
  const alpha=Math.min(1,horizontal,vertical);
  if(alpha<=0)return;
  covered=Math.max(covered,alpha);
  ctx.globalAlpha*=1-alpha*.57;
}
function drawObject(o) {
  if(o.id===16){drawShopExterior();return;}
  const [x,y]=project(o.x,o.y),frame=SPRITES[o.art],height=o.h*camera.scale*camera.elevation,width=o.h*frame[2]/frame[3]*camera.scale;
  if(x+width/2<0||x-width/2>scene.width||y<0||y-height>scene.height)return;
  ctx.save();canopy(x,y,width,height);
  shadow(x+width*.08,y,width*.32,Math.max(1.2,width*.078*camera.pitch));
  if(o.id===14)NIGHT_SCENERY.drawFlag(ctx,{x,y,width,height,time:clock,state:nightEvents.flag,lift:nightEvents.lift,reducedMotion:!motionOK,drawPole:()=>drawSprite(o.art,x-width/2,y-height,width,height)});
  else if(o.id===8)STAGE_MOTION.draw(ctx,images.sprites,frame,{x,y,width,height,time:clock,reducedMotion:!motionOK});
  else if(o.id===15)CAMPFIRE_ART.draw(ctx,{x,y,width,height,time:clock,reducedMotion:!motionOK});
  else {
    const custom=o.id===9?HUT_ART.drawSign(ctx,{x,y,width,height}):
      o.id>=2&&o.id<=5&&HUT_ART.drawHut(ctx,{art:o.art,x,y,width,height,time:clock,reducedMotion:!motionOK});
    if(!custom){
      drawSprite(o.art,x-width/2,y-height,width,height);
      NIGHT_CHARACTERS.drawBuilding(ctx,o,{x,y,width,height,time:clock,reducedMotion:!motionOK});
    }
  }
  if(o.id===1)NIGHT_TREE.draw(ctx,{x,y,width,height,time:clock,state:nightEvents.tree,reducedMotion:nightEvents.tree==='fire'?!fireMotion.checked:!motionOK});
  if(o.art==='lamp')lampHalo(x,y-height*.88,31*camera.scale,.76);
  if(o.id===15)lampHalo(x,y-height*.31,51*camera.scale,.56);
  ctx.restore();
}
// Preserve grounded locomotion when reduced decorative motion is requested.
function drawPerson(person,work=null){
  const [x,y]=project(person.x,person.y),h=27*camera.scale*(.8+.2*camera.elevation),w=h*2/3;
  const facing=work?.facing||person.facing||'down';
  const needsAtMax=person===player&&!work?needFeedback.critical():[];
  const has=id=>needsAtMax.includes(id);
  const unusual=motionOK&&person.moving&&needsAtMax.length>0;
  // Distinct visual reactions; these never rewrite direction, stop input or move the collision footprint.
  const crouch=has('hunger')?(unusual ? .38+Math.max(0,Math.sin(person.step*.78))*.28:.35):0;
  const stumble=has('thirst')&&unusual?Math.sin(person.step*.36)*1.45:0;
  const fidget=has('stress')&&unusual?(Math.floor(person.step*.95)%3-1)*1.45:0;
  const pose=person.moving?Math.floor(person.step/(has('stress')&&unusual?4.5:6.3))%4:1;
  // Most of the idle loop is still. Once in a while the actor shifts
  // their weight using the original four hand-drawn frames.
  const idle=motionOK?[0,1,2,3,2,1][Math.floor((clock+(person===player?0:1.9))%4.6*7)]||0:0;
  const frame=facing==='down'&&!person.moving?'idle'+idle:'walk_'+facing+pose;
  shadow(x,y,w*.25,Math.max(1,w*.065),.28);
  const bodyHeight=h-((work?.crouch||0)+crouch)*3.5*camera.scale;
  const bodyLean=((work?.reach||0)*(facing==='left'?-1:facing==='right'?1:0)*1.9+stumble+fidget)*camera.scale;
  drawSprite((person.character||person.id)+'_'+frame,x-w/2+bodyLean,y-bodyHeight*352/384,w,bodyHeight);
  if(needsAtMax.length)drawNeedEffects(x+w*.57,y-h*.87,needsAtMax);
}
function drawNeedEffects(x,y,ids){
  const u=Math.max(1,Math.round(camera.scale));
  const pixel=(a,b,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x)+a*u,Math.round(y)+b*u,w*u,h*u);};
  ctx.save();
  for(const id of ids){
    // Short silhouettes remain readable in reduced motion; no flashes or camera shake.
    if(id==='hunger'){pixel(0,0,7,6,'#322940');pixel(1,1,5,4,'#ffce85');pixel(2,2,1,2,'#865230');pixel(4,2,1,2,'#865230');}
    else if(id==='thirst'){pixel(2,0,3,6,'#183352');pixel(1,3,5,3,'#183352');pixel(3,1,1,4,'#9fdafa');pixel(2,3,3,2,'#64add8');pixel(3,2,1,2,'#e3fbff');}
    else{pixel(2,0,3,5,'#4d2530');pixel(2,6,3,2,'#4d2530');pixel(3,1,1,3,'#ffa789');pixel(3,6,1,1,'#ffb592');}
    x+=9*u;
  }
  ctx.restore();
}
function drawPlayer(work=null) {
  if(winterTrailer.playerHidden)return;
  const phone = toiletIncident.phoneFrame();
  if(phone){drawWorkPose('gully',phone.animation,phone.frame,player.x,player.y);return;}
  if(winterBear.wearing){
    const [x,y]=project(player.x,player.y),height=34*camera.scale*(.8+.2*camera.elevation);
    shadow(x,y,height*.31,Math.max(1,height*.065),.31);
    WINTER_BEAR.drawWear(ctx,{x,y,height,facing:player.facing,moving:player.moving,step:player.step,
      waving:!winterStorm.active&&clock-bearWaveFrom<1.4,waveTime:clock-bearWaveFrom,reducedMotion:!motionOK});
    return;
  }
  drawPerson(player,work);
}
// Small, opaque clusters keep the item identifiable on snow and on phone screens.
const extinguisherArt=[
  '..........rrR.....',
  '.......bbRRr......',
  '....sssbhhRRr.....',
  '..KKKKbbygbrr.....',
  '.KHHHKkbbyb.......',
  '.KHHHkkbrrb.......',
  '.KkkKbbbRRb.......',
  '..KKK.bhRRrb......',
  '.....brhRRrrb.....',
  '.....brhRRRrb.....',
  '.....brhwwRrb.....',
  '.....brhWwRrb.....',
  '.....brhwnRrb.....',
  '.....brhWWRrb.....',
  '.....brhRRRrb.....',
  '.....brhRRRrb.....',
  '.....brrRRrrb.....',
  '......brrrrb......',
  '.......bbbb.......'
];
const extinguisherColors={
  b:'#39252d',r:'#a32930',R:'#e74c49',h:'#ff8375',y:'#d9a754',g:'#459478',
  K:'#202a36',H:'#52616e',k:'#354250',s:'#87949c',w:'#e8ded2',W:'#fff7e8',n:'#49667d'
};
function drawExtinguisher(){
  if(treeSprayElapsed===null||!sprayTarget||winterTrailer.playerHidden)return;
  const [px,py]=project(player.x,player.y),[tx,ty]=project(sprayTarget.x,sprayTarget.y,sprayTarget.id==='gryla'?17:14);
  const facing=tx>px?1:-1,u=Math.max(.75,camera.scale*.8);
  const gripX=px+facing*9*u,gripY=py-16*u;
  const nozzleX=gripX+facing*9*u,nozzleY=gripY+4*u;
  const dx=tx-nozzleX,dy=ty-nozzleY,length=Math.hypot(dx,dy)||1;
  // Quantized spray clusters start light blue and build to an opaque white plume.
  ctx.save();
  const phase=motionOK?treeSprayElapsed*2.75:treeSprayElapsed*1.7;
  for(let i=0;i<28;i++){
    const t=(i/28+phase)%1, spread=((i*17)%11-5)/5*(1+9*t)*u;
    const x=Math.round(nozzleX+dx*t-dy/length*spread),y=Math.round(nozzleY+dy*t+dx/length*spread);
    const w=Math.max(2,Math.round((2+5*t)*u)),h=Math.max(2,Math.round((1+3*t)*u));
    ctx.globalAlpha=.86-.35*t;
    ctx.fillStyle=i%4===0?'#acc8dd':i%3===0?'#d8f0ff':'#f6fbff';
    ctx.fillRect(x-w/2,y-h/2,w,h);
    if(t>.35&&i%2===0){ctx.fillStyle='#fff';ctx.fillRect(x,y-2*u,Math.max(1,w*.55),Math.max(1,h*.6));}
  }
  ctx.globalAlpha=1;
  drawExtinguisherSprite(gripX,gripY,u,facing);
  ctx.restore();
}
function drawExtinguisherStand(){
  const [x,y]=project(extinguisherStand.x,extinguisherStand.y),u=Math.max(.65,camera.scale*.66);
  shadow(x,y,4*u,Math.max(1,1.2*u),.3);
  drawExtinguisherSprite(x,y-18*u,u,1);
}
function drawExtinguisherSprite(gripX,gripY,u,facing){
  if(extinguisherSprite&&extinguisherSprite.complete&&extinguisherSprite.naturalWidth>0){
    const h=Math.max(6,Math.round(20*u)),w=Math.max(5,Math.round(h*128/160));
    ctx.save();
    ctx.translate(Math.round(gripX),Math.round(gripY+9*u));
    if(facing<0)ctx.scale(-1,1);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(extinguisherSprite,Math.round(-w/2),Math.round(-h/2),w,h);
    ctx.restore();
    return;
  }
  ctx.save();
  for(let y=0;y<extinguisherArt.length;y++)for(let x=0;x<extinguisherArt[y].length;x++){
    const color=extinguisherColors[extinguisherArt[y][x]];
    if(!color)continue;
    const a=Math.round(gripX-facing*(x-10)*u),b=Math.round(gripX-facing*(x-9)*u);
    const top=Math.round(gripY+y*u),bottom=Math.round(gripY+(y+1)*u);
    ctx.fillStyle=color;ctx.fillRect(Math.min(a,b),top,Math.max(1,Math.abs(a-b)),Math.max(1,bottom-top));
  }
  ctx.restore();
}
function drawWorkPose(character, animation, frame, worldX, worldY, flip=false) {
  const [x,y]=project(worldX,worldY),h=27*camera.scale*(.8+.2*camera.elevation),w=h*2/3;
  const [sx,sy,sw,sh]=INCIDENT_SPRITES[character+'_'+animation+frame];
  shadow(x,y,w*.25,Math.max(1,w*.065),.28);
  ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1);
  ctx.drawImage(images.incident,sx,sy,sw,sh,Math.round(-w/2),Math.round(-h*352/384),Math.round(w),Math.round(h));
  ctx.restore();
}
function drawHelper(npc,work=null) {
  drawPerson(npc,work);
  if(work){
    const [x,y]=project(npc.x,npc.y);
    ctx.fillStyle='#14273c';ctx.fillRect(x-13,y+4,26,4);
    ctx.fillStyle='#a9e8b9';ctx.fillRect(x-12,y+5,24*Math.min(1,toiletIncident.elapsed/TOILET_TASK.workDuration),2);
  }
}
function drawIncidentMarker() {
  if(toiletIncident.phase==='inactive')return;
  const [x,y]=project(1437,1493,48);
  if(x<12||x>scene.width-12||y<12||y>scene.height-12)return;
  ctx.save();ctx.fillStyle=toiletIncident.phase==='complete'?'#a9e8b9':'#ffe2a0';
  ctx.strokeStyle='#263952';ctx.lineWidth=2;ctx.fillRect(x-12,y-9,24,18);ctx.strokeRect(x-12,y-9,24,18);
  ctx.fillStyle='#14273c';ctx.font='bold 12px system-ui';ctx.textAlign='center';
  ctx.fillText(toiletIncident.phase==='complete'?'✓':'10',x,y+5);ctx.restore();
}
// All eight archways have the same profile. Rasterise the metal and
// bulbs together once per zoom, then depth-sort the eight independent spans.
let archSprite=null;
function buildArch(c){
  const w=Math.ceil(34*c),h=Math.ceil(46*c);
  const canvas=document.createElement('canvas');
  canvas.width=2*w+2;canvas.height=h+Math.ceil(21*c);
  const brush=canvas.getContext('2d');
  brush.imageSmoothingEnabled=false;
  const points=Array.from({length:29},(_,i)=>{
    const t=Math.PI*i/28,side=-Math.cos(t);
    const x=side*25,y=-side*10;
    return [w+Math.round((x*rotationCos-y*rotationSin)*c),
      h+Math.round((depth(x,y)*camera.pitch-Math.sin(t)*35*camera.elevation)*c)];
  });
  brush.beginPath();
  for(const [i,p] of points.entries())if(i)brush.lineTo(...p);else brush.moveTo(...p);
  brush.strokeStyle='#455d7f';brush.lineWidth=Math.max(1,2.4*c);brush.stroke();
  brush.strokeStyle='#c2d0e4';brush.lineWidth=Math.max(1,1.4*c);brush.stroke();
  const size=Math.round(12*c);
  for(let i=0;i<points.length;i+=2){
    const [x,y]=points[i];
    if(i%4===0){
      brush.globalAlpha=.55;brush.drawImage(warmLight,x-(size>>1),y-(size>>1),size,size);
      brush.globalAlpha=1;
    }
    brush.fillStyle='#d4eaff77';brush.fillRect(Math.round(x-2*c),Math.round(y-2*c),Math.round(4*c),Math.round(4*c));
    brush.fillStyle='#fffbed';brush.fillRect(Math.round(x-.7*c),Math.round(y-c),Math.round(1.5*c),Math.round(1.6*c));
  }
  return {c,w,h,canvas};
}
function drawArch(o){
  const c=camera.scale,[x,y]=project(o.x,o.y);
  if(y<-21*c||y>scene.height+46*c||x<-34*c||x>scene.width+34*c)return;
  if(!archSprite||Math.abs(archSprite.c-c)>.004)archSprite=buildArch(c);
  const [px,py]=project(player.x,player.y);
  const near=Math.min(1,(31*c-Math.abs(x-px))/(7*c),(41*c-(y-py))/(7*c));
  ctx.save();
  if(near>0&&y>=py)ctx.globalAlpha=1-.78*near;
  ctx.drawImage(archSprite.canvas,x-archSprite.w,y-archSprite.h);
  ctx.restore();
}
// The adult and child share an easy circuit; the third skater takes a wider,
// faster lane. Fractions are measured inside the slanted rink, not the screen.
const rinkLanes=Object.freeze([
  {id:'adult',u:.215,v:.31,angle:-.4,speed:.38,gait:4.4},
  {id:'child',u:.245,v:.35,angle:-.94,speed:.38,gait:5.4},
  {id:'teen',u:.37,v:.43,angle:2.3,speed:.55,gait:6.1}
]);
function rinkSkaters(time,reduced=false){
  const [a,b,c,d]=RINK;
  function at(lane,t){
    const u=.5+lane.u*Math.cos(t), v=.5+lane.v*Math.sin(t);
    return a.map((z,k)=>(1-v)*((1-u)*z+u*b[k])+v*((1-u)*d[k]+u*c[k]));
  }
  const duration=Math.max(0,time)*(reduced?.56:1);
  return rinkLanes.map(lane=>{
    const t=duration*lane.speed+lane.angle,[x,y]=at(lane,t),[nx,ny]=at(lane,t+.015);
    const dx=nx-x,dy=ny-y;
    return {id:lane.id,x,y,heading:Math.atan2(depth(dx,dy)*camera.pitch,dx*rotationCos-dy*rotationSin),phase:duration*lane.gait};
  });
}
function drawRinkSkaters(){
  if(winterStorm.active)return;
  const c=camera.scale;
  const skaters=rinkSkaters(clock-vaktStartsAt,!motionOK).sort((a,b)=>depth(a.x-b.x,a.y-b.y));
  for(const o of skaters){
    const [x,y]=project(o.x,o.y);
    if(x < -44*c||x > scene.width+44*c||y < -15*c||y > scene.height+48*c)continue;
    shadow(x,y,8*c,2.2*c,.22);
    drawSkaterArt(ctx,x,y,c,o.id,o.heading,o.phase);
  }
}
function shovelWorkState(){
  const manual=winterTrailer.playerWorkPose;
  if(manual)return {body:player,elapsed:manual.elapsed};
  if(toiletIncident.phase==='working'&&winterTrailer.phase==='staged'&&winterTrailer.helper)
    return {body:winterTrailer.helper,elapsed:toiletIncident.elapsed};
  return null;
}
let lastShovelStroke=null;
function updateShovelEffect(){
  const work=shovelWorkState();
  if(!work){
    if(lastShovelStroke!==null)stopParkEffect('shovel');
    lastShovelStroke=null;
    return;
  }
  const cycle=WINTER_TRAILER.cycleSeconds;
  // Move the recording's final snow thud close to the load reaching the bed.
  const shifted=work.elapsed-.16;
  if(shifted<0)return;
  const stroke=Math.floor(shifted/cycle);
  if(stroke===lastShovelStroke)return;
  lastShovelStroke=stroke;
  const distance=Math.hypot(work.body.x-player.x,work.body.y-player.y);
  if(shifted-stroke*cycle<.13&&distance<145&&!kamar.inside&&!hotdogShop.inside)
    playParkEffect('shovel',.64*(1-distance/145));
}
function draw() {
  if(kamar.inside){drawNightKamar(ctx,scene,kamar,player,drawSprite,winterBear);return;}
  if(hotdogShop.inside){drawShopInterior();return;}
  covered=0;
  const c=camera.scale,p=camera.pitch, [ox,oy]=project(0,0);
  ctx.fillStyle='#98b2cd';ctx.fillRect(0,0,scene.width,scene.height);
  ctx.save();
  ctx.transform(rotationCos*c,rotationSin*p*c,-rotationSin*c,rotationCos*p*c,ox,oy);
  ctx.drawImage(images.ground,0,0,WORLD.width,WORLD.height);
  ctx.restore();
  lightSnow();
  for(const f of prints){
    if(clock-f.at>7)continue;
    const [x,y]=project(f.x,f.y);
    const age=clock-f.at;
    ctx.fillStyle='rgba(58,89,132,'+(.37*(1-age/7))+')';
    ctx.fillRect(x,y,Math.round(2*c),Math.round(1.7*c));
    if(motionOK&&age<.22){
      // Three grains kicked up by the heel, fixed to the snow as the camera moves.
      const t=age/.22;
      ctx.fillStyle='rgba(239,251,255,'+(.86*(1-t))+')';
      for(let i=-1;i<=1;i++){
        ctx.fillRect(x+Math.round((i*4*t+1)*c),y-Math.round((3+2*(1-Math.abs(i)))*c*t*(1.8-t)),2,2);
      }
    }
  }
  NIGHT_SCENERY.drawRink(ctx,RINK,project,camera.scale,drawRinkSkaters);
  drawStarWalk();
  const helper=winterTrailer.helper;
  const work=shovelWorkState(),shovelBody=work?.body??null;
  const shovelWork=work?winterTrailer.workPose(work.body,work.elapsed):null;
  const kids=winterStorm.active&&!snowballQuest.followCat?[]:winterSnowball.kids.filter(k=>!snowballQuest.hideTarget||k.id!==snowballQuest.target);
  const front=[...scenery,...(!hasExtinguisher?[extinguisherStand]:[]),snowman,craftTree,craftChild,...(craftPhase==='lost'?[craftOrnament]:[]),...(snowmanPhase==='lost'?[fallenCarrot]:[]),...kids,...(winterDeer.phase==='idle'?NIGHT_CHARACTERS.reindeer(clock,!deerMotion.checked):winterDeer.deer),
    ...winterRoamers.entities(),...winterTrailer.poses,player,...(helper?[helper]:[])].sort((a,b)=>depth(a.x-b.x,a.y-b.y));
  for(const o of front){if(o===player)drawPlayer(shovelBody===player?shovelWork:null);else if(o===helper)drawHelper(o,shovelWork);else if(o.kind==='arch')drawArch(o);
    else if(o.kind==='winter-roamer'||o.kind==='winter-guest')winterRoamers.draw(ctx,o,{scale:camera.scale,elevation:camera.elevation,reducedMotion:!motionOK,shadow,viewport:scene});
    else if(o===craftTree||o===craftChild||o===craftOrnament){
      const [x,y]=project(o.x,o.y);
      if(x>-90&&x<scene.width+90&&y>-20&&y<scene.height+90){
        if(o===craftTree){
          ctx.save();canopy(x,y,c*34,c*49);
          drawCraftTree(ctx,x,y,c,craftHasOrnament(),clock,!motionOK);
          ctx.restore();
        }
        else if(o===craftChild)drawCraftChild(ctx,x,y,c,clock,!motionOK);
        else drawCraftOrnament(ctx,x,y-3*c,c);
      }
    }
    else if(o.kind==='snowman'||o.kind==='snowman-carrot'){
      const [x,y]=project(o.x,o.y);
      if(x>-80&&x<scene.width+80&&y>-20&&y<scene.height+90){
        if(o===snowman)drawSnowmanArt(ctx,x,y,!snowmanActive(),36*c);
        else drawSnowmanCarrot(ctx,x,y,9*c);
      }
    }
    else if(o.kind==='winter-tow-car'||o.kind==='winter-tow-trailer')WINTER_TRAILER.draw(ctx,o,{project,scale:camera.scale});
    else if(o.kind==='extinguisher-stand')drawExtinguisherStand();
    else if(o.kind==='winter-kid')winterSnowball.drawKid(ctx,o,{project,scale:camera.scale});
    else if(o.kind==='night-rink-speaker')NIGHT_SCENERY.drawSpeaker(ctx,o,project,camera.scale,camera.elevation);
    else if(o.kind==='night-pen')NIGHT_CHARACTERS.drawPenPart(ctx,o,project,camera.scale,winterDeer.phase);
    else if(o.kind==='night-reindeer'){
      const [x,y]=project(o.x,o.y);
      if(x>-55&&x<scene.width+55&&y>-20&&y<scene.height+75)
        NIGHT_CHARACTERS.drawReindeer(ctx,o,{x,y,scale:camera.scale,flip:project(o.x+o.dx*4,o.y+o.dy*4)[0]<x});
    }else drawObject(o);}
  if(craftPhase==='wind'){
    const t=Math.min(1,Math.max(0,(clock-craftStarted)/craftFlight));
    const [x,y]=project(craftTree.x,craftTree.y),[lx,ly]=project(craftOrnament.x,craftOrnament.y);
    const fromX=x+2*c,fromY=y-24*c;
    const ox=fromX+(lx-fromX)*t,oy=fromY+(ly-3*c-fromY)*t-(motionOK?12:4)*Math.sin(t*Math.PI)*c;
    if(motionOK){
      ctx.fillStyle='#e8f3fa';ctx.fillRect(Math.round(ox-16*c),Math.round(oy+2*c),9*c,c);
      ctx.fillRect(Math.round(ox-26*c),Math.round(oy-3*c),6*c,c);
    }
    drawCraftOrnament(ctx,ox,oy,(.85+.15*t)*c);
  }
  if(covered>0&&!winterTrailer.playerHidden){
    ctx.save();ctx.globalAlpha=covered*.86;
    drawPlayer(shovelBody===player?shovelWork:null);
    ctx.restore();
  }
  drawExtinguisher();
  if(shovelWork)WINTER_TRAILER.drawShovel(ctx,shovelWork,{project,scale:camera.scale,reducedMotion:!motionOK});
  if(!winterStorm.active)winterSnowball.drawEffects(ctx,{project,scale:camera.scale,reducedMotion:!motionOK});
  drawIncidentMarker();
  if(winterStorm.active) WINTER_STORM.draw(ctx,scene.width,scene.height,clock,!motionOK);
  else {
    const weatherTime=clock*(motionOK?1:.34);
    ctx.fillStyle=motionOK?'rgba(248,252,255,.82)':'rgba(248,252,255,.66)';
    for(let i=0;i<(motionOK?42:22);i++) {
      const x=(i*117.31+weatherTime*(15+i%5))%scene.width;
      const y=(i*71.17+weatherTime*(23+i%7*2))%scene.height;
      ctx.fillRect(Math.floor(x),Math.floor(y),i%4===0?3:2,i%4===0?2:1);
    }
  }
  if(winterBear.wearing&&!winterStorm.active&&clock-bearWaveFrom<1.35){
    const lift=motionOK?(clock-bearWaveFrom)*7:0;
    for(const guest of bearWaveGuests){const [x,y]=project(guest.x,guest.y,30+lift);WINTER_DEER.marker(ctx,x,y,'♥');}
  }
  if(lightningCam?.kind==='tree'&&lightningCam.flash>0){
    const [tx,ty]=project(firePlace.x,firePlace.y,38);
    WINTER_DEER.drawStrike(ctx,tx,ty,lightningCam.flash,Math.max(.72,camera.scale),!motionOK);
  }
  if(winterDeer.active){
    const [gx,gy]=project(deerGate.x,deerGate.y,20);
    WINTER_DEER.marker(ctx,gx,gy,winterDeer.gateBroken?'!':'↵');
    const [sx,sy]=project(deerGate.x,deerGate.y,9);
    if(sx>=18&&sx<=scene.width-18&&sy>=64&&sy<scene.height-16)WINTER_DEER.drawStrike(ctx,sx,sy,winterDeer.flash,Math.max(.72,camera.scale),!motionOK);
    else WINTER_DEER.drawDistantStrike(ctx,sx,sy,scene.width,scene.height,winterDeer.flash,!motionOK);
    if(!winterDeer.gateBroken)for(const d of winterDeer.deer.filter(o=>['loose','follow'].includes(o.state))){
      const [x,y]=project(d.x,d.y,42);WINTER_DEER.marker(ctx,x,y,d.state==='follow'?'↵':String(d.i+1));
    }
 }
 drawSnowballQuest();
 drawTaskGuide();
}
function drawSnowballQuest(){
  const lead=snowLeader(),cat=yuleCat();
  const marked=snowballQuest.phase==='leader'?lead:snowballQuest.phase==='cat'?cat:null;
  if(marked&&!winterStorm.active){const [x,y]=project(marked.x,marked.y,37);WINTER_DEER.marker(ctx,x,y,'!');}
  function bubble(point,label,z){
    const [x,y]=project(point.x,point.y,z);ctx.save();ctx.font='bold 14px system-ui';
    const w=ctx.measureText(label).width+14;
    ctx.fillStyle='#fff5de';ctx.strokeStyle='#293243';ctx.lineWidth=2;
    ctx.fillRect(x-w/2,y-22,w,20);ctx.strokeRect(x-w/2,y-22,w,20);
    ctx.beginPath();ctx.moveTo(x-4,y-2);ctx.lineTo(x,y+4);ctx.lineTo(x+4,y-2);ctx.fill();ctx.stroke();
    ctx.fillStyle='#342e3e';ctx.textAlign='center';ctx.fillText(label,x,y-7);ctx.restore();
  }
  if(snowballQuest.laughing&&!winterStorm.active&&lead)bubble(lead,'Ha ha ha!',28);
  const puff=snowballQuest.puff;
  if(puff){
    const [x,y]=project(puff.x,puff.y,12),s=Math.max(.8,camera.scale);
    const p=motionOK?puff.progress:.24;
    ctx.save();ctx.globalAlpha=motionOK?Math.min(1,(1-p)*2.7):1;
    for(let i=0;i<9;i++){
      const a=i*2.4,r=(6+p*15)*s;
      ctx.fillStyle=i%2?'#e1ebf4':'#fffbea';ctx.beginPath();
      ctx.arc(x+Math.cos(a)*r,y+Math.sin(a)*r*.62,(5+i%4)*s,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();bubble(cat||puff,'GLÚPS!',38);
  }
}
function tick(time){
  if(!active)return;
  ensureMusicLoop();
  let dt=lastTime?Math.max(0,Math.min((time-lastTime)/1000,.125)):0;lastTime=time;
  if(document.hidden)dt=0;
  if(sodaCinema){drawSodaCinema(dt);if(active)animationId=requestAnimationFrame(tick);return;}
  const paused=document.hidden||!!document.querySelector('dialog[open]')||!taskList.hidden;
  if(!paused){
    // Subdivide long frames. A 30 Hz display and a 120 Hz display should
    // cover the same distance and never tunnel through a narrow obstacle.
    const steps=Math.max(1,Math.ceil(dt*60-1e-8));
    const elapsed=dt;
    for(let pass=0;pass<steps;pass++){
    dt=elapsed/steps;
    // Let simulation resolve a quest on the exact boundary, never after it.
    dt=Math.min(dt,Math.max(0,nextTaskDeadline()-clock));
    clock+=dt;updateLightningCam(dt);updateMotion(dt);updateTreeSpray(dt);updateIncident(dt);updateTaskStarts(dt);
    for(const notice of winterTrailer.update(dt,{player,helperProgress:toiletIncident.phase==='working'?toiletIncident.elapsed/TOILET_TASK.workDuration:null}))announceNight(notice);
    updateShovelEffect();updateTreeFireEffect();
    const indoors=kamar.inside||hotdogShop.inside;
    for(const notice of winterDeer.update(dt,indoors||winterTrailer.playerHidden?null:player,deerMotion.checked))announceNight(notice);
    renderDeerTask();
    const bearNotice=winterBear.update(dt,{elapsed:-1,outdoors:!indoors&&!winterTrailer.locksPlayer&&toiletIncident.phase!=='calling',visitorsClosed:winterStorm.active});
    if(bearNotice)announceNight(bearNotice);
    renderBearTask();
    winterRoamers.update(dt,{player,inside:indoors,helperActive:!['parked','gone'].includes(winterTrailer.phase),
      visitorsClosed:winterStorm.active,pace:winterSnowball.pace,catScene:snowballQuest.followCat,
      catTarget:snowballQuest.phase==='pursuit'?snowLeader():null,mayorCalling:mayorCalling()});
    updatePatrolSpeech();updateMayorSpeech();updateVisitorSpeech();
    for(const event of snowballQuest.update(dt,{cat:yuleCat(),kids:winterSnowball.kids})){
      if(event==='seek-cat')announceNight('„Ha ha ha!“ Krakkarnir halda áfram. Talaðu við Jólaköttinn.');
      if(event==='retry')announceNight('Jólakötturinn missti af foringjanum. Þú getur talað við köttinn aftur.');
      if(event==='complete'){clearMovement();announceNight('Krakkarnir hættu að kasta í gestina.');}
    }
    const wanderers=winterRoamers.entities();
    winterSnowball.update(dt,{enabled:!winterStorm.active&&!snowballQuest.followCat,throwing:!snowballQuest.stopThrowing,
       hiddenKid:snowballQuest.hideTarget?snowballQuest.target:null,
      threat:wanderers.find(o=>o.id==='gryla'&&!o.frozen),
      targets:[...wanderers.filter(o=>o.kind==='winter-guest'||o.id==='mayor'||o.character),...(indoors||winterTrailer.playerHidden?[]:[player])],
      onHit:(target,fresh)=>{if(target===player&&fresh)announceNight('Snjóbolti! Þú hægir á þér í 30 sekúndur.');}
    });
    const meal=hotdogShop.update(dt,player,characters[player.character].maxEnergy);
    if(meal?.kind==='coffee'){NIGHT_NEEDS.satisfy(needs,'drink',player.character);sayLine('Kaffið var gott! Þorstinn minnkaði.');}
    else if(meal){NIGHT_NEEDS.satisfy(needs,'hotdog',player.character);sayLine('Orka +'+Math.round(meal.restored)+'. Hungrið minnkaði.');}
    const trouble=Number(['calling','enroute','working'].includes(toiletIncident.phase))+nightEvents.pressure;
    NIGHT_NEEDS.tick(needs,dt,{moving:player.moving,trouble,byFire:!kamar.inside&&!hotdogShop.inside&&!player.moving&&closeToPlace(15,29)});
    if(!indoors&&!winterTrailer.locksPlayer&&!snowballQuest.followCat&&starWalk.collect(player,clock)){
      const all=starWalk.count===starWalk.lights.length;
      const count=starWalk.count+'/5';
      $('#star-count').textContent=count;
      playCue(all?'all':'star');
      const restored=Math.min(5,characters[player.character].maxEnergy-player.energy);
      player.energy+=restored;
      if(all){hotdogShop.earnStarBonus();announceNight('Allar fimm stjörnurnar! Þú færð 750 kr.','success');}
      else announceNight('Gullstjarna '+count+(restored>=.5?'  ·  Orka +'+Math.round(restored):'  ·  Full orka'),'success');
    }
    const focus=snowballQuest.followCat?yuleCat()||player:player;
    if(!indoors&&!lightningCam)lens.follow(focus,dt,targetScale,scene.width,scene.height,motionOK);
    if(pass===steps-1 || clock>=nextTaskDeadline()-deadlineEpsilon){
      updateVitals();updateLocation();renderShopUI();renderNightActions();renderTasks();mapPins.arrive();
      if(!active)return;
    }
    }
    dt=elapsed;
    const timeLabel=taskTimeLabel(Math.floor(clock-vaktStartsAt));
    if($('#shift-time').textContent!==timeLabel)$('#shift-time').textContent=timeLabel;
    reports.present(dt);
  }
  const choirLevel=stageChoir.update({time:clock,distance:hotdogShop.inside||kamar.inside||winterStorm.active?Infinity:Math.hypot(player.x-807,player.y-552),
    enabled:musicEnabled.checked,paused});
  // Let calls sit above the music without abrupt jumps or a stream of
  // redundant volume events while the mixer is steady.
  const inCall=mayorCalling()||toiletIncident.phase==='calling';
  const targetVolume=(inCall ? .16 : .4)*(1-choirLevel);
  const change=targetVolume-music.volume;
  if(!paused&&Math.abs(change)>.0001){
    music.volume=Math.abs(change)<.002?targetVolume:
      Math.min(1,Math.max(0,music.volume+change*(1-Math.exp(-9*dt))));
  }
  if(active){
    if(!paused){draw();drawSpeech();}
    animationId=requestAnimationFrame(tick);
  }
}
function mapObjectives(){
  const entries=[];
  const place=(id,placeId,description,point=null)=>{
    const fixed=PLACES.find(p=>p.id===placeId);
    entries.push({id,placeId,point:point||fixed,description});
  };
  if(manualJob())place('toilet',10,'Bíllinn og kerran eru sunnan við svellið.',WINTER_TRAILER.config.park);
  if(!['inactive','complete'].includes(toiletIncident.phase))place('toilet',10,'10 · Kamarinn við svellið. Gakktu meðfram svellinu að dyrunum.',NIGHT_KAMAR.door);
  if(winterStorm.active)place('storm',13,'13 · Garðurinn er lokaður gestum í snjóbylnum.',deerGate);
  if(winterDeer.active)place('deer',13,winterDeer.gateBroken?'13 · Hreindýrahliðið. Lagaðu hliðið fyrst.':'13 · Hreindýrahliðið. Númer við laus dýr sýna þau sem á eftir að leiða heim.',deerGate);
  if(winterBear.phase==='performing'){
    const guest=nextBearGuest();
    if(guest)entries.push({id:'bear',placeId:null,point:guest,mark:'V',description:'V · Veifaðu til gesta með F. Þú hefur heilsað '+winterBear.waves+' af '+winterBear.waveGoal+'.'});
  }else if(['reported','return'].includes(winterBear.phase)){
    place('bear',10,winterBear.phase==='return'?'10 · Skilaðu búningnum á snagann.':'10 · Ísbjarnarbúningurinn er á snaganum hægra megin inni í kamrinum.',NIGHT_KAMAR.door);
  }
  if(extinguisherReturn==='tree'||nightEvents.tree==='fire'&&(!hasExtinguisher||extinguisherReturn))
    entries.push({id:'tree',placeId:2,point:extinguisherStand,mark:'T',description:extinguisherReturn
      ?'T · Skilaðu slökkvitækinu við Baksturskofann (staður 2).':'T · Slökkvitæki við hægri enda Baksturskofans (staður 2).'});
  else if(nightEvents.tree==='sparks'||nightEvents.tree==='fire')place('tree',1,nightEvents.tree==='fire'?'1 · Jólatréð. Notaðu slökkvitækið.':'1 · Jólatréð. Slökktu á ljósunum.');
  if(grylaTaskActive())entries.push(hasExtinguisher&&!extinguisherReturn?
    {id:'gryla',placeId:null,point:roamingGryla(),mark:'G',description:'G · Grýla. Notaðu slökkvitækið.'}:
    {id:'gryla',placeId:2,point:extinguisherStand,mark:'T',description:'T · '+grylaQuestText});
  if(extinguisherReturn==='gryla')
    entries.push({id:'returnTool',placeId:2,point:extinguisherStand,mark:'T',description:'T · Skilaðu slökkvitækinu við Baksturskofann (staður 2).'});
  if(flagBriefed()&&(nightEvents.flag==='down'||nightEvents.flag==='hoisting'))place('flag',14,'14 · Fánastöngin. Hífðu fánann upp.');
  if(snowballQuest.active){
    const cat=snowballQuest.phase==='cat'||snowballQuest.followCat;
    const who=cat?yuleCat():snowLeader();
    if(who)entries.push({id:'snowballs',placeId:cat?null:12,point:who,mark:cat?'K':'S',
      description:cat?(snowballQuest.followCat?'K · Jólakötturinn er að elta foringjann.':'K · Jólakötturinn. Gakktu að honum og talaðu við hann.')
        :'S · Snjóboltaforinginn við stað 12. Biddu krakkana að hætta.'});
  }
  if(snowmanActive())entries.push({id:'snowman',placeId:null,point:snowmanObjective(),mark:'N',
    description:snowmanPhase==='lost'?'N · Taktu upp gulrótina hjá snjókarlinum.':'N · Settu gulrótina aftur á snjókarlinn.'});
  if(craftActive())entries.push({id:'craft',placeId:craftPhase==='carried'?11:null,point:craftObjective(),mark:craftPhase==='carried'?null:'J',
    description:craftPhase==='carried'?'J · Hengdu skrautið aftur á litla tréð (staður 11).':'J · Taktu upp fokna jólaskrautið.'});
  return entries;
}
const hudClearance=createHudClearance(scene);
const guidance=createGuideRoute(canWalk,(from,to)=>winterRoamers.detour(from,to));
function nextObjective(target){
  if(target.id==='storm')return {x:deerGate.x+16,y:deerGate.y};
  if(target.id!=='deer')return target.point;
  const gate={x:deerGate.x+16,y:deerGate.y};
  if(winterDeer.phase!=='herd'||winterDeer.deer.some(d=>d.state==='follow'||d.state==='return'))return gate;
  const distance=d=>Math.hypot(d.x-player.x,d.y-player.y);
  return winterDeer.deer.filter(d=>d.state==='loose').sort((a,b)=>distance(a)-distance(b))[0]||gate;
}
function taskGuide(){
  const pin=mapPins.selected,guideId=pin?.id||trackedTask;
  if(!guideId||lightningCam||snowballQuest.followCat||winterTrailer.locksPlayer||hotdogShop.inside||kamar.inside)return null;
  if(guideId==='toilet'&&!manualJob()&&toiletIncident.phase!=='reported')return null;
  if(guideId==='bear'&&winterBear.phase==='performing'&&(winterStorm.active||nearbyBearGuests().length))return null;
  if(guideId==='deer'&&winterDeer.flash>0)return null; // the lightning already points there
  const target=pin||mapObjectives().find(o=>o.id===guideId);
  if(!target)return null;
  const goal=nextObjective(target);
  if(Math.hypot(goal.x-player.x,goal.y-player.y)<=(pin?6:guideId==='craft'?craftReach():14))return null;
  const route=guidance.path(player,goal,guideId,winterDeer.gateClosed);
  const point=route.length>1?route[0]:goal;
  const [x,y]=project(point.x,point.y), scale=camera.scale;
  const compact=scene.height<360;
  const top=compact?76:scene.height<480?86:109;
  const bottom=Math.max(top+20,scene.height-(compact?73:scene.height<480?88:148));
  const left=26,right=scene.width-26;
  if(right<=left||bottom>=scene.height-14)return null;
  // The full arrow, including its stroke, stays outside the rendered footprint.
  const frame=point.art&&SPRITES[point.art];
  const snow=point===snowman,carrot=point===fallenCarrot||point===craftOrnament,tool=point===extinguisherStand;
  const halfWidth=(point!==goal?4:frame?point.h*frame[2]/frame[3]/2+6:snow?18:carrot?6:tool?12:37)*scale;
  const height=(point!==goal?4:frame?point.h*camera.elevation+10:snow?38:carrot?6:tool?24:55)*scale;
  const foot=(carrot?2:5)*scale;
  const gap=16+Math.min(34,Math.max(12,13*scale));
  const box={left:x-halfWidth,right:x+halfWidth,top:y-height,bottom:y+foot};
  const [actorX,actorY]=project(player.x,player.y);
  const fits=(px,py)=>px>=left&&px<=right&&py>=top&&py<=bottom&&
    (Math.abs(px-actorX)>13*scale+14||py<actorY-30*scale-15||py>actorY+17)&&
    hudClearance.free(px-15,py-15,30,30);
  const clear=(px,py)=>px<=box.left-gap||px>=box.right+gap||py<=box.top-gap||py>=box.bottom+gap;
  const edge=x<0||x>scene.width||y<0||y>scene.height;
  const toward=(px,py)=>{
    const [tx,ty]=edge?[x,y]:[x,y-Math.min(8*scale,height/2)];
    return {x:px,y:py,angle:Math.atan2(ty-py,tx-px),id:guideId,edge};
  };
  if(point.turn){
    // A short corner hint points OUT along the next stride. An arrow
    // aimed back at a nearby point would tell the player to reverse.
    const angle=Math.atan2(y-actorY,x-actorX);
    const radius=Math.max(40,(y<actorY?33:18)*scale+18);
    for(const r of [radius,radius+14,radius+28,36]){
      const px=Math.round(actorX+r*Math.cos(angle)),py=Math.round(actorY+r*Math.sin(angle));
      if(fits(px,py))return {x:px,y:py,angle,id:guideId,edge:false};
    }
  }
  if(point!==goal&&!edge&&fits(x,y)&&Math.hypot(x-scene.width/2,y-scene.height*.55)>46){
    const [nx,ny]=project(route[1].x,route[1].y);
    return {x,y,angle:Math.atan2(ny-y,nx-x),id:guideId,edge:false};
  }
  if(edge){
    const cx=(left+right)/2,cy=(top+bottom)/2,dx=x-cx,dy=y-cy;
    const step=Math.min((right-cx)/Math.max(.001,Math.abs(dx)),(bottom-cy)/Math.max(.001,Math.abs(dy)));
    const px=cx+dx*step,py=cy+dy*step;
    if(fits(px,py)&&clear(px,py))return toward(px,py);
    // A very short display may put the clock or D-pad in that slot.
    // Move along the edge and keep pointing at the actual waypoint.
    for(let offset=8;offset<=Math.max(right-left,bottom-top);offset+=8){
      for(const [ax,ay] of [[px,py+offset],[px,py-offset],[px+offset,py],[px-offset,py]]){
        if(fits(ax,ay)&&clear(ax,ay))return toward(ax,ay);
      }
    }
  }
  // Prefer a marker below the object, as in the reference. Use the side or
  // top only when needed; if there is no clear room, don't cover the target.
  const limit=(v,min,max)=>Math.max(min,Math.min(max,v));
  const mx=limit(x,left,right), my=limit(y-height*.36,top,bottom);
  for(const [px,py] of [[mx,box.bottom+gap],[box.left-gap,my],[box.right+gap,my],[mx,box.top-gap]]){
    if(fits(px,py)&&clear(px,py))return toward(px,py);
  }
  // Find space on the sides of a tall target, clear of the walker.
  for(let offset=12;offset<=110;offset+=12)for(const sign of [1,-1]){
    for(const [px,py] of [[mx+sign*offset,box.bottom+gap],[box.left-gap,my+sign*offset],
      [box.right+gap,my+sign*offset],[mx+sign*offset,box.top-gap]]){
      if(fits(px,py)&&clear(px,py))return toward(px,py);
    }
  }
  return null;
}
function drawTaskGuide(){
  const guide=taskGuide();
  if(!guide)return;
  ctx.save();ctx.translate(guide.x,guide.y);ctx.rotate(guide.angle);
  ctx.fillStyle='#ffdf8d';ctx.strokeStyle='#192c43';ctx.lineWidth=3;ctx.lineJoin='round';
  ctx.beginPath();
  ctx.moveTo(13,0);ctx.lineTo(-1,-10);ctx.lineTo(-1,-5);ctx.lineTo(-12,-5);
  ctx.lineTo(-12,5);ctx.lineTo(-1,5);ctx.lineTo(-1,10);ctx.closePath();
  ctx.stroke();ctx.fill();ctx.restore();
}
function drawMap(taskId=null){
  const canvas=$('#mini'),m=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  // The top of the map matches the direction of the Up button.
  const scale=Math.min(w/1840,h/1720);
  const pos=(x,y)=>[w/2+((x-960)*rotationCos-(y-860)*rotationSin)*scale,
    h/2+depth(x-960,y-860)*scale];
  const objectives=mapObjectives(),selected=mapPins.selected||objectives.find(o=>o.id===taskId);
  mapPins.markers.length=0;
  m.lineWidth=1;
  m.fillStyle='#425f85';m.fillRect(0,0,w,h);
  m.save();m.translate(w/2,h/2);m.rotate(rotationRadians);m.scale(scale,scale);
  m.drawImage(images.ground,-960,-860,WORLD.width,WORLD.height);m.restore();
  if(selected){
    const points=guidance.path(player,nextObjective(selected),selected.id,winterDeer.gateClosed);
    m.save();m.beginPath();m.moveTo(...pos(player.x,player.y));
    for(const point of points)m.lineTo(...pos(point.x,point.y));
    m.lineWidth=5;m.strokeStyle='#172941';m.stroke();
    m.setLineDash([5,3]);m.lineWidth=3;m.strokeStyle='#ffdb82';m.stroke();m.restore();
  }
  for(const star of starWalk.lights)if(!star.collected)starSprite(m,...pos(star.x,star.y),1);
  const offsets={1:[-2,18],2:[21,14],3:[32,-1],4:[24,-15],5:[10,-25],8:[-18,-7],9:[-11,15],15:[-13,-23]};
  for(const p of PLACES){
    const [x,y]=pos(p.x,p.y),[dx,dy]=offsets[p.id]||[0,0];
    mapPins.markers.push({place:p,x:x+dx,y:y+dy});
    m.strokeStyle='#32465e';m.beginPath();m.moveTo(x,y);m.lineTo(x+dx,y+dy);m.stroke();
    m.fillStyle='#192e43';m.beginPath();m.arc(x+dx,y+dy,8,0,Math.PI*2);m.fill();
    m.fillStyle='#ffdb93';m.font='bold 10px sans-serif';m.textAlign='center';m.fillText(p.id,x+dx,y+dy+3.5);
  }
  if(winterDeer.active&&!winterDeer.gateBroken){
    for(const d of winterDeer.deer.filter(o=>o.state==='loose'))WINTER_DEER.marker(m,...pos(d.x,d.y),String(d.i+1));
  }
  for(const o of (selected?[selected]:objectives)){
    const [ox,oy]=pos(o.point.x,o.point.y);
    m.strokeStyle=selected?'#ffe09a':'#fff1bc';m.lineWidth=selected?3:2;
    m.beginPath();m.arc(ox,oy,selected?15:12,0,Math.PI*2);m.stroke();m.lineWidth=1;
    if(o.mark)WINTER_DEER.marker(m,ox,oy,o.mark);
  }
  const parked=winterTrailer.phase==='parked'&&winterTrailer.poses.find(o=>o.kind==='winter-tow-car');
  if(parked&&player.character==='raven'){
    const [cx,cy]=pos(parked.x,parked.y);
    m.fillStyle='#15344a';m.fillRect(cx-5,cy-4,10,8);
    m.fillStyle='#95dcd0';m.fillRect(cx-4,cy-3,8,6);
  }
  const patrol=winterRoamers.patrol();
  const mapPartner=winterTrailer.helper||patrol||(player.character==='gully'&&winterTrailer.poses.find(o=>o.kind==='winter-tow-car'&&o.driving));
  if(mapPartner){
    const [rx,ry]=pos(mapPartner.x,mapPartner.y);
    m.fillStyle='#6ce4df';m.strokeStyle='#14273c';m.lineWidth=2;m.beginPath();m.arc(rx,ry,5,0,Math.PI*2);m.fill();m.stroke();
  }
  const [x,y]=pos(player.x,player.y);m.fillStyle='#cf3942';m.strokeStyle='white';m.lineWidth=2;m.beginPath();m.arc(x,y,5.5,0,Math.PI*2);m.fill();m.stroke();
  $('#map-marker').textContent=characters[player.character].name+(hotdogShop.inside?' er inni á Pylsubarnum. Punkturinn sýnir innganginn.':kamar.inside?' er inni í útikamrinum. Punkturinn sýnir innganginn.':' er hér');
  const legend=$('#map-task');
  const shown=selected?[selected]:objectives;
  const bits=shown.map(o=>o.description);
  if(mapPins.selected&&trackedTask)bits.push('Síðan tekur við verkefnið „'+taskNames[trackedTask]+'“.');
  if(!selected||selected.id==='toilet'){
    if(mapPartner)bits.push('Blágrænn punktur: '+(patrol?.name||'Raven')+'.');
    if(parked&&player.character==='raven')bits.push('Blágrænn ferningur: bíllinn og kerran.');
  }
  legend.textContent=bits.join(' ');
  legend.hidden=!bits.length;
  const visiblePlaces=new Set(shown.map(o=>o.placeId));
  for(const [index,row] of Array.from($('#place-list').children).entries()){
    const id=PLACES[index].id;
    row.classList.toggle('task-target',visiblePlaces.has(id));
    if(selected?.placeId===id)row.setAttribute('aria-current','location');
    else row.removeAttribute('aria-current');
  }
}
let returnToTasks=false;
function openPanel(panel,taskId=null){
  stopParkEffects();
  returnToTasks=panel.id==='map-dialog'&&!!taskId;
  if(returnToTasks&&activeTasks.has(taskId)){mapPins.clear();setTrackedTask(taskId);}
  setTaskList(false);clearMovement();if(panel.id==='map-dialog')drawMap(taskId||trackedTask);panel.showModal();syncMusic();lastTime=0;
}
$('#begin').addEventListener('click', showPicker);
$('#back-to-title').addEventListener('click', () => {
  characterScreen.hidden = true;
  titleScreen.hidden = false;
  beginTitleSnow($('#title-snow'));
  $('#begin').focus();
});
selection.addEventListener('change', updateSelection);
selection.addEventListener('submit', event => {
  event.preventDefault();
  if (!confirmChoice.disabled) start(selection.elements.character.value);
});
characterScreen.addEventListener('keydown', event => {
  if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    const next = pickerOptions.find(option => !option.checked);
    next.checked = true;
    next.focus();
    updateSelection();
  } else if (event.key === 'Enter' && event.target.matches('input[type=radio]')) {
    event.preventDefault();
    if (!confirmChoice.disabled) selection.requestSubmit();
  }
});
$('#open-map').addEventListener('click',()=>openPanel($('#map-dialog')));
$('#open-settings').addEventListener('click',()=>openPanel($('#settings')));
for(const paragraph of document.querySelectorAll('#help > p')){
  $('#instructions').append(paragraph.cloneNode(true));
}
function openHelp(){
  const panel=$('#help-dialog');
  openPanel(panel);
  panel.scrollTop=0;
}
$('#open-help').addEventListener('click',openHelp);
incidentAction.addEventListener('click',()=>{
  if(!active||document.querySelector('dialog[open]'))return;
  const indoors=kamar.inside||hotdogShop.inside;
  if(toiletIncident.phase==='complete'&&!indoors&&labEnabled){
    toiletIncident.reset(player.character);rewardedTasks.delete('toilet');winterTrailer.reset(player.character);resetSpeech();renderIncidentUI();setTaskList(false);renderTasks();scene.focus();
  } else if(!indoors&&toiletIncident.phase==='reported'&&toiletIncident.near(player))openPhone();
  else if(toiletIncident.phase!=='calling')openPanel($('#map-dialog'),'toilet');
});
$('#call-raven').addEventListener('click',()=>{
  if(!active||!$('#phone-dialog').open||!toiletIncident.beginCall(player))return;
  $('#phone-dialog').close();clearMovement();speech='';speechUntil=clock;if(!reports.urgent())reports.hide('night-alert');
  renderIncidentUI();renderCallOverlay();scene.focus();
});
shopAction.addEventListener('click',interactShop);
buildShopMenu();
$('#shop-menu').addEventListener('submit',event=>{
  event.preventDefault();
  if(!active||!$('#shop-dialog').open||!hotdogShop.inside)return;
  const choice=$('#shop-menu input:checked');
  const result=hotdogShop.purchase(player,characters[player.character].maxEnergy,choice?.value,needs.thirst);
  if(result.reason==='refused'){
    $('#shop-dialog').close();clearMovement();sayLine(result.line);renderShopUI();scene.focus();
    return;
  }
  if(!result.ok){updateShopMenu();return;}
  $('#shop-dialog').close();clearMovement();speech='';speechUntil=clock;nextSpeech=clock+8;
  renderShopUI();scene.focus();
});
for(const dialog of document.querySelectorAll('dialog')){
  if(dialog===lossDialog)continue; // This outcome cannot be dismissed without a restart.
  dialog.querySelector('.close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{
    clearMovement();
    returnToTasks=false;lastTime=0;syncMusic();
    // A queued dialog close must not steal focus from a newly opened journal.
    if(active&&taskList.hidden&&!document.querySelector('dialog[open]')){
      scene.focus({preventScroll:true});
      hudClearance.invalidate();
      draw();drawSpeech();
    }
  });
}
const mapPins=createMapPins();
zoomInput.addEventListener('input',()=>{
  targetScale=baseScale*zoomInput.valueAsNumber/100;
  $('#zoom-value').value=zoomInput.value+'%';
});
$('#test-storm').addEventListener('click',()=>{
  if(!active||!$('#settings').open||!winterStorm.start())return;
  unlockParkEffects();
  $('#test-storm').disabled=true;
  recordTaskStart('deer');$('#settings').close();
  renderStorm();
  strikeDeerGate();renderDeerTask();renderIncidentUI();renderTasks();
});
$('#test-bear').addEventListener('click',()=>{
  if(!active||!$('#settings').open)return;
  const notice=winterBear.report();
  if(!notice)return;
  recordTaskStart('bear');$('#settings').close();announceNight(notice);renderBearTask();renderNightActions();renderTasks();
});
$('#test-snowman').addEventListener('click',()=>{
  if(!active||!$('#settings').open||!startSnowman())return;
  recordTaskStart('snowman');$('#settings').close();renderNightActions();renderTasks();
});
$('#test-craft').addEventListener('click',()=>{
  if(!active||!$('#settings').open||!startCraft())return;
  recordTaskStart('craft');$('#settings').close();renderNightActions();renderTasks();
});
$('#restart').addEventListener('click',()=>{resetPosition();$('#settings').close();});
$('#quit').addEventListener('click', () => {
  active = false;
  stageChoir.update({paused:true});
  cancelAnimationFrame(animationId);
  hotdogShop.reset();kamar.reset();delete $('#play').dataset.room;
  clearMovement();
  syncMusic();
  music.currentTime = 0;
  $('#settings').close();
  $('#hud').hidden = true;
  scene.hidden = true;
  showPicker();
});
const pad=$('.pad'),padKeys=[...pad.querySelectorAll('[data-dir]')];
function paintPad(){
  const held=new Set(Array.from(touches.values()).flat());
  for(const key of padKeys)key.toggleAttribute('data-held',held.has(key.dataset.dir));
}
function steering(e){
  const box=pad.getBoundingClientRect();
  const dx=(e.clientX-box.left)/box.width-.5,dy=(e.clientY-box.top)/box.height-.5;
  const radius=Math.hypot(dx,dy),dirs=[];
  if(radius>.095&&radius<.94){
    if(Math.abs(dx)>radius*.39)dirs.push(dx<0?'left':'right');
    if(Math.abs(dy)>radius*.39)dirs.push(dy<0?'up':'down');
  }
  touches.set(e.pointerId,dirs);paintPad();
}
pad.addEventListener('pointerdown',e=>{
  if(!active||!taskList.hidden||sodaCinema||document.querySelector('dialog[open]'))return;
  e.preventDefault();pad.setPointerCapture(e.pointerId);steering(e);
});
pad.addEventListener('pointermove',e=>{if(touches.has(e.pointerId))steering(e);});
for(const name of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(name,e=>{
  touches.delete(e.pointerId);paintPad();
});
function useAction(key){
  if((key===' '||key==='f'||key==='1')&&winterTrailer.playerWorkPose){
    throwBonus.attempt();return;
  }
  renderNightActions();
  const index=nightChoices.findIndex((choice,i)=>{
    if(i>=nightButtons.length||choice.disabled)return false;
    if(['1','2','3'].includes(key))return i===Number(key)-1;
    if(key===' ')return true;
    if(key==='k')return choice.id==='kamar';
    if(key==='e')return ['phone','trailer','bear','kamar'].includes(choice.id);
    return !['phone','trailer','kamar'].includes(choice.id);
  });
  if(index>=0)nightButtons[index].click();
  else if((key===' '||key==='e')&&!shopCard.hidden&&!shopAction.hidden&&!shopAction.disabled)shopAction.click();
}
// One physical press must never confirm a second dialog or purchase.
document.addEventListener('keydown',event=>{
  if(event.repeat&&(event.key==='Enter'||event.key===' '))event.preventDefault();
},{capture:true});
function normalize(key){return key.length===1?key.toLowerCase():key;}
window.addEventListener('keydown',e=>{
  if(!active||sodaCinema||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return;
  const key=normalize(e.key),panel=document.querySelector('dialog[open]');
  if(panel){if(key==='m'&&panel.id==='map-dialog'&&!e.repeat){e.preventDefault();panel.close();}return;}
  if(!e.repeat&&(key==='Escape'||key==='p')){
    e.preventDefault();
    if(!taskList.hidden){setTaskList(false);tasksToggle.focus({preventScroll:true});}
    else openPanel($('#settings'));
    return;
  }
  if(key==='?'&&!e.repeat){e.preventDefault();openHelp();return;}
  if(key==='j'&&!e.repeat&&!tasksToggle.hidden){
    e.preventDefault();setTaskList(taskList.hidden);return;
  }
  if(key==='m'&&!e.repeat){e.preventDefault();openPanel($('#map-dialog'));return;}
  if(!taskList.hidden)return;
  if(directions[key]){e.preventDefault();if(e.repeat)return;keys.add(key);if(e.target!==scene)scene.focus({preventScroll:true});}
  if(e.repeat){
    if([' ','Enter','e','k','f','1','2','3'].includes(key))e.preventDefault();
    return;
  }
  if(snowballQuest.followCat||treeSprayElapsed!==null)return;
  if(key===' '&&e.target instanceof HTMLButtonElement)return;
  if([' ','e','f','k','1','2','3'].includes(key)){e.preventDefault();useAction(key);}
  if(key==='t'&&!$('#lab').hidden){e.preventDefault();const d=dialogue[player.character];const lines=[...d.idle,...d.events];sayLine(lines[testIndex++%lines.length]);}

});
window.addEventListener('keyup',e=>keys.delete(normalize(e.key)));
window.addEventListener('blur',clearMovement);
document.addEventListener('visibilitychange',()=>{clearMovement();lastTime=0;if(document.hidden){stageChoir.update({paused:true});stopParkEffects();}syncMusic();});
const params = new URLSearchParams(location.search);
const preferences='adventugardurinn-v3:options';
function saveOptions(){
  try{
    localStorage.setItem(preferences,JSON.stringify({
      music:musicEnabled.checked,effects:effectsEnabled.checked,zoom:zoomInput.valueAsNumber,
      fire:fireMotion.checked,deer:deerMotion.checked
    }));
  }catch{} // Private browsing may disable persistent storage.
}
try{
  const saved=JSON.parse(localStorage.getItem(preferences)||'{}');
  if(typeof saved.music==='boolean')musicEnabled.checked=saved.music;
  if(typeof saved.effects==='boolean')effectsEnabled.checked=saved.effects;
  if(motionOK&&typeof saved.fire==='boolean')fireMotion.checked=saved.fire;
  if(motionOK&&typeof saved.deer==='boolean')deerMotion.checked=saved.deer;
  if(Number.isInteger(saved.zoom)&&saved.zoom>=70&&saved.zoom<=160){
    zoomInput.value=saved.zoom;zoomInput.dispatchEvent(new Event('input'));
  }
  updateMusicControl();
}catch{}
for(const control of [musicEnabled,effectsEnabled,zoomInput,fireMotion,deerMotion])control.addEventListener('change',saveOptions);
$('#title-sound').addEventListener('click',saveOptions);
const legacyGully = params.get('gully') === '1';
if (legacyGully || params.get('screen') === 'selection') showPicker();
else $('#begin').focus({preventScroll:true});
$('#lab').hidden=!labEnabled;
if(!titleScreen.hidden)beginTitleSnow($('#title-snow'));
loadArt();
