/* Act 1: the neon city. A wet street at night in the rain, towers of lit windows going up into a magenta haze, neon
   signs, street lamps, a vending machine; the board is steel deck plating with light in its
   seams, cyan on the player's side and magenta on the enemy's. */
import * as THREE from 'three';
import { T } from '../tuning.js';
import { P, lambert, tex, far, backdrop, box, skyPaint, silhouette } from './envkit.js';

const NEON = ['#ff3aa8', '#3ad6ff', '#ffb347', '#b86bff', '#5affc8'];

export function neonCity() {
  const group = new THREE.Group(), fog = new THREE.FogExp2(0x1a0f2e, .045), rand = P.rng(77);
  const add = o => (group.add(o), o);

  // ---- light: a dim cold sky, a pale light from above the towers, and the signs' own colour ---------------------------
  const hemi = add(new THREE.HemisphereLight(0x5a4a8a, 0x10101a, T.sky * 1.15));
  const key = new THREE.DirectionalLight(0x8aa0ff, T.moon * .45);
  key.position.set(-6, 11, -6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 40 }); key.shadow.bias = -.0006; key.shadow.normalBias = .02;
  add(key); add(key.target);

  // ---- sky and the far towers ---------------------------------------------------------------------------------------
  backdrop(group, far(skyPaint({ seed: 71, pal: ['#05040b', '#0b0818', '#140c26', '#221038', '#3a1446', '#5a1a50', '#7a2456'], bands: .25, curve: 1.8 })), 180, 27, 6, 8.5, -62);
  const towers = (seed, w, h, n, minH, maxH, lit, color) => {
    const r = P.rng(seed), bs = [];
    for (let k = 0; k < n; k++) bs.push({ x: r() * w | 0, bw: 8 + (r() * 22 | 0), bh: h * (minH + r() * (maxH - minH)), spire: r() < .25, c: NEON[r() * NEON.length | 0], band: r() < .4 ? 4 + (r() * 30 | 0) : -1 });
    const top = x => { let t = 0; for (const b of bs) if (x >= b.x && x < b.x + b.bw) t = Math.max(t, b.bh + (b.spire && Math.abs(x - b.x - b.bw / 2) < 1 ? 8 : 0)); return t; };
    return silhouette({ w, h, color, top, lit: (x, y) => {
      for (const b of bs) if (x >= b.x && x < b.x + b.bw && y > h - b.bh) {
        const lx = x - b.x, ly = y - (h - b.bh);
        if (b.band >= 0 && (ly === b.band || ly === b.band + 1) && lx > 0 && lx < b.bw - 1) return P.hex(b.c);   // a neon band
        if (lx % 3 === 1 && ly % 4 === 2 && P.rng(x * 31 + y * 7 + seed)() < lit) return P.hex(r2(x, y) < .6 ? '#ffd9a0' : NEON[(x + y) % NEON.length]);
      }
      return null; } });
  };
  const r2 = (x, y) => (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1 + (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453 < 0 ? 1 : 0);
  backdrop(group, far(towers(72, 512, 128, 34, .35, .95, .22, '#0b0914')), 120, 30, 0, 9, -42, { alpha: true });
  backdrop(group, far(towers(73, 512, 96, 20, .3, .8, .3, '#07060c')), 58, 11, -2, 4.8, -24, { alpha: true, fog: true });

  // ---- the street: wet asphalt with puddles that hold the neon; a grated strip under the board -------------------------
  const asphalt = P.paint(64, 64, (() => { const r = P.rng(74), n1 = P.noise2(64, 64, 16, r), n2 = P.noise2(64, 64, 4, r), pal = ['#07070b', '#0d0d14', '#14141d', '#1c1c28', '#262636'].map(P.hex);
    return (x, y) => { const pd = n1(x + 9, y + 3); if (pd > .68) return P.ramp(['#1a2440', '#2a2a52', '#46284e', '#30406a'].map(P.hex), (pd - .68) * 3 + n2(x, y) * .3, x, y);
      return P.ramp(pal, .25 + .4 * n1(x, y) + .3 * n2(x, y), x, y); }; })());
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(70, 38), lambert(tex(asphalt, { repeat: [70, 38] }))));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.02, -5); ground.receiveShadow = true;
  const grate = P.paint(32, 32, (x, y) => { const g = x % 8 === 0 || y % 8 === 0, h = (x + y) % 8 === 4;
    return g ? [12, 12, 18] : P.ramp(['#1e2030', '#2a2d40', '#363a50'].map(P.hex), h ? .9 : .35 + (x % 8) / 20, x, y); });
  const strip = add(new THREE.Mesh(new THREE.PlaneGeometry(40, 4.6), lambert(tex(grate, { repeat: [40, 4.6] }))));
  strip.rotation.x = -Math.PI / 2; strip.position.set(0, -.005, .1); strip.receiveShadow = true;
  // lane markings: a dashed amber line on each side of the board
  for (const z of [-2.15, 2.35]) for (let x = -19; x < 19; x += 1.6) {
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(.8, .08), new THREE.MeshBasicMaterial({ color: 0x8a6a24 })));
    m.rotation.x = -Math.PI / 2; m.position.set(x, -.003, z);
  }

  // ---- the board: steel deck plates with tread, rivets, and light in the seams ---------------------------------------
  const plate = (seed, side) => {
    const r = P.rng(seed), S = 52, pal = (side === 'player' ? ['#1a1e28', '#232836', '#2d3344', '#3a4154', '#4a5266'] : ['#221a24', '#2e2230', '#3a2c3c', '#48364a', '#58425a']).map(P.hex), n = P.noise2(S, S, 9, r);
    const map = P.paint(S, S, (x, y) => {
      const e = Math.min(x, y, S - 1 - x, S - 1 - y);
      if (e < 2) return [8, 8, 12];
      if ((x === 5 || x === S - 6) && (y === 5 || y === S - 6)) return P.hex(pal[4] ? '#6a7488' : '#6a7488');
      const tread = ((x + y) % 6 === 0 || (x - y + 60) % 6 === 0) && e > 4;
      return P.ramp(pal, .35 + .3 * n(x, y) + (tread ? .25 : 0) + (e < 4 ? .2 : 0), x, y);
    });
    const glow = P.hex(side === 'player' ? '#3ad6ff' : '#ff3aa8');
    const em = P.paint(S, S, (x, y) => { const e = Math.min(x, y, S - 1 - x, S - 1 - y); return e === 2 && (x + y) % 9 < 7 ? glow : [0, 0, 0]; });
    return new THREE.MeshLambertMaterial({ map: tex(map, { wrap: false }), emissive: 0xffffff, emissiveMap: tex(em, { wrap: false }), emissiveIntensity: .9 });
  };
  const sideMats = { player: lambert(null, { color: 0x1a1e28 }), enemy: lambert(null, { color: 0x221a24 }) };
  const seamMat = new THREE.MeshLambertMaterial({ color: 0x222222, emissive: 0xffc23a, emissiveIntensity: .7 });

  // ---- buildings along the street, their windows lit ---------------------------------------------------------------------
  const facade = seed => { const r = P.rng(seed), pal = ['#0c0c14', '#14141e', '#1c1c28'].map(P.hex);
    const map = P.paint(32, 64, (x, y) => (x % 6 < 4 && y % 8 < 5 && y > 3 ? [22, 22, 34] : P.ramp(pal, .3 + r() * .2, x, y)));
    const em = P.paint(32, 64, (x, y) => { if (!(x % 6 < 4 && y % 8 < 5 && y > 3)) return [0, 0, 0]; const w = P.rng(((x / 6 | 0) * 97 + (y / 8 | 0) * 13 + seed))(); return w < .35 ? P.hex(w < .08 ? NEON[(x + y) % NEON.length] : '#ffcf8a') : [0, 0, 0]; });
    return new THREE.MeshLambertMaterial({ map: tex(map, { repeat: [1, 1] }), emissive: 0xffffff, emissiveMap: tex(em, { repeat: [1, 1] }), emissiveIntensity: .8 });
  };
  const blocks = [[-9.5, -11, 4.5, 11], [-5, -9.5, 3.4, 7.5], [-1.2, -13, 3, 13], [3.2, -10.5, 3.8, 9], [7.8, -9.8, 4.2, 12], [11.5, -12, 3, 8]];
  blocks.forEach(([x, z, w, h], k) => { const m = box(group, facade(80 + k), w, h, 2.6, x, h / 2, z);
    m.material.map.repeat.set(w / 2.2, h / 4); m.material.emissiveMap.repeat.set(w / 2.2, h / 4); });

  // ---- neon signs on the buildings, and their light on the wet street ---------------------------------
  const glyphs = (seed, c, cols, rows) => { const r = P.rng(seed), col = P.hex(c), cells = [];
    for (let k = 0; k < rows; k++) { const g = []; for (let i = 0; i < 9; i++) g.push(r() < .55); cells.push(g); }
    return P.paint(cols * 4 + 2, rows * 5 + 2, (x, y) => { if (x === 0 || y === 0 || x === cols * 4 + 1 || y === rows * 5 + 1) return col;
      const gx = (x - 1) % 4, gy = (y - 1) % 5, cell = cells[(y - 1) / 5 | 0]; if (gx === 3 || gy === 4 || !cell) return [0, 0, 0];
      return cell[gx + gy * 3 % 9] ? col : [0, 0, 0]; }); };
  const signs = [];
  const sign = (x, y, z, w, h, c, seed, vertical) => {
    const t = tex(glyphs(seed, c, vertical ? 2 : 6, vertical ? 6 : 2), { wrap: false, mip: false });
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, fog: true })));
    m.position.set(x, y, z);
    const light = add(new THREE.PointLight(new THREE.Color(c), 1.4, 7, 2)); light.position.set(x, y - .4, z + 1.2);
    signs.push({ m, light, base: 1.4, seed, off: 0 });
  };
  sign(-5.1, 4.2, -8.15, .9, 2.6, '#ff3aa8', 1, true); sign(-1.2, 6.5, -11.45, 2.6, .9, '#3ad6ff', 2, false);
  sign(3.3, 3.6, -9.15, .8, 2.2, '#ffb347', 3, true); sign(7.6, 5.4, -8.65, 2.8, 1, '#b86bff', 4, false);

  // ---- a holographic billboard high on the right: its stripes scroll ----------------------------------------------------
  const holoTex = tex(P.paint(8, 32, (x, y) => (y % 8 < 2 ? [58, 214, 255] : y % 8 < 3 ? [20, 90, 120] : [4, 20, 30])), { repeat: [1, 3] });
  const holo = add(new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2), new THREE.MeshBasicMaterial({ map: holoTex, transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false })));
  holo.position.set(9.2, 7.5, -8.4);

  // ---- street lamps by the board, a vending machine, barriers, cables -------------------------------------------------------
  const metal = lambert(null, { color: 0x1c1e26, flatShading: true });
  const lamps = [];
  for (const [x, z, s] of [[-3.7, -1.9, 1], [3.7, -1.9, -1]]) {
    box(group, metal, .1, 3.2, .1, x, 1.6, z);
    box(group, metal, .9, .08, .1, x + s * .4, 3.15, z);
    const head = add(new THREE.Mesh(new THREE.BoxGeometry(.36, .1, .2), new THREE.MeshBasicMaterial({ color: 0xcff4ff }))); head.position.set(x + s * .8, 3.08, z);
    const l = add(new THREE.PointLight(0xbfe8ff, 2.2, 9, 2)); l.position.set(x + s * .8, 2.9, z); lamps.push(l);
  }
  const vend = P.paint(16, 32, (x, y) => { if (y < 3 || x < 1 || x > 14) return [30, 34, 44]; if (y > 23) return y > 26 && x > 3 && x < 12 ? [10, 10, 14] : [40, 44, 56];
    return (x % 4 === 1 || y % 5 === 3) ? [16, 18, 24] : P.hex(['#ff3aa8', '#3ad6ff', '#ffb347', '#5affc8'][((x / 4 | 0) + (y / 5 | 0)) % 4]); });
  const vm = new THREE.MeshLambertMaterial({ map: tex(vend, { wrap: false }), emissive: 0xffffff, emissiveMap: tex(vend, { wrap: false }), emissiveIntensity: .55 });
  const vbox = new THREE.Mesh(new THREE.BoxGeometry(.8, 1.7, .6), [metal, metal, metal, metal, vm, metal]); vbox.position.set(-4.7, .85, -3.3); vbox.rotation.y = .25; vbox.castShadow = vbox.receiveShadow = true; add(vbox);
  const vl = add(new THREE.PointLight(0x9ae8ff, .9, 3.5, 2)); vl.position.set(-4.5, 1, -2.7);
  const concrete = lambert(tex(P.paint(16, 16, (x, y) => P.ramp(['#2a2a32', '#34343e', '#40404a'].map(P.hex), .4 + ((x * 7 + y * 3) % 5) / 10, x, y))));
  for (const [x, z, ry] of [[5.2, -3.4, .1], [6.6, -3.6, -.05], [-6.3, -4.2, .2]]) box(group, concrete, 1.3, .55, .45, x, .28, z, ry);
  for (const [y, x0, x1] of [[6.8, -7.4, -3.1], [7.6, -2.7, 1.4], [6.2, 1.4, 5.8]]) {
    const len = x1 - x0, c = add(new THREE.Mesh(new THREE.BoxGeometry(len, .03, .03), metal)); c.position.set((x0 + x1) / 2, y, -9.6); c.rotation.z = (rand() - .5) * .05;
  }
  box(group, metal, .14, 1.1, .14, -3.5, .55, 3.5);   // a bollard in the foreground, out of focus

  function update(dt, time) {
    hemi.intensity = T.sky * 1.15; key.intensity = T.moon * .6;
    for (const s of signs) {                          // now and then a sign stutters
      if (s.off > 0) s.off -= dt; else if (Math.random() < dt / 9000) s.off = 60 + Math.random() * 180;
      const on = s.off > 0 ? (Math.floor(time / 40) % 2 ? .15 : .6) : 1;
      s.m.material.color.setScalar(on); s.light.intensity = s.base * on;
    }
    holoTex.offset.y = (time / 2400) % 1;
  }
  return { group, fog, tileMat: plate, sideMat: s => sideMats[s], seamMat, emitters: [], weather: { kind: 'rain' }, update };
}
