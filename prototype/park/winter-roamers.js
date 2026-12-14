// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// Original pixel figures; no photographs or borrowed pixel assets are embedded.
const WINTER_ROAMER_ROUTES = Object.freeze({
  gryla: [[914,1041],[948,968],[904,805],[825,683],[760,621],[689,602],[729,565],
    [764,501],[790,422],[823,296],[838,278],[849,315],[829,424],[861,482],
    [859,577],[901,717],[973,873],[1070,967],[1175,1002],[1340,1090],
    [1463,1086],[1550,1122],[1542,1160],[1469,1174],[1362,1202],[1308,1290],
    [1250,1410],[1401,1463],[1293,1495],[1161,1424],[1070,1300],[977,1170]],
  cat: [[902,838],[965,917],[980,992],[957,1101],
    [909,1136],[858,1068],[815,976],[765,888],[754,790],[791,697],[849,749]],
  mayor: [[1496,1126],[1505,1076],[1545,1072],[1562,1107],[1542,1138],[1517,1147]],
  'guest-a': [[858,1068],[909,1136],[957,1101],[958,1068]],
  'guest-b': [[962,1050],[952,1111],[905,1138],[860,1090]],
  raven: [[885,795],[903,784],[911,804],[892,818],[871,803]],
  gully: [[879,801],[868,783],[889,780],[903,798],[894,819]],
  // Guest loops radiate from the main tree without sending anyone to the far park.
  'guest-park-0': [[691,472],[716,459],[739,472],[738,494],[716,491],[692,495]],
  'guest-park-1': [[758,510],[777,515],[786,534],[764,545],[743,530]],
  'guest-park-2': [[690,535],[700,550],[723,563],[736,548],[718,530]],
  'guest-park-3': [[620,496],[630,474],[652,465],[674,479],[670,500],[661,519],[633,527],[621,512]],
  'guest-park-4': [[793,480],[816,495],[824,521],[808,529],[786,511],[776,491]],
  'guest-park-5': [[729,421],[756,428],[781,443],[787,462],[763,477],[743,457],[720,448]],
  'guest-park-6': [[758,601],[773,584],[773,566],[748,561],[728,576],[742,597]]
});

