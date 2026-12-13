// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// A sparse visibility graph around long walls. Endpoints use walkable
// approaches instead of a building's centre. Short detours around small
// scenery reuse the pathfinder the park's residents use.
function createGuideRoute(walk,localRoute) {
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const nodes=[
    [1327,1256],[1498,1174],[1640,1440],[1460,1532],[1413,1468],[1300,1420],
    [1036,854],[1228,854],[1228,1016],[1036,1016],[1214,938],
    [864,416],[995,363],[1120,470],[1027,601],[890,562],
    [735,244],[810,291],[899,296],[936,230],[788,458],[625,465],[718,624],
    [595,566],[705,540],[758,555],[688,485],[855,584],[740,478]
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
    const points=cache.points;
    while(points.length>1&&dist(start,points[0])<18&&clear(start,points[1]))points.shift();
    return points;
  }
  return {path,clear,reset(){cache=null;edges.clear();}};
}
