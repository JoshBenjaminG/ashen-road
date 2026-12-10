/* Act 1: the neon city, a wet street at night in the rain. Built for what the fight camera sees: a band from the
   ground to about 2.5 high, 3 to 15 behind the board.
   The board is steel deck plating with light in its seams, cyan on the player's side and magenta on the enemy's, set on a
   grated strip between two neon light pylons. Behind it: a kerb, then a two-lane street where hover cars glide, steam
   rising from a grate. Across the street a row of shopfronts at ground level (a ramen shop with its curtain and red
   lanterns, an arcade, a convenience store, a pharmacy, a shuttered shop, a bar) throws coloured light on the wet
   asphalt, where it lies in shimmering streaks. Behind them a railway on a viaduct, where a train passes now and then.
   A bus shelter with a glowing ad on the right, vending machines on the left. The stage asks the renderer for its own
   tilt-shift and a cold night grade (post). */
import * as THREE from 'three';
import { T } from '../tuning.js';
import { P, lambert, tex, far, backdrop, box, skyPaint, silhouette } from './envkit.js';

const H = P.hex;
const NEON = ['#ff3aa8', '#3ad6ff', '#ffb347', '#b86bff', '#5affc8'];

// ---- painters ----------------------------------------------------------------------------------------------------------
/* blocky glyphs in a frame (a made-up script), lit in one colour on black: neon signs */
function glyphs(seed, c, cols, rows, frame = true) {
  const r = P.rng(seed), col = H(c), cells = [];
  for (let k = 0; k < cols * rows; k++) { const g = []; for (let i = 0; i < 9; i++) g.push(r() < .55); cells.push(g); }
  const W = cols * 4 + 3, Hh = rows * 5 + 3;
  return P.paint(W, Hh, (x, y) => {
    if (frame && (x === 0 || y === 0 || x === W - 1 || y === Hh - 1)) return col;
    const gx = (x - 2) % 4, gy = (y - 2) % 5, cx = (x - 2) / 4 | 0, cy = (y - 2) / 5 | 0;
    if (x < 2 || y < 2 || cx >= cols || cy >= rows || gx === 3 || gy === 4) return [0, 0, 0];
    return cells[cy * cols + cx][gx + Math.min(2, gy) * 3] ? col : [0, 0, 0];
  });
}
/* a shop window seen from the street, lit from inside: kind 'shelves' (a store), 'arcade', 'ramen', 'bar', 'pharmacy' */
function windowTex(kind, seed) {
  const r = P.rng(seed), W = 48, Hh = 24;
  const base = { shelves: ['#cfe8ff', '#eaf6ff'], arcade: ['#2a0a3a', '#4a1260'], ramen: ['#ffb060', '#ffd090'], bar: ['#3a1450', '#6a2a80'], pharmacy: ['#c8f8e0', '#e8fff4'] }[kind];
  const prods = ['#ff3a5a', '#3a8aff', '#ffd040', '#3ad07a', '#ff8a2a', '#c86aff'];
  return P.paint(W, Hh, (x, y) => {
    if (x < 1 || x > W - 2 || y < 1 || y > Hh - 2 || x % 16 === 0) return [24, 26, 34];                    // the frame and mullions
    if (kind === 'shelves' || kind === 'pharmacy') { if (y % 6 === 5) return H('#8a9ab0'); if (y % 6 > 1 && (x * 7 + (y / 6 | 0) * 3) % 5 < 3) return H(prods[((x / 2 | 0) + (y / 6 | 0)) % 6]); }
    if (kind === 'arcade') { const sx = x % 16, sy = y; if (sx > 2 && sx < 13 && sy > 4 && sy < 14) return H(NEON[((x / 16 | 0) + (y + (x / 3 | 0)) ) % 5]); if (sy > 15 && sx > 4 && sx < 11) return [30, 10, 40]; }
    if (kind === 'ramen') { if (y > 15) return y === 16 ? H('#6a3a1a') : [60, 32, 18]; if (y > 8 && (x % 7 < 3) && y < 15) return [50, 24, 16]; }   // the counter, and diners' backs
    if (kind === 'bar') { if (y > 17) return [40, 16, 40]; if (y > 6 && y < 10 && x % 4 === 1) return H('#ffb347'); if (y > 10 && y < 16 && x % 6 === 2) return [20, 8, 24]; }
    return P.ramp(base.map(H), .4 + (y / Hh) * .4 + (r() - .5) * .1, x, y);
  });
}
/* concrete panels with stains and a few tiles */
function facadeTex(seed, pal) {
  const r = P.rng(seed), S = 32, n = P.noise2(S, S, 6, r), st = P.noise2(S, S, 3, r), pals = pal.map(H);
  return P.paint(S, S, (x, y) => (x % 16 === 0 || y % 16 === 0 ? [12, 12, 18] : P.ramp(pals, .3 + n(x, y) * .4 - (st(x, y) > .7 && y > 8 ? .25 : 0), x, y)));
}
/* a roll-down shutter, corrugated, with a tag sprayed on it */
function shutterTex() {
  const r = P.rng(611), n = P.noise2(48, 32, 8, r);
  return P.paint(48, 32, (x, y) => { const tag = Math.abs(Math.sin(x * .25) * 5 + 16 - y) < 1.4 && x > 6 && x < 40;
    if (tag) return H(x < 22 ? '#ff3aa8' : '#5affc8');
    return P.ramp(['#2a2c34', '#3a3c46', '#4c4e58', '#5e606a'].map(H), (y % 3 === 0 ? .15 : .55) + (n(x, y) - .5) * .3, x, y); });
}
/* a cloth curtain (noren) in three strips, indigo with a white mark */
function norenTex() {
  return P.paint(24, 16, (x, y) => { if (x % 8 === 0 && y > 3) return [0, 0, 0, 0]; if (y > 14 && (x + y) % 3 === 0) return [0, 0, 0, 0];
    if (Math.hypot(x - 12, y - 7) < 3.5 && Math.hypot(x - 12, y - 7) > 2) return H('#f0ece0'); return P.ramp(['#141a3a', '#1e2650', '#2a346a'].map(H), .4 + (y < 3 ? .4 : 0), x, y); });
}
/* a red paper lantern */
function lanternTex() {
  return P.paint(10, 14, (x, y) => (y < 2 || y > 11 ? [24, 18, 18] : P.ramp(['#7a1410', '#b8241a', '#e8442a', '#ff7a4a'].map(H), .9 - Math.abs(x - 4.5) / 6 - (y % 3 === 0 ? .2 : 0), x, y)));
}
/* a train car's side: dark panels, a strip of lit windows with people in some */
function trainTex() {
  return P.paint(64, 16, (x, y) => { if (y < 2 || y > 13) return [30, 32, 40]; if (y === 12) return H('#3ad6ff');
    if (y > 3 && y < 10 && x % 8 > 1) return (x * 7 % 11 < 3 && y > 5) ? [40, 34, 44] : H(y < 6 ? '#fff0c8' : '#ffd890'); return [44, 48, 60]; });
}
/* a streak of reflected light on wet asphalt: bright at the far end, broken by ripples, fading toward the camera */
function streakTex() {
  return P.paint(16, 64, (x, y) => { const a = (1 - y / 64) * (1 - Math.abs(x - 7.5) / 8) * ((y % 7 === 3 || (y + x) % 11 === 0) ? .35 : 1); return [255, 255, 255, Math.round(255 * Math.max(0, a))]; });
}
/* soft steam (smooth, like the fog) */
function steamTex() {
  const r = P.rng(612), n = P.noise2(32, 64, 8, r);
  return P.paint(32, 64, (x, y) => { const a = Math.max(0, 1 - Math.hypot((x - 15.5) / 16, (y - 40) / 34)) * (.6 + n(x, y) * .6) * Math.min(1, (64 - y) / 10); return [220, 224, 240, Math.round(255 * Math.min(1, a))]; });
}

