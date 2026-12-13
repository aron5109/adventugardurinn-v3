#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// Usage: CHROMIUM_PATH=/path/to/chromium node tools/export_night_character_pngs.cjs [--check]
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const directory=path.resolve(__dirname,'../assets/park/night/characters');
const source=path.resolve(__dirname,'../prototype/park/night-characters.js');
const check=process.argv.includes('--check');
(async()=>{
  const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  try{
    const page=await browser.newPage();
    await page.addScriptTag({path:source});
    const records=await page.evaluate(()=>{
      const {spriteArt,lads}=NIGHT_CHARACTERS;
      function canvas(w,h){
        const c=document.createElement('canvas');c.width=w;c.height=h;
        return c;
      }
      const slug=s=>s.toLowerCase().replace(/ð/g,'d').replace(/þ/g,'th').replace(/æ/g,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
      const output=[];
      for(const [kind,spec] of Object.entries(spriteArt)){
        for(let i=0;i<spec.count;i++){
          const prefix=kind==='stage'?['svid/01-songur','svid/02-songur','svid/03-gitar'][i]:kind==='lad'?`jolasveinar/${String(i+1).padStart(2,'0')}-${slug(lads[i].name)}`:`hreindyr/0${i+1}-hreindyr`;
          const cols=kind==='deer'?4:8;
          const sheet=canvas(spec.width*cols,spec.height*(spec.frames/cols)), dst=sheet.getContext('2d');
          for(let frame=0;frame<spec.frames;frame++){
            const image=canvas(spec.width,spec.height);
            const ctx=image.getContext('2d');
            spec.draw(ctx,i,frame);
            const data=ctx.getImageData(0,0,spec.width,spec.height).data;
            let opaque=0,clear=0;
            for(let k=3;k<data.length;k+=4){if(data[k]===255)opaque++;if(data[k]===0)clear++;}
            if(!opaque||!clear)throw new Error(`Sprite lacks ink or transparency: ${prefix} frame ${frame}`);
            if(!frame)output.push([prefix+'.png',image.toDataURL('image/png').split(',')[1]]);
            dst.drawImage(image,(frame%cols)*spec.width,Math.floor(frame/cols)*spec.height);
          }
          output.push([prefix+'-rammar.png',sheet.toDataURL('image/png').split(',')[1]]);
        }
      }
      return output;
    });
    assert.equal(records.length,38);
    assert.equal(new Set(records.map(([,data])=>data)).size,38,'All stills and sheets differ');
    for(const [name,data] of records){
      const file=path.join(directory,name),bytes=Buffer.from(data,'base64');
      if(check){
        assert.ok(fs.existsSync(file),`Missing ${name}`);assert.ok(fs.readFileSync(file).equals(bytes),`Out of date: ${name}`);
      }else{
        fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,bytes);
      }
    }
    console.log(`${check?'Verified':'Exported'} ${records.length} distinct PNGs (19 originals, 19 frame sheets).`);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
