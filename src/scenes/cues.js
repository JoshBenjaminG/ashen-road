/* When scenes play. The game calls cue(trigger, arg, then) at its trigger points (run.js and main.js; the list is TRIGGERS
   in script.js). Every scene on that trigger whose argument matches and whose conditions pass is queued, and then() runs
   after the last one ends; with nothing to play, then() runs at once. pump() starts the next queued scene when the screen
   is clear (no wipe, no menu opening). A fight is paused while a scene plays.
   The scenes come from content/scenes.js, or from the Director's draft (saved in this browser) once you've edited them.
   What has played (for once and once per run) and the flags scenes set are saved in this browser too. */
import { T } from '../tuning.js';
import { parse, write, fileText } from './script.js';

const DRAFT_KEY = 'ashenHD.scenes.draft.v1', SEEN_KEY = 'ashenHD.scenes.seen.v1';
const load = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const store = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

export function createCues({ player, CAST, SCRIPT, ctx = () => ({}), onStart = () => {} }) {
  let book = null, seen = null;
  function readBook() {
    const d = load(DRAFT_KEY), cast = (d && d.cast) || CAST, r = parse(d ? d.script : SCRIPT, cast);
    book = { cast, scenes: r.scenes, problems: r.problems, draft: !!d };
  }
  const readSeen = () => { const s = load(SEEN_KEY) || {}; seen = { once: s.once || {}, flags: s.flags || {}, run: s.run || { id: null, played: [] } }; };
  readBook(); readSeen();
  const saveSeen = () => store(SEEN_KEY, seen);

  function passes(sc, c) {
    for (const w of sc.when || []) {
      if (w.k === 'once' && seen.once[sc.id]) return false;
      if (w.k === 'oncePerRun' && c.runId && seen.run.id === c.runId && seen.run.played.includes(sc.id)) return false;
      if (w.k === 'firstRun' && (c.runsFinished || 0) > 0) return false;
      if (w.k === 'asc' && (c.asc || 0) < w.n) return false;
      if (w.k === 'flag' && !seen.flags[w.name]) return false;
      if (w.k === 'noFlag' && seen.flags[w.name]) return false;
      if (w.k === 'chance' && Math.random() * 100 >= w.p) return false;
    }
    return true;
  }
  const matches = (sc, on, arg) => sc.on === on && (!sc.arg || sc.arg === 'any' || arg == null || String(sc.arg) === String(arg));
  function mark(sc) {
    const c = ctx(); seen.once[sc.id] = true;
    if (c.runId) { if (seen.run.id !== c.runId) seen.run = { id: c.runId, played: [] }; if (!seen.run.played.includes(sc.id)) seen.run.played.push(sc.id); }
    saveSeen();
  }

  const queue = [];
  let fired = new Set();                               // low_hp scenes already cued this fight
  function cue(on, arg, then) {
    if (!T.scenesOn || !on) { if (then) then(); return false; }
    const c = ctx(), list = book.scenes.filter(sc => matches(sc, on, arg) && passes(sc, c));
    if (!list.length) { if (then) then(); return false; }
    list.forEach((sc, k) => queue.push({ sc, then: k === list.length - 1 ? then : null, real: true }));
    return true;
  }
  function pump(clear) {
    if (player.active || !queue.length || !clear) return;
    const q = queue.shift();
    if (q.real) mark(q.sc);
    onStart(q.sc);
    player.play(q.sc, book.cast, { from: q.from, onFlag: q.real ? (name, on) => { if (on) seen.flags[name] = true; else delete seen.flags[name]; saveSeen(); } : null,
      onEnd: () => { if (q.then) q.then(); } });
  }

  return {
    cue, pump,
    get pending() { return queue.length > 0; },
    get busy() { return player.active || queue.length > 0; },
    get book() { return book; },
    get seen() { return seen; },
    /* fights: fight_start when one begins; low_hp as Kit's HP falls */
    fightStart(enemyId) { fired = new Set(); cue('fight_start', enemyId); },
    fightTick(f, enemyId) {
      if (!T.scenesOn || !f || f.over || player.active || queue.length) return;
      const pct = f.P.hp / Math.max(1, f.P.max) * 100, c = ctx();
      for (const sc of book.scenes) if (sc.on === 'low_hp' && !fired.has(sc.id) && pct < +sc.arg) {
        fired.add(sc.id); if (passes(sc, c)) queue.push({ sc, then: null, real: true });
      }
    },
    /* the Director: play any scene now, from any beat, without marking it played or setting flags */
    preview(sc, from = 0) { queue.length = 0; player.stop(); queue.push({ sc, from, then: null, real: false }); },
    /* the Director's edits: saved as a draft in this browser, and used by the game at once */
    setBook(cast, scenes) {                           // the same as content/scenes.js: no draft
      const script = write(scenes, cast), same = script === write(parse(SCRIPT, CAST).scenes, CAST) && JSON.stringify(cast) === JSON.stringify(CAST);
      store(DRAFT_KEY, same ? null : { cast, script, at: Date.now() }); readBook();
    },
    discardDraft() { store(DRAFT_KEY, null); readBook(); },
    resetSeen() { store(SEEN_KEY, null); readSeen(); },
    original: () => ({ cast: CAST, script: SCRIPT }),
    fileText: () => fileText(book.cast, book.scenes),
    scriptText: () => write(book.scenes, book.cast),
  };
}
