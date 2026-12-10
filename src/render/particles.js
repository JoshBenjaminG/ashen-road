/* Air: embers rising from the braziers and the ash fields, ash flakes drifting down, and dust puffs when a fighter
   lands. Particles are square points a whole buffer pixel or two wide, so they read as pixel art. */
import * as THREE from 'three';
import { T } from '../tuning.js';
import { PIX } from './pipeline.js';

const VERT = `uniform float uPix; attribute float aSize; attribute vec3 aColor; attribute float aAlpha; varying vec3 vC; varying float vA;
void main(){ vC = aColor; vA = aAlpha; gl_PointSize = aSize * uPix; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = `varying vec3 vC; varying float vA; void main(){ if (vA <= .01) discard; gl_FragColor = vec4(vC * vA, vA); }`;

/* what falls: the ash road's ash, snow, autumn leaves, cherry petals, rain (drawn as streaks). count scales the flakes, embers the
   embers; ambient: embers rise from anywhere on the ground, not only from the stage's fires */
export const WEATHER = {
  ash: { colors: [0x8a8280, 0x5e585a, 0xb0a8a4], fall: [.12, .32], sway: .15, alpha: .55, big: .15, count: 1, embers: 1, ambient: true },
  snow: { colors: [0xe8ecf4, 0xd8e0ec, 0xffffff], fall: [.35, .7], sway: .3, alpha: .95, big: .7, count: 9, embers: .5, ambient: false },
  leaves: { colors: [0xa8341a, 0xc4521f, 0xd47e2c, 0xb8923a, 0x8a4a22, 0xd8682a], fall: [.35, .7], sway: 1.1, alpha: 1, big: 0, count: 1.8, embers: 0, ambient: false, sprite: 'leaf' },
  petals: { colors: [0xf2b8c6, 0xe68fa8, 0xffd6df, 0xc96a8a], fall: [.22, .45], sway: .7, alpha: .95, big: .55, count: .45, embers: .2, ambient: false },
  rain: { colors: [0x9fb8e0, 0x7f98c8, 0xc8d8f0], fall: [9, 12], sway: 0, alpha: .4, big: 0, count: 1.4, embers: 0, ambient: false, streak: true },
};

/* a leaf, 8 x 8, in four poses for tumbling: face on, turned, edge on, and its back (darker). Grey shades with alpha;
   the leaf's own colour multiplies them */
const LEAF = [
  ['...#....', '.#.#.#..', '.##m##..', '#######.', '.#####..', '..###...', '...s....', '........'],
  ['...#....', '..###...', '..#m#...', '.#####..', '..###...', '..###...', '...s....', '........'],
  ['........', '...#....', '...#....', '...m....', '...#....', '...#....', '...s....', '........'],
  ['...#....', '..###...', '..#m#...', '.#####..', '..###...', '..###...', '...s....', '........'],
];
function leafAtlas() {
  const c = document.createElement('canvas'); c.width = 32; c.height = 8;
  const g = c.getContext('2d'), img = g.createImageData(32, 8);
  LEAF.forEach((rows, f) => rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return; const i = (y * 32 + f * 8 + x) * 4, back = f === 3;
    const v = ch === 'm' || ch === 's' ? 150 : (x + y) % 3 === 0 ? 205 : 245; img.data[i] = img.data[i + 1] = img.data[i + 2] = back ? v * .7 : v; img.data[i + 3] = 255;
  })));
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const LEAF_VERT = `uniform float uPix; attribute vec3 aColor; attribute float aFrame; varying vec3 vC; varying float vF;
void main(){ vC = aColor; vF = aFrame; gl_PointSize = 8.0 * uPix; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const LEAF_FRAG = `uniform sampler2D map; varying vec3 vC; varying float vF;
void main(){ vec2 uv = vec2((floor(gl_PointCoord.x * 8.0) + .5 + vF * 8.0) / 32.0, 1.0 - (floor(gl_PointCoord.y * 8.0) + .5) / 8.0);
  vec4 t = texture2D(map, uv); if (t.a < .5) discard; gl_FragColor = vec4(vC * t.rgb, 1.0); }`;

function pool(n, additive) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); g.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uPix: PIX }, transparent: true, depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, premultipliedAlpha: true });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  return { pts, g, pos, col, size, alpha, n, p: Array.from({ length: n }, () => ({ life: 0 })) };
}

