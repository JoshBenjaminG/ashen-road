/* The card info demo: a small looping scene of what a card does, drawn in hard pixels on a 2D canvas. Kit on her
   side of a 6×3 board, a Hollow Conscript on the other, the card's tiles lit, and the blow landing on the timing the
   fight uses (STRIKE, LOB_MS, MULTI_MS). The card's tiles light up a moment before she moves (a preview: in a fight
   only enemy attacks are telegraphed) and flash when the blow lands.
   createCardDemo(sheet) -> { play(canvas, card, { at }), stop() }; with `at` (ms into the loop) it draws one still frame. */
import { cardTiles } from '../combat/shapes.js';
import { SEQ, STRIKE, LOB_MS, MULTI_MS } from '../combat/fight.js';
import { recolour } from '../render/sprite.js';
import { VARIANTS } from '../../content/variants.js';

export const DW = 240, DH = 118;
const TW = 36, TH = 15, X0 = (DW - 6 * TW) / 2, Y0 = 70, LOOP = 2400, T_ACT = 450;
const tx = c => X0 + c * TW + TW / 2, ty = r => Y0 + r * TH + 11;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// a 3×5 pixel font for numbers
const GL = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111',
  6: '111100111101111', 7: '111001001010010', 8: '111101111101111', 9: '111101111001111', '+': '000010111010000', '×': '000101010101000' };
function digits(g, s, x, y, col) {
  s = String(s); x = Math.round(x - s.length * 2);
  for (const ch of s) { const b = GL[ch]; if (b) for (let i = 0; i < 15; i++) if (b[i] === '1') {
    g.fillStyle = '#0b090e'; g.fillRect(x + i % 3 + 1, y + (i / 3 | 0) + 1, 1, 1); g.fillStyle = col; g.fillRect(x + i % 3, y + (i / 3 | 0), 1, 1); } x += 4; }
}
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };

