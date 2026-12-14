// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// Screen-aligned shop art is registered to one walkable doorway on the park map.
const HOTDOG_SHOP = Object.freeze({
  door: Object.freeze({ x: 858, y: 244 }),
  entryRadius: 7,
  approachRadius: 18,
  startingCash: 1500,
  price: 750,
  energy: 25,
  eatingDuration: 2,
  exterior: Object.freeze({ doorU: .745, doorV: .92, height: 64 }),
  room: Object.freeze({
    width: 100, height: 75, characterHeight: 25,
    left: 12, right: 88, top: 42, bottom: 71,
    spawn: Object.freeze({ x: 50, y: 62 }),
    counterTarget: Object.freeze({ x: 48, y: 43 }),
    exitTarget: Object.freeze({ x: 50, y: 70 })
  }),
  items: Object.freeze([
    Object.freeze({ id: 'all', name: 'Pylsa með öllu', kind: 'hotdog', price: 750 }),
    Object.freeze({ id: 'ketchup', name: 'Pylsa með tómatsósu', kind: 'hotdog', price: 750 }),
    Object.freeze({ id: 'coffee', name: 'Kaffi', kind: 'coffee', price: 750 })
  ])
});

function hotdogBlocksWorld(x, y, rotation) {
  const dx = x - HOTDOG_SHOP.door.x, dy = y - HOTDOG_SHOP.door.y;
  const horizontal = dx * Math.cos(rotation) - dy * Math.sin(rotation);
  const depth = dx * Math.sin(rotation) + dy * Math.cos(rotation);
  // The wall footprint is behind the front-facing opening, never over it.
  return horizontal > -72 && horizontal < 24 && depth > -25 && depth < -5;
}

