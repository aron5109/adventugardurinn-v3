// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson — Eldstæðið. Original indexed-pixel artwork.
const CAMPFIRE_ART=(()=>{
  const W=124,H=92,INK='#282736',cache=new Map();
  function make(frame){
    const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
    const c=canvas.getContext('2d');
    const r=(color,x,y,w=1,h=1)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
    const p=(color,...v)=>{for(let y=Math.min(...v.filter((_,i)=>i%2));y<Math.max(...v.filter((_,i)=>i%2));y++){
      const xs=[];for(let i=0;i<v.length;i+=2){const j=(i+2)%v.length,a=v[i+1],b=v[j+1];if((a>y+.5)!==(b>y+.5))xs.push(v[i]+(y+.5-a)*(v[j]-v[i])/(b-a));}
      xs.sort((x,z)=>x-z);for(let i=0;i<xs.length;i+=2){const x=Math.ceil(xs[i]-.5),u=Math.ceil(xs[i+1]-.5);if(u>x)r(color,x,y,u-x);}
    }};
    const line=(color,x,y,X,Y,w=1)=>{const d=Math.max(Math.abs(X-x),Math.abs(Y-y),1);for(let i=0;i<=d;i++)r(color,Math.round(x+(X-x)*i/d),Math.round(y+(Y-y)*i/d),w,w)};
    p('#728ba4',0,84,25,79,88,79,123,84,115,89,86,91,37,91,7,90);
    p('#aac3d6',4,84,31,81,90,81,117,84,107,88,89,87,52,90,15,88);
    p('#68555a',40,82,48,76,60,74,77,76,85,81,80,87,48,87);
    for(const [x,y] of [[43,80],[49,77],[57,76],[72,76],[79,78],[79,83],[72,85],[63,86],[54,85],[46,83]]){p('#5a5965',x,y+1,x+3,y-1,x+7,y,x+8,y+3,x+4,y+5,x,y+4);r('#a49994',x+2,y,4,1);r('#77707b',x+3,y+3,3,1);}
    line('#402b29',51,81,73,77,3);line('#4c342e',55,77,71,83,3);line('#925637',56,80,69,78);r('#db6937',59,81,9,1);
    const tips=[[60,48,67,64,73,62],[63,43,65,63,75,62],[58,51,68,57,73,66],[62,47,70,58,75,63],[56,53,65,63,75,60],[60,45,67,61,73,65]];
    const [tx,ty,mx,my,sx,sy]=tips[frame];
    p('#923b39',50,77,49,71,52,62,55,63,tx,ty,tx+3,ty+8,mx,my,sx,sy,sx+3,71,76,77,69,82,57,82);
    p('#ed7130',52,77,52,71,55,66,57,68,tx+1,ty+5,tx+5,ty+15,mx+1,my+4,sx,sy+5,73,74,68,80,57,80);
    p('#ffad46',55,76,57,70,61,67,tx+3,ty+13,tx+7,ty+21,65,73,70,70,70,76,67,79,59,79);
    p('#fff0a1',59,77,62,72,64,74,65,70,67,76,65,79,61,79);
    for(let j=0;j<3;j++){const step=(frame+j*2)%6;r(j===0?'#ffd769':'#d9824a',56+j*7+step,56-j*5-step*3,1+(j===0),2);}
    // Purpose-drawn silhouettes: a standing child in a plum parka and a seated
    // child in blue. The lighter, fire-facing contours stay visible at game zoom.
    const ease=[0,1,2,2,1,0];
    const liftA=ease[frame],liftB=ease[(frame+3)%6];
    function s(x,y,dx,dy){
      p('#738da7',x-4,y-2,x+9,y-3,x+dx+7,y+dy,x+dx+2,y+dy+2,x-2,y+1);
    }
    s(13,86,18,0);s(96,88,16,0);

    // Left child: legs planted at two different depths, long parka, pompon,
    // hanging scarf. Face is in three-quarter profile rather than looking out.
    p(INK,15,67,32,66,33,74,30,81,33,83,33,86,22,86,20,84,15,87,7,87,7,84,12,80);
    p('#46425a',16,69,22,70,21,76,18,82,12,83,14,77);
    p('#6e6678',18,72,21,73,18,81,16,81);
    p('#554663',24,70,30,68,30,75,27,81,23,82,24,76);
    p('#796980',27,72,29,72,27,79,25,80);
    p('#58384d',12,81,18,81,20,84,18,86,8,86,9,84);
    p('#75495a',24,80,28,80,31,83,32,85,22,85,23,82);
    r('#958798',8,86,10);r('#b09599',23,85,9);
    r('#d28e82',26,82,3,1);r('#94616a',12,83,4);
    p(INK,14,40,23,37,31,40,37,47,36,55,34,63,34,72,29,74,13,73,9,69,11,61,9,53,11,44);
    p('#562c47',13,43,22,39,30,41,35,48,33,57,31,65,33,70,28,72,14,71,11,68,13,61,11,53);
    p('#914456',16,42,24,41,31,43,32,49,27,51,27,60,30,69,18,70,15,66,15,59,12,55,12,49);
    p('#b75d64',22,43,27,43,31,46,31,49,27,51,22,49,18,51,16,49);
    p('#73344d',14,58,17,62,18,70,13,69,12,66);
    line('#68324b',25,48,24,69);line('#df8a79',28,52,27,67);
    r('#edab86',27,54,2);r('#d68474',28,60,3);r('#d68474',28,61,2);
    p('#633247',17,61,22,60,21,65,16,66);r('#b9696c',17,61,4);
    line('#ba6269',16,68,23,69);
    // Hair, rosy cheek, nose and ear; separate hat trim follows the brow.
    p(INK,15,23,22,20,30,24,33,30,33,34,36,36,36,39,33,39,32,43,27,46,19,45,15,41,13,35,13,29);
    p('#643847',15,28,19,24,27,24,30,29,30,33,27,43,21,44,16,41,15,36);
    p('#a35a52',17,29,21,27,25,28,25,32,21,34,20,39,17,41,16,37);
    p('#bb6d62',22,31,28,29,31,32,31,35,35,37,31,39,31,41,27,44,21,42,20,37);
    p('#f1a37b',23,32,29,31,31,34,30,36,34,37,30,38,30,41,27,42,23,40,22,37);
    r('#ffd5a5',29,34,2);r('#48313d',29,35,2,1);r('#dc7e6b',26,37,4,2);r('#87464b',28,41,3);
    r('#ed9577',20,36,2,3);r('#a86058',21,38,1,2);
    p(INK,12,32,12,24,15,19,20,17,26,19,30,22,32,28,34,31,33,34,23,33,18,35,13,34);
    p('#492742',13,31,13,24,17,20,21,18,26,20,30,24,31,29,32,32,23,32,18,34,14,33);
    p('#875079',16,26,18,21,22,20,26,21,29,25,29,28,25,27,20,29,16,30);
    p('#b6738e',18,24,20,22,23,22,24,23,21,24,21,26,18,27);
    p('#cc8097',13,31,19,29,27,28,32,29,33,32,25,31,19,33,14,33);
    r('#e8a8a6',16,31,3);r('#f2b8a9',25,29,4);
    p('#643a53',17,19,14,16,14,13,17,11,21,12,23,15,21,19);
    p('#b86c89',16,14,18,12,21,13,22,15,19,17,16,16);r('#e39aa3',17,13,3);
    p(INK,18,43,23,44,30,42,34,44,34,48,27,51,22,48,19,56,16,58,14,56,16,51);
    p('#e5aa5b',18,44,23,45,30,43,33,45,31,47,25,49,22,48,19,55,16,57,16,54);
    line('#ffc57c',21,46,30,45);line('#b87950',17,55,19,51);
    r('#ffc680',16,56,3);
    // Left arm curves into the stick rather than pointing through the flames.
    p(INK,23,49,27,47,31,49,34,54-liftA,40,53-liftA,44,54-liftA,44,59-liftA,38,61-liftA,32,62-liftA,27,59,24,55);
    p('#b75d64',24,50,27,48,30,50,33,55-liftA,39,54-liftA,41,55-liftA,40,58-liftA,33,61-liftA,28,58,25,54);
    p('#804055',25,54,28,55,32,58-liftA,38,56-liftA,39,58-liftA,33,61-liftA,29,59);
    line('#d78073',27,50,33,55-liftA);r('#ed9b7d',34,56-liftA,5);
    r('#edb788',38,54-liftA,3,4);p('#58394d',40,53-liftA,43,53-liftA,46,55-liftA,45,58-liftA,41,59-liftA,40,57-liftA);
    r('#a2646d',41,54-liftA,3,2);

    // Right child leans in from a split-log seat, with tucked knees, mittens,
    // dark curls, and a blue hood. Deliberately not mirrored from the left.
    p('#4e3b47',92,75,102,74,114,77,118,82,116,87,107,89,92,87,88,84,88,80);
    p('#89583f',90,79,94,77,111,77,115,80,115,84,109,85,96,84,90,84);
    p('#b17c53',94,76,105,75,114,78,112,80,93,79);r('#d8ae7b',97,77,10);
    line('#603e3c',100,82,113,83);line('#6b483e',99,84,109,85);
    p(INK,96,63,107,68,109,74,105,77,99,79,94,85,94,89,84,90,81,88,82,83,85,81,86,76,90,70);
    p('#37475e',94,69,103,68,105,72,103,75,96,77,93,84,89,86,85,84,88,78,89,73);
    p('#57637a',91,73,96,71,101,72,98,75,93,77,91,82,88,83,88,80);
    p('#3d414e',84,81,90,82,93,83,94,87,90,89,82,89,82,86);
    p('#766372',85,83,89,83,92,86,91,87,83,87);r('#9f939c',83,88,8);r('#e4ad7b',85,84,4);
    p(INK,94,49,100,44,108,44,114,49,117,57,114,64,115,71,111,76,104,77,100,74,93,74,90,69,94,64,91,61,89,54);
    p('#284761',95,49,100,46,107,46,112,49,115,56,112,62,112,69,112,73,106,75,101,72,94,73,92,69,96,65,92,61,91,54);
    p('#387287',95,50,101,47,107,48,111,51,113,56,108,58,109,64,110,72,105,72,100,69,95,70,97,65,94,62,93,55);
    p('#579b9e',96,50,105,48,110,52,111,56,106,58,102,55,97,56);line('#84b6af',99,50,105,50);
    p('#2d536c',100,62,106,60,108,64,109,69,105,71,102,69);
    line('#78b0a9',103,62,107,63);line('#9bbabb',100,68,105,71);
    r('#ced0ad',107,66,2);r('#d69861',104,68,3);
    p(INK,92,33,98,28,105,29,110,33,111,40,108,48,104,51,93,49,90,46,88,41,90,36);
    p('#513443',94,33,99,30,105,31,108,34,107,43,104,48,96,47,91,44,90,40);
    p('#9e6455',94,34,101,34,104,38,104,43,101,48,96,48,92,45,92,43,88,42,91,39);
    p('#d99a73',94,35,99,35,102,37,102,41,99,45,96,46,93,44,94,42,90,41,94,39);
    r('#eeb389',94,37,3);r('#49313c',94,38,2);r('#b77564',95,40,3,2);r('#754650',93,44,3);
    p('#613e4c',96,35,99,33,104,35,105,39,103,42,102,40,100,39,101,37,97,38);
    r('#a86c5e',99,34,2);r('#7a4d54',102,38,2);r('#a56d5d',101,42,2,2);
    // Oversized winter hood wraps the silhouette, leaving the profile visible.
    p(INK,90,36,90,31,93,25,99,21,107,23,113,28,115,33,114,40,111,45,105,51,103,48,106,41,107,34,104,30,98,29,95,31);
    p('#2b4663',91,34,92,29,95,25,100,22,106,24,111,28,114,33,113,39,110,44,106,48,105,47,108,41,109,34,105,29,98,28,94,30);
    p('#4d7892',94,28,99,24,104,24,110,27,112,32,111,36,109,35,108,31,104,27,99,26);
    p('#87afba',95,28,99,26,104,26,108,29,109,34,107,35,106,31,103,29,98,29,94,32,91,35,92,32);
    r('#bad2cf',98,27,4);r('#8eb3be',110,35,2,3);r('#9bc0bb',108,42,2,2);
    p(INK,91,45,97,46,102,45,106,47,105,52,102,54,95,53,90,51);
    p('#c07150',92,46,97,48,102,46,105,48,103,52,98,52,92,51);
    line('#efa673',92,48,100,49);r('#ec9c70',100,51,3);
    p(INK,103,52,99,50,95,51,91,55-liftB,83,55-liftB,80,56-liftB,80,60-liftB,85,62-liftB,92,63-liftB,98,62,103,58);
    p('#4b8899',102,53,99,51,96,52,92,56-liftB,84,56-liftB,82,57-liftB,83,60-liftB,91,62-liftB,97,60,102,57);
    p('#2c5772',101,56,97,58,91,59-liftB,85,57-liftB,84,60-liftB,91,62-liftB,97,60,101,58);
    line('#84b6ae',97,53,92,56-liftB);r('#99b9a9',85,56-liftB,5);
    r('#e1a275',83,55-liftB,3,5);p('#443449',83,54-liftB,80,54-liftB,77,56-liftB,78,60-liftB,82,60-liftB,84,58-liftB);
    r('#9a665c',79,55-liftB,3,2);

    function skewer(handX,handY,endX,endY,right){
      line('#442e32',handX,handY+1,endX,endY+1,2);
      line('#c79b70',handX,handY,endX,endY);
      const tip=right?endX-3:endX-2;
      p('#6c4141',tip-1,endY-1,tip+1,endY-4,tip+5,endY-4,tip+7,endY-2,tip+7,endY+2,tip+5,endY+3,tip+1,endY+3,tip-1,endY+1);
      p('#e7b88b',tip,endY-2,tip+2,endY-3,tip+5,endY-3,tip+6,endY-2,tip+6,endY+1,tip+4,endY+2,tip+1,endY+2,tip,endY+1);
      r('#fff2d5',tip+1,endY-3,4,3);r('#ffdeb2',tip+1,endY,4);r('#b5704b',tip+2,endY+2,3);
      r('#9b6450',right?handX-1:handX,handY,2,1);
    }
    skewer(44,56-liftA,54,53-liftA,false);
    skewer(79,57-liftB,72,53-liftB,true);
    return canvas;
  }
  const campfireSprites=(()=>{
    if(typeof Image!=='function')return [];
    return ['../assets/park/campfire/campfire_1.png','../assets/park/campfire/campfire_2.png'].map(src=>{
      const img=new Image();img.decoding='async';img.src=src;return img;
    });
  })();
  function frameAt(time,reducedMotion){return Math.floor(Math.max(0,time||0)*(reducedMotion?3:8))%6;}
  function draw(ctx,{x,y,width,height,time=0,reducedMotion=false}){
    const frame=frameAt(time,reducedMotion);
    const idx=reducedMotion?0:(Math.floor(Math.max(0,time||0)*4)%2);
    const sprite=campfireSprites[idx]&&campfireSprites[idx].complete&&campfireSprites[idx].naturalWidth>0?campfireSprites[idx]:(campfireSprites[0]&&campfireSprites[0].complete&&campfireSprites[0].naturalWidth>0?campfireSprites[0]:null);
    if(sprite){
      const w=Math.max(1,Math.round(width*1.06)),h=Math.max(1,Math.round(w*280/360));
      const pulse=reducedMotion?0:Math.sin((time||0)*9)*0.04;
      ctx.save();
      const gx=Math.round(x),gy=Math.round(y-h*0.14),gr=Math.max(6,w*0.44);
      const grad=ctx.createRadialGradient(gx,gy,gr*0.08,gx,gy,gr);
      grad.addColorStop(0,'rgba(255,182,84,'+(0.28+pulse).toFixed(3)+')');
      grad.addColorStop(0.55,'rgba(244,126,56,'+(0.12+pulse*0.5).toFixed(3)+')');
      grad.addColorStop(1,'rgba(244,126,56,0)');
      ctx.fillStyle=grad;
      ctx.beginPath();ctx.ellipse(gx,gy,gr,gr*0.36,0,0,Math.PI*2);ctx.fill();
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
      ctx.drawImage(sprite,Math.round(x-w/2),Math.round(y-h*0.95),w,h);
      ctx.restore();
      return;
    }
    if(!cache.has(frame))cache.set(frame,make(frame));
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(cache.get(frame),Math.round(x-width/2),Math.round(y-height),Math.round(width),Math.round(height));ctx.restore();
  }
  return Object.freeze({draw,frameAt});
})();
