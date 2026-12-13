#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// A real keyboard journey into the shop, then purchase/pause/return edge cases.
// Usage: node tools/check_hotdog.cjs [URL-or-HTML-path]
// HOTDOG_SCREENSHOTS optionally saves review images. CHROMIUM_PATH and the
// PLAYWRIGHT_PROXY_SERVER / PLAYWRIGHT_IGNORE_HTTPS_ERRORS environment variables
// configure the browser test environment, never the shipped game.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const input = process.argv[2] || path.join(__dirname, '../prototype/gardur.html');
const url = /^(https?|file):/.test(input) ? input : pathToFileURL(path.resolve(input)).href;
const screenshots = process.env.HOTDOG_SCREENSHOTS;
const results = [], runtimeErrors = [];
const viewports = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'small-mobile', width: 320, height: 568 },
  { name: 'landscape', width: 844, height: 390 },
];

async function check(name, task) {
  try {
    const detail = await task();
    results.push({ name, status: 'PASS', ...(detail ? { detail } : {}) });
    console.log(`PASS ${name}${detail ? ' — ' + detail : ''}`);
    return true;
  } catch (error) {
    results.push({ name, status: 'FAIL', detail: error.message });
    console.error(`FAIL ${name} — ${error.message}`);
    return false;
  }
}

async function frames(page, count = 12) {
  await page.evaluate(count => new Promise(resolve => {
    let seen = 0;
    function next() { if (++seen >= count) resolve(); else requestAnimationFrame(next); }
    requestAnimationFrame(next);
  }), count);
}

async function state(page) {
  return page.evaluate(() => ({
    inside: hotdogShop.inside, wallet: hotdogShop.wallet,
    eating: hotdogShop.eating, eatingElapsed: hotdogShop.eatingElapsed,
    position: { ...hotdogShop.position }, receipt: hotdogShop.receipt,
    player: { x: player.x, y: player.y, step: player.step, energy: player.energy,
      character: player.character, maxEnergy: characters[player.character].maxEnergy },
    clock, phase: toiletIncident.phase, incidentElapsed: toiletIncident.elapsed,
    npc: toiletIncident.npc ? { x: toiletIncident.npc.x, y: toiletIncident.npc.y } : null,
  }));
}

async function screenshot(page, name) {
  if (!screenshots) return;
  fs.mkdirSync(screenshots, { recursive: true });
  await page.screenshot({ path: path.join(screenshots, name + '.png') });
}

async function start(page) {
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => runtimeErrors.push(error.message));
  await page.goto(url, { waitUntil: 'load', timeout: 60000 });
  await page.locator('#begin').click();
  await page.locator('label[for=Raven]').click();
  await page.locator('#confirm').click();
  await page.waitForFunction(() => active && images.ground && typeof hotdogShop !== 'undefined');
  await page.locator('#open-settings').click();
  await page.locator('#music-enabled').uncheck();
  await page.locator('#settings .close').click();
  await frames(page, 2);
}

