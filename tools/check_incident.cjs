#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// One complete keyboard journey, then focused reset, pause and touch checks.
// Usage: node tools/check_incident.cjs [URL-or-HTML-path]
// CHROMIUM_PATH selects Chromium; INCIDENT_SCREENSHOTS saves review images.
// Optional PLAYWRIGHT_PROXY_SERVER / PLAYWRIGHT_IGNORE_HTTPS_ERRORS configure
// the test environment only, for a published URL behind an environment proxy.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const input = process.argv[2] || path.join(__dirname, '../prototype/gardur.html');
const url = /^(https?|file):/.test(input) ? input : pathToFileURL(path.resolve(input)).href;
const screenshots = process.env.INCIDENT_SCREENSHOTS;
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
    phase: toiletIncident.phase, elapsed: toiletIncident.elapsed, clock,
    player: { x: player.x, y: player.y, step: player.step, energy: player.energy },
    npc: toiletIncident.npc ? { x: toiletIncident.npc.x, y: toiletIncident.npc.y } : null,
  }));
}

async function screenshot(page, name) {
  if (!screenshots) return;
  fs.mkdirSync(screenshots, { recursive: true });
  await page.screenshot({ path: path.join(screenshots, name + '.png') });
}

async function startGully(page) {
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => runtimeErrors.push(error.message));
  await page.goto(url+(url.includes('?')?'&':'?')+'debug=1', { waitUntil: 'load', timeout: 60000 });
  await page.locator('#begin').click();
  await page.locator('#confirm').click();
  await page.waitForFunction(() => active && images.ground);
  await page.evaluate(()=>{vaktStartsAt=clock-taskLeadIn;updateTaskStarts(0);renderTasks();});
  await page.waitForFunction(()=>toiletIncident.phase==='reported');
  // All event information must remain usable with music disabled.
  await page.locator('#open-settings').click();
  await page.locator('#music-enabled').uncheck();
  await page.locator('#settings .close').click();
}

// Drives the actual keyboard input and waits for rendered frames. No player
// coordinate assignment, direct updateMotion calls or accelerated clock here.
async function walkTo(page, target) {
  // Native dialog close events run on a later rendering task and clear held
  // movement. Let that task finish before simulating a sustained key press.
  await frames(page, 2);
  const held = new Set();
  let last = await state(page), stalls = 0, samples = 0;
  try {
    for (let attempt = 0; attempt < 700; attempt++) {
      const steering = await page.evaluate(target => {
        const dx = target.x - player.x, dy = target.y - player.y;
        return { distance: Math.hypot(dx, dy), valid: canWalk(player.x, player.y),
          sx: dx * rotationCos - dy * rotationSin,
          sy: dx * rotationSin + dy * rotationCos };
      }, target);
      assert.ok(steering.valid, 'Keyboard walking entered a blocked map position');
      if (steering.distance < 6) return samples;
      const octant = (Math.round(Math.atan2(steering.sy, steering.sx) / (Math.PI / 4)) + 8) % 8;
      const directions = [
        ['ArrowRight'], ['ArrowRight', 'ArrowDown'], ['ArrowDown'], ['ArrowDown', 'ArrowLeft'],
        ['ArrowLeft'], ['ArrowLeft', 'ArrowUp'], ['ArrowUp'], ['ArrowUp', 'ArrowRight'],
      ][octant];
      for (const key of held) if (!directions.includes(key)) { await page.keyboard.up(key); held.delete(key); }
      for (const key of directions) if (!held.has(key)) { await page.keyboard.down(key); held.add(key); }
      await frames(page, 5);
      const next = await state(page);
      if (Math.hypot(next.player.x - last.player.x, next.player.y - last.player.y) < 0.05) stalls++;
      else stalls = 0;
      assert.ok(stalls < 18, `Keyboard route stalled near ${next.player.x.toFixed(1)}, ${next.player.y.toFixed(1)}`);
      last = next; samples++;
    }
    throw new Error('Keyboard journey did not reach its destination');
  } finally { for (const key of held) await page.keyboard.up(key); }
}

