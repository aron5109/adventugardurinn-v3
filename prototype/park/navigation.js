// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// A sparse visibility graph around long walls. Endpoints use walkable
// approaches instead of a building's centre. Short detours around small
// scenery reuse the pathfinder the park's residents use.
function createGuideRoute(walk,localRoute) {
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const nodes=[
    [1327,1256],[1498,1174],[1640,1440],[1460,1532],[1413,1468],[1450,1172],[1509,1073],[1300,1420],
    [1036,854],[1228,854],[1228,1016],[1036,1016],[1214,938],
    [864,416],[995,363],[1120,470],[1027,601],[890,562],
    [735,244],[780,233],[828,229],[810,291],[899,296],[936,230],[788,458],[625,465],[718,624],
    [595,566],[705,540],[758,555],[688,485],[673,521],[672,530],[700,522],[855,584],[839,537],[740,478]
  ].map(([x,y])=>({x,y})).filter(p=>walk(p.x,p.y));
  const edges=new Map();
  let cache=null;
  function clear(a,b,range=Infinity){
    const n=Math.ceil(dist(a,b)/1.5);
    for(let i=1;i<n&&i*1.5<=range;i++){
      if(!walk(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
    }
    return true;
  }
  function approach(from,goal){
    if(walk(goal.x,goal.y))return {x:goal.x,y:goal.y};
    const theta=Math.atan2(from.y-goal.y,from.x-goal.x);
    for(let r=4;r<32;r+=3)for(let k=0;k<16;k++){
      const angle=theta+Math.ceil(k/2)*(k%2?-1:1)*Math.PI/8;
      const x=goal.x+Math.cos(angle)*r,y=goal.y+Math.sin(angle)*r;
      if(walk(x,y))return {x,y};
    }
    return goal;
  }
  function route(start,target){
    const goal=approach(start,target);
    if(clear(start,goal))return [goal];
    // A* over the corners. Cache only connections between fixed corners.
    const all=[...nodes,start,goal],end=all.length-1;
    const parent=[],cost=[],open=new Set([end-1]);cost[end-1]=0;
    while(open.size){
      let i,best=Infinity;
      for(const k of open){
        const estimate=cost[k]+dist(all[k],goal);
        if(estimate<best){i=k;best=estimate;}
      }
      if(i===end){
        const result=[];
        for(let n=end;n!==end-1;n=parent[n])result.unshift(all[n]);
        return result;
      }
      open.delete(i);
      for(let j=0;j<=end;j++){
        if(i===j||j===end-1)continue;
        const d=cost[i]+dist(all[i],all[j]);
        if(d>=(cost[j]??Infinity))continue;
        const key=Math.min(i,j)*100+Math.max(i,j);
        const fixed=i<nodes.length&&j<nodes.length;
        let ok=fixed?edges.get(key):undefined;
        if(ok===undefined){
          ok=clear(all[i],all[j]);
          if(fixed)edges.set(key,ok);
        }
        if(!ok)continue;
        cost[j]=d;parent[j]=i;open.add(j);
      }
    }
    return localRoute(start,goal);
  }
  // A line skimming a fence may be clear in world coordinates but
  // impossible to follow with the eight pad directions. Check the next
  // stride and show the player a real turn before the corner. The player
  // keeps full control. This never changes the actor or collision bounds.
  const step=Math.PI/4;
  const strides=Array.from({length:8},(_,i)=>({
    x:Math.cos(i*step-rotationRadians),y:Math.sin(i*step-rotationRadians)
  }));
  function steering(start,points){
    if(!points.length)return points;
    const aim=points[0],dx=aim.x-start.x,dy=aim.y-start.y;
    if(Math.hypot(dx,dy)<4)return points;
    const dir=Math.round((Math.atan2(dy,dx)+rotationRadians)/step);
    function stride(turn,length){
      const v=strides[(dir+turn+16)%8];
      return {x:start.x+v.x*length,y:start.y+v.y*length};
    }
    function open(p){return walk(p.x,p.y)&&clear(start,p);}
    const direct=stride(0,Math.min(18,Math.hypot(dx,dy)));
    if(open(direct)&&clear(direct,aim))return points;
    for(const angle of [1,2]){
      let best=null;
      for(const sign of [-1,1]){
        const via=stride(sign*angle,18);
        if(open(via)&&clear(via,aim)&&(!best||dist(via,aim)<dist(best,aim)))best=via;
      }
      if(best)return [{...best,turn:true},...points];
    }
    return points;
  }
  function path(start,goal,id,closed){
    if(cache&&cache.closed!==closed){edges.clear();cache=null;}
    // An eight-way turn can cut into the rounded corner of a hut even
    // before the usual 32-unit refresh. Recheck the walking lane locally.
    const blocked=cache?.points.length&&dist(start,cache.checked)>1.5&&
      !clear(start,cache.points[0],35);
    if(blocked||!cache||cache.id!==id||dist(goal,cache.goal)>12||dist(start,cache.start)>32){
      cache={checked:{x:start.x,y:start.y},start:{x:start.x,y:start.y},goal:{x:goal.x,y:goal.y},id,closed,points:route(start,goal)};
    }
    if(dist(start,cache.checked)>1.5)cache.checked={x:start.x,y:start.y};
    // A stationary player gets exactly the same guidance each frame.
    if(cache.hintX===start.x&&cache.hintY===start.y)return cache.hint;
    const points=cache.points;
    while(points.length>1&&dist(start,points[0])<18&&clear(start,points[1]))points.shift();
    cache.hintX=start.x;cache.hintY=start.y;
    cache.hint=steering(start,points);
    return cache.hint;
  }
  return {path,clear,reset(){cache=null;edges.clear();}};
}

// Give each numbered place a reachable approach on the park's walking
// layer. The rink, the reindeer pen and the two rooms have real entrances.
function placeApproach(place){
  switch(place.id){
    case 6:return {x:1340,y:1250};
    case 7:case 12:return place;
    case 10:return NIGHT_KAMAR.door;
    case 13:return {x:deerGate.x+16,y:deerGate.y};
    case 16:return HOTDOG_SHOP.door;
    default:return {x:place.x,y:place.y-12};
  }
}
function createMapPins(){
  let selected=null;
  const markers=[];
  const map=$('#mini'),cancel=$('#cancel-pin'),list=$('#place-list');
  function label(){
    const node=$('#tracked-task-label');
    const name=selected?selected.place.name:taskNames[trackedTask];
    node.hidden=!name;
    node.dataset.compact=name?'➤  '+name:'';
    node.textContent=name?(selected?'Leið: '+selected.place.id+' · ':'Valið verkefni: ')+name:'';
    $('#task-guide-status').textContent=name?'Leiðsögn virk: '+name+'.':'Leiðsögn lokið.';
    cancel.hidden=!selected;
  }
  function clear(){
    if(!selected)return;
    selected=null;label();guidance.reset();
  }
  function choose(place){
    if(!active||!$('#map-dialog').open)return;
    if(selected?.place===place)clear();
    else{
      selected={id:'pin-'+place.id,placeId:place.id,place,point:placeApproach(place),description:place.id+' · '+place.name};
      guidance.reset();label();
    }
    $('#map-dialog').close();
  }
  function arrive(){
    if(!selected)return;
    const {place,point}=selected;
    const radius=place.id===16?HOTDOG_SHOP.approachRadius:place.id===10?NIGHT_KAMAR.approachRadius:12;
    if(Math.hypot(point.x-player.x,point.y-player.y)>radius)return;
    if(place.id===16&&!hotdogShop.inside&&!hotdogShop.nearDoor(player))return;
    if(place.id===10&&!kamar.inside&&!kamar.nearDoor(player))return;
    clear();
    if(!reports.visible)announceNight('Staður '+place.id+' · '+place.name,'hint');
  }
  for(const place of PLACES){
    const row=document.createElement('li'),button=document.createElement('button');
    button.type='button';button.textContent=place.name;
    button.title='Vísa leiðina · '+place.name;
    button.addEventListener('click',()=>choose(place));
    row.append(button);list.append(row);
  }
  cancel.addEventListener('click',()=>{clear();$('#map-dialog').close();});
  map.addEventListener('click',event=>{
    const bounds=map.getBoundingClientRect();
    const dist=p=>Math.hypot(bounds.left+p.x*bounds.width/map.width-event.clientX,
      bounds.top+p.y*bounds.height/map.height-event.clientY);
    const nearest=markers.slice().sort((a,b)=>dist(a)-dist(b))[0];
    if(nearest&&dist(nearest)<=18)choose(nearest.place);
  });
  return {clear,arrive,label,markers,get selected(){return selected;}};
}
