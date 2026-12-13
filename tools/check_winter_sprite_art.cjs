#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// © 2026 Aron Þór Guðmundsson
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const input=process.argv[2]||path.join(__dirname,'../demo/gonguprofun.html');
const url=/^(https?|file):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
const out=process.env.WINTER_ART_PROOF;

(async()=>{
  if(out)fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  try {
    await page.goto(url,{waitUntil:'load'});
    await page.locator('#begin').click();await page.locator('#confirm').click();
    await page.waitForFunction(()=>active&&winterRoamers.entities().some(e=>e.id==='raven'));
    const data=await page.evaluate(()=>{
      const W=72,H=64,c=document.createElement('canvas');
      c.width=W;c.height=H;
      const t=c.getContext('2d',{willReadFrequently:true});
      const cards=[];
      function sample(name,pose,draw){
        t.clearRect(0,0,W,H);t.save();draw(t,W/2,H-10);t.restore();
        const pixels=t.getImageData(0,0,W,H).data;
        const palette=new Set();let n=0,alpha=0,minX=W,minY=H,maxX=0,maxY=0;
        let hash=2166136261;
        for(let i=0;i<pixels.length;i+=4){
          if(pixels[i+3]){
            n++; if(pixels[i+3]!==255)alpha++;
            palette.add([pixels[i],pixels[i+1],pixels[i+2]].join(','));
            const x=(i/4)%W,y=Math.floor(i/4/W);
            minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
          }
          for(let b=0;b<4;b++)hash=Math.imul(hash^pixels[i+b],16777619);
        }
        const image=c.toDataURL();
        cards.push({name,pose,image});
        return {hash,n,alpha,colors:palette.size,minX,minY,maxX,maxY};
      }
      const mayor=(dir,f=0,phone=false)=>(t,x,y)=>WinterMayorArt.draw(t,x,y,dir,f,phone);
      const cat=(dir,f=0)=>(t,x,y)=>WinterCatArt.draw(t,x,y,dir,f);
      const child=(kid,dir,f=0,aim=false,release=false)=>(t,x,y)=>WinterChildrenArt.draw(t,x,y,kid,f,aim,release,1,dir,false);
      const four=['down','left','right','up'];
      const m=four.map(dir=>sample('Bæjarstjórinn',dir,mayor(dir)));
      m.push(sample('Bæjarstjórinn','ganga',mayor('right',1)),sample('Bæjarstjórinn','sími',mayor('right',0,true)));
      const a=four.map(dir=>sample('Jólakötturinn',dir,cat(dir)));
      a.push(...[1,2].map(f=>sample('Jólakötturinn','ganga '+f,cat('right',f))));
      const children=winterSnowball.kids.map((kid,i)=>{
        const name='Snjóboltabarn '+(i+1);
        return ['S','W','E','N'].map(dir=>sample(name,dir,child(kid,dir))).concat(
          sample(name,'undirbýr kast',child(kid,'E',0,true)),sample(name,'kastar',child(kid,'E',0,false,true)));
      });
      return {m,a,children,cards};
    });
    for(const sprite of [...data.m,...data.a,...data.children.flat()]){
      assert.ok(sprite.n>150 && sprite.colors>=5,JSON.stringify(sprite));
      assert.equal(sprite.alpha,0,'unit-scale sprites keep hard, clean pixel edges');
      assert.ok(sprite.minX>0 && sprite.maxX<71 && sprite.minY>0 && sprite.maxY<63,'no frame clipping');
    }
    const unique=(series)=>new Set(series.map(s=>s.hash)).size===series.length;
    assert.ok(unique(data.m),'mayor genuinely redraws directions, walk and phone');
    assert.ok(unique(data.a),'cat genuinely redraws directions and walk');
    for(const kid of data.children)assert.ok(unique(kid),'each child has distinct directions and throwing poses');
    assert.ok(unique(data.children.map(k=>k[0])),'all four front silhouettes and clothing differ');
    if(out){
      const names=[...new Set(data.cards.map(x=>x.name))];
      const directions={'down':'Framan','left':'Vinstri','right':'Hægri','up':'Aftan','S':'Framan','W':'Vinstri','E':'Hægri','N':'Aftan'};
      const art=await browser.newPage({viewport:{width:1240,height:1160}});
      await art.setContent(`<!doctype html><html lang="is"><meta charset="utf-8"><title>Snjóvaktin – persónublöð</title><style>
      *{box-sizing:border-box}body{margin:0;padding:30px 42px;background:#142237;color:#edf4ff;font:16px system-ui}
      h1{font-size:28px;margin:0 0 4px}p{margin:0 0 20px;color:#b9c9dd}.strip{display:grid;grid-template-columns:155px repeat(6,1fr);align-items:center;gap:9px;margin-bottom:9px}
      b{font-size:16px}figure{margin:0;border-radius:10px;border:1px solid #becbdd;color:#223148;background:#e4edf7;text-align:center}
      img{display:block;width:144px;height:128px;image-rendering:pixelated;margin:auto}figcaption{font-size:12px;padding:0 0 7px}
      </style><h1>Snjóvaktin · ný persónuteikning</h1><p>Persónur og hreyfingar · sprite-rammar í tvöfaldri stærð</p>`+
      names.map(name=>'<section class="strip"><b>'+name+'</b>'+data.cards.filter(c=>c.name===name).map(c=>'<figure><img alt="" src="'+c.image+'"><figcaption>'+(directions[c.pose]||c.pose)+'</figcaption></figure>').join('')+'</section>').join(''));
      await art.screenshot({path:path.join(out,'personublod.png'),fullPage:true});
      await page.evaluate(()=>{const e=winterRoamers.entities().find(v=>v.id==='mayor');Object.assign(player,{x:e.x-12,y:e.y});Object.assign(camera,{x:e.x,y:e.y});});
      await page.screenshot({path:path.join(out,'baejarstjori-i-leik.png')});
      await page.evaluate(()=>{const k=winterSnowball.kids[0];Object.assign(player,{x:k.x-12,y:k.y});Object.assign(camera,{x:k.x,y:k.y});});
      await page.screenshot({path:path.join(out,'born-i-leik.png')});
      await page.evaluate(()=>{const e=winterRoamers.entities().find(v=>v.id==='cat');Object.assign(player,{x:e.x-12,y:e.y});Object.assign(camera,{x:e.x,y:e.y});});
      await page.screenshot({path:path.join(out,'jolakottur-i-leik.png')});
    }
    assert.deepEqual(errors,[]);
    console.log('PASS: 36 transparent pose/direction samples, 6 distinct characters, walk and action frames; no page errors.');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
