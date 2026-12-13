// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');

// Exact source objects at gemini-fixes 027166e. The v3 notice is a separate first line.
const originals={
  "craft-art": "196423cd231d60f143600e7d16841b118f8204f1",
  "skater-art": "237855d07da4f15ccbadd9cd5d02ee5cd26a23cd",
  "visitor-art": "54cd72f70eb0c3e2e4902c6e5ab0cc1bd7aa0157",
  "campfire-art": "794ddd711019a13b18567e8480b66d3136564249",
  "winter-mayor-art": "cae89154cf46af248fcf534fec0f7ee50416dfdf",
  "winter-trailer": "dc5358f2a384f7f690614a7683c050f59dc9f660",
  "winter-children-art": "35643d0f84f0224356fa988722cb10ef47c934cd",
  "winter-bear": "e422259fe868f14744ff3fbd63bcf949162a3f10",
  "night-characters": "bbc5569bc0cdc675bc25d09b798af5b2729cd207",
  "snowman-art": "f9867119deef466a2d16c1309eae243fa73be285",
  "night-scenery": "08495540619605d0b1df64fb9cd5ef9663f019f8"
};
for(const [file,sha] of Object.entries(originals)){
  const code=fs.readFileSync(path.join(root,'prototype','park',file+'.js'),'utf8');
  const bytes=Buffer.from(code.slice(code.indexOf('\n')+1));
  const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  assert.equal(blob,sha,file+' changed from the reference release');
}
const html=fs.readFileSync(path.join(root,'demo/gonguprofun.html'),'utf8');
const refs={car:'d5a383de06dcf6ce9930c27caed859ffc6703a4a18444ca3e0d66bcb439e5195',
  officer:'9c891df814bc96770c911796246119630ced7b9966ddf4542cd7eb34e7cd57ba'};
for(const [key,sha] of Object.entries(refs)){
  const start=html.indexOf('<svg id="police-'+key+'-art"');
  assert.ok(start>0);
  const svg=html.slice(start,html.indexOf('</svg>',start)+6);
  assert.equal(createHash('sha256').update(svg).digest('hex'),sha,key);
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    await page.goto(pathToFileURL(path.join(root,'demo/gonguprofun.html')).href);
    await page.click('#begin');
    await page.click('#confirm');
    await page.waitForFunction(()=>active);
    const police=await page.evaluate(async()=>Promise.all(Object.values(policeSprites).map(async img=>{
      await img.decode();
      return [img.naturalWidth,img.naturalHeight,img.src.startsWith('data:image/svg+xml')];
    })));
    assert.deepEqual(police,[[104,48,true],[35,54,true]]);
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
      const herd=NIGHT_CHARACTERS.spriteArt.deer;
      const coats=[];
      for(let id=0;id<herd.count;id++){
        const phases=new Set();
        for(let f=0;f<herd.frames;f++){
          clear();c.save();c.translate(10,10);herd.draw(c,id,f);c.restore();
          phases.add(surface.toDataURL());
        }
        coats.push(phases.size);
      }
      return {seams,coats};
    });
    assert.deepEqual(result,{seams:[],coats:[12,12,12]});
    await page.locator('#zoom').evaluate(el=>{
      el.value='120';
      el.dispatchEvent(new Event('input'));
      el.dispatchEvent(new Event('change'));
    });
    await page.reload();
    assert.equal(await page.inputValue('#zoom'),'120','Retain a saved camera setting');
    console.log('PASS camera preferences, 11 original modules, both police sprites, 80 cat poses at scale and 36 reindeer frames');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
