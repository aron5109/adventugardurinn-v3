#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// Exercise the real shop controller against the real park collision map.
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
// The deer incident is idle in these independent park route checks.
const context = vm.createContext({ winterDeer: null });
vm.runInContext(read('prototype/park/world.js') + '\n' + read('prototype/park/camera.js') + '\n'
  + read('prototype/park/hotdog.js') + '\n' + read('prototype/park/night-characters.js') + '\nconst blocked = PLACES.filter(place => place.foot);\n'
  + ['inside', 'createWalkGrid', 'canWalk'].map(extractFunction).join('\n')+'\nconst walkGrid=createWalkGrid();', context);
const { createHotdogShop, config, canWalk, spawn, rotation } = vm.runInContext(
  '({ createHotdogShop, config: HOTDOG_SHOP, canWalk, spawn: WORLD.spawn, rotation: rotationRadians })', context);
const shop = createHotdogShop({ canWalk, rotation });
const player = { ...config.door, character: 'gully', energy: 20 };
const results = [];
const json = value => JSON.parse(JSON.stringify(value));
const snapshot = () => json({ inside: shop.inside, wallet: shop.wallet, eating: shop.eating,
  elapsed: shop.eatingElapsed, position: shop.position, receipt: shop.receipt, player });
function check(name, task) {
  task();
  results.push({ name, status: 'PASS' });
  console.log('PASS ' + name);
}
function atCounter(energy = 20) {
  shop.reset(); Object.assign(player, config.door, { character:'raven', energy });
  assert.equal(shop.enter(player), true);
  Object.assign(shop.position, config.room.counterTarget);
}

check('Door, return point and their connecting path are walkable', () => {
  assert.ok(canWalk(config.door.x, config.door.y), 'The shop opening lies in a collider');
  assert.ok(canWalk(shop.returnPoint.x, shop.returnPoint.y), 'Exit would strand the player in a collider');
  const a = config.door, b = shop.returnPoint;
  const count = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y));
  for (let i = 0; i <= count; i++) {
    assert.ok(canWalk(a.x + (b.x - a.x) * i / count, a.y + (b.y - a.y) * i / count));
  }
});

check('Entry requires an accessible door and leaves outdoor coordinates intact', () => {
  assert.equal(shop.enter({ ...spawn, character: 'gully' }), false);
  const behind = { x: config.door.x - Math.sin(rotation) * 12,
    y: config.door.y - Math.cos(rotation) * 12, character: 'gully' };
  assert.equal(shop.nearDoor(behind), false, 'No entry through the back wall');
  assert.equal(shop.enter(behind), false);
  const before = json(player);
  assert.equal(shop.checkEntrance(player), true);
  assert.equal(shop.enter(player), false, 'Repeated entry must not reset the shop');
  assert.deepEqual(json(player), before);
  assert.equal(shop.inside, true); assert.equal(shop.wallet, config.startingCash);
  assert.deepEqual([shop.position.x, shop.position.y], [config.room.spawn.x, config.room.spawn.y]);
});

check('Interior has walkable door-to-counter floor and blocks walls/counter', () => {
  const a = config.room.spawn, b = config.room.counterTarget;
  for (let i = 0; i <= 100; i++) {
    assert.ok(shop.canStand(a.x + (b.x - a.x) * i / 100, a.y + (b.y - a.y) * i / 100));
  }
  for (const p of [[config.room.left - 1, a.y], [config.room.right + 1, a.y],
    [a.x, config.room.top - 1], [a.x, config.room.bottom + 1], [NaN, a.y], [a.x, Infinity]]) {
    assert.equal(shop.canStand(...p), false);
  }
  assert.equal(shop.purchase(player, 60, 'all').ok, false, 'Cannot buy at the entrance');
  const before = json(shop.position);
  shop.move(0, -1, 1000);
  assert.deepEqual([shop.position.x, shop.position.y], [before.x, before.y], 'Cannot step across the counter');
  assert.ok(shop.move(0, -1, 5) > 0);
  assert.ok(shop.position.step > 0);
});

check('Unknown items, full energy and out-of-range purchases never spend money', () => {
  atCounter(60);
  assert.equal(shop.purchase(player, 60, 'all').reason, 'full');
  player.energy = 20;
  assert.equal(shop.purchase(player, 60, 'unknown').reason, 'unavailable');
  Object.assign(shop.position, config.room.spawn);
  assert.equal(shop.purchase(player, 60, 'ketchup').reason, 'unavailable');
  assert.equal(shop.wallet, config.startingCash); assert.equal(shop.eating, false);
});

check('A purchase charges 750 exactly once and locks movement and exit while eating', () => {
  atCounter();
  const result = shop.purchase(player, 60, 'all');
  assert.equal(result.ok, true); assert.equal(result.item, 'Pylsa með öllu');
  assert.equal(result.paid, 750); assert.equal(shop.wallet, 750);
  assert.equal(player.energy, 20); assert.equal(shop.eating, true);
  assert.equal(shop.purchase(player, 60, 'all').ok, false);
  assert.equal(shop.purchase(player, 60, 'ketchup').ok, false);
  const before = json(shop.position);
  assert.equal(shop.move(1, 0, 5), 0);
  assert.deepEqual(json(shop.position), before);
  Object.assign(shop.position, config.room.exitTarget);
  assert.equal(shop.exit(player), false);
  assert.equal(shop.wallet, 750); assert.equal(player.energy, 20);
});