// Choose clear waypoints using the actual park collision function. This only
// plans a route; the journey itself uses keyboard events at normal game speed.
async function parkRoute(page, target) {
  return page.evaluate(target => {
    const origin = { x: player.x, y: player.y }, step = 8;
    // Keyboard motion has eight directions. Leave enough room for turns and
    // finite frame steps instead of following a collider's mathematical edge.
    const clearance = [[0, 0], ...Array.from({ length: 8 }, (_, i) =>
      [6 * Math.cos(i * Math.PI / 4), 6 * Math.sin(i * Math.PI / 4)])];
    const clear = (a, b) => {
      const count = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 2));
      for (let n = 0; n <= count; n++) {
        const x = a.x + (b.x - a.x) * n / count, y = a.y + (b.y - a.y) * n / count;
        if (clearance.some(([dx, dy]) => !canWalk(x + dx, y + dy))) return false;
      }
      return true;
    };
    if (!canWalk(target.x, target.y)) throw new Error('Shop door is blocked by the park collision map');
    const key = (x, y) => x + ',' + y;
    const start = { ix: 0, iy: 0, ...origin, g: 0, parent: null };
    start.f = Math.hypot(start.x - target.x, start.y - target.y);
    const open = [start], best = new Map([[key(0, 0), start]]), closed = new Set();
    let goal = null;
    for (let n = 0; open.length && n < 30000; n++) {
      let at = 0;
      for (let i = 1; i < open.length; i++) if (open[i].f < open[at].f) at = i;
      const current = open.splice(at, 1)[0], id = key(current.ix, current.iy);
      if (closed.has(id)) continue;
      closed.add(id);
      if (Math.hypot(current.x - target.x, current.y - target.y) <= step * 2 && clear(current, target)) {
        goal = current; break;
      }
      for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
        if (!dx && !dy) continue;
        const ix = current.ix + dx, iy = current.iy + dy, nextId = key(ix, iy);
        if (closed.has(nextId)) continue;
        const next = { ix, iy, x: origin.x + ix * step, y: origin.y + iy * step,
          g: current.g + Math.hypot(dx, dy) * step, parent: current };
        if (best.has(nextId) && best.get(nextId).g <= next.g || !clear(current, next)) continue;
        next.f = next.g + Math.hypot(next.x - target.x, next.y - target.y);
        best.set(nextId, next); open.push(next);
      }
    }
    if (!goal) throw new Error('No walkable route from the spawn to the shop door');
    const points = [target];
    for (let node = goal; node; node = node.parent) points.push({ x: node.x, y: node.y });
    points.reverse();
    const reduced = [];
    for (let from = 0; from < points.length - 1;) {
      let to = points.length - 1;
      while (to > from + 1 && !clear(points[from], points[to])) to--;
      reduced.push(points[to]); from = to;
    }
    return reduced;
  }, target);
}

async function walkTo(page, target, indoors = false) {
  await frames(page, 2);
  const held = new Set();
  let last = await state(page), stalls = 0, samples = 0;
  try {
    for (let attempt = 0; attempt < 800; attempt++) {
      const steering = await page.evaluate(({ target, indoors }) => {
        const position = indoors ? hotdogShop.position : player;
        const dx = target.x - position.x, dy = target.y - position.y;
        return { changedRoom: hotdogShop.inside !== indoors,
          distance: Math.hypot(dx, dy),
          valid: indoors ? hotdogShop.canStand(position.x, position.y) : canWalk(position.x, position.y),
          sx: indoors ? dx : dx * rotationCos - dy * rotationSin,
          sy: indoors ? dy : dx * rotationSin + dy * rotationCos };
      }, { target, indoors });
      if (steering.changedRoom) return samples;
      assert.ok(steering.valid, 'Keyboard walking entered a blocked position');
      const exiting = indoors && target.y >= 68;
      if (steering.distance < (indoors ? (exiting ? .3 : 1.8) : 2.5)) return samples;
      const octant = (Math.round(Math.atan2(steering.sy, steering.sx) / (Math.PI / 4)) + 8) % 8;
      const directions = [
        ['ArrowRight'], ['ArrowRight', 'ArrowDown'], ['ArrowDown'], ['ArrowDown', 'ArrowLeft'],
        ['ArrowLeft'], ['ArrowLeft', 'ArrowUp'], ['ArrowUp'], ['ArrowUp', 'ArrowRight'],
      ][octant];
      for (const key of held) if (!directions.includes(key)) { await page.keyboard.up(key); held.delete(key); }
      for (const key of directions) if (!held.has(key)) { await page.keyboard.down(key); held.add(key); }
      await frames(page, steering.distance < 10 ? 2 : 5);
      const next = await state(page);
      const a = indoors ? last.position : last.player, b = indoors ? next.position : next.player;
      if (next.inside !== indoors) return samples + 1;
      if (Math.hypot(b.x - a.x, b.y - a.y) < .03) stalls++; else stalls = 0;
      assert.ok(stalls < 18, `Keyboard movement stalled at ${b.x.toFixed(1)}, ${b.y.toFixed(1)}`);
      last = next; samples++;
    }
    throw new Error('Keyboard journey did not reach its destination');
  } finally { for (const key of held) await page.keyboard.up(key); }
}

// These assignments are for later isolated edge cases only. The first complete
// visit above always reaches the door and counter through keyboard movement.
async function setupCounter(page, energy = 20) {
  await page.evaluate(energy => {
    for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
    hotdogShop.reset();
    Object.assign(player, HOTDOG_SHOP.door);
    hotdogShop.enter(player);
    Object.assign(hotdogShop.position, HOTDOG_SHOP.room.counterTarget);
    player.energy = energy;
    clearMovement(); updateVitals(); updateLocation(); renderShopUI();
  }, energy);
  await frames(page, 2);
}

