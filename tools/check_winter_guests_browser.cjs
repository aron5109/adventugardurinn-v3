// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
const input=process.argv[2]||'demo/gonguprofun.html';
const url=/^(https?|file):/.test(input)?input:pathToFileURL(path.resolve(input)).href;
(async()=>{
  const browser=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
  try{
    for(const reducedMotion of ['no-preference','reduce']){
      const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));
      await p.goto(url);await p.locator('#begin').tap();await p.locator('#confirm').tap();
      const painted=await p.evaluate(()=>{
        const real=winterRoamers.entities().filter(a=>a.kind==='winter-guest'&&['guest-a','guest-b'].includes(a.id));
        const roamer=createWinterRoamers({canWalk:()=>true,project:()=>[54,92]});
        function image(e,facing,step,moving=true){
          const c=document.createElement('canvas');c.width=108;c.height=116;
          const g=c.getContext('2d');roamer.draw(g,{...e,scared:false,phone:false,facing,step,moving},{scale:2.1,reducedMotion:!motionOK});
          const pix=g.getImageData(0,0,c.width,c.height).data;
          let min=116,max=0;const alpha=[],palette=new Set();
          for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
            const i=4*(x+y*c.width);
            if(pix[i+3]){min=Math.min(min,y);max=Math.max(max,y);palette.add(pix.slice(i,i+3).join(','));}
            alpha.push(pix[i+3]?'1':'0');
          }
          return {alpha:alpha.join(''),palette:[...palette],height:max-min,base:max,gait:alpha.slice(74*c.width).join('')};
        }
        const a=image(real[0],'down',0,false),b=image(real[1],'down',0,false);
        const poses=real.map(e=>['down','up','right','left'].map(d=>Array.from({length:8},(_,i)=>image(e,d,.2+3.15*i))));
        return {
          ids:real.map(e=>e.id),distinguishable:a.alpha!==b.alpha&&a.palette.includes('55,137,145')&&b.palette.includes('164,103,115'),
          footChanges:poses.every(d=>d.every(f=>new Set(f.map(v=>v.gait)).size>=5)),
          headings:poses.every(d=>new Set(d.map(f=>f[1].alpha)).size>=3),
          grounded:poses.every(d=>d.every(f=>f.every(v=>v.height>45&&v.base>=86&&v.base<=94)))
        };
      });
      assert.deepEqual(painted,{ids:['guest-a','guest-b'],distinguishable:true,footChanges:true,headings:true,grounded:true});
      for(const [id,rgb] of [['guest-a',[55,137,145]],['guest-b',[164,103,115]]]){
        await p.evaluate(id=>{
          const e=winterRoamers.entities().find(a=>a.id===id);
          player.x=camera.x=e.x+14;player.y=camera.y=e.y+18;
        },id);
        await p.waitForFunction(({id,rgb})=>{
          const e=winterRoamers.entities().find(a=>a.id===id),[cx,cy]=project(e.x,e.y);
          if(cx<22||cy<60||cx>scene.width-22||cy>scene.height-10)return false;
          const pix=ctx.getImageData(Math.floor(cx)-20,Math.floor(cy)-58,41,60).data;
          return pix.some((v,i)=>i%4===0&&v===rgb[0]&&pix[i+1]===rgb[1]&&pix[i+2]===rgb[2]);
        },{id,rgb});
      }
      assert.deepEqual(errors,[]);
      console.log('PASS '+reducedMotion+': distinct guest silhouettes and coat colors, four headings, planted alternating steps and both guests painted on the mobile game canvas.');
      await p.close();
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
