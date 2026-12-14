// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// Count each guest once per shift. The park controller only offers waves outdoors.
const WINTER_BEAR = (() => {
  const waveGoal=5, scheduledAt=80;
  const rack=Object.freeze({x:94,y:67,drawY:58});
  const notice={
    reported:'Ísbjarnarleikarinn svaf yfir sig! Búningurinn hangir inni í kamrinum.',
    picked:'Ísbjarnavaktin hefst úti. Veifaðu til 5 gesta í garðinum.',
    return:'Þú veifaðir til 5 gesta! Skilaðu búningnum á snagann.',
    done:'Búningurinn er kominn á sinn stað. Vel gert!'
  };
  const eligible=character=>character==='gully'||character==='raven';
  const guestKey=guest=>{
    if(typeof guest==='string'&&guest)return guest;
    if(!guest||typeof guest!=='object')return null;
    if(guest.id)return String(guest.id);
    if(guest.kind&&Number.isFinite(guest.x)&&Number.isFinite(guest.y))return guest.kind+':'+Math.round(guest.x)+','+Math.round(guest.y);
    return null;
  };
  function create(){
    let phase, wearer;
    const greeted=new Set();
    function reset(){phase='waiting';wearer=null;greeted.clear();}
    function report(){
      if(phase!=='waiting')return null;
      phase='reported';return notice.reported;
    }
    function update(dt,{elapsed}={}){
      if(phase==='waiting'&&Number.isFinite(elapsed)&&elapsed>=scheduledAt)return report();
      return null;
    }
    function hasGreeted(guest){
      const key=guestKey(guest);
      return key!==null&&greeted.has(key);
    }
    function wave(guests=[]){
      if(phase!=='performing')return {added:0,count:greeted.size,goal:waveGoal,completed:false,notice:null};
      let added=0;
      for(const guest of (Array.isArray(guests)?guests:[guests])){
        if(greeted.size>=waveGoal)break;
        const key=guestKey(guest);
        if(!key||greeted.has(key))continue;
        greeted.add(key);added++;
      }
      if(greeted.size>=waveGoal){
        phase='return';
        return {added,count:greeted.size,goal:waveGoal,completed:true,notice:notice.return};
      }
      return {added,count:greeted.size,goal:waveGoal,completed:false,notice:null};
    }
    function choice({inside,position,character}={}){
      const byRack=()=>inside&&eligible(character)&&position&&Math.hypot(position.x-(rack.x-8),position.y-(rack.y+4))<=34;
      if(!byRack())return null;
      if(phase==='reported')return {text:'Klæðast ísbjarnarbúningnum · F',run:()=>{
        if(phase!=='reported'||!byRack())return null;
        wearer=character;phase='performing';greeted.clear();return notice.picked;
      }};
      if(phase==='return'&&wearer===character)return {text:'Skila ísbjarnarbúningnum · F',run:()=>{
        if(phase!=='return'||wearer!==character||!byRack())return null;
        phase='done';wearer=null;return notice.done;
      }};
      return null;
    }
    reset();
    return {reset,report,update,wave,hasGreeted,choice,
      get phase(){return phase;},get waves(){return greeted.size;},
      get waveGoal(){return waveGoal;},get remaining(){return Math.max(0,waveGoal-greeted.size);},
      get wearer(){return wearer;},get wearing(){return wearer!==null;}};
  }

  // All sprite coordinates are whole logical pixels. Outlined face, plush
  // suit, bright red bow tie, and blue shadow clusters are legible against snow.
  const W=48,H=53,AX=24,AY=50, tiles=new Map();
  const ink='#263145', cool='#435871', shade='#637c9a', mid='#93afc3', fur='#bbcfd9',
    light='#dce8e7', snow='#f8efdb', white='#fff8e6', blush='#bc8791',
    scarf='#842439', red='#cf3449', warm='#f78381', metal='#57687e',
    wood='#794c46', rail='#bd8a61';
  const r=(c,k,x,y,w,h)=>{c.fillStyle=k;c.fillRect(x,y,w,h);};
  // Scan converting vector-shaped clusters keeps every boundary pixel crisp.
  function poly(c,k,...p){
    const ymin=Math.max(0,Math.min(...p.filter((_,i)=>i%2)));
    const ymax=Math.min(H,Math.max(...p.filter((_,i)=>i%2)));
    for(let y=ymin;y<ymax;y++){
      const e=[];
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        const a=p[j+1],b=p[i+1],cy=y+.5;
        if((a>cy)===(b>cy))continue;
        e.push(p[j]+(cy-a)*(p[i]-p[j])/(b-a));
      }
      e.sort((a,b)=>a-b);
      for(let i=0;i+1<e.length;i+=2){
        const start=Math.ceil(e[i]-.5),end=Math.ceil(e[i+1]-.5);
        if(end>start)r(c,k,start,y,end-start,1);
      }
    }
  }
  function paw(c,x,y,shadeSide,pose){
    // Paw tips are separately drawn so the paw can swing and wave.
    const raised=pose>=2, dx=raised?(pose===3?3:5):pose-1, end=x+dx;
    const ey=y+(raised?(pose===3?-10:-6):-3+pose*2);
    poly(c,ink,x-3,y-9,x+3,y-9,end+5,ey-2,end+5,ey+3,end+2,ey+5,end-3,ey+4,x-5,y-2);
    poly(c,shadeSide?mid:fur,x-2,y-8,x+2,y-8,end+4,ey-2,end+4,ey+2,end+1,ey+4,end-2,ey+3,x-4,y-1);
    poly(c,shadeSide?fur:light,x-2,y-7,x,y-7,end+2,ey-1,end+2,ey+2,end,ey+2,x-2,y-1);
    if(raised){r(c,cool,end+1,ey-1,1,2);r(c,cool,end+3,ey-1,1,1);}
  }
  function leg(c,x,n,hidden,side){
    const swing=n<0?0:[-3,-2,0,2,3,2,0,-2][n];
    const lift=n<0?0:[0,0,1,3,3,1,0,0][n];
    const f=AY-lift, toe=x+(side?swing:Math.round(swing/2));
    poly(c,ink,x-4,37,x+4,37,toe+4,f-4,toe+6,f-2,toe+5,f,toe-5,f,toe-6,f-2,toe-4,f-5);
    poly(c,hidden?shade:mid,x-3,38,x+3,38,toe+3,f-4,toe+5,f-2,toe+4,f-1,toe-4,f-1,toe-5,f-2);
    poly(c,hidden?mid:light,x-2,40,x+2,40,toe+3,f-3,toe+4,f-2,toe-2,f-2,toe-3,f-3);
    r(c,cool,toe+2,f-2,1,1);r(c,cool,toe+4,f-2,1,1);
  }
  function ear(c,x,y,dark){
    poly(c,ink,x,y+1,x+2,y-2,x+5,y-2,x+8,y+1,x+8,y+6,x+6,y+8,x+2,y+8,x,y+6);
    poly(c,dark?fur:light,x+1,y+1,x+3,y-1,x+5,y-1,x+7,y+1,x+7,y+5,x+5,y+7,x+2,y+6,x+1,y+5);
    r(c,shade,x+3,y+2,3,3);r(c,blush,x+3,y+2,2,2);
    if(!dark)r(c,white,x+2,y,3,1);
  }
  function torso(c,side,back,bob){
    const q=y=>y+bob;
    poly(c,ink,16,q(22),31,q(22),36,q(27),37,q(35),33,42,28,44,17,44,12,41,10,35,11,q(28));
    poly(c,mid,17,q(23),30,q(23),34,q(27),36,q(34),32,41,27,43,18,43,13,40,11,35,12,q(28));
    poly(c,fur,17,q(24),29,q(24),33,q(27),34,q(33),31,40,26,42,19,42,14,39,13,35,14,q(29));
    poly(c,light,17,q(26),27,q(26),31,q(30),32,q(34),29,39,24,41,18,40,15,37,15,q(32));
    if(!back){
      if(side)poly(c,snow,27,q(29),31,q(30),33,q(34),31,39,27,40,24,37,25,q(33));
      else poly(c,snow,19,q(29),25,q(28),29,q(31),30,q(36),27,40,20,40,17,37,17,q(33));
    }else{
      poly(c,cool,20,40,21,37,28,37,30,40,28,44,23,45,20,43);
      poly(c,light,21,40,23,38,27,38,29,40,27,43,23,44,21,42);
      r(c,white,23,39,3,1);
    }
    if(back||side){r(c,shade,22,31,1,6);r(c,fur,23,31,1,6);}
  }
  function hood(c,side,back,b){
    const q=y=>y+b;
    ear(c,10,q(4),back);ear(c,side?29:30,q(4),true);
    poly(c,ink,14,q(6),21,q(3),28,q(3),35,q(6),38,q(12),38,q(20),34,q(25),29,q(27),19,q(27),13,q(25),10,q(21),10,q(14));
    poly(c,mid,15,q(7),21,q(4),28,q(4),34,q(7),37,q(12),37,q(19),33,q(24),29,q(26),19,q(26),14,q(24),11,q(21),11,q(15));
    poly(c,light,16,q(7),22,q(5),27,q(5),33,q(7),36,q(12),36,q(18),33,q(22),28,q(24),20,q(24),14,q(21),12,q(17),13,q(13));
    poly(c,snow,18,q(8),22,q(6),27,q(6),32,q(8),34,q(13),33,q(16),28,q(18),19,q(17),15,q(15),16,q(12));
    r(c,white,20,q(7),7,1);
    if(back){r(c,mid,23,q(19),1,4);r(c,fur,24,q(17),1,6);return;}
    if(side){
      poly(c,ink,32,q(15),38,q(15),41,q(17),41,q(21),37,q(23),31,q(23),29,q(20));
      poly(c,snow,32,q(16),37,q(16),40,q(18),40,q(20),37,q(22),32,q(22),30,q(20));
      r(c,ink,38,q(17),2,2);r(c,shade,36,q(21),3,1);
      r(c,ink,30,q(13),2,3);r(c,white,30,q(13),1,1);r(c,blush,26,q(18),3,1);
    }else{
      poly(c,snow,17,q(20),20,q(16),27,q(16),31,q(20),29,q(23),25,q(25),20,q(24),17,q(22));
      r(c,ink,17,q(14),2,3);r(c,ink,29,q(14),2,3);
      r(c,white,17,q(14),1,1);r(c,white,29,q(14),1,1);
      r(c,blush,15,q(19),3,1);r(c,blush,30,q(19),3,1);
      poly(c,ink,21,q(17),27,q(17),27,q(19),24,q(21),23,q(21),21,q(19));
      r(c,cool,22,q(17),3,1);r(c,ink,23,q(21),1,2);r(c,ink,21,q(23),6,1);r(c,shade,20,q(22),1,1);r(c,shade,27,q(22),1,1);
    }
  }
  function bow(c,side,back,b){
    const q=y=>y+b;
    if(back){r(c,scarf,16,q(25),17,2);r(c,red,18,q(25),12,1);return;}
    const x=side?30:24, spread=side?8:12;
    poly(c,ink,x-spread,q(23),x-spread+1,q(29),x-spread+3,q(33),x-3,q(30),
      x+3,q(30),x+spread-3,q(33),x+spread-1,q(31),x+spread,q(24),
      x+spread-3,q(23),x+3,q(26),x-3,q(26),x-spread+3,q(23));
    poly(c,scarf,x-spread+1,q(24),x-spread+2,q(30),x-spread+3,q(32),
      x-2,q(29),x-2,q(27),x-spread+3,q(24));
    poly(c,scarf,x+spread-1,q(25),x+spread-2,q(30),x+spread-3,q(32),
      x+2,q(29),x+2,q(27),x+spread-3,q(24));
    poly(c,red,x-spread+2,q(25),x-spread+3,q(30),x-2,q(28),x-spread+4,q(25));
    poly(c,red,x+spread-2,q(25),x+spread-3,q(30),x+2,q(28),x+spread-4,q(25));
    r(c,warm,x-spread+3,q(25),2,1);r(c,warm,x+spread-5,q(25),2,1);
    r(c,scarf,x-3,q(26),6,5);r(c,red,x-2,q(26),4,4);r(c,warm,x-1,q(26),2,1);
  }
  function suit(c,heading,n,wave){
    const back=heading==='up',side=heading==='right'||heading==='left';
    const bob=n===2||n===6?-1:0;
    leg(c,side?21:18,n<0?n:(n+4)%8,true,side);leg(c,side?29:29,n,false,side);
    c.save();c.translate(48,0);c.scale(-1,1);paw(c,37,32,side||back,n<0?0:(n+1)%2);c.restore();
    torso(c,side,back,bob);
    hood(c,side,back,bob);
    bow(c,side,back,bob);
    paw(c,37,32+bob,back,wave||(n<0?0:n%2));
  }
  function tile(heading,n,wave){
    const key=heading+':'+n+':'+wave;
    if(!tiles.has(key)){
      const a=document.createElement('canvas');a.width=W;a.height=H;
      const g=a.getContext('2d');g.imageSmoothingEnabled=false;
      if(heading==='left'){g.translate(W,0);g.scale(-1,1);}
      suit(g,heading,n,wave);tiles.set(key,a);
    }
    return tiles.get(key);
  }
  function stamp(ctx,a,x,y,height){
    if(!Number.isFinite(height)||height<=0)return;
    const unit=height/AY;
    ctx.save();ctx.imageSmoothingEnabled=false;
    ctx.drawImage(a,Math.round(x-AX*unit),Math.round(y-AY*unit),Math.max(1,Math.round(W*unit)),Math.max(1,Math.round(H*unit)));
    ctx.restore();
  }
  const bearSprites=(()=>{
    const map={};
    if(typeof Image!=='function')return map;
    const paths={
      idle:'../assets/park/bear/bear_idle.png',
      walk:'../assets/park/bear/bear_walk.png',
      walkMid:'../assets/park/bear/bear_walk_mid.png',
      walk2:'../assets/park/bear/bear_walk_2.png',
      front1:'../assets/park/bear/bear_front_w1.png',
      front2:'../assets/park/bear/bear_front_w2.png',
      wave:'../assets/park/bear/bear_wave.png'
    };
    for(const [k,src] of Object.entries(paths)){
      const img=new Image();img.decoding='async';img.src=src;map[k]=img;
    }
    return map;
  })();
  const ready=img=>img&&img.complete&&img.naturalWidth>0?img:null;
  function drawBearSprite(ctx,img,x,y,height,flip=false,tilt=0,bob=0,sx=1,sy=1){
    if(!Number.isFinite(height)||height<=0)return;
    const h=Math.max(1,Math.round(height*1.12));
    const w=Math.max(1,Math.round(h*240/280));
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y+bob));
    if(tilt)ctx.rotate(tilt);
    ctx.scale(flip?-sx:sx,sy);
    ctx.imageSmoothingEnabled=true;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(img,Math.round(-w/2),Math.round(-h*268/280),w,h);
    ctx.restore();
  }
  function drawWear(ctx,{x,y,height=35,facing='down',moving=false,step=0,clock=0,reducedMotion=false,waving,waveTime=0}){
    const direction=['down','up','left','right'].includes(facing)?facing:'down';
    const n=moving&&Number.isFinite(step)?Math.floor(Math.abs(step)/2.6)%8:-1;
    const t=Math.max(0,clock)%5.2;
    // Explicit waving wins over incidental animation. The intentional pose
    // is readable even when decorative motion is turned off.
    const intentional=waving===true;
    const periodic=waving===undefined&&!moving&&!reducedMotion&&t>=3.0&&t<4.0;
    const elapsed=intentional?(Number.isFinite(waveTime)?Math.max(0,waveTime):0):t-3.0;
    const wave=intentional&&reducedMotion?3:(intentional||periodic?Math.floor(elapsed*8)%2+2:0);
    const idleImg=ready(bearSprites.idle);
    if(idleImg){
      const walkImg=ready(bearSprites.walk)||idleImg;
      const walkMidImg=ready(bearSprites.walkMid)||walkImg;
      const walk2Img=ready(bearSprites.walk2)||walkImg;
      const front1Img=ready(bearSprites.front1)||idleImg;
      const front2Img=ready(bearSprites.front2)||idleImg;
      const waveImg=ready(bearSprites.wave)||idleImg;
      if(wave>=2){
        const tilt=reducedMotion?0:Math.sin(elapsed*7)*0.055;
        const bob=reducedMotion?0:-Math.abs(Math.sin(elapsed*3.5))*height*0.025;
        drawBearSprite(ctx,waveImg,x,y,height,false,tilt,bob);
        return;
      }
      if(moving){
        const side=direction==='left'||direction==='right';
        const s=Number.isFinite(step)?Math.abs(step):0;
        const frameIdx=Math.floor(s/3.6)%4;
        const phase=s*(Math.PI/7.2);
        const bounce=-Math.abs(Math.sin(phase))*height*(side?0.032:0.03);
        const tilt=Math.sin(phase)*(side?0.024:0.042);
        if(side){
          const sideFrames=[walkImg,walkMidImg,walk2Img,walkMidImg];
          drawBearSprite(ctx,sideFrames[frameIdx],x,y,height,direction==='left',tilt,bounce);
        }else{
          const frontFrames=[front1Img,idleImg,front2Img,idleImg];
          drawBearSprite(ctx,frontFrames[frameIdx],x,y,height,false,tilt,bounce);
        }
        return;
      }
      drawBearSprite(ctx,idleImg,x,y,height,false,0,0);
      return;
    }
    stamp(ctx,tile(direction,n,wave),x,y,height);
  }
  function drawRack(ctx,{x,y,height=27,occupied=true}){
    const u=height/48;
    ctx.save();ctx.translate(Math.round(x),Math.round(y-height));ctx.scale(u,u);
    r(ctx,ink,-20,0,40,7);r(ctx,wood,-19,1,38,5);r(ctx,rail,-18,1,36,2);
    r(ctx,metal,-15,3,2,2);r(ctx,metal,13,3,2,2);
    r(ctx,ink,-2,4,5,6);r(ctx,fur,-1,5,3,3);r(ctx,mid,0,8,2,4);
    if(occupied){
      poly(ctx,metal,-12,14,0,7,12,14,11,16,0,10,-11,16);
      r(ctx,shade,-1,12,2,7);
    }
    ctx.restore();
    if(occupied){
      const idleImg=bearSprites.idle;
      if(idleImg&&idleImg.complete&&idleImg.naturalWidth>0){
        drawBearSprite(ctx,idleImg,x,y+height*.26,height*.84,false,0,0);
      }else{
        stamp(ctx,tile('down',-1,0),x,y+height*.24,height*.88);
      }
    }
  }
  return Object.freeze({create,drawWear,drawRack,rack,waveGoal,scheduledAt});
})();
