import { fileURLToPath } from 'node:url';
import { fork } from 'node:child_process';
import { writeFileSync, appendFileSync, readFileSync, existsSync, unlinkSync } from 'node:fs';

const mem = {};
globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { if (!/ptlog/i.test(k)) mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };

const args = Object.fromEntries(process.argv.slice(2).map(a => { const [k, v] = a.replace(/^--/, '').split('='); return [k, v ?? '1']; }));
const RUNS = +(args.runs || 100), SEED = +(args.seed || 1), WORKERS = +(args.workers || 1), OUT = args.out || 'qa/balance_runs.jsonl';
const PRESETS = { sharp: { react: 250, sigma: 50, slip: .05, miss: .03, blink: .9 }, average: { react: 330, sigma: 80, slip: .12, miss: .18, blink: .6 }, new: { react: 420, sigma: 110, slip: .2, miss: .32, blink: .25 } };
const SKILL = { ...PRESETS[args.skill || 'average'] };
for (const k of Object.keys(SKILL)) if (args[k] != null) SKILL[k] = +args[k];
const PICK = args.pick || 'random';

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let rng = mulberry(SEED);
Math.random = () => rng();
const gauss = () => { const u = 1 - rng(), v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

if (WORKERS > 1 && !args.child) {
  const per = Math.ceil(RUNS / WORKERS), parts = [];
  if (existsSync(OUT)) unlinkSync(OUT);
  const t0 = Date.now();
  await Promise.all(Array.from({ length: WORKERS }, (_, w) => new Promise((res, rej) => {
    const n = Math.min(per, RUNS - w * per); if (n <= 0) return res();
    const part = `${OUT}.part${w}`; parts.push(part);
    const extra = Object.entries(args).filter(([k]) => !['runs', 'seed', 'workers', 'out'].includes(k)).map(([k, v]) => `--${k}=${v}`);
    const ch = fork(fileURLToPath(import.meta.url), [`--runs=${n}`, `--seed=${SEED * 1000 + w * 7919 + 1}`, `--out=${part}`, '--child', ...extra], { stdio: 'inherit' });
    ch.on('exit', code => (code ? rej(new Error('worker ' + w + ' failed')) : res()));
  })));
  for (const p of parts) { appendFileSync(OUT, readFileSync(p)); unlinkSync(p); }
  console.log(`${RUNS} runs in ${((Date.now() - t0) / 1000).toFixed(1)} s, written to ${OUT}`);
  process.exit(0);
}

const { T } = await import('../src/tuning.js');
const { createFight } = await import('../src/combat/fight.js');
const { createRunner } = await import('../src/run/run.js');
const C = await import('../content/cards.js'), EN = await import('../content/enemies.js'), V = await import('../content/events.js'), K = await import('../content/kit.js'), A = await import('../content/acts.js');
const { CARDS, RELICS } = C, { ENEMIES } = EN;
T.pt02 = 1; T.turnBanner = 0; T.clashOn = 0; T.wipeMs = 0;
for (const [k, v] of Object.entries(args)) if (k.startsWith('T.')) T[k.slice(2)] = +v;
const content = { CARDS, RELICS, EVENTS: V.EVENTS, SITES: V.SITES, ENEMIES, ENCOUNTERS: EN.ENCOUNTERS, KIT: K.KIT, STARTER: K.STARTER, PT_STARTER: K.PT_STARTER, PT_KITS: K.PT_KITS,
  PT_BASIC: K.PT_BASIC, PT_FIRE: K.PT_FIRE, PT_NEEDS_FIRE: K.PT_NEEDS_FIRE, PT_MULTI: K.PT_MULTI, BONUS_POOL: C.BONUS_POOL, ATTRIBUTES: K.ATTRIBUTES, attrMods: K.attrMods, ACTS: A.ACTS };

const DT = 1000 / 60, MAX_MS = 240000;
const defOf = cp => { if (!cp) return null; const c = CARDS[cp.id]; return c ? (cp.up && c.up ? { ...c, ...c.up } : c) : null; };
const keyOf = cp => cp.id + (cp.up ? '+' : '');
const POWER_V = { pt_strength: 150, pt_close_quarters: 140, pt_everything_burns: 130, pt_juggernaut: 90, pt_funeral_rites: 60 };
const SKILL_V = { pt_brace: 45, pt_heavy_guard: 50, pt_sidestep: 25, pt_backflip: 30, pt_riposte: 50, pt_double_tap: 70, pt_echo: 60, pt_checkmate: 120, pt_panel_steal: 30,
  pt_grass_seed: 30, pt_black_bomb: 70, pt_rock_cube: 40, pt_second_wind: 30, pt_burning_pact: 35 };
const SPELL_V = { pt_quick_study: 55, pt_seek: 60, pt_sacrifice: 40, pt_blood_offering: 45, pt_battle_trance: 50 };
const EASE = { row: 1, wave: 1, crack: .9, ahead2: .7, column: .75, ahead1: .5, lob3: .6, lob2: .65, back: .6 };
function value(c) {
  if (!c) return 0;
  if (c.type === 'curse') return -100;
  if (c.type === 'power') return POWER_V[c.id] || 80;
  if (c.spell) return SPELL_V[c.id] || 40;
  if (c.type === 'skill') return (SKILL_V[c.id] || 30) + (c.block || 0) * .5;
  const shape = c.id === 'pt_yo_yo' ? 'lob3' : c.shape;
  const dmg = (c.id === 'pt_finisher' ? (c.dmg + c.broken) / 2 : c.id === 'pt_train_arrow' ? c.dmg * 3 : c.id === 'pt_air_hockey' ? c.dmg * 4 : c.id === 'pt_summon_black' ? c.weak : c.dmg) * (c.id === 'pt_yo_yo' ? 1 : c.hits || 1) + (c.posture || 0) * .5;
  return dmg * (EASE[shape] ?? .7);
}

function hitsFrom(c, pc, pr, foes, f) {
  const live = foes.filter(F => !F.dead);
  const at = (x, y) => live.some(F => F.c === x && F.r === y);
  const inRow = live.some(F => F.r === pr && F.c > pc);
  switch (c.id) {
    case 'pt_cannon': case 'pt_gatling': case 'pt_air_shot': case 'pt_spreader': case 'pt_train_arrow': case 'pt_sonic_wave': return inRow;
    case 'pt_crack': return inRow && !f.isHole(pc + 1, pr) && !at(pc + 1, pr);
    case 'pt_air_hockey': return live.length > 0;
    case 'pt_long_sword': case 'pt_finisher': case 'pt_ashen_blade': case 'pt_regret': case 'pt_shield_bash': return at(pc + 1, pr) || at(pc + 2, pr);
    case 'pt_wide_sword': case 'pt_fire_blade': case 'pt_wind_racket': return [0, 1, 2].some(y => at(pc + 1, y));
    case 'pt_step_sword': return pc + 1 <= f.border - 1 && [0, 1, 2].some(y => at(pc + 2, y));
    case 'pt_hammer': case 'pt_headbutt': return at(pc + 1, pr);
    case 'pt_summon_black': return f.isHole(pc + 1, pr) ? live.length > 0 : at(pc + 1, pr);
    case 'pt_grenade': return at(pc + 3, pr);
    case 'pt_fire_pot': return at(pc + 2, pr) || at(pc + 3, pr) || at(pc + 2, pr - 1) || at(pc + 2, pr + 1);
    case 'pt_yo_yo': return pc + 3 <= 5 && (at(pc + 3, pr) || at(pc + 2, pr) || at(pc + 1, pr));
    case 'pt_wood_strike': return [0, 1, 2].some(y => at(5, y));
  }
  return false;
}

function playFight(f, rec) {
  const P = f.P, pt = f.pt;
  let focusTicks = 0, guardHeld = false, focusHeld = false, plan = null, lastPlay = 0, botMs = 0, dumpT = 0, blinkUp = false, noBlinkT = 0;
  const tried = new Set();
  const press = a => f.press(a), release = a => f.release(a);
  const inv = { deflects: 0, guards: 0, steps: 0, focus: 0, drinks: 0, dumps: 0, blinks: 0 };
  const draftAt = i => { if (i < 10) press('s' + i); else { const n = f.draft.hand.length; let d = (i - f.draft.cur + n) % n; while (d-- > 0) press('right'); press('pick'); } };

  function doDraft() {
    let n = 0;
    while (f.draft.open && n++ < 80) {
      const d = f.draft, hand = d.hand;
      if (pt.picker) {
        const o = pt.picker.opts; let best = 0, bv = -1e9; o.forEach((cp, k) => { const v = value(defOf(cp)); if (v > bv) { bv = v; best = k; } });
        if (best < 10) press('s' + best); else { while (pt.picker && pt.picker.cur !== best) press('right'); press('pick'); }
        continue;
      }
      const worst = (skip = []) => { let w = -1, wv = 1e9; hand.forEach((cp, k) => { if (!cp || skip.includes(k) || d.sel.includes(k)) return; const v = value(defOf(cp)); if (v < wv) { wv = v; w = k; } }); return w; };
      if (pt.mode && pt.mode.kind === 'sacrifice') {
        const src = hand.findIndex(h => h && h.uid === pt.mode.src), j = worst([src]);
        if (j < 0) { press('combine'); continue; } draftAt(j); continue;
      }
      if (d.discarding > 0) { const j = worst(); if (j < 0) break; draftAt(j); continue; }
      const order = ['pt_quick_study', 'pt_seek', 'pt_sacrifice', 'pt_blood_offering', 'pt_battle_trance'];
      let cast = -1;
      for (const id of order) {
        const k = hand.findIndex(cp => cp && cp.id === id && !tried.has(cp.uid));
        if (k < 0) continue;
        if (id === 'pt_blood_offering' && P.hp < P.max * .5) { tried.add(hand[k].uid); continue; }
        if (id === 'pt_sacrifice' && !hand.some((cp, j) => cp && j !== k && (defOf(cp).type === 'curse' || value(defOf(cp)) < 45))) { tried.add(hand[k].uid); continue; }
        cast = k; break;
      }
      if (cast >= 0) { tried.add(hand[cast].uid); draftAt(cast); continue; }
      const room = f.room() - d.sel.length;
      const cand = hand.map((cp, k) => ({ cp, k, v: value(defOf(cp)) })).filter(x => x.cp && !d.sel.includes(x.k) && !defOf(x.cp).spell && defOf(x.cp).type !== 'curse').sort((a, b) => b.v - a.v);
      for (const x of cand.slice(0, Math.max(0, room))) draftAt(x.k);
      press('go');
    }
    if (f.draft.open) { press('go'); if (f.draft.open) throw new Error('draft stuck: ' + f.draft.msg); }
  }

  function threatMap() {
    const m = [0, 1, 2, 3, 4, 5].map(() => [Infinity, Infinity, Infinity]), info = [0, 1, 2, 3, 4, 5].map(() => [null, null, null]);
    for (const w of f.warns) {
      if (w._miss == null) w._miss = rng() < SKILL.miss;
      if (w._miss || w.t < SKILL.react) continue;
      const left = w.dur - w.t;
      for (const [c, r] of w.tiles) if (c >= 0 && c < 6 && left < m[c][r]) { m[c][r] = left; info[c][r] = w; }
    }
    return { m, info };
  }
  const front = () => f.border - 1;
  const enterable = (c, r) => c >= 0 && c <= front() && r >= 0 && r <= 2 && !f.isHole(c, r) && !f.foes.some(F => !F.dead && F.c === c && F.r === r) && !(pt.props || []).some(p => p.c === c && p.r === r && p.hp > 0 && p.live) && !(f.door && f.door.hp > 0 && f.door.c === c && f.door.r === r);
  const fireAt = (c, r) => { const q = f.panAt(c, r); return !!(q && q.k === 'fire'); };
  const blinkable = c => c.type === 'attack' && (c.anim === 'slash' || c.anim === 'thrust') && (c.shape === 'ahead1' || c.shape === 'ahead2');
  function blinkTo(pc, pr) {
    const F = f.foes.filter(G => !G.dead && G.r === pr).sort((a, b) => a.c - b.c)[0]; if (!F) return null;
    const tc = F.c - 1;
    if (tc === pc || tc < 0 || f.isHole(tc, pr) || f.foes.some(G => !G.dead && G.c === tc && G.r === pr) || (pt.props || []).some(p => p.c === tc && p.r === pr && p.hp > 0 && p.live) || (f.door && f.door.hp > 0 && f.door.c === tc && f.door.r === pr)) return null;
    return tc;
  }
  const DIR = [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]];
  function bfs(goal) {
    const start = [P.c, P.r], key = (c, r) => c * 3 + r, prev = new Map([[key(...start), null]]), q = [start];
    while (q.length) { const [c, r] = q.shift(); if (goal(c, r) && (c !== start[0] || r !== start[1])) { let k = key(c, r), step = null, dist = 0; while (prev.get(k)) { step = prev.get(k); k = key(step.c, step.r); dist++; } return { to: [c, r], dir: stepDir(c, r, prev, key, start), dist }; }
      for (const [, dc, dr] of DIR) { const nc = c + dc, nr = r + dr; if (!enterable(nc, nr) || prev.has(key(nc, nr))) continue; prev.set(key(nc, nr), { c, r }); q.push([nc, nr]); } }
    return null;
  }
  function stepDir(c, r, prev, key, start) {
    let cur = [c, r]; for (;;) { const p = prev.get(key(...cur)); if (!p) return null; if (p.c === start[0] && p.r === start[1]) { return DIR.find(([, dc, dr]) => p.c + dc === cur[0] && p.r + dr === cur[1])[0]; } cur = [p.c, p.r]; }
  }

  function offense(free, tm, quick) {
    const hand = f.hand, foes = f.foes;
    const opts = hand.map((cp, i) => ({ cp, i, c: defOf(cp) })).filter(o => o.c);
    if (!opts.length) return false;
    const can = o => pt.canUse(o.c, o.i) === '';
    const quiet = tm.m[P.c][P.r] > 700;
    if (quick) { const h = opts.filter(o => o.c.type === 'attack' && pt.canUse(o.c, o.i) === '' && hitsFrom(o.c, P.c, P.r, foes, f)).sort((a, b) => value(b.c) - value(a.c)); return h.length ? play(h[0].i) : false; }
    const pw = opts.find(o => o.c.type === 'power' && can(o) && !pt.powers.includes(o.c.id));
    if (pw && quiet) return play(pw.i);
    const atks = opts.filter(o => o.c.type === 'attack');
    const hitNow = atks.filter(o => can(o) && hitsFrom(o.c, P.c, P.r, foes, f)).sort((a, b) => value(b.c) - value(a.c));
    if (hitNow.length) {
      const dt = opts.find(o => o.c.id === 'pt_double_tap' && can(o));
      if (dt && quiet && !pt.armed.doubleTap && value(hitNow[0].c) >= 60) return play(dt.i);
      return play(hitNow[0].i);
    }
    const bt = SKILL.blink > 0 && f.gt >= noBlinkT && !f.blinkLeft ? blinkTo(P.c, P.r) : null;
    if (bt != null && tm.m[bt][P.r] > 700 && tm.m[P.c][P.r] > 700 && !fireAt(bt, P.r)) {
      const b = atks.filter(o => can(o) && blinkable(o.c)).sort((a, b) => value(b.c) - value(a.c))[0];
      if (b) { if (rng() < SKILL.blink) { press('guard'); blinkUp = true; inv.blinks++; return play(b.i); } noBlinkT = f.gt + 1500; }
    }
    const echo = opts.find(o => o.c.id === 'pt_echo' && can(o));
    if (echo && quiet && pt.lastAttack) return play(echo.i);
    const mate = opts.find(o => o.c.id === 'pt_checkmate' && can(o));
    if (mate && quiet && foes.some(F => !F.dead && F.broken > 0 || (F.charge > 0))) return play(mate.i);
    if (atks.length) {
      let best = null;
      for (let c = 0; c <= front(); c++) for (let r = 0; r < 3; r++) {
        if (!(c === P.c && r === P.r) && !enterable(c, r)) continue;
        if (tm.m[c][r] < 300 || fireAt(c, r)) continue;
        const v = Math.max(0, ...atks.filter(o => hitsFrom(o.c, c, r, foes, f)).map(o => value(o.c)), ...(SKILL.blink > 0 && blinkTo(c, r) != null ? atks.filter(o => blinkable(o.c)).map(o => value(o.c) * SKILL.blink) : []));
        if (!v) continue;
        const d = Math.abs(c - P.c) + Math.abs(r - P.r), s = v - d * 15;
        if (!best || s > best.s) best = { c, r, s };
      }
      if (best && free) { const path = bfs((c, r) => c === best.c && r === best.r); if (path && path.dir) { const [, dc, dr] = DIR.find(x => x[0] === path.dir); if (tm.m[P.c + dc][P.r + dr] > T.moveOut + T.moveIn + T.moveEnd + 60 && !fireAt(P.c + dc, P.r + dr)) { press(path.dir); plan = path.dir; return true; } } }
    }
    if (!quiet) return false;
    const steal = opts.find(o => o.c.id === 'pt_panel_steal' && can(o));
    if (steal && !f.stolen && atks.some(o => ['ahead1', 'column', 'ahead2'].includes(o.c.shape))) return play(steal.i);
    const fireIn = opts.some(o => o.c.fire);
    const util = opts.filter(o => o.c.type === 'skill' && can(o) && !['pt_double_tap', 'pt_echo', 'pt_checkmate', 'pt_panel_steal'].includes(o.c.id)
      && !(['pt_grass_seed', 'pt_black_bomb'].includes(o.c.id) && !fireIn) && !(o.c.id === 'pt_heavy_guard' && f.warns.length));
    const blockSkill = util.find(o => ['pt_brace', 'pt_heavy_guard', 'pt_second_wind', 'pt_burning_pact', 'pt_rock_cube', 'pt_riposte'].includes(o.c.id) && f.foes.some(F => !F.dead && F.charge <= 0));
    if (blockSkill && f.gt - lastPlay > 300) return play(blockSkill.i);
    if (util.length && f.gt - lastPlay > 1500) return play(util[0].i);
    return false;
  }
  function play(i) { press('s' + i); lastPlay = f.gt; rec.plays = (rec.plays || 0) + 1; return true; }

  const hurtBy = {};
  let lastAtk = 'other';
  const maxHit = {}, big = [], seen = {}, foeCols = [0, 0, 0, 0, 0, 0], kitCols = [0, 0, 0, 0, 0, 0];
  function tick(dirs) {
    f.update(DT, dirs, null);
    for (const F of f.foes) if (!F.dead && F.c >= 0 && F.c < 6) foeCols[F.c]++;
    kitCols[P.c]++;
    for (const [id, v] of Object.entries(pt.stats.dmg)) { const d = v - (seen[id] || 0); if (d > 0) { seen[id] = v; if (d > (maxHit[id] || 0)) maxHit[id] = d; if (d >= 300) big.push({ id, d, powers: pt.powers, hand: f.hand.filter(Boolean).map(keyOf) }); } }
    for (const e of f.events) {
      if (e.tiles && e.atk && e.tiles.some(([c, r]) => c === P.c && r === P.r)) lastAtk = e.atk.id;
      if ((e.k === 'hurt' || e.k === 'chip') && e.dmg > 0) { hurtBy[lastAtk] = (hurtBy[lastAtk] || 0) + e.dmg; lastAtk = 'other'; }
      if (e.k === 'deflect') inv.deflects++;
      if (args.trace && e.k !== 'select' && e.k !== 'panel') console.log(Math.round(f.gt), P.c, P.r, Math.round(P.hp), JSON.stringify(e).slice(0, 180));
    }
    f.events.length = 0;
    if (args.trace && Math.floor(f.gt / 2000) !== Math.floor((f.gt - DT) / 2000)) console.log('STATE', Math.round(f.gt), 'me', P.c, P.r, 'hp', Math.round(P.hp), 'rec', Math.round(P.rec), 'foes', f.foes.map(F => `${F.c},${F.r} hp${Math.round(F.hp)}${F.dead ? ' dead' : ''}`).join(' | '), 'hand', f.hand.map(cp => cp ? keyOf(cp) + (pt.canUse(defOf(cp), f.hand.indexOf(cp)) ? '(x)' : '') : '-').join(' '), 'room', f.room(), 'bout', Math.round(f.boutT), 'warns', f.warns.length);
  }

  for (let ms = 0; !f.over; ms += DT) {
    if (blinkUp) { blinkUp = false; if (!guardHeld) release('guard'); }
    if (f.gt > MAX_MS || ms > MAX_MS * 3) { rec.timeout = true; f.devEnd(false); break; }
    if (f.draft.open) { if (guardHeld) { release('guard'); guardHeld = false; } if (focusHeld) { release('focus'); focusHeld = false; } doDraft(); tried.clear(); tick([]); continue; }
    if (f.dim || f.stop > 0 || f.intro > 0) { tick([]); continue; }
    if (pt.targeting) {
      if (pt.targeting.kind === 'mate') { const E = f.foes.find(F => !F.dead); const tg = pt.targeting; const dirs = [];
        if (E) { if (tg.c < E.c) dirs.push('right'); else if (tg.c > E.c) dirs.push('left'); else if (tg.r < E.r) dirs.push('down'); else if (tg.r > E.r) dirs.push('up'); }
        if (!dirs.length) press('use'); tick(dirs); continue; }
      press('use'); tick([]); continue;
    }
    const tm = threatMap(), here = tm.m[P.c][P.r], w = tm.info[P.c][P.r];
    const moving = !!f.mover.mv, free = P.rec <= 0 && !moving && P.gbrk <= 0 && !pt.locked && f.FL.drinkT < 0;
    let dirs = [];
    if (focusHeld) {
      focusTicks++;
      if (here < Infinity || (f.focus < 0 && focusTicks > 3)) { release('focus'); focusHeld = false; }
      else { tick([]); continue; }
    }
    if (w && here < Infinity) {
      if (!guardHeld && free && here > 400 && offense(false, tm, true)) { tick([]); continue; }
      if (!guardHeld && free) {
        const ok = (c, r) => tm.m[c][r] > here + 260 && !fireAt(c, r);
        const one = DIR.map(([d, dc, dr]) => ({ d, c: P.c + dc, r: P.r + dr })).filter(o => enterable(o.c, o.r) && ok(o.c, o.r))
          .sort((a, b) => (f.foes.some(F => !F.dead && F.r === b.r) - f.foes.some(F => !F.dead && F.r === a.r)));
        if (one.length && here > T.moveOut + 25 && rng() > SKILL.slip) { dirs = [one[0].d]; inv.steps++; tick(dirs); continue; }
        if (here > T.moveOut + T.moveIn + T.moveEnd + T.moveOut + 40) { const p2 = bfs((c, r) => ok(c, r) && Math.abs(c - P.c) + Math.abs(r - P.r) <= 2); if (p2 && p2.dist <= 2 && rng() > SKILL.slip) { tick([p2.dir]); continue; } }
      }
      if ((w.parryable || w.guardable) && !moving) {
        if (!w.plan) w.plan = 75 + gauss() * SKILL.sigma;
        if (here <= w.plan && !w.pressed) { w.pressed = true; inv.guards++; if (guardHeld) release('guard'); press('guard'); guardHeld = true; }
      }
      tick([]);
      continue;
    }
    if (guardHeld) { release('guard'); guardHeld = false; }
    const lowHp = P.hp < P.max * .38 && f.FL.n > 0 && f.FL.drinkT < 0 && here > 1200 && f.warns.every(x => x.dur - x.t > 1000 || !x.tiles.some(([c, r]) => c === P.c && r === P.r));
    if (lowHp && free) { press('flask'); inv.drinks++; tick([]); continue; }
    const handN = f.hand.filter(Boolean).length;
    if (free && f.boutT >= f.boutMs && here > 900 && (handN === 0 || (f.room() >= 3 && f.gt - lastPlay > 2500) || (f.room() >= 1 && f.gt - lastPlay > 7000))) { press('focus'); focusHeld = true; focusTicks = 0; inv.focus++; tick([]); continue; }
    if (free) {
      const acted = offense(free, tm);
      if (!acted && handN && f.room() === 0 && f.gt - lastPlay > 6000 && f.gt - dumpT > 600) {
        let k = -1, kv = 1e9; f.hand.forEach((cp, i) => { const c = defOf(cp); if (c && value(c) < kv && pt.canUse(c, i) === '') { kv = value(c); k = i; } });
        if (k >= 0) { press('s' + k); dumpT = f.gt; lastPlay = f.gt; inv.dumps++; }
      }
    }
    tick([]);
  }
  rec.bot = inv; rec.ms = Math.round(f.gt); rec.hurtBy = hurtBy; rec.maxHit = maxHit; rec.foeCols = foeCols; rec.kitCols = kitCols; if (big.length) rec.big = big.slice(0, 5);
  return f.result();
}

