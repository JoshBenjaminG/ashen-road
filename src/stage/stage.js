import * as THREE from 'three';
import { COLS, ROWS, TILE_D, tileX, tileZ, side, onBoard, MAP } from '../combat/grid.js';
import { T } from '../tuning.js';
import * as P from './pixeltex.js';
import { ashRoad } from './ashroad.js';
import { neonCity } from './neoncity.js';
import { feudalJapan } from './feudaljapan.js';
import { castle } from './castle.js';

export const STAGES = {
  neon: { name: 'Neon city', build: neonCity },
  japan: { name: 'Feudal Japan', build: feudalJapan },
  castle: { name: 'Castle', build: castle },
  ashroad: { name: 'Ash road', build: ashRoad },
};

export function createStage(first = 'ashroad') {
  const scene = new THREE.Scene();
  const flameTex = P.texture(P.flame(), { wrap: false, mip: false });
  const rand = P.rng(42);

  const tiles = [], slab = new THREE.BoxGeometry(.93, .14, .93);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const m = new THREE.Mesh(slab);
    m.position.set(tileX(c) + (rand() - .5) * .008, .05 + (rand() - .5) * .025, tileZ(r) + (rand() - .5) * .008);
    m.rotation.y = (rand() - .5) * .02; m.rotation.x = (rand() - .5) * .02; m.rotation.z = (rand() - .5) * .02;
    m.receiveShadow = m.castShadow = true; m.userData = { c, r, baseY: m.position.y };
    scene.add(m); tiles.push(m);
  }
  const seam = new THREE.Mesh(new THREE.BoxGeometry(.03, .1, ROWS * TILE_D - .04)); seam.position.set(0, .03, 0); scene.add(seam);
  const extras = [];
  for (let r = MAP.r0; r <= MAP.r1; r++) for (let c = MAP.c0; c <= MAP.c1; c++) {
    if (onBoard(c, r)) continue;
    const m = new THREE.Mesh(slab);
    m.position.set(tileX(c) + (rand() - .5) * .008, .05 + (rand() - .5) * .025, tileZ(r) + (rand() - .5) * .008);
    m.rotation.set((rand() - .5) * .02, (rand() - .5) * .02, (rand() - .5) * .02);
    const far = Math.max(c < 0 ? -c : c >= COLS ? c - COLS + 1 : 0, r < 0 ? -r : r >= ROWS ? r - ROWS + 1 : 0);
    m.receiveShadow = m.castShadow = true; m.visible = false;
    m.userData = { c, r, base: m.position.clone(), rot: m.rotation.clone(), order: far + rand() * .9, spin: [(rand() - .5) * 2.4, (rand() - .5) * 1.2, (rand() - .5) * 2.4] };
    scene.add(m); extras.push(m);
  }
  const seamX = [];
  for (let r = MAP.r0; r <= MAP.r1; r++) if (r < 0 || r >= ROWS) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.03, .1, TILE_D)); m.position.set(0, .03, tileZ(r)); m.visible = false;
    m.userData = { c: 2.5, r, base: m.position.clone(), rot: m.rotation.clone(), order: 1 + rand() * .9, spin: [0, 0, 0], seam: true };
    scene.add(m); seamX.push(m); extras.push(m);
  }
  let mapOn = 0, mapT = 1e9;
  const easeOut = u => 1 - Math.pow(1 - u, 3);
  function stepExtras(dt) {
    mapT += dt;
    const dur = Math.max(1, mapOn ? T.mapRiseMs : T.mapFallMs), gap = T.mapStagger;
    for (const m of extras) {
      const d = m.userData, u = Math.max(0, Math.min(1, (mapT - (mapOn ? d.order : 3 - d.order) * gap) / dur));
      if (d.seam) m.position.x = seam.position.x;
      const f = mapOn ? 1 - easeOut(u) : u * u;
      m.visible = mapOn ? u > 0 : u < 1;
      m.position.set(d.seam ? seam.position.x : d.base.x, d.base.y - f * .9, d.base.z);
      m.rotation.set(d.rot.x + d.spin[0] * f * .7, d.rot.y + d.spin[1] * f * .5, d.rot.z + d.spin[2] * f * .7);
      m.scale.setScalar(1 - .45 * f);
      const a = Math.max(0, Math.min(1, 1 - (f - .15) / .7)), see = a < .999;
      for (const mt of m.material) { if (mt.transparent !== see) { mt.transparent = see; mt.needsUpdate = true; } mt.opacity = a; mt.depthWrite = !see; }
    }
  }
  function mapTiles(on, instant = false) {
    on = on ? 1 : 0;
    if (on === mapOn && !instant) return;
    mapOn = on; mapT = instant ? 1e9 : 0; stepExtras(0);
  }

  const built = {}, braziers = [];
  let env = null, envId = null;
  function build(id) {
    const e = (STAGES[id] || STAGES.ashroad).build({ flameTex });
    e.slabMats = tiles.map(t => { const s = side(t.userData.c), sm = e.sideMat(s); return [sm, sm, e.tileMat(100 + t.userData.c * 7 + t.userData.r * 31, s, t.userData.c, t.userData.r), sm, sm, sm]; });
    e.extraMats = Object.fromEntries(['player', 'enemy'].map((s, i) => { const sm = e.sideMat(s); return [s, [sm, sm, e.tileMat(700 + i * 13, s, 0, 0), sm, sm, sm]]; }));
    for (const ms of [...e.slabMats, ...Object.values(e.extraMats)]) for (const tx of [ms[2].map, ms[2].emissiveMap]) if (tx) { tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; tx.needsUpdate = true; }
    return e;
  }
  function setEnv(id) {
    if (!STAGES[id]) id = 'ashroad';
    if (id === envId) return env;
    if (env) scene.remove(env.group);
    env = built[id] || (built[id] = build(id)); envId = id;
    scene.add(env.group); scene.fog = env.fog;
    tiles.forEach((t, k) => { t.material = env.slabMats[k]; });
    env.extraSets = env.extraSets || extras.map(m => { if (m.userData.seam) { const c = env.seamMat.clone(); return [c, c, c, c, c, c]; } return env.extraMats[side(m.userData.c)].map(mt => mt.clone()); });
    extras.forEach((m, k) => { m.material = env.extraSets[k]; });
    stepExtras(0);
    seam.material = env.seamMat; paintSteal();
    braziers.splice(0, braziers.length, ...env.emitters);
    return env;
  }
  let border = 3;
  function paintSteal() {
    if (!env) return;
    const at = (c, r) => tiles.findIndex(o => o.userData.c === c && o.userData.r === r);
    tiles.forEach((t, k) => { const { c, r } = t.userData; if (c !== 2 && c !== 3) return;
      const kits = c < border; t.material = env.slabMats[kits === (c <= 2) ? k : at(kits ? 2 : 3, r)]; });
    seam.position.x = (tileX(border - 1) + tileX(border)) / 2;
  }
  function setBorder(n) { n = Math.max(2, Math.min(4, n | 0)); if (n === border) return; border = n; paintSteal(); }
  function steal(on) { setBorder(on ? 4 : 3); }
  setEnv(first);
  return {
    scene, tiles, flameTex, braziers, setEnv, steal, setBorder, mapTiles,
    get mapOn() { return mapOn; }, get extras() { return extras; },
    get env() { return envId; }, get weather() { return env.weather; },
    get post() { return env.post || {}; },
    update(dt, time, camera, realDt = dt) { stepExtras(realDt); env.update(dt, time, camera); },
  };
}
