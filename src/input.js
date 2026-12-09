/* Input: keyboard, mouse and Xbox-style pads, turned into actions. Each tick, poll() returns
   { pressed, released, dirPressed, held, menu, sys }.
   - pressed / released: fight actions, from the player's bindings (Settings > Controls; up to 2 keys or mouse buttons and
     2 pad buttons per action, saved in this browser). dirPressed is the directions among them, held the direction held.
   - menu: the fixed buttons every screen uses, which can't be rebound: arrows / WASD / d-pad / stick to move, Enter or
     Space or A to choose, Esc or Backspace or B to go back, Tab or X the deck, M or View the map, I or Y card info.
   - sys: what a fight listens to besides its bindings: Esc or the pad's Menu button pauses, Tab the deck, M the map,
     I card info, ` the tuning rack, and the testing keys R (restart), N (win), P (push). From a pad only Menu (pause;
     it's also the draft's Fight, and the draft wins) and Y (card info, unless Y is bound) count here, so pad buttons can
     be bound to fight actions freely. LB+RB pressed together is Combine.
   capture(kind, cb) hands the next key / mouse button ('keys') or pad button ('pad') to cb instead (Esc cancels). */
import { T } from './tuning.js';

const BIND_KEY = 'ashenHD.controls.v1';
export const ACTIONS = [
  { id: 'up', n: 'Move up' }, { id: 'down', n: 'Move down' }, { id: 'left', n: 'Move left' }, { id: 'right', n: 'Move right' },
  { id: 'use', n: 'Play the selected card' }, { id: 'prev', n: 'Select the previous card' }, { id: 'next', n: 'Select the next card' },
  { id: 's0', n: 'Play slot 1' }, { id: 's1', n: 'Play slot 2' }, { id: 's2', n: 'Play slot 3' }, { id: 's3', n: 'Play slot 4' }, { id: 's4', n: 'Play slot 5' },
  { id: 'guard', n: 'Guard (press just before a hit: deflect)' }, { id: 'dodge', n: 'Dodge' },
  { id: 'flask', n: 'Flask (tap) / Focus (hold)' }, { id: 'combine', n: 'Combine (in the draft; on a pad, also LB+RB together)' }, { id: 'go', n: 'Fight (in the draft)' },
];
export const DEFAULT_BINDS = {
  up: { keys: ['ArrowUp', 'KeyW'], pad: [12] }, down: { keys: ['ArrowDown', 'KeyS'], pad: [13] },
  left: { keys: ['ArrowLeft', 'KeyA'], pad: [14] }, right: { keys: ['ArrowRight', 'KeyD'], pad: [15] },
  use: { keys: ['Space', 'KeyJ'], pad: [2, 7] }, prev: { keys: ['KeyQ', 'WheelUp'], pad: [4] }, next: { keys: ['KeyE', 'WheelDown'], pad: [5] },
  s0: { keys: ['Digit1'], pad: [] }, s1: { keys: ['Digit2'], pad: [] }, s2: { keys: ['Digit3'], pad: [] }, s3: { keys: ['Digit4'], pad: [] }, s4: { keys: ['Digit5'], pad: [] },
  guard: { keys: ['KeyK', 'ShiftLeft'], pad: [6] }, dodge: { keys: ['KeyL'], pad: [1] },
  flask: { keys: ['KeyF'], pad: [0] }, combine: { keys: ['KeyC'], pad: [] }, go: { keys: ['Enter'], pad: [9] },
};
/* keys the system owns: they can't be bound to a fight action */
export const RESERVED = new Set(['Escape', 'Backquote', 'Tab', 'KeyM', 'KeyI', 'KeyR', 'KeyN', 'KeyP', 'Backspace']);
const MENU_KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Enter: 'confirm', Space: 'confirm', Escape: 'esc', Backspace: 'back', Tab: 'deck', KeyM: 'map', KeyI: 'info',
  Backquote: 'rack', KeyR: 'restart', KeyN: 'win', KeyP: 'push' };
// standard-mapping pad buttons: A0 B1 X2 Y3 LB4 RB5 LT6 RT7 View8 Menu9, d-pad 12-15
const MENU_PAD = { 0: 'confirm', 1: 'back', 2: 'deck', 3: 'info', 8: 'map', 9: 'pause', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const DIR = ['up', 'down', 'left', 'right'];
const PAD_NAMES = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'View', 9: 'Menu', 10: 'LS', 11: 'RS', 12: 'D-pad ↑', 13: 'D-pad ↓', 14: 'D-pad ←', 15: 'D-pad →' };