function runOnce(id, i) {
  rng = mulberry(SEED * 100003 + i * 7907 + 13);
  for (const k of Object.keys(mem)) delete mem[k];
  const out = { id, skill: args.skill || 'average', fights: [], picks: [], relicPicks: [], smith: [], events: [], shops: [], result: null };
  let summary = null, runner = null;
  const R = () => runner.run;
  const pickCards = p => {
    const cards = p.cards || [];
    let pick = null;
    if (PICK === 'random') { const k = Math.floor(rng() * (cards.length + 1)); pick = k < cards.length ? cards[k] : null; }
    else { const s = [...cards].sort((a, b) => value(defOf(b)) - value(defOf(a))); pick = s[0] || null; }
    return pick;
  };
  let pend = null;
  const ui = {
    show(name, p) { if (name === 'summary') { summary = p.rec; return; } pend = () => ui.handle(name, p); },
    handle(name, p) {
      if (name === 'menu' || name === 'history' || name === 'achievements') return;
      if (name === 'summary') { summary = p.rec; return; }
      if (name === 'ascension') return p.onPick(0);
      if (name === 'oath') return p.onConfirm(null);
      if (name === 'map') { const opts = p.view.map.flat().filter(n => n.state === 'current'); if (!opts.length) throw new Error('no map choice'); return p.onEnter(opts[Math.floor(rng() * opts.length)].id); }
      if (name === 'reward') {
        const run = R(), floor = run.floor, act = run.act || 0;
        if (p.relic) { const take = rng() < .5; out.relicPicks.push({ src: 'reward', offered: p.relic, taken: take, act, floor, have: [...run.relics] }); if (take) return p.onPick({ type: 'relic', id: p.relic }); }
        const card = pickCards(p);
        out.picks.push({ src: p.title === 'Unearthed' ? 'dig' : 'reward', offered: (p.cards || []).map(keyOf), picked: card ? keyOf(card) : null, act, floor });
        return p.onPick(card ? { type: 'card', card } : null);
      }
      if (name === 'event' && p.site === 'camp') {
        const run = R();
        if (p.aside && run.points > 0) return p.aside.onPick();
        const ch = p.event.choices; if (ch.length === 1) return p.onChoose(0);
        const hurt = run.hp < run.maxHp * .55, canSmith = p.canChoose(ch[1]).ok;
        const i = hurt ? 0 : !canSmith ? (rng() < .5 ? 0 : 2) : rng() < .75 ? 1 : 2;
        out.events.push({ id: 'campfire', choice: ['rest', 'smith', 'dig'][i], act: run.act || 0, floor: run.floor });
        return p.onChoose(i);
      }
      if (name === 'event') {
        const ok = p.event.choices.map((c, i) => (p.canChoose(c).ok ? i : -1)).filter(i => i >= 0);
        const i = ok.length ? ok[Math.floor(rng() * ok.length)] : 0;
        out.events.push({ id: p.event.id, choice: i, label: p.event.choices[i] && p.event.choices[i].label, act: R().act || 0, floor: R().floor });
        return p.onChoose(i);
      }
      if (name === 'eventResult') return p.onContinue();
      if (name === 'cardPick') {
        const run = R(), deck = p.deck, ok = deck.map((c, k) => (!p.filter || p.filter(c) ? k : -1)).filter(k => k >= 0);
        if (!ok.length) return p.onPick(null);
        let k;
        if (/remove|pedlar takes/i.test((p.title || '') + (p.prompt || ''))) { const cur = ok.find(j => defOf(deck[j]).type === 'curse'); k = cur ?? ok.sort((a, b) => value(defOf(deck[a])) - value(defOf(deck[b])))[0]; out.shops.push({ removed: keyOf(deck[k]) }); }
        else if (p.preview) { k = ok[Math.floor(rng() * ok.length)]; out.smith.push({ card: deck[k].id, options: [...new Set(ok.map(j => deck[j].id))], act: run.act || 0, floor: run.floor }); }
        else k = ok[Math.floor(rng() * ok.length)];
        return p.onPick(k);
      }
      if (name === 'shop') {
        const run = R();
        const curse = run.deck.some(c => defOf(c).type === 'curse');
        const rem = p.items.findIndex(it => it.kind === 'remove' && !it.sold && run.gold >= it.price);
        if (curse && rem >= 0 && p.canRemove) return p.onBuy(rem);
        const buyable = p.items.map((it, i) => ({ it, i })).filter(({ it }) => !it.sold && it.kind !== 'remove' && run.gold >= it.price);
        if (buyable.length && rng() < .6) { const { it, i } = buyable[Math.floor(rng() * buyable.length)];
          if (it.kind === 'relic') out.relicPicks.push({ src: 'shop', offered: it.id, taken: true, act: run.act || 0, floor: run.floor, have: [...run.relics] });
          else out.picks.push({ src: 'shop', offered: [keyOf(it.card)], picked: keyOf(it.card), act: run.act || 0, floor: run.floor });
          out.shops.push({ bought: it.kind === 'relic' ? it.id : keyOf(it.card), price: it.price });
          return p.onBuy(i); }
        for (const { it } of p.items.map((it, i) => ({ it, i })).filter(({ it }) => !it.sold && it.kind === 'relic')) out.relicPicks.push({ src: 'shop', offered: it.id, taken: false, act: run.act || 0, floor: run.floor, have: [...run.relics] });
        return p.onLeave();
      }
    },
    overlay(name, p) { if (name === 'attune') pend = () => p.onConfirm({ vig: p.points }); },
    close() {}, lab() {},
  };
  const startFight = (o, onEnd) => { pend = () => fightNow(o, onEnd); };
  const fightNow = (o, onEnd) => {
    const run = R();
    const rec = { kind: o.kind, enemy: o.enemyId, partner: o.partnerId || null, act: run.act || 0, floor: run.floor, hp0: o.hp, maxHp: o.maxHp, flasks0: o.flaskNow, deck: o.deck.map(keyOf), relics: o.relics.map(r => r.id), hpMult: o.enemyHpMult, dmgMult: o.enemyDmgMult };
    const f = createFight({ cards: CARDS, fusions: [], deck: o.deck, enemyDef: ENEMIES[o.enemyId], partnerDef: o.partnerId ? ENEMIES[o.partnerId] : null, mods: o.mods, hp: o.hp, maxHp: o.maxHp, flaskCap: o.flaskCap, flaskNow: o.flaskNow,
      door: o.door, enemyHpMult: o.enemyHpMult, enemyDmgMult: o.enemyDmgMult, gold: o.gold, relics: o.relics });
    if (args.trace) console.log('FIGHT', o.enemyId, o.partnerId || '', o.deck.map(keyOf).join(' '));
    const res = playFight(f, rec);
    rec.won = res.won; rec.hp1 = res.hp; rec.taken = res.stats.taken; rec.dealt = res.stats.dealt; rec.parries = res.stats.parries; rec.flasksUsed = res.stats.flasks; rec.cards = res.stats.cards;
    rec.pt = res.pt ? { played: res.pt.played, dmg: res.pt.dmg, curses: res.pt.curses, relics: res.pt.relics, blockUsed: res.pt.blockUsed } : null;
    rec.foeHpLeft = f.foes.map(F => Math.max(0, F.hp)); rec.foeHpMax = f.foes.map(F => F.max);
    out.fights.push(rec);
    onEnd(res);
  };
  runner = createRunner({ ui, startFight, content, rand: () => rng(), mapStyle: 'grid' });
  runner.newRun();
  for (let n = 0; pend && n < 5000; n++) { const g = pend; pend = null; g(); }
  if (!summary) throw new Error('run ended without a summary');
  out.result = summary.result; out.floorsCleared = summary.floorsCleared; out.floors = summary.floors; out.act = summary.act; out.killedBy = summary.killedBy;
  out.deck = summary.deck; out.relics = summary.relics; out.gold = summary.gold;
  return out;
}