async function assertLayout(page) {
  const layout = await page.evaluate(() => {
    const rect = selector => {
      const element = document.querySelector(selector);
      if (!element || !element.getClientRects().length) return null;
      const r = element.getBoundingClientRect();
      return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height,
        scrollWidth: element.scrollWidth, clientWidth: element.clientWidth };
    };
    return { width: innerWidth, height: innerHeight, card: rect('#incident-card'),
      action: rect('#incident-action'), profile: rect('.profile'), pad: rect('.pad'),
      rail: rect('.rail'), scene: rect('#scene'), phone: rect('#phone-dialog[open]') };
  });
  for (const [name, box] of Object.entries(layout)) {
    if (!box || typeof box !== 'object') continue;
    assert.ok(box.left >= -1 && box.top >= -1 && box.right <= layout.width + 1 && box.bottom <= layout.height + 1,
      `${name} exceeds ${layout.width}×${layout.height}: ${JSON.stringify(box)}`);
    assert.ok(box.scrollWidth <= box.clientWidth + 1, `${name} clips its content horizontally`);
  }
  assert.ok(layout.card && layout.scene && layout.scene.width > 0 && layout.scene.height > 0);
  const overlaps = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  for (const name of ['rail', 'profile', 'pad']) {
    assert.ok(!overlaps(layout.card, layout[name]), `Incident card overlaps ${name}`);
  }
  assert.ok(!overlaps(layout.profile, layout.pad), 'Profile overlaps movement controls');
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
    await startGully(page);
    const target = await page.evaluate(() => ({ ...TOILET_TASK.target }));
    await page.evaluate(() => {
      // Observe the real renderer, rather than reconstructing the pose clock.
      window.__incidentDrawn = new Set();
      const names = new Map(Object.entries(INCIDENT_SPRITES).map(([name, crop]) => [crop.join(','), name]));
      const original = ctx.drawImage;
      ctx.drawImage = function (image, ...args) {
        if (image === images.incident && args.length === 8) {
          const name = names.get(args.slice(0, 4).join(','));
          if (name) window.__incidentDrawn.add(name);
        }
        return original.call(this, image, ...args);
      };
    });

    await check('Gully receives a compact persistent objective and cannot call from the entrance', async () => {
      await page.locator('#tasks-toggle').click();
      assert.ok(await page.locator('#incident-card').isVisible());
      assert.match(await page.locator('#incident-card').innerText(), /kamar/i);
      const before = await state(page);
      await page.keyboard.press('e');
      assert.equal(await page.locator('#phone-dialog').getAttribute('open'), null);
      assert.equal((await state(page)).phase, 'reported');
      await page.locator('#incident-action').click();
      assert.ok(await page.locator('#map-dialog').getAttribute('open') !== null, 'Distant action should show the map');
      assert.match(await page.locator('#place-list').innerText(), /Útikamarinn/);
      await page.locator('#map-dialog .close').click();
      await frames(page, 2);
      await page.waitForFunction(()=>document.activeElement?.id==='scene');
      assert.equal((await state(page)).player.x, before.player.x);
    });

    const journeyPassed = await check('Actual keyboard journey reaches the toilet through walkable terrain', async () => {
      const before = await state(page);
      // Approach from the clear path beside the camera-facing toilet door.
      let samples = await walkTo(page, { x: target.x - 40, y: target.y });
      samples += await walkTo(page, target);
      const after = await state(page);
      assert.ok(after.player.step - before.player.step > 900, 'Journey was not traversed on foot');
      assert.ok(after.player.energy < before.player.energy, 'Walking should consume energy');
      assert.match(await page.locator('#incident-action').innerText(), /Raven/);
      await screenshot(page, 'arrival-desktop');
      return `${samples} keyboard-driven position samples; ${(after.player.step - before.player.step).toFixed(1)} map units`;
    });
    if (!journeyPassed) {
      // Keep later checks diagnostic even if the independent journey failed.
      await page.evaluate(() => { Object.assign(player, TOILET_TASK.target); renderIncidentUI(); });
    }

    await check('Phone has one contact and cancelling dispatches nobody', async () => {
      await page.keyboard.press('e');
      assert.ok(await page.locator('#phone-dialog').getAttribute('open') !== null);
      assert.equal(await page.locator('#phone-dialog #call-raven').count(), 1);
      assert.match(await page.locator('#call-raven').innerText(), /Raven/);
      const before = await state(page);
      await frames(page);
      assert.deepEqual(await state(page), before, 'Phone picker should pause the game');
      await page.locator('#phone-dialog .close').click();
      assert.equal((await state(page)).phase, 'reported');
      assert.equal((await state(page)).npc, null);
    });

    await check('Call locks movement briefly and repeated confirmation does not dispatch twice', async () => {
      await page.locator('#tasks-toggle').click();
      await page.locator('#incident-action').click();
      await page.locator('#call-raven').click();
      assert.equal(await page.locator('#phone-dialog').getAttribute('open'), null);
      assert.equal((await state(page)).phase, 'calling');
      const before = await state(page);
      await page.keyboard.down('ArrowRight');
      try { await frames(page, 16); } finally { await page.keyboard.up('ArrowRight'); }
      const after = await state(page);
      assert.equal(after.player.x, before.player.x); assert.equal(after.player.y, before.player.y);
      await page.locator('#call-raven').dispatchEvent('click');
      await page.keyboard.press('e');
      const repeated = await state(page);
      assert.equal(repeated.phase, 'calling');
      assert.ok(repeated.elapsed >= after.elapsed, 'Repeated confirmation restarted the call');
      assert.equal(await page.locator('#phone-dialog').getAttribute('open'), null);
      await screenshot(page, 'calling-desktop');
      await page.waitForFunction(() => toiletIncident.phase === 'enroute', undefined, { timeout: 6000 });
      await page.evaluate(() => { window.__firstRaven = toiletIncident.npc; });
      const dispatched = await state(page);
      await page.locator('#call-raven').dispatchEvent('click');
      assert.ok(await page.evaluate(() => toiletIncident.npc === window.__firstRaven));
      assert.equal((await state(page)).phase, 'enroute');
      assert.ok((await state(page)).elapsed >= dispatched.elapsed);
    });

    await check('Map and settings pause Raven and the event clock', async () => {
      for (const [button, dialog] of [['#open-map', '#map-dialog'], ['#open-settings', '#settings']]) {
        await page.locator(button).click();
        const before = await state(page);
        await frames(page, 16);
        assert.deepEqual(await state(page), before, `${dialog} did not pause the event`);
        await page.locator(dialog + ' .close').click();
      }
    });

    await check('Gully walks away while the same Raven travels and performs the work', async () => {
      await frames(page, 2);
      const before = await state(page);
      await page.keyboard.down('ArrowRight');
      try {
        await page.waitForFunction(() => Math.hypot(player.x - TOILET_TASK.target.x, player.y - TOILET_TASK.target.y) > 170);
      } finally { await page.keyboard.up('ArrowRight'); }
      assert.ok((await state(page)).player.step > before.player.step + 150);
      await page.waitForFunction(() => toiletIncident.phase === 'working', undefined, { timeout: 18000 });
      assert.ok(await page.evaluate(() => toiletIncident.npc === window.__firstRaven));
      const working = await state(page);
      assert.ok(working.npc && Math.hypot(working.npc.x - target.x, working.npc.y - target.y) < 50);
      await frames(page, 16);
      assert.equal((await state(page)).phase, 'working', 'Call or arrival completed the job prematurely');
      await screenshot(page, 'working-away-desktop');
    });

    await check('Work completes after arrival and remains visible away from the toilet', async () => {
      await page.waitForFunction(() => toiletIncident.phase === 'complete', undefined, { timeout: 12000 });
      const completed = await state(page);
      await page.locator('#tasks-toggle').click();
      assert.ok(Math.hypot(completed.player.x - target.x, completed.player.y - target.y) > 170);
      assert.ok(await page.locator('#incident-card').isVisible());
      assert.match(await page.locator('#incident-action').innerText(), /aftur|endur/i);
      const text = await page.locator('#incident-card').innerText();
      assert.ok(await page.evaluate(() => dialogue.gully.events.includes(speech)), 'Completion should trigger an event line');
      await frames(page, 24);
      assert.equal((await state(page)).phase, 'complete');
      assert.equal(await page.locator('#incident-card').innerText(), text);
    });

    await check('Phone animations reach the actual Canvas renderer', async () => {
      const drawn = await page.evaluate(() => [...window.__incidentDrawn]);
      // Raven uses the convoy and shovel renderer now. The dedicated
      // check_winter_shovel_browser.cjs covers those canvas poses.
      const animations = ['gully_phone_draw', 'gully_phone_talk', 'gully_phone_pocket'];
      for (const animation of animations) {
        for (let frame = 0; frame < 4; frame++) {
          assert.ok(drawn.includes(animation + frame), `Frame never drawn: ${animation}${frame}`);
        }
      }
      return '12 phone frames observed in real drawImage calls';
    });

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      await frames(page, 3);
      await check(`Mission and controls fit ${viewport.width}×${viewport.height}`, async () => {
        await screenshot(page, `complete-${viewport.name}`);
        await assertLayout(page);
      });
    }

    await page.setViewportSize(viewports[0]);
    await check('Explicit retry resets the job and a settings restart clears an active call', async () => {
      await page.locator('#incident-action').click();
      assert.equal((await state(page)).phase, 'reported');
      assert.equal((await state(page)).npc, null);
      // Setup for reset edge case only; the journey above used real keyboard input.
      await page.evaluate(() => { Object.assign(player, TOILET_TASK.target); renderIncidentUI(); });
      await page.keyboard.press('e');
      await page.locator('#call-raven').click();
      await page.locator('#open-settings').click();
      await page.locator('#restart').click();
      const restarted = await state(page);
      assert.equal(restarted.phase, 'inactive'); assert.equal(restarted.npc, null);
      assert.deepEqual([restarted.player.x, restarted.player.y], [826, 716]);
      assert.equal(await page.locator('#phone-dialog').getAttribute('open'), null);
      await frames(page, 24);
      assert.equal((await state(page)).phase, 'inactive');
    });

    await check('Switching to Raven leaves no helper mission and preserves walking', async () => {
      await page.locator('#open-settings').click(); await page.locator('#quit').click();
      await page.locator('label[for="Raven"]').click(); await page.locator('#confirm').click();
      const before = await state(page);
      assert.equal(before.phase, 'inactive'); assert.equal(before.npc, null);
      assert.equal(await page.locator('#incident-card').isVisible(), false);
      await page.keyboard.press('e');
      assert.equal(await page.locator('#phone-dialog').getAttribute('open'), null);
      await page.keyboard.down('ArrowUp');
      try { await frames(page, 16); } finally { await page.keyboard.up('ArrowUp'); }
      assert.ok((await state(page)).player.step > before.player.step + 8);
    });

    await check('Emulated touch can open, cancel and confirm the phone', async () => {
      const touch = await browser.newPage({ viewport: viewports[1], hasTouch: true, isMobile: true, ...contextOptions });
      try {
        await startGully(touch);
        await touch.evaluate(() => { Object.assign(player, TOILET_TASK.target); renderIncidentUI(); });
        await touch.locator('#tasks-toggle').tap();
        await touch.locator('#incident-action').tap();
        assert.ok(await touch.locator('#phone-dialog').getAttribute('open') !== null);
        assert.ok(await touch.locator('#task-list').isHidden());
        await screenshot(touch, 'phone-touch-mobile');
        await touch.locator('#phone-dialog .close').tap();
        assert.equal((await state(touch)).phase, 'reported');
        await touch.locator('#tasks-toggle').tap();
        await touch.locator('#incident-action').tap(); await touch.locator('#call-raven').tap();
        assert.equal((await state(touch)).phase, 'calling');
        await touch.waitForFunction(() => toiletIncident.phase === 'enroute', undefined, { timeout: 6000 });
        assert.ok((await state(touch)).npc);
      } finally { await touch.close(); }
    });

    await check('No uncaught browser errors', async () => assert.deepEqual(runtimeErrors, []));
  } finally { await browser.close(); }

  const failed = results.filter(result => result.status === 'FAIL');
  console.log(JSON.stringify({ url, browserVersion, testedAt: new Date().toISOString(),
    limitations: ['Chromium on a computer; touch and phone dimensions are emulated, not physical iOS/Android devices.',
      'After advancing the initial grace period the journey uses normal game time and keyboard input; later reset and touch checks position Gully beside the toilet as test setup.'],
    passed: results.length - failed.length, failed: failed.length, results }, null, 2));
  if (failed.length) process.exitCode = 1;
}

main().catch(error => { console.error(error); process.exitCode = 1; });
