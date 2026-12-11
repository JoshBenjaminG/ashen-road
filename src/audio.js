/* Sound effects, synthesised: short tones and filtered noise; plus a few recorded clips (CLIPS, in assets/sfx/), loaded
   once the audio context starts. The audio context starts on the first key or click. */
import { T } from './tuning.js';
import { RETRO, CARD, FOLEY } from './sfxbank.js';

let ac = null, master = null;
function ctx() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.connect(ac.destination); } catch (e) { return null; } }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
['keydown', 'pointerdown'].forEach(k => window.addEventListener(k, () => { ctx(); loadClips(); loadRetro(); loadBank(CARD, 'assets/sfx/card/'); loadBank(FOLEY, 'assets/sfx/card_foley/'); }, { once: true }));

// ---- recorded clips ----------------------------------------------------------------------------------------------
export const CLIPS = { rewind: 'assets/sfx/rewind.mp3', fire: 'assets/sfx/fire.mp3', rain: 'assets/sfx/rain.mp3' };   // rain: the rainy stages' weather, looped (crossfaded end into start)   // the tape rewinding after a fall; the menu's fires crackling (a minute, looped seamlessly)
const clips = {};
function loadClips() {
  const a = ctx(); if (!a) return;
  for (const [k, url] of Object.entries(CLIPS)) if (!clips[k]) clips[k] = fetch(url).then(r => r.arrayBuffer()).then(b => a.decodeAudioData(b)).then(buf => (clips[k] = buf)).catch(() => (clips[k] = null));
}
/* a clip looping for as long as it's wanted, at a level that glides: set(level) 0..1 (times vol and the master volume),
   update(dt) each frame. It starts when it's first wanted (and loaded), and stops once it has faded to nothing. The
   loop skips a few ms at each end, where an mp3 pads, so it runs seamlessly */
export function createLoop(name, glideMs = 700) {
  let src = null, g = null, level = 0, want = 0;
  return {
    set(l) { want = Math.max(0, l); },
    get level() { return level; },
    update(dt, vol = 1) {
      const a = ac; if (!a) return;
      level += (want - level) * Math.min(1, dt / glideMs * 3);
      if (Math.abs(want - level) < .002) level = want;
      const buf = clips[name];
      if (level > 0 && !src && buf && buf.duration) {
        src = a.createBufferSource(); g = a.createGain(); src.buffer = buf; src.loop = true;
        src.loopStart = .03; src.loopEnd = buf.duration - .03; g.gain.value = 0; src.connect(g); g.connect(master); src.start(a.currentTime, .03);
      }
      if (!src) return;
      g.gain.setTargetAtTime(T.sound ? level * vol * T.volume : 0, a.currentTime, .05);
      if (level === 0 && want === 0) { try { src.stop(a.currentTime + .2); } catch (e) {} src = g = null; }
    },
  };
}
// ---- the retro pack (assets/sfx/retro/; src/sfxbank.js lists it): one-shots, a random variant each time ------------
const retroBuf = {}, lastVariant = {};
function loadBank(bank, base) {
  const a = ctx(); if (!a) return;
  for (const files of Object.values(bank)) for (const f of files) { const key = base + f; if (key in retroBuf) continue;
    retroBuf[key] = undefined;
    fetch(key + '.wav').then(r => r.arrayBuffer()).then(b => a.decodeAudioData(b)).then(buf => (retroBuf[key] = buf)).catch(() => (retroBuf[key] = null));
  }
}
function loadRetro() { loadBank(RETRO, 'assets/sfx/retro/'); }
/* play one of an event's variants (never the same one twice running) at gain; false if none has loaded yet */
function playBank(bank, base, event, gain) {
  const files = bank[event]; if (!files || !files.length) return false;
  const a = ctx(); if (!a) return false; if (!T.sound) return true;
  const ready = files.filter(f => retroBuf[base + f]); if (!ready.length) { loadBank(bank, base); return false; }
  const pool = ready.length > 1 ? ready.filter(f => f !== lastVariant[base + event]) : ready, f = pool[Math.random() * pool.length | 0];
  lastVariant[base + event] = f;
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = retroBuf[base + f]; g.gain.value = gain;
  s.connect(g); g.connect(master); s.start(); return true;
}
/* the retro pack, at vol times its level (T.retroVol) and the master volume. Returns false if the event has no sounds or
   none has loaded yet (so a caller can fall back) */
export function retro(event, vol = 1) { return playBank(RETRO, 'assets/sfx/retro/', event, vol * T.retroVol * T.volume); }
/* the card-handling sounds, very quiet: vol times cardVol and the master volume */
export function cardSfx(event, vol = 1) {
  const g = vol * T.cardVol * T.volume;
  if (T.cardFoley && FOLEY[event]) return FOLEY[event].length ? playBank(FOLEY, 'assets/sfx/card_foley/', event, g * T.cardFoleyVol) || playBank(CARD, 'assets/sfx/card/', event, g) : true;   // the recorded Foley in the draft
  return playBank(CARD, 'assets/sfx/card/', event, g);
}
export const hasRetro = event => !!(RETRO[event] && RETRO[event].length);

/* play a clip stretched (sped up or slowed, pitch with it, like tape) to last about ms; vol on top of the master volume.
   Returns { stop() } (a quick fade), or null if it isn't loaded yet or sound is off */
