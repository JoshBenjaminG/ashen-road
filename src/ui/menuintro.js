import { T } from '../tuning.js';

export function createMenuIntro({ night, fire, sfx }) {
  let el = null, t = 0, on = false, lit = 0, done = new Set();
  const marks = () => {
    const n = Math.max(1, T.introSconces | 0), light = Array.from({ length: n }, (_, i) => T.introDark + (i ? T.introGap1 + (i - 1) * T.introGap : 0));
    const title = light[n - 1] + T.introTitle, lock = title + T.introBlur;
    return { light, title, lock };
  };
  function at(name, fn) { if (!done.has(name)) { done.add(name); fn(); } }
  function finish() { on = false; if (el) { el.classList.remove('is-intro'); el.classList.add('ph-ready', 'ph-lock', 'ph-title'); } }

  return {
    start(menuEl) {
      el = menuEl; t = 0; on = true; lit = 0; done = new Set();
      el.classList.remove('ph-title', 'ph-lock', 'ph-ready', 'is-skip');
      night.reset(); fire.level(0);
      el.classList.add('is-intro');
    },
    get active() { return on; },
    get lit() { return on ? lit : Math.max(1, T.introSconces | 0); },
    get lockAt() { return marks().lock; },
    get time() { return on ? t : -1; },
    update(dt) {
      if (!on) return;
      if (!el || !el.isConnected) return finish();
      t += Math.max(0, dt);
      const m = marks();
      while (lit < m.light.length && t >= m.light[lit]) { night.light(lit); sfx.ignite?.(); lit++; }
      if (t >= m.title) at('title', () => el.classList.add('ph-title'));
      if (t >= m.lock) at('lock', () => { el.classList.add('ph-lock', 'ph-ready'); fire.ignite(46); finish(); });
    },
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
