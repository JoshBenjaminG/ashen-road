import * as THREE from 'three';
import { T } from './tuning.js';
import { fitCamera } from './render/pipeline.js';
import { MAP, TILE, TILE_D, tileX, tileZ } from './combat/grid.js';

export function createCameraRig() {
  const camera = new THREE.PerspectiveCamera(T.camFov, 16 / 9, .1, 120);
  const base = new THREE.Vector3(0, .35, 0), look = new THREE.Vector3(), pushTo = new THREE.Vector3();
  const zoomTo = new THREE.Vector3(); let zk = 0, zOn = false, zAmt = 0, zInMs = 1, zOutMs = 1, zLeft = Infinity;
  let pushT = -1, trauma = 0, scr = 0, scrTo = 0, top = 0, topTo = 0;
  const topLook = new THREE.Vector3(tileX((MAP.c0 + MAP.c1) / 2), 0, tileZ((MAP.r0 + MAP.r1) / 2) + .12);
  const topW = (MAP.c1 - MAP.c0 + 3) * TILE + .3, topD = (MAP.r1 - MAP.r0 + 1) * TILE_D + .5;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function update(dt, time) {
    scr += (scrTo - scr) * (1 - Math.exp(-dt / 260));
    top = T.mapCamMs > 0 ? Math.max(0, Math.min(1, top + Math.sign(topTo - top) * dt / T.mapCamMs)) : topTo;
    const te = ease(top);
    fitCamera(camera, T.camFov);
    const pitch = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(T.camPitch + scr * 4, Math.min(89.5, T.mapPitch), te));
    let k = 0;
    if (pushT >= 0) { pushT += dt; const u = pushT / T.pushMs; if (u >= 1) pushT = -1; else k = u < .35 ? ease(u / .35) : 1 - ease((u - .35) / .65); }
    if (zOn && (zLeft -= dt) <= 0) zOn = false;
    zk = zOn ? Math.min(1, zk + dt / zInMs) : Math.max(0, zk - dt / zOutMs); const z = ease(zk);
    look.copy(base).lerp(pushTo, k * .85).lerp(zoomTo, z * .95).lerp(topLook, te);
    const vt = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), topDist = T.mapFit * Math.max(topW / 2 / (vt * camera.aspect), topD / 2 / vt);
    const dist = THREE.MathUtils.lerp(T.camDist * (1 - k * T.pushAmt) * (1 - z * zAmt) * (1 + scr * .35), topDist, te);
    const sw = T.camSway * (1 - te), t = time / 1000;
    camera.position.set(look.x + Math.sin(t * .23) * .12 * sw, look.y + Math.sin(pitch) * dist + Math.sin(t * .31) * .05 * sw, look.z + Math.cos(pitch) * dist);
    camera.lookAt(look.x, look.y + (T.camLift * (1 - Math.max(k, z)) + scr * 1.1) * (1 - te), look.z);
    if (trauma > 0) {
      trauma = Math.max(0, trauma - dt / 600); const s = trauma * trauma * .06 * T.shake;
      camera.position.x += (Math.random() - .5) * s; camera.position.y += (Math.random() - .5) * s;
    }
    return pitch;
  }
  return {
    camera, update,
    push(target) { pushTo.copy(target); pushT = 0; },
    zoom(target, amount, inMs, holdMs = Infinity, outMs = inMs) {
      if (!(amount > 0)) return;
      zoomTo.copy(target); zAmt = Math.max(0, Math.min(.9, amount)); zInMs = Math.max(1, inMs); zOutMs = Math.max(1, outMs); zLeft = inMs + holdMs; zOn = true; },
    release(ms = 600) { zOn = false; zOutMs = Math.max(1, ms); },
    get zoomed() { return zk > 0; },
    get zoomScale() { return 1 / (1 - ease(zk) * zAmt); },
    shake(a) { trauma = Math.min(1, trauma + a); },
    hold(a) { trauma = Math.max(trauma, Math.min(1, a)); },
    focusDist() { return camera.position.distanceTo(look) * (1 - scr * .7 * (1 - ease(top))); },
    screen(on) { scrTo = on ? 1 : 0; },
    top(on, instant = false) { topTo = on ? 1 : 0; if (instant) top = topTo; },
    get topAmount() { return ease(top); },
  };
}
