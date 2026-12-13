// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// Export a self-contained playhead for frame-by-frame review. Only accept the
// three known snapshots and the local standalone build. No game code is shipped
// by the viewer, only renders captured from each file in an offline browser.
const {chromium}=require('playwright');
const {createHash}=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {readFileSync,writeFileSync}=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const input=process.argv.slice(2);
const objects=['e699ea8bab01275926f82e29772130fce031750d','17750611e301edd64933cf24551f0eed3bf6c6ac','795cb69282ba79ea1d46b784be57a6dec1dade4d'];
assert.equal(input.length,3,'Expected HTML from 7e1bc5c, 027166e and fbe4371, in order.');
for(const [i,expected] of objects.entries()){
  const buf=readFileSync(input[i]);
  assert.equal(createHash('sha1').update('blob '+buf.length+'\0').update(buf).digest('hex'),expected,input[i]);
}
input.push(path.join(root,'demo/gonguprofun.html'));
const sections=[
  ['Skautafólkið',12,'Þegar skautafólkið var teiknað upp á nýtt var það minnkað í samræmi við stærð Gully. Í v3 breyttust litir, líkamsstaða og skautar. Sérprufan sýnir síðustu gerðina úr gemini-fixes.'],
  ['Bæjarstjórinn',4,'Sami bæjarstjóri í öllum fjórum útgáfum. Sýnd eru gönguskref, mismunandi áttir og síminn.'],
  ['Börn við jólatréð',8,'Þrír af sjö gestum sem ganga um garðinn. Við síðustu samstillingu í gemini-fixes fengu þau sömu líkamshlutföll og Gully.'],
  ['Aðrir göngugestir',8,'Tvær úlpur breyttust í síðustu uppfærslu v3 til að loka glufum. Sérprufan sýnir upprunalega sniðið.'],
  ['Lögreglan',1,'Í gemini-fixes er teikning af lögreglubílnum innbyggð í leikinn. Á aðalslóð v3 sést önnur mynd af lögreglubílnum úr sömu geymslu. Lögregluþjónninn er sá sami.'],
  ['Bíllinn hans Raven og kerran',1,'Sama teikning í öllum fjórum útgáfum. Bíllinn er hér á stæðinu með kerruna í eftirdragi.'],
  ['Við tréð og eldinn',12,'Nýja barnið með stjörnuna kom inn við samstillingu 9. desember. Börnin tvö við eldstæðið eru eins í öllum útgáfunum.'],
  ['Snjóboltakast',8,'Fjögur börn á göngu og að kasta. Í v3 breyttust húfur, andlit og skór. Sérprufan sýnir teikningarnar úr Snjóvaktinni.'],
  ['Hreindýrin',12,'Þrjú hreindýr á göngu. Í síðustu uppfærslu v3 fengu þau stærri horn og litríkar ólar. Í sérprufunni eru dýrin eins og í Snjóvaktinni.'],
  ['Jólakötturinn',8,'Í sérprufunni sjást upphaflegir litir og augu. Hver rammi er stækkaður í heilu lagi til að forðast rendur í feldinum.'],
  ['Gestir hjá Grýlu',8,'Gestirnir tveir við snjóboltaleikinn fengu breytt andlit í v3. Grýla hélt sínum upprunalegu hreyfingum.']
];
async function capture(counts){
  cancelAnimationFrame(animationId);
  const w=340,h=108,sc=1.42*1.5,y=93;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
  const cast=createWinterRoamers({canWalk:()=>true,project:(x,y)=>[x,y]});
  const actors=new Map(cast.entities().map(e=>[e.id,e]));
  function actor(id,x,facing,step,phone=false){
    cast.draw(ctx,{...actors.get(id),x,y,scared:false,step,moving:true,facing,phone},{scale:sc,elevation:camera.elevation});
  }
  function walkers(ids,f){
    ids.forEach((id,i)=>actor('guest-park-'+id,(i+.5)*w/ids.length,id===5?'right':'down',(f+.1)*Math.PI/4/.26));
  }
  await Promise.all([policeSprites.car.decode(),policeSprites.officer.decode()]);
  const draw=[
    f=>['adult','child','teen'].forEach((id,i)=>drawSkaterArt(ctx,58+111*i,y,sc,id,[0,Math.PI/2,Math.PI*.75][i],(f+i*3+.1)*Math.PI/6)),
    f=>['down','right','left','up','down'].forEach((dir,i)=>actor('mayor',36+67*i,dir,(i+f+.1)*3.4,i===2||i===4)),
    f=>walkers([0,1,2],f),
    f=>walkers([3,4,5,6],f),
    ()=>{ctx.drawImage(policeSprites.car,46,y-71,153,71);ctx.drawImage(policeSprites.officer,239,y-80,52,80);},
    ()=>{
      const {x:ox,y:oy}=winterTrailer.poses[0];
      const project=(x,y,z=0)=>[Math.round(142+((x-ox)*rotationCos-(y-oy)*rotationSin)*sc),
        Math.round(85+(((x-ox)*rotationSin+(y-oy)*rotationCos)*camera.pitch-z*camera.elevation)*sc)];
      for(const v of winterTrailer.poses)WINTER_TRAILER.draw(ctx,v,{project,scale:sc});
    },
    f=>{drawCraftChild(ctx,65,y,sc,(f+.1)/2.5);CAMPFIRE_ART.draw(ctx,{x:225,y,width:138,height:102,time:f/8});},
    f=>winterSnowball.kids.forEach((k,i)=>{
      const t=(f+i*2)%8,thrower=i===1||i===3;
      WinterChildrenArt.draw(ctx,46+82*i,y,k,f,thrower&&t<4,thrower&&t>=4,sc*.86,['S','E','W','S'][i],false,(t%4+.1)/4);
    }),
    f=>[0,1,2].forEach(i=>NIGHT_CHARACTERS.drawReindeer(ctx,{i,frame:(f+4*i)%12},{x:[56,171,284][i],y,scale:sc,flip:i===2})),
    f=>['right','down','left'].forEach((dir,i)=>{
      const k=sc*(.8+.2*camera.elevation);
      ctx.save();ctx.translate([65,180,279][i],y);ctx.scale(k,k);
      WinterCatArt.draw(ctx,0,0,dir,f,i===2?'groom':'walk');ctx.restore();
    }),
    f=>{actor('guest-a',45,'right',(f+.1)*3.15);actor('guest-b',105,'down',(f+.1)*3.15);actor('gryla',224,'down',(f+.1)*3.45);}
  ];
  return counts.map((n,i)=>{
    const strip=document.createElement('canvas');strip.width=w;strip.height=h*n;
    const t=strip.getContext('2d');
    for(let f=0;f<n;f++){
      ctx.clearRect(0,0,w,h);ctx.save();draw[i](f);ctx.restore();t.drawImage(c,0,f*h);
    }
    return strip.toDataURL();
  });
}
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
  try{
    const columns=[],images=[];
    for(const file of input){
      const page=await b.newPage({viewport:{width:1280,height:720}});
      await page.context().setOffline(true);
      await page.goto(pathToFileURL(path.resolve(file)).href);
      await page.click('#begin');await page.click('#confirm');await page.waitForFunction(()=>active);
      const strips=await page.evaluate(capture,sections.map(s=>s[1]));
      columns.push(strips.map(url=>{
        if(!images.includes(url))images.push(url);
        return images.indexOf(url);
      }));
      await page.close();
    }
    const template=readFileSync(path.join(root,'tools/inspect_cast.html'),'utf8');
    const html=template.replace('/*ART*/null',JSON.stringify({sections,columns,images}))
      .replace('FONT_DATA',readFileSync(path.join(root,'assets/menu/ljos.woff')).toString('base64'))
      .replace('<!--LICENCE-->','<!--\n'+readFileSync(path.join(root,'LICENSE'),'utf8')+'-->');
    writeFileSync(path.join(root,'docs/samanburdur.html'),html);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
