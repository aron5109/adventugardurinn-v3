#!/usr/bin/env node
// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// Browser regression checks for the prototype, offline bundle or published game.
// Install Playwright and its Chromium browser, then run:
//   node tools/check_speech.cjs [URL-or-HTML-path]
// CHROMIUM_PATH selects an existing Chromium binary. SPEECH_SCREENSHOTS optionally
// selects an output directory for visual inspection; screenshots are not test fixtures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const input = process.argv[2] || path.join(__dirname, '../prototype/gardur.html');
const url = /^(https?|file):/.test(input) ? input : pathToFileURL(path.resolve(input)).href;
const screenshots = process.env.SPEECH_SCREENSHOTS;
const results = [];
const runtimeErrors = [];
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
  } catch (error) {
    results.push({ name, status: 'FAIL', detail: error.message });
    console.error(`FAIL ${name} — ${error.message}`);
  }
}

async function main() {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    args: ['--no-sandbox'],
  });
  try {
    const page = await browser.newPage({ viewport: viewports[0] });
    page.setDefaultTimeout(8000);
    page.on('pageerror', error => runtimeErrors.push(error.message));
    await page.goto((url)+'?debug=1', { waitUntil: 'load' });
    await page.locator('#begin').click();
    const startedAt = Date.now();
    await page.locator('#confirm').click();
    await page.waitForFunction(() => active && images.ground && images.sprites);

    // Capture actual Canvas operations rather than recreating the layout algorithm.
    await page.evaluate(() => {
      window.__readSpeechRender = () => {
        const text = [], vertices = [];
        const originals = { fillText: ctx.fillText, moveTo: ctx.moveTo, lineTo: ctx.lineTo };
        ctx.fillText = function (value, x, y, ...rest) {
          const metrics = this.measureText(value);
          text.push({ value, x, y, width: metrics.width, color: this.fillStyle,
            top: y - metrics.actualBoundingBoxAscent,
            bottom: y + metrics.actualBoundingBoxDescent });
          return originals.fillText.call(this, value, x, y, ...rest);
        };
        for (const name of ['moveTo', 'lineTo']) {
          ctx[name] = function (x, y) {
            vertices.push({ x, y });
            return originals[name].call(this, x, y);
          };
        }
        try { drawSpeech(); } finally { Object.assign(ctx, originals); }
        const bounds = vertices.length ? {
          left: Math.min(...vertices.map(point => point.x)),
          right: Math.max(...vertices.map(point => point.x)),
          top: Math.min(...vertices.map(point => point.y)),
          bottom: Math.max(...vertices.map(point => point.y)),
        } : null;
        const tail = vertices.length ? vertices.reduce((a, b) => b.y > a.y ? b : a) : null;
        return { text, bounds, tail, canvas: { width: scene.width, height: scene.height },
          player: { x: player.x, y: player.y, screen: project(player.x, player.y) },
          scale: camera.scale, speech, clock, speechUntil, nextSpeech };
      };
    });

    await check('First automatic bubble appears after the opening hint of actual play', async () => {
      await page.waitForFunction(() => speech && clock < speechUntil, undefined, { timeout: 18000 });
      const elapsed = Date.now() - startedAt;
      const state = await page.evaluate(() => ({ clock, speech, idle: dialogue.gully.idle }));
      assert.ok(elapsed >= 2500, `Appeared after only ${elapsed} ms`);
      assert.ok(state.clock >= 9 && state.clock < 10.5, `Unexpected game clock ${state.clock}`);
      assert.ok(state.idle.includes(state.speech));
      return `${elapsed} ms wall time; game clock ${state.clock.toFixed(2)} s`;
    });

    const nameColors = {};
    for (const [character, count] of [['gully', 20], ['raven', 41]]) {
      await page.setViewportSize(viewports[0]);
      await page.locator('#open-settings').click();
      await page.locator('#quit').click();
      await page.locator(`label[for="${character === 'gully' ? 'Gully' : 'Raven'}"]`).click();
      await page.locator('#confirm').click();

      await check(`${character}: complete T sequence, wrap and keyboard repeat guard`, async () => {
        const lines = await page.evaluate(() => [...dialogue[player.character].idle, ...dialogue[player.character].events]);
        assert.equal(lines.length, count);
        for (let i = 0; i <= count; i++) {
          await page.keyboard.press('t');
          const actual = await page.evaluate(() => speech);
          assert.equal(actual, lines[i % lines.length], `T line ${i + 1}`);
        }
        const before = await page.evaluate(() => testIndex);
        await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 't', repeat: true })));
        assert.equal(await page.evaluate(() => testIndex), before, 'Holding T must not skip lines');
        return `${count} lines + wrap checked`;
      });

      await check(`${character}: visible duration, automatic gap, last-five exclusion and idle-only selection`, async () => {
        const samples = await page.evaluate(() => {
          const records = [];reports.reset();
          resetSpeech();
          for (let i = 0; i < 200; i++) {
            const previous = recentSpeech.slice();
            clock = nextSpeech;
            const render = window.__readSpeechRender();
            records.push({ speech, previous, history: recentSpeech.slice(),
              duration: speechUntil - clock, gap: nextSpeech - speechUntil,
              rendered: render.text.length > 1,
              idle: dialogue[player.character].idle.includes(speech) });
          }
          const end = speechUntil;
          clock = end - 0.01;
          const beforeExpiry = window.__readSpeechRender().text.length;
          clock = end;
          const atExpiry = window.__readSpeechRender().text.length;
          resetSpeech();
          return { records, beforeExpiry, atExpiry };
        });
        for (const sample of samples.records) {
          assert.ok(sample.duration >= 3 - 1e-8 && sample.duration <= 5 + 1e-8);
          assert.ok(sample.gap >= 25 - 1e-8 && sample.gap <= 45 + 1e-8);
          assert.ok(!sample.previous.includes(sample.speech), `Repeated ${sample.speech}`);
          assert.ok(sample.history.length <= 5);
          assert.ok(sample.idle && sample.rendered);
        }
        assert.ok(samples.beforeExpiry > 1);
        assert.equal(samples.atExpiry, 0);
        return '200 accelerated automatic lines; 3–5 s visible, 25–45 s silence';
      });

      for (const viewport of viewports) {
        await page.setViewportSize(viewport);
        await page.evaluate(() => resize());
        await check(`${character}: all rendered text fits at ${viewport.width}×${viewport.height}`, async () => {
          const renders = await page.evaluate(() => {
            const lines = [...dialogue[player.character].idle, ...dialogue[player.character].events];
            return lines.map(line => { sayLine(line); return window.__readSpeechRender(); });
          });
          for (const render of renders) {
            assert.ok(render.bounds, `No bubble for ${render.speech}`);
            assert.ok(render.bounds.left >= 0 && render.bounds.right <= render.canvas.width);
            assert.ok(render.bounds.top >= 0 && render.bounds.bottom <= render.canvas.height);
            const shown = render.text.slice(1).map(item => item.value).join(' ');
            assert.equal(shown, render.speech, 'Rendered text loses part of the line');
            for (const text of render.text) {
              assert.ok(text.x >= render.bounds.left, `Text starts outside bubble: ${text.value}`);
              assert.ok(text.x + text.width <= render.bounds.right, `Text extends outside bubble: ${text.value}`);
              assert.ok(text.top >= render.bounds.top && text.bottom <= render.bounds.bottom - 9,
                `Text extends vertically outside bubble: ${text.value}`);
            }
          }
          nameColors[character] = renders[0].text[0].color;
          if (screenshots && ['desktop', 'small-mobile', 'landscape'].includes(viewport.name)) {
            await page.evaluate(() => {
              sayLine([...dialogue[player.character].idle, ...dialogue[player.character].events]
                .reduce((a, b) => a.length > b.length ? a : b));
              draw(); drawSpeech();
            });
            fs.mkdirSync(screenshots, { recursive: true });
            await page.screenshot({ path: path.join(screenshots, `${character}-${viewport.name}.png`) });
          }
          return `${count} complete strings, actual Canvas metrics`;
        });
      }

      await page.setViewportSize(viewports[0]);
      await check(`${character}: bubble follows actual walking`, async () => {
        await page.evaluate(() => { resetPosition(); sayLine(dialogue[player.character].idle[0]); });
        const before = await page.evaluate(() => ({ x: player.x, y: player.y, step: player.step }));
        await page.keyboard.down('ArrowUp');
        try {
          await page.waitForFunction(step => player.step > step + 12, before.step);
          const render = await page.evaluate(() => window.__readSpeechRender());
          assert.ok(Math.hypot(render.player.x - before.x, render.player.y - before.y) > 10);
          assert.ok(render.text.length > 1);
          assert.ok(Math.abs(render.tail.x - render.player.screen[0]) < 1);
          assert.ok(render.tail.y < render.player.screen[1]);
        } finally { await page.keyboard.up('ArrowUp'); }
      });

      await check(`${character}: bubble follows 70%, 150% and 160% camera zoom`, async () => {
        const rendered = [];
        for (const zoom of [70, 150, 160]) {
          await page.locator('#open-settings').click();
          await page.locator('#zoom').fill(String(zoom));
          await page.locator('#zoom').dispatchEvent('input');
          await page.locator('#settings .close').click();
          await page.waitForFunction(() => Math.abs(camera.scale - targetScale) < 0.001);
          await page.keyboard.press('t');
          const render = await page.evaluate(() => window.__readSpeechRender());
          assert.ok(render.text.length > 1);
          assert.ok(Math.abs(render.tail.x - render.player.screen[0]) < 1);
          assert.ok(render.tail.y < render.player.screen[1]);
          rendered.push(render);
        }
        assert.ok(rendered.at(-1).scale > rendered[0].scale);
        assert.ok(rendered.at(-1).tail.y < rendered[0].tail.y, 'Bubble must rise with enlarged character');
      });

      await check(`${character}: map/settings pause clock and suppress T, restart resets sequence`, async () => {
        await page.locator('#open-map').click();
        const beforeMap = await page.evaluate(() => ({ clock, testIndex }));
        await page.keyboard.press('t');
        await page.evaluate(() => new Promise(resolve => {
          let frames = 0;
          const frame = () => ++frames === 12 ? resolve() : requestAnimationFrame(frame);
          requestAnimationFrame(frame);
        }));
        const afterMap = await page.evaluate(() => ({ clock, testIndex }));
        assert.deepEqual(afterMap, beforeMap);
        await page.keyboard.press('m');
        assert.equal(await page.locator('#map-dialog').getAttribute('open'), null);
        await page.locator('#open-settings').click();
        const before = await page.evaluate(() => ({ clock, testIndex }));
        await page.keyboard.press('t');
        await page.evaluate(() => new Promise(resolve => {
          let frames = 0;
          const frame = () => ++frames === 12 ? resolve() : requestAnimationFrame(frame);
          requestAnimationFrame(frame);
        }));
        const after = await page.evaluate(() => ({ clock, testIndex }));
        assert.deepEqual(after, before);
        await page.locator('#restart').click();
        const state = await page.evaluate(() => ({ speech, testIndex, recentSpeech: recentSpeech.slice() }));
        assert.equal(state.speech, '');
        assert.equal(state.testIndex, 0);
        assert.deepEqual(state.recentSpeech, []);
        await page.keyboard.press('t');
        assert.ok(await page.evaluate(() => speech === dialogue[player.character].idle[0]));
      });
    }

    await check('Character name colors are different', async () => assert.notEqual(nameColors.gully, nameColors.raven));
    await check('No uncaught browser errors', async () => assert.deepEqual(runtimeErrors, []));
  } finally { await browser.close(); }

  const failed = results.filter(result => result.status === 'FAIL');
  console.log(JSON.stringify({ url, passed: results.length - failed.length, failed: failed.length, results }, null, 2));
  if (failed.length) process.exitCode = 1;
}

main().catch(error => { console.error(error); process.exitCode = 1; });
