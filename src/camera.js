import * as THREE from 'three';
import { T } from './tuning.js';
import { fitCamera } from './render/pipeline.js';

const UP = new THREE.Vector3(0, 1, 0);

export function createCameraRig() {
  const camera = new THREE.PerspectiveCamera(T.camFov, 16 / 9, .1, 120);
  const base = new THREE.Vector3(0, .35, 0), look = new THREE.Vector3(), pushTo = new THREE.Vector3();
  const zoomTo = new THREE.Vector3(), zFrom = new THREE.Vector3(), zGoal = new THREE.Vector3(); let zk = 0, zOn = false, zAmt = 0, zInMs = 1, zOutMs = 1, zLeft = Infinity;
  let zMoveT = 0, zMoveMs = 0, zAmtFrom = 0, zAmtGoal = 0, zYaw = 0, zYawFrom = 0, zYawGoal = 0;
  const orbit = new THREE.Vector3();
  let pushT = -1, trauma = 0, scr = 0, scrTo = 0, top = 0, topTo = 0;
  const topLook = new THREE.Vector3(0, 0, .12);
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function update(dt, time) {
    scr += (scrTo - scr) * (1 - Math.exp(-dt / 260));
    top = T.mapCamMs > 0 ? Math.max(0, Math.min(1, top + Math.sign(topTo - top) * dt / T.mapCamMs)) : topTo;
    const te = ease(top);
    fitCamera(camera, T.camFov);
    const pitch = THREE.MathUtils.degToRad(THREE.MathUtils.lerp(T.camPitch + scr * 4, Math.min(89.5, T.mapPitch), te));
    let k = 0;
    if (pushT >= 0) { pushT += dt; const u = pushT / T.pushMs; if (u >= 1) pushT = -1; else k = u < .35 ? ease(u / .35) : 1 - ease((u - .35) / .65); }
    if (zMoveT < zMoveMs) { zMoveT = Math.min(zMoveMs, zMoveT + dt); const u = ease(zMoveT / zMoveMs); zoomTo.lerpVectors(zFrom, zGoal, u); zAmt = zAmtFrom + (zAmtGoal - zAmtFrom) * u; zYaw = zYawFrom + (zYawGoal - zYawFrom) * u; }
    if (zOn && (zLeft -= dt) <= 0) zOn = false;
    zk = zOn ? Math.min(1, zk + dt / zInMs) : Math.max(0, zk - dt / zOutMs); const z = ease(zk);
    look.copy(base).lerp(pushTo, k * .85).lerp(zoomTo, z * .95).lerp(topLook, te);
    const vt = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), topDist = T.mapFit * Math.max(8 / 2 / (vt * camera.aspect), 3.4 / 2 / vt);
    const dist = THREE.MathUtils.lerp(T.camDist * (1 - k * T.pushAmt) * (1 - z * zAmt) * (1 + scr * .35), topDist, te);
    const sw = T.camSway * (1 - te), t = time / 1000, pan = T.camPan * (1 - te);
    camera.position.set(look.x + pan + Math.sin(t * .23) * .12 * sw, look.y + Math.sin(pitch) * dist + Math.sin(t * .31) * .05 * sw, look.z + Math.cos(pitch) * dist);
    if (zYaw && z > 0) { orbit.set(look.x + pan, 0, look.z); const a = THREE.MathUtils.degToRad(zYaw * z * (1 - te)), dx = camera.position.x - orbit.x, dz = camera.position.z - orbit.z;
      camera.position.x = orbit.x + dx * Math.cos(a) + dz * Math.sin(a); camera.position.z = orbit.z - dx * Math.sin(a) + dz * Math.cos(a); }
    camera.lookAt(look.x + pan, look.y + (T.camLift * (1 - Math.max(k, z)) + scr * 1.1) * (1 - te), look.z);
    if (T.camYaw) camera.rotateOnWorldAxis(UP, THREE.MathUtils.degToRad(-T.camYaw * (1 - te)));
    if (trauma > 0) {
      trauma = Math.max(0, trauma - dt / 600); const s = trauma * trauma * .06 * T.shake;
      camera.position.x += (Math.random() - .5) * s; camera.position.y += (Math.random() - .5) * s;
    }
    return pitch;
  }
  return {
    camera, update,
    push(target) { pushTo.copy(target); pushT = 0; },
    zoom(target, amount, inMs, holdMs = Infinity, outMs = inMs, { moveMs = 0, yaw = 0 } = {}) {
      if (!(amount > 0)) return;
      const a = Math.max(0, Math.min(.9, amount));
      if (moveMs > 0 && zk > 0) { zFrom.copy(zoomTo); zGoal.copy(target); zAmtFrom = zAmt; zAmtGoal = a; zYawFrom = zYaw; zYawGoal = yaw; zMoveT = 0; zMoveMs = moveMs; }
      else { zoomTo.copy(target); zAmt = a; zYaw = yaw; zMoveMs = 0; }
      zInMs = Math.max(1, inMs); zOutMs = Math.max(1, outMs); zLeft = inMs + holdMs; zOn = true; },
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
