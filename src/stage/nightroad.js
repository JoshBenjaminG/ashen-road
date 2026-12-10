/* The night road: the main menu's scene. A long road runs away from the camera through the ash, under a full moon,
   with iron sconces on posts down both sides. Everything starts dark but for the moon; light(i) sets a sconce
   alight (a flare, sparks, then a steady flame). The menu's opening lights the first few, one at a time (ui/menuintro.js).
   buildNightRoad() -> { scene, camera, sconces, update(dt, time), light(i, quiet), lightAll(), reset(), focusDist(), lit } */
import * as THREE from 'three';
import { T } from '../tuning.js';
import * as P from './pixeltex.js';
import { makeDeadTree } from './props.js';
import { createAir } from '../render/particles.js';

const lambert = (map, extra = {}) => new THREE.MeshLambertMaterial({ map, ...extra });
// sconces down the road, alternating sides: [x, z]. The intro lights the first T.introSconces; the rest stand dark
const SCONCES = [[-1.95, -3.2], [1.95, -8.4], [-1.95, -14.6], [1.95, -21.5], [-1.95, -29], [1.95, -37.5], [-1.95, -47], [1.95, -58]];
const ARM = .34, FLAME_Y = 2.02;

export function buildNightRoad() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0e1224, T.menuFog);   // the haze takes the horizon's navy, so the road fades into it
  const rand = P.rng(77);
  const camera = new THREE.PerspectiveCamera(36, 16 / 9, .1, 220);

  // ---- light: only the moon, cold and low, from far down the road ----------
  const hemi = new THREE.HemisphereLight(0x2c3656, 0x040306, .3); scene.add(hemi);
  const moonL = new THREE.DirectionalLight(0xa9b9ea, T.menuMoon);
  moonL.position.set(26, 34, -60); moonL.target.position.set(0, 0, -10);          // steeper than the disc, so the road catches it
  moonL.castShadow = true; moonL.shadow.mapSize.set(1024, 1024);
  Object.assign(moonL.shadow.camera, { left: -16, right: 16, top: 30, bottom: -30, near: 1, far: 140 });
  moonL.shadow.bias = -.0008; moonL.shadow.normalBias = .03;
  scene.add(moonL, moonL.target);

  // ---- sky, moon and far silhouettes (no fog: they sit beyond it) ------------
  const plane = (tex, w, h, x, y, z, o = {}) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: !!o.alpha || !!o.add, alphaTest: o.alpha ? .5 : 0,
      fog: false, depthWrite: !(o.alpha || o.add), color: o.color ?? 0xffffff, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: o.opacity ?? 1 }));
    m.position.set(x, y, z); scene.add(m); return m;
  };
  plane(P.texture(P.nightSky(), { wrap: false, mip: false }), 300, 75, 0, 22, -120);
  const MOON = new THREE.Vector3(36, 25, -112);                                 // high on the right, clear of the title
  const halo = plane(P.glow(128, '#8ea4e6'), 60, 60, MOON.x, MOON.y, MOON.z + .5, { add: true, opacity: .2 });
  const moonDisc = plane(P.texture(P.moon(), { wrap: false, mip: false }), 22, 22, MOON.x, MOON.y, MOON.z + 1, { alpha: true });
  plane(P.texture(P.skyline('mountains', 23), { wrap: false, mip: false }), 260, 22, 0, 6.5, -100, { alpha: true, color: 0x6a7398 });
  plane(P.texture(P.skyline('ruins', 24), { wrap: false, mip: false }), 120, 11, -4, 3.6, -80, { alpha: true, color: 0x4c5070 });

  // ---- ground: ash fields and the long road ----------------------------------
  const ashTex = P.texture(P.ash(), { repeat: [90, 140] });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 140), lambert(ashTex, { color: 0x70748c }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.02, -60); ground.receiveShadow = true; scene.add(ground);
  const roadTex = P.texture(P.cobbles(), { repeat: [2.2, 84] });                  // about 13 setts across
  const road = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 130), lambert(roadTex));
  road.rotation.x = -Math.PI / 2; road.position.set(0, -.005, -58); road.receiveShadow = true; scene.add(road);

  const barkM = lambert(P.texture(P.bark(), { repeat: [1, 2] }), { flatShading: true });
  const stoneM = lambert(P.texture(P.stone(), { repeat: [1, 1] }), { flatShading: true });
  const rockG = new THREE.IcosahedronGeometry(1, 0);
  for (let k = 0; k < 140; k++) {                    // rubble along the road's edges
    const z = 3 - rand() * 70, sideX = (rand() < .5 ? -1 : 1) * (1.8 + rand() * (rand() < .7 ? .5 : 6)), s = .05 + rand() * .2;
    const m = new THREE.Mesh(rockG, stoneM); m.scale.set(s * (1 + rand()), s, s * (1 + rand())); m.position.set(sideX, s * .3, z);
    m.rotation.set(rand() * 3, rand() * 3, rand() * 3); m.castShadow = m.receiveShadow = true; scene.add(m);
  }
  for (const [x, z, h, seed, lean] of [[-4.6, -6, 3.8, 11, .06], [4.9, -12, 4.4, 12, -.1], [-5.6, -19, 5, 13, 0], [6.2, -27, 4.6, 14, .08],
    [-4.2, -35, 3.6, 15, -.05], [5.4, -44, 5.2, 16, 0], [-7, -2.5, 3, 17, -.14]]) {
    const g = makeDeadTree(barkM, h, seed, lean); g.position.set(x, 0, z); scene.add(g);
  }

  // ---- sconces -----------------------------------------------------------------
  const flameTex = P.texture(P.flame(), { wrap: false, mip: false }), glowTex = P.glow(64, '#ff9a4a');
  const iron = new THREE.MeshLambertMaterial({ color: 0x24201f, flatShading: true });
  const sconces = [], lit = [];
  for (const [x, z] of SCONCES) {
    const toRoad = x < 0 ? 1 : -1, g = new THREE.Group(); g.position.set(x + toRoad * ARM, 0, z);   // the group sits under the flame
    const post = new THREE.Mesh(new THREE.BoxGeometry(.1, 2.05, .1), iron); post.position.set(-toRoad * ARM, 1.02, 0); g.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(ARM + .06, .05, .05), iron); arm.position.set(-toRoad * ARM / 2, 1.9, 0); g.add(arm);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(.13, .07, .16, 6, 1, true), new THREE.MeshLambertMaterial({ color: 0x2e2624, side: THREE.DoubleSide, flatShading: true }));
    cup.position.y = 1.86; g.add(cup);
    const chain = new THREE.Mesh(new THREE.BoxGeometry(.015, .12, .015), iron); chain.position.y = 1.96; g.add(chain);
    const coal = new THREE.Mesh(new THREE.CircleGeometry(.11, 6), new THREE.MeshBasicMaterial({ color: 0xff7a2a, fog: false }));
    coal.rotation.x = -Math.PI / 2; coal.position.y = 1.93; coal.visible = false; g.add(coal);
    const ft = flameTex.clone(); ft.repeat.set(.25, 1); ft.needsUpdate = true;
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(.3, .46), new THREE.MeshBasicMaterial({ map: ft, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    fl.position.y = FLAME_Y + .2; fl.scale.setScalar(.001); g.add(fl);
    const bloom = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 }));
    bloom.position.y = FLAME_Y + .12; g.add(bloom);
    const light = new THREE.PointLight(0xff8a3a, 0, 11, 1.8); light.position.y = FLAME_Y + .1; g.add(light);
    g.traverse(o => { if (o.isMesh && o !== fl && o !== coal && o !== bloom) o.castShadow = true; });
    scene.add(g);
    sconces.push({ g, fl, ft, bloom, light, coal, on: false, t: 0, frame: 0, ph: rand() * 1000, seed: rand() * 9, emberY: FLAME_Y + .2 });
  }
  const air = createAir(scene, lit, { ambient: false, area: { x: 22, z0: -30, z1: 5 }, emberMult: .3, emberSpread: .5, ashCount: () => T.menuSnow, ashMax: 8000, top: 14 });   // snow from high above, across the whole sky

  function light(i, quiet = false) {
    const s = sconces[i]; if (!s || s.on) return;
    s.on = true; s.t = quiet ? 5000 : 0; s.coal.visible = true; lit.push(s);
    if (!quiet) { const p = s.g.position; air.spark(p.x, FLAME_Y + .15, p.z, 0xffb050, 26, { up: 1.2, spread: 1.4, life: 650, grav: 2.2 }); }
  }
  function reset() {
    lit.length = 0;
    for (const s of sconces) { s.on = false; s.t = 0; s.coal.visible = false; s.fl.scale.setScalar(.001); s.light.intensity = 0; s.bloom.material.opacity = 0; }
  }
  /* the menu without its opening: the first T.introSconces already burning */
  function lightAll() { for (let i = 0; i < Math.min(sconces.length, T.introSconces | 0); i++) light(i, true); }

  // the camera stands at the road's start, low, looking down it to the moon; it creeps forward and breathes
  let creep = 0;
  function update(dt, time) {
    scene.fog.density = T.menuFog; moonL.intensity = T.menuMoon; hemi.intensity = .3 * T.menuMoon / 1.3;
    creep = Math.min(1, creep + dt / 30000);
    const t = time / 1000, cz = 5.2 - creep * 1.6;
    camera.position.set(-1.25 + Math.sin(t * .17) * .06, 1.25 + Math.sin(t * .23) * .03, cz);   // left of the road: it runs off right of the menu
    camera.lookAt(-2.2, 2.6, cz - 45);
    for (const s of sconces) {
      if (!s.on) continue;
      s.t += dt;
      const k = Math.min(1, s.t / 320), grow = 1 - Math.pow(1 - k, 3);
      const flare = s.t < 900 ? Math.sin(Math.min(1, s.t / 900) * Math.PI) * (s.t < 300 ? s.t / 300 : 1) : 0;
      const n = Math.sin(time * .011 + s.seed) * .5 + Math.sin(time * .027 + s.seed * 3) * .3 + Math.sin(time * .061 + s.seed) * .2;
      const f = ((time + s.ph) / 90 | 0) % 4; if (f !== s.frame) { s.frame = f; s.ft.offset.x = f * .25; }
      s.fl.scale.setScalar(Math.max(.001, grow * (1 + flare * .7)));
      s.light.intensity = T.menuSconce * grow * (1 + flare * 1.6 + n * T.flicker * .5);
      s.bloom.material.opacity = Math.min(1, grow * (.35 + flare * .65 + n * .05));
      s.bloom.scale.setScalar(1 + flare * 1.2);
      s.fl.quaternion.copy(camera.quaternion); s.bloom.quaternion.copy(camera.quaternion);
    }
    halo.material.opacity = .2 * Math.min(1.5, T.menuMoon / 1.3);
    air.update(dt, time);
  }
  update(0, 0);
  return {
    scene, camera, sconces, update, light, lightAll, reset,
    get lit() { return lit.length; },
    focusDist: () => camera.position.distanceTo(sconces[1].g.position),
    moon: moonDisc,
  };
}