async function assertLayout(page) {
  const layout = await page.evaluate(() => {
    const visible = [];
    for (const selector of ['.rail', '.profile', '.pad', '#shop-card', '#shop-action', '#shop-dialog[open]']) {
      const el = document.querySelector(selector);
      if (!el || !el.getClientRects().length) continue;
      const r = el.getBoundingClientRect();
      visible.push({ selector, left: r.left, top: r.top, right: r.right, bottom: r.bottom,
        scrollWidth: el.scrollWidth, clientWidth: el.clientWidth });
    }
    return { width: innerWidth, height: innerHeight, visible };
  });
  for (const r of layout.visible) {
    assert.ok(r.left >= -1 && r.top >= -1 && r.right <= layout.width + 1 && r.bottom <= layout.height + 1,
      `${r.selector} exceeds ${layout.width}×${layout.height}: ${JSON.stringify(r)}`);
    assert.ok(r.scrollWidth <= r.clientWidth + 1, `${r.selector} clips content horizontally`);
  }
  assert.ok(layout.visible.some(r => r.selector === '#shop-action'));
  const by = selector => layout.visible.find(r => r.selector === selector);
  const overlap = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  assert.ok(!overlap(by('.profile'), by('.pad')), 'Profile overlaps touch controls');
  for (const other of ['.rail', '.profile', '.pad']) {
    assert.ok(!overlap(by('#shop-card'), by(other)), `Shop card overlaps ${other}`);
  }
}

async function assertMenuActions(page) {
  // A short landscape screen uses the native dialog's vertical scroll. Check
  // actual visible bounds and hit targets, not only CSS visibility.
  await page.locator('#shop-dialog .shop-menu-actions').scrollIntoViewIfNeeded();
  const layout = await page.evaluate(() => {
    const dialog = document.querySelector('#shop-dialog').getBoundingClientRect();
    const controls = ['#buy-hotdog', '#shop-dialog .close'].map(selector => {
      const button = document.querySelector(selector), rect = button.getBoundingClientRect();
      const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      return { selector, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom,
        reachable: hit === button || button.contains(hit) };
    });
    return { left: Math.max(0, dialog.left), top: Math.max(0, dialog.top),
      right: Math.min(innerWidth, dialog.right), bottom: Math.min(innerHeight, dialog.bottom), controls };
  });
  for (const button of layout.controls) {
    assert.ok(button.left >= layout.left && button.top >= layout.top &&
      button.right <= layout.right && button.bottom <= layout.bottom,
    `${button.selector} remains clipped after scrolling: ${JSON.stringify(button)}`);
    assert.ok(button.reachable, `${button.selector} is obstructed after scrolling`);
  }
  return layout;
}