export function createCardDemo(sheet) {
  const A = sheet.meta.anims, F = sheet.meta.frames;
  const kitImg = recolour(sheet, null), foeImg = recolour(sheet, VARIANTS.conscript.swap);
  const CELLS = { slash: A.kick.cells, thrust: A.palm.cells, cast: A.rising.cells };
  let raf = 0, cv = null, g = null, card = null, plan = null, t0 = 0;
  const tc = document.createElement('canvas'), tg = tc.getContext('2d');   // scratch, for the hit flash

  function sprite(img, cell, x, y, flip, tint) {
    const f = F[cell]; if (!f) return;
    const ax = flip ? f.w - f.ax : f.ax, dx = Math.round(x - ax), dy = Math.round(y - f.ay);
    let src = img, sx = f.x, sy = f.y;
    if (tint) {                                        // a white hit flash, cut to the sprite's own pixels
      tc.width = f.w; tc.height = f.h; tg.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
      tg.globalCompositeOperation = 'source-atop'; tg.fillStyle = tint; tg.fillRect(0, 0, f.w, f.h); tg.globalCompositeOperation = 'source-over';
      src = tc; sx = 0; sy = 0;
    }
    g.save(); if (flip) { g.translate(dx + f.w, dy); g.scale(-1, 1); g.drawImage(src, sx, sy, f.w, f.h, 0, 0, f.w, f.h); } else g.drawImage(src, sx, sy, f.w, f.h, dx, dy, f.w, f.h);
    g.restore();
  }
  function cellAt(seq, cells, t) { let acc = 0; for (let i = 0; i < cells.length; i++) { acc += seq[i] || 60; if (t < acc) return cells[i]; } return null; }

  /* where Kit stands and where the foe stands, so the card has something to hit */
  function layout(c) {
    let best = { pc: 1, n: -1, tiles: [] };
    for (const pc of [2, 1, 0]) { const t = cardTiles(c, pc, 1).filter(([x]) => x >= 3); if (t.length > best.n) best = { pc, n: t.length, tiles: t }; }
    let pc = best.pc;
    if (c.step) pc = Math.max(0, Math.min(2, c.step > 0 ? 1 : 2));
    const land = Math.max(0, Math.min(2, pc + (c.step || 0)));
    const tiles = c.dmg ? cardTiles(c, land, 1) : [];
    const onFoe = tiles.filter(([x]) => x >= 3), mid = onFoe.filter(([, y]) => y === 1).sort((a, b) => b[0] - a[0]);
    const foe = mid[0] || onFoe[0] || [4, 1];          // the farthest tile it reaches on her row, to show the reach
    return { pc, land, tiles, foe };
  }

  function draw(now, still) {
    if (still == null) raf = requestAnimationFrame(draw);
    const t = still != null ? still : (now - t0) % LOOP, c = card, P = plan;
    g.fillStyle = '#100d13'; g.fillRect(0, 0, DW, DH);
    for (let y = 0; y < Y0 - 4; y += 2) { g.fillStyle = y % 4 ? '#140f17' : '#17111a'; g.fillRect(0, y, DW, 1); }   // a faint dusk band
    // the board
    const anim = c.anim || 'slash', start = T_ACT, cells = CELLS[anim] || CELLS.slash, seq = SEQ[anim] || SEQ.slash;
    const lob = c.fx === 'lob' || /^lob/.test(c.shape || ''), hits = Math.max(1, c.hits || 1);
    const strike = start + (STRIKE[anim] || 55) + (lob ? LOB_MS : 0);
    const pre = start - 260, lit = c.dmg && t >= pre && t < strike + 200 + MULTI_MS * (hits - 1), flash = c.dmg && t >= strike && t < strike + 160 + MULTI_MS * (hits - 1);
    for (let r = 0; r < 3; r++) for (let col = 0; col < 6; col++) {
      const x = X0 + col * TW, y = Y0 + r * TH, mine = col < 3;
      g.fillStyle = mine ? '#3a2522' : '#232838'; g.fillRect(x + 1, y + 1, TW - 2, TH - 2);
      g.fillStyle = mine ? '#5a3a30' : '#3a4256'; g.fillRect(x + 1, y + 1, TW - 2, 1);
      g.fillStyle = '#0b090e'; g.fillRect(x + 1, y + TH - 2, TW - 2, 1);
      if (lit && P.tiles.some(([a, b]) => a === col && b === r)) {
        if (flash) { g.fillStyle = hexA(c.c || '#e0bf62', .9); g.fillRect(x + 1, y + 1, TW - 2, TH - 2); }
        else for (let py = 1; py < TH - 2; py++) for (let px = 1; px < TW - 1; px++) {      // dithered telegraph
          const k = BAYER[(py & 3) * 4 + (px & 3)], phase = Math.min(1, (t - pre) / Math.max(1, strike - pre));
          if (k < 4 + phase * 6) { g.fillStyle = hexA(c.c || '#e0bf62', .55); g.fillRect(x + px, y + py, 1, 1); }
        }
      }
    }
    // Kit: idle, then the card's animation; step cards move her first
    const kitC = t >= start && c.step ? P.land : P.pc;
    let kc = A.idle.cells[Math.floor(t / A.idle.ms) % A.idle.cells.length];
    if (t >= start) { const k = cellAt(seq, cells, t - start); if (k != null) kc = k; }
    if (c.guard && t >= start + 300 && t < start + 1300) kc = A.guard.cells[0];
    if (c.step && t >= start && t < start + 90) {            // a ghost on the tile she left
      g.globalAlpha = .35; sprite(kitImg, A.step.cells[1], tx(P.pc), ty(1), false); g.globalAlpha = 1;
    }
    sprite(kitImg, kc, tx(kitC), ty(1), false);
    // the foe: flinches on each hit; against a guard card it swings at her
    const [fc, fr] = P.foe;
    let hitNow = false; for (let h = 0; h < hits; h++) { const at = strike + MULTI_MS * h; if (t >= at && t < at + 160) hitNow = true; }
    const landed = c.dmg && P.tiles.some(([a, b]) => a === fc && b === fr);
    let fcell = A.idle.cells[Math.floor((t + 300) / A.idle.ms) % A.idle.cells.length], fdx = 0;
    if (landed && hitNow) { fcell = A.hurt.cells[0]; fdx = 2; }
    const swing = c.guard && !c.dmg ? start + 700 : -1;
    if (swing > 0 && t >= swing && t < swing + 500) { const k = cellAt(SEQ.thrust, A.palm.cells, t - swing); if (k != null) fcell = k; }
    sprite(foeImg, fcell, tx(fc) + fdx, ty(fr), true, landed && hitNow && t < strike + 70 + MULTI_MS * (hits - 1) ? 'rgba(255,255,255,.85)' : null);
    // effects
    const col = c.c || '#e0bf62';
    if (c.dmg && (c.shape === 'row' || c.fx === 'beam')) for (let h = 0; h < hits; h++) {
      const at = strike + MULTI_MS * h; if (t < at || t > at + 110) continue;
      const x0 = tx(kitC) + 10, x1 = landed ? tx(fc) : DW, y = ty(1) - 16;
      g.fillStyle = col; g.fillRect(x0, y - 1, x1 - x0, 3); g.fillStyle = '#fff4d6'; g.fillRect(x0, y, x1 - x0, 1);
    }
    if (lob && t >= start + (STRIKE[anim] || 0) && t < strike) {                    // the pot's arc
      const k = (t - start - (STRIKE[anim] || 0)) / LOB_MS, [lc, lr] = P.tiles.length ? P.tiles.find(([, y]) => y === 1) || P.tiles[0] : [kitC + 3, 1];
      const x = tx(kitC) + (tx(lc) - tx(kitC)) * k, y = ty(1) - 20 + (ty(lr) - 6 - (ty(1) - 20)) * k - Math.sin(k * Math.PI) * 26;
      g.fillStyle = '#0b090e'; g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 5, 5); g.fillStyle = col; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
    }
    if (c.dmg && t >= strike && t < strike + 420 + MULTI_MS * (hits - 1)) {             // damage numbers rise from the foe
      for (let h = 0; h < hits; h++) { const at = strike + MULTI_MS * h; if (t < at || !landed) continue;
        const k = (t - at) / 420; if (k > 1) continue; digits(g, c.dmg, tx(fc) + h * 6, ty(fr) - 44 - k * 10 - h * 3, '#fff4d6'); }
    }
    if (c.heal && t >= start + 200 && t < start + 1100) {
      const k = (t - start - 200) / 900; digits(g, '+' + c.heal, tx(kitC), ty(1) - 50 - k * 10, '#b9e07a');
      for (let i = 0; i < 6; i++) { const px = tx(kitC) - 10 + (i * 37 % 21), py = ty(1) - 6 - ((t / 6 + i * 13) % 40); g.fillStyle = '#b9e07a'; g.fillRect(px, py, 1, 2); }
    }
    if (c.guard && t >= start + 300 && t < start + 1300) {                             // the ward: a dithered ring around her
      const R = 15, cx = tx(kitC), cy = ty(1) - 22;
      for (let a = 0; a < 48; a++) { if ((a + (t / 60 | 0)) % 3 === 0) continue; const x = Math.round(cx + Math.cos(a / 48 * 6.283) * R), y = Math.round(cy + Math.sin(a / 48 * 6.283) * R * 1.4);
        g.fillStyle = col; g.fillRect(x, y, 1, 1); }
      if (swing > 0 && t >= swing + 60 && t < swing + 200) { g.fillStyle = '#fff4d6'; g.fillRect(cx + R - 1, cy - 4, 2, 9); }
    }
    if (!c.dmg && !c.heal && !c.guard && t >= start && t < start + 900) {               // calm, flask and other self cards: a lift of sparks
      for (let i = 0; i < 8; i++) { const px = tx(kitC) - 12 + (i * 29 % 25), py = ty(1) - 8 - ((t - start) / 9 + i * 7) % 44; g.fillStyle = i % 2 ? col : '#fff4d6'; g.fillRect(px, py, 1, 1); }
    }
  }
  return {
    play(canvas, c, { at } = {}) {
      cancelAnimationFrame(raf); raf = 0; cv = canvas; card = c; plan = layout(c);
      cv.width = DW; cv.height = DH; g = cv.getContext('2d'); g.imageSmoothingEnabled = false; t0 = performance.now();
      if (at != null) draw(0, at); else raf = requestAnimationFrame(draw);
    },
    stop() { cancelAnimationFrame(raf); raf = 0; },
  };
}
