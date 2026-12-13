// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// Each light sits just off a path. The first is visible from spawn.
function createStarWalk() {
  const lights=[[798,664],[753,580],[713,849],[921,1003],[1085,1357]]
    .map(([x,y])=>({x,y,collected:false}));
  let count=0, burst=null;
  function reset(){
    lights.forEach(light=>light.collected=false);
    count=0;burst=null;
  }
  function collect(actor,time){
    const star=lights.find(s=>!s.collected&&Math.hypot(actor.x-s.x,actor.y-s.y)<=14);
    if(!star)return false;
    star.collected=true;count++;
    burst={...star,at:time};
    return true;
  }
  return {lights,collect,reset,get count(){return count;},get burst(){return burst;}};
}

// Short, unvoiced cues share the park effect bus. No timers survive a reset.
const activeCues=new Set();
function stopCues(){
  for(const tone of activeCues)tone.stop();
  activeCues.clear();
}
function playCue(kind) {
  const audio=effectsContext;
  if(!effectsEnabled.checked||!audio||audio.state!=='running'||document.hidden)return;
  const pitches=kind==='job'?[659.26,987.77]:kind==='all'?[523.25,659.26,783.99,1046.5]:[1046.5];
  pitches.forEach((frequency,i)=>{
    const start=audio.currentTime+i*.105;
    const tone=audio.createOscillator(),gain=audio.createGain();
    tone.type='triangle';tone.frequency.value=frequency;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(.11,start+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,start+.29);
    tone.connect(gain).connect(audio.destination);tone.start(start);tone.stop(start+.31);
    activeCues.add(tone);
    tone.onended=()=>{activeCues.delete(tone);tone.disconnect();gain.disconnect();};
  });
}

// One visible message, with a short expiry for deferred notices. No queue of
// stale instructions after a phone call. HUD buttons never take part in this.
function createReports() {
  const items=new Map();
  let current=null;
  function hide(id){
    items.delete(id);
    document.getElementById(id).hidden=true;
    if(current===id)current=null;
  }
  function reset(){
    for(const id of items.keys())hide(id);
    current=null;
    document.getElementById('status-feed').textContent='';
  }
  function urgent(){
    const item=items.get('night-alert');
    return item?.kind==='urgent'&&item.duration>0&&clock<item.expires&&item.valid();
  }
  function post(id,priority,duration,text,kind='',valid=()=>true){
    if(id==='night-alert'&&kind!=='urgent'&&urgent())return;
    items.set(id,{priority,duration,text,kind,valid,expires:clock+duration+6});
    present(0);
  }
  function present(dt){
    if(current && items.has(current))items.get(current).duration-=dt;
    let next=null;
    for(const [id,item] of items){
      if(item.duration<=0||clock>=item.expires||!item.valid()){hide(id);continue;}
      if(!next||item.priority>items.get(next).priority)next=id;
    }
    if(!document.getElementById('call-overlay').hidden||!taskList.hidden||snowballQuest.followCat)next=null;
    for(const id of items.keys()){
      const element=document.getElementById(id);
      if(element.hidden===(id===next))element.hidden=id!==next;
    }
    current=next;
    if(next){
      const item=items.get(next),node=document.getElementById(next);
      if(next!=='task-intro'&&node.textContent!==item.text)node.textContent=item.text;
      if(next==='night-alert'&&node.dataset.kind!==item.kind)node.dataset.kind=item.kind;
      const live=document.getElementById('status-feed');
      if(live.textContent!==item.text)live.textContent=item.text;
    }
  }
  return {post,present,hide,reset,urgent,expires:id=>items.get(id)?.expires,get visible(){return !!current;}};
}

