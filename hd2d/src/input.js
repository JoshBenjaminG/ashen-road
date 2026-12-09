/* Input: keyboard and Xbox-style pads, turned into actions. Each tick, poll() returns the actions pressed since the
   last tick (in order) and the direction held now. Fight bindings become rebindable in a later stage. */
import { T } from './tuning.js';

const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyP: 'push', Backquote: 'rack' };
const DIR = ['up', 'down', 'left', 'right'];

export function createInput(target = window) {
  const held = [], queue = [];
  let padPrev = {};
  target.addEventListener('keydown', e => {
    const a = KEYS[e.code]; if (!a) return;
    if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    e.preventDefault();
    if (e.repeat) return;
    queue.push(a); if (DIR.includes(a) && !held.includes(a)) held.push(a);
  });
  target.addEventListener('keyup', e => { const a = KEYS[e.code]; const i = held.indexOf(a); if (i >= 0) held.splice(i, 1); });
  window.addEventListener('blur', () => { held.length = 0; });

  function readPad() {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const p = pads.find(x => x.mapping === 'standard') || pads[0]; if (!p) return {};
    const b = i => !!p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .5);
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0, dz = T.deadzone;
    const s = Math.hypot(ax, ay) > dz ? (Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 'right' : 'left') : (ay > 0 ? 'down' : 'up')) : null;
    return { up: b(12) || s === 'up', down: b(13) || s === 'down', left: b(14) || s === 'left', right: b(15) || s === 'right', push: b(3) };
  }

  function poll() {
    const pad = readPad(), pressed = queue.splice(0);
    for (const k of Object.keys(pad)) if (pad[k] && !padPrev[k]) pressed.push(k);
    padPrev = pad;
    const padHeld = DIR.filter(d => pad[d]);
    const dir = held.length ? held[held.length - 1] : padHeld[0] || null;   // the most recent key wins
    return { pressed, dirPressed: pressed.filter(a => DIR.includes(a)), held: dir };
  }
  return { poll };
}
