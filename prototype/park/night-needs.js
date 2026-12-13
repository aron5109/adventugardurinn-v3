// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson — leikþarfir á virkum leiktíma.
const NIGHT_NEEDS = (() => {
  const clamp = n => Math.max(0, Math.min(100, n));
  const initial = () => ({hunger: 20, thirst: 25, stress: 10});
  const food = {gully: 'sykurpúðar', raven: 'pylsa'};
  const drink = {gully: 'heitt kakó', raven: 'kaffi'};
  function tick(model, dt, {moving=false, trouble=0, byFire=false}={}) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    model.hunger=clamp(model.hunger+dt*(moving?.34:.19));
    model.thirst=clamp(model.thirst+dt*(moving?.56:.28));
    model.stress=clamp(model.stress+dt*(trouble>0?Math.min(2,trouble)*.58:byFire?-1.7:moving?-.12:-.32));
  }
  function satisfy(model, kind, character) {
    if (kind==='drink') {
      if(model.thirst<8)return null;
      model.thirst=clamp(model.thirst-48);model.stress=clamp(model.stress-8);return drink[character];
    }
    if (kind==='marshmallows' && character==='gully') {
      if(model.hunger<8)return null;
      model.hunger=clamp(model.hunger-26);model.stress=clamp(model.stress-6);return food.gully;
    }
    if (kind==='hotdog') {
      model.hunger=clamp(model.hunger-46);return food.raven;
    }
    return null;
  }
  const names=['hunger','thirst','stress'];
  const readout=Object.freeze({
    hunger:{label:'Hungur',warning:'Fáðu þér eitthvað að borða.',critical:'þarf að borða!',pace:.95},
    thirst:{label:'Þorsti',warning:'Fáðu þér eitthvað að drekka.',critical:'þarf að drekka!',pace:.92},
    stress:{label:'Stress',warning:'Taktu þér smá pásu.',critical:'þarf að ná ró!',pace:.98}
  });
  function createFeedback(){
    const levels={hunger:0,thirst:0,stress:0};
    const reset=()=>{for(const id of names)levels[id]=0;};
    function update(model){
      const entered=[];
      for(const id of names){
        const value=model[id], previous=levels[id];
        // Hysteresis: do not repeat warnings when a value oscillates near a threshold.
        const level=value>=100||(previous===2&&value>=97)?2:value>=90||(previous>0&&value>=86)?1:0;
        levels[id]=level;
        if(level>previous)entered.push({id,level});
      }
      return entered;
    }
    const critical=()=>names.filter(id=>levels[id]===2);
    const pace=()=>Math.max(.88,critical().reduce((value,id)=>value*readout[id].pace,1));
    return {levels,reset,update,critical,pace};
  }
  return {initial, tick, satisfy, drink,createFeedback,readout,names};
})();
