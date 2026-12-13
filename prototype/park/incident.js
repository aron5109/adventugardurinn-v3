// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// One authored errand. All timing advances with the game's unpaused delta time.
const TOILET_TASK = Object.freeze({
  id: 'rink_toilet',
  target: Object.freeze({ x: 1437, y: 1468 }),
  // Raven works beside the door, leaving Gully's interaction point visible.
  workPosition: Object.freeze({ x: 1414, y: 1470 }),
  interactionRadius: 34,
  speed: 67 * 4 / 3,
  phoneDrawDuration: .6,
  phoneTalkDuration: 2.4,
  phonePocketDuration: .6,
  callDuration: 3.6,
  workDuration: 8,
  // Service point by the light arches, then around the west side of the rink.
  // The route is sampled against the actual park collision code in the tests.
  route: Object.freeze([
    [885, 795], [1080, 1175], [1190, 1330],
    [1280, 1455], [1397, 1468], [1414, 1470]
  ].map(([x, y]) => Object.freeze({ x, y })))
});

function createToiletIncident({ canWalk }) {
  let phase = 'inactive', elapsed = 0, npc = null, routeIndex = 1;

  function reset(character = 'gully') {
    phase = character === 'gully' ? 'reported' : 'inactive';
    elapsed = 0;
    npc = null;
    routeIndex = 1;
  }

  function near(player) {
    if (phase === 'inactive' || player.character !== 'gully') return false;
    if (player.y > TOILET_TASK.target.y + 8) return false;
    const dx = TOILET_TASK.target.x - player.x;
    const dy = TOILET_TASK.target.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (!Number.isFinite(distance) || distance > TOILET_TASK.interactionRadius) return false;
    // Being close behind the wall must not enable the door interaction.
    const steps = Math.max(1, Math.ceil(distance / 2));
    for (let i = 0; i <= steps; i++) {
      if (!canWalk(player.x + dx * i / steps, player.y + dy * i / steps)) return false;
    }
    return true;
  }

  function beginCall(player) {
    if (phase !== 'reported' || !near(player)) return false;
    phase = 'calling';
    elapsed = 0;
    return true;
  }

  function phoneFrame() {
    if (phase !== 'calling') return null;
    if (elapsed < TOILET_TASK.phoneDrawDuration) {
      return { animation: 'phone_draw', frame: Math.min(3, Math.floor(elapsed / .15)) };
    }
    const pocketStart = TOILET_TASK.phoneDrawDuration + TOILET_TASK.phoneTalkDuration;
    if (elapsed < pocketStart) {
      return { animation: 'phone_talk', frame: Math.floor((elapsed - TOILET_TASK.phoneDrawDuration) / .24) % 4 };
    }
    return { animation: 'phone_pocket', frame: Math.min(3, Math.floor((elapsed - pocketStart) / .15)) };
  }

  function updatePose() {
    if (!npc) return;
    npc.moving = phase === 'enroute';
    if (phase === 'enroute') {
      npc.animation = 'cart_pull';
      npc.frame = Math.floor(npc.step / 3.2) % 4;
    } else if (phase === 'working') {
      npc.animation = elapsed < 2 ? 'bucket_lift' : elapsed < 4 ? 'bucket_carry' : 'bucket_pour';
      npc.frame = elapsed < 2 ? Math.min(3, Math.floor(elapsed / .5)) : Math.floor(elapsed / .25) % 4;
    } else if (phase === 'complete') {
      npc.animation = 'happy';
      npc.frame = Math.floor(elapsed / .25) % 4;
    }
  }

  function update(dt) {
    const events = [];
    if (!Number.isFinite(dt) || dt <= 0 || phase === 'inactive' || phase === 'reported') return events;
    let remaining = dt;
    // Consume the exact remainder at phase boundaries, including a large test step.
    while (remaining > 0) {
      if (phase === 'calling') {
        const used = Math.min(remaining, Math.max(0, TOILET_TASK.callDuration - elapsed));
        elapsed += used;
        remaining -= used;
        if (elapsed + 1e-9 < TOILET_TASK.callDuration) break;
        phase = 'enroute';
        elapsed = 0;
        npc = { ...TOILET_TASK.route[0], step: 0, moving: true,
          animation: 'cart_pull', frame: 0, dx: 0, dy: 0 };
        events.push({ type: 'dispatched' });
      } else if (phase === 'enroute') {
        const waypoint = TOILET_TASK.route[routeIndex];
        const dx = waypoint.x - npc.x, dy = waypoint.y - npc.y;
        const distance = Math.hypot(dx, dy);
        const used = Math.min(remaining, distance / TOILET_TASK.speed);
        const travelled = Math.min(distance, used * TOILET_TASK.speed);
        if (distance > 0) {
          npc.dx = dx / distance;
          npc.dy = dy / distance;
          npc.x += npc.dx * travelled;
          npc.y += npc.dy * travelled;
        }
        npc.step += travelled;
        elapsed += used;
        remaining -= used;
        if (distance - travelled > 1e-7) break;
        npc.x = waypoint.x;
        npc.y = waypoint.y;
        routeIndex++;
        if (routeIndex === TOILET_TASK.route.length) {
          phase = 'working';
          elapsed = 0;
          events.push({ type: 'working' });
        }
      } else if (phase === 'working') {
        const used = Math.min(remaining, Math.max(0, TOILET_TASK.workDuration - elapsed));
        elapsed += used;
        remaining -= used;
        if (elapsed + 1e-9 < TOILET_TASK.workDuration) break;
        phase = 'complete';
        elapsed = 0;
        events.push({ type: 'complete' });
      } else {
        elapsed += remaining;
        remaining = 0;
      }
    }
    updatePose();
    return events;
  }

  return {
    get phase() { return phase; },
    get elapsed() { return elapsed; },
    get npc() { return npc; },
    reset, near, beginCall, update, phoneFrame
  };
}