async function main() {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'],
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    ...(process.env.PLAYWRIGHT_PROXY_SERVER ? { proxy: { server: process.env.PLAYWRIGHT_PROXY_SERVER } } : {}),
  });
  const contextOptions = { ignoreHTTPSErrors: process.env.PLAYWRIGHT_IGNORE_HTTPS_ERRORS === '1' };
  const browserVersion = browser.version();
  try {
    const page = await browser.newPage({ viewport: viewports[0], ...contextOptions });
    await start(page);
    const config = await page.evaluate(() => ({ ...HOTDOG_SHOP, returnPoint: { ...hotdogShop.returnPoint } }));

    await check('Shop is shown on the map and cannot be opened from the entrance', async () => {
      assert.equal((await state(page)).wallet, config.startingCash);
      await page.keyboard.press('e');
      assert.equal(await page.locator('#shop-dialog').getAttribute('open'), null);
      assert.equal((await state(page)).inside, false);
      await page.locator('#open-map').click();
      assert.match(await page.locator('#place-list').innerText(), /Pylsubarinn/);
      await page.locator('#map-dialog .close').click();
    });

    const arrived = await check('Actual keyboard journey walks through the shop entrance', async () => {
      const before = await state(page);
      // Plan to the clear floor in front of the shop, then walk through the
      // opening. Clearance probes should not project through the door's wall.
      const route = [...await parkRoute(page, config.returnPoint), config.door];
      let samples = 0;
      for (const waypoint of route) {
        samples += await walkTo(page, waypoint);
        if ((await state(page)).inside) break;
      }
      await page.waitForFunction(() => hotdogShop.inside);
      const after = await state(page);
      assert.ok(after.player.step - before.player.step > 400, 'The park journey did not happen on foot');
      assert.ok(after.player.energy < before.player.energy);
      assert.ok(Math.hypot(after.player.x - config.door.x, after.player.y - config.door.y) < config.approachRadius);
      assert.match(await page.locator('#location-name').innerText(), /Pylsubarinn/);
      await screenshot(page, 'entered-desktop');
      return `${samples} keyboard-driven samples; ${(after.player.step - before.player.step).toFixed(1)} outdoor map units`;
    });
    if (!arrived) await setupCounter(page, 55);

    await check('Raven walks to the counter; cancelling costs nothing', async () => {
      const parked = (await state(page)).player;
      await walkTo(page, config.room.counterTarget, true);
      assert.ok(await page.evaluate(() => hotdogShop.nearCounter()));
      await page.keyboard.press('e');
      assert.ok(await page.locator('#shop-dialog').getAttribute('open') !== null);
      assert.match(await page.locator('#shop-dialog').innerText(), /Má bjóða þér pylsu eða kaffi\?/);
      const before = await state(page);
      await frames(page, 20);
      const paused = await state(page);
      assert.equal(paused.clock, before.clock);
      assert.equal(paused.player.energy, before.player.energy);
      await page.locator('#shop-dialog .close').click();
      const after = await state(page);
      assert.equal(after.wallet, before.wallet); assert.equal(after.eating, false);
      assert.deepEqual([after.player.x, after.player.y], [parked.x, parked.y], 'Indoor walking changed park coordinates');
    });

    await check('Both hot dogs and coffee show 750 kr and the first purchase starts eating exactly once', async () => {
      await page.keyboard.press('e');
      const text = await page.locator('#shop-dialog').innerText();
      assert.match(text, /Pylsa með öllu/); assert.match(text, /Pylsa með tómatsósu/);
      assert.match(text, /Kaffi/);
      assert.equal(await page.locator('input[name="hotdog"]').count(),3);
      assert.ok((text.match(/750\s*kr\./g) || []).length >=3,'Every choice needs a visible price');
      await screenshot(page, 'menu-desktop');
      const before = await state(page);
      await page.locator('#buy-hotdog').click();
      const purchased = await state(page);
      assert.equal(purchased.wallet, before.wallet - config.price);
      assert.equal(purchased.eating, true);
      assert.equal(purchased.player.energy, before.player.energy, 'Energy must arrive after the eating animation');
      await page.locator('#buy-hotdog').dispatchEvent('click');
      await page.keyboard.press('e');
      assert.equal((await state(page)).wallet, purchased.wallet);
      assert.equal(await page.locator('#shop-dialog').getAttribute('open'), null);
    });

    await check('Eating is visible and movement is locked until it finishes', async () => {
      const before = await state(page);
      await page.keyboard.down('ArrowRight');
      try { await frames(page, 10); } finally { await page.keyboard.up('ArrowRight'); }
      const after = await state(page);
      assert.equal(after.eating, true);
      assert.deepEqual(after.position, before.position);
      assert.ok(after.eatingElapsed > before.eatingElapsed);
      await screenshot(page, 'eating-desktop');
    });

    await check('Settings and a hidden-document guard pause eating and game time', async () => {
      await page.locator('#open-settings').click();
      const before = await state(page);
      await frames(page, 18);
      assert.deepEqual(await state(page), before);
      await page.locator('#settings .close').click();
      await page.evaluate(() => {
        Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        document.dispatchEvent(new Event('visibilitychange'));
      });
      try {
        const hidden = await state(page);
        await frames(page, 18);
        assert.deepEqual(await state(page), hidden);
      } finally {
        await page.evaluate(() => { delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
      }
    });

    await check('Eating restores energy and cannot award or charge twice', async () => {
      await page.waitForFunction(() => !hotdogShop.eating);
      const completed = await state(page);
      assert.equal(completed.wallet, config.startingCash - config.price);
      assert.ok(completed.player.energy>0&&completed.player.energy<=completed.player.maxEnergy);
      await page.locator('#buy-hotdog').dispatchEvent('click');
      await frames(page, 18);
      const after = await state(page);
      assert.equal(after.wallet, completed.wallet); assert.equal(after.eating, false);
      assert.ok(after.player.energy>=completed.player.energy&&after.player.energy-completed.player.energy<=.95,'Rest may recover energy, never another hotdog award');
    });

    await check('Walking out restores a valid park position without immediate reentry', async () => {
      await walkTo(page, config.room.exitTarget, true);
      await page.waitForFunction(() => !hotdogShop.inside);
      const outside = await state(page);
      assert.deepEqual([outside.player.x, outside.player.y], [config.returnPoint.x, config.returnPoint.y]);
      assert.ok(await page.evaluate(() => canWalk(player.x, player.y)));
      await frames(page, 18);
      assert.equal((await state(page)).inside, false);
      assert.equal((await state(page)).wallet, config.startingCash - config.price);
      await screenshot(page, 'returned-desktop');
    });

    await check('Walking straight back through the door reenters without needing to retreat', async () => {
      await walkTo(page, config.door);
      await page.waitForFunction(() => hotdogShop.inside);
      await walkTo(page, config.room.counterTarget, true);
      assert.equal((await state(page)).wallet, config.startingCash - config.price);
    });

    await check('A full-energy purchase is blocked before any charge', async () => {
      await page.evaluate(() => { player.energy = characters[player.character].maxEnergy; updateVitals(); });
      await page.keyboard.press('e');
      assert.ok(await page.locator('#buy-hotdog').isDisabled());
      const before = await state(page);
      await page.locator('#buy-hotdog').dispatchEvent('click');
      assert.equal((await state(page)).wallet, before.wallet);
      assert.equal((await state(page)).eating, false);
      await page.locator('#shop-dialog .close').click();
    });

    await check('The ketchup choice restores 25 energy and spends the remaining 750 kr', async () => {
      await page.evaluate(() => { player.energy = 20; updateVitals(); });
      await page.keyboard.press('e');
      await page.locator('input[name="hotdog"][value="ketchup"]').check();
      const before = await state(page);
      await page.locator('#buy-hotdog').click();
      await page.waitForFunction(() => !hotdogShop.eating);
      const after = await state(page);
      assert.equal(after.wallet, 0);
      assert.ok(after.player.energy >= before.player.energy + config.energy);
      assert.ok(after.player.energy < before.player.energy + config.energy + .5, 'Unexpected extra energy award');
    });

    await check('Insufficient cash cannot start another purchase', async () => {
      await page.evaluate(() => { player.energy = 20; updateVitals(); });
      await page.keyboard.press('e');
      assert.ok(await page.locator('#buy-hotdog').isDisabled());
      await page.locator('#buy-hotdog').dispatchEvent('click');
      assert.equal((await state(page)).wallet, 0); assert.equal((await state(page)).eating, false);
      await page.locator('#shop-dialog .close').click();
    });

    await check('An ongoing Raven errand continues inside and survives walking out', async () => {
      await page.evaluate(() => {
        player.character='gully';
        toiletIncident.reset('gully');
        toiletIncident.beginCall({ ...TOILET_TASK.target, character: 'gully' });
        toiletIncident.update(TOILET_TASK.callDuration);
        window.__shopRaven = toiletIncident.npc;
      });
      const before = await state(page);
      await frames(page, 24);
      const after = await state(page);
      assert.equal(after.inside, true); assert.equal(after.phase, 'enroute');
      assert.ok(after.incidentElapsed > before.incidentElapsed);
      assert.ok(Math.hypot(after.npc.x - before.npc.x, after.npc.y - before.npc.y) > 10);
      assert.deepEqual([after.player.x, after.player.y], [before.player.x, before.player.y]);
      await walkTo(page, config.room.exitTarget, true);
      await page.waitForFunction(() => !hotdogShop.inside);
      assert.ok(await page.evaluate(() => toiletIncident.npc === window.__shopRaven));
      assert.notEqual((await state(page)).phase, 'reported');
      await page.evaluate(()=>{player.character='raven';toiletIncident.reset('raven');updateVitals();});
    });

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await setupCounter(page);
      await check(`Shop controls fit and menu actions remain reachable at ${viewport.width}×${viewport.height}`, async () => {
        await assertLayout(page);
        await screenshot(page, 'interior-' + viewport.name);
        await page.keyboard.press('e');
        assert.ok(await page.locator('#shop-dialog').getAttribute('open') !== null);
        await assertLayout(page);
        for (const selector of ['#buy-hotdog', '#shop-dialog .close', 'input[name="hotdog"][value="all"]', 'input[name="hotdog"][value="ketchup"]']) {
          assert.ok(await page.locator(selector).isVisible(), selector + ' is hidden');
        }
        await screenshot(page, 'menu-' + viewport.name);
        await assertMenuActions(page);
        if (viewport.name === 'landscape') await screenshot(page, 'menu-actions-landscape');
        await page.locator('#shop-dialog .close').click();
      });
    }

    await check('Emulated touch can enter, walk to the counter, choose and buy', async () => {
      const touch = await browser.newPage({ viewport: viewports[1], hasTouch: true, isMobile: true, ...contextOptions });
      try {
        await start(touch);
        await touch.evaluate(() => { Object.assign(player, hotdogShop.returnPoint); renderShopUI(); });
        await touch.locator('#shop-action').tap();
        assert.equal((await state(touch)).inside, true);
        const up = await touch.locator('[data-dir="up"]').boundingBox();
        const cdp = await touch.context().newCDPSession(touch);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: up.x + up.width / 2, y: up.y + up.height / 2 }] });
        try { await touch.waitForFunction(() => hotdogShop.nearCounter(), undefined, { timeout: 4000 }); }
        finally { await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
        await touch.locator('#shop-action').tap();
        assert.ok(await touch.locator('#shop-dialog').getAttribute('open') !== null);
        await touch.locator('input[name="hotdog"][value="ketchup"]').check();
        await touch.locator('#buy-hotdog').tap();
        assert.equal((await state(touch)).eating, true);
        await touch.waitForFunction(() => !hotdogShop.eating);
        assert.equal((await state(touch)).wallet, config.startingCash - config.price);
        await screenshot(touch, 'touch-complete-mobile');
      } finally { await touch.close(); }
    });

    await page.setViewportSize(viewports[0]);
    await check('Restart during eating clears the transaction and resets the shift', async () => {
      await setupCounter(page);
      await page.keyboard.press('e'); await page.locator('#buy-hotdog').click();
      assert.equal((await state(page)).eating, true);
      await page.locator('#open-settings').click(); await page.locator('#restart').click();
      const after = await state(page);
      assert.equal(after.inside, false); assert.equal(after.eating, false);
      assert.equal(after.wallet, config.startingCash);
      assert.deepEqual([after.player.x, after.player.y], [826, 716]);
      assert.equal(after.phase, 'inactive'); assert.equal(after.npc, null);
      await frames(page, 24);
      assert.equal((await state(page)).eating, false);
      const idleEnergy=(await state(page)).player.energy;
      assert.ok(idleEnergy>=after.player.energy&&idleEnergy-after.player.energy<=1.25,'No meal reward after reset; only normal idle recovery');
    });

    await check('Restarting as Raven resets the shop and caps his energy at 80', async () => {
      await setupCounter(page);
      await page.locator('#open-settings').click(); await page.locator('#quit').click();
      await page.locator('label[for="Raven"]').click(); await page.locator('#confirm').click();
      assert.equal((await state(page)).inside, false); assert.equal((await state(page)).wallet, config.startingCash);
      assert.equal((await state(page)).phase, 'inactive');
      await setupCounter(page, 70);
      await page.keyboard.press('e'); await page.locator('#buy-hotdog').click();
      await page.waitForFunction(() => !hotdogShop.eating);
      assert.equal((await state(page)).player.energy, 80);
      assert.equal((await state(page)).wallet, config.startingCash - config.price);
    });

    await check('No uncaught browser errors', async () => assert.deepEqual(runtimeErrors, []));
  } finally { await browser.close(); }

  const failed = results.filter(result => result.status === 'FAIL');
  console.log(JSON.stringify({ url, browserVersion, testedAt: new Date().toISOString(),
    limitations: ['Chromium on a computer; phone dimensions and touch are emulated, not physical iOS/Android devices.',
      'First shop visit uses actual keyboard movement and normal game time. Later edge cases position characters and adjust energy explicitly as test setup.',
      'The hidden-document guard is tested with a simulated document.hidden value while real animation frames continue.'],
    passed: results.length - failed.length, failed: failed.length, results }, null, 2));
  if (failed.length) process.exitCode = 1;
}

main().catch(error => { console.error(error); process.exitCode = 1; });
