/* Live tuning: every number the build uses, with a rack to change it while playing. Values are saved in this browser.
   T is the live table; other modules read T.<key> every frame, so a change takes effect at once. */
const KEY = 'ashenHD.tuning.v1';

export const GROUPS = [
  { h: 'Movement (Battle Network 6)', rows: [
    { k: 'moveOut', d: 50, min: 0, max: 200, step: 2, u: 'ms', hint: 'The hitbox stays on the old panel this long.' },
    { k: 'moveIn', d: 84, min: 0, max: 250, step: 2, u: 'ms', hint: 'Landing on the new panel.' },
    { k: 'moveEnd', d: 84, min: 0, max: 250, step: 2, u: 'ms', hint: 'Locked in place after landing.' },
    { k: 'deadzone', d: .45, min: .1, max: .9, step: .05, u: '', hint: 'Left stick deadzone.' },
  ]},
  { h: 'Camera', rows: [
    { k: 'camPitch', d: 24, min: 5, max: 60, step: 1, u: '°', hint: 'How far the camera looks down at the board.' },
    { k: 'camDist', d: 8.4, min: 5, max: 16, step: .1, u: '', hint: 'Distance from the board.' },
    { k: 'camFov', d: 30, min: 15, max: 60, step: 1, u: '°' },
    { k: 'camLift', d: .55, min: -1, max: 3, step: .05, u: '', hint: 'Aim above the board: lowers it in the frame and shows more sky.' },
    { k: 'camSway', d: .5, min: 0, max: 2, step: .1, u: '', hint: 'A slow drift, so the diorama breathes.' },
    { k: 'pushAmt', d: .3, min: 0, max: .6, step: .02, u: '', hint: 'How far a push-in closes on its target (P to test).' },
    { k: 'pushMs', d: 700, min: 200, max: 2000, step: 50, u: 'ms' },
    { k: 'shake', d: 1, min: 0, max: 3, step: .1, u: '×' },
  ]},
  { h: 'Light', rows: [
    { k: 'exposure', d: 1.15, min: .3, max: 3, step: .05, u: '' },
    { k: 'moon', d: 1.1, min: 0, max: 4, step: .05, u: '', hint: 'Cold moonlight from behind-left; casts the shadows.' },
    { k: 'sky', d: .55, min: 0, max: 2, step: .05, u: '', hint: 'Dusk sky fill.' },
    { k: 'brazier', d: 7, min: 0, max: 30, step: .5, u: '', hint: 'Brazier light.' },
    { k: 'flicker', d: .25, min: 0, max: 1, step: .05, u: '' },
    { k: 'spriteGlow', d: .45, min: 0, max: 1, step: .05, u: '', hint: 'How much the sprites hold their own colours in the dark.' },
  ]},
  { h: 'Post', rows: [
    { k: 'bloom', d: .75, min: 0, max: 3, step: .05, u: '' },
    { k: 'bloomThresh', d: .82, min: 0, max: 2, step: .02, u: '' },
    { k: 'dof', d: .85, min: 0, max: 1, step: .05, u: '', hint: 'Tilt-shift blur on the background and foreground.' },
    { k: 'dofRange', d: 4, min: .5, max: 10, step: .1, u: '', hint: 'Depth kept sharp around the board.' },
    { k: 'vignette', d: .45, min: 0, max: 1, step: .05, u: '' },
    { k: 'saturation', d: .92, min: 0, max: 1.6, step: .02, u: '' },
    { k: 'levels', d: 48, min: 8, max: 256, step: 4, u: '', hint: 'Colour levels per channel, with ordered dithering. 256 is off.' },
  ]},
  { h: 'Air', rows: [
    { k: 'embers', d: 140, min: 0, max: 500, step: 10, u: '' },
    { k: 'ash', d: 220, min: 0, max: 800, step: 10, u: '' },
    { k: 'wind', d: .35, min: -2, max: 2, step: .05, u: '' },
  ]},
];

export const DEF = Object.fromEntries(GROUPS.flatMap(g => g.rows.map(r => [r.k, r.d])));
export const T = { ...DEF };
try { Object.assign(T, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(T)); } catch (e) {} };

/* builds the rack into el: one slider per row, grouped, with Reset */
export function buildRack(el) {
  const fmt = (r, v) => (Math.abs(v) >= 100 || Number.isInteger(r.step) ? Math.round(v) : (+v).toFixed(2)) + (r.u ? ' ' + r.u : '');
  el.innerHTML = '';
  for (const g of GROUPS) {
    const det = document.createElement('details'); det.open = g.h === 'Camera' || g.h === 'Post';
    const sum = document.createElement('summary'); sum.textContent = g.h; det.append(sum);
    for (const r of g.rows) {
      const row = document.createElement('label'); row.className = 'rk';
      const name = document.createElement('span'); name.textContent = r.k; if (r.hint) row.title = r.hint;
      const val = document.createElement('output'); val.textContent = fmt(r, T[r.k]);
      const inp = document.createElement('input'); Object.assign(inp, { type: 'range', min: r.min, max: r.max, step: r.step, value: T[r.k] });
      inp.addEventListener('input', () => { T[r.k] = +inp.value; val.textContent = fmt(r, T[r.k]); save(); });
      row.append(name, val, inp); det.append(row);
    }
    el.append(det);
  }
  const reset = document.createElement('button'); reset.type = 'button'; reset.textContent = 'Reset all';
  reset.addEventListener('click', () => { Object.assign(T, DEF); save(); buildRack(el); });
  el.append(reset);
}
