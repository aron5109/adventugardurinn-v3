// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// Original pixel art. Snowball shading, soft snow contact, felt hat and gold scarf.
// The carrot is a separate transparent layer, shared by face and fallen pickup.
const snowmanArt=(()=>{
 const outline='#334656',ice='#a9c4d6',mid='#d0e1ea',snow='#e9f0f0',shine='#fff8e5';
 const mk=()=>{const c=document.createElement('canvas');c.width=52;c.height=56;return c;};
 const empty=mk(),nose=mk();
 function poly(c,col,...v){
   c.fillStyle=col;
   for(let y=0;y<56;y++){
     const z=[];
     for(let i=0;i<v.length;i+=2){
       const j=(i+2)%v.length,a=v[i+1],b=v[j+1];
       if((a>y)!==(b>y))z.push(v[i]+(y+.5-a)*(v[j]-v[i])/(b-a));
     }
     z.sort((a,b)=>a-b);
     for(let i=0;i+1<z.length;i+=2){
       const x=Math.floor(z[i]+.5),r=Math.floor(z[i+1]+.5);
       if(r>x)c.fillRect(x,y,r-x,1);
     }
   }
 }
 const a=empty.getContext('2d'),n=nose.getContext('2d'),P=(col,...v)=>poly(a,col,...v);
 function sq(col,x,y,w=1,h=1){a.fillStyle=col;a.fillRect(x,y,w,h);}
 P('#768c9d',9,51,20,48,38,48,49,51,48,53,41,55,18,55,11,54);
 P(ice,10,52,20,51,36,51,43,52,38,54,20,54);
 P('#493528',16,38,14,39,3,30,1,26,2,25,6,29,5,25,6,24,8,29,11,28,12,29,9,31);
 P('#493528',36,37,47,27,47,22,48,22,49,26,51,24,52,25,50,28,51,28,51,30,48,30,38,41);
 P('#a3794e',5,29,8,30,15,36,15,37,9,33);P('#a3794e',39,37,48,28,49,28,44,33,39,38);
 P(outline,20,28,33,28,38,32,42,39,42,46,39,50,34,52,19,52,14,50,11,46,11,39,14,33);
 P(ice,20,30,33,30,38,34,40,39,40,46,37,49,33,51,20,51,15,49,12,45,13,38,16,33);
 P(mid,20,31,32,31,36,35,38,40,38,45,34,48,28,50,20,49,15,46,14,42,16,36);
 P(snow,20,31,30,31,34,35,36,39,35,43,31,46,24,48,18,47,16,44,16,38);
 P(shine,20,33,27,33,25,35,21,36,19,39,17,39,18,36);P('#b5cddc',37,41,39,42,37,45,35,45);
 P(outline,21,11,32,11,37,14,39,20,39,25,35,30,31,32,21,31,16,28,14,23,14,18,17,14);
 P(ice,21,12,32,12,36,15,38,20,38,25,34,29,29,31,22,30,17,27,15,23,15,18,18,15);
 P(mid,21,13,31,12,35,15,37,20,36,25,33,28,28,29,21,28,17,25,16,21,17,17);
 P(snow,21,13,30,13,34,16,35,20,34,24,30,27,24,28,20,26,17,23,17,19,19,15);
 P(shine,21,15,26,15,25,17,21,18,20,21,18,21,18,18);
 P('#241e22',17,12,18,10,19,4,22,2,30,1,34,3,36,8,39,10,39,13,35,15,22,16,16,15,15,14);
 P('#50362c',20,5,23,3,29,2,32,3,34,7,33,9,21,11);
 P('#714b31',21,5,24,3,29,3,28,4,24,5,22,8,20,8);
 P('#b07c47',19,9,24,8,34,7,35,9,28,11,19,12);P('#e2af69',20,9,25,8,30,8,28,9,20,10);
 P('#38292a',18,12,24,12,34,10,38,11,37,13,33,14,22,15,17,14);
 P('#77543d',18,13,23,13,33,11,36,11,34,12,26,14,18,14);
 P('#2a2525',21,18,24,18,25,20,23,22,21,21,20,20);
 P('#2a2525',30,17,33,17,34,19,32,21,30,20,29,19);sq('#84909a',21,18);sq('#84909a',30,17);
 P('#362b2a',21,24,23,25,26,26,30,25,33,22,34,23,33,25,30,27,25,28,22,27,20,25);
 sq('#d9a9a0',18,23,2);sq('#d9a9a0',34,21,2);sq('#afc4ce',27,21);
 for(const [x,y] of [[28,35],[29,41],[28,46]]){
   P('#302b2c',x,y,x+3,y,x+4,y+2,x+2,y+4,x,y+3,x-1,y+1);sq('#6d6561',x,y,2);
 }
 P('#785024',16,27,19,28,25,29,31,28,36,26,37,29,34,33,27,35,22,34,19,37,18,43,14,47,9,45,10,41,13,34,12,31);
 P('#b77721',16,28,19,29,25,30,31,29,36,27,36,29,33,32,27,34,22,33,18,36,17,42,14,46,10,44,13,40,14,35,13,32);
 P('#e1a62f',15,29,19,30,27,31,34,28,35,29,31,32,23,32,18,33,15,38,14,43,11,44,12,40,14,35,14,31);
 P('#ffd563',16,29,20,30,27,30,33,28,34,29,27,32,20,31,17,33,16,37,14,38,15,32);
 P('#784d21',17,33,20,32,21,34,20,36,18,36,17,35);P('#f2bb40',18,33,20,33,20,34,18,35);
 sq('#765020',10,43);sq('#765020',12,44);sq('#765020',14,44);sq('#efbc4a',10,44);sq('#efbc4a',12,45);sq('#efbc4a',14,45);
 poly(n,'#843b21',26,20,28,19,34,20,37,21,36,22,29,24,26,23);
 poly(n,'#e8722d',27,20,29,20,35,21,32,22,28,23,27,22);
 poly(n,'#ffb95b',26,20,30,20,32,21,27,21);
 return {empty,nose};
})();
const snowmanSprites=(()=>{
 const map={};
 if(typeof Image!=='function')return map;
 const paths={
   full:'../assets/park/snowman/snowman_full.png',
   nonose:'../assets/park/snowman/snowman_nonose.png',
   carrot:'../assets/park/props/carrot.png'
 };
 for(const [k,src] of Object.entries(paths)){
   const img=new Image();img.decoding='async';img.src=src;map[k]=img;
 }
 return map;
})();
function drawSnowmanArt(ctx,x,y,hasNose=true,height=54){
 const sprite=snowmanSprites[hasNose?'full':'nonose'];
 if(sprite&&sprite.complete&&sprite.naturalWidth>0){
   const h=Math.round(height*1.08),w=Math.round(h*240/260);
   const left=Math.round(x-w/2),top=Math.round(y-h*252/260);
   ctx.save();
   ctx.fillStyle='rgba(40,61,101,.22)';ctx.beginPath();
   ctx.ellipse(x,y,w*.36,Math.max(2,h*.075),0,0,Math.PI*2);ctx.fill();
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   ctx.drawImage(sprite,left,top,w,h);
   ctx.restore();
   return;
 }
 const w=Math.round(height*52/56),left=Math.round(x-w/2),top=Math.round(y-height),h=Math.round(height);
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(snowmanArt.empty,left,top,w,h);
 if(hasNose)ctx.drawImage(snowmanArt.nose,left,top,w,h);
 ctx.restore();
}
function drawSnowmanCarrot(ctx,x,y,width=13){
 const sprite=snowmanSprites.carrot;
 if(sprite&&sprite.complete&&sprite.naturalWidth>0){
   const w=Math.max(4,Math.round(width*1.35)),h=Math.max(3,Math.round(w*80/128));
   ctx.save();
   ctx.fillStyle='rgba(40,61,101,.22)';ctx.beginPath();
   ctx.ellipse(x,y,w*.38,Math.max(1.5,h*.18),0,0,Math.PI*2);ctx.fill();
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   ctx.drawImage(sprite,Math.round(x-w/2),Math.round(y-h*0.85),w,h);
   ctx.restore();
   return;
 }
 const w=Math.round(width),h=Math.round(width*5/11),left=Math.round(x-w/2),top=Math.round(y-h);
 ctx.save();ctx.imageSmoothingEnabled=false;
 ctx.drawImage(snowmanArt.nose,26,19,11,5,left,top,w,h);
 ctx.restore();
}