if (args.lab) {
  const { copy } = await import('../src/combat/codes.js');
  const ptIds = Object.keys(CARDS).filter(id => id.startsWith('pt_') && CARDS[id].pt && CARDS[id].type !== 'curse');
  const base = K.PT_STARTER.deck;
  const LABS = { starter: [] };
  for (const id of ptIds) { LABS[id] = [id, id]; if (CARDS[id].up) LABS[id + '+'] = [id + '+', id + '+']; }
  Object.assign(LABS, { 'combo:gatling+strength+': ['pt_gatling+', 'pt_strength+'], 'combo:gatling+strength': ['pt_gatling', 'pt_strength'],
    'combo:everything_burns+double_tap': ['pt_everything_burns+', 'pt_double_tap'], 'combo:everything_burns+double_tap+': ['pt_everything_burns+', 'pt_double_tap+'],
    'combo:strength+double_tap': ['pt_strength', 'pt_double_tap'], 'control:cannon+brace': ['pt_cannon', 'pt_brace'] });
  const foesAt = [...EN.ENCOUNTERS.normal.map(e => ['fight', e]), ['elite', 'captain'], ['boss', 'captain'], ['boss', 'revenant']];
  const per = +(args.per || 30), act = +(args.act || 0), [pi, pn] = (args.part || '0/1').split('/').map(Number), names = Object.keys(LABS).filter(k => !args.only || k === args.only).filter((k, i) => i % pn === pi);
  const lines = [];
  let uid = 1;
  for (const [li, name] of names.entries()) for (const [kind, enemyId] of foesAt) for (let j = 0; j < per; j++) {
    rng = mulberry(SEED * 7 + li * 100003 + enemyId.length * 977 + j * 31 + (kind === 'boss' ? 5 : 0));
    const deck = [...base, ...LABS[name]].map(k => ({ ...copy(k.replace(/\+$/, ''), CARDS, { up: k.endsWith('+'), rand: () => rng() }), uid: uid++ }));
    const hpM = (1 + act * T.actHpStep) * (kind === 'boss' && enemyId === 'captain' ? 1.4 : 1), dmM = 1 + act * T.actDmgStep;
    const f = createFight({ cards: CARDS, fusions: [], deck, enemyDef: ENEMIES[enemyId], partnerDef: null, mods: {}, hp: 200, maxHp: 200, flaskCap: 3, flaskNow: 3, door: false, enemyHpMult: hpM, enemyDmgMult: dmM, gold: 100, relics: [] });
    const rec = { lab: name, kind, enemy: enemyId };
    const res = playFight(f, rec);
    lines.push(JSON.stringify({ lab: name, kind, enemy: enemyId, won: res.won, taken: res.stats.taken, ms: rec.ms, plays: rec.plays || 0, timeout: !!rec.timeout, maxHit: rec.maxHit, foeCols: rec.foeCols, kitCols: rec.kitCols, big: rec.big || null, played: res.pt && res.pt.played, dmg: res.pt && res.pt.dmg }));
  }
  writeFileSync(OUT, lines.join('\n') + '\n');
  console.log(`lab: ${names.length} decks x ${foesAt.length} enemies x ${per} fights written to ${OUT}`);
  process.exit(0);
}

const t0 = Date.now();
if (!args.child) writeFileSync(OUT, '');
for (let i = args.only ? +args.only : 0; i < (args.only ? +args.only + 1 : RUNS); i++) {
  let rec;
  try { rec = runOnce(SEED + ':' + i, i); } catch (e) { rec = { id: SEED + ':' + i, error: String(e && e.stack || e).slice(0, 600) }; }
  appendFileSync(OUT, JSON.stringify(rec) + '\n');
  if (!args.child && (i + 1) % Math.max(1, Math.round(RUNS / 10)) === 0) console.log(`${i + 1}/${RUNS} runs, ${((Date.now() - t0) / (i + 1)).toFixed(0)} ms per run`);
}
if (!args.child) console.log(`${RUNS} runs in ${((Date.now() - t0) / 1000).toFixed(1)} s, written to ${OUT}`);
