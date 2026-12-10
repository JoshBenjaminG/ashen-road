/* Act 3: the castle. A courtyard at night under a cold moon and heavy snow, built for what the fight camera sees (a band
   from the ground to about 2.5 high, 3 to 15 behind the board). A curtain wall closes the yard: its gatehouse stands
   open, the portcullis raised and warm light spilling out of the passage; arrow slits glow; red banners hang low;
   torches burn on the wall and on stands by the board, icicles under the ledges. In the yard: a stone well capped with
   snow, a training dummy and a weapon rack, a market stall under a snowy awning lit by its lantern, a brazier with its
   embers, barrels and crates; snowy firs at either side, fence posts in the foreground corners, footprints in the snow.
   The board is cut stone, blue-grey on the player's side and sandstone on the enemy's, frosted at its edges, on a
   trodden path. The stage asks the renderer for its own tilt-shift and a moonlit grade (post). */
import * as THREE from 'three';
import { T } from '../tuning.js';
import { P, lambert, tex, far, backdrop, box, fire, updateFires, skyPaint, silhouette, noisy } from './envkit.js';

export function castle({ flameTex }) {
  const group = new THREE.Group(), fog = new THREE.FogExp2(0x182030, .026), rand = P.rng(121);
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
      if (e < 2) return [14, 14, 18];                                       // the joint: two pixels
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
  wallPiece(-7.4, 11.6, 3.1, -7.2); wallPiece(7.4, 11.6, 3.1, -7.2);
  for (const s of [-1, 1]) wallPiece(s * 1.9, 1.3, 4.2, -7.1, 1.4);                 // the gatehouse's sides
  { const m = wallM(); m.map.repeat.set(2, 1); box(group, m, 2.5, 1.6, 1.4, 0, 3.4, -7.1); cap(2.5, 1.4, 0, 4.2, -7.1); }   // above the gate
  const portTex = tex(P.paint(16, 24, (x, y) => (x % 4 === 1 || y % 6 === 2 ? [24, 24, 30, 255] : [0, 0, 0, 0])), { repeat: [2.5, 2.4] });
  const port = add(new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.2), new THREE.MeshLambertMaterial({ map: portTex, transparent: true, alphaTest: .5, side: THREE.DoubleSide })));
  port.position.set(0, 2.0, -6.9);                                          // raised: its spikes hang over the passage
  // the passage: lit from inside by a fire we can't see, its floor of trodden snow running back
  const passage = (() => { const r = P.rng(129), n = P.noise2(64, 64, 6, r); return P.paint(64, 64, (x, y) => {
    const joint = y % 8 === 0 || (x + ((y / 8 | 0) % 2) * 6) % 12 === 0, d = Math.max(0, 1 - Math.hypot(x - 32, (y - 54) * 1.3) / 60);   // stone walls, lit from deep inside
    return P.ramp(['#0e0806', '#22120a', '#4a2610', '#8a4c1e', '#c8803a'].map(P.hex), d * .95 + (n(x, y) - .5) * .12 - (joint ? .12 : 0), x, y); }); })();
  const dark = add(new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.6), new THREE.MeshBasicMaterial({ map: tex(passage, { wrap: false }) }))); dark.position.set(0, 1.3, -7.75);
  const gateLight = add(new THREE.PointLight(0xffa050, 2, 6, 2)); gateLight.position.set(0, 1, -6.4);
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
  for (const [x, z] of [[-5.2, -6.58], [5.2, -6.58], [-1.9, -6.33], [1.9, -6.33]]) {
    const piv = add(new THREE.Group()); piv.position.set(x, 2.85, z);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(.8, 2), bannerM); b.position.y = -1; b.castShadow = true; piv.add(b); banners.push({ piv, ph: rand() * 6 });
  }

  // ---- torches on the wall and on stands by the board ----------------------------------------------------------------------------
  const iron = lambert(null, { color: 0x24222a, flatShading: true });
  const torches = [];
  for (const [x, seed] of [[-3.4, 1], [3.4, 2]]) {
    box(group, iron, .08, .3, .25, x, 1.7, -6.55);
    torches.push(fire(group, flameTex, x, 2.02, -6.4, { w: .3, h: .46, seed, power: .9 }));
  }
  for (const [x, z, seed] of [[-3.6, -1.95, 5], [3.6, -1.95, 6]]) {
    const pole = add(new THREE.Mesh(new THREE.CylinderGeometry(.04, .06, 1.5, 6), iron)); pole.position.set(x, .75, z); pole.castShadow = true;
    const cup = add(new THREE.Mesh(new THREE.CylinderGeometry(.16, .08, .16, 8, 1, true), iron)); cup.position.set(x, 1.55, z);
    torches.push(fire(group, flameTex, x, 1.85, z, { w: .42, h: .62, seed }));
  }

  // ---- barrels and crates against the wall; a column in the foreground ----------------------------------------------------------
  const staves = lambert(tex(noisy({ seed: 127, w: 16, h: 16, pal: ['#2a1e16', '#3a2a1e', '#4a3626'], cell: 4, lines: (x, y) => (x % 4 === 0 ? -.25 : 0) + (y === 3 || y === 12 ? -.4 : 0) })), { flatShading: true });
  for (const [x, z, s] of [[-5.6, -6, 1], [-4.9, -6.2, .9], [6.2, -5.9, 1]]) { const b = add(new THREE.Mesh(new THREE.CylinderGeometry(.32 * s, .28 * s, .8 * s, 8), staves)); b.position.set(x, .4 * s, z); b.castShadow = b.receiveShadow = true;
    const lid = add(new THREE.Mesh(new THREE.CylinderGeometry(.33 * s, .33 * s, .07, 8), snowM)); lid.position.set(x, .8 * s + .035, z); }
  for (const [x, z, s, ry] of [[5.1, -6, .7, .2], [5.3, -6.1, .5, -.3]]) { const y0 = s / 2 + (s < .6 ? .7 : 0); box(group, staves, s, s, s, x, y0, z, ry); box(group, snowM, s + .04, .07, s + .04, x, y0 + s / 2 + .035, z, ry); }
  // drifts banked against the foot of the wall
  for (let k = 0; k < 14; k++) { const x = -11 + k * 1.7 + rand() * .6; if (Math.abs(x) < 1.3) continue;
    const m = add(new THREE.Mesh(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), snowM)); m.scale.set(.9 + rand() * .7, .18 + rand() * .2, .5); m.position.set(x, 0, -6.55); m.receiveShadow = true; }
  // ---- the wall's detail: arrow slits with firelight behind them, icicles under the coping ----------------------------------------
  const slitM = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  for (const x of [-8.4, -5.8, 4.4, 7.2]) { const m = add(new THREE.Mesh(new THREE.PlaneGeometry(.1, .5), slitM)); m.position.set(x, 1.75, -6.64); }
  const iceM = new THREE.MeshLambertMaterial({ color: 0xcfe0f4, emissive: 0x304060, flatShading: true });
  for (let x = -12.8; x < 12.8; x += .23) { if (Math.abs(x) < 2.7) continue; const h = .1 + rand() * .3 * (rand() < .4 ? 1.8 : 1);
    const ic = add(new THREE.Mesh(new THREE.ConeGeometry(.025 + rand() * .02, h, 4), iceM)); ic.position.set(x, 3.1 - h / 2, -6.62); ic.rotation.x = Math.PI; }

  // ---- snowy firs at either side ---------------------------------------------------------------------------------------------------
  const firTex = seed => P.paint(32, 48, (() => { const r = P.rng(seed), n = P.noise2(32, 48, 3, r); return (x, y) => {
    const tier = y % 12, w = (tier + 2) * 1.25 + y / 6, d = Math.abs(x - 15.5); if (d > w || y < 2) return [0, 0, 0, 0];
    if (tier < 3 && d < w - 1) return P.ramp(SNOW, .55 + n(x, y) * .4, x, y);                         // snow on each tier
    return P.ramp(['#0a1a16', '#10241e', '#18322a', '#224034'].map(P.hex), .3 + (x > 15 ? .3 : 0) + n(x, y) * .3, x, y); }; })());
  const firM = [0, 1].map(k => new THREE.MeshLambertMaterial({ map: tex(firTex(700 + k), { wrap: false }), alphaTest: .5, side: THREE.DoubleSide }));
  for (const [x, z, h, k] of [[-5.9, -3.6, 2.6, 0], [-6.9, -4.6, 3.1, 1], [6.1, -3.4, 2.4, 1], [7.1, -4.4, 3, 0], [-8.6, -5.6, 2.8, 0], [8.8, -5.4, 2.9, 1]]) {
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(h * .7, h), firM[k])); m.position.set(x, h / 2 - .05, z); m.rotation.x = -.25; m.castShadow = true;
    const trunk = add(new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, .4, 5), staves)); trunk.position.set(x, .2, z - .05); }

  // ---- the well: a ring of stone capped with snow, a little roof, a bucket on its rope -----------------------------------------------
  const stoneM = wallM(); stoneM.map.repeat.set(2, .6);
  { const wx = -2.7, wz = -4.3;
    const ring = add(new THREE.Mesh(new THREE.CylinderGeometry(.55, .6, .7, 12, 1, true), stoneM)); ring.position.set(wx, .35, wz); ring.castShadow = ring.receiveShadow = true;
    const lid = add(new THREE.Mesh(new THREE.TorusGeometry(.56, .07, 4, 14), snowM)); lid.rotation.x = Math.PI / 2; lid.position.set(wx, .72, wz);
    const hole = add(new THREE.Mesh(new THREE.CircleGeometry(.5, 12), new THREE.MeshBasicMaterial({ color: 0x05060a }))); hole.rotation.x = -Math.PI / 2; hole.position.set(wx, .69, wz);
    for (const s of [-1, 1]) box(group, staves, .08, 1.2, .08, wx + s * .58, 1.05, wz);
    box(group, staves, 1.4, .06, .06, wx, 1.4, wz);
    for (const s of [-1, 1]) { const r = box(group, slate, .9, .05, .9, wx, 1.75, wz + s * .22); r.rotation.x = s * .55; const sn = box(group, snowM, .92, .05, .5, wx, 1.82, wz + s * .18); sn.rotation.x = s * .55; }
    const rope = add(new THREE.Mesh(new THREE.CylinderGeometry(.01, .01, .5, 4), lambert(null, { color: 0x8a7a5a }))); rope.position.set(wx + .2, 1.15, wz);
    const bucket = add(new THREE.Mesh(new THREE.CylinderGeometry(.1, .08, .16, 8), staves)); bucket.position.set(wx + .2, .85, wz); }

  // ---- the training corner: a straw dummy on its post, a rack of practice swords and spears ------------------------------------------
  const straw = lambert(tex(noisy({ seed: 128, w: 16, h: 16, pal: ['#6a5020', '#8a6a2c', '#a8843a', '#c8a050'], cell: 2 })), { flatShading: true });
  { const dx = 2.6, dz = -4.4;
    box(group, staves, .08, 1.5, .08, dx, .75, dz);
    const body = add(new THREE.Mesh(new THREE.CylinderGeometry(.2, .24, .6, 8), straw)); body.position.set(dx, 1.05, dz); body.castShadow = true;
    const head = add(new THREE.Mesh(new THREE.SphereGeometry(.15, 8, 6), straw)); head.position.set(dx, 1.5, dz);
    box(group, staves, .8, .07, .07, dx, 1.2, dz);
    box(group, snowM, .32, .05, .3, dx, 1.66, dz);                                   // snow on its head
    const rx = 3.8, rz = -4.9; for (const s of [-1, 1]) box(group, staves, .07, 1.1, .07, rx + s * .55, .55, rz);
    box(group, staves, 1.2, .06, .1, rx, .95, rz); box(group, snowM, 1.24, .04, .12, rx, .99, rz);
    const steel = lambert(null, { color: 0x8a92a4, flatShading: true });
    for (let k = 0; k < 4; k++) { const w = box(group, k % 2 ? staves : steel, .03, 1.1 + (k % 2) * .4, .03, rx - .4 + k * .27, .6 + (k % 2) * .2, rz - .06); w.rotation.z = .12; } }

  // ---- a market stall under a snowy awning, lit by its lantern; a brazier in the yard ------------------------------------------------
  { const sx = -4.6, sz = -5.3;
    box(group, staves, 1.6, .7, .6, sx, .35, sz); box(group, snowM, 1.62, .05, .62, sx, .72, sz);
    for (const s of [-1, 1]) box(group, staves, .06, 1.6, .06, sx + s * .78, .8, sz + .3);
    const canvas = lambert(tex(P.paint(16, 16, (x, y) => P.hex((x / 4 | 0) % 2 ? '#8a2a24' : '#d8c8a8'))), { side: THREE.DoubleSide });
    const aw = box(group, canvas, 1.8, .04, .9, sx, 1.62, sz + .1); aw.rotation.x = .35; const aws = box(group, snowM, 1.8, .06, .85, sx, 1.67, sz + .08); aws.rotation.x = .35;
    for (let k = 0; k < 5; k++) { const a = add(new THREE.Mesh(new THREE.SphereGeometry(.07, 6, 4), lambert(null, { color: [0xb8342a, 0xd8a030, 0x6a8a2a][k % 3] }))); a.position.set(sx - .5 + k * .25, .78, sz + .1); }
    const lant = add(new THREE.Mesh(new THREE.BoxGeometry(.14, .2, .14), new THREE.MeshBasicMaterial({ color: 0xffc070 }))); lant.position.set(sx + .75, 1.35, sz + .45);
    torches.push(fire(group, flameTex, sx + .75, 1.35, sz + .45, { w: .08, h: .12, seed: 9, power: .5, dist: 4, embers: false })); }
  { const bx = 1.2, bz = -5.6;
    const bowl = add(new THREE.Mesh(new THREE.CylinderGeometry(.32, .18, .3, 10, 1, true), iron)); bowl.position.set(bx, .55, bz);
    for (let k = 0; k < 3; k++) { const leg = add(new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .5, 4), iron)); const a = k * 2.09; leg.position.set(bx + Math.cos(a) * .18, .25, bz + Math.sin(a) * .18); }
    torches.push(fire(group, flameTex, bx, .82, bz, { w: .5, h: .6, seed: 7, power: 1.1 })); }

  // ---- the foreground corners: fence posts with snow on top and a sagging rope; footprints across the yard ----------------------------
  for (const [x, z] of [[-3.4, 2.4], [-2.6, 2.7], [3.3, 2.4], [2.5, 2.75]]) { box(group, staves, .12, .9, .12, x, .45, z); box(group, snowM, .16, .07, .16, x, .93, z); }
  for (const s of [-1, 1]) { const rope = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 3.4, .8, 2.4), new THREE.Vector3(s * 3, .6, 2.55), new THREE.Vector3(s * 2.55, .8, 2.75)]);
    add(new THREE.Mesh(new THREE.TubeGeometry(rope, 8, .015, 4), lambert(null, { color: 0x6a5a3a }))); }
  const printM = new THREE.MeshBasicMaterial({ color: 0x4a5470, transparent: true, opacity: .55, depthWrite: false });
  for (let k = 0; k < 16; k++) { const t = k / 15, x = -1.6 + t * 3.4 + Math.sin(t * 5) * .2, z = -3.1 - t * 2.6;
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(.08, .14), printM)); m.rotation.x = -Math.PI / 2; m.rotation.z = -.6; m.position.set(x + (k % 2 ? .07 : -.07), .005, z); }

  // ---- low drifting snow-mist over the yard --------------------------------------------------------------------------------------------
  const mists = [];
  for (const [z, y, w, h, op, seed] of [[-5.8, .2, 26, .7, .18, 1], [-9.5, .4, 32, 1.3, .3, 2], [-14, .6, 40, 2, .4, 3]]) {
    const r = P.rng(800 + seed), n = P.noise2(128, 32, 20, r);
    const t = tex(P.paint(128, 32, (x, y) => { const v = y / 31, a = Math.max(0, Math.min(1, (v - .15 - n(x, y) * .45) * 1.6)); return [214, 224, 240, Math.round(255 * a)]; }), { repeat: [2, 1], mip: false }); t.magFilter = t.minFilter = THREE.LinearFilter;
    const m = add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: op, depthWrite: false, fog: true }))); m.position.set(0, y, z); m.rotation.x = -.2; m.renderOrder = 2;
    mists.push({ t, sp: .004 + seed * .001 }); }

  function update(dt, time, camera) {
    hemi.intensity = T.sky * 1.5; moon.intensity = T.moon * 1.2; updateFires(torches, time, camera);
    for (const b of banners) b.piv.rotation.x = Math.sin(time * .0011 + b.ph) * .05 + Math.sin(time * .0031 + b.ph) * .02;
    gateLight.intensity = 2 * (1 + Math.sin(time * .007) * .06 + Math.sin(time * .019) * .04);
    for (const m of mists) m.t.offset.x = time / 1000 * m.sp;
  }
  return { group, fog, tileMat: cut, sideMat: s => sideMats[s], seamMat, emitters: torches, weather: { kind: 'snow' }, update,
    // the renderer's look: a tilt-shift band across the board, a longer depth of field so the yard reads, moonlit blue
    post: { tilt: .45, band: .24, mid: .42, dofRange: 10, grade: [.97, 1.0, 1.07], lift: [0, .008, .035] } };
}
