import { cardTiles } from './shapes.js';
import { T } from '../tuning.js';
import { createMover } from './movement.js';
import { compatible, copy, WILD } from './codes.js';
import { createPt } from './pt.js';
import { createBoss } from './bosses.js';

export const STRIKE = { slash: 55, thrust: 60, cast: 95, throw: 110, shoot: 95, backflip: 0, kick: 45 };
export const SEQ = { slash: [30, 25, 30, 40, 60, 70, 55, 55, 60], thrust: [35, 25, 50, 70, 70, 55, 55, 60], cast: [30, 30, 35, 50, 70, 55, 55, 60],
  throw: [35, 35, 40, 55, 60, 50, 45, 55], shoot: [30, 30, 35, 45, 60, 50, 45, 55], backflip: [40, 45, 45, 45, 45, 45, 45, 50],
  kick: [45, 40, 60, 70, 60, 55, 60] };
export const LOB_MS = 380, MULTI_MS = 90;
const isRanged = a => (a && a.range ? a.range === 'ranged' : !(a && (a.fx === 'slash' || a.fx === 'thrust')));

export function createFight({ cards, fusions, deck, enemyDef, mods = {}, hp, maxHp, flaskCap, flaskNow = null, enemyHpMult = 1, enemyDmgMult = 1, rand = Math.random, door: withDoor = false, top = [], gold = 0, relics = [], partnerDef = null, partnerHp = null, lab = false, mini = null }) {
  const ev = [];
  const emit = (k, o = {}) => ev.push(foes.length > 1 && E !== foes[0] ? { ...o, k, fi: foes.indexOf(E) } : { ...o, k });
  const mod = k => mods[k] || 0;
  const multOf = k => (mods[k] == null ? 1 : mods[k]);
  const eff = {
    parryWin: () => T.parryWin + mod('parryWin'), boutMs: () => Math.max(1000, T.boutMs + mod('boutMs')),
    dodgeCd: () => Math.max(50, T.dodgeCd + mod('dodgeCd')), flaskHeal: () => T.flaskHeal + mod('flaskHeal'),
    postGain: () => T.postGain + mod('postGain'), dealt: () => Math.max(1, Math.min(8, T.draftDeal + mod('dealt'))),
  };
  const def = id => { if (!id) return null; const c = cards[id.id]; if (!c) return null; return id.up && c.up ? { ...c, ...c.up } : c; };

  const PAN = [0, 1, 2, 3, 4, 5].map(() => [null, null, null]);
  const panAt = (c, r) => (c >= 0 && c < 6 && r >= 0 && r < 3 ? PAN[c][r] : null);
  const isHole = (c, r) => { const p = panAt(c, r); return !!(p && p.k === 'hole'); };
  const lasting = k => ({ k, t: Infinity, t0: Infinity });
  if (mini && mini.lane) for (let c = 0; c < 6; c++) for (const r of [0, 2]) PAN[c][r] = lasting('hole');

  const P = { hp: hp ?? 200, max: maxHp ?? 200, rec: 0, inv: 0, guard: 0, guardT: 0, block: false, pst: 0, pt: 0, lastPress: -9e9,
    post: 0, pzT: 0, gbrk: 0, bstun: 0, dead: false, act: null, deflT: -9e9, home: null, sx: 1, sy: 1, ghostT: 0, blk: 0 };
  const mkFoe = (d, c, r, hpv) => { const h = Math.max(1, Math.round((hpv ?? d.hp) * enemyHpMult * (partnerDef ? T.duoHp : 1))); return { def: d, c, r, x: c, y: r, fx: c, fy: r, mt: 1, hp: h, max: h, dmgMult: enemyDmgMult, post: 0, postT: 0,
    broken: 0, brokenMax: 1, dead: false, charge: 0, cT0: 0, atk: null, swing: 0, swT0: 0, home: null, p2: false,
    moveCd: 1200, atkCd: d.tier === 'boss' ? 1300 : 1900, flash: 0, kb: 0, guarding: 0, guardOff: 0, openT: 0 }; };
  const foes = [mkFoe(enemyDef, ...(enemyDef.start || [4, 1]))];
  if (partnerDef) { const f2 = mkFoe(partnerDef, 5, rand() < .5 ? 0 : 2, partnerHp); f2.atkCd += T.duoStagger; foes.push(f2); }
  let E = foes[0];
  const withFoe = (F, fn) => { const was = E; E = F; try { return fn(); } finally { E = was; } };
  const live = () => foes.filter(F => !F.dead);
  const duo = () => live().length > 1;
  const foeAt = (c, r) => foes.find(F => !F.dead && F.c === c && F.r === r) || null;
  const nearestFoe = () => live().sort((a, b) => (Math.abs(a.c - P.c) + Math.abs(a.r - P.r)) - (Math.abs(b.c - P.c) + Math.abs(b.r - P.r)) || foes.indexOf(a) - foes.indexOf(b))[0] || null;
  const focusFoe = () => live().filter(F => F.r === P.r).sort((a, b) => a.c - b.c)[0] || nearestFoe() || foes[0];
  const otherAt = (c, r) => foes.some(G => G !== E && !G.dead && G.c === c && G.r === r);
  const foeWarns = () => warns.some(w => w.foe === E);
  const othersWarn = () => warns.some(w => w.foe !== E);
  const door = withDoor ? (() => { const t = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2]]; const [c, r] = t[rand() * t.length | 0]; const hp = Math.max(1, T.doorHits); return { c, r, hp, max: hp }; })() : null;
  const doorAt = (c, r) => door && door.hp > 0 && door.c === c && door.r === r;
  let pt = null, lastHeld = null;
  const occupied = (c, r) => !!foeAt(c, r) || doorAt(c, r) || !!(pt && pt.propAt(c, r));
  const PCOL = [0, 2]; let stealT = 0;
  let lostT = 0;
  const front = () => PCOL[1], efront = () => PCOL[1] + 1;
  const mover = createMover(1, 1, PCOL, (c, r) => c <= PCOL[1] && !isHole(c, r) && !occupied(c, r));
  Object.defineProperty(P, 'c', { get: () => mover.c }); Object.defineProperty(P, 'r', { get: () => mover.r });

  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let draw = shuffle(deck), discard = [], exhausted = [];
  for (const cp of [...top].reverse()) { const k = draw.indexOf(cp); if (k >= 0) { draw.splice(k, 1); draw.push(cp); } }
  const cursed = cp => { const c = def(cp); return !!(c && c.type === 'curse'); };
  if (draw.length && draw.slice(-eff.dealt()).every(cursed)) { const k = draw.findIndex(cp => !cursed(cp)); if (k >= 0) draw.push(draw.splice(k, 1)[0]); }
  const hand = [null, null, null, null, null]; let sel = 0;
  const draft = { open: false, hand: [], sel: [], cur: 0, src: -1, msg: '', discarding: 0, thenDraw: 0 };
  let energy = Math.min(5, 3 + mod('energyStart'));
  const buf = [];

  const cap = flaskCap ?? T.flasks + mod('flasks'), FL = { n: Math.max(0, Math.min(cap, flaskNow ?? cap)), cap, drinkT: -1, healed: false };
  if (mod('guardStart')) { P.guard = Math.min(.9, mod('guardStart')); P.guardT = 5000; }
  let dimT = 0, dimMs = 0, dimA = null, dimFoe = null, dimP = null, emberDealt = false;
  let aiOn = true;
  let nextDraw = 0, silenceNext = false; const removed = [];
  let focusHeld = false, focusP = -1, boutT = 0, bouts = 0, nrWarned = false;
  let dodgeT = 0, dodgeCd = 0, stop = 0, intro = 0, gt = 0, over = null, overT = 0;
  const warns = [], later = [];
  later.push = (...a) => Array.prototype.push.apply(later, a.map(l => ('foe' in l ? l : { ...l, foe: E })));
  warns.push = (...a) => Array.prototype.push.apply(warns, a.map(w => (w.foe ? w : Object.assign(w, { foe: E }))));
  const dropFoe = F => { for (let i = warns.length - 1; i >= 0; i--) if (warns[i].foe === F) warns.splice(i, 1); for (let i = later.length - 1; i >= 0; i--) if (later[i].enemy && later[i].foe === F) later.splice(i, 1); };
  let ammo = mini && mini.ammo != null ? Math.max(0, Math.round(mini.ammo)) : null, aim = null;
  const pup = mini && mini.pup ? { c: 2, r: rand() * 3 | 0, hp: mini.pup.hp, max: mini.pup.hp, t: mini.pup.runMs, runMs: mini.pup.runMs, gone: false } : null;
  const stats = { parries: 0, dealt: 0, taken: 0, flasks: 0, cards: 0, blinks: 0, kicks: 0, t0: 0 };

  function pullCard() {
    if (!draw.length) { if (!discard.length) return null; draw = shuffle(discard); discard = []; emit('banner', { text: 'Reshuffle' }); emit('reshuffle'); }
    return draw.pop();
  }
  function drawCard() { const cp = pullCard(); return cp && pt ? pt.onDraw(cp) : cp; }

  function addPosture(v) {
    if (E.broken > 0 || E.dead) return;
    E.post = Math.min(100, E.post + v * (E.def.postureMult || 1)); E.postT = 0;
    if (E.post >= 100) {
      E.broken = (E.def.breakMs || T.breakMs) + mod('breakMs'); E.brokenMax = E.broken;
      dropFoe(E);
      E.charge = 0; stop = Math.max(stop, T.hitstop * 2); emit('break'); emit('banner', { text: 'Posture broken!' });
    }
  }
  function hitEnemy(dmg, plain = false) {
    if (E.dead) return;
    const crit = !plain && E.broken > 0; if (crit) dmg *= 2;
    stats.dealt += Math.min(dmg, E.hp); E.hp = Math.max(0, E.hp - dmg); E.flash = 1; E.kb = 1;
    stop = Math.max(stop, T.hitstop); emit('hit', { dmg, crit });
    if (E.hp <= 0) {
      E.dead = true; stop = Math.max(stop, T.hitstop * 1.8);
      if (live().length) { dropFoe(E); if (dimFoe === E) { dimT = 0; dimA = null; dimFoe = null; emit('dimEnd'); } emit('foeKo'); return; }
      warns.length = 0; later.length = 0;
      emit('ko'); emit('banner', { text: 'Vanquished' }); over = { won: true }; overT = 0;
    }
  }
  function resolve(hit, c) {
    if (!hit) { emit('whiff'); return; }
    if (E.stance > 0 && E.boss && E.boss.onStanceHit(false)) { emit('num', { who: 'e', text: 'GUARD', cls: 'guard' }); return; }
    if (c.pt) { hitEnemy(c.dmg, true); if (c.posture && !E.dead) addPosture(c.posture); return; }
    let dmg = c.dmg * multOf('dmgMult') * multOf(c.anim === 'cast' ? 'castMult' : 'meleeMult');
    if (E.broken > 0) dmg *= c.vsBroken || 1;
    hitEnemy(Math.round(dmg)); if (c.posture && !E.dead) addPosture(c.posture);
  }
  function hurtPlayer(d, isBlock) {
    if (P.dead) return;
    if (P.guardT > 0 && P.guard > 0) { d = Math.max(1, Math.round(d * (1 - P.guard))); emit('num', { who: 'p', text: 'GUARD', cls: 'guard' }); }
    if (T.hitCancel) cancelFocus();
    d = spendBlock(d);
    stats.taken += Math.min(d, Math.max(0, P.hp)); P.hp -= d;
    if (!isBlock) { P.inv = 800; stop = Math.max(stop, T.hitstop * .6); emit('hurt', { dmg: d }); } else emit('chip', { dmg: d });
    if (P.hp <= 0) { P.hp = 0; P.dead = true; warns.length = 0; later.length = 0; emit('fallen'); emit('banner', { text: 'Fallen' }); over = { won: false }; overT = 0; }
    else if (d > 0 && pt) pt.onHurt();
  }
  function spendBlock(d) {
    if (P.blk <= 0 || d <= 0) return d;
    const a = Math.min(P.blk, d); P.blk -= a; emit('blockSpend', { v: a, left: P.blk }); if (pt) pt.onBlockSpend(a); return d - a;
  }
  function gainBlock(v) {
    const cap = Math.max(0, T.blockCap), was = P.blk; P.blk = Math.min(cap, P.blk + v);
    if (P.blk > was) emit('blockGain', { v: P.blk - was, now: P.blk });
  }
  function burnPlayer(d) {
    if (P.dead || d <= 0) return; d = spendBlock(d); if (d <= 0) return; stats.taken += Math.min(d, P.hp); P.hp -= d; emit('burn', { dmg: d }); if (T.hitCancel) cancelFocus();
    if (P.hp <= 0) { P.hp = 0; P.dead = true; emit('fallen'); emit('banner', { text: 'Fallen' }); over = { won: false }; overT = 0; }
    else if (pt) pt.onHurt();
  }
  function selfHurt(d) {
    if (P.dead || d <= 0) return; stats.taken += Math.min(d, P.hp); P.hp -= d; emit('hurt', { dmg: d }); if (T.hitCancel) cancelFocus();
    if (P.hp <= 0) { P.hp = 0; P.dead = true; warns.length = 0; later.length = 0; emit('fallen'); emit('banner', { text: 'Fallen' }); over = { won: false }; overT = 0; }
    else if (pt) pt.onHurt();
  }
  function parried() {
    P.pst = 0; P.pt = 0; P.deflT = gt; stats.parries++;
    if (mod('parryHeal')) { const hv = Math.min(mod('parryHeal'), P.max - P.hp); if (hv > 0) { P.hp += hv; emit('heal', { v: hv }); } }
    if (mod('parryEnergy')) energy = Math.min(5, energy + mod('parryEnergy'));
    stop = Math.max(stop, T.hitstop * 1.4); E.kb = 1; E.charge = 0; emit('deflect');
    addPosture(eff.postGain());
    if (pt) pt.onDeflect();
  }
  function guarded(w) {
    const d = Math.max(1, Math.round(w.dmg * (1 - T.blockCut)));
    P.pzT = 0; P.post += w.dmg * T.blockPost * multOf('blockPostMult');
    const bs = w.atk && w.atk.blockstun != null ? w.atk.blockstun : isRanged(w.atk) ? T.bstunRanged : T.bstunMelee;
    P.bstun = bs; P.rec = Math.max(P.rec, bs); stop = Math.max(stop, T.hitstop * .7); emit('guard', { dmg: d });
    hurtPlayer(d, true);
    if (P.post >= 100 && !P.dead) { P.post = 100; P.gbrk = T.gbreakMs; P.block = false; P.pst = 0; P.rec = Math.max(P.rec, T.gbreakMs); emit('pbreak'); emit('banner', { text: 'Your posture broke' }); }
  }

  const standing = (c, r) => (!P.dead && P.c === c && P.r === r) || occupied(c, r);
  const inPanel = (c, r) => T.hazards && c >= 0 && c <= 5 && r >= 0 && r <= 2 && !isHole(c, r);
  const crackOf = () => (T.crackMs > 0 ? { k: 'crack', t: T.crackMs, t0: T.crackMs } : lasting('crack'));
  function breakTile(c, r, ms = T.holeMs) {
    if (!inPanel(c, r)) return;
    if (standing(c, r)) { if (!(PAN[c][r] && PAN[c][r].k === 'crack')) { PAN[c][r] = crackOf(); emit('panel', { c, r, k: 'crack' }); } return; }
    PAN[c][r] = { k: 'hole', t: ms, t0: ms }; emit('panel', { c, r, k: 'hole' });
  }
  function crackTile(c, r) {
    if (!inPanel(c, r)) return;
    if (PAN[c][r] && PAN[c][r].k === 'crack') { if (!standing(c, r)) breakTile(c, r); return; }
    PAN[c][r] = crackOf(); emit('panel', { c, r, k: 'crack' });
  }
  const rowTiles = (r, c0, c1) => { const t = []; for (let c = c0; c <= Math.min(5, c1); c++) t.push([c, r]); return t; };
  function stepOff(c, r) { const p = panAt(c, r); if (T.crackStepBreak && p && p.k === 'crack') { PAN[c][r] = { k: 'hole', t: T.holeMs, t0: T.holeMs }; emit('panel', { c, r, k: 'hole' }); } }
  function leftOn(w) {
    const ts = w.spared || w.tiles, lv = w.atk && w.atk.leave;
    if (!lv || !lv.center) return ts;
    const [cc, cr] = w.at || (ts.length === 3 && ts.every(t => t[0] === ts[1][0]) ? ts[1] : ts[0]);
    return ts.filter(([c, r]) => c === cc && r === cr);
  }
  function leavePanels(tiles, lv) {
    if (!T.hazards || !lv) return;
    for (const [c, r] of tiles) {
      if (c < 0 || c > 2 || isHole(c, r)) continue;
      if (lv.k === 'fire') { PAN[c][r] = { k: 'fire', t: lv.ms || 2500, t0: lv.ms || 2500, tick: 0 }; emit('panel', { c, r, k: 'fire' }); continue; }
      if (lv.k === 'hole') breakTile(c, r, lv.ms || T.holeMs); else crackTile(c, r);
    }
  }

  function setCols() {
    const was = PCOL[1]; PCOL[1] = 2 + (stealT > 0 ? 1 : 0) - (lostT > 0 ? 1 : 0);
    if (PCOL[1] === was) return;
    emit('steal', { on: stealT > 0, border: PCOL[1] + 1 });
    if (P.c > PCOL[1] && !P.home) {
      const c = PCOL[1], r = [P.r, 0, 1, 2].find(y => !isHole(c, y) && !occupied(c, y)) ?? P.r;
      emit('cardStep', { from: [P.c, P.r], to: [c, r] }); mover.place(c, r);
    }
    for (const F of foes) withFoe(F, () => { if (!E.dead && E.c <= PCOL[1]) { const nc = [1, 2, 3].map(d => PCOL[1] + d).find(x => x <= 5 && !isHole(x, E.r) && !foes.some(G => G !== E && !G.dead && G.c === x && G.r === E.r)); if (nc) { E.fx = E.x; E.fy = E.y; E.c = nc; E.mt = 0; emit('enemyStep'); } }
    if (E.home && E.home.c <= PCOL[1]) E.home.c = PCOL[1] + 1; });
  }
  function steal(ms) { const won = !(lostT > 0); if (won) stealT = Math.max(stealT, ms); else lostT = 0; setCols(); return won; }
  function endSteal() { stealT = 0; setCols(); }
  function enemySteal(ms) { if (stealT > 0) stealT = 0; else lostT = Math.max(lostT, ms); setCols(); }
  function rip(a) {
    const ahead = E.c - 1 >= efront() && !panAt(E.c - 1, E.r) ? E.c - 1 : null, c = ahead ?? E.c;
    if (!T.hazards || (panAt(c, E.r) && ahead == null)) return null;
    if (ahead != null) { const ms = a.rip || T.holeMs; PAN[c][E.r] = { k: 'hole', t: ms, t0: ms }; emit('panel', { c, r: E.r, k: 'hole' }); } else crackTile(c, E.r);
    return c;
  }

  const eStepOff = stepOff;
  let blinkReady = 0;
  function blinkIn() {
    const tc = E.c - 1;
    if (gt < blinkReady || !P.block || E.dead || P.dead || P.r !== E.r || tc === P.c || tc < 0 || isHole(tc, P.r) || occupied(tc, P.r)) return false;
    const home = P.home || { c: P.c, r: P.r }; emit('blink', { who: 'p', from: [P.c, P.r], to: [tc, P.r] });
    mover.place(tc, P.r); P.home = home; stats.blinks++; blinkReady = gt + (T.blinkCd ?? 0);
    later.push({ at: gt + 300, fn: goHome }); return true;
  }
  function goHome() {
    const h = P.home; if (!h) return; P.home = null; if (P.dead) return;
    const c = Math.min(h.c, PCOL[1]); emit('blink', { who: 'p', from: [P.c, P.r], to: [c, h.r] }); mover.place(c, h.r);
  }

  const canAct = () => P.rec <= 0 && !mover.mv && !P.dead && !over;
  function cancelFocus() { if (focusP < 0) return; focusP = -1; focusHeld = false; emit('focusLost'); }
  const timeScale = () => focusP > 0 ? Math.pow(Math.max(0, 1 - focusP), T.focusCurve) : 1;
  const onTiles = (tiles, c, r) => tiles.some(([x, y]) => x === c && y === r);

  function useCard(slot) { return withFoe(focusFoe(), () => useCardOn(slot)); }
  function useCardOn(slot) {
    const i = slot == null ? sel : slot, cp = hand[i], c = def(cp);
    if (!c && pt && pt.emergency) { pt.strike(); return; }
    if (!c) { emit('nope', { slot: i }); return; }
    if (c.pt) { pt.use(i, cp, c); return; }
    if (c.unplayable) { emit('nope', { slot: i }); emit('banner', { text: c.n + ' cannot be played' }); return; }
    if (c.spell && !c.silence) { emit('nope', { slot: i }); return; }
    if (c.reverse && !E.last) { emit('nope', { slot: i }); return; }
    const cost = T.energyOn ? c.cost || 0 : 0;
    if (energy < cost) { emit('nope', { slot: i }); emit('banner', { text: 'Not enough energy' }); return; }
    energy -= cost; cancelFocus(); stats.cards++;
    const silenced = silenceNext; silenceNext = false;
    P.rec = T.recovery; P.act = { k: c.anim || 'slash', t0: gt, card: c };
    const blink = (c.anim === 'slash' || c.anim === 'thrust') && c.dmg > 0;
    let from = null;
    if (c.shape === 'dash') {
      from = { c: P.c, r: P.r }; const home = P.home || from, to = !E.dead && E.r === P.r && E.c === 5 ? 4 : 5;
      emit('blink', { who: 'p', from: [P.c, P.r], to: [to, P.r], dash: true }); mover.place(to, P.r); P.home = home;
      P.rec = Math.max(P.rec, T.dashMs + 60); later.push({ at: gt + T.dashMs, fn: goHome });
    } else if (!(blink && blinkIn()) && c.step) {
      const nc = Math.max(0, Math.min(PCOL[1], P.c + c.step));
      if (nc !== P.c && !isHole(nc, P.r) && !occupied(nc, P.r)) { stepOff(P.c, P.r); emit('cardStep', { from: [P.c, P.r], to: [nc, P.r] }); mover.place(nc, P.r); }
    }
    hand[i] = null; (c.exhaust || silenced ? exhausted : discard).push(...(cp.parts || [cp]));
    if (silenced) { removed.push(...(cp.parts || [cp]).map(x => x.uid)); emit('silenced', { card: c }); }
    if (c.silence) { silenceNext = true; emit('silence'); }
    for (let k = 1; k < 5; k++) { const j = (i + k) % 5; if (hand[j]) { sel = j; break; } }
    emit('card', { card: c, slot: i, anim: c.anim || 'slash' });
    if (c.energy && T.energyOn) energy = Math.min(5, energy + c.energy);
    if (c.calm) { P.post = 0; P.gbrk = 0; emit('num', { who: 'p', text: 'CALM', cls: 'calm' }); }
    if (c.flask) { FL.n += c.flask; emit('num', { who: 'p', text: '+' + c.flask + ' FLASK', cls: 'flask' }); }
    if (c.guard) { P.guard = Math.min(.95, c.guard); P.guardT = c.guardMs || 1500; emit('ward'); }
    if (c.block) gainBlock(c.block);
    if (c.heal) { const hv = Math.min(c.heal, P.max - P.hp); P.hp += hv; emit('heal', { v: hv }); }
    if (c.steal) steal(c.steal);
    if (c.selfDmg) {
      selfHurt(c.selfDmg); if (P.dead || E.dead) return;
      emit('burst', { card: c, tiles: [[E.c, E.r]] }); hitEnemy(c.dmg); return;
    }
    if (c.reverse) {
      const t = E.last.tiles.map(([x, y]) => [5 - x, y]).filter(([x, y]) => x >= 0 && x <= 5 && y >= 0 && y <= 2);
      emit('burst', { card: c, tiles: t }); 
      if (!E.dead && onTiles(t, E.c, E.r)) hitEnemy(Math.round(E.last.dmg * c.reverse)); else emit('whiff');
      return;
    }
    if (!c.dmg) return;
    const o = from || { c: P.c, r: P.r }, tiles = cardTiles(c, o.c, o.r), hits = Math.max(1, c.hits || 1), c0 = o.c, r0 = o.r;
    const lead = T.hitOnStrike ? STRIKE[c.anim || 'slash'] || 0 : 0;
    for (let h = 0; h < hits; h++) { const go = () => cardHit(c, tiles, c0, r0); if (h === 0 && !lead) go(); else later.push({ at: gt + lead + MULTI_MS * h, fn: go }); }
  }
  function kick() {
    if (!T.kickOn) return;
    cancelFocus(); P.rec = T.kickRec; P.act = { k: 'kick', t0: gt, card: null }; stats.kicks++;
    const c = P.c + 1, r = P.r; emit('kick', { c, r });
    if (T.hitOnStrike) later.push({ at: gt + STRIKE.kick, fn: () => kickHit(c, r) }); else kickHit(c, r);
  }
  function kickHit(c, r) {
    const F = foeAt(c, r), d = Math.max(0, Math.round(T.kickDmg));
    if (!F) { if (!(pt && pt.hitTile(c, r, d, { indirect: true, src: 'kick' }))) emit('whiff'); return; }
    withFoe(F, () => {
      if (E.stance > 0 && E.boss && E.boss.onStanceHit(false)) { emit('num', { who: 'e', text: 'GUARD', cls: 'guard' }); return; }
      if (pt) pt.hitTile(c, r, d, { indirect: true, src: 'kick' }); else hitEnemy(d, true);
    });
  }
  function cardHit(c, tiles, c0, r0) {
    if (c.shape === 'wave') {
      let done = false;
      for (let k = c0 + 1; k < 6; k++) later.push({ at: gt + (k - c0 - 1) * T.waveMs, fn: () => {
        if (done) return; if (isHole(k, r0)) { done = true; return; }
        emit('wave', { card: c, c: k, r: r0 });
        if (c.breaks && k >= efront()) crackTile(k, r0);
        if (!E.dead && E.c === k && E.r === r0) { done = true; resolve(true, c); } else if (k === 5) emit('whiff'); } });
      return;
    }
    if (c.shape === 'crack') {
      const fc = c0 + 1; if (fc > 5 || isHole(fc, r0)) { emit('whiff'); return; }
      breakTile(fc, r0, c.hole || T.holeMs);
      const hit = !E.dead && E.r === r0 && E.c >= fc;
      emit('shot', { card: c, r: r0, c0: fc, c1: hit ? E.c : 6, kind: 'slab' }); resolve(hit, c); return;
    }
    if (c.shape === 'dash') { const hit = !E.dead && onTiles(tiles, E.c, E.r); if (hit) emit('slashFx', { card: c, tiles: [[E.c, E.r]], kind: 'long' }); resolve(hit, c); return; }
    if (c.fx === 'shot') { const hit = !E.dead && onTiles(tiles, E.c, E.r); emit('shot', { card: c, r: r0, c0, c1: hit ? E.c : 6, kind: c.hits > 1 ? 'pellet' : 'ball' }); resolve(hit, c); return; }
    if (c.fx === 'spike') { emit('spike', { card: c, tiles }); resolve(!E.dead && onTiles(tiles, E.c, E.r), c); return; }
    if (c.fx === 'lob' || /^lob/.test(c.shape || '')) {
      const t = tiles.length ? tiles : [[c0 + 3, r0]];
      emit('lob', { card: c, from: [c0, r0], to: t[0], ms: c.lobMs ?? LOB_MS });
      later.push({ at: gt + (c.lobMs ?? LOB_MS), fn: () => { emit('burst', { card: c, tiles: t }); resolve(!E.dead && onTiles(t, E.c, E.r), c); } });      return;
    }
    if (c.shape === 'row' || c.fx === 'beam') { const hit = !E.dead && onTiles(tiles, E.c, E.r); emit('beam', { card: c, r: r0, c0, c1: hit ? E.c : 6 }); resolve(hit, c); return; }
    
    if (c.fx === 'burst') emit('burst', { card: c, tiles }); else emit('slashFx', { card: c, tiles, kind: c.fx === 'wide' ? 'wide' : c.fx === 'thrust' ? 'long' : 'slash' });
    resolve(!E.dead && onTiles(tiles, E.c, E.r), c);
  }

  function guardDown() {
    if (pt && pt.onDefend()) P.rec = 0;
    if (P.gbrk > 0 || P.dead || over) { emit('fail'); return; }
    if (FL.drinkT >= 0) { emit('fail'); return; }
    cancelFocus(); P.block = true;
    if (gt - P.lastPress >= T.parryWhiff) { P.pst = 1; P.pt = eff.parryWin(); }
    P.lastPress = gt; emit('raise');
  }
  function dodge() {
    if (!T.dodgeOn) return;
    if (pt && pt.onDefend()) P.rec = 0;
    if (pt && pt.locked) { emit('fail'); return; }
    if (dodgeCd > 0 || P.rec > 0 || P.dead || over || FL.drinkT >= 0) return;
    cancelFocus(); dodgeT = T.dodgeIf; dodgeCd = eff.dodgeCd(); emit('dodge');
  }
  function drink() {
    if (FL.drinkT >= 0 || focusP >= 0 || P.dead || over) return;
    if (P.block) { emit('fail'); return; }
    if (FL.n <= 0) { emit('fail'); emit('banner', { text: 'No flasks left' }); return; }
    if (T.punish && E.def.punish && !E.dead && E.broken <= 0 && !warns.length) E.atkCd = Math.min(E.atkCd, E.def.punish);
    FL.n--; FL.drinkT = 0; FL.healed = false; stats.flasks++; emit('drink');
  }

  const room = () => hand.filter(x => !x).length;
  function openDraft() {
    draft.open = true; focusHeld = false; focusP = -1; buf.length = 0;
    if (P.blk > 0) { P.blk = 0; emit('blockClear'); }
    if (pt && pt.onDraftOpen(() => { fillDraft(); emit('draftOpen'); })) { draft.hand = draft.hand.filter(Boolean); emit('draftOpen'); return; }
    fillDraft(); emit('draftOpen');
  }
  function fillDraft() {
    const n = eff.dealt(); while (draft.hand.length < n) draft.hand.push(null);
    const open = []; for (let i = 0; i < n; i++) if (!draft.hand[i]) open.push(i);
    const cut = pt ? pt.takeLostDraw() : 0, take = open.length ? Math.max(1, open.length - cut) : 0;
    for (const i of open.slice(0, take)) draft.hand[i] = drawCard() || null;
    for (const i of open.slice(take).reverse()) draft.hand.splice(i, 1);
    if (open.length > take) emit('banner', { text: `Lost Hour: ${open.length - take} fewer card${open.length - take === 1 ? '' : 's'}` });
    for (let i = draft.hand.length - 1; i >= n; i--) if (!draft.hand[i]) draft.hand.splice(i, 1);
    if (nextDraw) { dealIn(drawN(nextDraw)); nextDraw = 0; }
    offerEmber();
    draft.discarding = 0; draft.thenDraw = 0;
    draft.sel = []; draft.src = -1; draft.msg = ''; draft.cur = Math.max(0, draft.hand.findIndex(x => x));
  }
  function offerEmber() {
    if (!pt || !T.emberOn || !cards.pt_last_ember) return;
    const has = [...draft.hand, ...hand].some(cp => cp && cp.id === 'pt_last_ember');
    if (lab && T.emberLab) { if (!has) { draft.hand.push(copy('pt_last_ember', cards, { rand })); emit('emberDeal'); } return; }
    if (emberDealt || has || P.hp / P.max >= T.emberGate || rand() >= T.emberChance) return;
    emberDealt = true; draft.hand.push(copy('pt_last_ember', cards, { rand })); emit('emberDeal');
  }
  function playerStop(ms, info = {}) {
    dimT = dimMs = Math.max(1, ms); dimA = null; dimFoe = null; dimP = info;
    emit('dim', { ...info, ms: dimMs, player: true });
  }
  const picked = () => draft.sel.map(i => draft.hand[i]);
  function dealIn(cps) { for (const cp of cps) { const k = draft.hand.indexOf(null); if (k >= 0) draft.hand[k] = cp; else draft.hand.push(cp); } }
  function drawN(n) { const out = []; for (let k = 0; k < n; k++) { const cp = drawCard(); if (cp === false) continue; if (!cp) break; out.push(cp); } return out; }
  function drawSwords(n) {
    const out = [];
    for (const pile of [draw, discard]) for (let k = 0; k < pile.length && out.length < n; ) { if (def(pile[k]) && def(pile[k]).sword) out.push(pile.splice(k, 1)[0]); else k++; }
    return out;
  }
  function takeOut(i) { const cp = draft.hand[i]; draft.hand[i] = null; draft.sel = draft.sel.filter(k => k !== i); if (draft.src === i) draft.src = -1; discard.push(...(cp.parts || [cp])); return cp; }
  function castSpell(i) {
    const cp = draft.hand[i], c = def(cp); takeOut(i); draft.msg = ''; emit('spell', { id: c.id, at: i });
    if (c.discard) { const left = draft.hand.filter(Boolean).length; draft.discarding = Math.min(c.discard, left); draft.thenDraw = c.draw || 0; if (!draft.discarding) finishDiscard(); else draft.msg = `Discard ${draft.discarding}`; return; }
    if (c.draw) dealIn(drawN(c.draw));
    if (c.drawSword) dealIn(drawSwords(c.drawSword));
    if (c.drawNext) nextDraw += c.drawNext;
    if (c.purge) {
      for (let k = draw.length - 1; k >= 0; k--) if (!(def(draw[k]) && def(draw[k]).spell)) discard.push(draw.splice(k, 1)[0]);
    }
    draft.cur = Math.max(0, draft.hand.findIndex(x => x));
  }
  function finishDiscard() { draft.discarding = 0; draft.msg = ''; dealIn(drawN(draft.thenDraw)); draft.thenDraw = 0; draft.cur = Math.max(0, draft.hand.findIndex(x => x)); }
  function draftPick(i = draft.cur) {
    const cp = draft.hand[i]; if (!cp) return;
    if (draft.discarding > 0) {
      takeOut(i); emit('discard', { at: i }); draft.discarding--;
      if (draft.discarding > 0 && draft.hand.some(x => x)) draft.msg = `Discard ${draft.discarding}`; else finishDiscard();
      return;
    }
    if (def(cp) && def(cp).type === 'curse') { emit('fail'); draft.msg = `${def(cp).n} is a curse. It can't be readied`; return; }
    if (def(cp) && def(cp).spell && def(cp).pt) { pt.cast(i); return; }
    if (def(cp) && def(cp).spell && !def(cp).silence) { castSpell(i); return; }
    const k = draft.sel.indexOf(i);
    if (k >= 0) { draft.sel.splice(k, 1); emit('select', { on: false }); return; }
    if (draft.sel.length >= room()) { emit('fail'); draft.msg = 'Your hand is full'; return; }
    if (T.codes && !compatible([...picked(), cp])) { emit('fail'); draft.msg = 'Pick the same card, or cards with the same code'; return; }
    draft.sel.push(i); draft.msg = ''; emit('select', { on: true });
  }
  const fusionOf = (a, b) => { for (const [x, y, r] of fusions) if ((x === a.id && y === b.id) || (x === b.id && y === a.id)) return r; return null; };
  function draftCombine(i = draft.cur) {
    if (draft.discarding > 0) { emit('fail'); return; }
    const cp = draft.hand[i]; draft.msg = ''; if (!cp) { emit('fail'); return; }
    if (draft.src < 0) { draft.src = i; emit('raise'); return; }
    if (draft.src === i) { draft.src = -1; emit('select', { on: false }); return; }
    const a = draft.hand[draft.src], r = fusionOf(a, cp);
    if (!r) { emit('fail'); draft.msg = `${def(a).n} and ${def(cp).n} don't combine`; return; }
    const f = { ...copy(r, cards), up: a.up || cp.up, code: WILD, parts: [...(a.parts || [a]), ...(cp.parts || [cp])] };
    const at = draft.src; draft.hand[at] = f; draft.hand[i] = null;
    draft.sel = draft.sel.filter(k => k !== at && k !== i); draft.cur = at; draft.src = -1; emit('fuse', { at });
  }
  function draftConfirm() {
    if (draft.discarding > 0) { emit('fail'); return; }
    if (pt) pt.onDraftClose();
    const chosen = picked();
    draft.sel.forEach(i => { draft.hand[i] = null; });
    let k = 0; for (let i = 0; i < 5 && k < chosen.length; i++) if (!hand[i]) hand[i] = chosen[k++];
    draft.open = false; boutT = 0; bouts++;
    if (!hand.some(x => x) && !draw.length && !discard.length) emit('banner', { text: 'Deck spent' });
    if (!hand[sel]) { const j = hand.findIndex(x => x); sel = j < 0 ? 0 : j; }
    if (T.turnBanner) intro = T.turnMs; emit('bout', { n: bouts });
  }
  function draftMove(d) { const n = draft.hand.length; draft.cur = (draft.cur + d + n) % n; draft.msg = ''; }

  function miniWin(text) { warns.length = 0; later.length = 0; emit('miniWin'); emit('banner', { text, big: true }); over = { won: true }; overT = 0; }
  function hurtPup(d) {
    pup.hp = Math.max(0, pup.hp - d); emit('pupHit', { c: pup.c, r: pup.r, dmg: d, hp: pup.hp });
    if (pup.hp <= 0) { warns.length = 0; later.length = 0; emit('pupDown', { c: pup.c, r: pup.r }); emit('banner', { text: 'The pup fell', big: true }); over = { won: false }; overT = 0; }
  }
  function pupHop() {
    const safe = [];
    for (let c = 0; c <= 2; c++) for (let r = 0; r < 3; r++) if (!isHole(c, r)) safe.push([c, r]);
    if (!safe.length) return;
    const cost = ([c, r]) => (c === pup.c ? 0 : 10) + Math.abs(c - pup.c) * 3 + Math.abs(r - pup.r) + rand() * .5;
    const [c, r] = safe.sort((a, b) => cost(a) - cost(b))[0], from = [pup.c, pup.r];
    pup.c = c; pup.r = r; emit('pupHop', { from, to: [c, r] });
  }
  function pickAttack() {
    let list = [...(E.def.attacks || []), ...(E.p2 && E.def.phase2 ? E.def.phase2.attacks || [] : [])];
    const al = list.filter(a => !a.aligned || P.r === E.r); if (al.length) list = al;
    let x = rand() * list.reduce((s, a) => s + (a.w || 1), 0);
    for (const a of list) { x -= a.w || 1; if (x <= 0) return a; }
    return list[0];
  }
  function patTiles(a) {
    const pc = aim ? aim[0] : P.c, pr = aim ? aim[1] : P.r, F = front(), inb = ([c, r]) => c >= 0 && c <= F && r >= 0 && r < 3, p = a.pattern || 'target';
    const line = r => Array.from({ length: F + 1 }, (_, c) => [c, r]);
    if (a.tiles) return a.tiles.filter(inb);
    switch (p) {
      case 'target': case 'blink': return [[pc, pr]];
      case 'enemyRow': return line(E.r);
      case 'playerRow': return line(pr);
      case 'playerCol': return [[pc, 0], [pc, 1], [pc, 2]];
      case 'cross': return [[pc, pr], [pc - 1, pr], [pc + 1, pr], [pc, pr - 1], [pc, pr + 1]].filter(inb);
      case 'around': { const t = []; for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) t.push([pc + dc, pr + dr]); return t.filter(inb); }
      case 'checker': { const par = rand() < .5 ? 0 : 1, t = []; for (let c = 0; c <= F; c++) for (let r = 0; r < 3; r++) if ((c + r) % 2 === par) t.push([c, r]); return t; }
      case 'col0': case 'col1': case 'col2': { const c = +p[3]; return [[c, 0], [c, 1], [c, 2]]; }
      case 'front': return [[F, 0], [F, 1], [F, 2]];
    }
    const m = /^random(\d)$/.exec(p);
    if (m) { const all = []; for (let c = 0; c <= F; c++) for (let r = 0; r < 3; r++) if (c !== pc || r !== pr) all.push([c, r]); return [[pc, pr], ...shuffle(all).slice(0, +m[1] - 1)]; }
    return [[pc, pr]];
  }
  const enemyBusy = () => later.some(l => l.enemy && l.foe === E);
  function bossWarn(mv, tiles, dur, at) {
    const a = { ...mv, windup: Math.round(dur) }, dmg = Math.round(mv.dmg * T.enemyDmg * (E.dmgMult || 1));
    warns.push({ parryable: mv.parryable !== false, guardable: mv.guard !== false, atk: a, rep: 0, dmg, tiles, t: 0, dur, at });
    E.charge = dur; E.cT0 = gt; E.atk = a; E.last = { tiles, dmg, name: mv.name }; emit('warn', { atk: a });
  }
  function bossMove(c, r) { eStepOff(E.c, E.r); E.fx = E.x; E.fy = E.y; E.c = c; E.r = r; E.mt = 0; emit('enemyStep'); }
  const bossFree = (c, r) => c >= efront() && c <= 5 && r >= 0 && r <= 2 && !isHole(c, r) && !(P.c === c && P.r === r) && !foeAt(c, r) && !doorAt(c, r) && !(pt && pt.propAt(c, r));
  function enemyAttack(a, rep = 0, seeked = false, dimmed = false) {
    if (ammo != null && ammo <= 0) return;
    a = a || pickAttack(); if (!a) return;
    if (a.seek && T.seek && !rep && !seeked && E.r !== P.r && !otherAt(E.c, P.r)) {
      const ms = (E.def.move && E.def.move.ms) || 140; E.fx = E.x; E.fy = E.y; E.r = P.r; E.mt = 0; emit('enemyStep');
      later.push({ at: gt + ms + 60, enemy: true, fn: () => { if (!E.dead && E.broken <= 0 && !P.dead) enemyAttack(a, 0, true); } });
      return;
    }
    if (a.dim && T.dimOn && !rep && !dimmed) {
      dimT = dimMs = Math.max(100, a.dimMs || T.dimMs); dimA = a; dimFoe = E; E.atk = a; emit('dim', { atk: a, ms: dimMs }); return;
    }
    if (!rep) aim = pup && !pup.gone && pup.hp > 0 && rand() < T.miniPupAim ? [pup.c, pup.r] : null;
    if (ammo != null) { ammo--; emit('ammo', { left: ammo }); }
    const dur = rep ? Math.max(420, Math.round(a.windup * .6)) : a.windup, dmg = Math.round(a.dmg * T.enemyDmg * (E.dmgMult || 1));
    const base = { parryable: a.parryable !== false, guardable: a.guard !== false, atk: a, rep, dmg };
    if (a.pattern === 'wave') {
      const row = a.row === 'player' ? (aim ? aim[1] : P.r) : E.r, tr = a.travel || 220;
      for (let k = 0; k <= front(); k++) warns.push({ ...base, tiles: [[front() - k, row]], t: 0, dur: dur + k * tr, sub: k > 0, wave: true });
    } else warns.push({ ...base, tiles: patTiles(a), t: 0, dur });
    if (!rep) E.last = { tiles: warns.filter(w => w.atk === a && !w.rep).flatMap(w => w.tiles), dmg, name: a.name || a.id };
    E.charge = dur; E.cT0 = gt; E.atk = a; emit('warn', { atk: a });
    if (a.rip && !rep) E.ripC = rip(a);
  }
  function enemyLand(w) {
    const a = w.atk; E.atk = a; E.swing = Math.max(390, (a && a.recovery) || 0); E.swT0 = gt;
    if (a && a.pattern === 'blink' && !E.dead) {
      const [tc, tr] = w.tiles[0]; let lc = Math.max(efront(), tc + 1); if (P.c === lc && P.r === tr) lc++;
      while (lc <= 5 && (isHole(lc, tr) || otherAt(lc, tr))) lc++;
      if (lc <= 5 && (lc !== E.c || tr !== E.r)) { emit('blink', { who: 'e', from: [E.c, E.r], to: [lc, tr] }); E.home = E.home || { c: E.c, r: E.r }; E.c = lc; E.r = tr; E.x = E.fx = lc; E.y = E.fy = tr; E.mt = 1; }
    }
    emit('land', { tiles: w.tiles, atk: a, defl: w.defl || null }); leavePanels(leftOn(w), a && a.leave);
    if (a && a.rip) { const hit = !P.dead && P.r === E.r; emit('shot', { r: E.r, c0: E.ripC ?? E.c, c1: hit ? P.c : -1, kind: 'slab', foe: true }); E.ripC = null; }
    if (a && a.steal && !E.dead) enemySteal(a.steal);
    if (a && a.repeat && w.rep < a.repeat.n && !E.dead && E.broken <= 0 && !P.dead) later.push({ at: gt + (a.repeat.gap || 260), enemy: true, fn: () => { if (!E.dead && E.broken <= 0 && !P.dead) enemyAttack(a, w.rep + 1); } });
    else if (a && a.then && !w.wave && !E.dead && E.broken <= 0 && !P.dead) later.push({ at: gt + (a.then.gap || 260), enemy: true, fn: () => { if (!E.dead && E.broken <= 0 && !P.dead) enemyAttack(a.then); } });
  }

  function press(a) {
    if (over) return;
    if (mini && mini.noAttack && (a === 'focus' || a === 'kick' || a === 'use' || a === 'prev' || a === 'next' || /^s\d$/.test(a))) return;
    if (dimP && dimT > 0) return;
    if (draft.open) {
      if (pt && pt.draftPress(a)) return;
      if (a === 'left' || a === 'prev') draftMove(-1); else if (a === 'right' || a === 'next') draftMove(1);
      else if (a === 'pick' || a === 'use' || a === 'flask') draftPick(); else if (a === 'combine') draftCombine(); else if (a === 'go') draftConfirm();
      else if (/^s\d$/.test(a)) { const i = +a[1]; if (i < draft.hand.length) { draft.cur = i; draftPick(i); } }
      return;
    }
    if (intro > 0) return;
    if (pt && pt.targeting && pt.press(a)) return;
    if (a === 'focus') { if (!focusHeld) { focusHeld = true; nrWarned = false; } return; }
    if (a === 'flask') { if (!draft.open) drink(); return; }
    if (FL.drinkT >= 0 && (a === 'use' || a === 'guard' || a === 'dodge' || a === 'kick' || /^s\d$/.test(a))) { emit('fail'); return; }
    if (a === 'kick') { if (T.kickOn) buf.push({ kick: true, t: gt }); return; }
    if (a === 'dodge') return dodge();
    if (a === 'guard') return guardDown();
    if (a === 'prev' || a === 'next') { const d = a === 'next' ? 1 : -1; for (let k = 1; k <= 5; k++) { const j = (sel + d * k + 25) % 5; if (hand[j]) { sel = j; emit('select'); break; } } return; }
    if (a === 'use') buf.push({ slot: null, t: gt }); else if (/^s\d$/.test(a)) buf.push({ slot: +a[1], t: gt });
  }
  function release(a) {
    if (a === 'guard') P.block = false;
    if (a === 'focus') focusHeld = false;
  }

  function landWarn(w) {
    const onKit = onTiles(w.tiles, P.c, P.r) && !P.dead, defl = onKit && P.pst === 1 && w.parryable;
    if (defl) { w.spared = w.tiles.filter(([c, r]) => c !== P.c || r !== P.r); w.defl = [P.c, P.r]; }
    
    if (onKit) {
      if (defl) parried(w);
      else if (P.block && P.gbrk <= 0 && dodgeT <= 0 && w.guardable) guarded(w);
      else if (dodgeT > 0) emit('evade');
      else if (P.inv <= 0) hurtPlayer(w.dmg);
    }
    if (pup && !pup.gone && pup.hp > 0 && onTiles(w.tiles, pup.c, pup.r)) { if (!P.dead && P.c === pup.c && P.r === pup.r) emit('pupSafe', { c: pup.c, r: pup.r }); else hurtPup(w.dmg); }
    if (door && door.hp > 0 && onTiles(w.tiles, door.c, door.r)) { door.hp--; emit(door.hp > 0 ? 'doorHit' : 'doorBreak', { c: door.c, r: door.r, hp: door.hp }); }
    if (pt) pt.onLand(w);
    if (!w.sub) enemyLand(w);
    else { emit('land', { tiles: w.tiles, atk: w.atk, sub: true, defl: w.defl || null }); leavePanels(leftOn(w), w.atk && w.atk.leave);
      const a = w.atk; if (a && a.then && !warns.some(x => x.wave) && !E.dead && E.broken <= 0 && !P.dead) later.push({ at: gt + (a.then.gap || 260), enemy: true, fn: () => { if (!E.dead && E.broken <= 0 && !P.dead) enemyAttack(a.then); } }); }
  }
  function foeTick(dt) {
    if (E.home && E.home.c < efront()) E.home.c = efront();
    const ED = E.def, gapM = T.atkGap / 1900 * (E.p2 && ED.phase2 ? ED.phase2.gapMult || 1 : 1);
    if (!E.dead && !P.dead) {
      if (E.home && E.swing <= 0 && E.broken <= 0 && otherAt(E.home.c, E.home.r)) E.home = null;
      if (E.home && E.swing <= 0 && E.broken <= 0) { const h = E.home; E.home = null; emit('blink', { who: 'e', from: [E.c, E.r], to: [h.c, h.r] }); E.c = h.c; E.r = h.r; E.x = E.fx = h.c; E.y = E.fy = h.r; E.mt = 1; }
      if (ED.phase2 && !E.p2 && E.hp <= E.max * (ED.phase2.at || .5)) { E.p2 = true; if (ED.phase2.banner) emit('banner', { text: ED.phase2.banner, big: true }); emit('phase2'); }
      const mv = ED.move;
      if (mv && !ED.seqs && T.enemyMove && !E.home && E.charge <= 0 && E.broken <= 0 && !(E.swing > 0) && !enemyBusy()) {
        E.moveCd -= dt;
        if (E.moveCd <= 0) {
          const evr = mv.every || [800, 1700]; E.moveCd = evr[0] + rand() * (evr[1] - evr[0]);
          const o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [E.c + a, E.r + b])
            .filter(([c, r]) => c >= efront() && c <= 5 && r >= 0 && r <= 2 && !isHole(c, r) && !(P.c === c && P.r === r) && !foeAt(c, r) && !(pt && pt.propAt(c, r)));
          if (o.length) { const [c, r] = o[rand() * o.length | 0]; eStepOff(E.c, E.r); E.fx = E.x; E.fy = E.y; E.c = c; E.r = r; E.mt = 0; emit('enemyStep'); }
        }
      }
      if (ED.seqs && E.boss && T.enemyAtk && aiOn) E.boss.tick(dt);
      if (T.enemyAtk && aiOn && E.broken <= 0 && !ED.seqs) {
        E.atkCd -= dt;
        if (E.atkCd <= 0 && !E.home && (!foeWarns() || ED.overlap) && !enemyBusy() && !(duo() && othersWarn())) { const g = ED.gap || [1900, 3400]; E.atkCd = (g[0] + rand() * (g[1] - g[0])) * gapM * (duo() ? 1 / Math.max(.05, T.duoAtkRate) : 1); enemyAttack(); }
      }
    }
    if (ED.ptGuard && !E.dead) {
      if (E.charge > 0 || E.swing > 0 || foeWarns() || enemyBusy()) { E.guarding = 0; E.openT = ED.ptGuard.open || 900; }
      else if (E.openT > 0) { E.openT -= dt; E.guarding = 0; }
      else E.guarding = E.guardOff > 0 || E.broken > 0 ? 0 : 1;
    }
    if (E.mt < 1) { E.mt = Math.min(1, E.mt + dt / ((ED.move && ED.move.ms) || 130)); const e = 1 - Math.pow(1 - E.mt, 3); E.x = E.fx + (E.c - E.fx) * e; E.y = E.fy + (E.r - E.fy) * e; }
    if (E.broken > 0) { E.broken -= dt; if (E.broken <= 0) { E.broken = 0; E.post = 0; emit('banner', { text: 'Recovered' }); } }
    else { E.postT += dt; if (E.postT > 1500) E.post = Math.max(0, E.post - dt * .012); }
    E.charge = Math.max(0, E.charge - dt); E.swing = Math.max(0, E.swing - dt); E.flash = Math.max(0, E.flash - dt / 110); E.kb = Math.max(0, E.kb - dt / 160);

  }
  function update(dt, dirPressed = [], dirHeld = null) {
    if (draft.open) return;
    if (over) { overT += dt; return; }
    if (dimT > 0) {
      dimT -= dt; if (dimT > 0) return;
      if (dimP) { dimT = 0; dimP = null; emit('dimEnd', { player: true }); return; }
      dimT = 0; const a = dimA, F = dimFoe || foes[0]; dimA = null; dimFoe = null; withFoe(F, () => { emit('dimEnd'); if (a && !E.dead && !P.dead) enemyAttack(a, 0, true, true); }); return;
    }
    if (stop > 0) { stop = Math.max(0, stop - dt); return; }
    if (intro > 0) { intro = Math.max(0, intro - dt); return; }
    if (focusHeld && focusP < 0) {
      if (boutT >= eff.boutMs() && FL.drinkT < 0 && P.pst !== 1) { focusP = 0; emit('focusStart'); }
      else if (!nrWarned) { nrWarned = true; if (boutT < eff.boutMs()) emit('banner', { text: 'Focus not ready' }); }
    }
    if (focusP >= 0) {
      if (focusHeld) { focusP += dt / T.focusMs; if (focusP >= 1) { openDraft(); return; } }
      else { focusP = T.focusDrainMs > 0 ? focusP - dt / T.focusDrainMs : -1; if (focusP <= 0) focusP = -1; }
    }
    dt *= timeScale();
    gt += dt; boutT += dt;
    dodgeT = Math.max(0, dodgeT - dt); dodgeCd = Math.max(0, dodgeCd - dt);

    if (FL.drinkT >= 0) {
      FL.drinkT += dt;
      if (!FL.healed && FL.drinkT >= T.drinkMs * .55) { FL.healed = true; const hv = Math.min(eff.flaskHeal(), P.max - P.hp); P.hp += hv; emit('heal', { v: hv, flask: true }); }
      if (FL.drinkT >= T.drinkMs) FL.drinkT = -1;
    }

    const slow = FL.drinkT >= 0 ? T.slowMult : 1;
    lastHeld = dirHeld;
    const free = P.rec <= 0 && !P.block && P.gbrk <= 0 && !P.dead && !(pt && (pt.locked || pt.targeting));
    mover.update(dt / slow, free ? dirPressed : [], free ? dirHeld : null);
    for (const e of mover.events.splice(0)) { if (e.k === 'land') stepOff(e.from[0], e.from[1]); emit('p' + e.k, e); }

    P.rec = Math.max(0, P.rec - dt); P.inv = Math.max(0, P.inv - dt);
    if (stealT > 0) { stealT -= dt; if (stealT <= 0) endSteal(); }
    if (lostT > 0) { lostT -= dt; if (lostT <= 0) { lostT = 0; setCols(); } }
    if (P.guardT > 0) { P.guardT -= dt; if (P.guardT <= 0) { P.guardT = 0; P.guard = 0; } }
    for (const l of later.filter(l => gt >= l.at)) { const k = later.indexOf(l); if (k < 0) continue; later.splice(k, 1); if (l.foe && l.foe.dead && l.enemy) continue; withFoe(l.foe || foes[0], l.fn); }
    if (pt) pt.update(dt, dirPressed);
    if (P.pst === 1) { P.pt -= dt; if (P.pt <= 0) { P.pst = 0; P.pt = 0; } }
    if (P.bstun > 0) { P.bstun -= dt; if (P.bstun <= 0) { P.bstun = 0; if (foes.some(G => G.swing > 0) && !P.dead) emit('open'); } }
    if (P.gbrk > 0) { P.gbrk -= dt; if (P.gbrk <= 0) { P.gbrk = 0; P.post = 0; } }
    else if (P.post > 0) { P.pzT += dt; if (P.pzT > 600) P.post = Math.max(0, P.post - dt * T.postRegen / 1000); }

    while (buf.length) {
      if (canAct()) { const a = buf.shift(); if (a.kick) kick(); else useCard(a.slot); continue; }
      if (gt - buf[0].t > T.buffer) { buf.shift(); continue; }
      break;
    }
    if (T.energyOn) energy = Math.min(5, energy + dt / (T.regen * 1000 * multOf('regenMult')));

    for (const F of foes) withFoe(F, () => foeTick(dt));
    for (let i = warns.length - 1; i >= 0; i--) {
      const w = warns[i]; if (!w) continue; w.t += dt; if (w.t < w.dur) continue;
      warns.splice(i, 1);
      withFoe(w.foe || foes[0], () => landWarn(w));
    }
    if (pup && !pup.gone && pup.hp > 0 && !over) {
      if (isHole(pup.c, pup.r)) pupHop();
      pup.t -= dt;
      if (pup.t <= 0) { const from = [pup.c, pup.r]; pup.c--; pup.t = pup.runMs; emit('pupRun', { from, to: [pup.c, pup.r] }); if (pup.c < 0) { pup.gone = true; miniWin('The pup is safe'); } }
    }
    if (ammo != null && ammo <= 0 && !over && !P.dead && !warns.length && !later.some(l => l.enemy) && dimT <= 0) miniWin(mini.won || 'Survived');
    for (let c = 0; c < 6; c++) for (let r = 0; r < 3; r++) {
      const q = PAN[c][r]; if (!q) continue; q.t -= dt;
      if (q.k === 'fire' && P.c === c && P.r === r && !P.dead && dodgeT <= 0) { q.tick -= dt; if (q.tick <= 0) { q.tick = 500; burnPlayer(T.fireTick); } }
      if (q.t <= 0) { PAN[c][r] = null; emit('panel', { c, r, k: null, quiet: true }); }
    }
  }

  pt = createPt({
    P, get E() { return E; }, setE: F => { E = F; }, foes, foeAt, nearestFoe, PAN, hand, draft, later, emit, cards, def, rand, stats, relics,
    gt: () => gt, isHole, panAt, crackTile, breakTile, blinkIn, occupied, doorAt, front, efront, mover, stepOff, steal, hitEnemy, addPosture, gainBlock, selfHurt, hurtPlayer,
    drawN, dealIn, takeOut, finishDiscard, castSpell, cancelFocus, playerStop,
    get discard() { return discard; }, get exhausted() { return exhausted; }, drawPile: () => draw, gold: () => gold,
    nextSel: i => { for (let k = 1; k < 5; k++) { const j = (i + k) % 5; if (hand[j]) { sel = j; break; } } },
    addNextDraw: n => { nextDraw += n; }, held: () => lastHeld, strike: k => STRIKE[k] || 0,
  });
  for (const F of foes) if (F.def.seqs) F.boss = createBoss({ def: F.def, P, get E() { return E; }, rand, emit, front, efront, free: bossFree, move: bossMove, warn: bossWarn, mine: foeWarns });
  for (const k of Object.keys(pt)) { const fn = Object.getOwnPropertyDescriptor(pt, k).value; if (typeof fn === 'function') pt[k] = (...a) => withFoe(E, () => fn(...a)); }
  pt.onHurt();
  if (!(mini && mini.noAttack)) openDraft();

  return {
    pt,
    P, E: foes[0], foes, PAN, crack: crackTile, breakPanel: breakTile, get boss() { return foes[0].boss ? foes[0].boss.state : null; }, get blinkLeft() { return Math.max(0, blinkReady - gt); }, bossPlay(id, keep) { const F = foes[0]; return !!(F.boss && !F.dead && withFoe(F, () => F.boss.play(id, keep))); }, bossRelease(stop) { const F = foes[0]; if (F.boss) withFoe(F, () => F.boss.release(stop)); }, hand, draft, warns, FL, stats, mover, cards, def,    get sel() { return sel; }, get energy() { return energy; }, get gt() { return gt; },
    get focus() { return focusP; }, get timeScale() { return timeScale(); }, get boutT() { return boutT; }, get boutMs() { return eff.boutMs(); }, get bouts() { return bouts; },
    get dodging() { return dodgeT > 0; }, get dodgeCd() { return dodgeCd; },
    get intro() { return intro; }, get over() { return over; }, get overT() { return overT; }, get stop() { return stop; },
    get stolen() { return stealT; },
    get lost() { return lostT; },
    get border() { return PCOL[1] + 1; },
    get pile() { return { draw: draw.length, discard: discard.length, exhausted: exhausted.length }; },
    result() { return { won: !!(over && over.won), hp: Math.max(0, Math.round(P.hp)), flasks: Math.min(FL.n, FL.cap), stats: { ...stats }, enemyName: foes.map(G => G.def.name).join(' & '), removed: [...removed], door: door ? (door.hp > 0 ? 'alive' : 'broken') : null, goldLost: pt ? pt.goldLost : 0, mini: mini ? { kind: mini.kind, ammo, pup: pup ? { hp: pup.hp, max: pup.max, safe: pup.gone } : null } : null, pt: pt && Object.keys(pt.stats.played).length ? JSON.parse(JSON.stringify(pt.stats)) : null }; },    get door() { return door; },
    get mini() { return mini ? { kind: mini.kind, ammo, ammoMax: mini.ammo != null ? Math.round(mini.ammo) : null, pup } : null; },
    attack(a) { if (over || draft.open || E.dead || E.broken > 0 || P.dead || !a) return false; enemyAttack(a); return true; },
    get ai() { return aiOn; }, set ai(v) { aiOn = !!v; },
    get busy() { return dimT > 0 || warns.length > 0 || enemyBusy() || !!E.home || later.some(l => l.enemy); },
    get dim() { return dimT > 0 ? { t: dimT, ms: dimMs, atk: dimA, foe: dimFoe, player: dimP } : null; },
    skipStop() { if (dimP && dimT > 0) dimT = Math.min(dimT, 1); },
    get silencing() { return silenceNext; },
    picked, room, compatible, isHole, panAt,
    press, release, update, events: ev,
    devPosture(v) { if (!over) addPosture(v); },
    devEnd(win) { if (over) return; draft.open = false; if (win) { for (const G of live()) withFoe(G, () => { E.broken = 0; hitEnemy(E.hp); }); } else { P.inv = 0; P.block = false; P.pst = 0; hurtPlayer(Math.max(1, P.hp)); } },
  };
}
