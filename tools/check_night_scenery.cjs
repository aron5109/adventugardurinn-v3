#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson — prófun og myndútflutningur.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const scripts=['atlas.js','camera.js','world.js','night-scenery.js'].map(n=>path.join(root,'prototype/park',n));
const realm=vm.createContext({});
for(const file of scripts) vm.runInContext(fs.readFileSync(file,'utf8'),realm);
const {S,boundary,rink,places}=vm.runInContext('({S:NIGHT_SCENERY,boundary:PARK_BOUNDARY,rink:RINK,places:PLACES})',realm);
function inside(x,y,corners){
  return corners.every(([mx,my],i)=>{
    const [nx,ny]=corners[(i+1)%corners.length];
    return (nx-mx)*(y-my)-(ny-my)*(x-mx)>0;
  });
}
assert(S.trees.length>=180);
assert(S.trees.every(s=>places.every(p=>Math.hypot(s.x-p.x,s.y-p.y)>=47)));
assert(new Set(S.trees.map(s=>s.art)).size===2);
assert(S.trees.every(s=>!s.foot));
assert.equal(S.speakers.length,4);
for(const {x,y,side} of S.speakers){
  const a=rink[side],b=rink[(side+1)%4];
  assert(Math.abs(Math.hypot(x-(a[0]+b[0])/2,y-(a[1]+b[1])/2)-7)<1e-8);
  assert(!inside(x,y,rink));
}
assert.equal(S.lightPoints(rink).length,8);
assert(S.lightPoints(rink).every(line=>line.length===17&&line.every(([x,y,z])=>inside(x,y,rink)&&z>=40)));
assert.equal(S.flagColumns(0).length,25);
assert.notDeepEqual(S.flagColumns(0),S.flagColumns(.55));
assert.deepEqual(S.flagColumns(0,true),S.flagColumns(90,true));
console.log('Jaðartré, 4 miðjaðir hátalarar, ljós innan svells, blaktandi fáni og minni hreyfing: staðist.');
if(!process.argv.includes('--browser')&&!process.argv.includes('--write-assets'))process.exit(0);

const {chromium}=require('playwright');
const atlas='data:image/webp;base64,'+fs.readFileSync(path.join(root,'assets/park/walk/sprites.webp')).toString('base64');
(async()=>{
  const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
  try{
    const page=await browser.newPage();
    for(const script of scripts)await page.addScriptTag({path:script});
    const result=await page.evaluate(async source=>{
      const image=new Image();image.src=source;await image.decode();
      function flag(state,time,lift=0,reducedMotion=false) {
        const canvas=document.createElement('canvas');canvas.width=184;canvas.height=392;
        const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
        NIGHT_SCENERY.drawFlag(ctx,{x:92,y:381,width:164,height:374,state,time,lift,reducedMotion,
          drawPole:()=>ctx.drawImage(image,...SPRITES.pole,10,7,164,374)});
        const pixels=ctx.getImageData(0,0,184,392).data;
        const colors=[];
        for(let y=0;y<392;y+=1)for(let x=98;x<182;x++){
          const off=(y*184+x)*4;
          if(pixels[off+3]>220&&pixels[off]>150&&pixels[off+1]<86&&pixels[off+2]<110)colors.push(y);
        }
        return {art:canvas.toDataURL(),mid:colors.reduce((a,b)=>a+b,0)/colors.length};
      }
      const down=flag('down',0),hoisting=flag('hoisting',0,.6),raised=flag('raised',0);
      const strip=document.createElement('canvas');strip.width=184*10;strip.height=392;
      const ctx=strip.getContext('2d');
      const frames=Array.from({length:10},(_,i)=>flag('raised',(i+.1)/8).art);
      for(const [i,data] of frames.entries()){
        const f=new Image();f.src=data;await f.decode();ctx.drawImage(f,i*184,0);
      }
      const rink=document.createElement('canvas');rink.width=470;rink.height=410;
      const project=(x,y,z=0)=>[Math.round(231+(x-1470)*-.985-(y-1360)*.174),
        Math.round(215+((x-1470)*.174+(y-1360)*-.985)*.643-z*.98)];
      const points=RINK.map(([x,y])=>project(x,y));
      const c=rink.getContext('2d');NIGHT_SCENERY.drawRink(c,RINK,project,1);
      const rgba=c.getImageData(0,0,470,410).data;
      let bad=0, lit=0;
      for(let i=0;i<rgba.length;i+=4){
        if(rgba[i+3]<=240)continue;
        lit++;const x=i/4%470+.5,y=Math.floor(i/4/470)+.5;

        const underRink=(yProbe)=>points.every(([ax,ay],j)=>{const [bx,by]=points[(j+1)%4];return (bx-ax)*(yProbe-ay)-(by-ay)*(x-ax)<=0;});
        const overRink=(yProbe)=>points.every(([ax,ay],j)=>{const [bx,by]=points[(j+1)%4];return (bx-ax)*(yProbe-ay)-(by-ay)*(x-ax)>=0;});
        if(!Array.from({length:54},(_,i)=>i-1).some(h=>underRink(y+h)||overRink(y+h))&&x>Math.min(...points.map(p=>p[0]))+2&&x<Math.max(...points.map(p=>p[0]))-2)bad++;
      }
      return {down,hoisting,raised,frames:new Set(frames).size,strip:strip.toDataURL(),
        reduced:flag('raised',0,0,true).art===flag('raised',999,0,true).art,lit,bad};
    },atlas);
    assert(result.down.mid>result.hoisting.mid&&result.hoisting.mid>result.raised.mid);
    assert(result.frames>=8);
    assert(result.reduced);
    assert(result.lit>100&&result.bad===0,`Probed ${result.lit} solid pixels; ${result.bad} outside the rink and raised wire envelope.`);
    if(process.argv.includes('--write-assets')){
      const dest=path.join(root,'assets/park/night/flag');fs.mkdirSync(dest,{recursive:true});
      for(const [name,data] of Object.entries({'flag-down.png':result.down.art,
        'flag-hoisting.png':result.hoisting.art,'flag-flutter-strip.png':result.strip}))
        fs.writeFileSync(path.join(dest,name),Buffer.from(data.split(',')[1],'base64'));
    }
    console.log('Chromium: staðsetning flaggs, 10 hreyfirammar, minni hreyfing og upphækkuð ljós yfir svelli staðfest.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
