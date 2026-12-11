import { T } from './tuning.js';
import { musicOut, loadSong, songBuf, dropSong } from './audio.js';

const fr = (a, b) => [a / 48000, b / 48000];
export const TRACKS = {
  menu: { url: 'assets/music/ashen-road.mp3', loop: fr(821104, 5352600), vol: 'volMenu' },
  map: { url: 'assets/music/a-road-without-end.mp3', loop: fr(617675, 4333804), vol: 'volMap' },
  camp: { url: 'assets/music/stay-a-little-longer.mp3', loop: fr(417918, 3683468), vol: 'volCamp' },
  pedlar: { url: 'assets/music/the-ash-pedlar.mp3', loop: fr(433037, 3910773), vol: 'volPedlar' },
  event: { url: 'assets/music/beneath-the-water.mp3', loop: fr(686081, 4812648), vol: 'volEvent' },
  neon: { url: 'assets/music/neon-requiem.mp3', loop: fr(275910, 3606995), vol: 'volNeon' },
  elite: { url: 'assets/music/against-the-odds.mp3', loop: fr(233694, 3424397), vol: 'volElite' },
  battle: { url: 'assets/music/before-you-were-born.mp3', loop: () => [T.battleLoopStart, T.battleLoopEnd], vol: 'volBattle' },
};
const KEEP = 3;

export function createMusic() {
  let voices = [], cur = null, want = null, duck = 1, duckTo = 1;
  const recent = [];
  const span = (name, buf) => { const t = TRACKS[name], l = typeof t.loop === 'function' ? t.loop() : t.loop;
    const e = Math.min(l[1], buf.duration), s = Math.max(0, Math.min(l[0], e - .5)); return [s, e]; };
  const gain = v => (T.sound ? Math.min(1, T.music * T.volume * 2) : 0) * (T[TRACKS[v.name].vol] ?? 1) * duck * v.level;
  function use(name) {
    const i = recent.indexOf(name); if (i >= 0) recent.splice(i, 1); recent.unshift(name);
    loadSong(TRACKS[name].url);
    for (const n of recent.splice(KEEP)) if (!voices.some(v => v.name === n)) dropSong(TRACKS[n].url);
  }
  function voice(name, from, mode, rise) {
    use(name);
    const v = { name, from, mode, rise, level: rise > 0 ? 0 : 1, out: 0, src: null, g: null, at: 0 };
    voices.push(v); return v;
  }
  function fadeOut(v, ms) { if (!v) return; if (!v.src) { kill(v); return; } v.out = Math.max(1, ms); }
  function kill(v) { if (v.src) { try { v.src.stop(); } catch (e) {} v.src.disconnect(); v.g.disconnect(); } voices = voices.filter(x => x !== v); if (cur === v) cur = null; }
  function begin(v, o) {
    const buf = songBuf(TRACKS[v.name].url), [s, e] = span(v.name, buf), src = o.ac.createBufferSource(), g = o.ac.createGain();
    src.buffer = buf; src.loop = v.mode === 'loop'; src.loopStart = s; src.loopEnd = e;
    g.gain.value = gain(v); src.connect(g); g.connect(o.out);
    src.onended = () => { if (v.src === src) kill(v); };
    v.src = src; v.g = g; v.at = o.ac.currentTime;
    src.start(o.ac.currentTime, Math.min(v.from, buf.duration - .01));
  }
  const pos = v => {
    const o = musicOut(); if (!v || !v.src || !o) return null;
    let p = v.from + o.ac.currentTime - v.at;
    if (v.mode === 'loop') { const s = v.src.loopStart, e = v.src.loopEnd; if (p > e) p = s + (p - s) % (e - s); }
    return +p.toFixed(3);
  };
  return {
    play(name, o = {}) {
      if (!TRACKS[name] || want === name) return;
      want = name;
      if (cur && cur.name === name && cur.mode === 'loop' && !cur.out) return;
      fadeOut(cur, o.out ?? T.musicFade);
      cur = voice(name, o.from || 0, 'loop', o.now ? 0 : o.fadeMs || 0);
    },
    outro(ms = T.outroFade) {
      want = null;
      if (!cur || cur.mode !== 'loop') return;
      if (!cur.src) { kill(cur); return; }
      const [, e] = span(cur.name, cur.src.buffer), next = voice(cur.name, e, 'outro', 0);
      fadeOut(cur, ms); cur = next;
    },
    seek(t) {
      if (!cur || cur.mode !== 'loop' || !cur.src) return;
      const next = voice(cur.name, Math.max(0, t), 'loop', 0); fadeOut(cur, 30); cur = next;
    },
    stop(ms) { want = null; fadeOut(cur, ms ?? T.musicFade); cur = null; },
    cut() { for (const v of [...voices]) kill(v); cur = want = null; },
    duck(k) { duckTo = Math.max(0, Math.min(1, k)); },
    get want() { return want; },
    get current() { return cur ? cur.name : null; },
    get mode() { return cur ? cur.mode : null; },
    get at() { return pos(cur); },
    get blocked() { const o = musicOut(); return !o || o.ac.state !== 'running'; },
    get level() { return cur ? cur.level : 0; },
    get state() { return cur ? { name: cur.name, mode: cur.mode, at: pos(cur), level: +cur.level.toFixed(2), voices: voices.length } : null; },
    update(dt) {
      duck += (duckTo - duck) * (1 - Math.exp(-dt / 250));
      const o = musicOut();
      for (const v of [...voices]) {
        if (v.out) { v.level -= dt / v.out; if (v.level <= 0) { kill(v); continue; } }
        else if (v.level < 1) v.level = Math.min(1, v.level + (v.rise ? dt / v.rise : 1));
        if (!o) continue;
        if (!v.src) { if (v.out) { kill(v); continue; } if (songBuf(TRACKS[v.name].url)) begin(v, o); else { loadSong(TRACKS[v.name].url); continue; } }
        if (v.mode === 'loop') { const [s, e] = span(v.name, v.src.buffer); v.src.loopStart = s; v.src.loopEnd = e; }
        v.g.gain.setTargetAtTime(gain(v), o.ac.currentTime, .03);
      }
    },
  };
}