/* opts.ambient: embers that rise from the ash anywhere, not only from braziers (default on). opts.area: where ash falls
   and ambient embers start, { x: width, z0, z1 }. braziers is read live, so a list that grows lights embers as it grows. */
/* opts.ashCount: how many flakes are falling, read every frame (default: the Air rack's ash); opts.ashMax: the most there can be.
   opts.top: how high flakes start */
export function createAir(scene, braziers, { ambient = true, area = { x: 30, z0: -12, z1: 5 }, emberMult = 1, emberSpread = .3, ashCount = () => T.ash, ashMax = 800, top = 7 } = {}) {
  const E = pool(500, true), A = pool(ashMax, false), D = pool(160, false), S = pool(300, true);
  scene.add(E.pts, A.pts, D.pts, S.pts);
  const lin = c => new THREE.Color(c);               // colours in linear space (the scene is linear)
  const EMBER = [lin(0xff8a2a), lin(0xec6418), lin(0xffc46a)];
  let W = null, ASH = null, fresh = false;
  // rain: streaks, one line segment a drop
  const RN = Math.min(ashMax, 3000), rPos = new Float32Array(RN * 6), rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.BufferAttribute(rPos, 3)); rg.setDrawRange(0, 0);
  const rainM = new THREE.LineBasicMaterial({ color: 0x9fb8e0, transparent: true, opacity: .4, depthWrite: false });
  const rain = new THREE.LineSegments(rg, rainM); rain.frustumCulled = false; scene.add(rain);
  const drops = Array.from({ length: RN }, () => ({ x: 0, y: -1, z: 0, v: 0 }));
  // leaves: pixel sprites that tumble through four poses as they fall
  const LN = Math.min(ashMax, 800), lPos = new Float32Array(LN * 3), lCol = new Float32Array(LN * 3), lFrame = new Float32Array(LN), lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(lPos, 3)); lg.setAttribute('aColor', new THREE.BufferAttribute(lCol, 3)); lg.setAttribute('aFrame', new THREE.BufferAttribute(lFrame, 1));
  lg.setDrawRange(0, 0);
  const leavesM = new THREE.ShaderMaterial({ uniforms: { map: { value: leafAtlas() }, uPix: PIX }, vertexShader: LEAF_VERT, fragmentShader: LEAF_FRAG, transparent: false, depthWrite: true });
  const leafPts = new THREE.Points(lg, leavesM); leafPts.frustumCulled = false; scene.add(leafPts);
  const leaves = Array.from({ length: LN }, () => ({ x: 0, y: -1, z: 0, v: 0, ph: 0, spin: 0, c: null }));
  function setWeather(w = {}) {
    W = { ...(WEATHER[w.kind] || WEATHER.ash), ...w }; ASH = W.colors.map(lin);
    if (w.ambient == null && !w.kind) W.ambient = ambient;
    rainM.color.set(W.colors[0]); rainM.opacity = W.alpha;
    fresh = true; for (const d of drops) { d.y = -1; d.v = 0; } for (const l of leaves) { l.y = -1; l.v = 0; }        // the old weather goes at once; the new one fills the sky
  }
  setWeather({ ambient });

  const spawnEmber = q => {
    const fromB = braziers.length > 0 && (!W.ambient || Math.random() < .55), br = fromB ? braziers[Math.random() * braziers.length | 0] : null, b = br && br.g.position;
    if (!fromB && !W.ambient) { q.x = 0; q.y = -99; q.z = 0; q.vx = q.vy = q.vz = 0; q.life = q.max = 200 + Math.random() * 300; q.c = EMBER[0]; q.s = 1; q.ph = 0; return; }
    const by = br && br.emberY != null ? br.emberY : 1.25;
    q.x = b ? b.x + (Math.random() - .5) * emberSpread : (Math.random() - .5) * area.x * .87; q.y = b ? by : Math.random() * .3;
    q.z = b ? b.z + (Math.random() - .5) * emberSpread : area.z0 + 4 + Math.random() * (area.z1 - area.z0 - 5);
    q.vx = (Math.random() - .5) * .2; q.vy = .35 + Math.random() * .6; q.vz = (Math.random() - .5) * .2;
    q.life = q.max = 1800 + Math.random() * 2600; q.c = EMBER[Math.random() * 3 | 0]; q.s = Math.random() < .2 ? 2 : 1; q.ph = Math.random() * 6;
  };
  const spawnAsh = (q, anywhere) => {
    q.x = (Math.random() - .5) * area.x; q.y = anywhere ? Math.random() * top : top; q.z = area.z0 + Math.random() * (area.z1 - area.z0);
    q.vx = 0; q.vy = -(W.fall[0] + Math.random() * (W.fall[1] - W.fall[0])); q.vz = 0; q.life = q.max = 99999; q.c = ASH[Math.random() * ASH.length | 0];
    q.s = Math.random() < W.big ? 2 : 1; q.ph = Math.random() * 6;
  };
  A.p.forEach(q => spawnAsh(q, true));

  function puff(x, z, n = 8) {                      // dust when a fighter lands
    let k = 0;
    for (const q of D.p) { if (q.life > 0) continue; if (k++ >= n) break;
      const a = Math.random() * Math.PI * 2, v = .5 + Math.random() * .8;
      Object.assign(q, { x: x + Math.cos(a) * .1, y: .14, z: z + Math.sin(a) * .06, vx: Math.cos(a) * v, vy: .25 + Math.random() * .3, vz: Math.sin(a) * v * .4,
        life: 260 + Math.random() * 200, max: 460, c: ASH[Math.random() * 3 | 0], s: 1, ph: 0 }); }
  }

  /* a burst of glowing sparks: hits, deflects, heals. opts: { up, spread, life, grav, size } */
  function spark(x, y, z, color, n = 10, o = {}) {
    const c = lin(color); let k = 0;
    for (const q of S.p) { if (q.life > 0) continue; if (k++ >= n) break;
      const a = Math.random() * Math.PI * 2, v = (o.spread ?? 1.6) * (.4 + Math.random() * .8);
      Object.assign(q, { x, y, z, vx: Math.cos(a) * v, vy: (o.up ?? 0) + Math.sin(a) * v * .8, vz: (Math.random() - .5) * v * .3,
        life: (o.life ?? 300) * (.6 + Math.random() * .5), max: o.life ?? 300, c, s: o.size ?? (Math.random() < .3 ? 2 : 1), ph: o.grav ?? 3 }); }
  }

  function step(P, live, dt, time, kind) {
    const s = dt / 1000;
    for (let i = 0; i < P.n; i++) {
      const q = P.p[i];
      if (i >= live) { P.alpha[i] = 0; continue; }
      if (q.life <= 0) { if (kind === 'ember') spawnEmber(q); else if (kind === 'ash') spawnAsh(q, false); else { P.alpha[i] = 0; continue; } }
      if (kind === 'spark') { q.vy -= q.ph * s; q.vx *= 1 - 2.5 * s; }
      q.life -= dt;
      if (kind === 'ember') { q.vx += (T.wind * .25 + Math.sin(time * .002 + q.ph) * .3) * s; q.vy *= 1 - .15 * s; }
      if (kind === 'ash') { q.vx = T.wind * .4 + Math.sin(time * .001 + q.ph) * W.sway; if (W.sway > .5) q.vz = Math.cos(time * .0013 + q.ph) * W.sway * .5; if (q.y < 0) spawnAsh(q, false); }
      if (kind === 'dust') { q.vx *= 1 - 4 * s; q.vz *= 1 - 4 * s; q.vy -= 1.5 * s; }
      q.x += q.vx * s; q.y += q.vy * s; q.z += q.vz * s;
      P.pos[i * 3] = q.x; P.pos[i * 3 + 1] = q.y; P.pos[i * 3 + 2] = q.z;
      const t = q.life / q.max;
      const a = kind === 'ember' ? Math.min(1, t * 3) * (.6 + .4 * Math.sin(time * .02 + q.ph)) * 2.2 : kind === 'ash' ? W.alpha : kind === 'spark' ? Math.min(1, t * 2) * 2.5 : t * .7;
      P.alpha[i] = Math.max(0, a); P.size[i] = q.s;
      P.col[i * 3] = q.c.r; P.col[i * 3 + 1] = q.c.g; P.col[i * 3 + 2] = q.c.b;
    }
    for (const k of ['position', 'aColor', 'aSize', 'aAlpha']) P.g.attributes[k].needsUpdate = true;
  }

  function update(dt, time) {
    step(E, Math.min(E.n, T.embers * emberMult * W.embers | 0), dt, time, 'ember');
    if (fresh) { fresh = false; for (const q of A.p) spawnAsh(q, true); }
    const flakes = Math.min(A.n, ashCount() * W.count | 0);
    step(A, W.streak || W.sprite ? 0 : flakes, dt, time, 'ash');
    leafStep(W.sprite === 'leaf' ? Math.min(LN, flakes) : 0, dt, time);
    rainStep(W.streak ? Math.min(RN, flakes) : 0, dt);
    step(D, D.n, dt, time, 'dust');
    step(S, S.n, dt, time, 'spark');
  }
  function leafStep(live, dt, time) {
    const s = dt / 1000;
    for (let i = 0; i < live; i++) {
      const l = leaves[i];
      if (l.y < 0) { l.x = (Math.random() - .5) * area.x; l.y = top * (l.v ? 1 : Math.random()); l.z = area.z0 + Math.random() * (area.z1 - area.z0);
        l.v = W.fall[0] + Math.random() * (W.fall[1] - W.fall[0]); l.ph = Math.random() * 6; l.spin = 2 + Math.random() * 4; l.c = ASH[Math.random() * ASH.length | 0]; }
      const flut = Math.sin(time * .0021 * l.spin + l.ph);   // a leaf drifts side to side and slows as it turns flat
      l.y -= l.v * (.7 + .5 * Math.abs(flut)) * s; l.x += (T.wind * .5 + flut * W.sway) * s; l.z += Math.cos(time * .0013 + l.ph) * W.sway * .3 * s;
      lPos[i * 3] = l.x; lPos[i * 3 + 1] = l.y; lPos[i * 3 + 2] = l.z;
      lCol[i * 3] = l.c.r; lCol[i * 3 + 1] = l.c.g; lCol[i * 3 + 2] = l.c.b;
      lFrame[i] = Math.floor(time * .001 * l.spin + l.ph) % 4;
    }
    lg.setDrawRange(0, live); for (const k of ['position', 'aColor', 'aFrame']) lg.attributes[k].needsUpdate = true;
  }
  function rainStep(live, dt) {
    const s = dt / 1000, len = .35, slant = T.wind * .6;
    for (let i = 0; i < live; i++) {
      const d = drops[i];
      if (d.y < 0) { d.x = (Math.random() - .5) * area.x; d.y = top * (d.v ? 1 : Math.random()); d.z = area.z0 + Math.random() * (area.z1 - area.z0); d.v = W.fall[0] + Math.random() * (W.fall[1] - W.fall[0]); }
      d.y -= d.v * s; d.x += slant * s;
      const o = i * 6; rPos[o] = d.x; rPos[o + 1] = d.y; rPos[o + 2] = d.z; rPos[o + 3] = d.x - slant * len / d.v; rPos[o + 4] = d.y + len; rPos[o + 5] = d.z;
    }
    rg.setDrawRange(0, live * 2); rg.attributes.position.needsUpdate = true;
  }
  return { update, puff, spark, setWeather, get weather() { return W; } };
}