export function neonCity() {
  const group = new THREE.Group(), fog = new THREE.FogExp2(0x140e24, .024), rand = P.rng(77);
  const add = o => (group.add(o), o);
  const lights = [];                                                       // coloured lights that flicker now and then
  const plight = (c, i, d, x, y, z) => { const l = add(new THREE.PointLight(new THREE.Color(c), i, d, 2)); l.position.set(x, y, z); return l; };

  // ---- light: a dim cold sky, a pale light from above the towers; the city's own colours do the rest -------------------------
  const hemi = add(new THREE.HemisphereLight(0x5a4a8a, 0x14121e, T.sky * 1.15));
  const key = new THREE.DirectionalLight(0x8aa0ff, T.moon * .45);
  key.position.set(-6, 11, -6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 8, bottom: -8, near: 1, far: 40 }); key.shadow.bias = -.0006; key.shadow.normalBias = .02;
  add(key); add(key.target);

  // ---- far away (seen from the run's screens, pulled back): the sky and the towers --------------------------------------------
  backdrop(group, far(skyPaint({ seed: 71, pal: ['#05040b', '#0b0818', '#140c26', '#221038', '#3a1446', '#5a1a50', '#7a2456'], bands: .25, curve: 1.8 })), 180, 27, 6, 8.5, -62);
  const towers = (seed, w, h, n, minH, maxH, lit, color) => {
    const r = P.rng(seed), bs = [];
    for (let k = 0; k < n; k++) bs.push({ x: r() * w | 0, bw: 8 + (r() * 22 | 0), bh: h * (minH + r() * (maxH - minH)), c: NEON[r() * NEON.length | 0], band: r() < .4 ? 4 + (r() * 30 | 0) : -1 });
    const top = x => { let t = 0; for (const b of bs) if (x >= b.x && x < b.x + b.bw) t = Math.max(t, b.bh); return t; };
    return silhouette({ w, h, color, top, lit: (x, y) => {
      for (const b of bs) if (x >= b.x && x < b.x + b.bw && y > h - b.bh) { const lx = x - b.x, ly = y - (h - b.bh);
        if (b.band >= 0 && (ly === b.band || ly === b.band + 1) && lx > 0 && lx < b.bw - 1) return H(b.c);
        if (lx % 3 === 1 && ly % 4 === 2 && P.rng(x * 31 + y * 7 + seed)() < lit) return H(P.rng(x + y * 9)() < .6 ? '#ffd9a0' : NEON[(x + y) % NEON.length]); }
      return null; } });
  };
  backdrop(group, far(towers(72, 512, 128, 34, .35, .95, .22, '#0b0914')), 120, 30, 0, 9, -42, { alpha: true });
  backdrop(group, far(towers(73, 512, 96, 22, .3, .8, .3, '#07060c')), 64, 12, -2, 5.2, -22, { alpha: true, fog: true });

  // ---- the street: wet asphalt, a grated strip under the board, a kerb, lane markings --------------------------------------------
  const asphalt = P.paint(64, 64, (() => { const r = P.rng(74), n1 = P.noise2(64, 64, 16, r), n2 = P.noise2(64, 64, 4, r), pal = ['#08080d', '#0e0e16', '#15151f', '#1d1d2a', '#282838'].map(H);
    return (x, y) => { const pd = n1(x + 9, y + 3); if (pd > .64) return P.ramp(['#141c34', '#20244a', '#3a2450', '#283a64', '#46588a'].map(H), (pd - .64) * 3 + n2(x, y) * .3, x, y);
      return P.ramp(pal, .25 + .4 * n1(x, y) + .3 * n2(x, y), x, y); }; })());
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(80, 50), new THREE.MeshLambertMaterial({ map: tex(asphalt, { repeat: [80, 50] }), emissive: 0x05050c })));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.02, -10); ground.receiveShadow = true;
  const grate = P.paint(32, 32, (x, y) => { const g = x % 8 === 0 || y % 8 === 0, h = (x + y) % 8 === 4;
    return g ? [12, 12, 18] : P.ramp(['#1e2030', '#2a2d40', '#363a50'].map(H), h ? .9 : .35 + (x % 8) / 20, x, y); });
  const strip = add(new THREE.Mesh(new THREE.PlaneGeometry(14, 4.6), lambert(tex(grate, { repeat: [14, 4.6] }))));
  strip.rotation.x = -Math.PI / 2; strip.position.set(0, -.005, .1); strip.receiveShadow = true;
  const kerbTex = tex(P.paint(32, 8, (x, y) => (x % 16 === 0 ? [20, 20, 26] : y < 2 ? H('#6a6a78') : P.ramp(['#2e2e38', '#3a3a46', '#484856'].map(H), .4 + ((x * 5 + y) % 7) / 20, x, y))), { repeat: [20, 1] });
  box(group, lambert(kerbTex), 40, .14, .3, 0, .07, -2.75);
  const amber = new THREE.MeshBasicMaterial({ color: 0x7a5a20 });
  for (let x = -19; x < 19; x += 1.6) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(.8, .07), amber)); m.rotation.x = -Math.PI / 2; m.position.set(x, -.003, -6.15); }
  for (const z of [-3.3, -8.3]) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(40, .05), new THREE.MeshBasicMaterial({ color: 0x5a5a66 }))); m.rotation.x = -Math.PI / 2; m.position.set(0, -.003, z); }
  box(group, lambert(kerbTex), 40, .14, .3, 0, .07, -8.55);                // the far kerb; the pavement beyond
  const pave = add(new THREE.Mesh(new THREE.PlaneGeometry(40, 1.2), lambert(tex(P.paint(16, 16, (x, y) => (x % 8 === 0 || y % 8 === 0 ? [18, 18, 24] : P.ramp(['#22222c', '#2c2c38', '#363644'].map(H), .5 + ((x + y * 3) % 5) / 12, x, y))), { repeat: [40, 1.2] }))));
  pave.rotation.x = -Math.PI / 2; pave.position.set(0, .13, -9.25); pave.receiveShadow = true;

  // ---- the board: steel deck plates with tread, rivets, and light in the seams -----------------------------------------------
  const plate = (seed, side) => {
    const r = P.rng(seed), S = 60, pal = (side === 'player' ? ['#1a1e28', '#232836', '#2d3344', '#3a4154', '#4a5266'] : ['#221a24', '#2e2230', '#3a2c3c', '#48364a', '#58425a']).map(H), n = P.noise2(S, S, 9, r);
    const map = P.paint(S, S, (x, y) => {
      const e = Math.min(x, y, S - 1 - x, S - 1 - y);
      if (e < 2) return [8, 8, 12];
      if ((x === 6 || x === S - 7) && (y === 6 || y === S - 7)) return H('#6a7488');
      const tread = ((x + y) % 6 === 0 || (x - y + 60) % 6 === 0) && e > 4;
      return P.ramp(pal, .35 + .3 * n(x, y) + (tread ? .25 : 0) + (e < 4 ? .2 : 0), x, y);
    });
    const glow = H(side === 'player' ? '#3ad6ff' : '#ff3aa8');
    const em = P.paint(S, S, (x, y) => { const e = Math.min(x, y, S - 1 - x, S - 1 - y); return e >= 2 && e <= 3 ? glow : [0, 0, 0]; });   // the seam light: solid, two pixels
    return new THREE.MeshLambertMaterial({ map: tex(map, { wrap: false }), emissive: 0xffffff, emissiveMap: tex(em, { wrap: false }), emissiveIntensity: .9 });
  };
  const sideMats = { player: lambert(null, { color: 0x1a1e28 }), enemy: lambert(null, { color: 0x221a24 }) };
  const seamMat = new THREE.MeshLambertMaterial({ color: 0x222222, emissive: 0xffc23a, emissiveIntensity: .7 });

  // a shimmering streak of reflected light on the wet street
  const streakT = tex(streakTex(), { wrap: false, mip: false });
  const streaks = [];
  const streak = (x, z, c, len, w = .5, o = .35) => { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, len), new THREE.MeshBasicMaterial({ map: streakT, color: new THREE.Color(c), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .002, z + len / 2); streaks.push({ m, o, ph: rand() * 6 }); };

  // ---- the light pylons by the board: a slim post with a neon tube, cyan on her side, magenta on theirs ------------------------
  const metal = lambert(null, { color: 0x1c1e26, flatShading: true });
  for (const [x, c] of [[-3.7, '#3ad6ff'], [3.7, '#ff3aa8']]) {
    box(group, metal, .3, .12, .3, x, .06, -1.9); box(group, metal, .12, 2.4, .12, x, 1.25, -1.9); box(group, metal, .22, .08, .22, x, 2.45, -1.9);
    const tube = add(new THREE.Mesh(new THREE.BoxGeometry(.06, 1.8, .06), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.6) }))); tube.position.set(x + (x < 0 ? .1 : -.1), 1.35, -1.82);
    lights.push({ l: plight(c, 2.4, 6, x, 1.4, -1.5), base: 2.4, m: tube, off: 0 });
  }

  // ---- the shopfronts across the street -------------------------------------------------------------------------------------------
  const FZ = -9.95;                                                        // the shopfronts' face
  const facades = [facadeTex(620, ['#14141e', '#1c1c28', '#262634']), facadeTex(621, ['#1a1418', '#241c22', '#30262c']), facadeTex(622, ['#121a1e', '#1a2428', '#243034'])];
  const shopSign = (x, y, w, h, c, seed, cols, rows) => { const t = tex(glyphs(seed, c, cols, rows), { wrap: false, mip: false });
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: 0xb0b0b0 }))); m.position.set(x, y, FZ + .22); return m; };
  const shop = (x, w, kind, c, seed) => {
    const f = new THREE.MeshLambertMaterial({ map: tex(facades[seed % 3], { repeat: [w / 1.6, 2.6 / 1.6] }) });
    box(group, f, w, 2.9, .5, x, 1.45, FZ - .25);
    if (kind === 'shutter') { const s = add(new THREE.Mesh(new THREE.PlaneGeometry(w - .5, 1.5), lambert(tex(shutterTex(), { wrap: false })))); s.position.set(x, .9, FZ + .02); }
    else {
      const win = add(new THREE.Mesh(new THREE.PlaneGeometry(w - .5, 1.25), new THREE.MeshLambertMaterial({ map: tex(windowTex(kind, seed), { wrap: false }), emissive: 0xffffff, emissiveMap: tex(windowTex(kind, seed), { wrap: false }), emissiveIntensity: .6 })));
      win.position.set(x, .88, FZ + .02);
    }
    box(group, metal, w - .3, .08, .5, x, 1.62, FZ + .2);                  // the lintel / awning edge
    const sg = shopSign(x, 1.95, Math.min(w - .4, 2.2), .5, c, seed, 6, 1);
    lights.push({ l: kind === 'shutter' ? null : plight(c, 1.3, 6, x, 1.2, FZ + 1.4), base: 1.3, m: sg, off: 0 });
    return { x, w };
  };
  shop(-8.1, 2.8, 'bar', '#b86bff', 1); shop(-5.2, 2.8, 'pharmacy', '#5affc8', 2); shop(-2.3, 2.8, 'ramen', '#ff3a3a', 3);
  shop(.6, 2.8, 'shelves', '#3ad6ff', 4); shop(3.5, 2.8, 'arcade', '#ff3aa8', 5); shop(6.4, 2.8, 'shutter', '#ffb347', 6); shop(9.3, 2.8, 'shelves', '#ffb347', 7);
  // the ramen shop's curtain and lanterns
  { const n = add(new THREE.Mesh(new THREE.PlaneGeometry(1.4, .5), new THREE.MeshLambertMaterial({ map: tex(norenTex(), { wrap: false }), alphaTest: .5, side: THREE.DoubleSide }))); n.position.set(-2.3, 1.32, FZ + .12);
    for (const s of [-1, 1]) { const l = add(new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, .32, 8), new THREE.MeshLambertMaterial({ map: tex(lanternTex(), { wrap: false }), emissive: 0xff5030, emissiveMap: tex(lanternTex(), { wrap: false }), emissiveIntensity: 1 })));
      l.position.set(-2.3 + s * 1.05, 1.36, FZ + .25); } }
  // the pharmacy's green cross, on a bracket
  { const cross = P.paint(9, 9, (x, y) => ((Math.abs(x - 4) < 2 || Math.abs(y - 4) < 2) ? H('#5affc8') : [0, 0, 0])); const m = add(new THREE.Mesh(new THREE.BoxGeometry(.06, .45, .45), [new THREE.MeshBasicMaterial({ map: tex(cross, { wrap: false }) }), new THREE.MeshBasicMaterial({ map: tex(cross, { wrap: false }) }), metal, metal, metal, metal]));
    m.position.set(-3.95, 2.05, FZ + .6); box(group, metal, .04, .04, .6, -3.95, 2.05, FZ + .28); }
  // vertical signs on poles between the shops
  for (const [x, c, seed] of [[-6.65, '#ffb347', 11], [-.85, '#5affc8', 12], [2.05, '#b86bff', 13], [7.85, '#3ad6ff', 14]]) {
    const t = tex(glyphs(seed, c, 1, 4), { wrap: false, mip: false }); const m = add(new THREE.Mesh(new THREE.PlaneGeometry(.32, 1.3), new THREE.MeshBasicMaterial({ map: t })));
    m.position.set(x, 1.45, FZ + .45); m.rotation.y = .5 * Math.sign(x || 1); box(group, metal, .04, .04, .5, x, 2.05, FZ + .22);
    lights.push({ l: null, base: 1, m, off: 0 });
  }
  // AC units over the shops, dripping
  for (const x of [-8.6, -4.6, -.2, 4.4, 8.8]) box(group, lambert(tex(P.paint(8, 8, (x, y) => (x % 2 === 0 && y > 1 && y < 7 ? [30, 32, 40] : [70, 74, 86])), { wrap: false })), .5, .36, .3, x, 2.4, FZ + .15);

  // ---- the railway on its viaduct, and a train now and then -----------------------------------------------------------------------
  const concrete = lambert(tex(P.paint(16, 16, (x, y) => P.ramp(['#1e1e26', '#282832', '#32323e', '#3e3e4a'].map(H), .35 + ((x * 7 + y * 3) % 5) / 10 + (y < 2 ? .25 : 0), x, y)), { repeat: [10, 1] }));
  box(group, concrete, 44, .3, 1.4, 0, 1.3, -14);                         // the deck
  for (let x = -20; x <= 20; x += 4.5) box(group, concrete, .5, 1.2, .6, x, .6, -14);
  const railLights = [];
  for (let x = -20; x <= 20; x += 1.5) { const m = add(new THREE.Mesh(new THREE.BoxGeometry(.06, .06, .06), new THREE.MeshBasicMaterial({ color: 0xff3a4a }))); m.position.set(x, 1.5, -13.28); railLights.push(m); }
  const trainM = new THREE.MeshLambertMaterial({ map: tex(trainTex(), { repeat: [1, 1] }), emissive: 0xffffff, emissiveMap: tex(trainTex(), { repeat: [1, 1] }), emissiveIntensity: .9 });
  const train = add(new THREE.Group()); for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(3.6, .55, .8), [metal, metal, metal, metal, trainM, metal]); c.position.x = k * 3.75; train.add(c); }
  train.position.set(-40, 1.75, -14); let trainT = 3000;

  // ---- the street furniture: a bus shelter with a lit ad on the right, vending machines on the left -------------------------------
  {
    const glassM = new THREE.MeshLambertMaterial({ color: 0x8ab0d0, transparent: true, opacity: .25, depthWrite: false });
    const sx = 5.4, sz = -3.7;
    for (const dx of [-.9, .9]) box(group, metal, .06, 2, .06, sx + dx, 1, sz - .4);
    box(group, metal, 2, .06, .9, sx, 2.02, sz - .1);
    const back = add(new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), glassM)); back.position.set(sx, 1.1, sz - .42);
    const ad = P.paint(16, 24, (x, y) => { if (x < 1 || x > 14 || y < 1 || y > 22) return [30, 32, 40]; const d = Math.hypot(x - 8, y - 9);
      return d < 5 ? H(d < 3 ? '#ffd0f0' : '#ff3aa8') : y > 16 && y < 20 && x % 3 ? H('#3ad6ff') : P.ramp(['#2a0a3a', '#5a1a6a'].map(H), y / 24, x, y); });
    const adM = new THREE.MeshLambertMaterial({ map: tex(ad, { wrap: false }), emissive: 0xffffff, emissiveMap: tex(ad, { wrap: false }), emissiveIntensity: 1 });
    const lb = add(new THREE.Mesh(new THREE.BoxGeometry(.7, 1.1, .1), [metal, metal, metal, metal, adM, metal])); lb.position.set(sx + .55, 1.05, sz - .36);
    box(group, metal, 1.4, .06, .3, sx - .3, .5, sz - .3);                 // the bench
    lights.push({ l: plight(0xff5ac8, 1.2, 4, sx + .55, 1.1, sz + .3), base: 1.2, m: null, off: 0 });
  }
  const vend = seed => P.paint(16, 32, (x, y) => { if (y < 3 || x < 1 || x > 14) return [30, 34, 44]; if (y > 23) return y > 26 && x > 3 && x < 12 ? [10, 10, 14] : [40, 44, 56];
    return (x % 4 === 1 || y % 5 === 3) ? [16, 18, 24] : H(['#ff3aa8', '#3ad6ff', '#ffb347', '#5affc8'][((x / 4 | 0) + (y / 5 | 0) + seed) % 4]); });
  for (const [x, z, ry, seed] of [[-5.1, -3.5, .3, 0], [-5.95, -3.85, .3, 1]]) {
    const vm = new THREE.MeshLambertMaterial({ map: tex(vend(seed), { wrap: false }), emissive: 0xffffff, emissiveMap: tex(vend(seed), { wrap: false }), emissiveIntensity: .6 });
    const v = add(new THREE.Mesh(new THREE.BoxGeometry(.8, 1.7, .6), [metal, metal, metal, metal, vm, metal])); v.position.set(x, .85, z); v.rotation.y = ry; v.castShadow = v.receiveShadow = true;
  }
  lights.push({ l: plight(0x9ae8ff, 1, 3.5, -5.2, 1, -2.8), base: 1, m: null, off: 0 });
  // a bollard and a cone in the foreground corners, soft in the blur; bags by the vending machines
  box(group, metal, .14, 1.1, .14, -3.3, .55, 2.6);
  { const cone = add(new THREE.Mesh(new THREE.ConeGeometry(.16, .5, 8), lambert(tex(P.paint(4, 8, (x, y) => (y % 4 < 2 ? H('#ff6a1a') : H('#f0f0f0'))), { wrap: false })))); cone.position.set(3.2, .25, 2.5); }
  for (const [x, z, s] of [[-4.5, -3.2, .3], [-4.2, -3.05, .24]]) { const b = add(new THREE.Mesh(new THREE.SphereGeometry(s, 7, 5), lambert(null, { color: 0x14161c }))); b.position.set(x, s * .7, z); b.scale.y = .8; }

  // ---- by the near kerb: a parked hover-bike, its underglow on; a street sign with a lit arrow ---------------------------------------
  { const g = add(new THREE.Group()); g.position.set(-1.5, 0, -3.25); g.rotation.y = .15;
    const bodyM = new THREE.MeshLambertMaterial({ color: 0x2a2e3a, flatShading: true, emissive: 0x101420 });
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(1, .2, .3), bodyM); b1.position.y = .42; g.add(b1);
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(.4, .14, .26), bodyM); b2.position.set(.3, .56, 0); b2.rotation.z = .3; g.add(b2);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(.4, .06, .24), lambert(null, { color: 0x14141a })); seat.position.set(-.15, .55, 0); g.add(seat);
    const glow = new THREE.Mesh(new THREE.BoxGeometry(.9, .03, .2), new THREE.MeshBasicMaterial({ color: 0x5affc8 })); glow.position.y = .3; g.add(glow);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.04, .06, .14), new THREE.MeshBasicMaterial({ color: 0xeaf6ff })); head.position.set(.52, .48, 0); g.add(head);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
    streak(-1.5, -3.6, '#5affc8', .9, .9, .35); }
  { box(group, metal, .06, 1.9, .06, 1.1, .95, -3.05);
    const arrow = P.paint(12, 12, (x, y) => (x < 1 || x > 10 || y < 1 || y > 10 ? [30, 32, 40] : (Math.abs(y - 5.5) < 1.5 && x > 2 && x < 8) || (x >= 7 && Math.abs(y - 5.5) < 9.5 - x) ? H('#ffb347') : [16, 18, 28]));
    const m = add(new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .04), [metal, metal, metal, metal, new THREE.MeshLambertMaterial({ map: tex(arrow, { wrap: false }), emissive: 0xffffff, emissiveMap: tex(arrow, { wrap: false }), emissiveIntensity: .8 }), metal]));
    m.position.set(1.1, 1.75, -3.02); }

  // ---- in front of the board: a zebra crossing, worn, and puddles holding the pylons' light ---------------------------------------
  { const zebra = new THREE.MeshLambertMaterial({ map: tex(P.paint(16, 32, (x, y) => (P.rng(x * 13 + y * 7)() < .18 ? [0, 0, 0, 0] : P.ramp(['#8a8a96', '#a8a8b4', '#c4c4d0'].map(H), .5 + ((x + y) % 3) / 6, x, y))), { wrap: false }), alphaTest: .5, emissive: 0x101018 });
    for (let x = -4.5; x <= 4.5; x += .75) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(.42, 1.3), zebra)); m.rotation.x = -Math.PI / 2; m.position.set(x, -.004, 2.95); m.receiveShadow = true; }
    streak(-2.4, 2.0, '#3ad6ff', 1.8, .8, .22); streak(2.6, 2.1, '#ff3aa8', 1.8, .8, .22); }

  // ---- steam from a grate in the street ----------------------------------------------------------------------------------------
  const steamT = tex(steamTex(), { wrap: false, mip: false }); steamT.magFilter = steamT.minFilter = THREE.LinearFilter;
  const steam = [];
  for (let k = 0; k < 4; k++) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(1, 2), new THREE.MeshBasicMaterial({ map: steamT, transparent: true, opacity: 0, depthWrite: false, color: 0xc8c0e0 })));
    m.rotation.x = -.3; steam.push({ m, t: k * 1100, life: 4400 }); }
  box(group, lambert(tex(grate, { repeat: [1, 1] })), .9, .02, .5, 1.6, 0, -4.4);

  // ---- light on the wet street: a shimmering streak under every lit thing ---------------------------------------------------------
  for (const [x, c] of [[-8.1, '#b86bff'], [-5.2, '#5affc8'], [-2.3, '#ff5a3a'], [.6, '#9ad8ff'], [3.5, '#ff3aa8'], [9.3, '#ffb347']]) streak(x, -9.1, c, 4.8, 1.2, .22);
  streak(-3.6, -1.8, '#3ad6ff', 1.2, .35, .3); streak(3.6, -1.8, '#ff3aa8', 1.2, .35, .3); streak(5.9, -3.5, '#ff5ac8', 1.4, .5, .25);

  // ---- traffic: hover cars along the street ------------------------------------------------------------------------------------
  const paints = [0x9aa4b8, 0xd8dce6, 0x3a7a9a, 0xb03a4e, 0x6a4a9a, 0x2a2e3a].map(c => new THREE.MeshLambertMaterial({ color: c, flatShading: true, emissive: c, emissiveIntensity: .12 }));
  const glass = new THREE.MeshLambertMaterial({ color: 0x0a0c14, emissive: 0x1a2a44, emissiveIntensity: .8 });
  const lightM = c => new THREE.MeshBasicMaterial({ color: c });
  const headM = lightM(0xeaf6ff), tailM = lightM(0xff2a4a), glowMs = [0x3ad6ff, 0xff3aa8, 0xb86bff, 0x5affc8].map(lightM);
  const cars = [];
  const car = (lane, scale, seed) => {
    const r = P.rng(seed), g = new THREE.Group(), L = 1.5, W = .62;
    const body = new THREE.Mesh(new THREE.BoxGeometry(L, .26, W), paints[r() * paints.length | 0]); body.position.y = .2; body.castShadow = true; g.add(body);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(.4, .16, W * .9), body.material); nose.position.set(L / 2 + .12, .16, 0); nose.rotation.z = -.35; g.add(nose);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(L * .5, .2, W * .82), glass); cab.position.set(-.08, .43, 0); g.add(cab);
    const gm = glowMs[r() * glowMs.length | 0];
    const under = new THREE.Mesh(new THREE.BoxGeometry(L * .9, .04, W * .8), gm); under.position.y = .05; g.add(under);
    for (const s of [-1, 1]) { const strip = new THREE.Mesh(new THREE.BoxGeometry(L * .78, .035, .02), gm); strip.position.set(0, .24, s * (W / 2 + .01)); g.add(strip); }
    const head = new THREE.Mesh(new THREE.BoxGeometry(.04, .05, W * .8), headM); head.position.set(L / 2 + .26, .17, 0); g.add(head);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(.04, .05, W * .9), tailM); tail.position.set(-L / 2 - .01, .24, 0); g.add(tail);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.4, W * 1.6), new THREE.MeshBasicMaterial({ map: streakT, color: under.material.color, transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.rotation.z = Math.PI / 2; pool.position.y = -.3 / scale; g.add(pool);   // its glow on the street
    g.scale.setScalar(scale); add(g);
    const c = { g, lane, x: 0, wait: 0, bob: r() * 6 };
    if (lane.light) { c.light = new THREE.PointLight(under.material.color.getHex(), 2.5, 4, 2); c.light.position.y = .1; g.add(c.light); }
    return c;
  };
  const LANES = [{ dir: 1, y: .32, z: -4.9, speed: 7, gap: [1, 4], light: true, n: 2, scale: 1.2 }, { dir: -1, y: .32, z: -7.2, speed: 6, gap: [1, 4.5], light: false, n: 3, scale: 1.2 }];
  const EDGE = 22;
  LANES.forEach((lane, li) => { for (let k = 0; k < lane.n; k++) { const c = car(lane, lane.scale, 300 + li * 17 + k * 5); c.g.rotation.y = lane.dir > 0 ? 0 : Math.PI; c.x = -EDGE + rand() * EDGE * 2; cars.push(c); } });

  function update(dt, time, camera) {
    hemi.intensity = T.sky * 1.15; key.intensity = T.moon * .6;
    const t = time / 1000;
    for (const s of lights) {                                              // now and then a sign stutters
      if (s.off > 0) s.off -= dt; else if (Math.random() < dt / 14000) s.off = 60 + Math.random() * 220;
      const on = s.off > 0 ? (Math.floor(time / 40) % 2 ? .15 : .6) : 1;
      if (s.m) { s.c0 = s.c0 || s.m.material.color.clone(); s.m.material.color.copy(s.c0).multiplyScalar(on); } if (s.l) s.l.intensity = s.base * on;
    }
    for (const r of railLights) r.material.color.setHex(((time / 600 | 0) + (r.position.x | 0)) % 4 === 0 ? 0xff6a7a : 0x6a1a22);
    if (trainT > 0) trainT -= dt; else { train.position.x += 13 * dt / 1000; if (train.position.x > 30) { train.position.x = -45; trainT = 9000 + Math.random() * 8000; } }
    for (const s of streaks) s.m.material.opacity = s.o * (.85 + Math.sin(t * 3 + s.ph) * .1 + Math.sin(t * 7.3 + s.ph * 2) * .05);
    for (const p of steam) { p.t = (p.t + dt) % p.life; const u = p.t / p.life;
      p.m.position.set(1.6 + Math.sin(u * 3 + p.life) * .25, .5 + u * 1.6, -4.4 - u * .3); p.m.scale.setScalar(.6 + u * 1.1); p.m.material.opacity = Math.sin(u * Math.PI) * .22; }
    const s = dt / 1000;
    for (const c of cars) {
      if (c.wait > 0) { c.wait -= dt; c.g.visible = false; continue; }
      c.g.visible = true; c.x += c.lane.speed * s;
      if (c.x > EDGE) { c.x = -EDGE; c.wait = 1000 * (c.lane.gap[0] + Math.random() * (c.lane.gap[1] - c.lane.gap[0])); }
      c.g.position.set(c.x * c.lane.dir, c.lane.y + Math.sin(time * .004 + c.bob) * .03, c.lane.z);
    }
  }
  return { group, fog, tileMat: plate, sideMat: s => sideMats[s], seamMat, emitters: [], weather: { kind: 'rain' }, update,
    // the renderer's look: a tilt-shift band across the board, a longer depth of field so the shops read, a cold grade
    // with magenta in the shadows
    post: { tilt: .32, band: .26, mid: .42, dofRange: 11, grade: [.98, 1.0, 1.05], lift: [.012, 0, .028] } };
}