/* a readable name for a binding */
export function bindName(b, kind) {
  if (b == null) return '';
  if (kind === 'pad') return PAD_NAMES[b] || 'Button ' + b;
  const m = { Space: 'Space', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'L-Shift', ShiftRight: 'R-Shift',
    ControlLeft: 'L-Ctrl', ControlRight: 'R-Ctrl', AltLeft: 'L-Alt', AltRight: 'R-Alt', Enter: 'Enter', WheelUp: 'Wheel up', WheelDown: 'Wheel down',
    Mouse0: 'Left click', Mouse1: 'Middle click', Mouse2: 'Right click', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5' };
  return m[b] || b.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ');
}

function loadBinds() {
  const b = JSON.parse(JSON.stringify(DEFAULT_BINDS));
  try { const s = JSON.parse(localStorage.getItem(BIND_KEY) || 'null');
    if (s) for (const a of Object.keys(b)) if (s[a]) { b[a].keys = (s[a].keys || []).slice(0, 2); b[a].pad = (s[a].pad || []).slice(0, 2); } } catch (e) {}
  return b;
}

export function createInput(target = window) {
  const held = [], pressed = [], released = [], menu = [], sys = [];
  let binds = loadBinds(), keyMap = new Map(), padMap = new Map(), capture = null, padPrev = {}, lastPad = null, listeners = [];
  function rebuild() {
    keyMap = new Map(); padMap = new Map();
    for (const [a, b] of Object.entries(binds)) { for (const k of b.keys) keyMap.set(k, a); for (const p of b.pad) padMap.set(p, a); }
    listeners.forEach(fn => fn());
  }
  rebuild();
  const saveBinds = () => { try { localStorage.setItem(BIND_KEY, JSON.stringify(binds)); } catch (e) {} };

  function down(code) {
    const a = keyMap.get(code);
    if (a) { pressed.push(a); if (DIR.includes(a) && !held.includes(a)) held.push(a); }
  }
  function up(code) { const a = keyMap.get(code); if (!a) return; released.push(a); const i = held.indexOf(a); if (i >= 0) held.splice(i, 1); }

  const typing = e => e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && e.code !== 'Escape';
  target.addEventListener('keydown', e => {
    if (capture) { e.preventDefault(); if (e.repeat) return; const c = capture; capture = null;
      if (e.code === 'Escape') return c.cb(null); if (c.kind === 'keys') return c.cb(e.code); capture = c; return; }
    if (typing(e)) return;
    const m = MENU_KEYS[e.code], a = keyMap.get(e.code);
    if (m || a) e.preventDefault();
    if (e.repeat) return;
    if (m) { menu.push(m); if (!DIR.includes(m) && m !== 'confirm' && m !== 'back') sys.push(m); }
    down(e.code);
  });
  target.addEventListener('keyup', e => up(e.code));
  // the mouse: buttons and the wheel count as keys while the pointer is on the stage
  const onStage = e => e.target && e.target.closest && e.target.closest('.stage') && !e.target.closest('.scr, .ovl, .draft');
  target.addEventListener('mousedown', e => {
    if (capture && capture.kind === 'keys' && e.target.closest && e.target.closest('.binds')) { e.preventDefault(); const c = capture; capture = null; return c.cb('Mouse' + e.button); }
    if (onStage(e) && !e.target.closest('button')) down('Mouse' + e.button);
  });
  target.addEventListener('mouseup', e => up('Mouse' + e.button));
  target.addEventListener('contextmenu', e => { if (onStage(e) && keyMap.has('Mouse2')) e.preventDefault(); });
  target.addEventListener('wheel', e => {
    if (capture && capture.kind === 'keys') { e.preventDefault(); const c = capture; capture = null; return c.cb(e.deltaY > 0 ? 'WheelDown' : 'WheelUp'); }
    if (!onStage(e)) return; const k = e.deltaY > 0 ? 'WheelDown' : 'WheelUp';
    if (keyMap.has(k)) { e.preventDefault(); pressed.push(keyMap.get(k)); }
  }, { passive: false });
  window.addEventListener('blur', () => { held.length = 0; released.push('guard', 'flask'); });

  function readPad() {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const p = pads.find(x => x.mapping === 'standard') || pads[0]; if (!p) return { s: {}, stick: {}, pad: null };
    const s = {}; p.buttons.forEach((b, i) => { s[i] = !!b && (b.pressed || b.value > .5); });
    const ax = p.axes[0] || 0, ay = p.axes[1] || 0;
    const st = Math.hypot(ax, ay) > T.deadzone ? (Math.abs(ax) > Math.abs(ay) ? (ax > 0 ? 'right' : 'left') : (ay > 0 ? 'down' : 'up')) : null;
    const stick = { up: st === 'up', down: st === 'down', left: st === 'left', right: st === 'right' };
    return { s, stick, pad: p };
  }
  function poll() {
    const { s, stick, pad } = readPad(); lastPad = pad;
    for (const k of Object.keys(s)) {
      const was = padPrev['b' + k], is = s[k], i = +k;
      if (is && !was) {
        if (capture && capture.kind === 'pad') { const c = capture; capture = null; c.cb(i); continue; }
        if (capture) continue;
        if (MENU_PAD[i]) menu.push(MENU_PAD[i]); if (MENU_PAD[i] === 'pause') sys.push('pause');
        if (MENU_PAD[i] === 'info' && !padMap.has(i)) sys.push('info');   // Y: card info in fights too, unless it's bound
        const a = padMap.get(i); if (a) pressed.push(a);
        // LB+RB together combines (in the draft they move the cursor one way and back, so the chord lands where it started)
        const lb = binds.prev.pad.find(x => x != null), rb = binds.next.pad.find(x => x != null);   // their first bound pad button
        if ((i === lb && s[rb]) || (i === rb && s[lb])) pressed.push('combine');
      } else if (!is && was) { const a = padMap.get(i); if (a) released.push(a); }
    }
    for (const d of DIR) {                             // the left stick always moves, in fights and menus
      if (stick[d] && !padPrev['s' + d]) { pressed.push(d); menu.push(d); } else if (!stick[d] && padPrev['s' + d]) released.push(d);
    }
    padPrev = Object.fromEntries([...Object.keys(s).map(k => ['b' + k, s[k]]), ...DIR.map(d => ['s' + d, stick[d]])]);
    const padHeld = DIR.filter(d => stick[d] || (binds[d].pad || []).some(i => s[i]));
    const out = { pressed: pressed.splice(0), released: released.splice(0), menu: menu.splice(0), sys: sys.splice(0), held: held.length ? held[held.length - 1] : padHeld[0] || null };
    out.dirPressed = out.pressed.filter(a => DIR.includes(a));
    return out;
  }
  /* a short rumble, on pads that support it */
  function rumble(strong, weak, ms) {
    if (!T.rumble || !lastPad || !lastPad.vibrationActuator) return;
    try { lastPad.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }); } catch (e) {}
  }

  /* bindings, for Settings > Controls. set() puts a key in an action's slot and takes it off any other action
     (returns that action's id, or 'reserved' when the key belongs to the system); clear() empties a slot */
  const controls = {
    get binds() { return binds; },
    set(action, kind, slot, value) {
      if (kind === 'keys' && RESERVED.has(value)) return 'reserved';
      let moved = null;
      for (const [a, b] of Object.entries(binds)) { const i = b[kind].indexOf(value); if (i >= 0 && !(a === action && i === slot)) { b[kind].splice(i, 1); moved = a; } }
      const list = binds[action][kind]; if (slot >= list.length) list.push(value); else list[slot] = value;
      binds[action][kind] = list.slice(0, 2); saveBinds(); rebuild(); return moved;
    },
    clear(action, kind, slot) { binds[action][kind].splice(slot, 1); saveBinds(); rebuild(); },
    reset() { binds = JSON.parse(JSON.stringify(DEFAULT_BINDS)); saveBinds(); rebuild(); },
    capture(kind, cb) { capture = { kind, cb }; },
    cancelCapture() { capture = null; },
    get capturing() { return !!capture; },
    onChange(fn) { listeners.push(fn); },
    name: bindName,
  };
  return { poll, rumble, controls };
}
