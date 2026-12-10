/* Act 3: the castle. A courtyard at night under a cold moon and light snow: a curtain wall behind the board with a
   gatehouse and its portcullis, round towers with slate roofs, red banners, torches on the wall and on stands by the
   board, barrels and crates; far off, the keep with a few lit windows. Snow lies on the yard, the walls and the roofs.
   The board is cut stone, blue-grey on the player's side and sandstone on the enemy's, frosted at its edges, on a
   trodden path through the snow. */
import * as THREE from 'three';
import { T } from '../tuning.js';
import { P, lambert, tex, far, backdrop, box, fire, updateFires, skyPaint, silhouette, noisy } from './envkit.js';

export function castle({ flameTex }) {
  const group = new THREE.Group(), fog = new THREE.FogExp2(0x161c2c, .038), rand = P.rng(121);
  const add = o => (group.add(o), o);

  // ---- light: moonlight and torchlight -----------------------------------------------------------------------------------
  const hemi = add(new THREE.HemisphereLight(0x5a6a9a, 0x1c1a24, T.sky * 1.5));
  const moon = new THREE.DirectionalLight(0xb9c6ea, T.moon);
  moon.position.set(-7, 10, -9); moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 40 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .02;
  add(moon); add(moon.target);

  // ---- sky, mountains, the keep ----------------------------------------------------------------------------------------------
  backdrop(group, far(skyPaint({ seed: 122, pal: ['#04060c', '#070b16', '#0b1222', '#111a30', '#18243e', '#22304c', '#2e3c58'], stars: 150,
    disc: { x: .26, y: .3, r: 8, c: '#dfe4ee', rim: '#a0a8bc', hi: '#ffffff', glow: .12 }, bands: .3 })), 180, 27, 6, 8.5, -62);
  { const r = P.rng(123), n = P.noise2(512, 1, 70, r), n2 = P.noise2(512, 1, 12, r);
    backdrop(group, far(silhouette({ w: 512, h: 96, color: '#101626', top: x => 96 * (.22 + .4 * n(x, 0) + .1 * n2(x, 0)) })), 120, 11, 0, 3.5, -42, { alpha: true }); }
  { const w = 512, h = 112, cx = 300, parts = [[cx - 40, 26, 46], [cx - 12, 24, 74], [cx + 14, 30, 56], [cx + 48, 14, 40], [cx - 70, 12, 34], [cx + 70, 12, 32]];
    const top = x => { let t = 6; for (const [x0, pw, ph] of parts) if (x >= x0 && x < x0 + pw) { t = Math.max(t, ph + ((x - x0) % 5 < 2 ? 3 : 0)); if (pw < 16 && Math.abs(x - x0 - pw / 2) < pw / 2 - Math.max(0, (x - x0)) * 0) t = Math.max(t, ph); }
      for (const [x0, pw, ph] of parts) if (pw < 16) { const d = Math.abs(x - x0 - pw / 2); if (d < pw / 2 + 2) t = Math.max(t, ph + 14 - d * 2.2); }   // turret cones
      return t; };
    backdrop(group, far(silhouette({ w, h, color: '#0a0e18', top, lit: (x, y) => ((x * 7 + y * 3) % 23 === 0 && y > h - 60 && P.rng(x + y * 512)() < .7 ? P.hex('#ffb04a') : null) })), 56, 12, 2, 5.4, -26, { alpha: true, fog: true }); }

  // ---- the yard under snow, cobbles showing through here and there; a trodden path under the board --------------------------
  const SNOW = ['#6e7890', '#8a94aa', '#a6b0c4', '#c0c8d8', '#d8dfea', '#eef2f8'].map(P.hex), STONE = ['#1c1e24', '#262830', '#30323a'].map(P.hex);
  const snowyard = P.paint(64, 64, (() => { const r = P.rng(124), n1 = P.noise2(64, 64, 16, r), n2 = P.noise2(64, 64, 4, r), n3 = P.noise2(64, 64, 2, r);
    return (x, y) => { const d = n1(x, y) * .7 + n2(x, y) * .3;
      if (d < .3 && ((x % 8) && (y % 6))) return P.ramp(STONE, n3(x, y), x, y);          // cobbles where the snow is thin
      return P.ramp(SNOW, .35 + .5 * d + .2 * n3(x, y) - (d < .36 ? .25 : 0), x, y); }; })());
  const ground = add(new THREE.Mesh(new THREE.PlaneGeometry(70, 38), lambert(tex(snowyard, { repeat: [46, 25] }))));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.02, -5); ground.receiveShadow = true;
  const path = P.paint(64, 32, (() => { const r = P.rng(125), n = P.noise2(64, 32, 6, r), pal = ['#262830', '#30323c', '#3c3e48', '#4a4c56'].map(P.hex);
    const fine = P.noise2(64, 32, 2, r);
    return (x, y) => { const joint = (x + (y < 16 ? 0 : 16)) % 32 === 0 || y % 16 === 0;   // packed, trodden snow; the flagstones' joints show faintly
      return P.ramp(SNOW, .12 + .3 * n(x, y) + .15 * fine(x, y) - (joint ? .12 : 0), x, y); }; })());
  const strip = add(new THREE.Mesh(new THREE.PlaneGeometry(40, 4.6), lambert(tex(path, { repeat: [20, 4.6] }))));
  strip.rotation.x = -Math.PI / 2; strip.position.set(0, -.005, .1); strip.receiveShadow = true;

  // ---- the board: cut stone with a chamfered edge --------------------------------------------------------------------------------
  const cut = (seed, side) => {
    const r = P.rng(seed), S = 52, pal = (side === 'player' ? ['#262c38', '#323a48', '#404a5a', '#505a6c', '#626c80'] : ['#3a3024', '#4a3e2e', '#5c4e3a', '#6e5e48', '#827058']).map(P.hex);
    const n1 = P.noise2(S, S, 14, r), n2 = P.noise2(S, S, 4, r), frost = P.noise2(S, S, 3, r);
    return lambert(tex(P.paint(S, S, (x, y) => {
      const e = Math.min(x, y, S - 1 - x, S - 1 - y);
      if (e < 1) return [14, 14, 18];
      if (e < 4 && frost(x, y) > .62 - e * .04) return P.ramp(SNOW, .5 + frost(x * 2, y) * .4, x, y);   // frost at the edges
      const lit = x < 4 || y < 4 ? .2 : x > S - 5 || y > S - 5 ? -.15 : 0;
      return P.ramp(pal, .35 + .3 * n1(x, y) + .2 * n2(x, y) + (e < 4 ? lit : 0), x, y);
    }), { wrap: false }));
  };
  const sideMats = { player: lambert(null, { color: 0x323a48 }), enemy: lambert(null, { color: 0x4a3e2e }) };
  const seamMat = new THREE.MeshLambertMaterial({ color: 0x8a6a2c, emissive: 0x1a1206 });

  // ---- the wall, the gatehouse, the towers ----------------------------------------------------------------------------------------
  const bricks = (seed, pal) => P.paint(32, 32, (() => { const r = P.rng(seed), n = P.noise2(32, 32, 5, r), p = pal.map(P.hex);
    return (x, y) => { const row = y / 8 | 0, bx = (x + (row % 2) * 8) % 16; return (y % 8 === 0 || bx === 0) ? [14, 14, 20] : P.ramp(p, .3 + .5 * n(x, y) + ((x * 13 + row * 7) % 11) / 40, x, y); }; })());
  const wallTex = tex(bricks(126, ['#1e2230', '#282c3a', '#323646', '#3c4052']), { repeat: [1, 1] });
  const wallM = () => { const t = wallTex.clone(); t.needsUpdate = true; return lambert(t, { flatShading: true }); };
  const snowM = lambert(tex(P.paint(16, 16, (x, y) => P.ramp(SNOW, .6 + ((x * 7 + y * 3) % 5) / 12, x, y))), { flatShading: true });
  const cap = (w, d, x, y, z) => box(group, snowM, w + .06, .09, d + .06, x, y + .045, z);   // a lid of snow
  const wallPiece = (x, w, h, z = -7.6, d = 1.1) => { const m = wallM(); m.map.repeat.set(w / 1.4, h / 1.4); box(group, m, w, h, d, x, h / 2, z); cap(w, d, x, h, z);
    for (let k = -w / 2 + .3; k < w / 2; k += .8) { box(group, m, .44, .45, d + .02, x + k, h + .22, z); cap(.44, d + .02, x + k, h + .45, z); } };
  wallPiece(-7.4, 11.6, 3.4); wallPiece(7.4, 11.6, 3.4);
  for (const s of [-1, 1]) wallPiece(s * 1.9, 1.3, 4.6, -7.5, 1.4);                 // the gatehouse's sides
  { const m = wallM(); m.map.repeat.set(2, 1); box(group, m, 2.5, 1.2, 1.4, 0, 4, -7.5); cap(2.5, 1.4, 0, 4.6, -7.5); }   // above the gate
  const portTex = tex(P.paint(16, 24, (x, y) => (x % 4 === 1 || y % 6 === 2 ? [24, 24, 30, 255] : [0, 0, 0, 0])), { repeat: [2.5, 2.4] });
  const port = add(new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.4), new THREE.MeshLambertMaterial({ map: portTex, transparent: true, alphaTest: .5, side: THREE.DoubleSide })));
  port.position.set(0, 1.7, -7.3);
  const dark = add(new THREE.Mesh(new THREE.PlaneGeometry(2.5, 3.4), new THREE.MeshBasicMaterial({ color: 0x05060a }))); dark.position.set(0, 1.7, -7.9);
  const slate = lambert(tex(P.paint(16, 16, (x, y) => (y % 4 === 0 || P.rng(x * 31 + y)() < .35 ? P.ramp(SNOW, .5 + (x % 3) / 6, x, y) : P.hex('#2a2e3e')))), { flatShading: true });   // slate under snow
  for (const s of [-1, 1]) { const m = wallM(); m.map.repeat.set(3, 4);
    const t = add(new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 6.4, 10), m)); t.position.set(s * 9.2, 3.2, -8.2); t.castShadow = t.receiveShadow = true;
    const roof = add(new THREE.Mesh(new THREE.ConeGeometry(1.75, 2.6, 10), slate)); roof.position.set(s * 9.2, 7.7, -8.2); roof.castShadow = true;
    const win = add(new THREE.Mesh(new THREE.PlaneGeometry(.22, .45), new THREE.MeshBasicMaterial({ color: 0xffb04a }))); win.position.set(s * 9.2 - s * .5, 4.6, -6.85); }

  // ---- banners ------------------------------------------------------------------------------------------------------------------
  const bannerTex = tex(P.paint(16, 40, (x, y) => { if (y > 34 && (x + y) % 4 < 2 && Math.abs(x - 7.5) > (40 - y) * 1.2) return [0, 0, 0, 0];
    const gold = (Math.abs(x - 7.5) < 1 && y > 8 && y < 28) || (Math.abs(y - 14) < 1 && Math.abs(x - 7.5) < 5) || (y > 18 && y < 26 && Math.abs(x - 7.5) + Math.abs(y - 22) < 4 && Math.abs(x - 7.5) + Math.abs(y - 22) > 2);
    return gold ? [200, 160, 72, 255] : x < 1 || x > 14 ? [90, 20, 22, 255] : [140 - (y % 5 === 0 ? 14 : 0), 28, 30, 255]; }), { wrap: false, mip: false });
  const bannerM = new THREE.MeshLambertMaterial({ map: bannerTex, transparent: true, alphaTest: .5, side: THREE.DoubleSide });
  const banners = [];
  for (const [x, z] of [[-5.2, -6.98], [5.2, -6.98], [-1.9, -6.73], [1.9, -6.73]]) {
    const piv = add(new THREE.Group()); piv.position.set(x, 3.3, z);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(.8, 2), bannerM); b.position.y = -1; b.castShadow = true; piv.add(b); banners.push({ piv, ph: rand() * 6 });
  }

  // ---- torches on the wall and on stands by the board ----------------------------------------------------------------------------
  const iron = lambert(null, { color: 0x24222a, flatShading: true });
  const torches = [];
  for (const [x, seed] of [[-3.4, 1], [3.4, 2], [-7.6, 3], [7.6, 4]]) {
    box(group, iron, .08, .3, .25, x, 2.2, -6.95);
    torches.push(fire(group, flameTex, x, 2.55, -6.8, { w: .32, h: .5, seed, power: .9 }));
  }
  for (const [x, z, seed] of [[-3.6, -1.95, 5], [3.6, -1.95, 6]]) {
    const pole = add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .06, 1.5, 6), iron)); pole.position.set(x, .75, z); pole.castShadow = true;
    const cup = add(new THREE.Mesh(new THREE.CylinderGeometry(.16, .08, .16, 8, 1, true), iron)); cup.position.set(x, 1.55, z);
    torches.push(fire(group, flameTex, x, 1.85, z, { w: .42, h: .62, seed }));
  }

  // ---- barrels and crates against the wall; a column in the foreground ----------------------------------------------------------
  const staves = lambert(tex(noisy({ seed: 127, w: 16, h: 16, pal: ['#2a1e16', '#3a2a1e', '#4a3626'], cell: 4, lines: (x, y) => (x % 4 === 0 ? -.25 : 0) + (y === 3 || y === 12 ? -.4 : 0) })), { flatShading: true });
  for (const [x, z, s] of [[-5.6, -6.4, 1], [-4.9, -6.6, .9], [6.2, -6.3, 1]]) { const b = add(new THREE.Mesh(new THREE.CylinderGeometry(.32 * s, .28 * s, .8 * s, 8), staves)); b.position.set(x, .4 * s, z); b.castShadow = b.receiveShadow = true;
    const lid = add(new THREE.Mesh(new THREE.CylinderGeometry(.33 * s, .33 * s, .07, 8), snowM)); lid.position.set(x, .8 * s + .035, z); }
  for (const [x, z, s, ry] of [[5.1, -6.4, .7, .2], [5.3, -6.5, .5, -.3]]) { const y0 = s / 2 + (s < .6 ? .7 : 0); box(group, staves, s, s, s, x, y0, z, ry); box(group, snowM, s + .04, .07, s + .04, x, y0 + s / 2 + .035, z, ry); }
  // drifts banked against the foot of the wall
  for (let k = 0; k < 14; k++) { const x = -11 + k * 1.7 + rand() * .6; if (Math.abs(x) < 1.3) continue;
    const m = add(new THREE.Mesh(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), snowM)); m.scale.set(.9 + rand() * .7, .18 + rand() * .2, .5); m.position.set(x, 0, -6.95); m.receiveShadow = true; }
  { const m = wallM(); m.map.repeat.set(1, 3); box(group, m, .55, 3.4, .55, -3.6, 1.7, 3.6); }

  function update(dt, time, camera) {
    hemi.intensity = T.sky * 1.5; moon.intensity = T.moon * 1.2; updateFires(torches, time, camera);
    for (const b of banners) b.piv.rotation.x = Math.sin(time * .0011 + b.ph) * .05 + Math.sin(time * .0031 + b.ph) * .02;
  }
  return { group, fog, tileMat: cut, sideMat: s => sideMats[s], seamMat, emitters: torches, weather: { kind: 'snow' }, update };
}
