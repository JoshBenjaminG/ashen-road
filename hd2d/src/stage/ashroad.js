/* The ash road: the first stage. A cracked road through grey ash fields at dusk, the 3x6 board laid into it as worn
   flagstones, dead trees, a waystone, two braziers, broken columns, distant ruins and mountains against the sky.
   Everything near the board is real geometry with pixel textures; the far layers are painted silhouettes. */
import * as THREE from 'three';
import { T } from '../tuning.js';
import { COLS, ROWS, tileX, tileZ, side } from '../combat/grid.js';
import * as P from './pixeltex.js';

const lambert = (map, extra = {}) => new THREE.MeshLambertMaterial({ map, ...extra });

export function buildAshRoad() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x4a3e52, .055);
  const rand = P.rng(42);
  const anim = [];                                   // per-frame updaters for flames and lights

  // ---- light ---------------------------------------------------------------
  const hemi = new THREE.HemisphereLight(0x6a5f8c, 0x2a1f26, T.sky); scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xb9c6ea, T.moon);
  moon.position.set(-7, 10, -9); moon.target.position.set(0, 0, 0);
  moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, near: 1, far: 40 });
  moon.shadow.bias = -.0006; moon.shadow.normalBias = .02;
  scene.add(moon, moon.target);
  const ember = new THREE.DirectionalLight(0xff7a40, .35); ember.position.set(8, 2, -12); scene.add(ember);   // the horizon's glow

  // ---- sky and far layers --------------------------------------------------
  const backdrop = (tex, w, h, x, y, z, opts = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !!opts.alpha, alphaTest: opts.alpha ? .5 : 0, fog: !!opts.fog, depthWrite: !opts.alpha }));
    m.position.set(x, y, z); scene.add(m); return m;
  };
  backdrop(P.texture(P.sky(), { wrap: false, mip: false }), 180, 27, 6, 8.5, -62);
  backdrop(P.texture(P.skyline('mountains', 21), { wrap: false, mip: false }), 120, 11, 0, 3.5, -42, { alpha: true });
  backdrop(P.texture(P.skyline('ruins', 22), { wrap: false, mip: false }), 56, 5.5, -3, 2.3, -23, { alpha: true, fog: true });

  // ---- ground and road -----------------------------------------------------
  const ashTex = P.texture(P.ash(), { repeat: [70, 38] });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 38), lambert(ashTex));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.02, -5); ground.receiveShadow = true; scene.add(ground);
  const roadTex = P.texture(P.road(), { repeat: [40, 4.6] });
  const roadM = new THREE.Mesh(new THREE.PlaneGeometry(40, 4.6), lambert(roadTex));
  roadM.rotation.x = -Math.PI / 2; roadM.position.set(0, -.005, .1); roadM.receiveShadow = true; scene.add(roadM);

  // ---- the board: 18 flagstones, cool on the player's side, rust on the enemy's
  const tiles = [];
  const sideMats = { player: lambert(P.texture(P.flagSides('player'))), enemy: lambert(P.texture(P.flagSides('enemy'))) };
  const slab = new THREE.BoxGeometry(.93, .14, .93);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const s = side(c), top = lambert(P.texture(P.flagstone(100 + c * 7 + r * 31, s), { wrap: false }));
    const m = new THREE.Mesh(slab, [sideMats[s], sideMats[s], top, sideMats[s], sideMats[s], sideMats[s]]);
    m.position.set(tileX(c) + (rand() - .5) * .02, .05 + (rand() - .5) * .025, tileZ(r) + (rand() - .5) * .02);
    m.rotation.y = (rand() - .5) * .05; m.rotation.x = (rand() - .5) * .02; m.rotation.z = (rand() - .5) * .02;
    m.receiveShadow = true; m.castShadow = true; m.userData = { c, r, baseY: m.position.y };
    scene.add(m); tiles.push(m);
  }
  // the seam between the halves: a strip of tarnished gold set into the road
  const seam = new THREE.Mesh(new THREE.BoxGeometry(.04, .1, 2.96), new THREE.MeshLambertMaterial({ color: 0x6e5626, emissive: 0x1a1004 }));
  seam.position.set(0, .03, 0); scene.add(seam);

  // ---- props ---------------------------------------------------------------
  const barkM = lambert(P.texture(P.bark(), { repeat: [1, 2] }), { flatShading: true });
  const stoneM = lambert(P.texture(P.stone(), { repeat: [1, 1] }), { flatShading: true });
  const deadTree = (x, z, h, seed, lean = 0) => {
    const g = new THREE.Group(), r = P.rng(seed);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.07 * h / 3, .17 * h / 3, h, 6), barkM);
    trunk.position.y = h / 2; g.add(trunk);
    const branch = (y, len, ang, rot, rad) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(rad * .4, rad, len, 5), barkM);
      const piv = new THREE.Group(); piv.position.y = y; piv.rotation.set(0, rot, ang); b.position.y = len / 2; piv.add(b); g.add(piv);
      return piv;
    };
    for (let k = 0; k < 5; k++) {
      const p = branch(h * (.45 + r() * .45), h * (.25 + r() * .25), (r() < .5 ? 1 : -1) * (.5 + r() * .7), r() * Math.PI * 2, .05 * h / 3);
      if (r() < .6) { const sub = new THREE.Mesh(new THREE.CylinderGeometry(.01, .025, h * .15, 4), barkM); sub.position.set(0, h * .2, 0); sub.rotation.z = (r() - .5) * 1.6; p.children[0].add(sub); }
    }
    g.rotation.z = lean; g.position.set(x, 0, z);
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(g); return g;
  };
  deadTree(-4.7, -3.3, 3.4, 1, .05); deadTree(5.1, -4.6, 4.2, 2, -.08); deadTree(-7.5, -8.5, 5, 3); deadTree(8.8, -10, 4.6, 4, .1);
  deadTree(-3.6, 3.4, 2.6, 5, -.12);                  // a foreground tree at the left edge, out of focus: depth for the diorama

  const waystone = new THREE.Mesh(new THREE.BoxGeometry(.5, 1.3, .32), stoneM);
  waystone.position.set(-3.9, .6, -2.7); waystone.rotation.set(.06, .4, -.12); waystone.castShadow = waystone.receiveShadow = true; scene.add(waystone);
  const rune = new THREE.Mesh(new THREE.PlaneGeometry(.12, .3), new THREE.MeshBasicMaterial({ color: 0xff8a2a, fog: false }));
  rune.position.set(0, .15, .165); waystone.add(rune);

  // broken columns and an arch behind the road
  const column = (x, z, h, rx = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.55, h, .55), stoneM); m.position.set(x, h / 2, z); m.rotation.set(rx, rand(), 0); m.castShadow = m.receiveShadow = true; scene.add(m); return m; };
  column(-2.6, -8.5, 2.2); column(-1.2, -8.8, .9); column(2.8, -9.5, 3.1); column(4.4, -9.5, 3.1, 0); column(-6.5, -12, 2.8); column(7.5, -13, 1.6);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.3, .45, .6), stoneM); lintel.position.set(3.6, 3.3, -9.5); lintel.rotation.z = -.04; lintel.castShadow = true; scene.add(lintel);
  const fallen = new THREE.Mesh(new THREE.BoxGeometry(.5, 2.2, .5), stoneM); fallen.position.set(.6, .25, -6.2); fallen.rotation.set(0, .3, Math.PI / 2); fallen.castShadow = fallen.receiveShadow = true; scene.add(fallen);

  // rubble along the road's edges and in the ash
  const rockG = new THREE.IcosahedronGeometry(1, 0);
  for (let k = 0; k < 70; k++) {
    const front = k < 22, x = (rand() - .5) * (front ? 16 : 30), z = front ? 2.5 + rand() * 2.5 : -2.6 - rand() * 9;
    if (Math.abs(x) < 3.4 && Math.abs(z) < 2.3) continue;
    const s = .05 + rand() * (front ? .22 : .32), m = new THREE.Mesh(rockG, stoneM);
    m.scale.set(s * (1 + rand()), s, s * (1 + rand())); m.position.set(x, s * .3, z); m.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    m.castShadow = m.receiveShadow = true; scene.add(m);
  }

  // ---- braziers --------------------------------------------------------------
  const flameTex = P.texture(P.flame(), { wrap: false, mip: false });
  const metal = new THREE.MeshLambertMaterial({ color: 0x2a2224, flatShading: true });
  const braziers = [];
  const brazier = (x, z, seed) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    for (let k = 0; k < 3; k++) { const a = k * Math.PI * 2 / 3, leg = new THREE.Mesh(new THREE.CylinderGeometry(.025, .035, .8, 4), metal);
      leg.position.set(Math.cos(a) * .14, .38, Math.sin(a) * .14); leg.rotation.set(Math.sin(a) * .25, 0, -Math.cos(a) * .25); g.add(leg); }
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.3, .14, .2, 8, 1, true), new THREE.MeshLambertMaterial({ color: 0x3a2e2a, side: THREE.DoubleSide, flatShading: true }));
    bowl.position.y = .82; g.add(bowl);
    const coal = new THREE.Mesh(new THREE.CircleGeometry(.26, 8), new THREE.MeshBasicMaterial({ color: 0xff7a2a, fog: false }));
    coal.rotation.x = -Math.PI / 2; coal.position.y = .86; g.add(coal);
    const ft = flameTex.clone(); ft.repeat.set(.25, 1); ft.needsUpdate = true;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(.5, .75), new THREE.MeshBasicMaterial({ map: ft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    fl.position.y = 1.2; g.add(fl);
    const light = new THREE.PointLight(0xff8a3a, T.brazier, 8, 2); light.position.y = 1.25; g.add(light);
    g.traverse(o => { if (o.isMesh && o !== fl && o !== coal) o.castShadow = true; });
    scene.add(g);
    const b = { g, fl, ft, light, coal, seed, frame: 0, ft0: rand() * 1000 };
    braziers.push(b); return b;
  };
  brazier(-3.4, -1.75, 1); brazier(3.4, -1.75, 2);

  // ---- per frame -------------------------------------------------------------
  function update(dt, time, camera) {
    hemi.intensity = T.sky; moon.intensity = T.moon;
    for (const b of braziers) {
      const f = ((time + b.ft0) / 90 | 0) % 4; if (f !== b.frame) { b.frame = f; b.ft.offset.x = f * .25; }
      const fl = T.flicker, n = Math.sin(time * .011 + b.seed) * .5 + Math.sin(time * .027 + b.seed * 3) * .3 + Math.sin(time * .061) * .2;
      b.light.intensity = T.brazier * (1 + n * fl * .6);
      b.fl.quaternion.copy(camera.quaternion);       // the flame card faces the camera
    }
  }

  return { scene, tiles, braziers, update, flameTex };
}
