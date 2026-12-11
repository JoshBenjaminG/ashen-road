import { T } from './tuning.js';

export const TRACKS = { menu: 'assets/music/test-song.mp3' };

export function createMusic() {
  const els = {};
  let duck = 1, duckTo = 1;
  let cur = null, want = null, level = 0, blocked = false, snap = false, from = 0, rise = 0, riseMs = 0;
  const el = name => {
    if (!els[name]) { const a = new Audio(TRACKS[name]); a.loop = true; a.preload = 'auto'; a.volume = 0; els[name] = a; }
    return els[name];
  };
  const gain = () => (T.sound ? Math.min(1, T.music * T.volume * 2) : 0);
  const tryPlay = a => { const p = a.play(); if (p && p.catch) p.catch(() => { blocked = true; }); };
  function start(name) {
    const a = el(name), d = a.duration; a.currentTime = d > 0 ? from % d : from; if (gain() > 0) tryPlay(a);
  }
  const retry = () => { if (blocked && cur && els[cur]) { blocked = false; const p = els[cur].play(); if (p && p.catch) p.catch(() => { blocked = true; }); } };
  ['pointerdown', 'keydown'].forEach(k => window.addEventListener(k, retry, true));
  window.addEventListener('gamepadconnected', retry);

  return {
    play(name, o = {}) { if (TRACKS[name]) { if (want !== name) { snap = !!o.now; from = o.from || 0; rise = o.fadeMs || 0; } want = name; } },
    cut() { if (cur && els[cur]) els[cur].pause(); cur = want = null; level = 0; },
    stop() { want = null; },
    duck(k) { duckTo = Math.max(0, Math.min(1, k)); },
    get want() { return want; },
    get current() { return cur; },
    get blocked() { return blocked; },
    get level() { return level; },
    get state() { const a = cur && els[cur]; return a ? { name: cur, at: +a.currentTime.toFixed(2), volume: +a.volume.toFixed(2), paused: a.paused } : null; },
    update(dt) {
      const step = dt / Math.max(1, T.musicFade);
      if (cur !== want) {
        level = Math.max(0, level - step);
        if (level <= 0 || !cur) { if (cur && els[cur]) els[cur].pause(); cur = want; level = snap ? 1 : 0; snap = false; riseMs = rise; rise = 0; if (cur) start(cur); }
      } else if (cur && !blocked && !els[cur].paused) level = Math.min(1, level + (riseMs ? dt / riseMs : step));
      if (level >= 1) riseMs = 0;
      duck += (duckTo - duck) * (1 - Math.exp(-dt / 250));
      const a = cur && els[cur], g = gain() * duck;
      if (a) {
        if (g === 0 && !a.paused) a.pause();
        else if (g > 0 && a.paused && !blocked) tryPlay(a);
        a.volume = Math.max(0, Math.min(1, g * level));
      }
    },
  };
}