// Rasterise soft pools of lamplight only once. Subsequent frames only blit.
function lampTexture(){
  const texture=document.createElement('canvas');
  texture.width=texture.height=96;
  const brush=texture.getContext('2d');
  const glow=brush.createRadialGradient(48,48,0,48,48,48);
  glow.addColorStop(0,'#ffe3a9bf');
  glow.addColorStop(.36,'#ffcf785e');
  glow.addColorStop(.72,'#ffb86022');
  glow.addColorStop(1,'#ffc67000');
  brush.fillStyle=glow;brush.fillRect(0,0,96,96);
  return texture;
}
let warmLight;
const lamps=SCENERY.filter(o=>o.art==='lamp');
const warmPlaces=PLACES.filter(o=>[1,2,3,4,5,8,15,16].includes(o.id));
function lightSnow() {
  warmLight??=lampTexture();
  const c=camera.scale;
  ctx.save();
  ctx.fillStyle='#223c862b';ctx.fillRect(0,0,scene.width,scene.height);
  ctx.globalCompositeOperation='screen';
  for(const o of [...lamps,...warmPlaces,...ARCHES]){
    const [x,y]=project(o.x,o.y);
    if(x<-80*c||x>scene.width+80*c||y<-50*c||y>scene.height+50*c)continue;
    const arch=o.kind==='arch',camp=o.id===15;
    const w=Math.round(c*(arch?48:camp?102:o.art==='lamp'?67:90));
    const h=Math.round(w*.57);
    ctx.globalAlpha=arch?.26:camp?.87:.52;
    ctx.drawImage(warmLight,Math.round(x-w/2),Math.round(y-h*.45),w,h);
  }
  ctx.restore();
}
function lampHalo(x,y,size,alpha){
  if(!warmLight)return;
  ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=alpha;
  ctx.drawImage(warmLight,Math.round(x-size/2),Math.round(y-size/2),Math.round(size),Math.round(size));ctx.restore();
}
const starPixels=[
  '     b     ','    byb    ','    bwb    ',' bbbwybbbb ','bywwgggggyb',
  ' bgwyggggb ','  bgggggb  ','  bygggob  ',' byggbggob ',' bgob bgbb ',' bb     b  '
];
const starInk={b:'#4d2d3e',y:'#ffe181',g:'#ffb937',w:'#fffed4',o:'#df732c'};
function starSprite(brush,x,y,unit) {
  unit=Math.max(1,Math.round(unit));x=Math.round(x-5.5*unit);y=Math.round(y-5.5*unit);
  for(const [row,line] of starPixels.entries())for(let i=0;i<line.length;i++){
    if(line[i]===' ')continue;
    brush.fillStyle=starInk[line[i]];brush.fillRect(x+unit*i,y+unit*row,unit,unit);
  }
}
function drawStarWalk() {
  const c=camera.scale;
  for(const s of starWalk.lights){
    if(s.collected)continue;
    const [x,y]=project(s.x,s.y);
    if(x<-30||y<-30||x>scene.width+30||y>scene.height+55)continue;
    const t=motionOK?Math.sin(clock*3+s.x):0,cy=Math.round(y-(10+t*1.4)*c);
    shadow(x,y,5*c,1.5*c);
    lampHalo(x,cy,40*c,.92);starSprite(ctx,x,cy,c*.89);
    if(t>.48){
      ctx.fillStyle='#fffbe8';ctx.fillRect(x+9,cy-10,5,1);ctx.fillRect(x+11,cy-12,1,5);
    }
  }
  const burst=starWalk.burst;
  if(!burst||!motionOK||clock-burst.at>.5)return;
  const [x,y]=project(burst.x,burst.y,10),t=(clock-burst.at)*2;
  ctx.save();ctx.globalAlpha=1-t;
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,r=(7+18*t)*c;
    ctx.fillStyle=i%2?'#fffcee':'#ffcd47';
    ctx.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y+Math.sin(a)*r-t*9),3,3);
  }
  ctx.restore();
}
function beginTitleSnow(canvas){
  if(!motionOK)return;
  const brush=canvas.getContext('2d');
  function render(time){
    if(titleScreen.hidden)return;
    const t=time*.001;
    brush.clearRect(0,0,640,360);
    for(let i=0;i<75;i++){
      const x=(i*237+12*t+6*Math.sin(t+i)+640)%640,y=(i*79+t*(12+i%23))%360;
      brush.fillStyle=i%3?'#e3faff90':'#f0f7ffff';
      brush.fillRect(Math.floor(x),Math.floor(y),i%3?1:2,i%3?1:2);
    }
    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}

// Project the HUD into the same coordinate space as the arrow and speech.
// ResizeObserver invalidates cached rectangles on text wrap, rotation or
// show/hide. A steady camera frame does not force synchronous page layout.
function createHudClearance(canvas) {
  const nodes=Array.from(document.querySelectorAll(
    '.location,.actions,.shift-info,#tracked-task-label,#call-overlay,#task-intro,'+
    '#night-alert,#need-notice,#storm-banner,.profile,.pad,.shop-card,#night-actions'));
  let dirty=true,areas=[];
  const invalidate=()=>{dirty=true;};
  const sizes=new ResizeObserver(invalidate);
  const visibility=new MutationObserver(invalidate);
  for(const node of nodes){
    sizes.observe(node);
    visibility.observe(node,{attributes:true,attributeFilter:['hidden']});
  }
  sizes.observe(canvas);
  function boxes(){
    if(!dirty)return areas;
    const bounds=canvas.getBoundingClientRect();
    if(!bounds.width||!bounds.height)return [];
    const sx=canvas.width/bounds.width,sy=canvas.height/bounds.height;
    areas=[];
    for(const node of nodes){
      if(node.hidden)continue;
      const r=node.getBoundingClientRect();
      if(!r.width||!r.height)continue;
      areas.push({left:(r.left-bounds.left-4)*sx,right:(r.right-bounds.left+4)*sx,
        top:(r.top-bounds.top-4)*sy,bottom:(r.bottom-bounds.top+10)*sy});
    }
    dirty=false;
    return areas;
  }
  const free=(x,y,w,h)=>!boxes().some(r=>x<r.right&&x+w>r.left&&y<r.bottom&&y+h>r.top);
  return {invalidate,free};
}

// Raven rides with the trailer. The throw bonus is optional so players can
// watch the original work animation and still finish the job. One try per
// stroke, sampled from the same clock that animates the shovel blade.
function createThrowBonus() {
  const button=$('#throw-bonus'),label=$('#throw-hint'),marker=$('#throw-marker');
  const hits=$('#throw-count'),score=$('#throw-feedback');
  const strokes=Math.round(WINTER_TRAILER.config.workSeconds/WINTER_TRAILER.cycleSeconds);
  let won=0,lastTry=-1,lastHit=-1;
  function state(){
    const work=winterTrailer.playerWorkPose;
    if(!work)return null;
    const progress=work.elapsed/WINTER_TRAILER.cycleSeconds;
    const cycle=Math.floor(progress),t=progress-cycle;
    return {cycle,t,ready:t>=.53&&t<=.83};
  }
  function reset(){
    lastTry=lastHit=-1;won=0;
    button.hidden=true;score.textContent='';
  }
  function render(){
    const beat=state();
    showElement(button,!!beat);
    if(!beat)return;
    const {cycle,t,ready}=beat;
    const text=cycle===lastTry?(lastHit===cycle?'Vel mokað!  Orka +2':'Reyndu í næsta kasti'):
      ready?'Núna!':'Mokaðu á grænu';
    if(label.textContent!==text)label.textContent=text;
    const count=won+'/'+strokes;
    if(hits.textContent!==count)hits.textContent=count;
    const mode=cycle===lastTry?(lastHit===cycle?'hit':'miss'):ready?'ready':'wait';
    if(button.dataset.beat!==mode)button.dataset.beat=mode;
    const position=(motionOK?Math.round(t*100):68)+'%';
    if(marker.style.left!==position)marker.style.left=position;
    if(marker.hidden===motionOK)marker.hidden=!motionOK;
  }
  function attempt(){
    if(!active||document.hidden||!taskList.hidden||document.querySelector('dialog[open]'))return;
    const beat=state();
    if(!beat||beat.cycle===lastTry)return;
    lastTry=beat.cycle;
    if(beat.ready){
      won++;lastHit=lastTry;
      player.energy=Math.min(characters[player.character].maxEnergy,player.energy+2);
      playCue('star');updateVitals();
    }
    score.textContent=beat.ready?'Gott kast. '+won+' af '+strokes+'.':'Reyndu í næsta kasti.';
    render();scene.focus({preventScroll:true});
  }
  button.addEventListener('click',attempt);
  return {attempt,render,reset,get count(){return won;}};
}

// Keep only one personal record per character, on this device. An extra
// completed job always beats a faster finish. No identity or telemetry.
function shiftRecord(character,jobs,stars,seconds){
  const key='adventugardurinn-v3:snjovaktin:best:'+character;
  const valid=entry=>entry&&[entry.jobs,entry.stars,entry.seconds].every(x=>Number.isSafeInteger(x)&&x>=0)&&entry.jobs<=9&&entry.stars<=5;
  const current={jobs,stars,seconds};
  if(!valid(current))return null;
  let best;
  try{
    best=JSON.parse(localStorage.getItem(key));
  }catch{}
  const improved=!valid(best)||jobs>best.jobs||
    jobs===best.jobs&&(stars>best.stars||stars===best.stars&&seconds<best.seconds);
  if(improved){
    try{localStorage.setItem(key,JSON.stringify(current));}catch{return null;}
    best=current;
  }
  return {...best,improved};
}
