// Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
'use strict';

// High-resolution animated Christmas market huts (Baksturskofinn, Kakókofinn,
// Prjónakofinn, Jólaskrautskofinn) and the crisp Aðventugarðurinn entrance sign.
const HUT_ART = (() => {
  const ready = img => img && img.complete && img.naturalWidth > 0 ? img : null;
  const load = src => {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    return img;
  };
  const sprites = (() => {
    const map = {};
    if (typeof Image !== 'function') return map;
    map.hut2 = [load('../assets/park/huts/hut2_1.png'), load('../assets/park/huts/hut2_2.png')];
    map.hut3 = [load('../assets/park/huts/hut3_1.png'), load('../assets/park/huts/hut3_2.png')];
    map.hut4 = [load('../assets/park/huts/hut4_1.png'), load('../assets/park/huts/hut4_2.png')];
    map.hut5 = [load('../assets/park/huts/hut5_1.png'), load('../assets/park/huts/hut5_2.png')];
    map.sign = load('../assets/park/props/advent_sign.png');
    return map;
  })();

  // Each hut vendor animates on an independent cozy rhythm so the four stalls
  // feel genuinely alive rather than flipping in lockstep.
  const HUT_CONFIG = {
    hut2: { period: 1.55, offset: 0.15, steam: [0.36, 0.56], glint: null },
    hut3: { period: 1.75, offset: 0.62, steam: [0.58, 0.54], glint: null },
    hut4: { period: 1.95, offset: 1.18, steam: null, glint: null },
    hut5: { period: 1.65, offset: 0.91, steam: null, glint: [0.44, 0.52] }
  };

  function drawSign(ctx, { x, y, width, height }) {
    const img = ready(sprites.sign);
    if (!img || !(width > 0 && height > 0)) return false;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, Math.round(x - width / 2), Math.round(y - height), Math.max(1, Math.round(width)), Math.max(1, Math.round(height)));
    ctx.restore();
    return true;
  }

  function drawHut(ctx, { art, x, y, width, height, time = 0, reducedMotion = false }) {
    const pair = sprites[art];
    if (!pair || !(width > 0 && height > 0)) return false;
    const cfg = HUT_CONFIG[art] || HUT_CONFIG.hut2;
    const t = Number.isFinite(time) ? Math.max(0, time) : 0;
    const idx = reducedMotion ? 0 : Math.floor((t + cfg.offset) / cfg.period) % 2;
    const img = ready(pair[idx]) || ready(pair[0]);
    if (!img) return false;

    const left = Math.round(x - width / 2);
    const top = Math.round(y - height);
    const dw = Math.max(1, Math.round(width));
    const dh = Math.max(1, Math.round(height));

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, left, top, dw, dh);

    if (!reducedMotion) {
      // Subtle twinkling warm fairy-light sparkles along the roof eaves.
      const bulbs = [[0.22, 0.27], [0.36, 0.19], [0.50, 0.14], [0.64, 0.19], [0.78, 0.27]];
      const lit = Math.floor((t * 2.2 + cfg.offset * 3)) % bulbs.length;
      const [bu, bv] = bulbs[lit];
      const bx = left + dw * bu, by = top + dh * bv;
      const r = Math.max(1.2, dw * 0.014);
      ctx.fillStyle = 'rgba(255, 240, 178, 0.55)';
      ctx.beginPath(); ctx.arc(bx, by, r * 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffef0';
      ctx.fillRect(Math.round(bx - r * 0.6), Math.round(by - r * 0.6), Math.max(1, Math.round(r * 1.2)), Math.max(1, Math.round(r * 1.2)));

      // Rising warm steam wisps for Baksturskofinn & Kakókofinn.
      if (cfg.steam) {
        const [su, sv] = cfg.steam;
        for (let k = 0; k < 2; k++) {
          const p = ((t * 0.62 + cfg.offset + k * 0.5) % 1);
          const sx = left + dw * su + Math.sin(p * Math.PI * 2 + k) * dw * 0.025;
          const sy = top + dh * sv - p * dh * 0.15;
          const sr = Math.max(1, dw * (0.016 + p * 0.015));
          ctx.fillStyle = 'rgba(255, 248, 232, ' + ((1 - p) * 0.42).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Gentle golden star sparkle in Jólaskrautskofinn when holding the star.
      if (cfg.glint && idx === 1) {
        const [gu, gv] = cfg.glint;
        const pulse = 0.55 + 0.45 * Math.sin(t * 7);
        const gx = left + dw * gu, gy = top + dh * gv;
        const gr = Math.max(1.5, dw * 0.032) * pulse;
        ctx.strokeStyle = 'rgba(255, 247, 194, ' + (0.85 * pulse).toFixed(3) + ')';
        ctx.lineWidth = Math.max(1, dw * 0.008);
        ctx.beginPath();
        ctx.moveTo(gx - gr, gy); ctx.lineTo(gx + gr, gy);
        ctx.moveTo(gx, gy - gr); ctx.lineTo(gx, gy + gr);
        ctx.stroke();
      }
    }
    ctx.restore();
    return true;
  }

  return Object.freeze({ drawHut, drawSign });
})();
