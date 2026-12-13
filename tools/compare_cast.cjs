// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// Render both HTML files with the same browser. Compare isolated actor rasters,
// not entire game screens (the v3 camera, HUD and weather can differ).
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const source='17750611e301edd64933cf24551f0eed3bf6c6ac';
function blob(file){
  const data=fs.readFileSync(file);
  return createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');
}

async function render(browser,file){
  const page=await browser.newPage({viewport:{width:1280,height:720}});
  try{
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(path.resolve(file)).href);
    await page.click('#begin');await page.click('#confirm');
    await page.waitForFunction(()=>active&&images.sprites&&winterRoamers.entities().length>0);
    const result=await page.evaluate(async()=>{
      cancelAnimationFrame(animationId);
      // Hold world scale fixed across versions. Report zoom and screen size separately.
      const sc=1.42*1.50,offset=120;
      const surface=document.createElement('canvas');
      surface.width=240;surface.height=180;
      const c=surface.getContext('2d',{willReadFrequently:true});
      c.imageSmoothingEnabled=false;
      const groups={};
      async function mark(group,draw){
        c.clearRect(0,0,240,180);
        c.save();draw();c.restore();
        const raw=c.getImageData(0,0,240,180).data;
        if(!raw.some(v=>v!==0))throw Error('Empty sample in '+group);
        const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',raw));
        (groups[group]??=[]).push(Array.from(bytes,v=>v.toString(16).padStart(2,'0')).join(''));
      }
      const tau=Math.PI*2,dirs=['right','down','left','up'];
      const world=createWinterRoamers({canWalk:()=>true,project:(x,y)=>[x,y]});
      const visitors=new Map(world.entities().map(o=>[o.id,o]));
      const person=(name,id,facing,step,extra={})=>mark(name,()=>{
        if(!visitors.has(id))throw Error(id);
        world.draw(c,{...visitors.get(id),x:offset,y:143,facing,moving:true,step,scared:false,...extra},
          {scale:sc,elevation:camera.elevation});
      });
      for(const facing of dirs){
        for(let frame=0;frame<4;frame++){
          for(const phone of [false,true])await person('mayor','mayor',facing,(frame+.2)*3.4,{phone});
          for(let id=0;id<7;id++)await person('tree-guests','guest-park-'+id,facing,(frame+.2)*tau/4/.26);
        }
        for(let frame=0;frame<8;frame++){
          for(const id of ['guest-a','guest-b'])await person('snow-guests',id,facing,(frame+.2)*3.15);
          await person('gryla','gryla',facing,(frame+.2)*3.45);
          await mark('bear',()=>WINTER_BEAR.drawWear(c,{x:offset,y:143,height:74,facing,moving:true,step:(frame+.2)*2.6,waving:false}));
        }
        // Compare the cat on its native grid. Fractional row seams are tested separately.
        for(const [pose,frames] of Object.entries({walk:8,settle:3,sit:1,groom:8,rise:3})){
          for(let f=pose==='walk'?-1:0;f<frames;f++)await mark('cat-native',()=>WinterCatArt.draw(c,offset,143,facing,f,pose));
        }
        const dir={right:'E',left:'W',down:'S',up:'N'}[facing];
        for(const kid of winterSnowball.kids){
          for(const [pose,frames] of Object.entries({walk:8,idle:1,aim:4,release:4,hit:1})){
            for(let f=0;f<frames;f++)await mark('snow-children',()=>
              WinterChildrenArt.draw(c,offset,143,kid,f,pose==='aim',pose==='release',sc*.86,dir,
                pose==='hit',(f+.1)/frames,pose==='walk'));
          }
        }
      }
      for(const id of ['adult','child','teen'])for(let d=0;d<8;d++)for(let f=0;f<12;f++){
        await mark('skaters',()=>drawSkaterArt(c,offset,143,sc,id,tau*d/8,tau*(f+.2)/12));
      }
      for(let i=0;i<3;i++)for(let frame=0;frame<12;frame++)for(const flip of [true,false]){
        await mark('herd',()=>NIGHT_CHARACTERS.drawReindeer(c,{i,frame},{x:offset,y:143,scale:sc,flip}));
      }
      for(const key of ['car','officer']){
        const img=policeSprites[key];await img.decode();
        await mark('police-'+key,()=>c.drawImage(img,20,20));
      }
      const tow=WINTER_TRAILER.create();tow.reset('gully');
      if(!tow.dispatch())throw Error('Dispatch failed');
      for(let i=0;i<44;i++){
        if(i===25)tow.finishWork();
        const poses=tow.poses;
        if(!poses.length)break;
        const ox=(poses[0].x+poses[1].x)/2,oy=(poses[0].y+poses[1].y)/2;
        const project=(x,y,z=0)=>[Math.round(offset+((x-ox)*rotationCos-(y-oy)*rotationSin)*sc),
          Math.round(105+(((x-ox)*rotationSin+(y-oy)*rotationCos)*camera.pitch-z*camera.elevation)*sc)];
        await mark('tow-and-trailer',()=>{for(const pose of poses)WINTER_TRAILER.draw(c,pose,{project,scale:sc});});
        tow.update(.5,{helperProgress:Math.min(1,Math.max(0,(i-17)/7))});
      }
      for(let i=0;i<6;i++)await mark('campfire',()=>CAMPFIRE_ART.draw(c,{x:offset,y:143,width:124,height:92,time:i/8}));
      for(let i=0;i<4;i++)await mark('craft-child',()=>drawCraftChild(c,offset,143,sc,(i+.1)/2.5));
      for(const img of [CRAFT_ART.ornament(),CRAFT_ART.ornaments()])await mark('ornaments',()=>c.drawImage(img,0,0));
      for(let i=0;i<STAGE_MOTION.count;i++)await mark('stage',()=>c.drawImage(STAGE_MOTION.renderFrame(images.sprites,SPRITES.stage,i),0,0));
      for(const [name,frame] of Object.entries(SPRITES)){
        if(/^(gully|raven)_/.test(name))await mark('heroes',()=>c.drawImage(images.sprites,...frame,0,0,frame[2],frame[3]));
      }
      return {groups,zoom:zoomInput.valueAsNumber};
    });
    const displays=[];
    for(const [width,height] of [[1280,720],[390,844],[690,320],[1920,1080]]){
      await page.setViewportSize({width,height});
      displays.push(await page.evaluate(()=>{resize();return [scene.width,scene.height];}));
    }
    return {...result,displays};
  }finally{await page.close();}
}
(async()=>{
  const [ref,candidate='demo/gonguprofun.html']=process.argv.slice(2);
  assert.ok(ref,'Pass a local copy of gemini-fixes/demo/gonguprofun.html as the first argument');
  assert.equal(blob(ref),source,'Wrong reference. Use gemini-fixes 027166e');
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const a=await render(browser,ref),b=await render(browser,candidate);
    let total=0,changed=0;
    for(const [name,hashes] of Object.entries(a.groups)){
      const values=b.groups[name];
      assert.equal(values.length,hashes.length,name);
      const mismatch=hashes.filter((hash,i)=>hash!==values[i]).length;
      console.log(name,hashes.length-mismatch,'/',hashes.length);
      total+=hashes.length;changed+=mismatch;
    }
    console.log('Matched',total-changed,'of',total,'samples in',blob(candidate));
    console.log('Default zoom',a.zoom,b.zoom);
    console.log('Canvas sizes',a.displays,b.displays);
    assert.equal(changed,0,'Different samples');
    assert.equal(a.zoom,b.zoom);
    assert.deepEqual(b.displays,a.displays);
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
