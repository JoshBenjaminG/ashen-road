/* The camera: low and side-on, framing the whole board, with a slow drift so the diorama breathes.
   push(target) closes in on a point for a moment and eases back (posture breaks, blink strikes, the boss).
   shake(amount) adds trauma that decays; hold(amount) keeps it at least that high. */
import * as THREE from 'three';
import { T } from './tuning.js';
import { fitCamera } from './render/pipeline.js';

export function createCameraRig() {
  const camera = new THREE.PerspectiveCamera(T.camFov, 16 / 9, .1, 120);
  const base = new THREE.Vector3(0, .35, 0), look = new THREE.Vector3(), pushTo = new THREE.Vector3();
  let pushT = -1, trauma = 0, scr = 0, scrTo = 0;     // scr: 0 = the fight's framing, 1 = the screens' (pulled back, higher, out of focus)
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function update(dt, time) {
    scr += (scrTo - scr) * (1 - Math.exp(-dt / 260));
    const pitch = THREE.MathUtils.degToRad(T.camPitch + scr * 4);
    let k = 0;
    if (pushT >= 0) { pushT += dt; const u = pushT / T.pushMs; if (u >= 1) pushT = -1; else k = u < .35 ? ease(u / .35) : 1 - ease((u - .35) / .65); }
    look.copy(base).lerp(pushTo, k * .85);
    const dist = T.camDist * (1 - k * T.pushAmt) * (1 + scr * .35);
    const sw = T.camSway, t = time / 1000;
    fitCamera(camera, T.camFov);                     // framed for the picture's shape (full screen on any screen)
    camera.position.set(look.x + Math.sin(t * .23) * .12 * sw, look.y + Math.sin(pitch) * dist + Math.sin(t * .31) * .05 * sw, look.z + Math.cos(pitch) * dist);
    camera.lookAt(look.x, look.y + T.camLift * (1 - k) + scr * 1.1, look.z);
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
    hold(a) { trauma = Math.max(trauma, Math.min(1, a)); },   // keep shaking at least this hard (the opening clash's freeze)
    focusDist() { return camera.position.distanceTo(look) * (1 - scr * .7); },   // screens focus short: the stage blurs behind them
    screen(on) { scrTo = on ? 1 : 0; },
  };
}
