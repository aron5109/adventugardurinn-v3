#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
const atlas='data:image/webp;base64,'+fs.readFileSync(path.join(root,'assets/park/walk/sprites.webp')).toString('base64');

(async()=>{
  const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  try{
    const page=await browser.newPage({viewport:{width:960,height:720}});
    const errors=[];page.on('pageerror',err=>errors.push(err.message));
    await page.setContent('<body style="margin:0;background:#20283a"><canvas width=960 height=720></canvas></body>');
    for(const file of ['atlas.js','world.js','stage-motion.js','night-characters.js']) await page.addScriptTag({path:path.join(root,'prototype/park',file)});
    const actual=await page.evaluate(async source=>{
      const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
      ctx.imageSmoothingEnabled=false;
      const spriteSheet=new Image();
      spriteSheet.src=source;await spriteSheet.decode();
      const snapshot=(c,x,y,w,h)=>c.getImageData(x,y,w,h).data.join(',');
      const groups=PLACES.filter(x=>[2,3,4,5,8].includes(x.id));
      const positions=(o,i)=>({x:i===4?315:132+i*228,y:i===4?460:170,width:i===4?285:180,height:i===4?225:154.5});
      const image=(o,p)=>{const sprite=SPRITES[o.art];ctx.drawImage(spriteSheet,...sprite,Math.round(p.x-p.width/2),Math.round(p.y-p.height),Math.round(p.width),Math.round(p.height));};
      const perform=(o,p,time,reducedMotion=false)=>o.id===8
        ?STAGE_MOTION.draw(ctx,spriteSheet,SPRITES.stage,{...p,time,reducedMotion})
        :NIGHT_CHARACTERS.drawBuilding(ctx,o,{...p,time,reducedMotion});
      const metrics=[];
      for(const [i,o] of groups.entries()) {
        const p=positions(o,i), l=Math.round(p.x-p.width/2),t=Math.round(p.y-p.height);
        image(o,p);
        const roof=snapshot(ctx,l+Math.round(p.width*.48),t+6,12,10);
        if(o.id===8)ctx.clearRect(l-1,t-1,Math.round(p.width)+2,Math.round(p.height)+2);
        perform(o,p,0);
        const base=snapshot(ctx,l,t,Math.round(p.width),Math.round(p.height));
        const retained=roof===snapshot(ctx,l+Math.round(p.width*.48),t+6,12,10);
        ctx.clearRect(l-1,t-1,Math.round(p.width)+2,Math.round(p.height)+2);
        if(o.id!==8)image(o,p);
        perform(o,p,.51);
        const anim=base!==snapshot(ctx,l,t,Math.round(p.width),Math.round(p.height));
        ctx.clearRect(l-1,t-1,Math.round(p.width)+2,Math.round(p.height)+2);
        if(o.id!==8)image(o,p);
        perform(o,p,20,true);
        const reduced=o.id===8?STAGE_MOTION.frameAt(1,true)<STAGE_MOTION.frameAt(1,false):base===snapshot(ctx,l,t,Math.round(p.width),Math.round(p.height));
        metrics.push({id:o.id,retained,anim,reduced});
      }
      const {bounds,blocksPen,penParts,lads}=NIGHT_CHARACTERS;
      const p0=NIGHT_CHARACTERS.reindeer(0),p1=NIGHT_CHARACTERS.reindeer(1);
      const trajectories=Array.from({length:257},(_,n)=>NIGHT_CHARACTERS.reindeer(n*.35)).flat();
      const inPen=trajectories.every(p=>p.x>bounds.minX&&p.x<bounds.maxX&&p.y>bounds.minY&&p.y<bounds.maxY);
      const project=(x,y,z=0)=>[532+(x-bounds.minX)*2.56,215+(y-bounds.minY)*1.7-z*2.05];
      const drawKeepingDepth=(objs)=>[...penParts,...objs].sort((a,b)=>a.y-b.y)
        .forEach(o=>{
          if(o.kind==='night-pen'){NIGHT_CHARACTERS.drawPenPart(ctx,o,project,2.56);return;}
          const [x,y]=project(o.x,o.y);
          NIGHT_CHARACTERS.drawReindeer(ctx,o,{x,y,scale:2.15,flip:o.dx<0});
        });
      drawKeepingDepth(p0);
      const staticDeer=snapshot(ctx,521,185,360,230);
      ctx.clearRect(521,185,360,230);drawKeepingDepth(p1);
      const newDeer=snapshot(ctx,521,185,360,230);
      const gate=penParts.find(p=>p.gate);
      const gateWorks=!blocksPen(gate.x,gate.y)&&blocksPen(gate.ax,gate.ay)&&blocksPen(gate.bx,gate.by);
      const realAudio=globalThis.AudioContext;
      const tones=[];
      class Voice {
        gain={value:0,setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};
        frequency={value:0};connect(){}start(at){tones.push([at,this.frequency.value]);}stop(){}
      }
      let constructions=0;
      globalThis.AudioContext=class {
        currentTime=2;state='suspended';destination={};constructor(){constructions++;}
        resume(){this.state='running';return Promise.resolve();}createGain(){return new Voice();}createOscillator(){return new Voice();}
      };
      const choir=NIGHT_CHARACTERS.createStageChoir();
      const before=choir.update({time:0,distance:18,enabled:true});
      const priorConstructions=constructions;
      choir.unlock();const audible=choir.update({time:0,distance:18,enabled:true});
      const firstTone=tones.length;
      choir.update({time:.1,distance:18,enabled:true});
      const sameBeat=tones.length;
      const fading=choir.update({time:.6,distance:70,enabled:true});
      const far=choir.update({time:1.1,distance:130,enabled:true});
      const paused=choir.update({time:1.6,distance:15,enabled:true,paused:true});
      const muted=choir.update({time:2.1,distance:15,enabled:false});
      globalThis.AudioContext=realAudio;
      return {metrics,inPen,moved:p0.every((p,i)=>Math.hypot(p.x-p1[i].x,p.y-p1[i].y)>1),
        frozen:JSON.stringify(NIGHT_CHARACTERS.reindeer(1,true))===JSON.stringify(NIGHT_CHARACTERS.reindeer(19,true)),
        rasterChanges:staticDeer!==newDeer,gateWorks,uniqueNames:new Set(lads.map(a=>a.name)).size,
        uniqueProps:new Set(lads.map(a=>a.prop)).size,
        distinctRendered:mappedShapeChanges(p0),audioOK:priorConstructions===0&&constructions===1&&before===0&&audible>fading&&fading>0&&far===0&&paused===0&&muted===0&&firstTone>=2&&firstTone===sameBeat};
      function mappedShapeChanges(reindeer){
        const rendered=reindeer.map(deer=>{const frame=document.createElement('canvas');frame.width=72;frame.height=72;
          const context=frame.getContext('2d');
          NIGHT_CHARACTERS.drawReindeer(context,deer,{x:36,y:60,scale:2});
          return frame.toDataURL();
        });
        return new Set(rendered).size===3;
      }
    },atlas);
    const checks={
      'each original roof remains intact':actual.metrics.every(r=>r.retained),
      'all four working stalls and the stage animate':actual.metrics.length===5&&actual.metrics.every(r=>r.anim),
      'reduced motion stills all four stalls and slows the stage':actual.metrics.every(r=>r.reduced),
      '13 traditional names and distinct props':actual.uniqueNames===13&&actual.uniqueProps===13,
      'three separate deer move, stay in the pen and have different frames':actual.inPen&&actual.moved&&actual.rasterChanges&&actual.distinctRendered,
      'reduced-motion leaves the deer in place':actual.frozen,
      'gate is passable and rails block crossing':actual.gateWorks,
      'choir waits for gesture, attenuates, honors pause and mute':actual.audioOK,
      'no browser runtime errors':errors.length===0,
    };
    for(const [name,ok] of Object.entries(checks))console.log(`${ok?'PASS':'FAIL'} ${name}`);
    console.log(JSON.stringify({checks,actual,errors},null,2));
    if(process.env.NIGHT_CHARACTERS_SCREENSHOT)await page.screenshot({path:process.env.NIGHT_CHARACTERS_SCREENSHOT});
    assert.ok(Object.values(checks).every(Boolean));
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