function createHotdogShop({ canWalk, rotation = 170 * Math.PI / 180 }) {
  let inside = false, wallet = HOTDOG_SHOP.startingCash, eating = false;
  let eatingElapsed = 0, pendingItem = null, entryArmed = true, receipt = '';
  const position = { ...HOTDOG_SHOP.room.spawn, facing: 'up', moving: false, step: 0 };
  const returnPoint = Object.freeze({
    x: HOTDOG_SHOP.door.x + Math.sin(rotation) * 12,
    y: HOTDOG_SHOP.door.y + Math.cos(rotation) * 12
  });

  function reset() {
    inside = false; wallet = HOTDOG_SHOP.startingCash; eating = false;
    eatingElapsed = 0; pendingItem = null; entryArmed = true; receipt = '';
    Object.assign(position, HOTDOG_SHOP.room.spawn, { facing: 'up', moving: false, step: 0 });
  }
  function nearDoor(player) {
    if (inside) return false;
    const dx = HOTDOG_SHOP.door.x - player.x, dy = HOTDOG_SHOP.door.y - player.y;
    const distance = Math.hypot(dx, dy);
    if (!Number.isFinite(distance) || distance > HOTDOG_SHOP.approachRadius) return false;
    const steps = Math.max(1, Math.ceil(distance / 2));
    for (let i = 0; i <= steps; i++) {
      if (!canWalk(player.x + dx * i / steps, player.y + dy * i / steps)) return false;
    }
    return true;
  }
  function enter(player) {
    if (inside || !nearDoor(player)) return false;
    inside = true; receipt = '';
    Object.assign(position, HOTDOG_SHOP.room.spawn, { facing: 'up', moving: false, step: 0 });
    return true;
  }
  function checkEntrance(player) {
    const distance = Math.hypot(player.x - HOTDOG_SHOP.door.x, player.y - HOTDOG_SHOP.door.y);
    // Exit places the player outside this band, so walking straight back in works
    // without bouncing into the shop on the exit frame.
    if (distance > HOTDOG_SHOP.entryRadius + 2) entryArmed = true;
    return entryArmed && distance <= HOTDOG_SHOP.entryRadius && enter(player);
  }
  function canStand(x, y) {
    const room = HOTDOG_SHOP.room;
    return Number.isFinite(x) && Number.isFinite(y) && x >= room.left && x <= room.right && y >= room.top && y <= room.bottom;
  }
  function nearCounter() {
    const target = HOTDOG_SHOP.room.counterTarget;
    return inside && Math.hypot(position.x - target.x, position.y - target.y) <= 7;
  }
  function nearExit() {
    return inside && Math.abs(position.x - HOTDOG_SHOP.room.exitTarget.x) < 7 && position.y >= 65;
  }
  function exit(player) {
    if (!inside || eating || !nearExit() || !canWalk(returnPoint.x, returnPoint.y)) return false;
    inside = false; entryArmed = false; receipt = '';
    Object.assign(player, returnPoint, { facing: 'down', moving: false });
    position.moving = false;
    return true;
  }
  function move(dx, dy, amount) {
    position.moving = false;
    if (!inside || eating || !Number.isFinite(amount) || amount <= 0) return 0;
    const length = Math.hypot(dx, dy);
    if (!length) return 0;
    position.facing = dx !== 0 && dy === 0 ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    const beforeX = position.x, beforeY = position.y;
    const x = position.x + dx / length * amount, y = position.y + dy / length * amount;
    if (canStand(x, position.y)) position.x = x;
    if (canStand(position.x, y)) position.y = y;
    const distance = Math.hypot(position.x - beforeX, position.y - beforeY);
    position.moving = distance > .001;
    position.step += distance;
    if (distance) receipt = '';
    return distance;
  }
  function earnStarBonus(){earn(750);}
  function spend(amount) {
    if (!Number.isSafeInteger(amount) || amount<=0 || amount>wallet) return false;
    wallet -= amount;
    return true;
  }
  function earn(amount) {
    if (!Number.isSafeInteger(amount) || amount <= 0) return false;
    wallet += amount;
    return true;
  }
  function quote(player, maxEnergy, itemId, thirst=Infinity) {
    const item = HOTDOG_SHOP.items.find(item => item.id === itemId);
    if (!inside || !nearCounter() || eating || !item) return { ok: false, reason: 'unavailable' };
    if (item.kind==='hotdog' && player.character==='gully') return { ok: false, reason: 'refused', line: 'Oj, ég vil frekar sykurpúða!' };
    if (item.kind==='hotdog' && player.energy >= maxEnergy) return { ok: false, reason: 'full' };
    if (item.kind==='coffee' && thirst < 8) return { ok: false, reason: 'not-thirsty' };
    if (wallet < item.price) return { ok: false, reason: 'funds' };
    return { ok: true, item };
  }
  function purchase(player, maxEnergy, itemId, thirst) {
    const check=quote(player,maxEnergy,itemId,thirst);
    if (!check.ok) return check;
    const {item}=check;
    if(!spend(item.price)) return { ok: false, reason: 'funds' };
    pendingItem = item; eating = true; eatingElapsed = 0; receipt = '';
    position.moving = false; position.facing = 'down';
    return { ok: true, item: item.name, kind: item.kind, paid: item.price };
  }
  function update(dt, player, maxEnergy) {
    if (!eating || !Number.isFinite(dt) || dt <= 0) return null;
    eatingElapsed = Math.min(HOTDOG_SHOP.eatingDuration, eatingElapsed + dt);
    if (eatingElapsed < HOTDOG_SHOP.eatingDuration) return null;
    const {name:item,kind}=pendingItem, before=player.energy;
    if(kind==='hotdog')player.energy=Math.min(maxEnergy,player.energy+HOTDOG_SHOP.energy);
    const restored=player.energy-before;
    eating = false; pendingItem = null;
    receipt=kind==='coffee'?'Kaffið er búið. Þorstinn minnkaði.':'Vel verði þér! Orka +'+Math.round(restored)+'.';
    return { type: kind==='coffee'?'drunk':'eaten', kind, restored, item };
  }
  return {
    get inside() { return inside; }, get wallet() { return wallet; },
    get eating() { return eating; }, get eatingElapsed() { return eatingElapsed; },
    get consumingKind() { return pendingItem?.kind||null; },
    get receipt() { return receipt; }, get position() { return position; },
    returnPoint, reset, nearDoor, enter, checkEntrance, canStand,
    nearCounter, nearExit, exit, move, spend, earn, earnStarBonus, quote, purchase, update
  };
}
