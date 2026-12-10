/* What the stages share: materials, painted backdrops, flames that face the camera, and pixel painters for skies and
   silhouettes. A stage (an "environment") is built by a function that returns
     { group, fog, tileMat(seed, side, c, r), sideMat(side), seamMat, emitters, weather, update(dt, time, camera) }
   and src/stage/stage.js swaps them in and out around the board. */
import * as THREE from 'three';
import { T } from '../tuning.js';
import * as P from './pixeltex.js';

export const lambert = (map, extra = {}) => new THREE.MeshLambertMaterial({ map, ...extra });
export const tex = (canvas, o = {}) => P.texture(canvas, o);
export const far = canvas => P.texture(canvas, { wrap: false, mip: false });

/* a flat painted layer facing the camera: the sky, a skyline */
export function backdrop(group, texture, w, h, x, y, z, opts = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, transparent: !!opts.alpha, alphaTest: opts.alpha ? .5 : 0, fog: !!opts.fog, depthWrite: !opts.alpha }));
  m.position.set(x, y, z); group.add(m); return m;
}

/* a box that casts and takes shadows */
export function box(group, mat, w, h, d, x, y, z, ry = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true; group.add(m); return m;
}

/* a fire: a four-frame flame card that faces the camera, and a flickering light. Returned as an emitter, which the air
   uses to send up embers (g.position, emberY) and the stage updates each frame */
export function fire(group, flameTex, x, y, z, { w = .5, h = .75, color = 0xff8a3a, power = 1, dist = 8, seed = 1, embers = true } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); group.add(g);
  const ft = flameTex.clone(); ft.repeat.set(.25, 1); ft.needsUpdate = true;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: ft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  fl.position.y = y; g.add(fl);
  const light = new THREE.PointLight(color, T.brazier * power, dist, 2); light.position.y = y + .05; g.add(light);
  return { g, fl, ft, light, seed, power, frame: 0, ft0: seed * 137 % 1000, emberY: embers ? y : -99 };
}
export function updateFires(list, time, camera) {
  for (const b of list) {
    const f = ((time + b.ft0) / 90 | 0) % 4; if (f !== b.frame) { b.frame = f; b.ft.offset.x = f * .25; }
    const n = Math.sin(time * .011 + b.seed) * .5 + Math.sin(time * .027 + b.seed * 3) * .3 + Math.sin(time * .061) * .2;
    b.light.intensity = T.brazier * b.power * (1 + n * T.flicker * .6);
    b.fl.quaternion.copy(camera.quaternion);
  }
}

/* a vertical gradient sky, w x h, from pal[0] at the top to the last colour at the horizon, with optional stars, a
   disc (sun or moon) and cloud bands */
export function skyPaint({ seed = 1, w = 640, h = 96, pal, stars = 0, disc = null, bands = 0, curve = 1.5 }) {
  const r = P.rng(seed), pals = pal.map(P.hex), st = new Set();
  for (let k = 0; k < stars; k++) st.add((r() * w | 0) + (r() * h * .55 | 0) * w);
  const cl = P.noise2(w, h, 24, r);
  return P.paint(w, h, (x, y) => {
    if (disc) { const d = Math.hypot(x - disc.x * w, y - disc.y * h);
      if (d < disc.r) return d < disc.r - 1 || P.bayer(x, y) > .4 ? (disc.hi && x - disc.x * w + y - disc.y * h < -disc.r * .8 ? P.hex(disc.hi) : P.hex(disc.c)) : P.hex(disc.rim || disc.c);
      if (disc.glow && d < disc.r * 4) { /* falls through, brightening below */ } }
    if (st.has(x + y * w)) return [200, 196, 220];
    let t = Math.pow(y / h, curve) * 1.05;
    if (disc && disc.glow) t += Math.max(0, disc.glow - Math.hypot(x - disc.x * w, y - disc.y * h) / 300);
    if (bands && cl(x, y * 3) > 1 - bands && y < h * .8) t -= .12;
    return P.ramp(pals, t, x, y);
  });
}

/* a silhouette on transparency, w x h: top(x) gives the height of the shape at column x (0..h); lit(x, y) can light a
   pixel (a window) by returning a colour */
export function silhouette({ w = 512, h = 96, color, top, lit = null }) {
  const col = P.hex(color);
  return P.paint(w, h, (x, y) => {
    if (y < h - top(x)) return [0, 0, 0, 0];
    const l = lit && lit(x, y); return l || col;
  });
}

/* a texture painted from a palette ramp and noise: the plain materials (plaster, wood, metal) */
export function noisy({ seed = 1, w = 32, h = 32, pal, cell = 8, fine = 3, lines = null }) {
  const r = P.rng(seed), pals = pal.map(P.hex), n1 = P.noise2(w, h, cell, r), n2 = P.noise2(w, h, fine, r);
  return P.paint(w, h, (x, y) => P.ramp(pals, .3 + .4 * n1(x, y) + .25 * n2(x, y) + (lines ? lines(x, y) : 0), x, y));
}
export { P };