export function playClip(name, ms, vol = 1) {
  const a = ctx(), buf = clips[name]; if (!a || !T.sound || !buf || !buf.duration) return null;
  const rate = Math.max(.6, Math.min(2.5, buf.duration * 1000 / Math.max(1, ms))), t = a.currentTime, end = t + ms / 1000;
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = buf; s.playbackRate.value = rate;
  const v = vol * T.volume; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, Math.max(t, end - .12)); g.gain.linearRampToValueAtTime(.0001, end);
  s.connect(g); g.connect(master); s.start(t); s.stop(end + .05);
  return { stop() { try { const n = a.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(.0001, n + .08); s.stop(n + .1); } catch (e) {} } };
}

function tone(f, dur, type = 'square', vol = .05, bend = 1, delay = 0) {
  const a = ctx(); if (!a || !T.sound) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f * bend), t + dur);
  g.gain.setValueAtTime(vol * T.volume * 2, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
}
function noise(dur, vol = .08, freq = 1200, delay = 0) {
  const a = ctx(); if (!a || !T.sound) return;
  const t = a.currentTime + delay, n = Math.max(1, a.sampleRate * dur | 0), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol * T.volume * 2;
  s.connect(f); f.connect(g); g.connect(master); s.start(t);
}

export const SFX = {
  step: () => tone(520, .03, 'square', .02, .8),
  bump: () => tone(110, .07, 'square', .04, .7),
  use: () => noise(.06, .05, 2400),
  hit: () => { noise(.09, .12, 900); tone(160, .09, 'square', .05, .5); },
  crit: () => { noise(.12, .14, 700); tone(220, .14, 'sawtooth', .06, .45); },
  whiff: () => noise(.05, .03, 3200),
  warn: () => tone(900, .05, 'square', .025),
  land: () => noise(.1, .06, 500),
  deflect: () => { tone(1480, .12, 'triangle', .07, 1.1); tone(2210, .1, 'square', .03, 1.05); noise(.05, .06, 4000); },
  guard: () => { tone(180, .07, 'square', .06, .7); noise(.05, .05, 1500); },
  hurt: () => { tone(240, .22, 'sawtooth', .07, .45); noise(.12, .1, 900); },
  burn: () => tone(200, .06, 'sawtooth', .04, .6),
  break: () => { tone(330, .25, 'sawtooth', .06, .35); tone(210, .4, 'square', .05, .5); noise(.3, .15, 700); },
  pbreak: () => { tone(260, .3, 'sawtooth', .06, .3); noise(.25, .12, 500); },
  died: () => { tone(98, 2.2, 'sine', .07, .7); tone(147, 1.8, 'triangle', .03, .7, .05); noise(.6, .05, 300); },
  shot: () => { noise(.05, .09, 2600); tone(520, .06, 'square', .03, .4); },
  wave: () => { noise(.1, .06, 420); tone(110, .1, 'triangle', .04, .7); },
  steal: () => { tone(392, .08, 'square', .035, 1.3); tone(587, .12, 'square', .03, 1.2, .07); },
  rewind: () => { tone(1400, .22, 'sawtooth', .018, .45); tone(1900, .18, 'square', .01, .5, .04); noise(.24, .03, 5000); },
  ko: () => { tone(140, .5, 'sawtooth', .07, .3); noise(.5, .15, 400); },
  dodge: () => noise(.09, .05, 2000),
  raise: () => tone(700, .03, 'square', .02, 1.2),
  fail: () => tone(95, .12, 'sawtooth', .05, .9),
  select: () => tone(1100, .025, 'square', .02),
  drink: () => { tone(300, .12, 'sine', .05, 1.4); tone(400, .12, 'sine', .045, 1.3, .1); },
  heal: () => { tone(660, .08, 'triangle', .06, 1.3); tone(990, .1, 'triangle', .05, 1.2, .07); },
  focus: () => tone(440, .4, 'triangle', .04, 2),
  fizzle: () => tone(500, .15, 'triangle', .04, .5),
  open: () => { tone(330, .15, 'triangle', .05, 1.5); tone(495, .2, 'triangle', .04, 1.4, .08); },
  go: () => { tone(392, .1, 'square', .04); tone(587, .16, 'square', .04, 1, .09); },
  fuse: () => { tone(880, .1, 'triangle', .06, 1.5); noise(.08, .06, 3000); },
  spell: () => { tone(523, .12, 'triangle', .05, 1.5); tone(784, .16, 'triangle', .045, 1.4, .08); tone(1047, .2, 'sine', .03, 1.2, .16); },   // a spell cast in the draft
  blink: () => tone(1200, .08, 'sine', .04, .4),
  lob: () => tone(300, .3, 'triangle', .03, 2.2),
  boom: () => { noise(.25, .14, 500); tone(90, .25, 'sawtooth', .05, .5); },
  open2: () => tone(1320, .05, 'square', .05, 1.2),
  phase: () => { tone(110, .6, 'sawtooth', .06, 1.5); noise(.5, .1, 300); },
  ignite: () => { const v = T.sconceVol; noise(.45, .1 * v, 420); noise(.18, .05 * v, 1800, .02); tone(68, .5, 'sine', .07 * v, .7); },          // a sconce catching
  talk: (f = 560) => tone(f * (.94 + Math.random() * .12), .03, 'square', .012, .92),                          // a cutscene's words typing out
};
