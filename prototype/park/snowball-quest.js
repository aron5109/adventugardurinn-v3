// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
// © 2026 Aron Þór Guðmundsson — sjálfstætt snjóboltaverkefni.
const SNOWBALL_QUEST = (() => {
  const LEADER = 'snow-child-1';
  const LAUGH_SECONDS = 2.2;
  const PURSUIT_SECONDS = 22;
  const PUFF_SECONDS = 1.5;
  const REACH = 11;
  const point = o => o && Number.isFinite(o.x) && Number.isFinite(o.y);

  function create() {
    let phase, elapsed, puffAt;
    function enter(next) { phase = next; elapsed = 0; }
    function reset() { enter('waiting'); puffAt = null; }
    function report() {
      if (phase !== 'waiting') return false;
      enter('leader'); return true;
    }
    function askLeader() {
      if (phase !== 'leader') return false;
      enter('laughing'); return true;
    }
    function askCat() {
      if (phase !== 'cat') return false;
      enter('pursuit'); return true;
    }
    function update(dt, {cat = null, kids = [], enabled = true} = {}) {
      if (!enabled || !Number.isFinite(dt) || dt <= 0) return [];
      elapsed += dt;
      if (phase === 'laughing' && elapsed >= LAUGH_SECONDS) {
        enter('cat'); return ['seek-cat'];
      }
      if (phase === 'pursuit') {
        const child = kids.find(k => k.id === LEADER);
        if (point(cat) && point(child) && Math.hypot(cat.x-child.x, cat.y-child.y) <= REACH) {
          puffAt = {x:child.x,y:child.y};
          enter('puff'); return ['puff'];
        }
        if (elapsed >= PURSUIT_SECONDS) {
          enter('cat'); return ['retry'];
        }
      }
      if (phase === 'puff' && elapsed >= PUFF_SECONDS) {
        enter('done'); puffAt = null; return ['complete'];
      }
      return [];
    }
    reset();
    return {reset, report, askLeader, askCat, update,
      get phase() {return phase;},
      get target() {return LEADER;},
      get active() {return phase !== 'waiting' && phase !== 'done';},
      get laughing() {return phase === 'laughing';},
      get followCat() {return phase === 'pursuit' || phase === 'puff';},
      get hideTarget() {return phase === 'puff' || phase === 'done';},
      get stopThrowing() {return phase === 'pursuit' || phase === 'puff' || phase === 'done';},
      get puff() {return puffAt ? {...puffAt,progress: Math.min(1, elapsed / PUFF_SECONDS)} : null;}
    };
  }
  return Object.freeze({create});
})();
