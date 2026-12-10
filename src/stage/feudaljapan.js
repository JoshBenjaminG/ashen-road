/* Act 2: feudal Japan in autumn. A shrine at dusk: a vermilion torii behind the board, stone lanterns lit on either
   side, maples in red, orange and gold shedding their leaves, a low fence and a hall in the trees; far off, pagodas and a
   snow-capped volcano against a setting sun. The board is stone pavers, grey on the player's side and warm on the
   enemy's, set in raked gravel strewn with leaves. */
import * as THREE from 'three';
import { T } from '../tuning.js';
import { P, lambert, tex, far, backdrop, box, fire, updateFires, skyPaint, silhouette, noisy } from './envkit.js';
import { makeDeadTree } from './props.js';

export function feudalJapan({ flameTex }) {
  const group = new THREE.Group(), fog = new THREE.FogExp2(0x6a4060, .034), rand = P.rng(91);
  const add = o => (group.add(o), o);

  // ---- light: warm dusk from low on the right, a rosy sky, lanterns ------------------------------------------------------
  const hemi = add(new THREE.HemisphereLight(0xb07a9a, 0x2a1a24, T.sky));
  const sun = new THREE.DirectionalLight(0xffb27a, T.moon * 1.1);
  sun.position.set(11, 6, -10); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 40 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  add(sun); add(sun.target);

  // ---- sky, the volcano, pagodas ------------------------------------------------------------------------------------------
  backdrop(group, far(skyPaint({ seed: 92, pal: ['#1a1330', '#2a1a44', '#46225a', '#6a2c62', '#933a5e', '#c25a55', '#e5834f', '#f6b06a'],
    disc: { x: .7, y: .82, r: 12, c: '#ffd59a', rim: '#f6b06a', glow: .22 }, bands: .22, curve: 1.3 })), 180, 27, 6, 8.5, -62);
  {
    const r = P.rng(93), w = 512, h = 112, n = P.noise2(w, 1, 60, r), cx = 150;
    const cone = x => h * .86 - Math.abs(x - cx) * .62, hills = x => h * (.18 + .25 * n(x, 0));
    backdrop(group, far(silhouette({ w, h, color: '#3a2a4a', top: x => Math.max(cone(x), hills(x)),
      lit: (x, y) => (cone(x) > hills(x) && y < h - cone(x) + 9 + Math.sin(x * .7) * 3 && Math.abs(x - cx) < 28 ? P.hex(P.bayer(x, y) > .3 ? '#d8c8d8' : '#b0a0b8') : null) })),
      120, 26, -4, 7, -44, { alpha: true });
  }
  {
    const r = P.rng(94), w = 512, h = 96, n = P.noise2(w, 1, 14, r), pag = [];
    for (let k = 0; k < 4; k++) pag.push({ cx: 40 + k * 120 + r() * 60, tiers: 3 + (r() * 3 | 0), base: 16 + r() * 8 });
    const top = x => {
      let t = h * (.1 + .16 * n(x, 0));                // a tree line
      for (const p of pag) for (let k = 0; k < p.tiers; k++) {
        const hw = p.base - k * 3.2, y0 = 6 + k * 13, eave = Math.abs(x - p.cx);
        if (eave < hw + 3) t = Math.max(t, y0 + 11 - (eave > hw ? (eave - hw) * 1.5 : 0) + (eave > hw - 2 && eave < hw + 2 ? 1 : 0));
        if (k === p.tiers - 1 && eave < 1) t = Math.max(t, y0 + 24);   // the spire
      }
      return t;
    };
    backdrop(group, far(silhouette({ w, h, color: '#241830', top, lit: (x, y) => (P.rng(x * 7 + y * 131)() < .012 && y > h * .55 ? P.hex('#ffb060') : null) })), 60, 11.5, -1, 4.6, -24, { alpha: true, fog: true });
  }

  // ---- ground: packed earth with fallen leaves; raked gravel under the board ----------------------------------------------
  const earth = P.paint(64, 64, (() => { const r = P.rng(95), n1 = P.noise2(64, 64, 18, r), n2 = P.noise2(64, 64, 5, r), pal = ['#2a2024', '#3a2c2c', '#4a3a34', '#5c4a3e', '#6e5a48'].map(P.hex);
    const leaf = ['#9a3418', '#c8501e', '#e0782a', '#d8a038'].map(P.hex), lit = P.noise2(64, 64, 2, r);
    return (x, y) => (lit(x, y) > .72 && P.bayer(x, y) > .35 ? leaf[(x * 7 + y * 3) % 4] : P.ramp(pal, .25 + .45 * n1(x, y) + .25 * n2(x, y), x, y)); })());
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(70, 38), lambert(tex(earth, { repeat: [70, 38] }))));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.02, -5); ground.receiveShadow = true;
  const gravel = P.paint(64, 64, (() => { const r = P.rng(96), n = P.noise2(64, 64, 3, r), pal = ['#4c4852', '#5e5a64', '#726e78', '#88848c', '#9a96a0'].map(P.hex);
    const leaf = ['#9a3418', '#c8501e', '#e0782a', '#d8a038'].map(P.hex), lit = P.noise2(64, 64, 2, r);
    return (x, y) => (lit(x + 11, y + 4) > .8 && P.bayer(x, y) > .5 ? leaf[(x * 5 + y) % 4] : P.ramp(pal, .35 + .35 * n(x, y) + ((y + Math.round(Math.sin(x / 10) * 2)) % 6 < 2 ? -.3 : .1), x, y)); })());
  const strip = add(new THREE.Mesh(new THREE.PlaneGeometry(40, 4.6), lambert(tex(gravel, { repeat: [40, 4.6] }))));
  strip.rotation.x = -Math.PI / 2; strip.position.set(0, -.005, .1); strip.receiveShadow = true;

  // ---- the board: stone pavers, soft-cornered, a little moss -----------------------------------------------------------------
  const paver = (seed, side) => {
    const r = P.rng(seed), S = 52, pal = (side === 'player' ? ['#2e3036', '#3c3e46', '#4c4f58', '#5e616a', '#72757e'] : ['#3a2c26', '#4a3830', '#5c463a', '#6e5646', '#806654']).map(P.hex);
    const n1 = P.noise2(S, S, 11, r), n2 = P.noise2(S, S, 4, r), moss = P.noise2(S, S, 7, r);
    return lambert(tex(P.paint(S, S, (x, y) => {
      const e = Math.min(x, y, S - 1 - x, S - 1 - y), corner = Math.min(Math.hypot(x - 4, y - 4), Math.hypot(x - S + 5, y - 4), Math.hypot(x - 4, y - S + 5), Math.hypot(x - S + 5, y - S + 5));
      if (e < 1 || (corner < 4 && e < 4 && corner > 3)) return [24, 20, 22];
      if (side === 'player' && moss(x, y) > .78 && e < 8) return P.ramp(['#2c3a24', '#3c4c2c', '#4e5e34'].map(P.hex), n2(x, y), x, y);
      return P.ramp(pal, .3 + .35 * n1(x, y) + .2 * n2(x, y) + (e < 3 ? .15 : 0), x, y);
    }), { wrap: false }));
  };
  const sideMats = { player: lambert(null, { color: 0x3c3e46 }), enemy: lambert(null, { color: 0x4a3830 }) };
  const seamMat = new THREE.MeshLambertMaterial({ color: 0x8a1c14, emissive: 0x200404 });

  // ---- the torii --------------------------------------------------------------------------------------------------------------
  const vermilion = lambert(tex(noisy({ seed: 97, w: 16, h: 32, pal: ['#7a1c10', '#9a2614', '#b8321a', '#cc4422'], cell: 6 })), { flatShading: true });
  const black = lambert(null, { color: 0x1a1414, flatShading: true });
  {
    const tz = -6.6;
    for (const x of [-2.2, 2.2]) { const p = add(new THREE.Mesh(new THREE.CylinderGeometry(.15, .19, 4.1, 8), vermilion)); p.position.set(x, 2.05, tz); p.castShadow = true;
      box(group, black, .46, .3, .46, x, .15, tz); }
    box(group, vermilion, 4.9, .2, .24, 0, 3.2, tz);                       // nuki
    box(group, vermilion, .2, .55, .2, 0, 3.55, tz);                       // the tablet's strut
    box(group, vermilion, 5.5, .22, .32, 0, 3.92, tz);                     // shimaki
    const kasagi = box(group, black, 6, .24, .42, 0, 4.15, tz);            // the top beam, its ends turned up
    for (const s of [-1, 1]) { const e = box(group, black, .9, .22, .42, s * 3.25, 4.28, tz); e.rotation.z = s * .28; }
    kasagi.castShadow = true;
  }

  // ---- stone lanterns, lit -------------------------------------------------------------------------------------------------------
  const granite = lambert(tex(noisy({ seed: 98, pal: ['#3a3a40', '#4a4a52', '#5c5c64', '#6e6e76'], cell: 6 })), { flatShading: true });
  const lanterns = [];
  for (const [x, z, seed] of [[-3.4, -1.8, 1], [3.4, -1.8, 2]]) {
    box(group, granite, .55, .14, .55, x, .07, z); const sh = add(new THREE.Mesh(new THREE.CylinderGeometry(.09, .12, .62, 6), granite)); sh.position.set(x, .45, z); sh.castShadow = true;
    box(group, granite, .5, .1, .5, x, .8, z);
    const boxM = [granite, granite, granite, granite, new THREE.MeshBasicMaterial({ color: 0xffc070 }), granite];
    const fb = add(new THREE.Mesh(new THREE.BoxGeometry(.36, .32, .36), boxM)); fb.position.set(x, 1.01, z);
    const roof = add(new THREE.Mesh(new THREE.ConeGeometry(.42, .32, 4), granite)); roof.position.set(x, 1.33, z); roof.rotation.y = Math.PI / 4; roof.castShadow = true;
    const tip = add(new THREE.Mesh(new THREE.SphereGeometry(.06, 6, 4), granite)); tip.position.set(x, 1.52, z);
    const f = fire(group, flameTex, x, 1.02, z + .05, { w: .2, h: .26, color: 0xffb060, power: .8, seed, dist: 7 }); lanterns.push(f);
  }

  // ---- maples in autumn ------------------------------------------------------------------------------------------------------------
  const bark = lambert(tex(noisy({ seed: 99, w: 16, h: 32, pal: ['#1a1214', '#2a1c1c', '#3a2826'], cell: 3 }), { repeat: [1, 2] }), { flatShading: true });
  const leafPal = [['#6a1a10', '#9a2a14', '#c8401c', '#e0602a'], ['#8a3a10', '#c05a18', '#e07c24', '#f0a040'], ['#7a5010', '#b07a1c', '#d8a030', '#f0c850']];
  const foliage = leafPal.map((pal, k) => lambert(tex(P.paint(16, 16, (() => { const r = P.rng(100 + k), n = P.noise2(16, 16, 3, r); return (x, y) => P.ramp(pal.map(P.hex), .25 + .7 * n(x, y), x, y); })())), { flatShading: true }));
  const blob = new THREE.IcosahedronGeometry(1, 0);
  const maple = (x, z, h, seed) => {
    const t = makeDeadTree(bark, h, seed, (rand() - .5) * .1); t.position.set(x, 0, z); add(t);
    const r = P.rng(seed * 13);
    const hue = seed % 3;                           // each tree leans red, orange or gold, with a little of the others
    for (let k = 0; k < 16; k++) { const a = r() * Math.PI * 2, d = r() * h * .38, m = new THREE.Mesh(blob, foliage[r() < .7 ? hue : r() * 3 | 0]), s = h * (.13 + r() * .1);
      m.position.set(x + Math.cos(a) * d, h * (.72 + r() * .3), z + Math.sin(a) * d * .6); m.scale.set(s * 1.3, s, s * 1.1); m.rotation.set(r() * 3, r() * 3, 0); m.castShadow = true; add(m); }
  };
  maple(-5, -3.9, 3.2, 1); maple(5.6, -4.9, 3.8, 2); maple(-8.4, -9.5, 4.6, 3); maple(8.6, -10.2, 4.4, 4); maple(-3.9, 3.6, 2.2, 5);
  maple(-11, -6, 4, 6); maple(11.5, -7, 4.2, 7);

  // ---- a low fence, a shrine hall, stones ------------------------------------------------------------------------------------
  const wood = lambert(tex(noisy({ seed: 101, w: 16, h: 16, pal: ['#2a1c16', '#3a281e', '#4a3426'], cell: 4, lines: (x) => (x % 4 === 0 ? -.2 : 0) })), { flatShading: true });
  for (const [x0, x1] of [[-7, -2.8], [2.8, 7]]) {
    for (let x = x0; x <= x1 + .01; x += 1.05) box(group, wood, .12, .8, .12, x, .4, -4.3);
    for (const y of [.35, .65]) box(group, wood, x1 - x0 + .2, .07, .06, (x0 + x1) / 2, y, -4.3);
  }
  const plaster = lambert(tex(P.paint(32, 32, (x, y) => (x % 16 < 2 || y % 16 < 2 ? P.hex('#3a281e') : P.ramp(['#a89c8c', '#b8ac9a', '#c4b8a6'].map(P.hex), .5 + ((x * 3 + y * 5) % 7) / 20, x, y)))));
  const tile = lambert(null, { color: 0x2a2a34, flatShading: true });
  const hall = (x, z, w, d, h) => { box(group, plaster, w, h, d, x, h / 2, z);
    const roof = add(new THREE.Mesh(new THREE.ConeGeometry(1, 1, 4), tile)); roof.position.set(x, h + .7, z); roof.rotation.y = Math.PI / 4; roof.scale.set(w * .82, 1.5, d * .82); roof.castShadow = true;
    box(group, tile, w + .7, .12, d + .7, x, h + .05, z); };
  hall(-7, -12.5, 4.2, 2.6, 2.2); hall(7.5, -13.5, 3, 2.2, 1.8);
  const rockG = new THREE.IcosahedronGeometry(1, 0);
  for (let k = 0; k < 26; k++) { const x = (rand() - .5) * 22, z = -2.8 - rand() * 8; if (Math.abs(x) < 3 && z > -7) continue;
    const s = .1 + rand() * .3, m = add(new THREE.Mesh(rockG, granite)); m.scale.set(s * 1.4, s * .7, s); m.position.set(x, s * .25, z); m.rotation.set(rand(), rand() * 3, 0); m.castShadow = m.receiveShadow = true; }

  function update(dt, time, camera) { hemi.intensity = T.sky; sun.intensity = T.moon * 1.1; updateFires(lanterns, time, camera); }
  return { group, fog, tileMat: paver, sideMat: s => sideMats[s], seamMat, emitters: lanterns, weather: { kind: 'leaves' }, update };
}
