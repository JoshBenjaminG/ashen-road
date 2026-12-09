/* Battle Network 6 movement, as rules with no drawing (so it can be tested headless).
   A step starts on the frame the direction is pressed. The hitbox stays on the old panel for moveOut, then moves;
   the fighter lands for moveIn, then stands locked for moveEnd. No other action can start during a step. A direction
   tapped during a step is dropped, not buffered; a direction still held when the lock ends starts the next step at once.
   Walking into an edge (or a blocked panel) is a bump: no step, a little shove. */
import { T } from '../tuning.js';

export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export function createMover(c, r, cols, canEnter = () => true) {   // canEnter(c, r): false for holes and occupied panels
  const m = { c, r, mv: null, bump: 0, bumpDir: [0, 0], phase: 'idle', events: [] };

  function start(dir) {
    const [dc, dr] = DIRS[dir], nc = m.c + dc, nr = m.r + dr;
    if (nc < cols[0] || nc > cols[1] || nr < 0 || nr > 2 || !canEnter(nc, nr)) {
      m.bump = 120; m.bumpDir = [dc, dr]; m.events.push({ k: 'bump', dir }); return false;
    }
    m.mv = { from: [m.c, m.r], to: [nc, nr], t: 0, dir, moved: false };
    m.events.push({ k: 'step', dir });
    return true;
  }

  /* pressed: directions pressed this tick (in order); held: the direction held now, or null */
  function update(dt, pressed, held) {
    m.bump = Math.max(0, m.bump - dt);
    if (m.mv) {
      const v = m.mv; v.t += dt;
      if (!v.moved && v.t >= T.moveOut) {
        if (!canEnter(v.to[0], v.to[1])) {           // the panel broke (or was taken) mid-step: a bump instead
          m.mv = null; m.bump = 120; m.bumpDir = DIRS[v.dir]; m.events.push({ k: 'bump', dir: v.dir }); m.phase = 'idle'; return m;
        }
        v.moved = true; m.c = v.to[0]; m.r = v.to[1]; m.events.push({ k: 'land', c: m.c, r: m.r, from: v.from });
      }
      if (v.t >= T.moveOut + T.moveIn + T.moveEnd) {
        m.mv = null;
        if (held) start(held);                       // a held direction steps again the moment the lock ends
      }
    } else if (pressed.length) start(pressed[0]);   // taps during a step were dropped above
    m.phase = !m.mv ? 'idle' : !m.mv.moved ? 'out' : m.mv.t < T.moveOut + T.moveIn ? 'in' : 'end';
    return m;
  }
  m.update = update; m.start = start;
  m.busy = () => !!m.mv;
  m.place = (c, r) => { m.c = c; m.r = r; m.mv = null; m.phase = 'idle'; };   // teleports (blink strike, a card's step)
  return m;
}
