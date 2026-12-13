// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
const url=/^(file|https?):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{});
  try{
    for(const reducedMotion of ['no-preference','reduce']){
      const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto(url);await page.locator('#begin').tap();await page.locator('#confirm').tap();
      await page.waitForFunction(()=>active&&winterRoamers.entities().some(e=>e.id==='raven'));
      const r=await page.evaluate(()=>{
        const captured=[];
        const saved=drawSprite;
        try{
          drawSprite=(k)=>captured.push(k);
          for(const character of ['gully','raven'])
            for(const step of [0,6.3,12.6,18.9+.001])
              drawPerson({...player,character,step,moving:true,facing:'right'});
        }finally{drawSprite=saved;}
        return {captured,reduced:!motionOK};
      });
      assert.equal(r.reduced,reducedMotion==='reduce');
      assert.ok(r.captured.filter(k=>k.startsWith('gully_right')||k.startsWith('gully_walk_')).length===4);
      assert.equal(new Set(r.captured).size,8,'four frames per player even with fewer decorative animations');
      const sequence=await page.evaluate(()=>{
        const options={canWalk,project:(x,y)=>[x,y]};
        const a=createWinterRoamers(options);
        const c=document.createElement('canvas');c.width=c.height=96;
        const g=c.getContext('2d');
        const kid=weekMotionKid();
        function weekMotionKid(){
          return [0,1.5,3,4.5].map(step=>{
            g.clearRect(0,0,96,96);
            const k={...winterSnowball.kids[0],x:48,y:73,dx:1,dy:0,
              waitingUntil:-1,aim:null,releaseUntil:-1,step};
            winterSnowball.drawKid(g,k,{project:(x,y)=>[x,y],scale:1,reducedMotion:!motionOK});
            return c.toDataURL();
          });
        }
        const state=Array.from({length:960},(_,i)=>{
          a.update(1/30);const e=a.entities().find(x=>x.id==='cat');
          return {t:i/30,x:e.x,y:e.y,moving:e.moving,rest:e.catRestStart};
        });
        const first=state.findIndex(s=>Number.isFinite(s.rest));
        if(first<0)return {first};
        const b=createWinterRoamers({...options,project:()=>[48,75]});
        const frames=[];
        for(let i=0;i<=first+165;i++){
          b.update(1/30);
          if([-8,-1,3,9,21,35,48,56,64,70,76,139,149,155,164].includes(i-first)){
            const e=b.entities().find(x=>x.id==='cat');
            g.clearRect(0,0,96,96);
            b.draw(g,e,{reducedMotion:!motionOK});
            frames.push(c.toDataURL());
          }
        }
        return {first,frames,kid,rest:state.slice(first+1,first+150),resumed:state[first+165].moving};
      });
      assert.ok(sequence.first>=7*30&&sequence.first<25*30,'pause reached on the actual collision map');
      assert.ok(sequence.rest.every(s=>!s.moving&&s.x===sequence.rest[0].x&&s.y===sequence.rest[0].y));
      assert.ok(sequence.resumed,'cat resumes the route');
      assert.equal(new Set(sequence.kid).size,4,'snowball child must have four walk frames');
      if(reducedMotion==='reduce')assert.equal(new Set(sequence.frames.slice(2,14)).size,1,'stationary sequence becomes one seated frame with reduced motion');
      else {
        assert.ok(new Set(sequence.frames.slice(2,4)).size>=2,'settling changes the sprite');
        assert.equal(new Set(sequence.frames.slice(4,7)).size,1,'cat remains seated before grooming');
        assert.ok(new Set(sequence.frames.slice(7,11)).size>=3,'lifting and licking the paw alters pixels independently of position');
        assert.notEqual(sequence.frames[11],sequence.frames[13],'takes a step between seated and standing silhouettes');
      }
      assert.deepEqual(errors,[]);
      console.log('PASS mobile touch / '+reducedMotion+': both character gaits, grounded cat stop, '+(r.reduced?'static seated pose':'visible settle, grooming and rise')+', and route resumes');
      if(process.env.CAT_PROOF&&reducedMotion==='no-preference'){
        const proof=await browser.newPage({viewport:{width:1040,height:255}});
        const pics=await page.evaluate(()=>{
          const c=document.createElement('canvas');c.width=70;c.height=50;
          const ctx=c.getContext('2d');
          return [['walk',1],['walk',5],['sit',0],['groom',2],['groom',4],['rise',2]].map(([pose,frame])=>{
            ctx.clearRect(0,0,70,50);WinterCatArt.draw(ctx,35,43,'right',frame,pose);return c.toDataURL();
          });
        });
        const labels=['Ganga · fram','Ganga · aftur','Seta','Lyftir framloppu','Sleikir framloppu','Stendur upp'];
        await proof.setContent('<meta charset=utf-8><style>body{font:16px system-ui;background:#152239;color:#f3f6ff;margin:22px}h1{font-size:25px}main{display:flex;gap:10px}figure{margin:0;padding:8px;text-align:center;background:#e0edf7;color:#192942;border-radius:8px}img{display:block;width:140px;height:100px;image-rendering:pixelated}</style><h1>Snjóvaktin · Jólakötturinn</h1><main>'+pics.map((src,i)=>'<figure><img src="'+src+'"><figcaption>'+labels[i]+'</figcaption></figure>').join('')+'</main>');
        await proof.screenshot({path:process.env.CAT_PROOF});
      }
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
