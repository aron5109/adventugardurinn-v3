// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const path=require('node:path'),{pathToFileURL}=require('node:url');
const target=process.argv[2]||'demo/gonguprofun.html';
(async()=>{const b=await chromium.launch(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}:{});try{for(const type of ['desktop','mobile','reduced']){
 const mobile=type!=='desktop', reduce=type==='reduced';
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile,reducedMotion:reduce?'reduce':'no-preference'});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(/^https?:/.test(target)?target:pathToFileURL(path.resolve(target)).href);await p.locator('#begin').click();await p.locator('#confirm').click();
 const result=await p.evaluate(()=>{
 cancelAnimationFrame(animationId);
 const originalText=ctx.fillText.bind(ctx), greetings=[];
 ctx.fillText=(line,x,y,...rest)=>{if(line.startsWith('Góðan')||line.endsWith('aðstoðað?'))greetings.push([line,x,y]);originalText(line,x,y,...rest);};
 const at=(time,y)=>{clock=time;Object.assign(hotdogShop.position,{x:48,y});draw();drawSpeech();return greetings.splice(0);};
 Object.assign(player,HOTDOG_SHOP.door);if(!hotdogShop.enter(player))throw Error('entry failed');enteredShop();
 const no=at(.1,62), a=at(1,44), expiry=at(7,44), still=at(14,44), outside=at(14.1,62), back=at(14.9,44);
 at(4,62);const u=at(4.3,44);
 return {no,a,expiry,still,outside,back,u,height:scene.height,shopTop:shopLayout().top};
 });
 assert.equal(result.no.length+result.expiry.length+result.still.length+result.outside.length,0);
 for(const list of [result.a,result.back,result.u]){
 assert.equal(list.map(([txt])=>txt).join(' '),'Góðan daginn! Get ég aðstoðað?');
 assert.ok(list.every(([txt,x,y])=>y>result.shopTop-20&&y<result.height*.55));
 }
 assert.deepEqual(errors,[]);
 const clip=await p.evaluate(()=>{
  const box=scene.getBoundingClientRect(),[l,t]=shopProject(43,18),{scale}=shopLayout();
  const s=box.width/scene.width;
  return {x:box.left+l*s,y:box.top+t*s,width:9*scale*s,height:11*scale*s};
 });
 await p.evaluate(()=>{clock=1;draw();});
 const frame1=await p.screenshot({clip});
 await p.evaluate(()=>{clock=2.68;draw();});
 const frame2=await p.screenshot({clip});
 assert.equal(frame1.equals(frame2),reduce,'cashier animation follows motion preferences');
 console.log('PASS '+type+': greeting follows proximity and cashier animation follows motion preferences');
 await p.close();
}}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
