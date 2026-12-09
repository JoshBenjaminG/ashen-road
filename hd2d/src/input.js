/* Input: keyboard, mouse wheel and Xbox-style pads, turned into actions. Each tick, poll() returns
   { pressed: [actions], released: [actions], dirPressed: [dirs], held: dir|null }.
   Actions: up down left right, use (play the selected card), s0..s4 (a slot), prev next, guard, dodge, flask,
   combine, go, restart, win (testing), push (camera test), rack. Rebinding comes with Settings in stage 4. */
import { T } from './tuning.js';

const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'use', KeyJ: 'use', Digit1: 's0', Digit2: 's1', Digit3: 's2', Digit4: 's3', Digit5: 's4', KeyQ: 'prev', KeyE: 'next',
  KeyK: 'guard', ShiftLeft: 'guard', ShiftRight: 'guard', KeyL: 'dodge', KeyF: 'flask', KeyC: 'combine', Enter: 'go',
  KeyR: 'restart', KeyN: 'win', KeyP: 'push', Backquote: 'rack', Escape: 'back',
};
// standard-mapping pad buttons: A0 B1 X2 Y3 LB4 RB5 LT6 RT7 View8 Menu9, d-pad 12-15
const PAD = { 0: 'flask', 1: 'dodge', 2: 'use', 3: 'combine', 4: 'prev', 5: 'next', 6: 'guard', 7: 'use', 9: 'go', 8: 'restart' };
const DIR = ['up', 'down', 'left', 'right'];

export function createInput(target = window) {
  const held = [], pressed = [], released = [];
  let padPrev = {};
  const typing = e => e.target && /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName) && e.code !== 'Escape';
  target.addEventListener('keydown', e => {
    const a = KEYS[e.code]; if (!a || typing(e)) return;
    e.preventDefault(); if (e.repeat) return;
    pressed.push(a); if (DIR.includes(a) && !held.includes(a)) held.push(a);
  });
  target.addEventListener('keyup', e => {
    const a = KEYS[e.code]; if (!a) return;
    released.push(a); const i = held.indexOf(a); if (i >= 0) held.splice(i, 1);
  });
  target.addEventListener('wheel', e => { if (e.target.closest && e.target.closest('.stage')) { e.preventDefault(); pressed.push(e.deltaY > 0 ? 'next' : 'prev'); } }, { passive: false });
  window.addEventListener('blur', () => { held.length = 0; released.push('guard', 'flask'); });

  function readPad() {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const p = pads.find(x => x.mapping === 'standard') || pads[0]; if (!p) return { s: {}, pad: null };
    const b = i => !!p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .5);
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    const st = Math.hypot(ax, ay) > T.deadzone ? (Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 'right' : 'left') : (ay > 0 ? 'down' : 'up')) : null;
    const s = { up: b(12) || st === 'up', down: b(13) || st === 'down', left: b(14) || st === 'left', right: b(15) || st === 'right' };
    for (const [i, a] of Object.entries(PAD)) s['b' + i] = b(+i);
    return { s, pad: p };
  }
  let lastPad = null;
  function poll() {
    const { s, pad } = readPad(); lastPad = pad;
    for (const k of Object.keys(s)) {
      const a = k[0] === 'b' ? PAD[k.slice(1)] : k;
      if (s[k] && !padPrev[k]) pressed.push(a); else if (!s[k] && padPrev[k]) released.push(a);
    }
    padPrev = s;
    const padHeld = DIR.filter(d => s[d]);
    const out = { pressed: pressed.splice(0), released: released.splice(0), held: held.length ? held[held.length - 1] : padHeld[0] || null };
    out.dirPressed = out.pressed.filter(a => DIR.includes(a));
    return out;
  }
  /* a short rumble, on pads that support it */
  function rumble(strong, weak, ms) {
    if (!T.rumble || !lastPad || !lastPad.vibrationActuator) return;
    try { lastPad.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); } catch (e) {}
  }
  return { poll, rumble };
}
