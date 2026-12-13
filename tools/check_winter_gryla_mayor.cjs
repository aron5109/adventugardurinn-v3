// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// © 2026 Aron Þór Guðmundsson
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const input=process.argv[2]||path.join(__dirname,'../demo/gonguprofun.html');
const url=/^(https?|file):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    for(const reducedMotion of ['no-preference','reduce']){
      const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url,{waitUntil:'load'});
      await page.locator('#begin').tap();await page.locator('#confirm').tap();
      await page.waitForFunction(()=>active&&winterRoamers.entities().some(e=>e.id==='raven'));
      const data=await page.evaluate(reduced=>{
        const c=document.createElement('canvas');c.width=92;c.height=68;
        const t=c.getContext('2d',{willReadFrequently:true});
        // The first leg of the mayor's real route projects to a constant
        // diagonal, with rounding like the mobile game projection.
        const sim=createWinterRoamers({canWalk,project:(x,y)=>[Math.round(x*.5),Math.round(y*.09)]});
        const headings=[];
        for(let i=0;i<100;i++){
          sim.update(.02,{player});
          headings.push(sim.entities().find(o=>o.id==='mayor').facing);
        }
        const art=createWinterRoamers({canWalk,project:()=>[46,55]});
        const g=art.entities().find(o=>o.id==='gryla'),m=art.entities().find(o=>o.id==='mayor');
        const signature=e=>{
          t.clearRect(0,0,c.width,c.height);
          art.draw(t,e,{reducedMotion:reduced,scale:1});
          const px=t.getImageData(0,0,c.width,c.height).data;
          let hash=2166136261,minX=c.width,maxX=0,minY=c.height,maxY=0;
          const palette=new Set();
          for(let j=0;j<px.length;j+=4){
            if(px[j+3]){
              const x=(j/4)%c.width,y=Math.floor(j/4/c.width);
              minX=Math.min(minX,x);maxX=Math.max(maxX,x);
              minY=Math.min(minY,y);maxY=Math.max(maxY,y);
              palette.add([px[j],px[j+1],px[j+2]].join(','));
            }
            for(let i=0;i<4;i++)hash=Math.imul(hash^px[j+i],16777619);
          }
          return {hash,colors:palette.size,minX,maxX,minY,maxY,url:c.toDataURL()};
        };
        const angles=['down','left','right','up'];
        const silhouettes=angles.map(facing=>signature({...g,facing}));
        const steps=Array.from({length:8},(_,i)=>signature({...g,facing:'right',moving:true,step:3.45*(i+.1)}));
        const mayor=angles.map(facing=>[false,true].map(phone=>signature({...m,facing,phone})));
        const mayorWalk=[0,1,2,3].map(i=>signature({...m,facing:'right',phone:true,moving:true,step:3.4*(i+.1)}));
        return {headings,silhouettes,steps,mayor,mayorWalk};
      },reducedMotion==='reduce');
      assert.equal(new Set(data.headings).size,1,'rounded sampling must not change heading along a straight diagonal');
      assert.equal(new Set(data.silhouettes.map(s=>s.hash)).size,4,'four camera angles do not reuse one flipped front asset');
      assert.equal(new Set(data.steps.map(s=>s.hash)).size,8,'eight walking poses with and without reduced motion');
      for(const s of [...data.silhouettes,...data.steps]){
        assert.ok(s.colors>=20,'knit, skin, sack and hair remain visible at game scale');
        assert.ok(s.minX>0&&s.maxX<91&&s.minY>0&&s.maxY<67,'sprite is not cropped');
      }
      for(const [off,on] of data.mayor){
        assert.notEqual(off.hash,on.hash,'phone state is visible');
        assert.equal(off.maxY,on.maxY,'phone state does not move the mayor’s feet');
      }
      assert.equal(new Set(data.mayorWalk.map(s=>s.hash)).size,4,'mayor walks when on phone');
      if(process.env.WINTER_FIGURES_PROOF && reducedMotion==='no-preference'){
        const proof=await browser.newPage({viewport:{width:860,height:660}});
        const row=(label,items,names)=>'<section><b>'+label+'</b><div>'+items.map((s,i)=>'<figure><img src="'+s.url+'"><figcaption>'+names[i]+'</figcaption></figure>').join('')+'</div></section>';
        await proof.setContent('<style>body{background:#163047;color:#e8f1f9;font:14px system-ui;margin:26px}h1{font-size:22px}section{margin:0 0 12px}section div{display:flex;gap:6px;margin-top:5px}figure{text-align:center;background:#dce6ef;color:#213947;margin:0;border-radius:6px;overflow:hidden}img{display:block;image-rendering:pixelated;width:92px;height:68px}figcaption{padding:3px 0}</style><h1>Snjóvaktin · Grýla og bæjarstjórinn</h1>'+
          row('Grýla · fjórar áttir',data.silhouettes,['Framan','Vinstri','Hægri','Aftan'])+
          row('Grýla · ganga',data.steps,data.steps.map((_,i)=>i+1))+
          row('Bæjarstjórinn · ganga og sími',data.mayor.flat(),['Framan','Sími','Vinstri','Sími','Hægri','Sími','Aftan','Sími']));
        await proof.screenshot({path:process.env.WINTER_FIGURES_PROOF,fullPage:true});
      }
      assert.deepEqual(errors,[]);
      console.log('PASS 390×844 '+reducedMotion+': stable mayor heading and feet, four phone walks, four Grýla angles/eight strides.');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
