/* The main menu's opening, once per page load. The night road is dark but for the moon. Then the sconces light
   one by one, nearest first. Then the title shows, white and out of focus, too soft to read. Then it snaps sharp,
   catches fire, and the menu items rise in. Any key, click or pad button skips to the end.
   The timings are in the tuning rack (Main menu). The phases are classes on the menu element: is-intro while it
   plays, then ph-title, ph-lock (sharp and burning) and ph-ready (the items are in). */
import { T } from '../tuning.js';

export function createMenuIntro({ night, fire, sfx }) {
  let el = null, t = 0, on = false, lit = 0, done = new Set();
  const marks = () => {
    const n = Math.max(1, T.introSconces | 0), light = Array.from({ length: n }, (_, i) => T.introDark + i * T.introGap);
    const title = light[n - 1] + T.introTitle, lock = title + T.introBlur, ready = lock + T.introItems;
    return { light, title, lock, ready };
  };
  function at(name, fn) { if (!done.has(name)) { done.add(name); fn(); } }
  function finish() { on = false; if (el) { el.classList.remove('is-intro'); el.classList.add('ph-ready', 'ph-lock', 'ph-title'); } }

  return {
    /* begin on a freshly drawn menu element */
    start(menuEl) {
      el = menuEl; t = 0; on = true; lit = 0; done = new Set();
      night.reset(); fire.level(0);
      el.classList.add('is-intro');
    },
    get active() { return on; },
    get time() { return on ? t : -1; },
    update(dt) {
      if (!on) return;
      if (!el || !el.isConnected) return finish();    // the menu went away mid-opening
      t += Math.max(0, dt);
      const m = marks();
      while (lit < m.light.length && t >= m.light[lit]) { night.light(lit); sfx.ignite?.(); lit++; }
      if (t >= m.title) at('title', () => el.classList.add('ph-title'));
      if (t >= m.lock) at('lock', () => { el.classList.add('ph-lock'); fire.ignite(46); sfx.titleLock?.(); });
      if (t >= m.ready) at('ready', () => { el.classList.add('ph-ready'); finish(); });
    },
    /* jump to the end: everything lit, the title burning, the items in */
    skip() {
      if (!on) return;
      const n = Math.max(1, T.introSconces | 0);
      for (let i = lit; i < n; i++) night.light(i, true);
      lit = n;
      if (!done.has('lock')) fire.ignite(16);
      done = new Set(['title', 'lock', 'ready']);
      if (el) el.classList.add('is-skip');
      finish();
    },
  };
}
