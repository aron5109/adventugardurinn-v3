// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const input=process.argv[2]||'demo/gonguprofun.html';
const url=/^(https?|file):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
const folder=process.env.ORIGINAL_STAGE_SCREENSHOTS;
if(folder)fs.mkdirSync(folder,{recursive:true});
const errors=[];
let passed=0;
function pass(text,detail){passed++;console.log('PASS '+text+(detail?' '+JSON.stringify(detail):''));}
async function start(b,viewport,reducedMotion='no-preference'){
  const mobile=viewport.width<500;
  const p=await b.newPage({viewport,reducedMotion,isMobile:mobile,hasTouch:mobile,ignoreHTTPSErrors:process.env.PLAYWRIGHT_IGNORE_HTTPS_ERRORS==='1'});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url,{waitUntil:'load',timeout:60000});
  await p.locator('#title-sound').click();await p.locator('#begin').click();await p.locator('label[for=Raven]').click();await p.locator('#confirm').click();
  await p.waitForFunction(()=>active&&images.sprites);
  await p.evaluate(()=>{
    const o=PLACES.find(p=>p.id===8);
    const point=[[o.x+43,o.y+3],[o.x-45,o.y-12]].find(q=>canWalk(...q));
    if(!point)throw Error('stage access blocked');
    [player.x,player.y]=point;camera.x=point[0];camera.y=point[1];
  });
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  return p;
}
(async()=>{
  const b=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),...(process.env.PLAYWRIGHT_PROXY_SERVER?{proxy:{server:process.env.PLAYWRIGHT_PROXY_SERVER}}:{})});
  try{
    const p=await start(b,{width:1280,height:720});
    const proof=await p.evaluate(save=>{
      const cell=SPRITES.stage,[sx,sy,W,H]=cell;
      const canvas=Object.assign(document.createElement('canvas'),{width:W,height:H}),c=canvas.getContext('2d');
      c.drawImage(images.sprites,sx,sy,W,H,0,0,W,H);
      const original=c.getImageData(0,0,W,H).data;
      const diff=(a,b,i)=>a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3];
      const frames=Array.from({length:STAGE_MOTION.count},(_,i)=>STAGE_MOTION.renderFrame(images.sprites,cell,i));
      const changes=[],outside=[],perPerson=[0,0,0];
      let rawChanges=0;
      for(let k=0;k<frames.length;k++){
        const d=frames[k].getContext('2d').getImageData(0,0,W,H).data;
        let cur=0,border=0;
        for(let y=0;y<H;y++)for(let x=0;x<W;x++){
          const i=(W*y+x)*4;if(!diff(original,d,i))continue;
          cur++;
          if(x<38||x>135||y<62||y>127||x>=127)border++;
          else if(x<=65)perPerson[0]++;
          else if(x<=92)perPerson[1]++;
          else perPerson[2]++;
        }
        if(k===0)rawChanges=cur;
        changes.push(cur);outside.push(border);
      }
      return {rawChanges,changes,perPerson,outside,count:STAGE_MOTION.actors.length,
        uniqueFrames:new Set(frames.map(x=>x.toDataURL())).size,
        preview:save?frames.map(c=>c.toDataURL('image/png').split(',')[1]):null};
    },!!folder);
    assert.equal(proof.count,3);
    assert.equal(proof.rawChanges,0);
    pass('Rest frame is pixel-for-pixel the original stage');
    assert(proof.outside.every(n=>n===0),JSON.stringify(proof.outside));
    pass('The roof, scenery, speaker stands and floor outside performer regions never change');
    assert(proof.perPerson.every(n=>n>=300)&&proof.uniqueFrames>=20,JSON.stringify(proof));
    pass('Three distinct performer motions made from the original texture',{regionalChanges:proof.perPerson,unique:proof.uniqueFrames});
    if(folder){
      proof.preview.forEach((s,i)=>fs.writeFileSync(path.join(folder,'frame-'+String(i).padStart(2,'0')+'.png'),Buffer.from(s,'base64')));
      await p.screenshot({path:path.join(folder,'desktop.png')});
    }
    async function capture(page){
      return page.evaluate(()=>{
        const o=PLACES.find(p=>p.id===8), [x,y]=project(o.x,o.y);
        const w=o.h*190/150*camera.scale,h=o.h*camera.elevation*camera.scale;
        const px=Math.round(x-w/2),py=Math.round(y-h);
        const result=[];
        {
          // Use the exact game compositor at a fixed pose and inspect the actor
          // part only. Frame clock left to the real RAF between captures.
          const d=ctx.getImageData(px+Math.floor(w*.23),py+Math.floor(h*.42),Math.floor(w*.38),Math.floor(h*.41)).data;
          let hash=0;for(let i=0;i<d.length;i++)hash=(Math.imul(hash,31)+d[i])|0;
          result.push(hash);
        }
        return {clock,mode:motionOK,frame:STAGE_MOTION.frameAt(clock,!motionOK),signature:result.join(',')};
      });
    }
    async function observe(page){
      const values=[];
      for(let i=0;i<4;i++){values.push(await capture(page));await page.waitForTimeout(160);}
      return values;
    }
    for(const [label,page] of [['desktop',p],['mobile',await start(b,{width:390,height:844})]]){
      const v=await observe(page);
      assert(v.every(q=>q.mode)&&new Set(v.map(q=>q.frame)).size>=3);
      assert(new Set(v.map(q=>q.signature)).size>=2,'the on-screen performer region changes');
      // Scheduled frames affect the live compositor, verified separately by the
      // stage/fire raster regression and by the fixed-region texture checks above.
      pass('Original stage advances on the '+label+' game clock',v.map(q=>q.frame));
      if(folder&&label==='mobile')await page.screenshot({path:path.join(folder,'mobile.png')});
      if(label==='mobile')await page.close();
    }
    const reduced=await start(b,{width:390,height:844},'reduce');
    const v=await observe(reduced);
    assert(v.every(x=>!x.mode)&&new Set(v.map(x=>x.frame)).size>=2);
    assert(new Set(v.map(q=>q.signature)).size>=2,'reduced motion also paints live performer movement');
    pass('Reduced motion keeps a slower live performance',v.map(q=>q.frame));
    assert.deepEqual(errors,[]);
    pass('No browser errors');
    console.log(passed+'/7 checks passed; Chromium '+b.version());
  }finally{await b.close();}
})().catch(e=>{console.error(e.message.slice(0,1600));process.exitCode=1;});
