// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';
// Pixlagerð í stíl garðsins: dökkar greninálar, bláleitur snjór og sterkir
// prjónalitir eins og á krökkunum í snjókastinu. Hver mynd er pallettukort —
// einn stafur = einn pixill, '.' = gegnsætt. Breyttu kortinu og myndin breytist.
const CRAFT_ART=(()=>{
 const cache=new Map();
 // --- pallettan ------------------------------------------------------------
 const PAL={
   A:'#8f2230',
   B:'#b06f1c',
   C:'#ef7f6e',
   D:'#d4886a',
   E:'#8ba6d8',
   F:'#49a861',
   G:'#45291f',
   H:'#a6c3f3',
   I:'#f2b48d',
   J:'#e09a2c',
   K:'#6b3f27',
   L:'#1b2440',
   M:'#cdbb85',
   N:'#8a7a5e',
   O:'#a85f4c',
   P:'#ef7b63',
   Q:'#e4806e',
   R:'#f6c75a',
   S:'#6b3c1e',
   T:'#46568a',
   U:'#cfe0ff',
   a:'#15202c',
   b:'#f6f0e4',
   c:'#11454f',
   d:'#e9b24a',
   e:'#a8303c',
   f:'#d6474a',
   g:'#1d7682',
   h:'#2fa3a8',
   i:'#b07a22',
   j:'#9c5f32',
   k:'#ffe2a0',
   l:'#2e3c62',
   m:'#241c22',
   n:'#63c9c0',
   o:'#f0e4d2',
   p:'#43342f',
   q:'#c23a3e',
   r:'#ffd2ae',
   s:'#63493c',
   t:'#cf4a44',
   u:'#c08047',
   v:'#9b2b2f',
   w:'#2f7f4c',
   x:'#cdbba6',
   y:'#d9cab0',
   z:'#e2615a'
 };
 // --- pixlakortin ----------------------------------------------------------
 const SPR={
 CHILD:[
   ".................axoooxa.......................",
   "................axoooooxa......................",
   "................axoooooxa......................",
   "...............aAxoooooxAaaa...................",
   ".............aaAqqxoooxzqAAAa..................",
   "............aAAqqzzxxxzzzqqAa..................",
   "...........aAAqzzzzzzzzzzzzqAa.................",
   "...........aAqqzzzzzzzzzzzzqAa.................",
   "...........aAqqzzzqqqqqqqqqzqAa................",
   "...........aAqqzqqqqqqqqqqqqqAa................",
   "...........aAqqqqAAAAAAAAAqqqxa................",
   "...........axooooooooooooooooxa................",
   "...........axooAooAooAooAooAoxa................",
   "............axooxxxxxxxxxxxxoxa................",
   "............axoxGGIrrrrrrGIDGxa................",
   "............axKKGDIrrrrrrrIDDa.................",
   "...........aGGKKGDIrOrrrOrrIDa.................",
   "...........aGGKKGDIrOrrrOrrIDa.................",
   "...........aGGKKGDIrrrrrrrDIDa.................",
   "............aGKKGDIIrrrrrrDIDa.................",
   "............aGKGGDQIrrOOrQQIDa.................",
   ".............aKGGKDIIrrrrIDDa..................",
   ".............aGaGGGDIIIIIDDcaa.................",
   ".............acBJJJJDDDDDDBccca................",
   "............acBBBBJRJJRJJJBccca................",
   "..........aaacBJJBBBJBBBBBBgccca...............",
   ".........acccgBRJBnnBcnnnhccccca...............",
   ".........acggBBJJBnnhcnnnhccccca...............",
   ".........achgBBJJBnnhcnnhhccgccca..............",
   "........accgggBJBBnnhcnnhhcccccca..............",
   "........acgghgBBBnnnhcnhhhcccccca..............",
   "........acgggggBnnnnhcnhhhcccccca..............",
   "........acgggggcnnnncchhhhcccgcca..............",
   "........acgghggcnnnncchhhhcccccca..............",
   ".........acgggccnnnncchhhgcccccca..............",
   ".........avvvvvvnnnncchhhgcccccca..............",
   ".........avPPttvnccccchhhgccgccca..............",
   "........avvPtttvhhhhhchhhccccccca..............",
   "........avtttttvcccccccccccccccca..............",
   "........avtttttvgggggggggggggcca...............",
   ".........attttvvgggggggggggggca................",
   ".........avvtvvgcccccccccccccca................",
   "..........aaavclllllllllllllLa.................",
   ".............aLlllllllllllllLa.................",
   ".............aLlTlllllllllllLa.................",
   ".............aLlllllllLlllllLa.................",
   ".............aLlllllllallTllLa.................",
   ".............aLllllllaaLllllLaaa...............",
   "............ammmmmmmmmmmmmmmmmmma..............",
   "............amsssssssmmssssssssma..............",
   "............amsssssssmmssssssssma..............",
   "............amsssssssmmssssssssma..............",
   "......EEHHHamppppppppmamppppppppmaHHHHEE.......",
   "....EEHHHHUamppppppppmamppppppppmaHHHHHHEE.....",
   "....EEEEHHHamppppppppmamppppppppmaHHHHEEEE.....",
   "......EEEEEammmmmmmmmmammmmmmmmmmaEEEEEE.......",
   "............aaaaaaaaaaEaaaaaaaaaa.............."],
 ARM:[
   "...............a......",
   "..............aia.....",
   "..............ada.....",
   "..............adda....",
   "..........aaaadkdaaaaa",
   ".........aiiiidkddiiii",
   "..........addkkkkkkdda",
   "...........addkkkkdda.",
   "..........aaadkkkdda..",
   ".........avvvdkdkdda..",
   ".........avtPdkiikda..",
   ".........avtidttvidia.",
   "........avttittttvaia.",
   "........avttttttva.a..",
   ".......acgvtttttva....",
   "......acghhvtvvvva....",
   "....aacgnhhhvcaaa.....",
   ".aaaccgghhhgca........",
   "acccggghhgcca.........",
   "acghhnhhgcca..........",
   ".agghhggcca...........",
   ".acghgccca............",
   "..agccaaa.............",
   "..acaa................",
   "...a.................."],
 STAR:[
   "..........afea..........",
   "..........aCea..........",
   "..........aeea..........",
   "..........ada...........",
   ".........addda..........",
   ".........addda..........",
   "........addddda.........",
   "........addddda.........",
   ".aaaaaaadddkdddaaaaaaa..",
   "addddddddddkdddddddddda.",
   ".addddddddkkkdddddddda..",
   "..adddkkkkkdkdkkkddda...",
   "...aadddkkkkkkkdddaa....",
   ".....adddkkkkkddda......",
   "......addkdkdkiia.......",
   "......addkkkkkiia.......",
   ".....adikkiiikkiia......",
   ".....aiikiiiiikiia......",
   ".....aiiiiaaaiiiia......",
   ".....aiiia...aiiia......",
   "....aiiaa.....aaiia.....",
   "....aia.........aia.....",
   ".....a...........a......",
   "........................"],
 D_heart:[
   ".......a.......",
   "......aMa......",
   "....a.aNa.a....",
   "...aeaaMaaea...",
   ".aaefeaNaefeaa.",
   "aeeffCeaeCffeea",
   "aefbbbfefffffea",
   "aefybbfffffffea",
   "aefybbfffffffea",
   ".aeffbbbffffea.",
   "..aefbbbfffea..",
   "...aebbbfffa...",
   "...aefbbffea...",
   "....aebyfea....",
   ".....aefea.....",
   "......aea......",
   ".......a......."],
 D_ballG:[
   "......aaa......",
   ".....aMMMa.....",
   ".....aNNNa.....",
   "....aiiiiia....",
   "...aiddddiia...",
   "..aikkkdddiia..",
   ".aikkkkkdddiia.",
   "aidkkkkkddddiia",
   "aibbbbbibbbbbia",
   "aibbibbbbbibbia",
   "aibbbbbbbbbbbia",
   "aiiddddddddiiia",
   ".aiiddddddiiia.",
   "..aiiddddiiia..",
   "...aiiiiiiia...",
   "....aiiiiia....",
   ".....aaaaa....."],
 D_lantern:[
   "......a......",
   ".....aMa.....",
   "..aaaaNaaaa..",
   ".aFFFFFFFFFa.",
   ".awwwwwwwwwa.",
   "aefffffffffea",
   "aefeffeffefea",
   "aefCffCffefea",
   "aefCffeffefea",
   "aefeffeffefea",
   "aefeffeffefea",
   "aefeffeffefea",
   "aefeffeffefea",
   "aefffffffffea",
   ".aFFFFFFFFFa.",
   ".awwwwwwwwwa.",
   "..aaaadaaaa..",
   ".....ada.....",
   "......a......"],
 D_ginger:[
   ".......aaa.......",
   "......ajjja......",
   ".....ajuuuja.....",
   "....ajuSuSuja....",
   "....ajuuuuuja....",
   "....ajuuSuuja....",
   "...ajjjuuujjja...",
   "..ajjjuuuuujjja..",
   "..ajjubuuubujja..",
   ".ajbjuuuuuuujbja.",
   "ajjjjjuubuujjjjja",
   ".aajajjuuujjajaa.",
   "...ajjjjjjjjja...",
   "...ajjjjjjjjja...",
   "...ajjjjajjjja...",
   "...ajjjjajjjja...",
   "...ajjbjajbjja...",
   "...ajjjjajjjja...",
   "....aaaa.aaaa...."],
 D_chain:[
   "..................................a...",
   "...aaa...........................aCa..",
   ".aaeeeaa........................aCaCa.",
   "aeeaaaeea.a....................aCa.aCa",
   "aea...aeaada...............aaa.aCa.aCa",
   "aeeaaaeeadada.........a..aahhhaaCa.aCa",
   ".aaeeeaada.ada.aaa...abaahhaaahhaCaCa.",
   "...aaa.ada.adaawwwaaababaha...ahaaCa..",
   ".......ada.adwwaaawwba.abhhaaahha.a...",
   "........adadawa...awba.abaahhhaa......",
   ".........adaawwaaawwba.aba.aaa........",
   "..........a..aawwwaaababa.............",
   "...............aaa...aba..............",
   "......................a..............."],
 D_ballT:[
   "......aaa......",
   ".....aMMMa.....",
   ".....aNNNa.....",
   "....aggggga....",
   "...aghhhhgga...",
   "..agnnnhhhgga..",
   ".agnnnnnhhhgga.",
   "aghnnnnnhhhhgga",
   "agbbbbbgbbbbbga",
   "agbbgbbbbbgbbga",
   "agbbbbbbbbbbbga",
   "agghhhhhhhhggga",
   ".agghhhhhhggga.",
   "..agghhhhggga..",
   "...aggggggga...",
   "....aggggga....",
   ".....aaaaa....."],
 D_card:[
   "......a......",
   "..aaaaMaaa...",
   ".affffffffa..",
   ".aeeeeeeeeaa.",
   "aybbbbbbbbbya",
   "aybbbbbbbbbya",
   "aybbbbdbbbbya",
   "aybbbbwbbbbya",
   "aybbbbFbbbbya",
   "aybbbwFwbebya",
   "aybbbFFFbbbya",
   "aybbwFFFwbbya",
   "aybbbbjbbbbya",
   "aybebbjbbbbya",
   "aybbbbbbbbbya",
   "ayyyyyyyyyyya",
   ".aaaaaaaaaaa."],
 D_ballR:[
   "......aaa......",
   ".....aMMMa.....",
   ".....aNNNa.....",
   "....aeeeeea....",
   "...aeffffeea...",
   "..aeCCCfffeea..",
   ".aeCCCCCfffeea.",
   "aefCCCCCffffeea",
   "aebbbbbebbbbbea",
   "aebbebbbbbebbea",
   "aebbbbbbbbbbbea",
   "aeeffffffffeeea",
   ".aeeffffffeeea.",
   "..aeeffffeeea..",
   "...aeeeeeeea...",
   "....aeeeeea....",
   ".....aaaaa....."]
 };
 // --- teiknun --------------------------------------------------------------
 function blit(c,rows,ox=0,oy=0){
   for(let y=0;y<rows.length;y++){
     const row=rows[y];
     for(let x=0;x<row.length;){
       const ch=row[x];
       if(ch==='.'){x++;continue;}
       let n=1;while(row[x+n]===ch)n++;
       c.fillStyle=PAL[ch];c.fillRect(ox+x,oy+y,n,1);x+=n;
     }
   }
 }
 function art(key,w,h,paint){
   if(cache.has(key))return cache.get(key);
   const a=document.createElement('canvas');a.width=w;a.height=h;
   paint(a.getContext('2d'));cache.set(key,a);return a;
 }
 // Armurinn lyftist um 0-2 pixla: barnið réttir skrautið upp að trénu.
 const LIFT=[0,1,2,1];
 function child(frame){
   const d=LIFT[frame]||0;
   return art('child'+frame,47,57,c=>{
     blit(c,SPR.CHILD);
     blit(c,SPR.ARM,25,5-d);
   });
 }
 // Staðsetningar fylgja raunverulegum greinum í 'pine' úr atlasnum (118x160).
 const DECOR=[
   ['heart',33,49],
   ['ballG',59,40],
   ['lantern',27,66],
   ['ginger',12,86],
   ['chain',16,108],
   ['ballT',86,101],
   ['card',72,112],
   ['ballR',55,126]
 ];
 function ornaments(){
   return art('decorations',118,160,c=>{
     for(const [name,x,y] of DECOR)blit(c,SPR['D_'+name],x,y);
   });
 }
 function ornament(){return art('star',24,24,c=>blit(c,SPR.STAR));}
 function draw(ctx,img,x,y,w,h){
   ctx.save();ctx.imageSmoothingEnabled=false;
   ctx.drawImage(img,Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
   ctx.restore();
 }
 return Object.freeze({child,ornaments,ornament,draw});
})();
const CRAFT_KID_SPRITES = (() => {
  if (typeof Image !== 'function') return [];
  return ['../assets/park/kids/craft_kid_1.png', '../assets/park/kids/craft_kid_2.png'].map(src => {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    return img;
  });
})();
function drawCraftChild(ctx,x,y,scale=1,clock=0,reducedMotion=false){
 const t=Math.max(0,clock||0);
 const rate=reducedMotion?0.75:1.45;
 const cycle=(t*rate)%1;
 const reaching=cycle>=0.40&&cycle<0.88;
 const idx=reaching?1:0;
 const img=CRAFT_KID_SPRITES[idx]||CRAFT_KID_SPRITES[0];
 if(img&&img.complete&&img.naturalWidth>0){
   const h=25.5*scale, w=h*220/330;
   const reach=reaching?Math.sin(((cycle-0.40)/0.48)*Math.PI):0;
   const idleBob=!reaching&&!reducedMotion?-Math.abs(Math.sin(t*5.2))*0.85*scale:0;
   const lift=reaching?-(1.2+2.3*reach)*scale:idleBob;
   const dx=reaching?1.8*reach*scale:0;
   const tilt=reaching?0.085*reach:(reducedMotion?0:-0.025);
   const sy=reaching?1+0.045*reach:1;
   const sx=reaching?1-0.02*reach:1;
   ctx.save();
   ctx.fillStyle='rgba(40,61,101,.22)';ctx.beginPath();
   ctx.ellipse(Math.round(x+dx*0.35),Math.round(y),Math.max(2,(5.4-0.7*reach)*scale),Math.max(1,1.5*scale),0,0,Math.PI*2);ctx.fill();
   ctx.translate(Math.round(x+dx),Math.round(y+lift));
   if(tilt)ctx.rotate(tilt);
   ctx.scale(sx,sy);
   ctx.imageSmoothingEnabled=true;
   ctx.imageSmoothingQuality='high';
   ctx.drawImage(img,Math.round(-w/2),Math.round(-h*312/330),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
   if(reaching&&reach>0.45){
     const sparkX=w*0.24, sparkY=-h*0.80, r=(1.4+1.6*reach)*scale;
     ctx.globalAlpha=0.55+0.4*reach;
     ctx.fillStyle='#fff6b8';
     ctx.fillRect(Math.round(sparkX-r),Math.round(sparkY-0.5*scale),Math.max(1,Math.round(r*2)),Math.max(1,Math.round(scale)));
     ctx.fillRect(Math.round(sparkX-0.5*scale),Math.round(sparkY-r),Math.max(1,Math.round(scale)),Math.max(1,Math.round(r*2)));
   }
   ctx.restore();
   return;
 }
 const f=Math.floor(t*(reducedMotion?1.2:2.5))%4;
 const h=25*scale,w=h*47/57;
 CRAFT_ART.draw(ctx,CRAFT_ART.child(f),x-w/2,y-h,w,h);
}
function drawCraftTree(ctx,x,y,scale=1,hasOrnament=true){
 const h=53*scale,w=h*118/160,left=x-w/2,top=y-h;
 // Sama sílúetta og í atlasnum; skrautlagið er á sama pixlaþéttleika og grenið.
 drawSprite('pine',left,top,w,h);
 CRAFT_ART.draw(ctx,CRAFT_ART.ornaments(),left,top,w,h);
 if(hasOrnament)drawCraftOrnament(ctx,x+2*scale,y-24*scale,.85*scale);
}
const CRAFT_ORNAMENT_SPRITE = (() => {
  if (typeof Image !== 'function') return null;
  const img = new Image();
  img.decoding = 'async';
  img.src = '../assets/park/props/ornament.png';
  return img;
})();
function drawCraftOrnament(ctx,x,y,scale=1){
 if(CRAFT_ORNAMENT_SPRITE&&CRAFT_ORNAMENT_SPRITE.complete&&CRAFT_ORNAMENT_SPRITE.naturalWidth>0){
   const h=Math.max(4,Math.round(13.5*scale)),w=Math.max(4,Math.round(h*128/140));
   ctx.save();
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   ctx.drawImage(CRAFT_ORNAMENT_SPRITE,Math.round(x-w/2),Math.round(y-h/2),w,h);
   ctx.restore();
   return;
 }
 const s=12*scale;CRAFT_ART.draw(ctx,CRAFT_ART.ornament(),x-s/2,y-s/2,s,s);
}
