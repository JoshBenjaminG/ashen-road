/* The camera: low and side-on, framing the whole board, with a slow drift so the diorama breathes.
   push(target) closes in on a point for a moment and eases back (posture breaks, blink strikes, the boss).
   shake(amount) adds trauma that decays. */
import * as THREE from 'three';
import { T } from './tuning.js';

export function createCameraRig() {
  const camera = new THREE.PerspectiveCamera(T.camFov, 16 / 9, .1, 120);
  const base = new THREE.Vector3(0, .35, 0), look = new THREE.Vector3(), pushTo = new THREE.Vector3();
  let pushT = -1, trauma = 0;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function update(dt, time) {
    const pitch = THREE.MathUtils.degToRad(T.camPitch);
    let k = 0;
    if (pushT >= 0) { pushT += dt; const u = pushT / T.pushMs; if (u >= 1) pushT = -1; else k = u < .35 ? ease(u / .35) : 1 - ease((u - .35) / .65); }
    look.copy(base).lerp(pushTo, k * .85);
    const dist = T.camDist * (1 - k * T.pushAmt);
    const sw = T.camSway, t = time / 1000;
    camera.fov = T.camFov; camera.updateProjectionMatrix();
    camera.position.set(look.x + Math.sin(t * .23) * .12 * sw, look.y + Math.sin(pitch) * dist + Math.sin(t * .31) * .05 * sw, look.z + Math.cos(pitch) * dist);
    camera.lookAt(look.x, look.y + T.camLift * (1 - k), look.z);
    if (trauma > 0) {
      trauma = Math.max(0, trauma - dt / 600); const s = trauma * trauma * .06 * T.shake;
      camera.position.x += (Math.random() - .5) * s; camera.position.y += (Math.random() - .5) * s;
    }
    return pitch;
  }
  return {
    camera, update,
    push(target) { pushTo.copy(target); pushT = 0; },
    shake(a) { trauma = Math.min(1, trauma + a); },
    focusDist() { return camera.position.distanceTo(look); },
  };
}
