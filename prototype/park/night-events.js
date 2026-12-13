// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson — sjálfstæð leikjaatvik.
const NIGHT_EVENTS = (() => {
  const timing = Object.freeze({faultAt: 17, fireAfter: 32, flagAt: 32, hoistDuration: 2.6});
  function create() {
    let elapsed, tree, faultTime, flag, lift;
    function reset(){elapsed=0;tree='normal';faultTime=0;flag='raised';lift=0;}
    reset();
    function tick(dt, request) {
      if(!Number.isFinite(dt)||dt<=0)return [];
      const before=elapsed, events=[];elapsed+=dt;
      if(before<timing.faultAt&&elapsed>=timing.faultAt){
        const start=()=>{tree='sparks';faultTime=request?elapsed:timing.faultAt;return true;};
        if(request)request('tree',start);
        else {start();events.push('tree-fault');}
      }
      if(tree==='sparks'&&elapsed-faultTime>=timing.fireAfter){tree='fire';events.push('tree-fire');}
      if(before<timing.flagAt&&elapsed>=timing.flagAt){
        const start=()=>{flag='down';return true;};
        if(request)request('flag',start);
        else {start();events.push('flag-down');}
      }
      if(flag==='hoisting'){
        lift=Math.min(1,lift+dt/timing.hoistDuration);
        if(lift>=1){flag='restored';events.push('flag-raised');}
      }
      return events;
    }
    function fixTree(){
      if(tree!=='sparks'&&tree!=='fire')return null;
      const was=tree;tree='fixed';return was;
    }
    function hoistFlag(){
      if(flag!=='down')return false;
      flag='hoisting';lift=0;return true;
    }
    return {reset,tick,fixTree,hoistFlag,get tree(){return tree;},get flag(){return flag;},get lift(){return lift;},
      get pressure(){return Number(tree==='sparks'||tree==='fire')+Number(flag==='down'||flag==='hoisting');}};
  }
  return Object.freeze({create,timing});
})();