check('Invalid or zero delta time cannot advance eating or restore energy', () => {
  const before = snapshot();
  for (const dt of [0, -1, NaN, Infinity]) assert.equal(shop.update(dt, player, 60), null);
  assert.deepEqual(snapshot(), before);
});

check('Energy arrives only at animation completion and is awarded once', () => {
  assert.equal(shop.update(config.eatingDuration - .01, player, 60), null);
  assert.equal(player.energy, 20); assert.equal(shop.eating, true);
  const event = shop.update(.02, player, 60);
  assert.equal(event.type, 'eaten'); assert.equal(event.restored, 25);
  assert.equal(event.item, 'Pylsa með öllu');
  assert.equal(player.energy, 45); assert.equal(shop.eating, false);
  assert.match(shop.receipt, /25/);
  assert.equal(shop.update(100, player, 60), null);
  assert.equal(player.energy, 45); assert.equal(shop.wallet, 750);
});

check('Second item caps energy correctly and empty wallet blocks further orders', () => {
  Object.assign(shop.position, config.room.counterTarget);
  player.energy = 55;
  assert.equal(shop.purchase(player, 60, 'ketchup').item, 'Pylsa með tómatsósu');
  const event = shop.update(config.eatingDuration, player, 60);
  assert.equal(event.restored, 5); assert.equal(player.energy, 60);
  assert.equal(shop.wallet, 0);
  player.energy = 10;
  assert.equal(shop.purchase(player, 60, 'all').reason, 'funds');
  assert.equal(shop.eating, false); assert.equal(shop.wallet, 0);
});

check('Exit preserves wallet without bouncing, then allows walking straight back in', () => {
  assert.equal(shop.exit(player), false, 'Cannot leave through the counter');
  Object.assign(shop.position, config.room.exitTarget);
  assert.equal(shop.exit(player), true);
  assert.deepEqual([player.x, player.y], [shop.returnPoint.x, shop.returnPoint.y]);
  assert.equal(shop.inside, false); assert.equal(shop.wallet, 0);
  assert.equal(shop.checkEntrance(player), false, 'The return point must not bounce the player back inside');
  Object.assign(player, config.door);
  assert.equal(shop.checkEntrance(player), true);
  assert.equal(shop.wallet, 0);
});

check('Reset abandons pending food and restores a fresh shift', () => {
  for (const dt of [0, .5, 1.99, 2, 10]) {
    atCounter(); shop.purchase(player, 60, 'all'); shop.update(dt, player, 60);
    shop.reset();
    assert.equal(shop.inside, false); assert.equal(shop.eating, false);
    assert.equal(shop.eatingElapsed, 0); assert.equal(shop.wallet, 1500);
    assert.equal(shop.receipt, '');
    const energy = player.energy;
    assert.equal(shop.update(10, player, 60), null); assert.equal(player.energy, energy);
  }
});

check('Raven’s food caps at 80; Gully’s refusal precedes energy and payment checks', () => {
  atCounter(77); assert.equal(shop.purchase(player,80,'all').ok,true);
  assert.equal(shop.update(2,player,80).restored,3);
  assert.equal(player.energy,80); assert.equal(shop.wallet,750);
  atCounter(60); player.character='gully';
  for(const id of ['all','ketchup']){
    const before=snapshot(), result=shop.purchase(player,60,id);
    assert.equal(result.reason,'refused');
    assert.equal(result.line,'Oj, ég vil frekar sykurpúða!');
    assert.deepEqual(snapshot(),before);
  }
});
check('Coffee is priced, thirst-gated and produces a drink event without awarding energy', () => {
  assert.ok(config.items.every(item=>Number.isSafeInteger(item.price)&&item.price>0));
  for(const [character,cap] of [['gully',60],['raven',80]]){
    atCounter(cap); player.character=character;
    assert.equal(shop.purchase(player,cap,'coffee',7).reason,'not-thirsty');
    assert.equal(shop.wallet,1500);
    const drink=shop.purchase(player,cap,'coffee',70);
    assert.equal(drink.kind,'coffee'); assert.equal(drink.paid,750);
    assert.equal(shop.wallet,750); assert.equal(shop.consumingKind,'coffee');
    const event=shop.update(config.eatingDuration,player,cap);
    assert.equal(event.type,'drunk'); assert.equal(event.restored,0);
    assert.equal(player.energy,cap); assert.equal(shop.consumingKind,null);
  }
});
check('Shared wallet rejects invalid and excessive debits without changing its state', () => {
  atCounter();
  for(const bad of [0,-50,NaN,Infinity,12.5,'750',1501])assert.equal(shop.spend(bad),false);
  assert.equal(shop.wallet,1500); assert.equal(shop.spend(1500),true);
  assert.equal(shop.wallet,0); assert.equal(shop.spend(1),false);
});

console.log(JSON.stringify({ passed: results.length, failed: 0, results }, null, 2));
