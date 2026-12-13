#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const arg=process.argv[2]||'demo/gonguprofun.html';
const url=/^(https?|file):/.test(arg)?arg:pathToFileURL(path.resolve(arg)).href;
const shots=process.env.STAGE_FIRE_SCREENSHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
const reports=[],errors=[];
function passed(name,metrics){reports.push({name,metrics});console.log('PASS '+name+(metrics?' '+JSON.stringify(metrics):''));}
async function start(browser,viewport,reducedMotion='no-preference'){
  const mobile=viewport.width<500;
  const p=await browser.newPage({viewport,reducedMotion,hasTouch:mobile,isMobile:mobile,ignoreHTTPSErrors:process.env.PLAYWRIGHT_IGNORE_HTTPS_ERRORS==='1'});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url,{waitUntil:'load',timeout:60000});
  await p.locator('#title-sound').click();
  await p.locator('#begin').click();await p.locator('label[for=Raven]').click();await p.locator('#confirm').click();
  await p.waitForFunction(()=>active&&images.sprites);
  // Set a deterministic walkable viewpoint, then let the real render loop paint.
  return p;
}
async function point(p,id){
  await p.evaluate(id=>{
    const target=PLACES.find(o=>o.id===id), choices=Array.from({length:24},(_,i)=>{
      const a=i*Math.PI/12;return [target.x+38*Math.cos(a),target.y+38*Math.sin(a)];
    });
    const q=choices.find(q=>canWalk(...q));
    if(!q)throw Error('No walkable point near '+id);
    [player.x,player.y]=q;camera.x=q[0];camera.y=q[1];
    if(id===1){ nightEvents.reset(); updateNightEvents(52); }
  },id);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
}
async function sample(p,id,front=false){
  return p.evaluate(async ([id,front])=>{
    const o=PLACES.find(o=>o.id===id), [x,y]=project(o.x,o.y), sprite=SPRITES[o.art];
    const H=o.h*camera.elevation*camera.scale, W=o.h*sprite[2]/sprite[3]*camera.scale;
    const box=id===8&&front?[.225,.60,.51,.29]:[.17,.30,.67,.60];
    const l=Math.max(0,Math.floor(x-W/2+box[0]*W)),t=Math.max(0,Math.floor(y-H+box[1]*H));
    const w=Math.min(scene.width-l,Math.ceil(W*box[2])),h=Math.min(scene.height-t,Math.ceil(H*box[3]));
    if(w<5||h<5)throw Error('Subject not visible');
    const samples=[];
    for(let j=0;j<6;j++){
      await new Promise(r=>setTimeout(r,145));
      // Match warm pixels only; falling grey snow cannot manufacture warm motion.
      let d;
      if(!motionOK&&!fireMotion.checked){
        // A passing visitor or a snowflake can occlude an otherwise still fire.
        // Compare the actual tree drawing pass in isolation for this test.
        const saved=ctx.getImageData(0,0,scene.width,scene.height);
        ctx.fillStyle='#122039';ctx.fillRect(0,0,scene.width,scene.height);drawObject(o);
        d=ctx.getImageData(l,t,w,h).data;ctx.putImageData(saved,0,0);
      }else d=ctx.getImageData(l,t,w,h).data;
      const map=[];
      for(let i=0;i<d.length;i+=4){
        const [r,g,b]=d.subarray(i,i+3);
        map.push(id===8?r>117&&r>g*1.48&&r>b*1.26:r>145&&g>75&&r>b*1.5&&g>b*1.2);
      }
      samples.push(map);
    }
    const diff=samples.slice(1).map((a,i)=>a.filter((x,j)=>x!==samples[i][j]).length);
    return {frames:samples.length,pairs:diff,peak:Math.max(...diff),warm:samples[0].filter(Boolean).length};
  },[id,front]);
}
(async()=>{
  const b=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),...(process.env.PLAYWRIGHT_PROXY_SERVER?{proxy:{server:process.env.PLAYWRIGHT_PROXY_SERVER}}:{})});
  try{
    for(const viewport of [{width:1280,height:720},{width:390,height:844}]){
      const p=await start(b,viewport);
      await point(p,8);
      const stage=await sample(p,8,true);
      assert(stage.warm>=22&&stage.peak>=12,'Front trio should animate: '+JSON.stringify(stage));
      if(shots)await p.screenshot({path:path.join(shots,'stage-'+viewport.width+'.png')});
      passed('Front trio moves in gameplay at '+viewport.width+'×'+viewport.height,stage);
      await point(p,1);
      const fire=await sample(p,1);
      assert(fire.warm>=55&&fire.peak>=35&&fire.pairs.filter(n=>n>=15).length>=4,'Fire should visibly move: '+JSON.stringify(fire));
      if(shots)await p.screenshot({path:path.join(shots,'fire-'+viewport.width+'.png')});
      passed('Flames change silhouette in gameplay at '+viewport.width+'×'+viewport.height,fire);
      await p.close();
    }
    const reduced=await start(b,{width:390,height:844},'reduce');await point(reduced,1);
    const staticFire=await sample(reduced,1);
    assert(staticFire.warm>=55&&staticFire.peak===0,'Reduced motion keeps visible fire stationary: '+JSON.stringify(staticFire));
    passed('System reduced motion leaves a clear still fire',staticFire);
    await reduced.locator('#open-settings').click();
    await reduced.getByLabel('Hreyfing í eldlogum').check();
    await reduced.locator('#settings .close').click();
    const override=await sample(reduced,1);
    assert(override.peak>=35,'Player can opt in to flame motion: '+JSON.stringify(override));
    passed('Explicit game setting enables flame motion again',override);
    assert.deepEqual(errors,[]);passed('No uncaught browser errors');
    console.log(reports.length+'/7 checks passed; Chromium '+b.version());
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
