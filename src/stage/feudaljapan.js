/* Act 2: feudal Japan in autumn, at the blue hour. The board is stone pavers set in a bed of raked gravel. Behind it a
   stepping-stone path runs back to a shrine hall: vermilion pillars, a raised veranda with paper screens glowing from
   inside, red paper lanterns swaying under the eave. Stone lanterns stand lit at either side of the board; maples in red,
   orange and gold frame the corners and fade into the mist, which drifts in layers; to the left a tunnel of small torii
   recedes into the trees; to the right koi turn in a pond beside a stand of bamboo, and a bamboo spout fills a stone
   basin. Light shafts slant through the maples; leaves fall.
   Built for what the fight camera sees: a band from the ground to about 2.5 high, 3 to 15 behind the board. Detail is
   pixel art at about one texel per art pixel near the board (render scale keeps it hard-edged), and the stage asks the
   renderer for its own tilt-shift, depth of field and colour grade (post). */
import * as THREE from 'three';
import { T } from '../tuning.js';
import { P, lambert, tex, far, backdrop, box, fire, updateFires, skyPaint, silhouette, noisy } from './envkit.js';

const H = P.hex;

// ---- painters (all pixel art: palettes, dithering, no smoothing) -------------------------------------------------------
/* a clump of maple leaves, S x S on transparency, lit from the upper right: a dark core with leaves stamped over it */
const LEAF = ['...#...', '.#.#.#.', '..###..', '#######', '.#####.', '..#.#..', '...#...'];
function leafClump(seed, pal, S = 48) {
  const r = P.rng(seed), pals = pal.map(H), px = new Array(S * S).fill(null), n = P.noise2(S, S, 6, r), c = S / 2;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {            // the shadowed core
    const d = Math.hypot(x - c, (y - c) * 1.15) / (c * .78); if (d < 1 - n(x, y) * .3) px[y * S + x] = pals[0];
  }
  const leaves = [];
  for (let k = 0; k < S * 1.7; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * c * .82; leaves.push([c + Math.cos(a) * d, c + Math.sin(a) * d * .87, r()]); }
  leaves.sort((a, b) => (a[0] - a[1]) - (b[0] - b[1]));                // the upper-right ones on top
  for (const [lx, ly, t] of leaves) {
    const lit = Math.max(0, Math.min(1, ((lx - c) * .5 - (ly - c)) / S + .55)), tone = .15 + lit * .7 + (t - .5) * .3;
    const col = P.ramp(pals, tone, lx | 0, ly | 0), vein = P.ramp(pals, tone - .25, lx | 0, ly | 0);
    LEAF.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '#') return; const x = (lx | 0) + i - 3, y = (ly | 0) + j - 3;
      if (x >= 0 && y >= 0 && x < S && y < S) px[y * S + x] = i === 3 && j > 1 ? vein : col; }));
  }
  return P.paint(S, S, (x, y) => px[y * S + x] || [0, 0, 0, 0]);
}
/* a round bush, same idea with small rounded leaves */
function bushClump(seed, pal, S = 32) {
  const r = P.rng(seed), pals = pal.map(H), n = P.noise2(S, S, 4, r), n2 = P.noise2(S, S, 2, r), c = S / 2;
  return P.paint(S, S, (x, y) => {
    const d = Math.hypot(x - c, (y - c - 2) * 1.3) / (c * .9); if (d > 1 - n(x, y) * .25 || y > S - 3) return [0, 0, 0, 0];
    return P.ramp(pals, .2 + ((x - c) * .4 - (y - c)) / S * .9 + n2(x, y) * .45, x, y);
  });
}
/* raked gravel: fine lines across, each furrow lit on one side */
function gravelTex(seed) {
  const r = P.rng(seed), S = 64, n = P.noise2(S, S, 3, r), pal = ['#5a5660', '#6c6872', '#7e7a84', '#928e98', '#a8a4ac'].map(H);
  const leaf = ['#9a3418', '#c8501e', '#e0782a', '#d8a038'].map(H), lv = P.noise2(S, S, 2, r);
  return P.paint(S, S, (x, y) => {
    if (lv(x, y) > .86 && P.bayer(x, y) > .4) return leaf[(x * 5 + y) % 4];
    const f = (y + Math.round(Math.sin(x / 9) * 1.2)) % 5, ridge = f === 0 ? .28 : f === 1 ? .12 : f === 4 ? -.22 : 0;
    return P.ramp(pal, .42 + ridge + (n(x, y) - .5) * .35, x, y);
  });
}
/* moss and dark earth with fallen leaves */
function mossTex(seed) {
  const r = P.rng(seed), S = 64, n1 = P.noise2(S, S, 14, r), n2 = P.noise2(S, S, 4, r), lv = P.noise2(S, S, 3, r);
  const moss = ['#1e2a1c', '#2a3a22', '#38482a', '#4a5a30', '#5c6a36'].map(H), soil = ['#241c1c', '#33282a', '#443634'].map(H), leaf = ['#8a2a14', '#b8441c', '#d8702a', '#c89a34'].map(H);
  return P.paint(S, S, (x, y) => {
    if (lv(x, y) > .74 && P.bayer(x, y) > .3) return leaf[(x * 7 + y * 3) % 4];
    const m = n1(x, y); return m > .42 ? P.ramp(moss, .2 + n2(x, y) * .7, x, y) : P.ramp(soil, n2(x, y), x, y);
  });
}
/* wood planks: long boards with grain and dark joints */
function plankTex(seed, pal = ['#3a2418', '#4c3020', '#5e3e28', '#704c32']) {
  const r = P.rng(seed), S = 64, n = P.noise2(S, S, 3, r), pals = pal.map(H);
  return P.paint(S, S, (x, y) => {
    if (y % 8 === 0) return [26, 16, 12];
    const g = Math.sin((x + ((y / 8 | 0) * 23)) * .45 + n(x, y) * 3) * .12;
    return P.ramp(pals, .45 + g + (n(x, y) - .5) * .4 + ((y % 8) === 1 ? .15 : 0), x, y);
  });
}
/* a paper screen (shoji): cream paper glowing, a dark lattice */
function shojiTex() {
  const S = 32, pal = ['#c8a878', '#e0c494', '#f0dcae', '#fbecc8'].map(H);
  return P.paint(S, S * 2, (x, y) => {
    if (x < 2 || x > S - 3 || y < 2 || y > S * 2 - 3 || x % 10 === 5 || y % 12 === 6) return [40, 26, 18];
    return P.ramp(pal, .55 + Math.sin(y / 9) * .1 - Math.abs(x - S / 2) / S * .5, x, y);
  });
}
/* the underside of the eave: rafter ends in a row over dark boards */
function rafterTex() {
  return P.paint(64, 16, (x, y) => (x % 8 < 3 ? P.ramp(['#4a2c1c', '#5e3a26', '#704830'].map(H), .3 + (y / 16) * .6, x, y) : P.ramp(['#1a1214', '#241818'].map(H), y / 16, x, y)));
}
/* roof tiles seen edge-on: rounded ends in rows */
function tileEdgeTex() {
  return P.paint(64, 16, (x, y) => { const k = x % 8, top = y < 10; if (!top) return P.ramp(['#1c1e28', '#262836'].map(H), (y - 10) / 6, x, y);
    return P.ramp(['#20222e', '#2e3242', '#3e4458', '#565e78'].map(H), (k > 1 && k < 6 ? .45 : .1) + (10 - y) / 22, x, y); });
}
/* a paper lantern: red with a black band top and bottom and a dark character in the middle */
function chochinTex(red) {
  const pal = red ? ['#7a1410', '#a8201a', '#d03a26', '#f06a3a'] : ['#c8b48c', '#e0cca0', '#f4e4bc', '#fff4d8'];
  return P.paint(16, 24, (x, y) => {
    if (y < 3 || y > 20) return [24, 18, 18];
    if (y % 4 === 0) return P.ramp(pal.map(H), .2, x, y);
    if (Math.abs(x - 8) < 2 && y > 8 && y < 16 && (x + y) % 3) return [40, 14, 12];
    return P.ramp(pal.map(H), .9 - Math.abs(x - 7.5) / 10, x, y);
  });
}
/* water: deep teal with lighter ripple lines (scrolled each frame) */
function waterTex() {
  const r = P.rng(201), S = 64, n = P.noise2(S, S, 8, r), pal = ['#202c44', '#2c4062', '#3e5a80', '#5a7aa2', '#b4c0e0'].map(H);
  return P.paint(S, S, (x, y) => { const w = Math.sin((x + n(x, y) * 14) * .3 + y * .9); return P.ramp(pal, .25 + n(x, y) * .3 + (w > .93 ? .5 : 0), x, y); });
}
/* a koi, 12 x 6, seen from above: orange and white, or gold */
function koiTex(k) {
  const body = k === 0 ? ['#e8602a', '#f4f0e8'] : k === 1 ? ['#f0f0ea', '#d8401c'] : ['#e8b030', '#f8d870'];
  const rows = ['...########.', '.###########', '############', '.###########', '...########.', '..........##'];
  return P.paint(12, 6, (x, y) => rows[y][x] === '#' ? H(((x * 3 + y * 5 + k) % 7 < 3) ? body[1] : body[0]) : (y === 5 && x > 9 ? H(body[0]) : [0, 0, 0, 0]));
}
/* bamboo: green canes with pale nodes */
function bambooTex() {
  return P.paint(8, 64, (x, y) => (y % 20 === 0 ? H('#b8c88a') : y % 20 === 1 ? H('#3a5a24') : P.ramp(['#2e4a1e', '#3e6026', '#527a30', '#6a9440'].map(H), .3 + (x > 4 ? .4 : 0) - (x === 0 ? .3 : 0), x, y)));
}
/* a soft band of mist: thickest at the bottom, fading up, ragged along its top. Mist is light, not a pixel-art object, so
   it's smooth (filtered), like the fog and the bloom */
