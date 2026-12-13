// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson. Ljósa-, neista- og eldmyndir fyrir jólatréð.
// All overlays are registered to the original 127×160 tree atlas cell.
const NIGHT_TREE = (() => {
  'use strict';
  // Each bulb sits over a painted bulb of the original sprite. Alternate small
  // groups rather than flashing the whole crown or switching its silhouette.
  const bulbs = [
    [60,15],[61,21],[64,25],[65,34],[56,39],[70,39],[55,47],[63,47],
    [45,50],[50,50],[55,55],[69,62],[80,58],[48,65],[51,69],[79,69],
    [87,72],[58,73],[51,78],[72,83],[39,82],[30,86],[66,87],[74,92],
    [56,95],[48,99],[71,99],[91,102],[103,107],[94,106],[88,105],
    [34,104],[40,112],[61,110],[73,118],[93,115],[23,124],[30,125],
    [50,123],[57,122],[44,131],[72,133],[90,138],[105,140],[98,141],
    [79,142],[54,140],[49,143],[17,143]
  ];
  const LIGHT_COLORS = [
    ['#ffbe5860','#f7cc8b','#fff1c5'],
    ['#ffc06460','#f8d8a2','#fffadc'],
    ['#ffb54158','#f2be75','#fff4d0'],
    ['#f5bc7968','#f8d79c','#fffae0']
  ];
  const FIRE = [
    ['...r...........', '..rr......r....', '..rro....rr....', '.rrro....rro...', '.rroo.r..rrro..', '.rooorr.rrroo..', '.rooory.rryoor.', 'rryoyyyrryyoor.', 'rryyowyyryyyorr', '.rryywwyyyyyorr', '.rrroooyoyoorrr', '..rrrrrrrrrrr..'],
    ['......r........', '.....rr....r...', '.r...rro..rr...', 'rr..rrro.rrr...', 'rro.rroorrro.r.', 'rrrooooyrroorr.', '.roooyyyrooyor.', '.rryoyyyoyyyorr', '.rryywwyyywyorr', '..rrooywwyoyorr', '..rrroooyoorr..', '...rrrrrrrrr...'],
    ['..........r....', '...r.....rr....', '..rr....rro....', '..rro...rroo...', '.rrroo..rroor..', '.rroor.rryoor..', '.rroyrrryyyoor.', 'rryyyyrryyyoor.', 'rryyywyrwyyyorr', '.rryywwyywyorr.', '.rrroooyyyorr..', '..rrrrrrrrrr...'],
    ['....r..........', '....rr....r....', '.r..rro...rr...', 'rr.rrro..rro...', 'rro.rroo.rrroo.', 'rrrooooo.ryoor.', '.roooyyrryyoorr', '.rryyyyrryyyor.', '.rryywwyywyyor.', '..rrroywwyoorr.', '..rrroooooorr..', '...rrrrrrrrr...']
  ];
  const FIRE_PALETTE = {r:'#a4372f',o:'#e35e30',y:'#ffaf4d',w:'#ffe398'};
  const SPARKS = [
    [[0,-8],[1,-7],[2,-6],[1,-4],[0,-3],[4,-7],[5,-8],[-4,-4],[-6,-2],[3,-1]],
    [[1,-7],[0,-5],[1,-4],[3,-3],[4,-2],[-1,-8],[-4,-9],[4,-6],[6,-6],[-3,-1]],
    [[-1,-7],[0,-6],[2,-5],[1,-3],[1,-2],[4,-9],[6,-11],[-3,-5],[-5,-3],[5,-4]],
    [[0,-8],[1,-6],[2,-5],[3,-4],[2,-2],[4,-5],[6,-6],[-3,-6],[-6,-5],[-5,-2]]
  ];
  // Staggered, pixel-stepped flame tongues. Each crest climbs, bends and then
  // shrinks into its fixed root while the neighbouring tongues keep burning.
  const FIRE_STEP = .11, FIRE_COUNT = 16;
  const PULSE = [0,.18,.37,.55,.76,.93,1,.87,.69,.45,.24,.08,0,.06,.02,0];
  const TONGUES = [
    {x:48,y:133,width:33,low:27,high:47,offset:0,wind:-13},
    {x:76,y:136,width:28,low:22,high:41,offset:5,wind:14},
    {x:60,y:115,width:32,low:28,high:54,offset:9,wind:11},
    {x:92,y:125,width:19,low:15,high:29,offset:12,wind:10},
    {x:38,y:115,width:19,low:15,high:30,offset:3,wind:-9}
  ];
  const EMBERS = [
    [49,99,18,26,0],[60,86,20,27,2],[75,99,10,26,4],[56,102,-20,26,6],
    [84,108,17,26,8],[61,111,16,22,10],[49,92,-16,24,12],[68,95,-4,33,14]
  ];
  const finiteTime = seconds => Number.isFinite(seconds) ? Math.max(0,seconds) : 0;
  function frameFor(state,time,reducedMotion=false) {
    const mode = ['normal','sparks','fire','fixed'].includes(state) ? state : 'normal';
    // The rapidly changing geometry of fire is local, with no on/off pulse or full-screen flash.
    const count=mode==='fire'?FIRE_COUNT:4, interval=mode==='fire'?FIRE_STEP:mode==='sparks'?.55:.64;
    const index=mode==='fixed'?0:reducedMotion?mode==='fire'?5:1:Math.floor(finiteTime(time)/interval)%count;
    return {mode,index};
  }
  function draw(ctx,{x,y,width,height,time=0,state='normal',reducedMotion=false}) {
    if(!(width>0&&height>0))return;
    const {mode,index}=frameFor(state,time,reducedMotion);
    // Match drawSprite's rounded destination so bulb positions don't creep
    // when the player moves or scales the camera.
    const left=Math.round(x-width/2),top=Math.round(y-height);
    const sx=Math.max(1,Math.round(width))/127,sy=Math.max(1,Math.round(height))/160;
    const rect=(color,u,v,w,h)=>{
      ctx.fillStyle=color;
      const l=Math.round(left+u*sx), t=Math.round(top+v*sy);
      ctx.fillRect(l,t,Math.max(1,Math.round(left+(u+w)*sx)-l),Math.max(1,Math.round(top+(v+h)*sy)-t));
    };
    const fire = mode==='fire', fault = mode==='sparks', isolated = mode==='fixed';
    for (let i=0;i<bulbs.length;i++) {
      const [u,v]=bulbs[i], group=(Math.floor(u/7)+Math.floor(v/12)+i)%4;
      if(isolated) {
        // A repaired incident leaves the faulty circuit isolated. Quench each
        // painted bulb with a branch-colored center, preserving snow and silhouette.
        rect('#24334992',u-2,v-2,4,4);
        rect('#29364bec',u-1.2,v-1.2,2.4,2.4);
        continue;
      }
      if(fire||fault) {
        // The string is mostly dark while it's shorting. Preserve weak lamps
        // in the upper branches so the original shape never disappears.
        if(group!==index||fire||v>96){
          rect(fire?'#222a3990':'#2632448a',u-1.8,v-1.8,3.6,3.6);
          continue;
        }
      } else if((group+index)%4>1) {
        // Slight dim frame, not on/off for all bulbs at once.
        rect('#15243a35',u-1,v-1,2,2);
        continue;
      }
      const [glow,mid,core]=LIGHT_COLORS[(i+group)%4];
      const size=group===index?2:1.35;
      rect(glow,u-2.7,v-.9,5.4,1.8);rect(glow,u-.9,v-2.7,1.8,5.4);
      rect(mid,u-1.3,v-1.3,2.6,2.6);rect(core,u-size/2,v-size/2,size,size);
    }
    if(fault) {
      // Electric accent is ice blue/white and confined to one damaged branch;
      // visually distinct from the warm flames.
      for(const [u,v] of SPARKS[index]) {
        const px=101+u*1.85,py=119+v*1.85;
        rect('#4e87bd90',px-2,py-2,4,4);
        rect(u===1?'#fffdec':'#a3edff',px-.9,py-.9,1.8,1.8);
      }
      rect('#79d6ff',99,117,5,1.8);rect('#fffdec',100.6,115,1.8,5);
    }
    if(fire) {
      // Lower-opacity trails travel upwards and broaden behind the flames.
      // Their independent offsets keep multiple trails visible at wraparound.
      const smokeColors=['#6f59615c','#6657624a','#675c6a37','#756a7626'];
      for(let n=0;n<4;n++) {
        const age=((index+n*4)%FIRE_COUNT)/(FIRE_COUNT-1);
        const u=64+age*19+Math.sin((age+n*.27)*Math.PI*2)*5-n*2;
        const v=78-age*51, w=10+age*12;
        const color=smokeColors[Math.min(3,Math.floor(age*4))];
        rect(color,u-w/2+3,v-2,w-6,3);
        rect(color,u-w/2,v+1,w,5+age*3);
        rect(color,u-w/2+2,v+4,w-4,4+age*2);
      }
      for(const t of TONGUES) {
        const local=(index+t.offset)%FIRE_COUNT;
        const h=t.low+(t.high-t.low)*PULSE[local];
        const bend=t.wind*(.25+.63*PULSE[local]+.12*Math.sin(local/FIRE_COUNT*Math.PI*2));
        const texture=FIRE[(Math.floor(local/3)+t.offset)%FIRE.length];
        texture.forEach((row,r)=>{
          const top=1-r/texture.length;
          const step=t.width/row.length;
          const side=t.x-t.width/2+bend*top*top;
          const y=t.y-h+(r*h)/texture.length;
          for(let k=0;k<row.length;){
            const ch=row[k],start=k++;
            while(row[k]===ch)k++;
            if(ch!=='.')rect(FIRE_PALETTE[ch],side+start*step,y,(k-start)*step,h/texture.length);
          }
        });
      }
      for(const [u,v,dx,dy,offset] of EMBERS) {
        const age=((index+offset)%FIRE_COUNT)/(FIRE_COUNT-1);
        // As one ember cools out of view another rises near the root.
        if(age>.88)continue;
        const x1=u+dx*age, y1=v-dy*age;
        const emberColor=age<.35?'#ffe6ad':age<.66?'#ffb463':'#d8805aa0';
        rect(age<.55?'#e56d4270':'#b3675638',x1-.8,y1+1.5,2.2,4.3);
        rect(emberColor,x1,y1,age<.5?2.8:2,age<.5?2.5:2);
      }
    }
  }

  return Object.freeze({draw,frameFor});
})();
