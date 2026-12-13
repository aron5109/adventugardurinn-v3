// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson. Render the same tree art that appears in the game.
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');

(async()=>{
  const atlas=await fs.readFile(path.join(root,'assets/park/walk/sprites.webp'));
  const output=path.resolve(process.argv[2]??path.join(root,'docs/qa/tree-2026-12-04'));
  const browser=await chromium.launch({
    headless:true,args:['--no-sandbox'],...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})
  });
  try {
    const page=await browser.newPage({reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.setContent('<main></main>');
    for(const f of ['atlas.js','night-tree.js']) {
      await page.addScriptTag({path:path.join(root,'prototype/park',f)});
    }
    const assets=await page.evaluate(async source=>{
      const image=new Image();image.src=source;await image.decode();
      const canvas=document.createElement('canvas');canvas.width=127;canvas.height=160;
      const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
      const frames={};
      const snap=(state,time,reducedMotion)=>{
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(image,...SPRITES.tree,0,0,127,160);
        NIGHT_TREE.draw(ctx,{x:63.5,y:160,width:127,height:160,time,state,reducedMotion});
        return canvas.toDataURL('image/png').slice(22);
      };
      const strip=document.createElement('canvas');strip.width=4*127;strip.height=3*160;
      const dst=strip.getContext('2d');dst.imageSmoothingEnabled=false;
      [['lights','normal',.64,[0,1,2,3]],['sparks','sparks',.55,[0,1,2,3]],['fire','fire',.11,[0,4,8,12]]].forEach(([name,state,interval,indices],row)=>{
        frames[name]=[];
        indices.forEach((index,col)=>{
          frames[name].push(snap(state,(index+.1)*interval,false));
          dst.drawImage(canvas,127*col,160*row);
        });
      });
      const stable=['normal','sparks','fire','fixed'].every(state=>snap(state,.1,true)===snap(state,54,true));
      const mobile=document.createElement('canvas');mobile.width=41;mobile.height=47;
      const mctx=mobile.getContext('2d');
      mctx.imageSmoothingEnabled=false;
      const mobileFrames=Array.from({length:16},(_,i)=>{
        mctx.clearRect(0,0,41,47);
        mctx.drawImage(image,...SPRITES.tree,0,0,41,47);
        NIGHT_TREE.draw(mctx,{x:20.5,y:47,width:41,height:47,state:'fire',time:(i+.25)*.11});
        return mctx.getImageData(0,0,41,47).data;
      });
      const hot=(d,i)=>d[i+3]>225&&d[i]>150&&d[i]-d[i+2]>35&&d[i]>d[i+1];
      const tracking=mobileFrames.map((here,index)=>{
        const next=mobileFrames[(index+1)%mobileFrames.length];
        let altered=0,silhouette=0,hotHere=0,hotNext=0,top=47;
        for(let i=0;i<here.length;i+=4){
          const a=hot(here,i),b=hot(next,i);
          if(a){hotHere++;top=Math.min(top,Math.floor(i/4/41));}
          if(b)hotNext++;
          if(a!==b)silhouette++;
          if((a||b)&&[0,1,2,3].some(j=>here[i+j]!==next[i+j]))altered++;
        }
        return {altered,silhouette,top,hotHere,hotNext};
      });
      const fireSheet=document.createElement('canvas'); fireSheet.width=127*8;fireSheet.height=160*2;
      const fireCtx=fireSheet.getContext('2d');
      for(let i=0;i<16;i++){
        snap('fire',(i+.1)*.11,false);
        fireCtx.drawImage(canvas,127*(i%8),160*Math.floor(i/8));
      }
      const isolated=snap('fixed',1,false);
      return {frames,stable,tracking,isolated,strip:strip.toDataURL('image/png').slice(22),
        fireSheet:fireSheet.toDataURL('image/png').slice(22)};
    },'data:image/webp;base64,'+atlas.toString('base64'));
    assert.deepEqual(errors,[]);
    assert.equal(new Set(Object.values(assets.frames).flat()).size,12,'all 12 active frames draw different pixels');
    assert.ok(assets.stable,'reduced motion renders a fixed image in every state');
    const min=(field)=>Math.min(...assets.tracking.map(m=>m[field]));
    const max=(field)=>Math.max(...assets.tracking.map(m=>m[field]));
    assert.ok(min('altered')>=25,'flame colors move between every pair of frames at 41×47: '+min('altered'));
    assert.ok(min('silhouette')>=10,'the silhouette is visibly changing too: '+min('silhouette'));
    assert.ok(max('top')-min('top')>=3,'highest warm pixel visibly rises/falls');
    assert.ok(min('hotHere')>75,'every frame keeps a bright flame core (no dark flashing)');

    await fs.mkdir(output,{recursive:true});
    for(const [name,frames] of Object.entries(assets.frames)){
      // Keep two real samples for the bulbs and one per incident, plus the complete atlas.
      const chosen=name==='lights'?[[1,frames[0]],[2,frames[1]]]:[[1,frames[1]]];
      for(const [index,png] of chosen) await fs.writeFile(path.join(output,`${name}-${index}.png`),Buffer.from(png,'base64'));
    }
    await fs.writeFile(path.join(output,'fixed-1.png'),Buffer.from(assets.isolated,'base64'));
    await fs.writeFile(path.join(output,'sprites.png'),Buffer.from(assets.strip,'base64'));
    await fs.writeFile(path.join(output,'fire-frames.png'),Buffer.from(assets.fireSheet,'base64'));
    console.log(JSON.stringify({passed:6,sampledStateFrames:12,fireFrames:16,mobileSize:'41×47',
      minChangingFlamePixels:min('altered'),minChangingFlameSilhouettePixels:min('silhouette'),
      verticalFlameTipTravel:max('top')-min('top'),minBrightFlameCorePixels:min('hotHere'),output}));
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