function mistTex(seed) {
  const r = P.rng(seed), w = 128, h = 32, n = P.noise2(w, h, 20, r), n2 = P.noise2(w, h, 6, r);
  return P.paint(w, h, (x, y) => { const v = y / (h - 1), a = Math.max(0, Math.min(1, (v - .15 - n(x, y) * .45) * 1.6)) * (.8 + n2(x, y) * .2) * Math.min(1, (h - 1 - y) / 4 + .6);
    return [214, 208, 236, Math.round(255 * a)]; });
}
/* a fern: fronds fanning up and out, two greens */
function fernTex(seed) {
  const r = P.rng(seed), S = 32, px = new Array(S * S).fill(null);
  for (let f = 0; f < 7; f++) { const a = -Math.PI / 2 + (f - 3) * .38 + (r() - .5) * .15, len = 11 + r() * 5;
    for (let t = 0; t < len; t += .5) { const bend = t * t * .012 * (f - 3), x = Math.round(16 + Math.cos(a) * t + bend), y = Math.round(30 + Math.sin(a) * t + Math.abs(bend) * .5);
      if (x < 0 || y < 0 || x >= S || y >= S) continue; px[y * S + x] = H('#2a4a1c');
      if (t > 2 && (t * 2 | 0) % 2 === 0) for (const s of [-1, 1]) { const lx = x + Math.round(Math.cos(a + s * 1.3) * 2), ly = y + Math.round(Math.sin(a + s * 1.3) * 2);
        if (lx >= 0 && ly >= 0 && lx < S && ly < S) px[ly * S + lx] = H(s > 0 ? '#5a8a32' : '#3e6a26'); } } }
  return P.paint(S, S, (x, y) => px[y * S + x] || [0, 0, 0, 0]);
}
/* a light shaft: a long soft wedge, bright at the top */
function shaftTex() {
  return P.paint(16, 64, (x, y) => { const a = (1 - y / 64) * (1 - Math.abs(x - 7.5) / 8); return [255, 214, 160, Math.round(255 * Math.max(0, a))]; });
}

