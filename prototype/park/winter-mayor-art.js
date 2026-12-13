// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// Bæjarstjórinn: original pixel clusters drawn for the four map headings.
// Reference informs the side part, silver temples, navy suit and little gold pin.
// Each pose is prepared once in a transparent 44 x 58 logical pixel tile.
globalThis.WinterMayorArt = (() => {
  const INK='#201d29', deep='#263044', navy='#34445d', blue='#435672', peacock='#506786';
  const silk='#7492b2', ice='#b6cbe0', white='#d6dbe0', tie='#6a5761', tieLight='#88737a';
  const charcoal='#282733', sole='#1a1b24', shoe='#423b45', leather='#66535a';
  const skinDark='#8d554d', skinShade='#b27962', skin='#d39d78', peach='#edbd91', light='#ffd2a5';
  const darkHair='#4d3730', hair='#6d4a34', bronze='#926646', copper='#b78254';
  const silver='#92827b', silverLight='#baa8a0', brow='#694940', eye='#233745';
  const warm='#f6cd83', screen='#93c5d0', caseInk='#1c2536';
  const tileW=44, tileH=58, tiles=new Map();
  let pixels;

  function rect(c,x,y,w,h) {
    for(let iy=y;iy<y+h;iy++) for(let ix=x;ix<x+w;ix++)
      if(ix>=0&&ix<tileW&&iy>=0&&iy<tileH) pixels[iy*tileW+ix]=c;
  }
  function shape(c,...xy) {
    for(let y=0;y<tileH;y++){
      const edges=[];
      for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
        const ay=xy[j+1],by=xy[i+1],cy=y+.5;
        if((ay>cy)===(by>cy))continue;
        edges.push(xy[j]+(cy-ay)*(xy[i]-xy[j])/(by-ay));
      }
      edges.sort((a,b)=>a-b);
      for(let i=0;i+1<edges.length;i+=2){
        const from=Math.ceil(edges[i]-.5), to=Math.ceil(edges[i+1]-.5);
        if(to>from)rect(c,from,y,to-from,1);
      }
    }
  }

  function leg(x,y,kick,lift,shaded,profile) {
    const foot=x+kick, floor=55-lift, hem=floor-6, toe=profile?3:1;
    shape(INK,x-3,y,x+4,y,x+4, y+4,foot+4,hem,foot+3,floor-4,foot-4,floor-4,foot-4,hem, x-4,y+4);
    shape(shaded?deep:navy,x-2,y+1,x+3,y+1,foot+3,hem+1,foot+1,hem+2,foot-3,hem+1,foot-3,hem-2);
    shape(shaded?navy:blue,x-2,y+3,x,y+4,foot+1,hem-1,foot-1,hem,foot-2,hem-2);
    rect(deep,foot-3,hem+1,6,1);
    shape(sole,foot-4,floor-4,foot+2,floor-4,foot+toe+2,floor-2,foot+toe+2,floor,foot-3,floor,foot-5,floor-1);
    shape(shoe,foot-3,floor-3,foot+2,floor-3,foot+toe+1,floor-2,foot+toe+1,floor-1,foot-4,floor-1);
    rect(leather,foot+toe-1,floor-2,2,1);
  }

  function frontHead(b) {
    const y=v=>Math.round(3+(v-3)*.84)+b;
    shape(INK,15,y(6),19,y(3),26,y(3),31,y(5),34,y(9),35,y(15),35,y(17),37,y(19),36,y(24),33,y(26),31,y(30),27,y(32),22,y(33),17,y(31),13,y(27),10,y(25),9,y(21),10,y(18),12,y(17),12,y(11));
    shape(skinDark,15,y(10),30,y(9),34,y(14),33,y(19),36,y(19),35,y(23),32,y(25),31,y(28),27,y(31),21,y(31),17,y(29),14,y(26),11,y(24),10,y(20),13,y(19));
    shape(skin,16,y(11),29,y(11),32,y(14),33,y(19),32,y(25),29,y(28),25,y(30),21,y(30),17,y(28),15,y(24),14,y(18));
    shape(peach,17,y(12),21,y(10),28,y(11),31,y(14),31,y(17),29,y(18),26,y(17),24,y(19),21,y(18),16,y(19),15,y(16));
    shape(peach,17,y(22),20,y(22),21,y(24),20,y(26),19,y(26),16,y(24));
    shape(peach,26,y(22),30,y(22),31,y(23),29,y(26),26,y(26),25,y(25));
    shape(light,19,y(13),23,y(12),29,y(12),30,y(14),28,y(15),20,y(15));
    rect(peach,23,y(20),2,4);
    rect(light,23,y(21),1,2);
    rect(skinShade,25,y(22),1,2);
    rect(skinShade,22,y(24),4,1);
    rect(peach,11,y(20),2,2); rect(skin,34,y(20),1,2);
    shape(brow,16,y(18),20,y(17),22,y(18),22,y(19),17,y(19));
    shape(brow,26,y(18),29,y(17),32,y(18),31,y(19),26,y(19));
    rect(white,17,y(19),4,2);rect(white,27,y(19),4,2);
    rect(eye,19,y(19),2,2);rect(eye,28,y(19),2,2);
    rect('#7296ad',20,y(20),1,1);rect('#7296ad',29,y(20),1,1);
    shape(skinShade,19,y(26),24,y(27),28,y(25),29,y(26),27,y(28),22,y(29),19,y(27));
    rect('#7b4647',21,y(26),6,1);rect(light,22,y(27),3,1);
    rect(peach,23,y(29),4,1);
    // Swept part and salt-and-pepper temples, distinct against the forehead.
    shape(darkHair,13,y(18),12,y(12),15,y(7),20,y(4),26,y(4),31,y(6),34,y(10),34,y(18),32,y(18),31,y(13),29,y(11),23,y(12),17,y(13),15,y(15),15,y(18));
    shape(hair,14,y(11),17,y(7),22,y(5),27,y(5),30,y(6),32,y(8),27,y(8),23,y(10),18,y(10),16,y(13));
    shape(bronze,17,y(8),21,y(6),27,y(5),30,y(6),29,y(7),24,y(7),21,y(9),17,y(10));
    rect(copper,22,y(6),4,1);rect(bronze,15,y(10),2,1);
    shape(silver,14,y(11),16,y(12),15,y(17),14,y(20),13,y(19),13,y(14));
    shape(silver,31,y(10),33,y(11),34,y(16),34,y(19),33,y(19),32,y(16));
    rect(silverLight,14,y(13),1,2);rect(silverLight,33,y(14),1,2);
  }

  function rearHead(b) {
    const y=v=>Math.round(3+(v-3)*.84)+b;
    shape(INK,16,y(6),20,y(3),28,y(3),33,y(7),35,y(12),35,y(18),37,y(20),35,y(24),32,y(26),30,y(31),18,y(32),15,y(28),13,y(26),10,y(24),10,y(19),12,y(17),12,y(11));
    shape(skinShade,13,y(18),16,y(20),32,y(20),36,y(20),35,y(23),31,y(26),29,y(29),26,y(31),20,y(30),16,y(27),15,y(24),12,y(23),11,y(20));
    shape(skin,17,y(25),30,y(25),29,y(29),25,y(31),21,y(30),17,y(28));
    shape(darkHair,13,y(12),16,y(7),21,y(4),27,y(4),31,y(6),34,y(10),34,y(19),32,y(24),29,y(27),22,y(28),18,y(26),15,y(23),13,y(19));
    shape(hair,15,y(11),18,y(7),22,y(5),28,y(5),31,y(7),33,y(11),32,y(16),29,y(19),23,y(21),18,y(18));
    shape(bronze,16,y(10),20,y(7),25,y(6),29,y(7),30,y(9),26,y(9),23,y(11),18,y(12));
    shape(silver,13,y(16),15,y(19),19,y(22),21,y(24),29,y(24),32,y(20),34,y(17),34,y(21),31,y(25),27,y(27),21,y(27),17,y(25),14,y(22));
    shape(silverLight,15,y(20),18,y(22),22,y(24),26,y(24),25,y(25),20,y(25),17,y(24));
    rect(bronze,26,y(13),4,1);rect(hair,28,y(20),3,2);
  }

  function sideHead(b) {
    const y=v=>Math.round(3+(v-3)*.84)+b;
    shape(INK,14,y(9),18,y(5),22,y(3),30,y(4),34,y(7),35,y(12),35,y(18),38,y(22),38,y(24),35,y(25),35,y(27),33,y(30),28,y(32),21,y(32),17,y(29),14,y(26),12,y(21),12,y(14));
    shape(skinDark,16,y(10),28,y(8),33,y(9),34,y(12),34,y(18),37,y(22),37,y(23),34,y(24),34,y(27),32,y(29),28,y(31),21,y(30),17,y(27),14,y(22),14,y(15));
    shape(peach,24,y(11),30,y(10),33,y(11),34,y(17),33,y(19),36,y(22),36,y(23),33,y(23),33,y(27),31,y(29),28,y(30),24,y(28),21,y(24),21,y(19));
    shape(skin,19,y(19),23,y(17),24,y(20),24,y(25),27,y(28),32,y(28),30,y(30),27,y(31),22,y(29),19,y(26),17,y(22));
    shape(light,26,y(12),31,y(11),33,y(13),33,y(15),29,y(15),26,y(16));
    rect(brow,29,y(18),4,1);rect(white,29,y(19),4,2);rect(eye,32,y(19),1,2);
    rect(silk,31,y(20),1,1);rect(light,34,y(21),1,1);
    rect(skinDark,31,y(26),3,1);rect(light,32,y(27),2,1);
    shape(darkHair,13,y(15),15,y(9),19,y(5),24,y(4),30,y(4),34,y(7),35,y(11),33,y(13),30,y(11),26,y(13),23,y(15),21,y(20),18,y(20),18,y(24),16,y(26),14,y(24),13,y(21));
    shape(hair,15,y(12),18,y(8),23,y(5),29,y(5),32,y(6),33,y(9),28,y(9),24,y(11),20,y(11),17,y(14),15,y(15));
    shape(bronze,18,y(8),23,y(6),29,y(5),32,y(7),29,y(7),24,y(8),21,y(10),18,y(10));
    rect(copper,25,y(6),5,1);rect(bronze,17,y(10),2,1);
    shape(silver,15,y(15),19,y(13),23,y(13),23,y(15),22,y(17),21,y(20),18,y(20),17,y(24),15,y(23));
    shape(silverLight,17,y(16),20,y(14),22,y(14),21,y(16),19,y(17),17,y(19));
    shape(skinShade,19,y(20),23,y(19),24,y(21),23,y(24),21,y(25),19,y(24));
    rect(peach,20,y(20),2,2);rect(skinDark,21,y(22),1,2);
  }

  function sleeve(x,b,swing,side,hidden=false) {
    const y=v=>v+b;
    const hand=x+(side?-1:1), end=y(43+swing);
    shape(INK,x-2,y(32),x+3,y(32),x+4,y(36),hand+3,end+2,hand+1,end+6,hand-2,end+6,hand-4,end+3,x-4,y(37));
    shape(hidden?deep:navy,x-2,y(33),x+3,y(33),x+3,y(37),hand+2,end+2,hand-3,end+2,x-3,y(36));
    shape(hidden?navy:peacock,x-1,y(33),x+1,y(33),hand, end-1,hand-2,end+1,x-2,y(37));
    rect(silk,hand-2,end+1,4,1);
    shape(skinDark,hand-2,end+2,hand+2,end+2,hand+2,end+4,hand,end+6,hand-2,end+5);
    rect(hidden?skin:peach,hand-2,end+2,3,2);
  }

  function jacket(b,dir) {
    const y=v=>v+b;
    if(dir==='side'){
      shape(INK,18,y(30),27,y(29),32,y(32),34,y(38),33,y(42),35,y(47),31,y(49),16,y(49),14,y(45),16,y(41),15,y(34));
      shape(navy,18,y(31),27,y(30),32,y(34),32,y(39),32,y(43),33,y(46),29,y(48),17,y(48),16,y(45),17,y(40),16,y(35));
      shape(deep,17,y(39),20,y(38),25,y(42),29,y(42),32,y(46),30,y(48),17,y(48),16,y(45));
      shape(blue,18,y(32),23,y(31),27,y(32),28,y(35),26,y(39),21,y(41),18,y(39));
      shape(ice,28,y(30),31,y(31),31,y(35),30,y(38),29,y(34),26,y(32));
      shape(tie,31,y(33),32,y(34),32,y(41),30,y(40),31,y(37));
      shape(peacock,26,y(31),29,y(33),28,y(34),30,y(36),28,y(40),26,y(43),27,y(36),25,y(34));
      rect(warm,28,y(36),1,1);
      rect(peacock,25,y(43),4,1);rect(deep,24,y(44),5,1);
      return;
    }
    shape(INK,16,y(30),29,y(30),35,y(32),39,y(35),39,y(39),36,y(44),35,y(49),29,y(50),26,y(49),22,y(50),16,y(50),11,y(48),10,y(44),7,y(39),7,y(35),11,y(32));
    shape(navy,16,y(31),30,y(31),35,y(33),38,y(35),37,y(39),35,y(43),34,y(48),29,y(49),26,y(48),23,y(49),17,y(49),12,y(47),11,y(42),8,y(37),10,y(34));
    shape(deep,12,y(39),16,y(43),16,y(46),21,y(47),24,y(46),29,y(47),34,y(45),34,y(48),28,y(49),26,y(48),23,y(49),15,y(49),12,y(47));
    shape(blue,10,y(35),15,y(33),18,y(33),18,y(37),16,y(40),13,y(40),11,y(38));
    shape(peacock,11,y(34),15,y(32),17,y(32),16,y(34),13,y(35),10,y(36));
    shape(blue,29,y(32),34,y(33),37,y(35),36,y(38),34,y(40),31,y(39));
    shape(peacock,31,y(32),35,y(34),37,y(35),35,y(36),31,y(35));
    if(dir==='up'){
      shape(deep,17,y(31),21,y(30),29,y(30),31,y(32),29,y(35),19,y(35));
      shape(blue,19,y(32),23,y(31),29,y(31),30,y(33),26,y(35),21,y(35));
      shape(navy,12,y(38),18,y(38),21,y(40),23,y(44),27,y(41),29,y(38),34,y(38),30,y(43),27,y(46),20,y(45),17,y(43));
      rect(deep,23,y(36),1,10);
      rect(blue,24,y(38),1,6);
      return;
    }
    shape(silk,16,y(31),21,y(30),28,y(30),32,y(32),28,y(39),26,y(42),24,y(44),21,y(41));
    shape(ice,17,y(31),21,y(30),24,y(32),22,y(35),18,y(34));
    shape(ice,24,y(32),28,y(30),31,y(31),30,y(34),27,y(36));
    shape(tie,22,y(34),24,y(32),26,y(34),25,y(37),27,y(41),25,y(44),22,y(42),23,y(37));
    rect(tieLight,23,y(34),2,1);
    rect(tieLight,24,y(38),1,2);rect(tieLight,25,y(41),1,1);
    shape(deep,15,y(31),19,y(31),18,y(34),22,y(39),24,y(45),19,y(42),14,y(36));
    shape(peacock,16,y(32),18,y(32),17,y(35),21,y(39),22,y(41),18,y(38),15,y(36));
    shape(deep,31,y(31),34,y(33),34,y(36),30,y(40),26,y(45),27,y(39));
    shape(peacock,31,y(32),33,y(34),33,y(36),30,y(39),28,y(42),29,y(38));
    rect(warm,30,y(36),2,1);rect(warm,31,y(37),1,1);
    rect(navy,24,y(43),3,5);rect(deep,25,y(44),1,4);rect(slateButton,24,y(45),1,1);
    rect(peacock,15,y(43),5,1);rect(deep,15,y(44),5,1);
    rect(blue,29,y(43),4,1);rect(deep,29,y(44),4,1);
  }
  const slateButton='#8d8490';

  function handset(b,dir) {
    const y=v=>v+b;
    const x=dir==='up'?13:dir==='side'?32:34;
    const s=dir==='up'?-1:1;
    const X=v=>x+s*v;
    // The upper sleeve reaches into the lapel/shoulder; the forearm
    // bends toward the phone rather than floating beside the profile.
    shape(INK,X(-6),y(36),X(-4),y(33),X(0),y(33),X(1),y(28),X(0),y(24),X(1),y(21),X(4),y(20),X(6),y(24),X(6),y(31),X(8),y(36),X(6),y(40),X(3),y(43),X(-1),y(42));
    shape(navy,X(-5),y(36),X(-3),y(34),X(1),y(34),X(2),y(29),X(6),y(28),X(7),y(36),X(5),y(39),X(2),y(42),X(-1),y(41));
    shape(blue,X(-3),y(36),X(1),y(36),X(4),y(33),X(5),y(30),X(6),y(30),X(6),y(36),X(3),y(40),X(1),y(40));
    shape(silk,X(2),y(29),X(3),y(27),X(6),y(27),X(6),y(29),X(4),y(31));
    shape(skinShade,X(1),y(24),X(3),y(22),X(5),y(23),X(6),y(27),X(4),y(29),X(2),y(28));
    shape(peach,X(2),y(25),X(3),y(24),X(5),y(24),X(5),y(27),X(4),y(28),X(2),y(27));
    shape(caseInk,X(-1),y(21),X(3),y(20),X(4),y(22),X(4),y(28),X(2),y(30),X(0),y(28));
    shape(screen,X(0),y(22),X(2),y(21),X(3),y(22),X(3),y(26),X(2),y(27),X(0),y(26));
    rect(white,Math.min(X(2),X(1)),y(22),1,1);
  }

  function make(dir,frame,phone) {
    pixels=Array(tileW*tileH).fill(null);
    const side=dir==='side', back=dir==='up';
    const b=[0,1,0,1][frame], swing=[0,-2,0,2][frame];
    if(side) {
      leg(22,43,[-1,-3,1,3][frame],[0,2,0,0][frame],true,true);
      leg(26,43,[1,4,-1,-4][frame],[0,0,0,2][frame],false,true);
      sleeve(29,b-4,-swing,true,true);
      jacket(b-4,dir);
      if(!phone)sleeve(21,b-4,swing,true);
      sideHead(b);
    } else {
      leg(18,43,[0,-1,1,1][frame],back?[0,2,0,0][frame]:[0,0,0,2][frame],true,false);
      leg(27,43,[0,1,-1,-1][frame],back?[0,0,0,2][frame]:[0,2,0,0][frame],false,false);
      sleeve(12,b-4,swing,true);
      if(!phone||back)sleeve(34,b-4,-swing,false);
      jacket(b-4,dir);
      if(back)rearHead(b);else frontHead(b);
    }
    if(phone)handset(b-3,dir);
    const tile=document.createElement('canvas');
    tile.width=tileW;tile.height=tileH;
    const brush=tile.getContext('2d');
    for(let y=0;y<tileH;y++){
      for(let i=0;i<tileW;){
        const color=pixels[y*tileW+i];
        let last=i+1;
        while(last<tileW&&pixels[y*tileW+last]===color)last++;
        if(color){brush.fillStyle=color;brush.fillRect(i,y,last-i,1);}
        i=last;
      }
    }
    pixels=null;
    return tile;
  }
  function draw(ctx,x,y,dir,frame=0,phone=false) {
    const view=dir==='left'||dir==='right'?'side':dir==='up'?'up':'down';
    const flip=dir==='left'?-1:1;
    frame=(Math.max(0,Math.floor(frame))||0)%4;
    const key=`${view}:${frame}:${phone?1:0}`;
    if(!tiles.has(key))tiles.set(key,make(view,frame,phone));
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(flip,1);
    ctx.imageSmoothingEnabled=false;
    // Pin the same sole row beneath the world location in every pose.
    ctx.drawImage(tiles.get(key),-12,-27.5,22,29);
    ctx.restore();
  }
  return Object.freeze({draw});
})();
