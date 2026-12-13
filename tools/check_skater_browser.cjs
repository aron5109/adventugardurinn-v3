// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {pathToFileURL}=require('node:url'),path=require('node:path');
const input=process.argv[2]||'demo/gonguprofun.html';
(async()=>{
 const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:undefined);
 try{
  for(const [character,touch] of [['Gully',false],['Raven',true]]){
   const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:850},hasTouch:touch,isMobile:touch,reducedMotion:touch?'reduce':'no-preference'});
   const errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(7000);
   const use=l=>touch?l.tap():l.click();
   await p.goto(/^https?:/.test(input)?input:pathToFileURL(path.resolve(input)).href);
   await use(p.locator('#begin'));if(touch)await use(p.locator('label[for=Raven]'));await use(p.locator('#confirm'));
   const data=await p.evaluate(()=>{
    cancelAnimationFrame(animationId);
    const ids=rinkSkaters(0).map(o=>o.id);
    let min=Infinity,contained=true,moving=true;
    for(let i=0;i<1800;i++){
      const skaters=rinkSkaters(i*.1,!motionOK);
      contained=contained&&skaters.every(o=>inside(o.x,o.y,RINK));
      moving=moving&&skaters.every((o,k)=>Math.hypot(o.x-rinkSkaters(i*.1+.1,!motionOK)[k].x,o.y-rinkSkaters(i*.1+.1,!motionOK)[k].y)>.3);
      for(let a=0;a<skaters.length;a++)for(let b=a+1;b<skaters.length;b++)min=Math.min(min,Math.hypot(skaters[a].x-skaters[b].x,skaters[a].y-skaters[b].y));
    }
    const order=[],api={
      fillRect(){order.push('paint:'+this.fillStyle);},stroke(){order.push('wire');},
      save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},clip(){}
    };
    const testProject=(x,y,z=0)=>[x-1360,(y-1200)*.65-z];
    NIGHT_SCENERY.drawRink(api,RINK,testProject,1,()=>order.push('skaters'));
    const step=order.indexOf('skaters'),firstWire=order.indexOf('wire');
    const height=Math.min(...NIGHT_SCENERY.lightPoints(RINK).flat().map(x=>x[2]));
    Object.assign(camera,{x:1469,y:1360,scale:touchScale()});
    function touchScale(){return scene.width<500?1.1:1.75;}
    draw();
    return {ids,contained,moving,min,height,step,firstWire};
   });
   assert.deepEqual(data.ids,['adult','child','teen']);
   assert.equal(data.contained,true);
   assert.equal(data.moving,true);
   assert.ok(data.min>14,'avoid overlapping boots: '+data.min);
   assert.ok(data.height>=40&&data.step>0&&data.firstWire>data.step,'elevated lights drawn after skater silhouettes');
   if(process.env.SKATER_SHOTS)await p.screenshot({path:'/tmp/skautarar-'+character+'.png'});
   assert.deepEqual(errs,[]);
   console.log('PASS '+character+': three skating paths, physical light height and reflections → skaters → lights, separation '+data.min.toFixed(1));
   await p.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
