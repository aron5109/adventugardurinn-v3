#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// Run the actual incident controller against the park's actual collision code.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const park = read('prototype/park/gardur.js');
function extractFunction(name) {
  const start = park.indexOf('function ' + name + '(');
  assert.ok(start !== -1, `Park function ${name} must be found`);
  const body = park.indexOf('{', start);
  let depth = 1;
  for (let end = body + 1; end < park.length; end++) {
    if (park[end] === '{') depth++;
    else if (park[end] === '}') depth--;
    if (depth === 0) return park.slice(start, end + 1);
  }
  assert.fail(`Park function ${name} has no closing brace`);
}
// Extract only these pure functions; UI code may follow them in the main file.
const collision = ['inside', 'createWalkGrid', 'canWalk'].map(extractFunction).join('\n')+'\nconst walkGrid=createWalkGrid();';
// The deer incident is idle in these independent park route checks.
const context = vm.createContext({ winterDeer: null });
vm.runInContext(read('prototype/park/world.js') + '\n' + read('prototype/park/camera.js') + '\n'
  + read('prototype/park/hotdog.js') + '\n' + read('prototype/park/night-characters.js') + '\nconst blocked = PLACES.filter(place => place.foot);\n'
  + collision + '\n' + read('prototype/park/incident.js'), context);
const { createToiletIncident, config, canWalk, spawn } = vm.runInContext(
  '({ createToiletIncident, config: TOILET_TASK, canWalk, spawn: WORLD.spawn })', context);
const incident = createToiletIncident({ canWalk });
const gully = { ...config.target, character: 'gully' };
const snapshot = () => JSON.parse(JSON.stringify({ phase: incident.phase, elapsed: incident.elapsed, npc: incident.npc }));
const results = [];
function check(name, task) {
  task();
  results.push({ name, status: 'PASS' });
  console.log('PASS ' + name);
}

let routeLength = 0;
check('Authored route and door are walkable, sampled at no more than one map unit', () => {
  assert.ok(canWalk(config.target.x, config.target.y));
  assert.ok(canWalk(config.workPosition.x, config.workPosition.y));
  assert.ok(Math.hypot(config.workPosition.x - config.target.x, config.workPosition.y - config.target.y) >= 20,
    'Raven works beside the door rather than on Gully\'s interaction point');
  for (let i = 1; i < config.route.length; i++) {
    const a = config.route[i - 1], b = config.route[i];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    routeLength += length;
    const samples = Math.ceil(length);
    for (let step = 0; step <= samples; step++) {
      const x = a.x + (b.x - a.x) * step / samples;
      const y = a.y + (b.y - a.y) * step / samples;
      assert.ok(canWalk(x, y), `Blocked route segment ${i} at ${x}, ${y}`);
    }
  }
});

check('Only Gully at the accessible door can start one call', () => {
  incident.reset('raven');
  assert.equal(incident.phase, 'inactive');
  assert.equal(incident.beginCall(gully), false);
  incident.reset('gully');
  assert.equal(incident.beginCall({ ...spawn, character: 'gully' }), false);
  assert.equal(incident.beginCall({ ...config.target, character: 'raven' }), false);
  assert.equal(incident.beginCall({ x: 1437, y: 1480, character: 'gully' }), false, 'No interaction through toilet wall');
  assert.equal(incident.beginCall({ x: 1408, y: 1496, character: 'gully' }), false, 'Approach the front door, not the side wall');
  assert.equal(incident.beginCall(gully), true);
  assert.equal(incident.beginCall(gully), false);
  assert.equal(incident.npc, null);
});

check('All three phone actions run before a single Raven is dispatched', () => {
  assert.equal(incident.phoneFrame().animation, 'phone_draw');
  incident.update(.6);
  assert.equal(incident.phoneFrame().animation, 'phone_talk');
  incident.update(2.4);
  assert.equal(incident.phoneFrame().animation, 'phone_pocket');
  const events = incident.update(.6);
  assert.equal(events.map(event => event.type).join(','), 'dispatched');
  assert.equal(incident.phase, 'enroute');
  assert.ok(incident.npc);
  assert.equal(incident.phoneFrame(), null);
  assert.equal(incident.beginCall(gully), false);
});

check('Zero, negative and non-finite time do not advance the task', () => {
  const before = snapshot();
  for (const dt of [0, -10, NaN, Infinity]) assert.equal(incident.update(dt).length, 0);
  assert.deepEqual(snapshot(), before);
});

check('Raven walks the whole route with cart, then works once with bucket', () => {
  const events = [];
  for (let i = 0; incident.phase === 'enroute' && i < 1000; i++) {
    assert.equal(incident.npc.animation, 'cart_pull');
    events.push(...incident.update(.02));
    assert.ok(canWalk(incident.npc.x, incident.npc.y));
  }
  assert.equal(incident.phase, 'working');
  assert.equal(events.map(event => event.type).join(','), 'working');
  assert.equal(incident.npc.x, config.workPosition.x);
  assert.equal(incident.npc.y, config.workPosition.y);
  assert.ok(Math.abs(incident.npc.step - routeLength) < 1e-6);
  assert.equal(incident.npc.animation, 'bucket_lift');
  assert.equal(incident.npc.moving, false);
  incident.update(2);
  assert.equal(incident.npc.animation, 'bucket_carry');
  incident.update(2);
  assert.equal(incident.npc.animation, 'bucket_pour');
});

check('Completion is emitted exactly once and cannot be called again', () => {
  assert.equal(incident.update(4).map(event => event.type).join(','), 'complete');
  assert.equal(incident.phase, 'complete');
  assert.equal(incident.npc.animation, 'happy');
  assert.equal(incident.update(100).length, 0);
  assert.equal(incident.beginCall(gully), false);
});

check('Restart clears an active or completed task and switching to Raven removes the NPC', () => {
  for (const advance of [0, 1, 5, 15, 40]) {
    incident.reset('gully');
    assert.equal(incident.npc, null);
    assert.equal(incident.elapsed, 0);
    assert.equal(incident.phase, 'reported');
    assert.equal(incident.beginCall(gully), true);
    incident.update(advance);
    incident.reset('raven');
    assert.equal(incident.phase, 'inactive');
    assert.equal(incident.npc, null);
    assert.equal(incident.phoneFrame(), null);
    assert.equal(incident.update(100).length, 0);
  }
});

check('Large and small updates produce the same completion order and elapsed time', () => {
  const totalTime = config.callDuration + routeLength / config.speed + config.workDuration + 1;
  const large = createToiletIncident({ canWalk });
  large.reset('gully');
  large.beginCall(gully);
  assert.equal(large.update(totalTime).map(event => event.type).join(','), 'dispatched,working,complete');
  incident.reset('gully');
  incident.beginCall(gully);
  const events = [];
  let remaining = totalTime;
  while (remaining > 0) {
    const dt = Math.min(remaining, .017);
    events.push(...incident.update(dt));
    remaining -= dt;
  }
  assert.equal(events.map(event => event.type).join(','), 'dispatched,working,complete');
  assert.equal(incident.phase, large.phase);
  assert.ok(Math.abs(incident.elapsed - large.elapsed) < 1e-6);
  assert.ok(Math.abs(incident.npc.step - large.npc.step) < 1e-6);
});

console.log(JSON.stringify({ passed: results.length, failed: 0, routeLength,
  travelSeconds: routeLength / config.speed, results }, null, 2));
