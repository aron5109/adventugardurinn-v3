// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
const url=/^(file|https?):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
  try{
    for(const reducedMotion of ['no-preference','reduce']){
      const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion});
      const errors=[];page.on('pageerror',e=>errors.push(e.message));
      await page.goto((url)+'?debug=1');await page.locator('#begin').tap();await page.locator('#confirm').tap();
      await page.locator('#open-settings').tap();await page.locator('#test-storm').tap();
      assert.equal(await page.locator('#storm-remaining').textContent(),'1:00');
      assert.match(await page.locator('#deer-task').textContent(),/Elding.*staður 13/);
      const visual=await page.evaluate(()=>{
        function render(t,decor){
          const c=document.createElement('canvas');c.width=333;c.height=720;
          const g=c.getContext('2d');g.fillStyle='#c8ddec';g.fillRect(0,0,c.width,c.height);
          WINTER_STORM.draw(g,c.width,c.height,t,decor);
          return g.getImageData(0,0,c.width,c.height).data;
        }
        const a=render(1,!motionOK),b=render(1.41,!motionOK);
        let white=0,blue=0,diff=0;
        for(let i=0;i<a.length;i+=4){
          if(a[i]>200&&a[i+1]>218&&a[i+2]>230)white++;
          if(a[i]<158&&a[i+1]<190&&a[i+2]>a[i])blue++;
          if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])diff++;
        }
        const c=document.createElement('canvas');c.width=333;c.height=720;const g=c.getContext('2d');
        WINTER_DEER.drawDistantStrike(g,600,-100,c.width,c.height,WINTER_DEER.strikeDuration-.65,!motionOK);
        const bolt=g.getImageData(270,60,63,65).data;let golden=0;
        for(let i=0;i<bolt.length;i+=4)if(bolt[i]>240&&bolt[i+1]>195&&bolt[i+2]<206&&bolt[i+3]>150)golden++;
        const [x,y]=project(deerGate.x,deerGate.y);
        return {white,blue,diff,golden,offscreen:x<0||x>scene.width||y<0||y>scene.height};
      });
      assert.ok(visual.white>400&&visual.blue>4000,'snow streaks and storm tint paint on a small screen');
      assert.ok(visual.golden>=10&&visual.offscreen,'clear lightning edge marker while the gate is offscreen');
      assert.ok(visual.diff>500,'snow moves even when reduced motion is on');
      await page.locator('#tasks-toggle').tap();
      const layout=await page.evaluate(()=>{
        const rect=i=>document.querySelector(i).getBoundingClientRect();
        return {below:rect('#deer-task').y>=rect('#task-list').top&&rect('#storm-banner').height===0,usable:!document.querySelector('#deer-task').hidden};
      });
      assert.deepEqual(layout,{below:true,usable:true});
      await page.locator('#tasks-toggle').tap();
      const computed=await page.evaluate(()=>{
        const outside={x:deerGate.x+16,y:deerGate.y};const blocked=[];
        const test=WINTER_DEER.create({animals:NIGHT_CHARACTERS.reindeer,gate:deerGate,canWalk});
        test.start(20,!motionOK);
        let crossed=0;
        for(let i=0;i<320;i++){test.update(.02);crossed=Math.max(crossed,test.deer.filter(d=>d.x>deerGate.x).length);}
        const escape=test.deer.map(d=>({x:d.x,y:d.y}));
        for(const p of escape)for(let i=0;i<=100;i++){
          const t=i/100,x=p.x+(outside.x-p.x)*t,y=p.y+(outside.y-p.y)*t;if(!canWalk(x,y))blocked.push([x,y]);
        }
        return {crossed,escape,blocked:blocked.slice(0,8),early:!!test.choice(escape[0]),flash:winterDeer.flash};
      });
      assert.equal(computed.crossed,3);assert.equal(computed.early,false);assert.deepEqual(computed.blocked,[]);
      const to=async p=>page.evaluate(p=>{player.x=p.x;player.y=p.y;renderNightActions();},p);
      const outside=await page.evaluate(()=>({x:deerGate.x+16,y:deerGate.y}));
      await to(outside);
      await page.getByRole('button',{name:'Gera við hliðið · F'}).tap();
      await page.waitForFunction(()=>winterDeer.phase==='herd');
      for(let i=0;i<3;i++){
        await page.waitForFunction(i=>winterDeer.deer[i]?.state==='loose',i);
        const d=await page.evaluate(i=>({x:winterDeer.deer[i].x,y:winterDeer.deer[i].y}),i);
        await to(d);
        await page.getByRole('button',{name:'Leiða hreindýr að hliðinu · F'}).tap();
        assert.equal(await page.evaluate(i=>winterDeer.deer[i].state,i),'follow');
        await page.evaluate(async ({s,p})=>{
          for(let j=1;j<=18;j++){const u=j/18;player.x=s.x+(p.x-s.x)*u;player.y=s.y+(p.y-s.y)*u;await new Promise(r=>setTimeout(r,35));}
        },{s:d,p:outside});
        await page.waitForFunction(i=>winterDeer.count===i+1,i);
        assert.equal(await page.evaluate(i=>winterDeer.deer[i].x<deerGate.x,i),true);
      }
      assert.equal(await page.evaluate(()=>winterDeer.phase),'close');
      assert.match(await page.locator('#deer-task').textContent(),/lokaðu hreindýrahliðinu/);
      assert.equal(await page.evaluate(()=>canWalk(deerGate.x,deerGate.y)),true);
      await to({x:outside.x-30,y:outside.y});
      assert.equal(await page.getByRole('button',{name:'Loka hreindýrahliðinu · F'}).count(),0,'cannot close from inside and trap the player');
      await to(outside);
      await page.getByRole('button',{name:'Loka hreindýrahliðinu · F'}).tap();
      assert.equal(await page.evaluate(()=>winterDeer.phase),'done');
      await page.waitForFunction(()=>document.querySelector('#deer-task').hidden);
      assert.equal(await page.evaluate(()=>canWalk(deerGate.x,deerGate.y)),false,'closed gate blocks the opening');
      assert.equal(await page.evaluate(()=>winterDeer.start(clock,false)),false);
      assert.deepEqual(errors,[]);
      console.log('PASS '+reducedMotion+': visible snow and offscreen lightning badge; 1:00 storm, repair, 3 deer in and gate latched');
      await page.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
