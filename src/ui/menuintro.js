/* The main menu's opening, once per page load. The night road is dark but for the moon. Then the sconces light
   one by one, nearest first. Then the title shows, white and out of focus, too soft to read. Then it snaps sharp
   and catches fire, and the menu items snap in with it. Any key, click or pad button skips to the end.
   The timings are in the tuning rack (Main menu). The phases are classes on the menu element: is-intro while it
   plays, then ph-title, and at the snap ph-lock (sharp and burning) and ph-ready (the items are in). */
import { T } from '../tuning.js';

export function createMenuIntro({ night, fire, sfx }) {
  let el = null, t = 0, on = false, lit = 0, done = new Set();
  const marks = () => {
    // the first sconce, a long wait, then the rest come quicker
    const n = Math.max(1, T.introSconces | 0), light = Array.from({ length: n }, (_, i) => T.introDark + (i ? T.introGap1 + (i - 1) * T.introGap : 0));
    const title = light[n - 1] + T.introTitle, lock = title + T.introBlur;
    return { light, title, lock };
  };
  function at(name, fn) { if (!done.has(name)) { done.add(name); fn(); } }
  function finish() { on = false; if (el) { el.classList.remove('is-intro'); el.classList.add('ph-ready', 'ph-lock', 'ph-title'); } }

  return {
    /* begin on a freshly drawn menu element */
    start(menuEl) {
      el = menuEl; t = 0; on = true; lit = 0; done = new Set();
      el.classList.remove('ph-title', 'ph-lock', 'ph-ready', 'is-skip');
      night.reset(); fire.level(0);
      el.classList.add('is-intro');
    },
    get active() { return on; },
    /* how many sconces are lit: counting up through the opening, all of them otherwise (finished, skipped or never played) */
    get lit() { return on ? lit : Math.max(1, T.introSconces | 0); },
    /* when the title snaps, ms into the opening */
    get lockAt() { return marks().lock; },
    get time() { return on ? t : -1; },
    update(dt) {
      if (!on) return;
      if (!el || !el.isConnected) return finish();    // the menu went away mid-opening
      t += Math.max(0, dt);
      const m = marks();
      while (lit < m.light.length && t >= m.light[lit]) { night.light(lit); sfx.ignite?.(); lit++; }
      if (t >= m.title) at('title', () => el.classList.add('ph-title'));
      if (t >= m.lock) at('lock', () => { el.classList.add('ph-lock', 'ph-ready'); fire.ignite(46); finish(); });   // the items snap in with the title; the music carries the moment, no sound effect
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