export function feudalJapan({ flameTex }) {
  const group = new THREE.Group(), fog = new THREE.FogExp2(0x3c3858, .022), rand = P.rng(91);
  const add = o => (group.add(o), o);
  const mats = {};                                                        // shared materials, made once
  const card = (map, w, h, o = {}) => {                                   // a lit cut-out facing the camera's general way
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), o.mat || new THREE.MeshLambertMaterial({ map, alphaTest: .5, side: THREE.DoubleSide, emissive: o.emissive || 0x000000, emissiveMap: o.emissive ? map : null, emissiveIntensity: o.glow || 1 }));
    m.rotation.set(-.38 + (o.tilt || 0), o.yaw || 0, o.roll || 0); if (o.shadow !== false) m.castShadow = true; return add(m);
  };

  // ---- light: a cool blue-hour sky, a last warm glow low on the right, then the lanterns and the hall do the rest ----------
  const hemi = add(new THREE.HemisphereLight(0x8a88cc, 0x3a2a36, T.sky * 1.5));
  const sun = new THREE.DirectionalLight(0xff9a62, T.moon);
  sun.position.set(12, 6.5, -7); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 1, far: 45 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  add(sun); add(sun.target);
  const warm = [];                                                        // lights that breathe a little (the hall, paper lanterns)
  const light = (color, i, dist, x, y, z) => { const l = add(new THREE.PointLight(color, i, dist, 2)); l.position.set(x, y, z); warm.push({ l, i, ph: rand() * 6 }); return l; };

  // ---- far away (seen only from the run's screens, pulled back): the dusk sky, a volcano, a far tree line --------------------
  backdrop(group, far(skyPaint({ seed: 92, pal: ['#141228', '#1e1a3a', '#2c2450', '#3e2e5e', '#5a3a66', '#844a66', '#b4645e', '#e0905e'], stars: 40,
    bands: .18, curve: 1.4 })), 180, 27, 6, 8.5, -62);
  {
    const r = P.rng(93), w = 512, h = 112, n = P.noise2(w, 1, 60, r), cx = 150;
    const cone = x => h * .86 - Math.abs(x - cx) * .62, hills = x => h * (.18 + .25 * n(x, 0));
    backdrop(group, far(silhouette({ w, h, color: '#2e2a48', top: x => Math.max(cone(x), hills(x)),
      lit: (x, y) => (cone(x) > hills(x) && y < h - cone(x) + 9 + Math.sin(x * .7) * 3 && Math.abs(x - cx) < 28 ? H(P.bayer(x, y) > .3 ? '#c8c0dc' : '#9a94b8') : null) })),
      120, 26, -4, 7, -44, { alpha: true });
    const r2 = P.rng(94), n2 = P.noise2(512, 1, 10, r2);
    backdrop(group, far(silhouette({ w: 512, h: 64, color: '#221e36', top: x => 64 * (.35 + .4 * n2(x, 0)),
      lit: (x, y) => (P.rng(x * 7 + y * 131)() < .01 && y > 40 ? H('#ffb060') : null) })), 70, 9, 0, 2.6, -26, { alpha: true, fog: true });
  }

  // ---- ground: moss and earth everywhere, raked gravel around the board, a kerb of small stones between ------------------------
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(80, 50), lambert(tex(mossTex(95), { repeat: [80, 50] }))));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.02, -10); ground.receiveShadow = true;
  const gravel = add(new THREE.Mesh(new THREE.PlaneGeometry(13, 5.4), lambert(tex(gravelTex(96), { repeat: [13, 5.4] }))));
  gravel.rotation.x = -Math.PI / 2; gravel.position.set(0, -.008, .1); gravel.receiveShadow = true;
  const granite = lambert(tex(noisy({ seed: 98, pal: ['#3a3a44', '#4a4a56', '#5c5c68', '#706e7a', '#868494'], cell: 5 })), { flatShading: true });
  const mossy = lambert(tex(P.paint(32, 32, (() => { const r = P.rng(97), n = P.noise2(32, 32, 6, r), n2 = P.noise2(32, 32, 2, r);
    return (x, y) => (n(x, y) > .55 + y / 90 ? P.ramp(['#2a3a22', '#3e5028', '#566a32'].map(H), n2(x, y), x, y) : P.ramp(['#3a3a44', '#4c4c58', '#605e6c', '#767484'].map(H), .2 + n2(x, y) * .7, x, y)); })())), { flatShading: true });
  const rockG = new THREE.IcosahedronGeometry(1, 0), discG = new THREE.CylinderGeometry(1, 1.05, 1, 7);
  const rock = (x, y, z, sx, sy, sz, mat = mossy) => { const m = add(new THREE.Mesh(rockG, mat)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rand() * .5, rand() * 6, rand() * .3); m.castShadow = m.receiveShadow = true; return m; };
  for (let x = -6.4; x <= 6.4; x += .34) { if (Math.abs(x) < .7) continue; rock(x + (rand() - .5) * .08, .04, -2.62 + (rand() - .5) * .06, .16 + rand() * .06, .09, .12, granite); }
  for (const s of [-1, 1]) for (let z = -2.4; z <= 2.6; z += .34) rock(s * (6.45 + (rand() - .5) * .06), .04, z, .12, .09, .16 + rand() * .06, granite);
  // feature rocks set in the gravel, as in a dry garden
  rock(-5.2, .12, .9, .5, .32, .4); rock(-4.7, .06, 1.3, .22, .14, .2); rock(5.3, .14, 1.4, .46, .36, .42); rock(5.9, .06, .9, .2, .12, .18);

  // ---- the board: stone pavers, soft-cornered, a little moss ---------------------------------------------------------------------
  const paver = (seed, side) => {
    const r = P.rng(seed), S = 60, pal = (side === 'player' ? ['#30333e', '#3e4250', '#4e5462', '#606776', '#787f90'] : ['#3e2e2e', '#4e3a36', '#624a42', '#765c50', '#8c7062']).map(H);
    const n1 = P.noise2(S, S, 13, r), n2 = P.noise2(S, S, 4, r), moss = P.noise2(S, S, 7, r), cr = P.noise2(S, S, 20, r);
    return lambert(tex(P.paint(S, S, (x, y) => {
      const e = Math.min(x, y, S - 1 - x, S - 1 - y), corner = Math.min(Math.hypot(x - 4, y - 4), Math.hypot(x - S + 5, y - 4), Math.hypot(x - 4, y - S + 5), Math.hypot(x - S + 5, y - S + 5));
      if (e < 2 || (corner < 4 && e < 4 && corner > 3)) return [20, 18, 22];   // the joint: two pixels
      if (Math.abs(cr(x, y) - .5) < .012 && e > 4) return [26, 24, 30];       // a hairline crack
      if (moss(x, y) > .8 && e < 9) return P.ramp(['#26341e', '#364626', '#4a5a2e'].map(H), n2(x, y), x, y);
      return P.ramp(pal, .3 + .35 * n1(x, y) + .2 * n2(x, y) + (e < 3 ? .18 : y < 6 ? .08 : 0), x, y);
    }), { wrap: false }));
  };
  const sideMats = { player: lambert(null, { color: 0x30323e }), enemy: lambert(null, { color: 0x403030 }) };
  const seamMat = new THREE.MeshLambertMaterial({ color: 0x9a2216, emissive: 0x300806 });

  // ---- stone lanterns (toro) by the board, lit, paper windows ----------------------------------------------------------------------
  const paper = lambert(tex(P.paint(8, 8, (x, y) => (x === 0 || x === 7 || y === 0 || y === 7 || x === 4 ? [40, 30, 26] : H(y < 4 ? '#ffe0a0' : '#ffc878'))), { wrap: false }), { emissive: 0xffc070, emissiveIntensity: 1.1 });
  const lanterns = [];
  for (const [x, z, seed] of [[-3.55, -1.9, 1], [3.55, -1.9, 2]]) {
    box(group, granite, .62, .12, .62, x, .06, z); box(group, mossy, .5, .08, .5, x, .16, z);
    const sh = add(new THREE.Mesh(new THREE.CylinderGeometry(.1, .13, .62, 8), granite)); sh.position.set(x, .5, z); sh.castShadow = true;
    box(group, granite, .56, .1, .56, x, .86, z);
    const fb = add(new THREE.Mesh(new THREE.BoxGeometry(.38, .34, .38), [paper, paper, granite, granite, paper, paper])); fb.position.set(x, 1.08, z);
    const roof = add(new THREE.Mesh(new THREE.ConeGeometry(.48, .3, 6), mossy)); roof.position.set(x, 1.4, z); roof.castShadow = true;
    const tip = add(new THREE.Mesh(new THREE.SphereGeometry(.07, 6, 4), granite)); tip.position.set(x, 1.6, z);
    lanterns.push(fire(group, flameTex, x, 1.08, z + .02, { w: .12, h: .18, color: 0xffa850, power: .85, seed, dist: 6.5 }));
  }

  // ---- the path back to the hall: stepping stones in the moss ----------------------------------------------------------------------
  for (let k = 0, z = -2.95; k < 6; k++, z -= .58) { const s = .3 + rand() * .08, m = add(new THREE.Mesh(discG, granite));
    m.position.set((k % 2 ? .14 : -.12) + (rand() - .5) * .1, .03, z); m.scale.set(s * 1.25, .07, s); m.rotation.y = rand() * 3; m.receiveShadow = m.castShadow = true; }

  // ---- the shrine hall ---------------------------------------------------------------------------------------------------------------
  const vermilion = lambert(tex(noisy({ seed: 99, w: 16, h: 32, pal: ['#6a160e', '#8a2012', '#a82c18', '#c43a20'], cell: 6 })), { flatShading: true });
  const black = lambert(null, { color: 0x181416, flatShading: true });
  const planks = lambert(tex(plankTex(100), { repeat: [3, 1] }));
  const hz = -7.2, HW = 3.4;                                                // the front of the veranda; its half-width
  {
    box(group, planks, HW * 2 + .6, .5, 2.6, 0, .25, hz - 1.3);                           // the platform
    box(group, lambert(tex(plankTex(101, ['#241610', '#30201a', '#3c2a20']), { repeat: [4, 1] })), HW * 2 + .6, .08, .12, 0, .46, hz + .02);   // its lip
    for (let k = 0; k < 3; k++) box(group, planks, 1.6, .16, .3, 0, .08 + k * .16, hz + .5 - k * .3);   // steps
    const shoji = new THREE.MeshLambertMaterial({ map: tex(shojiTex(), { wrap: false }), emissive: 0xffd8a0, emissiveMap: tex(shojiTex(), { wrap: false }), emissiveIntensity: .5 });
    const cols = [-HW, -1.1, 1.1, HW];
    for (const x of cols) { const p = add(new THREE.Mesh(new THREE.CylinderGeometry(.1, .11, 2.1, 8), vermilion)); p.position.set(x, 1.55, hz - .15); p.castShadow = true;
      box(group, black, .26, .1, .26, x, .54, hz - .15); }
    for (let i = 0; i < cols.length - 1; i++) {                                              // paper screens between the pillars
      const a = cols[i], b = cols[i + 1], w = b - a - .24; if (Math.abs(a + b) < .1) continue;   // the middle bay is the open door
      const s = add(new THREE.Mesh(new THREE.PlaneGeometry(w, 1.6), shoji)); s.position.set((a + b) / 2, 1.38, hz - .9);
      box(group, vermilion, w + .1, .06, .08, (a + b) / 2, .84, hz - .1);                     // the rail
      for (let x = a + .4; x < b - .2; x += .38) box(group, vermilion, .04, .3, .04, x, .7, hz - .1);
    }
    // the open door: a dark interior with an altar's glow
    const inside = add(new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.6), new THREE.MeshBasicMaterial({ color: 0x1a0e0c }))); inside.position.set(0, 1.38, hz - 1.6);
    const altar = add(new THREE.Mesh(new THREE.PlaneGeometry(.5, .3), new THREE.MeshBasicMaterial({ color: 0xffb060 }))); altar.position.set(0, 1.0, hz - 1.55);
    box(group, vermilion, HW * 2 + .4, .14, .18, 0, 2.5, hz - .15);                         // the beam over the pillars
    for (const s of [-1, 1]) box(group, lambert(tex(P.paint(32, 32, (x, y) => (x % 16 < 2 || y % 16 < 2 ? H('#3a241a') : P.ramp(['#8a7e70', '#9a8e7e', '#aa9e8c'].map(H), .5 + ((x * 3 + y * 5) % 7) / 20, x, y))))), .1, 2, 2.4, s * (HW + .02), 1.5, hz - 1.3);   // the side walls
    // the eave: rafters underneath, tiles along the edge, rising back out of sight
    const eave = add(new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 1.4, .1, 2.6), [black, black, black, lambert(tex(rafterTex(), { repeat: [12, 1] })), black, black]));
    eave.position.set(0, 2.66, hz - .9); eave.rotation.x = -.18; eave.castShadow = true;
    const edge = add(new THREE.Mesh(new THREE.BoxGeometry(HW * 2 + 1.6, .2, .18), [black, black, black, black, lambert(tex(tileEdgeTex(), { repeat: [12, 1] })), black]));
    edge.position.set(0, 2.83, hz + .45); edge.rotation.x = -.18;
    for (const s of [-1, 1]) { const tip = box(group, black, .7, .14, .2, s * (HW + 1.05), 2.95, hz + .45); tip.rotation.z = s * .3; }
    // the sacred rope over the door, with paper streamers
    const rope = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.05, 2.3, hz + .08), new THREE.Vector3(0, 2.12, hz + .12), new THREE.Vector3(1.05, 2.3, hz + .08)]);
    add(new THREE.Mesh(new THREE.TubeGeometry(rope, 16, .06, 6), lambert(null, { color: 0xc8b07a })));
    const shide = lambert(null, { color: 0xf4f0e6, side: THREE.DoubleSide, emissive: 0x605a50 });
    for (const x of [-.6, 0, .6]) { const p = add(new THREE.Mesh(new THREE.PlaneGeometry(.09, .32), shide)); p.position.set(x, 1.98 + Math.abs(x) * .15, hz + .14); p.rotation.z = .12; }
    light(0xffc47a, 2, 4.5, -2.2, 1.2, hz + .3); light(0xffc47a, 2, 4.5, 2.2, 1.2, hz + .3);   // the screens' glow on the veranda (the altar glows by itself)
  }
  // paper lanterns under the eave, swaying, two red and two white
  const chochin = [];
  for (const [x, red] of [[-2.25, true], [2.25, true]]) {
    const piv = add(new THREE.Group()); piv.position.set(x, 2.48, hz + .12);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .42, 10), new THREE.MeshLambertMaterial({ map: tex(chochinTex(red), { wrap: false }), emissive: red ? 0xff5030 : 0xffd8a0, emissiveMap: tex(chochinTex(red), { wrap: false }), emissiveIntensity: .9 }));
    m.position.y = -.36; piv.add(m); const cord = new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .16, 4), black); cord.position.y = -.08; piv.add(cord);
    chochin.push({ piv, ph: rand() * 6 }); light(red ? 0xff6a3a : 0xffc88a, 1.1, 3, x, 2.05, hz + .5);
  }

  // ---- maples: trunks, and crowns of leaf clumps facing the camera ---------------------------------------------------------------------
  const barkM = lambert(tex(P.paint(16, 64, (() => { const r = P.rng(102), n = P.noise2(16, 64, 3, r); return (x, y) => P.ramp(['#141012', '#221a1a', '#322626', '#44342e'].map(H), .2 + n(x, y) * .5 + (x > 10 ? .2 : 0) - (x < 3 ? .2 : 0), x, y); })()), { repeat: [1, 2] }));
  const PALS = [['#4a1210', '#7e1c12', '#b02a16', '#d8441e', '#f0682c', '#ffa05a'], ['#4e220c', '#8a3a12', '#c05818', '#e47a22', '#f8a034', '#ffd070'],
    ['#44300c', '#7a5612', '#b07c18', '#d8a222', '#f0c440', '#fff08a']];
  const clumps = PALS.map((pal, k) => [0, 1, 2].map(j => new THREE.MeshLambertMaterial({ map: tex(leafClump(300 + k * 7 + j, pal), { wrap: false }), alphaTest: .5, side: THREE.DoubleSide,
    emissive: 0xffffff, emissiveMap: null, emissiveIntensity: 0 })));
  for (const set of clumps) for (const m of set) { m.emissiveMap = m.map; m.emissiveIntensity = .42; }   // autumn leaves glow a little at dusk
  const limb = (x0, y0, z0, x1, y1, z1, r0) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), len = a.distanceTo(b);
    const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r0 * .55, r0, len, 7), barkM)); m.position.copy(a).add(b).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); m.castShadow = true; return m; };
  /* a maple at (x, z), h tall, its crown spreading w wide; hue 0 red, 1 orange, 2 gold */
  const maple = (x, z, h, w, hue, seed, lean = 0) => {
    const r = P.rng(seed), top = [x + lean, h * .62, z];
    limb(x, 0, z, ...top, .07 + h * .035);
    for (let k = 0; k < 4; k++) { const a = r() * 6.283, d = w * (.25 + r() * .25); limb(...top, x + lean + Math.cos(a) * d, h * (.75 + r() * .15), z + Math.sin(a) * d * .5, .04 + h * .015); }
    const n = Math.round(14 + w * 7);
    for (let k = 0; k < n; k++) {
      const a = r() * 6.283, d = Math.sqrt(r()), cx = x + lean + Math.cos(a) * d * w * .55, cy = h * (.66 + r() * .3) + (1 - d) * h * .08, cz = z + Math.sin(a) * d * w * .3;
      const s = (.55 + r() * .45) * Math.min(1.3, .45 + w * .14), set = clumps[r() < .75 ? hue : (r() * 3) | 0];
      card(null, s, s, { mat: set[(r() * 3) | 0], yaw: (r() - .5) * .4, roll: (r() - .5) * 1.2 }).position.set(cx, cy, cz);
    }
  };
  maple(-4.7, -4.4, 2.75, 3, 0, 1, .4);        // the big red one, top left
  maple(5.4, -6.4, 2.6, 2.8, 1, 2, -.3);       // orange, behind the pond, top right
  maple(-7.4, -7.6, 2.5, 2.4, 2, 3); maple(7.6, -9.4, 2.3, 2.4, 0, 4); maple(-4.2, -10.4, 2.2, 2.2, 1, 5);
  maple(4.2, -11.2, 2.1, 2.2, 2, 6); maple(-9.6, -11.6, 2.2, 2.6, 0, 7); maple(9.4, -12.6, 2, 2.4, 1, 8);
  // a branch hanging into the top-right corner, close to the camera (it goes soft in the blur)
  for (let k = 0; k < 7; k++) card(null, .62, .62, { mat: clumps[0][k % 3], roll: rand() * 3 }).position.set(1.9 + k * .2, 2.9 - k * .03 + (k % 2) * .1, 1.7 + (k % 3) * .12);
  limb(3.6, 3.3, 1.5, 1.8, 2.95, 1.8, .035);

  // ---- shrubs along the back of the gravel --------------------------------------------------------------------------------------
  const bushM = [0, 1].map(k => new THREE.MeshLambertMaterial({ map: tex(bushClump(400 + k, k ? ['#142416', '#1e3420', '#2c4a2a', '#3e6234', '#567a40'] : ['#2a1a10', '#4a2414', '#6a3418', '#8a4a20', '#a8642a']), { wrap: false }), alphaTest: .5, side: THREE.DoubleSide }));
  for (const [x, z, s, k] of [[-1.7, -3.1, .8, 1], [-2.5, -3.25, .65, 0], [1.6, -3.15, .75, 1], [2.6, -3.3, .6, 1], [-4.4, -3.6, .9, 1], [4.4, -3.4, .7, 0], [-6.2, -2.4, 1, 1], [6.4, -2.1, .9, 1]])
    card(null, s * 1.3, s, { mat: bushM[k] }).position.set(x, s * .42, z);

  // ---- the foreground: ferns and stones in the bottom corners (soft in the tilt-shift) --------------------------------------------------
  const fernM = [0, 1].map(k => new THREE.MeshLambertMaterial({ map: tex(fernTex(600 + k), { wrap: false }), alphaTest: .5, side: THREE.DoubleSide }));
  for (const [x, z, s] of [[-3.3, 2.15, .9], [-2.7, 2.4, .7], [-3.6, 2.5, .6], [3.1, 2.2, .85], [2.6, 2.5, .6], [3.5, 2.45, .7]]) card(null, s, s, { mat: fernM[(x * 10 | 0) & 1], tilt: .2 }).position.set(x, s * .42, z);
  rock(-2.95, .1, 2.3, .26, .17, .2); rock(3.0, .08, 2.35, .22, .14, .18); rock(-2.2, .05, 2.6, .12, .08, .1, granite);

  // ---- the water basin (tsukubai) with its bamboo spout ------------------------------------------------------------------------
  const water = tex(waterTex(), { repeat: [2, 2] }), waterM = new THREE.MeshLambertMaterial({ map: water, emissive: 0xffffff, emissiveMap: water, emissiveIntensity: .45 });
  const bamboo = lambert(tex(bambooTex(), { repeat: [1, 1] }));
  {
    const bx = -2.6, bz = -4.1;
    rock(bx, .2, bz, .42, .26, .36, granite);
    const pool = add(new THREE.Mesh(new THREE.CircleGeometry(.2, 12), waterM)); pool.rotation.x = -Math.PI / 2; pool.position.set(bx, .43, bz);
    const spout = add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .9, 6), bamboo)); spout.position.set(bx + .45, .62, bz - .05); spout.rotation.z = 1.2;
    const post = add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .8, 6), bamboo)); post.position.set(bx + .82, .4, bz - .05);
  }

  // ---- the koi pond on the right: water, a stone rim, lily pads, koi turning ---------------------------------------------------------
  const koi = [], shafts = [];
  {
    const px = 4.4, pz = -4.3;
    const pond = add(new THREE.Mesh(new THREE.CircleGeometry(1, 24), waterM)); pond.rotation.x = -Math.PI / 2; pond.scale.set(1.45, .9, 1); pond.position.set(px, .015, pz);
    for (let a = 0; a < 6.283; a += .3) rock(px + Math.cos(a) * 1.5, .05, pz + Math.sin(a) * .95, .2 + rand() * .1, .1, .16, rand() < .5 ? granite : mossy);
    const pad = new THREE.MeshLambertMaterial({ map: tex(P.paint(12, 12, (x, y) => { const d = Math.hypot(x - 5.5, y - 5.5); return d < 5.5 && !(x > 5 && Math.abs(y - 5.5) < 1) ? P.ramp(['#1a3a1c', '#2a5226', '#3c6a2e'].map(H), .3 + (y < 6 ? .4 : 0), x, y) : [0, 0, 0, 0]; }), { wrap: false }), alphaTest: .5 });
    for (const [dx, dz, s] of [[-.9, .3, .26], [-.7, .45, .18], [.8, -.4, .24], [1.1, .2, .2]]) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(s, s), pad)); m.rotation.x = -Math.PI / 2; m.rotation.z = rand() * 6; m.position.set(px + dx, .025, pz + dz); }
    // a small lantern on the far bank, its light lying on the water
    box(group, granite, .3, .5, .3, px + .6, .25, pz - 1.05); const lb = add(new THREE.Mesh(new THREE.BoxGeometry(.26, .22, .26), [paper, paper, granite, granite, paper, paper])); lb.position.set(px + .6, .61, pz - 1.05);
    const lr = add(new THREE.Mesh(new THREE.ConeGeometry(.3, .2, 4), mossy)); lr.position.set(px + .6, .82, pz - 1.05); lr.rotation.y = Math.PI / 4;
    light(0xffb060, 1.4, 3.2, px + .6, .7, pz - .8);
    const glint = add(new THREE.Mesh(new THREE.PlaneGeometry(.1, .9), new THREE.MeshBasicMaterial({ map: tex(shaftTex(), { wrap: false }), transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })));
    glint.rotation.x = -Math.PI / 2; glint.rotation.z = Math.PI; glint.position.set(px + .6, .03, pz - .45); shafts.push({ m: glint, ph: 1, base: .45, amp: .12 });
    for (let k = 0; k < 4; k++) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(.3, .15), new THREE.MeshLambertMaterial({ map: tex(koiTex(k % 3), { wrap: false }), alphaTest: .5, emissive: 0x401808, emissiveIntensity: .5 })));
      m.rotation.x = -Math.PI / 2; koi.push({ m, cx: px, cz: pz, rx: .55 + k * .17, rz: .3 + k * .1, sp: (.25 + rand() * .2) * (k % 2 ? 1 : -1), ph: rand() * 6 }); }
  }

  // ---- bamboo at the right edge -----------------------------------------------------------------------------------------------------
  const bambooLeaf = new THREE.MeshLambertMaterial({ map: tex(P.paint(32, 16, (() => { const r = P.rng(403); const pts = []; for (let k = 0; k < 9; k++) pts.push([r() * 26 + 3, r() * 10 + 3, r() < .5 ? 1 : -1]);
    return (x, y) => { for (const [lx, ly, s] of pts) { const dx = x - lx, dy = y - ly - dx * .25 * s; if (Math.abs(dy) < 1.4 - Math.abs(dx) / 6 && Math.abs(dx) < 7) return H(dx * s > 0 ? '#6a9a3a' : '#4a7a2a'); } return [0, 0, 0, 0]; }; })()), { wrap: false }), alphaTest: .5, side: THREE.DoubleSide });
  for (let k = 0; k < 9; k++) {
    const x = 5.6 + (rand() - .5) * 1.2, z = -2.3 - rand() * 1.3, h = 4.5 + rand() * 2;
    const c = add(new THREE.Mesh(new THREE.CylinderGeometry(.05, .06, h, 6), bamboo)); c.position.set(x, h / 2, z); c.rotation.z = (rand() - .5) * .12; c.castShadow = true;
    for (let j = 0; j < 3; j++) card(null, .9, .45, { mat: bambooLeaf, roll: (rand() - .5) * .8 }).position.set(x - .3 + rand() * .2, 1.9 + j * .5 + rand() * .3, z + .1);
  }

  // ---- the torii tunnel off to the left, receding into the trees ---------------------------------------------------------------------
  for (let k = 0; k < 8; k++) {
    const x = -4.9 - k * .55, z = -6.8 - k * 1.0, h = 2.0, w = 1.2;
    for (const s of [-1, 1]) { const p = add(new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, h, 6), vermilion)); p.position.set(x + s * w / 2, h / 2, z); p.castShadow = true; }
    box(group, vermilion, w + .3, .08, .1, x, h - .3, z); box(group, black, w + .5, .1, .14, x, h, z);
  }

  // ---- mist in layers, drifting; light slanting through the maples ---------------------------------------------------------------------
  const mists = [];
  for (const [z, y, w, h, op, seed] of [[-6, .25, 26, .9, .16, 1], [-9.4, .45, 30, 1.4, .26, 2], [-12.6, .65, 34, 2, .34, 3], [-16, .9, 40, 2.6, .42, 4]]) {
    const t = tex(mistTex(500 + seed), { repeat: [2, 1], mip: false }); t.magFilter = t.minFilter = THREE.LinearFilter;
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: op, depthWrite: false, color: 0xb8b0d8, fog: true })));
    m.position.set(0, y, z); m.rotation.x = -.2; m.renderOrder = 2; mists.push({ t, sp: .0025 + seed * .0008 });
  }
  for (const [x, z, a] of [[-3.2, -4.4, .35], [-1.2, -6, .3], [1.8, -7.5, .28]]) {
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(.9, 5), new THREE.MeshBasicMaterial({ map: tex(shaftTex(), { wrap: false }), transparent: true, opacity: .1, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })));
    m.position.set(x, 2.2, z); m.rotation.z = a; shafts.push({ m, ph: rand() * 6 });
  }

  function update(dt, time, camera) {
    hemi.intensity = T.sky * 1.5; sun.intensity = T.moon * .9; updateFires(lanterns, time, camera);
    const t = time / 1000;
    for (const w of warm) w.l.intensity = w.i * (1 + Math.sin(t * 2.1 + w.ph) * .04 + Math.sin(t * 5.3 + w.ph) * .02);
    for (const c of chochin) c.piv.rotation.z = Math.sin(t * .9 + c.ph) * .05;
    for (const k of koi) { const a = t * k.sp + k.ph, x = k.cx + Math.cos(a) * k.rx, z = k.cz + Math.sin(a) * k.rz;
      k.m.position.set(x, .03, z); k.m.rotation.z = -a - (k.sp > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.sin(t * 4 + k.ph) * .15; }
    water.offset.set(t * .02, t * .012);
    for (const m of mists) m.t.offset.x = t * m.sp;
    for (const s of shafts) s.m.material.opacity = (s.base ?? .07) + Math.sin(t * .4 + s.ph) * (s.amp ?? .03);
  }
  return { group, fog, tileMat: paver, sideMat: s => sideMats[s], seamMat, emitters: lanterns, weather: { kind: 'leaves' }, update,
    // the renderer's look for this stage: a miniature's tilt-shift band across the board, a longer depth of field so the
    // hall reads, and a blue-hour grade (warm lights, cool shadows)
    post: { tilt: .5, band: .24, mid: .42, dofRange: 9, grade: [1.03, 1.0, 1.04], lift: [0, .004, .022] } };
}
