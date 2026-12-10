/* Air: embers rising from the braziers and the ash fields, ash flakes drifting down, and dust puffs when a fighter
   lands. Particles are square points a whole buffer pixel or two wide, so they read as pixel art. */
import * as THREE from 'three';
import { T } from '../tuning.js';

const VERT = `attribute float aSize; attribute vec3 aColor; attribute float aAlpha; varying vec3 vC; varying float vA;
void main(){ vC = aColor; vA = aAlpha; gl_PointSize = aSize; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = `varying vec3 vC; varying float vA; void main(){ if (vA <= .01) discard; gl_FragColor = vec4(vC * vA, vA); }`;

function pool(n, additive) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), size = new Float32Array(n), alpha = new Float32Array(n);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); g.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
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
  const EMBER = [lin(0xff8a2a), lin(0xec6418), lin(0xffc46a)], ASH = [lin(0x8a8280), lin(0x5e585a), lin(0xb0a8a4)];

  const spawnEmber = q => {
    const fromB = braziers.length > 0 && (!ambient || Math.random() < .55), br = fromB ? braziers[Math.random() * braziers.length | 0] : null, b = br && br.g.position;
    if (!fromB && !ambient) { q.x = 0; q.y = -99; q.z = 0; q.vx = q.vy = q.vz = 0; q.life = q.max = 200 + Math.random() * 300; q.c = EMBER[0]; q.s = 1; q.ph = 0; return; }
    const by = br && br.emberY != null ? br.emberY : 1.25;
    q.x = b ? b.x + (Math.random() - .5) * emberSpread : (Math.random() - .5) * area.x * .87; q.y = b ? by : Math.random() * .3;
    q.z = b ? b.z + (Math.random() - .5) * emberSpread : area.z0 + 4 + Math.random() * (area.z1 - area.z0 - 5);
    q.vx = (Math.random() - .5) * .2; q.vy = .35 + Math.random() * .6; q.vz = (Math.random() - .5) * .2;
    q.life = q.max = 1800 + Math.random() * 2600; q.c = EMBER[Math.random() * 3 | 0]; q.s = Math.random() < .2 ? 2 : 1; q.ph = Math.random() * 6;
  };
  const spawnAsh = (q, anywhere) => {
    q.x = (Math.random() - .5) * area.x; q.y = anywhere ? Math.random() * top : top; q.z = area.z0 + Math.random() * (area.z1 - area.z0);
    q.vx = 0; q.vy = -(.12 + Math.random() * .2); q.vz = 0; q.life = q.max = 99999; q.c = ASH[Math.random() * 3 | 0];
    q.s = Math.random() < .15 ? 2 : 1; q.ph = Math.random() * 6;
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
      if (kind === 'ash') { q.vx = T.wind * .4 + Math.sin(time * .001 + q.ph) * .15; if (q.y < 0) spawnAsh(q, false); }
      if (kind === 'dust') { q.vx *= 1 - 4 * s; q.vz *= 1 - 4 * s; q.vy -= 1.5 * s; }
      q.x += q.vx * s; q.y += q.vy * s; q.z += q.vz * s;
      P.pos[i * 3] = q.x; P.pos[i * 3 + 1] = q.y; P.pos[i * 3 + 2] = q.z;
      const t = q.life / q.max;
      const a = kind === 'ember' ? Math.min(1, t * 3) * (.6 + .4 * Math.sin(time * .02 + q.ph)) * 2.2 : kind === 'ash' ? .55 : kind === 'spark' ? Math.min(1, t * 2) * 2.5 : t * .7;
      P.alpha[i] = Math.max(0, a); P.size[i] = q.s;
      P.col[i * 3] = q.c.r; P.col[i * 3 + 1] = q.c.g; P.col[i * 3 + 2] = q.c.b;
    }
    for (const k of ['position', 'aColor', 'aSize', 'aAlpha']) P.g.attributes[k].needsUpdate = true;
  }

  function update(dt, time) {
    step(E, Math.min(E.n, T.embers * emberMult | 0), dt, time, 'ember');
    step(A, Math.min(A.n, ashCount() | 0), dt, time, 'ash');
    step(D, D.n, dt, time, 'dust');
    step(S, S.n, dt, time, 'spark');
  }
  return { update, puff, spark };
}