function createWinterRoamers({canWalk, project, drawPatrol}) {
  const patrolNames={raven:"Raven",gully:"Gully"},patrolSpeed={raven:22,gully:16};
  const scareDistance=61, relaxDistance=83, scareDuration=3.2;
  const catPause=.45+1.2+2.4+.75+.45;
  function catPose(e,reduced){
    if(e.moving)return ['walk',Math.floor(e.step/2.15)%8];
    const t=clock-e.catRestStart;
    if(t<0||t>=catPause)return ['walk',-1];
    if(reduced)return ['sit',0];
    if(t<.45)return ['settle',Math.min(2,Math.floor(t/.15))];
    if(t<1.65||t>=4.05&&t<4.8)return ['sit',0];
    if(t<4.05)return ['groom',Math.floor((t-1.65)/.15)%8];
    return ['rise',Math.min(2,Math.floor((t-4.8)/.15))];
  }
  let actors={}, panics=new Map(), clock=0, patrolId=null;
  function clearLine(ax,ay,bx,by){
    const checks=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/2));
    for(let i=0;i<=checks;i++)
      if(!canWalk(ax+(bx-ax)*i/checks,ay+(by-ay)*i/checks))return false;
    return true;
  }
  // Resolve nearby obstacles only when an authored segment crosses one.
  function detour(start,goal){
    if(clearLine(start.x,start.y,goal.x,goal.y))return [goal];
    const step=12, margin=122, left=Math.floor((Math.min(start.x,goal.x)-margin)/step)*step;
    const top=Math.floor((Math.min(start.y,goal.y)-margin)/step)*step;
    const right=Math.max(start.x,goal.x)+margin,bottom=Math.max(start.y,goal.y)+margin;
    const key=(x,y)=>x+','+y, open=[], points=new Map();
    const dist=(x,y)=>Math.hypot(x-goal.x,y-goal.y);
    const add=(x,y,g,from)=>{
      const k=key(x,y),old=points.get(k);
      if(old&&old.g<=g)return;
      const n={x,y,g,f:g+dist(x,y),from};points.set(k,n);open.push(n);
    };
    for(let x=Math.floor((start.x-19)/step)*step;x<=start.x+19;x+=step)
      for(let y=Math.floor((start.y-19)/step)*step;y<=start.y+19;y+=step)
        if(clearLine(start.x,start.y,x,y))add(x,y,Math.hypot(x-start.x,y-start.y),null);
    let iterations=0;
    while(open.length&&iterations++<1800){
      open.sort((a,b)=>b.f-a.f);
      const n=open.pop();if(points.get(key(n.x,n.y))!==n)continue;
      if(dist(n.x,n.y)<=22&&clearLine(n.x,n.y,goal.x,goal.y)){
        const chain=[goal];
        for(let p=n;p;p=p.from)chain.unshift({x:p.x,y:p.y});
        const smooth=[];let from=start;
        for(let i=0;i<chain.length;){
          let j=chain.length-1;
          for(;j>i;j--)if(clearLine(from.x,from.y,chain[j].x,chain[j].y))break;
          from=chain[j];smooth.push(from);i=j+1;
        }
        return smooth;
      }
      for(let dx=-step;dx<=step;dx+=step)for(let dy=-step;dy<=step;dy+=step){
        if(!dx&&!dy)continue;
        const x=n.x+dx,y=n.y+dy;
        if(x<left||x>right||y<top||y>bottom||!clearLine(n.x,n.y,x,y))continue;
        add(x,y,n.g+Math.hypot(dx,dy),n);
      }
    }
    return [];
  }
  function ground([x,y]){
    if(canWalk(x,y))return {x,y};
    for(let r=3;r<=39;r+=3)for(let i=0;i<12;i++){
      const nx=x+Math.cos(i*Math.PI/6)*r,ny=y+Math.sin(i*Math.PI/6)*r;
      if(canWalk(nx,ny))return {x:nx,y:ny};
    }
    return null;
  }
  function actor(id,name,speed) {
    const stops=WINTER_ROAMER_ROUTES[id].map(ground).filter(Boolean);
    const home=stops[0]||{x:885,y:795};
    return {kind:id.startsWith('guest-')?'winter-guest':'winter-roamer',id,name,character:patrolNames[id]?id:null,...home,groundX:home.x,groundY:home.y,
      stops,index:1,path:[],speed,dx:1,dy:0,facing:'down',moving:false,step:0,
      phone:false,scared:false,scareKey:id,catRestStart:-Infinity,nextCatRest:clock+7,restUntil:patrolNames[id]?clock+2.2:0};
  }
  const parkGuestSpeeds=[26,19,22,20,23,29,14];
  function reset(){
    clock=0;patrolId=null;panics=new Map();
    actors={gryla:actor('gryla','Grýla',39),cat:actor('cat','Jólakötturinn',27),
      mayor:actor('mayor','Bæjarstjórinn',18),
      'guest-a':actor('guest-a','Gestur',18),'guest-b':actor('guest-b','Vegfarandi',16)};
    for(const [i,speed] of parkGuestSpeeds.entries()){
      const id='guest-park-'+i;
      actors[id]=Object.assign(actor(id,'Gestur',speed),{visitorId:i});
    }
    guestsVisible=true;
  }
  function orient(e,dx,dy) {
    if(Math.hypot(dx,dy)<.0001)return;
    e.dx=dx;e.dy=dy;
    // Short vectors rounded by the phone camera can alternate axes on
    // straight diagonal walks. Use a long symmetric sample and an axis dead
    // band for all roamers, not just the mayor.
    const length=Math.hypot(dx,dy),vx=dx/length*48,vy=dy/length*48;
    const [a,b]=project(e.x-vx,e.y-vy),[c,d]=project(e.x+vx,e.y+vy);
    const sx=c-a,sy=d-b,px=Math.abs(sx),py=Math.abs(sy);
    if(!px&&!py)return;
    const wasHorizontal=e.facing==='left'||e.facing==='right';
    const horizontal=wasHorizontal?px>py*.88:px>py*1.14;
    e.facing=horizontal?(sx<0?'left':'right'):(sy<0?'up':'down');
  }
  function advance(e,budget){
    let direction=null;
    for(let guard=0;budget>0&&e.stops.length>1&&guard<e.stops.length+12;guard++){
      if(!e.path.length){
        const next=e.stops[e.index%e.stops.length];
        e.path=detour({x:e.groundX,y:e.groundY},next);
        e.index=(e.index+1)%e.stops.length;
        if(!e.path.length)continue;
      }
      const p=e.path[0],dx=p.x-e.groundX,dy=p.y-e.groundY,d=Math.hypot(dx,dy);
      if(d<.001){e.path.shift();continue;}
      const moved=Math.min(budget,d);
      e.groundX+=dx/d*moved;e.groundY+=dy/d*moved;
      budget-=moved;direction=[dx/d*6,dy/d*6];
      if(moved+1e-6>=d){
        e.path.shift();
        if(e.id==='cat'&&!e.path.length&&clock>=e.nextCatRest){
          // Pause only at an authored route stop, not during a detour.
          e.catRestStart=clock;e.restUntil=clock+catPause;e.nextCatRest=e.restUntil+13;
          break;
        }
        if(e.character&&!e.path.length){
          e.restUntil=clock+1.05+(e.index%3)*.3;
          break;
        }
      }
    }
    if(direction)orient(e,...direction);
  }
  function offset(x,y,key) {
    const danger=actors.gryla;
    if(danger.frozen)return [0,0];
    const dx=x-danger.x,dy=y-danger.y,d=Math.hypot(dx,dy);
    let p=panics.get(key);
    if(p&&d>relaxDistance&&clock-p.start>=scareDuration){
      panics.delete(key);p=null;
    }
    if(!p&&d<scareDistance){
      const angle=Math.atan2(dy,dx),reach=29;
      let ox=0,oy=0;
      for(const a of [0,.48,-.48,.95,-.95,1.42,-1.42]){
        const u=Math.cos(angle+a)*reach,v=Math.sin(angle+a)*reach;
        if(clearLine(x,y,x+u,y+v)){ox=u;oy=v;break;}
      }
      p={start:clock,ox,oy};panics.set(key,p);
    }
    if(!p)return [0,0];
    const t=clock-p.start;
    const travel=t<.55?(t/.55)*(2-t/.55):
      t<1.6?1:Math.max(0,(scareDuration-t)/(scareDuration-1.6));
    return [p.ox*travel,p.oy*travel];
  }
  function paceFor(e,pace){
    if(typeof pace!=='function')return 1;
    const value=pace(e);
    return Number.isFinite(value)?Math.min(1,Math.max(.1,value)):1;
  }
  let guestsVisible=true;
  function chase(e,target,dt){
    if(!target){e.moving=false;return;}
    const from={x:e.groundX,y:e.groundY};
    if(!e.chaseGoal||Math.hypot(target.x-e.chaseGoal.x,target.y-e.chaseGoal.y)>7||clock>=e.replanAt){
      e.chaseGoal={x:target.x,y:target.y};e.replanAt=clock+.4;
      e.chasePath=detour(from,e.chaseGoal);
    }
    let budget=dt*76;
    while(budget>0&&e.chasePath.length){
      const p=e.chasePath[0],dx=p.x-e.groundX,dy=p.y-e.groundY,d=Math.hypot(dx,dy);
      if(d<.01){e.chasePath.shift();continue;}
      const amount=Math.min(d,budget);orient(e,dx/d*8,dy/d*8);
      e.groundX+=dx/d*amount;e.groundY+=dy/d*amount;budget-=amount;
      if(amount>=d)e.chasePath.shift();
    }
    e.x=e.groundX;e.y=e.groundY;const moved=Math.hypot(e.x-from.x,e.y-from.y);
    e.moving=moved>.001;e.step+=moved;
  }
  function update(dt,{player,inside=false,helperActive=false,pace,visitorsClosed=false,catScene=false,catTarget=null,mayorCalling=false}={}){
    if(!Number.isFinite(dt)||dt<0)return;
    clock+=dt;
    const next=player?.character==='gully'?(helperActive?null:'raven'):player?.character==='raven'?'gully':null;
    if(next!==patrolId){
      // Raven's active errand has its own rendered actor, not a second patrol.
      if(patrolId){delete actors[patrolId];panics.delete(patrolId);}
      patrolId=next;
      if(next)actors[next]=actor(next,patrolNames[next],patrolSpeed[next]);
    }
    guestsVisible=!visitorsClosed;
    for(const e of Object.values(actors)){
      if(e.frozen||e.kind==='winter-guest'&&!guestsVisible)continue;
      if(e.id==='cat'&&catScene){e.path=[];e.catRestStart=-Infinity;e.restUntil=0;chase(e,catTarget,dt);continue;}
      if(e.id==='cat'&&e.chaseGoal){delete e.chaseGoal;delete e.chasePath;}
      const beforeX=e.x,beforeY=e.y;
      const [ox,oy]=e.kind==='winter-guest'||e.id==='mayor'||e.character?
        offset(e.groundX,e.groundY,e.scareKey):[0,0];
      e.scared=Math.abs(ox)+Math.abs(oy)>.05;
      const p=panics.get(e.scareKey),settling=p&&clock-p.start<scareDuration;
      if(e.character&&settling)
        e.restUntil=Math.max(e.restUntil,p.start+scareDuration+.45);
      if(!settling&&e.speed&&clock>=e.restUntil)advance(e,dt*e.speed*paceFor(e,pace));
      e.x=e.groundX+ox;e.y=e.groundY+oy;
      const moved=Math.hypot(e.x-beforeX,e.y-beforeY);
      e.moving=moved>.001;e.step+=moved;
      if(e.scared||settling)orient(e,(e.x-beforeX)*20,(e.y-beforeY)*20);
      if(e.character&&!e.moving&&!inside&&player&&Math.hypot(player.x-e.x,player.y-e.y)<50)
        orient(e,player.x-e.x,player.y-e.y);
      e.phone=e.id==='mayor'&&(mayorCalling||!e.scared&&(clock+3)%13<9);
    }
  }
  function freezeGryla(){
    const e=actors.gryla;
    if(e.frozen)return false;
    e.frozen=true;e.moving=false;e.scared=false;panics.clear();
    return true;
  }
  function entities(){
    return [actors.gryla,actors.cat,actors.mayor,...(patrolId?[actors[patrolId]]:[]),...(guestsVisible?Object.values(actors).filter(e=>e.kind==='winter-guest'):[])];
  }
  function panicOffset(x,y,key=String(Math.round(x))+','+String(Math.round(y))){
    return offset(x,y,key);
  }

  // Original Grýla art: wool hood, silver braids, patched dress, ash staff
  // and a stitched sack. Author in physical pixel clusters, not canvas paths,
  // so a mobile-sized sprite retains its outline and key facial features.
  const gryTiles=new Map();
  const G={ink:'#201929',deep:'#332637',mul:'#563345',red:'#743e4c',rim:'#98565b',warm:'#b66b62',
    moss0:'#29343c',moss1:'#39494a',moss2:'#506257',moss3:'#71806b',moss4:'#9b9d7b',
    fur0:'#4d4a5b',fur1:'#777582',fur2:'#a0a3ad',fur3:'#d3d0c5',
    skin0:'#79504f',skin1:'#a46a5e',skin2:'#bd8b72',skin3:'#dfa890',skin4:'#eabf9b',
    leather0:'#50363a',leather1:'#795448',leather2:'#a37455',ochre0:'#59483e',
    ochre1:'#806049',ochre2:'#a57f5c',ochre3:'#c7a978',thread:'#ebc99a',
    sclera:'#f6dbab',pupil:'#2c1a29'};
  function rect(ctx,x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
  function gryTile(view,phase,blink){
    const tile=document.createElement('canvas');tile.width=56;tile.height=52;
    const p=tile.getContext('2d'), palette=G;
    const front=view==='down',back=view==='up',side=!front&&!back;
    const lift=[0,2,3,1,0,2,3,1],b=[0,-1,-1,0,0,-1,-1,0][phase];
    const y=n=>n+b;
    const box=(c,x,y,w,h)=>rect(p,x,y,w,h,palette[c]);
    function poly(c,...xy){
      for(let row=0;row<52;row++){
        const edges=[],cy=row+.5;
        for(let i=0,j=xy.length-2;i<xy.length;j=i,i+=2){
          const a=xy[j+1],d=xy[i+1];if((a>cy)===(d>cy))continue;
          edges.push(xy[j]+(cy-a)*(xy[i]-xy[j])/(d-a));
        }
        edges.sort((a,b)=>a-b);
        for(let i=0;i+1<edges.length;i+=2){
          const l=Math.ceil(edges[i]-.5),r=Math.ceil(edges[i+1]-.5);
          if(r>l)box(c,l,row,r-l,1);
        }
      }
    }
    // Each foot has its own offset and lift; one planted heel stays on y=49.
    function boot(x,k,behind){
      const j=(phase+k)%8,left=side?[0,2,4,2,0,-2,-4,-2][j]:[0,0,1,1,0,0,-1,-1][j];
      const xb=x+left, floor=49-lift[j];
      poly('ink',x-2,39,x+4,39,xb+4,floor-5,xb+6+(side?2:0),floor-3,xb+7+(side?2:0),floor-1,
        xb+6+(side?2:0),floor,xb-2,floor,xb-3,floor-2,xb-3,floor-6);
      poly(behind?'leather0':'leather1',x-1,40,x+2,40,xb+3,floor-5,xb+5+(side?2:0),floor-3,
        xb+6+(side?2:0),floor-2,xb-2,floor-2,xb-2,floor-6);
      box(behind?'ochre0':'leather2',xb,floor-5,3,1);
      box('deep',xb-1,floor-1,7+(side?2:0),1);
    }
    boot(side?26:22,4,true);boot(side?28:32,0,false);

    // A curved, heavy sack rides behind the shoulders; silhouette changes
    // with heading rather than mirroring front art into a back view.
    const sack=(dx)=>{
      const x=n=>n+dx;
      poly('ink',x(9),y(18),x(12),y(13),x(17),y(12),x(21),y(15),x(22),y(21),x(21),y(24),
        x(24),y(30),x(23),y(39),x(20),y(43),x(13),y(44),x(7),y(42),x(4),y(39),x(4),y(30),x(6),y(24));
      poly('ochre0',x(10),y(19),x(12),y(15),x(16),y(13),x(20),y(16),x(21),y(20),x(19),y(23),
        x(22),y(29),x(22),y(38),x(19),y(42),x(13),y(43),x(8),y(41),x(5),y(37),x(5),y(31),x(7),y(25));
      poly('ochre1',x(12),y(19),x(14),y(16),x(18),y(17),x(19),y(20),x(17),y(23),x(20),y(29),
        x(20),y(36),x(18),y(40),x(12),y(41),x(8),y(39),x(6),y(36),x(6),y(31),x(9),y(25));
      poly('ochre2',x(13),y(25),x(16),y(24),x(18),y(28),x(17),y(34),x(14),y(36),x(10),y(37),
        x(8),y(34),x(9),y(30));
      poly('ochre3',x(11),y(29),x(15),y(26),x(14),y(29),x(11),y(33),x(9),y(33));
      poly('ochre3',x(10),y(21),x(20),y(19),x(20),y(21),x(11),y(23));
      box('thread',x(15),y(20),3,1);box('thread',x(18),y(22),2,1);
      for(let j=0;j<4;j++)box('ochre3',x(18+(j>>1)),y(31+j*2),1,1);
      box('ochre0',x(12),y(39),4,1);
    };
    if(!back)sack(side?0:2);
    // Mossy wool skirt, split hem, old apron, two raking lines of folds.
    poly('ink',19,y(24),36,y(23),41,y(28),39,y(32),42,y(39),43,y(43),38,y(45),34,y(44),
      30,y(46),25,y(44),20,y(45),15,y(43),16,y(37),19,y(31),17,y(28));
    poly('moss0',20,y(25),35,y(24),39,y(28),37,y(32),41,y(39),41,y(43),38,y(44),33,y(43),
      30,y(45),25,y(43),20,y(44),16,y(42),18,y(37),20,y(31),18,y(28));
    poly('moss1',23,y(26),35,y(25),38,y(29),35,y(32),38,y(38),39,y(42),36,y(43),33,y(42),
      30,y(44),26,y(42),21,y(43),18,y(41),20,y(36),23,y(31));
    poly('moss2',24,y(30),27,y(31),26,y(36),24,y(41),20,y(42),22,y(35));
    poly('moss3',23,y(35),25,y(33),24,y(38),22,y(40),21,y(39));
    poly('moss2',34,y(31),36,y(34),37,y(40),35,y(41),34,y(38));
    if(!back){
      poly('ochre0',27,y(31),34,y(31),36,y(40),34,y(43),30,y(44),25,y(42));
      poly('ochre1',28,y(32),33,y(32),34,y(37),34,y(41),30,y(43),27,y(41));
      poly('ochre2',29,y(33),32,y(33),32,y(38),30,y(41),28,y(40));
      box('ochre3',29,y(34),1,4); box('moss0',31,y(40),3,1);box('thread',32,y(39),1,1);
    } else sack(10);
    // A crooked walking staff. The grounded end is separate from the arm.
    const s=side?42:back?15:43, sw=[-1,0,1,2,1,0,-1,-2][phase];
    poly('ink',s+sw,y(19),s+sw+2,y(17),s+sw+5,y(18),s+sw+6,y(20),s+sw+4,y(22),
      s+sw+3,y(21),s-1,48,s-3,49,s-4,48,s+1,y(21));
    poly('leather2',s+sw+1,y(19),s+sw+4,y(18),s+sw+5,y(20),s+sw+3,y(20),s-2,48,s-3,48);
    box('thread',s+sw+2,y(19),2,1);box('ochre0',s-2,45,1,2);
    // Shawl collar, sewn folds and handed grip.
    poly('ink',18,y(19),24,y(16),34,y(17),39,y(20),41,y(25),44,y(26),45,y(29),41,y(32),
      37,y(30),33,y(32),30,y(30),27,y(32),22,y(30),19,y(31),14,y(28),15,y(24));
    poly('mul',19,y(20),24,y(17),33,y(18),38,y(21),40,y(25),43,y(27),43,y(29),41,y(31),
      37,y(29),33,y(31),30,y(29),27,y(31),22,y(29),19,y(30),15,y(27),16,y(24));
    poly('red',19,y(21),24,y(19),32,y(19),37,y(21),37,y(24),33,y(26),30,y(29),26,y(28),
      22,y(27),17,y(27),17,y(24));
    poly('rim',18,y(23),23,y(20),29,y(20),34,y(21),36,y(24),32,y(24),28,y(26),25,y(25),21,y(25),17,y(26));
    poly('warm',19,y(23),23,y(21),26,y(21),23,y(23),19,y(24));
    box('deep',35,y(27),5,1);box('rim',39,y(27),2,1);box('rim',20,y(28),3,1);
    box('ochre3',31,y(26),2,2);box('thread',31,y(26),1,1);
    const handX=back?14:42+sw;
    box('ink',handX-1,y(26),5,4);box('skin1',handX,y(26),3,3);box('skin3',handX,y(26),2,1);
    box('skin0',handX+2,y(28),1,1);
    // Hood and hair frame the oversized, very readable troll face.
    if(side){
      poly('ink',17,y(15),18,y(9),22,y(5),28,y(4),34,y(5),38,y(8),39,y(12),42,y(14),
        44,y(17),43,y(19),40,y(20),39,y(22),34,y(24),30,y(22),27,y(25),23,y(24),20,y(26),17,y(22));
      poly('mul',18,y(15),20,y(9),24,y(6),29,y(5),34,y(6),37,y(9),37,y(12),32,y(14),29,y(18),
        27,y(23),23,y(23),20,y(25),18,y(21));
      poly('red',19,y(12),23,y(8),28,y(6),33,y(7),36,y(9),35,y(11),30,y(10),26,y(12),
        23,y(16),19,y(19));
      poly('rim',21,y(10),26,y(7),31,y(7),33,y(8),27,y(9),24,y(10),21,y(13));
      poly('skin0',29,y(11),34,y(10),37,y(11),39,y(14),42,y(15),43,y(17),42,y(18),39,y(18),
        38,y(20),39,y(21),36,y(23),32,y(22),30,y(20),28,y(18));
      poly('skin2',30,y(12),34,y(11),37,y(12),38,y(14),41,y(16),42,y(17),39,y(17),37,y(18),
        38,y(21),35,y(22),32,y(21),30,y(19),29,y(17));
      poly('skin3',32,y(12),35,y(11),37,y(12),37,y(14),40,y(16),36,y(16),35,y(17),32,y(15));
      box('skin4',39,y(16),3,1);box('skin1',34,y(17),3,2);
      box('skin0',34,y(20),4,1);box('sclera',35,y(21),1,1);
      box('fur0',33,y(13),5,1);box(blink?'fur0':'sclera',34,y(14),4,1);
      if(!blink)box('pupil',36,y(14),1,1);
      poly('fur0',24,y(12),28,y(10),31,y(10),31,y(12),28,y(14),28,y(18),26,y(22),23,y(23),
        22,y(20),23,y(16));
      poly('fur1',24,y(13),27,y(11),29,y(11),27,y(14),27,y(17),25,y(21),23,y(21),24,y(17));
      poly('fur2',25,y(13),28,y(12),27,y(14),26,y(16),25,y(20),24,y(19));
      box('fur3',25,y(15),1,1);box('thread',24,y(21),2,1);
    }else{
      poly('ink',18,y(15),18,y(10),22,y(6),27,y(4),33,y(4),38,y(6),41,y(10),41,y(15),43,y(18),
        41,y(22),38,y(25),34,y(25),31,y(23),27,y(24),23,y(25),19,y(24),16,y(20));
      poly('mul',19,y(15),19,y(10),23,y(7),28,y(5),33,y(5),37,y(7),40,y(11),40,y(15),42,y(18),
        40,y(21),37,y(24),34,y(24),30,y(22),26,y(24),22,y(24),18,y(22),17,y(20));
      poly('red',20,y(12),23,y(8),28,y(6),33,y(6),37,y(8),39,y(11),37,y(13),34,y(11),28,y(10),24,y(12),20,y(15));
      poly('rim',22,y(10),26,y(7),32,y(7),35,y(8),36,y(9),31,y(8),26,y(9),23,y(11),20,y(13));
      if(front){
        poly('skin0',25,y(11),32,y(10),36,y(12),38,y(16),38,y(20),35,y(22),30,y(24),
          26,y(22),23,y(20),22,y(17),23,y(14));
        poly('skin2',25,y(12),31,y(11),35,y(12),37,y(16),36,y(20),34,y(22),30,y(23),26,y(21),
          24,y(19),23,y(16));
        poly('skin3',26,y(12),31,y(11),35,y(13),35,y(15),32,y(15),30,y(16),27,y(15),24,y(16),24,y(14));
        poly('skin1',28,y(15),31,y(14),33,y(16),34,y(18),32,y(20),29,y(20),28,y(19));
        poly('skin3',30,y(15),31,y(15),33,y(18),32,y(19),29,y(19));
        box('skin4',30,y(18),2,1);
        box('fur0',24,y(14),4,1);box('fur0',33,y(14),4,1);
        box(blink?'fur0':'sclera',24,y(15),4,1);box(blink?'fur0':'sclera',33,y(15),4,1);
        if(!blink){box('pupil',26,y(15),1,1);box('pupil',34,y(15),1,1);}
        box('skin1',25,y(18),3,1);box('skin0',28,y(21),6,1);box('sclera',32,y(21),1,1);
      }else{
        poly('mul',27,y(10),34,y(10),38,y(14),38,y(19),35,y(23),28,y(24),24,y(20),24,y(15));
        poly('red',27,y(10),33,y(10),36,y(13),35,y(17),31,y(20),27,y(20),25,y(16));
        box('rim',30,y(12),1,5);box('warm',29,y(12),1,2);
      }
      for(const d of [0,15]){
        const x=v=>v+d;
        poly('fur0',x(20),y(13),x(23),y(12),x(25),y(13),x(24),y(17),x(25),y(20),x(24),y(23),
          x(22),y(25),x(19),y(24),x(20),y(21),x(18),y(18));
        poly('fur1',x(21),y(14),x(23),y(13),x(24),y(14),x(23),y(17),x(24),y(19),x(23),y(22),
          x(22),y(24),x(20),y(23),x(21),y(20),x(19),y(18));
        poly('fur2',x(21),y(15),x(23),y(14),x(22),y(17),x(23),y(19),x(22),y(22),x(21),y(21),x(20),y(18));
        box('fur3',x(21),y(16),1,2);box('thread',x(20),y(22),3,1);
      }
    }
    return tile;
  }
  function stride(e,n=5){return e.moving?Math.floor(e.step/n)%4:0;}
  function gryArt(ctx,e,reduced){
    const view=e.facing==='left'||e.facing==='right'?'side':e.facing==='up'?'up':'down';
    const phase=e.moving?Math.floor(e.step/3.45)%8:0;
    const blink=!reduced&&Math.floor(clock*6)%33===31;
    const key=view+'-'+phase+'-'+Number(blink);
    if(!gryTiles.has(key))gryTiles.set(key,gryTile(view,phase,blink));
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(gryTiles.get(key),-25,-43,49,46);
  }
  // Two original visitors, rather than color-filtered copies of the mayor.
  // Pixels are cached per heading/stride. Ground contact is pinned to y=37.
  const guestTiles=new Map(),guestInk='#232637';
  const guestPalettes=[
    {coat:['#154957','#226575','#378991','#70b6ac'],trim:['#6e462c','#bb813f','#efbc63'],
      skin:['#995f4f','#dca17b','#ffce9b'],hair:'#45302d',pants:['#324457','#536a80'],boots:['#42343d','#76584c']},
    {coat:['#573548','#794758','#a46773','#c8908f'],trim:['#493844','#95625b','#dfa584'],
      skin:['#774839','#a96c52','#dca57b'],hair:'#35252d',pants:['#352f46','#58506b'],boots:['#352c45','#68536d']}
  ];
  function guestTile(id,view,phase){
    const c=document.createElement('canvas');c.width=38;c.height=39;
    const p=c.getContext('2d'),pal=guestPalettes[id],side=view==='side',back=view==='up';
    const [dark,mid,light,shine]=pal.coat,[t0,t1,t2]=pal.trim,[s0,s1,s2]=pal.skin;
    const r=(color,x,y,w=1,h=1)=>rect(p,19+x,y,w,h,color);
    function shape(color,...v){
      const ys=v.filter((_,i)=>i%2);
      for(let y=Math.min(...ys);y<Math.max(...ys);y++){
        const edges=[],row=y+.5;
        for(let i=0,j=v.length-2;i<v.length;j=i,i+=2){
          const a=v[j+1],b=v[i+1];
          if((a>row)!==(b>row))edges.push(v[j]+(row-a)*(v[i]-v[j])/(b-a));
        }
        edges.sort((a,b)=>a-b);
        for(let i=0;i+1<edges.length;i+=2){
          const l=Math.ceil(edges[i]-.5),h=Math.ceil(edges[i+1]-.5);
          if(h>l)r(color,l,y,h-l);
        }
      }
    }
    const g=phase<0?[0,0,0,0,0]:[
      [0,0,0,1,0],[2,-2,0,1,-1],[3,-3,0,2,-1],[2,-2,1,0,0],
      [0,0,1,0,0],[-2,2,1,0,-1],[-3,3,2,0,-1],[-2,2,0,1,0]
    ][phase];
    const [near,far,liftNear,liftFar,bob]=g;
    const cuff=id===0?26:28,shoulder=id===0?17:18,bodyX=side?1:0;
    function foot(center,stride,lift,distant){
      const x=center+(side?stride:Math.round(stride/2)),sole=37-lift,tip=side?3:1;
      shape(guestInk,center-3,cuff-1,center+3,cuff-1,x+3,sole-5,x+tip+3,sole-3,
        x+tip+3,sole,x-3,sole,x-4,sole-2,x-3,sole-5);
      shape(pal.pants[distant?0:1],center-2,cuff,center+2,cuff,x+2,sole-5,x-2,sole-5);
      shape(pal.boots[distant?0:1],x-2,sole-6,x+2,sole-6,x+tip+2,sole-3,x+tip+2,sole-1,x-3,sole-1);
      r(guestInk,x-2,sole-1,tip+4);
      if(!distant)r(id===0?'#ad8b73':'#9f777a',x-1,sole-4,2);
    }
    foot(side?-1:-4,far,liftFar,true);
    foot(side?1:4,near,liftNear,false);
    const w=id===0?7:8,b=bodyX,top=shoulder+bob,bottom=cuff+bob,half=side?w-2:w;
    // No outstretched arms: the hands remain below the waist and swing
    // opposite their corresponding boot. One visitor carries a small tote.
    function arm(x,s,distant){
      const hand=x+(side?Math.round(-s*.66):0),y=bottom-(distant?2:1)+(side?0:Math.round(s*.44));
      shape(guestInk,x-2,top+1,x+2,top+1,hand+2,y,hand+1,y+2,hand-2,y+2,hand-3,y);
      shape(distant?dark:mid,x-1,top+2,x+1,top+2,hand+1,y,hand-2,y);
      r(distant?t0:t1,hand-1,y,2,1);
      return [hand,y];
    }
    arm(b-(side?3:half),far,true);
    shape(guestInk,b-half+1,top,b+half-1,top,b+half+1,top+4,b+half+1,bottom-1,
      b+half-1,bottom+2,b-half+1,bottom+2,b-half-1,bottom-1,b-half-1,top+4);
    shape(mid,b-half+2,top+1,b+half-2,top+1,b+half,top+4,b+half,bottom-1,
      b+half-2,bottom+1,b-half+2,bottom+1,b-half,bottom-1,b-half,top+4);
    shape(light,b-half+2,top+2,b+half-2,top+2,b+half-2,bottom-1,b-half+1,bottom-1,b-half+1,top+4);
    if(id===0){
      r(dark,b-half,bottom-3,half*2,2);
      r(shine,b-half+1,top+3,3,1);
      if(!side&&!back){r(dark,b,top+2,1,bottom-top-4);r(t2,b,top+3);r(t1,b,bottom-3,2);}
      r(mid,b+half-4,bottom-6,3,2);
    }else{
      for(let y=top+4;y<bottom;y+=3)r(mid,b-half+1,y,half*2-1);
      r(shine,b-half+2,top+3,4,1);
      if(!side&&!back)r(dark,b+1,top+2,1,bottom-top-1);
      if(back){
        shape(dark,-5,top,-4,top+4,0,top+6,4,top+4,5,top);
        r(mid,-3,top+2,5,2);
      }
    }
    const [hx,hy]=arm(b+(side?3:half),near,false);
    if(id===1&&!back){
      r(t0,hx,hy,1,4);r(t1,hx+2,hy+1,1,3);
      shape(guestInk,hx-2,hy+3,hx+4,hy+3,hx+5,hy+8,hx+4,hy+10,hx-2,hy+10,hx-3,hy+8);
      shape(t1,hx-1,hy+4,hx+3,hy+4,hx+4,hy+9,hx-2,hy+9);
      r(t2,hx-1,hy+5,4);
    }
    const q=bob, head=side?1:0;
    if(id===0){
      shape(guestInk,-5+head,8+q,-4+head,5+q,-2+head,4+q,-2+head,2+q,
        2+head,2+q,3+head,5+q,5+head,7+q,6+head,12+q,5+head,16+q,
        2+head,19+q,-3+head,19+q,-6+head,16+q,-6+head,11+q);
      r(t1,-1+head,3+q,3,2);r(t2,head,3+q);
      shape(t1,-5+head,10+q,-4+head,6+q,3+head,6+q,5+head,10+q,5+head,12+q,-5+head,12+q);
      r(t2,-3+head,7+q,5,1);r(t0,-5+head,11+q,10,1);
    }else{
      shape(guestInk,-6+head,9+q,-4+head,6+q,3+head,6+q,6+head,9+q,7+head,15+q,
        5+head,19+q,-5+head,19+q,-7+head,15+q);
      shape(mid,-5+head,9+q,-4+head,7+q,3+head,7+q,5+head,9+q,6+head,15+q,
        4+head,18+q,-4+head,18+q,-6+head,15+q);
      r(light,-3+head,8+q,5);r(shine,-4+head,9+q,2);
    }
    if(!back){
      shape(pal.hair,head-4,12+q,head+4,11+q,head+5,15+q,head+3,18+q,head-3,18+q,head-5,15+q);
      shape(s1,head-3,12+q,head+3,12+q,head+5,14+q,head+4,16+q,head+2,18+q,head-3,17+q,head-4,15+q);
      r(s2,head-2,13+q,side?5:4,1);
      r(s0,head+(side?3:-3),16+q,2,1);
      for(const dx of side?[2]:[-3,2]){
        r(guestInk,head+dx,13+q,2,3);
        r('#fff4cf',head+dx,13+q);
      }
      r(s2,head+(side?4:0),15+q,side?2:1);
      r(pal.hair,head+(side?2:-1),16+q,2);
      if(side){r(pal.hair,head-4,12+q,3,5);r(s2,head-3,14+q,2,2);}
      if(id===0){
        r('#f7df9c',head-4,9+q,9);
        r(t2,head-3,8+q,1,3);r(t2,head+2,8+q,1,3);
      }else{
        r('#fcaf8c',head-4,10+q,8);
        r(t2,head-2,9+q,2,3);
      }
    }else if(id===0){
      r(pal.hair,-4,12+q,8,4);r(s0,-2,16+q,4,2);
    }
    r(t0,head-5,17+q,10,3);r(t1,head-4,17+q,9,2);
    if(id===1){r(t1,head+(side?-5:2),19+q,3,4);r(t2,head+(side?-5:2),21+q,3);}
    return c;
  }
  const roamerSprites = (() => {
    const paths = {
      grylaFront: '../assets/park/roamers/gryla_front.png',
      grylaFrontW1: '../assets/park/roamers/gryla_front_walk1.png',
      grylaFrontW2: '../assets/park/roamers/gryla_front_walk2.png',
      grylaSide: '../assets/park/roamers/gryla_side.png',
      grylaSideW2: '../assets/park/roamers/gryla_side_walk2.png',
      mayorFront: '../assets/park/roamers/mayor_front.png',
      mayorFrontW1: '../assets/park/roamers/mayor_front_walk1.png',
      mayorFrontW2: '../assets/park/roamers/mayor_front_walk2.png',
      mayorPhone: '../assets/park/roamers/mayor_phone_side.png',
      mayorPhoneW2: '../assets/park/roamers/mayor_phone_walk2.png',
      catSide: '../assets/park/roamers/cat_side.png',
      catSideW2: '../assets/park/roamers/cat_side_walk2.png',
      catSit: '../assets/park/roamers/cat_sit.png',
      guestTeal: '../assets/park/roamers/guest_teal.png',
      guestTealW1: '../assets/park/roamers/guest_teal_walk1.png',
      guestTealW2: '../assets/park/roamers/guest_teal_walk2.png',
      guestPlum: '../assets/park/roamers/guest_plum.png',
      guestPlumW1: '../assets/park/roamers/guest_plum_walk1.png',
      guestPlumW2: '../assets/park/roamers/guest_plum_walk2.png'
    };
    const loaded = {};
    if (typeof Image !== 'function') return loaded;
    for (const [key, src] of Object.entries(paths)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      loaded[key] = img;
    }
    return loaded;
  })();

  function spriteReady(key) {
    const img = roamerSprites[key];
    return img && img.complete && img.naturalWidth > 0 ? img : null;
  }

  function pickWalkKey(moving, step, strideLen, cycle, idleKey) {
    if (!moving) return idleKey;
    const key = cycle[Math.floor(step / strideLen) % cycle.length];
    return spriteReady(key) ? key : idleKey;
  }

  function drawRoamerSprite(ctx, key, x, y, w, h, {flipX = false, moving = false, step = 0, bounce = 0.85, speed = 0.65, breathe = 0} = {}) {
    const img = spriteReady(key);
    if (!img) return false;
    ctx.save();
    if (flipX) ctx.scale(-1, 1);
    let bobY = 0, scaleY = 1, scaleX = 1;
    if (moving) {
      bobY = -Math.abs(Math.sin(step * speed)) * bounce;
    } else if (breathe > 0) {
      const pulse = Math.sin(clock * 2.4) * breathe;
      scaleY = 1 + pulse;
      scaleX = 1 - pulse * 0.5;
    }
    if (bobY) ctx.translate(0, bobY);
    if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, x, y, w, h);
    ctx.restore();
    return true;
  }

  function drawGuest(ctx,e){
    const isTeal=e.id==='guest-a';
    const base=isTeal?'guestTeal':'guestPlum';
    const key=pickWalkKey(e.moving,e.step,3.1,[base+'W1',base,base+'W2',base],base);
    const width=e.facing==='left'||e.facing==='right'?16:18.4;
    if(drawRoamerSprite(ctx,key,-width/2,-25.3,width,27.6,{
      flipX:e.facing==='left',moving:e.moving,step:e.step,bounce:0.75,speed:0.55
    }))return;
    const id=isTeal?0:1, side=e.facing==='left'||e.facing==='right';
    const view=side?'side':e.facing==='up'?'up':'down', phase=e.moving?Math.floor(e.step/3.15)%8:-1;
    const tileKey=id+'-'+view+'-'+phase;
    if(!guestTiles.has(tileKey))guestTiles.set(tileKey,guestTile(id,view,phase));
    if(e.facing==='left')ctx.scale(-1,1);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(guestTiles.get(tileKey),-15,-29,30,30);
  }
  function draw(ctx,e,{scale=1,elevation=1,reducedMotion=false,shadow,viewport}={}){
    const [x,y]=project(e.x,e.y);
    if(viewport&&(x<-54*scale||x>viewport.width+54*scale||y<-12*scale||y>viewport.height+54*scale))return;
    if(e.character){if(drawPatrol)drawPatrol(e);}
    else {
      const k=scale*(.8+.2*elevation);
      if(shadow)shadow(x,y,(e.id==='mayor'||e.kind==='winter-guest'?6:11)*k,Math.max(1,2.6*k),.26);
      ctx.save();ctx.translate(Math.round(x),Math.round(y));
      ctx.scale(e.id==='gryla'&&e.facing==='left'?-k:k,k);
      if(e.id==='gryla'){
        if(e.frozen)ctx.filter='grayscale(.8) sepia(.22) hue-rotate(164deg) saturate(1.65) brightness(1.28)';
        const isSide=e.facing==='left'||e.facing==='right';
        const walking=e.moving&&!e.frozen;
        const gryKey=isSide
          ? pickWalkKey(walking,e.step,4.6,['grylaSide','grylaSideW2'],'grylaSideW2')
          : pickWalkKey(walking,e.step,4.2,['grylaFrontW1','grylaFront','grylaFrontW2','grylaFront'],'grylaFront');
        if(!drawRoamerSprite(ctx,gryKey,-24,-44.3,48,46.5,{
          flipX:e.facing==='up',moving:walking,step:e.step,bounce:0.95,speed:0.46
        }))gryArt(ctx,e,reducedMotion||e.frozen);
        if(e.frozen){
          ctx.filter='none';
          [[-10,-34],[-3,-24],[7,-17],[11,-8],[-10,-7]].forEach(([x,y])=>{
            rect(ctx,x-1,y-1,5,3,'#6085ad');rect(ctx,x,y-2,2,5,'#c4eaff');
            rect(ctx,x-1,y,5,1,'#ebfaff');
          });
        }
      }
      else if(e.id==='cat'){
        const [pose,phase]=catPose(e,reducedMotion);
        const resting=pose==='sit'||pose==='settle'||pose==='groom'||pose==='rise';
        const catKey=pickWalkKey(e.moving,e.step,4.0,['catSide','catSideW2'],'catSideW2');
        // Keep the paws planted as the cat settles, washes its nose and gets up.
        const lift=pose==='settle'?2-phase:pose==='rise'?phase:0;
        const drawn=resting
          ? drawRoamerSprite(ctx,'catSit',-21,-33.5-lift,42,35+lift,{
              breathe:0
            })
          : drawRoamerSprite(ctx,catKey,-27,-34.8,54,36.3,{
              flipX:e.facing==='left',moving:e.moving,step:e.step,bounce:0.9,speed:0.62
            });
        if(drawn&&pose==='groom'&&phase>0&&phase<6){
          const reach=[0,1,2,2.6,1.8,.8][phase];
          ctx.fillStyle='#e48695';
          ctx.fillRect(-3.9,-19.6-reach,1.7,reach+0.5);
          ctx.fillRect(-3.6,-20-reach,1.1,0.7);
        }
        if(!drawn)globalThis.WinterCatArt.draw(ctx,0,0,e.facing,phase,pose);
      }else if(Number.isInteger(e.visitorId)){
        const headings={left:Math.PI,right:0,up:-Math.PI/2,down:Math.PI/2};
        drawVisitorArt(ctx,0,0,1,e.visitorId,headings[e.facing],e.moving?e.step*.26:0);
      }else if(e.kind==='winter-guest')drawGuest(ctx,e);
      else {
        const useSide=e.phone;
        const mayorKey=useSide
          ? pickWalkKey(e.moving,e.step,3.4,['mayorPhone','mayorPhoneW2'],'mayorPhoneW2')
          : pickWalkKey(e.moving,e.step,3.2,['mayorFrontW1','mayorFront','mayorFrontW2','mayorFront'],'mayorFront');
        if(!drawRoamerSprite(ctx,mayorKey,-9.5,-26.1,19,28.5,{
          flipX:e.facing==='left',moving:e.moving,step:e.step,bounce:0.75,speed:0.56
        }))globalThis.WinterMayorArt.draw(ctx,0,0,e.facing,stride(e,3.4),e.phone);
      }
      ctx.restore();
    }
    if(e.scared){
      const z=(e.id==='cat'?39:e.character?30:31)*scale;
      ctx.save();
      rect(ctx,x-4*scale,y-z-7*scale,8*scale,8*scale,'#303043');
      rect(ctx,x-3*scale,y-z-6*scale,6*scale,6*scale,'#ffc979');
      rect(ctx,x,y-z-5*scale,scale,3*scale,'#2e2834');
      rect(ctx,x,y-z-scale,scale,scale,'#2e2834');
      ctx.restore();
    }
  }
  reset();
  return {detour,reset,update,entities,panicOffset,draw,freezeGryla,patrol:()=>actors[patrolId]||null};
}
