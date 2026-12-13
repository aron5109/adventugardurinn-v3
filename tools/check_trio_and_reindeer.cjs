// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const arg=process.argv[2]||'demo/gonguprofun.html';
const url=/^(https?|file):/.test(arg)?arg:pathToFileURL(path.resolve(arg)).href;
const shots=process.env.TRIO_DEER_SCREENSHOTS;
const errors=[];
let checks=0;
const pass=(name,detail)=>{checks++;console.log('PASS '+name+(detail?' '+JSON.stringify(detail):''));};
async function start(b,viewport,reducedMotion='no-preference',raven=false){
  const p=await b.newPage({viewport,reducedMotion,isMobile:viewport.width<500,hasTouch:viewport.width<500,ignoreHTTPSErrors:process.env.PLAYWRIGHT_IGNORE_HTTPS_ERRORS==='1'});
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url,{waitUntil:'load',timeout:60000});
  await p.locator('#title-sound').click();await p.locator('#begin').click();
  if(raven)await p.locator('label[for=Raven]').click();
  await p.locator('#confirm').click();await p.waitForFunction(()=>active&&images.sprites);return p;
}
async function place(p,id){
  await p.evaluate(id=>{
    const target=PLACES.find(o=>o.id===id);
    // For a size comparison, put the player beside the same stage, not behind it.
    const points=id===8?[[target.x+51,target.y-13],[target.x-51,target.y-10]]:[[1133,955],[1155,969]];
    const spot=points.find(q=>canWalk(...q));
    if(!spot)throw Error('No walkable viewpoint');
    [player.x,player.y]=spot;camera.x=spot[0];camera.y=spot[1];targetScale=camera.scale;
  },id);
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
}
async function measureTrio(p){
  return p.evaluate(()=>{
    const stage=PLACES.find(o=>o.id===8);
    const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}).getContext('2d');
    function height(c){
      const {width:w,height:h}=c.canvas, pixels=c.getImageData(0,0,w,h).data;
      let min=h,max=-1;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pixels[(y*w+x)*4+3]>175){min=Math.min(min,y);max=Math.max(max,y);}
      return max-min+1;
    }
    const heroH=Math.round(27*camera.scale*(.8+.2*camera.elevation)),heroW=Math.round(heroH*2/3);
    const heroSizes=['gully','raven'].map(name=>{
      const c=canvas(heroW,heroH);c.imageSmoothingEnabled=false;
      c.drawImage(images.sprites,...SPRITES[name+'_idle0'],0,0,heroW,heroH);
      return height(c);
    });
    const scaleH=Math.round(stage.h*camera.scale*camera.elevation);
    const sizes=STAGE_MOTION.actors.map(a=>[Math.round((a.foot-(a.headY-15))*scaleH/SPRITES.stage[3])]);
    return {count:STAGE_MOTION.actors.length,heroSizes,sizes};
  });
}
const measureDeer=p=>p.evaluate(()=>{
  const list=NIGHT_CHARACTERS.reindeer(clock,!deerMotion.checked);
  return list.map(d=>{const [x,y]=project(d.x,d.y);return {x,y,frame:d.frame??d.step??d.phase,visible:x>0&&x<scene.width&&y>0&&y<scene.height};});
});
const distances=(a,b)=>a.map((q,i)=>Math.hypot(q.x-b[i].x,q.y-b[i].y));
(async()=>{
  if(shots)fs.mkdirSync(shots,{recursive:true});
  const b=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),...(process.env.PLAYWRIGHT_PROXY_SERVER?{proxy:{server:process.env.PLAYWRIGHT_PROXY_SERVER}}:{})});
  try{
    for(const viewport of [{width:1280,height:720},{width:390,height:844}]){
      const p=await start(b,viewport,'no-preference',viewport.width<500);
      await place(p,8);
      const v=await measureTrio(p);
      assert.equal(v.count,3);
      assert(v.sizes.flat().every(z=>v.heroSizes.every(hero=>z/hero>=.77&&z/hero<=1.22)),JSON.stringify(v));
      if(shots)await p.screenshot({path:path.join(shots,'trio-'+viewport.width+'.png')});
      pass('Exactly three sprites at player scale, '+viewport.width+'×'+viewport.height,v);
      await place(p,13);
      const a=await measureDeer(p);await p.waitForTimeout(2050);const c=await measureDeer(p);
      assert.equal(c.length,3);assert(a.concat(c).every(d=>d.visible));
      const offset=distances(a,c);assert(offset.every(n=>n>=8),JSON.stringify(offset));
      if(shots)await p.screenshot({path:path.join(shots,'deer-'+viewport.width+'.png')});
      pass('Three deer visibly change position, '+viewport.width+'×'+viewport.height,offset.map(Math.round));
      await p.close();
    }
    const p=await start(b,{width:390,height:844},'reduce');
    await place(p,13);const a=await measureDeer(p);
    await p.waitForTimeout(470);const c=await measureDeer(p);
    assert.deepEqual(a,c);pass('Reduced motion keeps deer still');
    await p.locator('#open-settings').click();
    await p.getByLabel('Hreyfing hreindýra').check();await p.locator('#settings .close').click();
    const d=await measureDeer(p);await p.waitForTimeout(2050);const e=await measureDeer(p);
    assert(distances(d,e).every(n=>n>=8));pass('Player can turn reindeer motion on explicitly');
    assert.deepEqual(errors,[]);pass('No uncaught browser errors');
    console.log(checks+'/7 checks passed; Chromium '+b.version());
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
