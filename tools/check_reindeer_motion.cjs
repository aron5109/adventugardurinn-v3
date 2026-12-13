#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// Real Canvas check at the game's default zoom (not an enlarged sprite-sheet view).
const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
  const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  try{
    const page=await browser.newPage();
    await page.addScriptTag({path:path.join(root,'prototype/park/night-characters.js')});
    const r=await page.evaluate(()=>{
      const {reindeer,drawReindeer,bounds,spriteArt}=NIGHT_CHARACTERS;
      const scale=1.42, angle=170*Math.PI/180, pitch=Math.sin(40*Math.PI/180);
      const project=o=>[
        scale*(o.x*Math.cos(angle)-o.y*Math.sin(angle)),
        scale*pitch*(o.x*Math.sin(angle)+o.y*Math.cos(angle))
      ];
      const c=document.createElement('canvas');c.width=80;c.height=70;
      const ctx=c.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;
      function pixels(i,frame){
        ctx.fillStyle='#afc2d6';ctx.fillRect(0,0,80,70);
        drawReindeer(ctx,{i,frame},{x:40,y:57,scale});
        return ctx.getImageData(0,0,80,70).data;
      }
      function count(a,b,rect){
        let n=0;for(let y=rect[1];y<rect[3];y++)for(let x=rect[0];x<rect[2];x++){
          const k=(y*80+x)*4;
          if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])>42)n++;
        }
        return n;
      }
      const range=Array.from({length:480},(_,n)=>reindeer(n*.2));
      const stayWithin=range.flat().every(o=>o.x>bounds.minX+5&&o.x<bounds.maxX-5&&o.y>bounds.minY+5&&o.y<bounds.maxY-5);
      const motion=reindeer(0).map((_,i)=>{
        const paths=[];
        for(let s=0;s<48;s++){
          let distance=0;
          for(let n=0;n<10;n++){
            const a=project(range[s+n][i]),b=project(range[s+n+1][i]);
            distance+=Math.hypot(b[0]-a[0],b[1]-a[1]);
          }
          paths.push(distance);
        }
        const feet=[],heads=[],shapes=new Set();
        const frames=Array.from({length:spriteArt.deer.frames},(_,frame)=>pixels(i,frame));
        for(const a of frames){
          shapes.add(a.join(','));
          for(const b of frames){
            feet.push(count(a,b,[21,46,62,58]));
            heads.push(count(a,b,[43,15,66,39]));
          }
        }
        return {minimumTravelOverTwoSeconds:+Math.min(...paths).toFixed(2),
          legPixelChange:Math.max(...feet),headPixelChange:Math.max(...heads),uniqueFrames:shapes.size};
      });
      const still=JSON.stringify(reindeer(0,true))===JSON.stringify(reindeer(12,true));
      return {motion,stayWithin,still};
    });
    console.log(JSON.stringify(r,null,2));
    assert.ok(r.stayWithin,'All three tracks stay clear of fence');
    assert.ok(r.still,'Reduced motion is still');
    for(const d of r.motion){
      assert.ok(d.uniqueFrames>=10,'At least ten visibly distinct frames');
      assert.ok(d.minimumTravelOverTwoSeconds>=10,'Every deer visibly moves at least ten projected pixels per two seconds');
      assert.ok(d.legPixelChange>=55,'Raised and planted legs visibly differ');
      assert.ok(d.headPixelChange>=42,'Head and antlers visibly nod');
    }
    console.log('PASS: three independent tracks and visible head/leg animation at default game zoom.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
