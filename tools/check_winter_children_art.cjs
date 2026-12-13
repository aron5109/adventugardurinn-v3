// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// © 2026 Aron Þór Guðmundsson
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const input=process.argv[2]||path.join(__dirname,'../demo/gonguprofun.html');
const url=/^(https?|file):/.test(input)?input:pathToFileURL(path.resolve(input)).href;

(async()=>{
  const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try {
    for(const reducedMotion of ['no-preference','reduce']){
      const page=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url);
      await page.locator('#begin').tap();await page.locator('#confirm').tap();
      await page.waitForFunction(()=>active);
      const result=await page.evaluate(()=>{
        const c=document.createElement('canvas');c.width=52;c.height=56;
        const t=c.getContext('2d',{willReadFrequently:true}), seen=[];
        function sample(){
          const raw=t.getImageData(0,0,c.width,c.height).data;
          const palette=new Set();
          let top=56,bottom=-1,left=52,right=-1,soft=0;
          for(let i=0;i<raw.length;i+=4)if(raw[i+3]){
            const x=(i/4)%52,y=Math.floor(i/4/52);
            top=Math.min(top,y);bottom=Math.max(bottom,y);left=Math.min(left,x);right=Math.max(right,x);
            if(raw[i+3]!==255)soft++;
            palette.add(raw[i]+','+raw[i+1]+','+raw[i+2]);
          }
          seen.push({left,right,top,bottom,colors:palette.size,soft});
          return c.toDataURL();
        }
        const all=winterSnowball.kids.map(k=>['S','E','N','W'].map(dir=>{
          const cell=(f,aim=false,cast=false,progress=-1)=>{
            t.clearRect(0,0,52,56);WinterChildrenArt.draw(t,26,50,k,f,aim,cast,1,dir,false,progress,true);
            return sample();
          };
          return {walk:[0,1,2,3,4,5,6,7].map(f=>cell(f)),
          aim:[.1,.35,.6,.85].map(f=>cell(0,true,false,f)),
          cast:[.1,.35,.6,.85].map(f=>cell(0,false,true,f))};
        }));
        // Production simulation with normalized projection to compare poses without position noise.
        const sim=WINTER_SNOWBALL.create({canWalk}), target={x:877,y:1038,character:'gully'};
        const live=sim.kids.map(()=>({walk:new Set(),aim:new Set(),cast:new Set()}));
        const throwers=new Set();
        for(let n=0;n<420;n++){
          sim.update(1/60,{targets:[target]});
          for(let i=0;i<sim.kids.length;i++){
            const k=sim.kids[i], mode=k.aim?'aim':k.releaseUntil>(n+1)/60+.0001?'cast':'walk';
            if(sim.balls.some(o=>o.owner===k.id))throwers.add(k.id);
            t.clearRect(0,0,52,56);
            sim.drawKid(t,k,{project:(x,y)=>[26+x-k.x,50+y-k.y],scale:.75});
            live[i][mode].add(c.toDataURL());
          }
        }
        return {all,seen,casts:throwers.size,live:live.map(k=>Object.fromEntries(Object.entries(k).map(([key,value])=>[key,value.size])))};
      });
      assert.deepEqual(errors,[]);
      assert.equal(result.all.length,4);assert.equal(result.casts,4);
      assert.ok(result.live.every(k=>k.walk>=4&&k.aim>=3&&k.cast>=3),JSON.stringify(result.live));
      assert.equal(new Set(result.all.map(d=>d[0].walk[0])).size,4);
      for(const k of result.all)for(const [i,d] of k.entries()){
        assert.ok(new Set(d.walk).size>=6,'distinct walk frames/direction '+i+': '+new Set(d.walk).size);
        assert.ok(new Set(d.aim).size>=3,'distinct aim frames/direction '+i);
        assert.ok(new Set(d.cast).size>=3,'distinct throw frames/direction '+i);
        assert.ok(!d.cast.includes(d.aim[0]),'Wind-up and release must not be the same pose');
      }
      for(const s of result.seen)assert.ok(s.colors>=18&&s.left>=1&&s.right<51&&s.top>=2&&s.bottom>=48&&s.bottom<55&&s.soft===0,JSON.stringify(s));
      console.log('PASS 390×844 touch / '+reducedMotion+': four different outfits, 256 transparent walk/aim/throw samples, all four production throw animations advance');
      if(process.env.CHILD_ART_PROOF&&reducedMotion==='no-preference'){
        const sheet=await b.newPage({viewport:{width:1160,height:760}});
        const rows=result.all.map(d=>[d[0].walk[0],d[1].walk[1],d[3].walk[2],d[2].walk[0],d[1].aim[3],d[1].cast[1],d[1].cast[3]]);
        const style='body{background:#132034;color:#f1f6ff;font:16px system-ui;margin:28px}h1{margin:0;font-size:27px}p{margin:5px 0 21px;color:#bac9df}.grid{display:grid;grid-template-columns:158px repeat(7,1fr);gap:8px;align-items:center}div>b{font-size:15px}figure{background:#e6eef8;color:#213455;text-align:center;margin:0;border-radius:10px;padding:7px}img{height:112px;width:104px;image-rendering:pixelated;display:block;margin:auto}figcaption{font-size:12px}';
        await sheet.setContent('<!DOCTYPE html><meta charset="utf-8"><style>'+style+'</style><h1>Snjóvaktin · Fjögur snjóboltabörn</h1><p>Sjö stöður úr leiknum, sýndar í tvöfaldri stærð</p><div class="grid">'+
          rows.map((row,i)=>'<b>'+['Húfa og fléttur','Skíðajakki','Loðfóðruð hetta','Stungin úlpa'][i]+'</b>'+row.map((pic,j)=>'<figure><img src="'+pic+'"><figcaption>'+['Framan','Ganga til hægri','Ganga til vinstri','Aftan','Undirbýr kast','Sleppir bolta','Fylgir eftir'][j]+'</figcaption></figure>').join('')).join('')+'</div>');
        await sheet.screenshot({path:process.env.CHILD_ART_PROOF});
        await sheet.close();
      }
      await page.close();
    }
  } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
