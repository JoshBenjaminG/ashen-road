/* The stage: one scene that keeps the board (18 slabs and the seam), the fighters and the effects, and swaps the world
   around them. Each act has its own environment (sky, ground, props, lights, fog, weather and the look of the board's
   slabs); STAGES lists them. Environments are built the first time they're shown, then kept.
   createStage() -> { scene, tiles, flameTex, braziers, setEnv(id), env, update(dt, time, camera) } */
import * as THREE from 'three';
import { COLS, ROWS, TILE_D, tileX, tileZ, side } from '../combat/grid.js';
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

  // the board: 18 slabs, a little uneven, and the seam between the halves. Their materials come from the environment
  const tiles = [], slab = new THREE.BoxGeometry(.93, .14, .93);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const m = new THREE.Mesh(slab);
    m.position.set(tileX(c) + (rand() - .5) * .008, .05 + (rand() - .5) * .025, tileZ(r) + (rand() - .5) * .008);   // a little uneven (not enough to touch)
    m.rotation.y = (rand() - .5) * .02; m.rotation.x = (rand() - .5) * .02; m.rotation.z = (rand() - .5) * .02;
    m.receiveShadow = m.castShadow = true; m.userData = { c, r, baseY: m.position.y };
    scene.add(m); tiles.push(m);
  }
  const seam = new THREE.Mesh(new THREE.BoxGeometry(.03, .1, ROWS * TILE_D - .04)); seam.position.set(0, .03, 0); scene.add(seam);

  const built = {}, braziers = [];                  // braziers: the current stage's fires, read live by the air for embers
  let env = null, envId = null;
  function build(id) {
    const e = (STAGES[id] || STAGES.ashroad).build({ flameTex });
    // each slab's materials: sides, sides, top, sides, sides, sides (BoxGeometry's face order)
    e.slabMats = tiles.map(t => { const s = side(t.userData.c), sm = e.sideMat(s); return [sm, sm, e.tileMat(100 + t.userData.c * 7 + t.userData.r * 31, s, t.userData.c, t.userData.r), sm, sm, sm]; });
    // the slab tops keep their full detail however far and flat they lie: a mipmap's smaller copies dropped the borders
    for (const ms of e.slabMats) for (const tx of [ms[2].map, ms[2].emissiveMap]) if (tx) { tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; tx.needsUpdate = true; }
    return e;
  }
  function setEnv(id) {
    if (!STAGES[id]) id = 'ashroad';
    if (id === envId) return env;
    if (env) scene.remove(env.group);
    env = built[id] || (built[id] = build(id)); envId = id;
    scene.add(env.group); scene.fog = env.fog;
    tiles.forEach((t, k) => { t.material = env.slabMats[k]; });
    seam.material = env.seamMat; paintSteal();
    braziers.splice(0, braziers.length, ...env.emitters);
    return env;
  }
  // Panel steals move the border: border is the enemy's first column (3; 4 while Kit holds a stolen column, 2 while the
  // enemy holds hers). A column on the other side of it wears that side's slabs (its neighbour's, row for row) and the
  // seam moves with it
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
    scene, tiles, flameTex, braziers, setEnv, steal, setBorder,
    get env() { return envId; }, get weather() { return env.weather; },
    get post() { return env.post || {}; },             // the stage's own look for the renderer: tilt-shift, grade (envkit.js)
    update(dt, time, camera) { env.update(dt, time, camera); },
  };
}
