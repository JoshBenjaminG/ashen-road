/* The camera: low and side-on, framing the whole board, with a slow drift so the diorama breathes.
   push(target) closes in on a point for a moment and eases back (posture breaks, blink strikes, the boss).
   shake(amount) adds trauma that decays; hold(amount) keeps it at least that high.
   zoom(target, amount, inMs, holdMs, outMs) closes in on a point over inMs, holds holdMs, then eases back out over outMs;
   with no holdMs it stays until release(ms) (Kit's fall). Posture breaks and final blows use it (Tuning -> Impact frames).
   top(on, instant) rises to look straight down on the whole board, the start and the boss (the grid map), over mapCamMs;
   topAmount is how far it has got (0..1, eased). */
import * as THREE from 'three';
import { T } from './tuning.js';
import { fitCamera } from './render/pipeline.js';

export function createCameraRig() {
  const camera = new THREE.PerspectiveCamera(T.camFov, 16 / 9, .1, 120);
  const base = new THREE.Vector3(0, .35, 0), look = new THREE.Vector3(), pushTo = new THREE.Vector3();
  const zoomTo = new THREE.Vector3(); let zk = 0, zOn = false, zAmt = 0, zInMs = 1, zOutMs = 1, zLeft = Infinity;   // the held zoom: 0..1, eased; zLeft: ms until it lets go
  let pushT = -1, trauma = 0, scr = 0, scrTo = 0, top = 0, topTo = 0;   // top: 0 = the usual angle, 1 = overhead (the grid map)
  const topLook = new THREE.Vector3(0, 0, .12);      // the board's middle, a touch toward the near row: the top bar sits over the far side     // scr: 0 = the fight's framing, 1 = the screens' (pulled back, higher, out of focus)
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function update(dt, time) {
    scr += (scrTo - scr) * (1 - Math.exp(-dt / 260));
    top = T.mapCamMs > 0 ? Math.max(0, Math.min(1, top + Math.sign(topTo - top) * dt / T.mapCamMs)) : topTo;
    const te = ease(top);
    fitCamera(camera, T.camFov);                     // framed for the picture's shape (full screen on any screen)
    const pitch = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(T.camPitch + scr * 4, Math.min(89.5, T.mapPitch), te));
    let k = 0;
    if (pushT >= 0) { pushT += dt; const u = pushT / T.pushMs; if (u >= 1) pushT = -1; else k = u < .35 ? ease(u / .35) : 1 - ease((u - .35) / .65); }
    if (zOn && (zLeft -= dt) <= 0) zOn = false;     // a timed zoom lets go by itself
    zk = zOn ? Math.min(1, zk + dt / zInMs) : Math.max(0, zk - dt / zOutMs); const z = ease(zk);
    look.copy(base).lerp(pushTo, k * .85).lerp(zoomTo, z * .95).lerp(topLook, te);
    // overhead, far enough to fit the board with the start and the boss beside it (8 tiles by 3), mapFit times over
    const vt = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), topDist = T.mapFit * Math.max(8 / 2 / (vt * camera.aspect), 3.4 / 2 / vt);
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
    get zoomScale() { return 1 / (1 - ease(zk) * zAmt); },   // how much closer the held zoom has brought the camera
    shake(a) { trauma = Math.min(1, trauma + a); },
    hold(a) { trauma = Math.max(trauma, Math.min(1, a)); },   // keep shaking at least this hard (the opening clash's freeze)
    focusDist() { return camera.position.distanceTo(look) * (1 - scr * .7 * (1 - ease(top))); },   // screens focus short: the stage blurs behind them (not the grid map)
    screen(on) { scrTo = on ? 1 : 0; },
    top(on, instant = false) { topTo = on ? 1 : 0; if (instant) top = topTo; },
    get topAmount() { return ease(top); },
  };
}
