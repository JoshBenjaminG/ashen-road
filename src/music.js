/* Music: looping tracks that fade in and out. play(name) asks for a track and stop() for silence; update(dt) runs the
   fades, so a change of track fades the old one out first. Volume is T.music times the master Volume (T.volume, where
   .5 is normal), and nothing plays with Sound off. Browsers block audio until the first key or click on the page; if a
   track is blocked, it starts on that first press. */
import { T } from './tuning.js';

export const TRACKS = { menu: 'assets/music/test-song.mp3' };   // the menu's song is a test track for now

export function createMusic() {
  const els = {};
  let duck = 1, duckTo = 1;                          // a share of the volume, gliding (Settings open over the menu)
  let cur = null, want = null, level = 0, blocked = false, snap = false, from = 0, rise = 0, riseMs = 0;
  const el = name => {
    if (!els[name]) { const a = new Audio(TRACKS[name]); a.loop = true; a.preload = 'auto'; a.volume = 0; els[name] = a; }
    return els[name];
  };
  const gain = () => (T.sound ? Math.min(1, T.music * T.volume * 2) : 0);
  const tryPlay = a => { const p = a.play(); if (p && p.catch) p.catch(() => { blocked = true; }); };
  function start(name) {                             // silent: don't even decode it
    const a = el(name), d = a.duration; a.currentTime = d > 0 ? from % d : from; if (gain() > 0) tryPlay(a);
  }
  const retry = () => { if (blocked && cur && els[cur]) { blocked = false; const p = els[cur].play(); if (p && p.catch) p.catch(() => { blocked = true; }); } };
  ['pointerdown', 'keydown'].forEach(k => window.addEventListener(k, retry, true));
  window.addEventListener('gamepadconnected', retry);

  return {
    /* o.now: start at full volume, no fade in. o.from: seconds into the track to start at. o.fadeMs: this start's
       fade in, in place of T.musicFade (the menu's opening rises over exactly the time left until the title's snap) */
    play(name, o = {}) { if (TRACKS[name]) { if (want !== name) { snap = !!o.now; from = o.from || 0; rise = o.fadeMs || 0; } want = name; } },
    /* silence at once, no fade (replaying the menu's opening) */
    cut() { if (cur && els[cur]) els[cur].pause(); cur = want = null; level = 0; },
    stop() { want = null; },
    /* play at this share of the volume for now, gliding there (1: as normal) */
    duck(k) { duckTo = Math.max(0, Math.min(1, k)); },
    get want() { return want; },
    get current() { return cur; },
    get blocked() { return blocked; },
    get level() { return level; },
    /* what's playing: for tests and the curious */
    get state() { const a = cur && els[cur]; return a ? { name: cur, at: +a.currentTime.toFixed(2), volume: +a.volume.toFixed(2), paused: a.paused } : null; },
    update(dt) {
      const step = dt / Math.max(1, T.musicFade);
      if (cur !== want) {                              // fade the old track out, then start the new one
        level = Math.max(0, level - step);
        if (level <= 0 || !cur) { if (cur && els[cur]) els[cur].pause(); cur = want; level = snap ? 1 : 0; snap = false; riseMs = rise; rise = 0; if (cur) start(cur); }
      } else if (cur && !blocked && !els[cur].paused) level = Math.min(1, level + (riseMs ? dt / riseMs : step));   // fade in from when it really starts
      if (level >= 1) riseMs = 0;
      duck += (duckTo - duck) * (1 - Math.exp(-dt / 250));
      const a = cur && els[cur], g = gain() * duck;
      if (a) {
        if (g === 0 && !a.paused) a.pause();                       // Sound off or Music at 0: stop decoding
        else if (g > 0 && a.paused && !blocked) tryPlay(a);
        a.volume = Math.max(0, Math.min(1, g * level));
      }
    },
  };
}
