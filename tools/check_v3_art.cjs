// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    await page.goto(pathToFileURL(path.join(root,'demo/gonguprofun.html')).href);
    await page.click('#begin');
    await page.click('#confirm');
    await page.waitForFunction(()=>active);
    const car=await page.evaluate(async()=>{
      await policeSprites.car.decode();
      const {naturalWidth,naturalHeight,src}=policeSprites.car;
      return [naturalWidth,naturalHeight,src];
    });
    const png=fs.readFileSync(path.join(root,'assets/park/walk/police_suv_sprite_104x48.png'));
    assert.deepEqual(car.slice(0,2),[104,48]);
    assert.ok(car[2]==='data:image/png;base64,'+png.toString('base64'),'Bundle the actual SUV art');
    assert.equal(await page.inputValue('#zoom'),'150');
    const result=await page.evaluate(()=>{
      const surface=document.createElement('canvas');
      const size=surface.width=surface.height=224;
      const c=surface.getContext('2d',{willReadFrequently:true});
      const pixels=()=>c.getImageData(0,0,size,size).data;
      const clear=()=>c.clearRect(0,0,size,size);
      // When rows are scaled separately, seams appear between them at fractional zoom.
      const seams=[];
      for(const zoom of [70,120,150,160]){
        for(const dir of ['up','down','left','right']){
          for(const pose of ['walk','sit','groom','rise','settle']){
            clear();c.save();
            const factor=baseScale*zoom/100;
            c.translate(112.4,170.3);c.scale(factor,factor);
            WinterCatArt.draw(c,0,0,dir,1,pose);c.restore();
            const p=pixels();
            let opaque=0,partial=0;
            for(let i=3;i<p.length;i+=4){
              if(p[i]===255)opaque++;
              else if(p[i])partial++;
            }
            if(opaque<100||partial)seams.push({zoom,dir,pose,opaque,partial});
          }
        }
      }
      // The three collars must stay visible throughout the walk cycle.
      const herd=NIGHT_CHARACTERS.spriteArt.deer;
      const trim=[0xef5860,0x9a94ef,0x50cbbb],missing=[];
      for(let id=0;id<herd.count;id++){
        for(let f=0;f<herd.frames;f++){
          clear();c.save();c.translate(10,10);herd.draw(c,id,f);c.restore();
          const p=pixels();
          let count=0;
          for(let i=0;i<p.length;i+=4){
            if(p[i+3]===255&&((p[i]<<16)|(p[i+1]<<8)|p[i+2])===trim[id])count++;
          }
          if(count<2)missing.push([id,f]);
        }
      }
      return {seams,missing,deer:herd.count,frames:herd.frames};
    });
    assert.deepEqual(result,{seams:[],missing:[],deer:3,frames:12});
    await page.locator('#zoom').evaluate(el=>{
      el.value='120';
      el.dispatchEvent(new Event('input'));
      el.dispatchEvent(new Event('change'));
    });
    await page.reload();
    assert.equal(await page.inputValue('#zoom'),'120','Retain a saved camera setting');
    console.log('PASS camera preferences, embedded SUV, 80 cat poses at scale and 36 reindeer frames');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
