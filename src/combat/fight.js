/* One fight, as rules: no drawing. The renderer reads the state and the events this emits.
   Time runs in fixed steps (update(dt)). Hitstop freezes the fight; the Focus draft and the TURN banner pause it.
   Charging Focus slows the whole fight (timeScale) until it stops, and the stop is the draft.

   Player: moves with Battle Network timing, plays cards from a 5-slot hand, guards (hold) and deflects (press just
   before impact), dodges, drinks flasks (the flask button) and charges Focus (hold the Focus button) to open the draft.
   Enemy: telegraphs attacks on the player's tiles, steps around its side, breaks when its posture fills.
   See SPEC.md section 3 for every rule and number. */
import { cardTiles } from './shapes.js';
import { T } from '../tuning.js';
import { createMover } from './movement.js';
import { compatible, copy, WILD } from './codes.js';

export const STRIKE = { slash: 55, thrust: 60, cast: 95 };          // when a card's blow lands, ms into its animation
/* each card animation's frame times (ms), in the order of Kit's kick, palm and rising-strike cells; the last three
   are recovery, which gives way at once to moving, guarding, dodging, drinking or Focus */
export const SEQ = { slash: [30, 25, 30, 40, 60, 70, 55, 55, 60], thrust: [35, 25, 50, 70, 70, 55, 55, 60], cast: [30, 30, 35, 50, 70, 55, 55, 60] };
export const LOB_MS = 380, MULTI_MS = 90;
const isRanged = a => (a && a.range ? a.range === 'ranged' : !(a && (a.fx === 'slash' || a.fx === 'thrust')));

/* flaskCap: charges the flask holds; flaskNow: charges left (null = full). enemyHpMult / enemyDmgMult: elites and ascension */
export function createFight({ cards, fusions, deck, enemyDef, mods = {}, hp, maxHp, flaskCap, flaskNow = null, enemyHpMult = 1, enemyDmgMult = 1, rand = Math.random, door: withDoor = false }) {
  const ev = [];                                     // events for the renderer, drained each frame
  const emit = (k, o = {}) => ev.push({ ...o, k });
  const mod = k => mods[k] || 0;
  const multOf = k => (mods[k] == null ? 1 : mods[k]);
  const eff = {
    parryWin: () => T.parryWin + mod('parryWin'), boutMs: () => Math.max(1000, T.boutMs + mod('boutMs')),
    dodgeCd: () => Math.max(50, T.dodgeCd + mod('dodgeCd')), flaskHeal: () => T.flaskHeal + mod('flaskHeal'),
    postGain: () => T.postGain + mod('postGain'), dealt: () => Math.max(1, Math.min(8, T.draftDeal + mod('dealt'))),
  };
  const def = id => { if (!id) return null; const c = cards[id.id]; if (!c) return null; return id.up && c.up ? { ...c, ...c.up } : c; };

  // ---- the board's panels: cracks, holes, fire (enemy attacks leave them on Kit's side; Crack breaks one anywhere) ----
  const PAN = [0, 1, 2, 3, 4, 5].map(() => [null, null, null]);
  const panAt = (c, r) => (c >= 0 && c < 6 && r >= 0 && r < 3 ? PAN[c][r] : null);
  const isHole = (c, r) => { const p = panAt(c, r); return !!(p && p.k === 'hole'); };

  // ---- player -------------------------------------------------------------------------------------------------
  const P = { hp: hp ?? 200, max: maxHp ?? 200, rec: 0, inv: 0, guard: 0, guardT: 0, block: false, pst: 0, pt: 0, lastPress: -9e9,
    post: 0, pzT: 0, gbrk: 0, bstun: 0, dead: false, act: null, deflT: -9e9, home: null, sx: 1, sy: 1, ghostT: 0 };
  // ---- enemy --------------------------------------------------------------------------------------------------
  const ehp = Math.round(enemyDef.hp * enemyHpMult);
  const E = { def: enemyDef, c: 4, r: 1, x: 4, y: 1, fx: 4, fy: 1, mt: 1, hp: ehp, max: ehp, dmgMult: enemyDmgMult, post: 0, postT: 0,
    broken: 0, brokenMax: 1, dead: false, charge: 0, cT0: 0, atk: null, swing: 0, swT0: 0, home: null, p2: false,
    moveCd: 1200, atkCd: enemyDef.tier === 'boss' ? 1300 : 1900, flash: 0, kb: 0 };
  /* the treasure door (Battle Network's chest): on Kit's side, off her start, in her back two columns. It blocks its
     tile; the enemy's attacks hit it, and it breaks after T.doorHits. If it stands when the fight is won, the map opens a way */
  const door = withDoor ? (() => { const t = [[0, 0], [0, 1], [0, 2], [1, 0], [1, 2]]; const [c, r] = t[rand() * t.length | 0]; const hp = Math.max(1, T.doorHits); return { c, r, hp, max: hp }; })() : null;
  const doorAt = (c, r) => door && door.hp > 0 && door.c === c && door.r === r;
  const occupied = (c, r) => (!E.dead && E.c === c && E.r === r) || doorAt(c, r);
  // the columns Kit may stand on: [0, 3] while Panel Steal holds the enemy's front column; the enemy keeps the rest
  const PCOL = [0, 2]; let stealT = 0;
  let lostT = 0;                                     // ms left on an enemy's steal of Kit's front column (she's down to [0, 1])
  const front = () => PCOL[1], efront = () => PCOL[1] + 1;
  const mover = createMover(1, 1, PCOL, (c, r) => c <= PCOL[1] && !isHole(c, r) && !occupied(c, r));
  Object.defineProperty(P, 'c', { get: () => mover.c }); Object.defineProperty(P, 'r', { get: () => mover.r });

  // ---- cards ----------------------------------------------------------------------------------------------------
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  let draw = shuffle(deck), discard = [], exhausted = [];
  const hand = [null, null, null, null, null]; let sel = 0;
  const draft = { open: false, hand: [], sel: [], cur: 0, src: -1, msg: '', discarding: 0, thenDraw: 0 };   // discarding: picks left to throw away (Disgraceful Charity)
  let energy = Math.min(5, 3 + mod('energyStart'));
  const buf = [];                                    // cards pressed while busy, played if free within T.buffer

  const cap = flaskCap ?? T.flasks + mod('flasks'), FL = { n: Math.max(0, Math.min(cap, flaskNow ?? cap)), cap, drinkT: -1, healed: false };
  if (mod('guardStart')) { P.guard = Math.min(.9, mod('guardStart')); P.guardT = 5000; }
  let dimT = 0, dimMs = 0, dimA = null;               // a dim attack holding time still: ms left, its length, the attack
  let aiOn = true;                                   // false: the enemy only attacks when told to (attack(a): the Attack Lab)
  let nextDraw = 0, silenceNext = false; const removed = [];   // Bull Market's cards for the next draft; Silencer: armed, and the uids it took out of the deck
  let focusHeld = false, focusP = -1, boutT = 0, bouts = 0, nrWarned = false;   // focusP: the charge, 0..1 (-1: none)
  let dodgeT = 0, dodgeCd = 0, stop = 0, intro = 0, gt = 0, over = null, overT = 0;
  const warns = [], later = [];
  const stats = { parries: 0, dealt: 0, taken: 0, flasks: 0, cards: 0, t0: 0 };

  function drawCard() {
    if (!draw.length) { if (!discard.length) return null; draw = shuffle(discard); discard = []; emit('banner', { text: 'Reshuffle' }); emit('reshuffle'); }
    return draw.pop();
  }

  // ---- damage, posture ------------------------------------------------------------------------------------------
  function addPosture(v) {
    if (E.broken > 0 || E.dead) return;
    E.post = Math.min(100, E.post + v * (E.def.postureMult || 1)); E.postT = 0;
    if (E.post >= 100) {
      E.broken = (E.def.breakMs || T.breakMs) + mod('breakMs'); E.brokenMax = E.broken;
      warns.length = 0; for (let i = later.length - 1; i >= 0; i--) if (later[i].enemy) later.splice(i, 1);
      E.charge = 0; stop = Math.max(stop, T.hitstop * 2); emit('break'); emit('banner', { text: 'Posture broken!' });
    }
  }
  function hitEnemy(dmg) {
    if (E.dead) return;
    const crit = E.broken > 0; if (crit) dmg *= 2;
    stats.dealt += Math.min(dmg, E.hp); E.hp = Math.max(0, E.hp - dmg); E.flash = 1; E.kb = 1;
    stop = Math.max(stop, T.hitstop); emit('hit', { dmg, crit });
    if (E.hp <= 0) {
      E.dead = true; warns.length = 0; later.length = 0; stop = Math.max(stop, T.hitstop * 1.8);
      emit('ko'); emit('banner', { text: 'Vanquished' }); over = { won: true }; overT = 0;
    }
  }
  function resolve(hit, c) {
    if (!hit) { emit('whiff'); return; }
    let dmg = c.dmg * multOf('dmgMult') * multOf(c.anim === 'cast' ? 'castMult' : 'meleeMult');
    if (E.broken > 0) dmg *= c.vsBroken || 1;
    hitEnemy(Math.round(dmg)); if (c.posture && !E.dead) addPosture(c.posture);
  }
  function hurtPlayer(d, isBlock) {
    if (P.dead) return;
    if (P.guardT > 0 && P.guard > 0) { d = Math.max(1, Math.round(d * (1 - P.guard))); emit('num', { who: 'p', text: 'GUARD', cls: 'guard' }); }
    if (T.hitCancel) cancelFocus();
    stats.taken += Math.min(d, Math.max(0, P.hp)); P.hp -= d;
    if (!isBlock) { P.inv = 800; stop = Math.max(stop, T.hitstop * .6); emit('hurt', { dmg: d }); } else emit('chip', { dmg: d });
    if (P.hp <= 0) { P.hp = 0; P.dead = true; warns.length = 0; later.length = 0; emit('fallen'); emit('banner', { text: 'Fallen' }); over = { won: false }; overT = 0; }
  }
  function burnPlayer(d) {
    if (P.dead || d <= 0) return; stats.taken += Math.min(d, P.hp); P.hp -= d; emit('burn', { dmg: d }); if (T.hitCancel) cancelFocus();
    if (P.hp <= 0) { P.hp = 0; P.dead = true; emit('fallen'); emit('banner', { text: 'Fallen' }); over = { won: false }; overT = 0; }
  }
  function selfHurt(d) {                            // Self-Destruct Button: straight off Kit's HP, no guard, no i-frames
    if (P.dead || d <= 0) return; stats.taken += Math.min(d, P.hp); P.hp -= d; emit('hurt', { dmg: d }); if (T.hitCancel) cancelFocus();
    if (P.hp <= 0) { P.hp = 0; P.dead = true; warns.length = 0; later.length = 0; emit('fallen'); emit('banner', { text: 'Fallen' }); over = { won: false }; overT = 0; }
  }
  function parried() {
    P.pst = 0; P.pt = 0; P.deflT = gt; stats.parries++;
    if (mod('parryHeal')) { const hv = Math.min(mod('parryHeal'), P.max - P.hp); if (hv > 0) { P.hp += hv; emit('heal', { v: hv }); } }
    if (mod('parryEnergy')) energy = Math.min(5, energy + mod('parryEnergy'));
    stop = Math.max(stop, T.hitstop * 1.4); E.kb = 1; E.charge = 0; emit('deflect');
    addPosture(eff.postGain());
  }
  function guarded(w) {
    const d = Math.max(1, Math.round(w.dmg * (1 - T.blockCut)));
    P.pzT = 0; P.post += w.dmg * T.blockPost * multOf('blockPostMult');
    const bs = w.atk && w.atk.blockstun != null ? w.atk.blockstun : isRanged(w.atk) ? T.bstunRanged : T.bstunMelee;
    P.bstun = bs; P.rec = Math.max(P.rec, bs); stop = Math.max(stop, T.hitstop * .7); emit('guard', { dmg: d });
    hurtPlayer(d, true);
    if (P.post >= 100 && !P.dead) { P.post = 100; P.gbrk = T.gbreakMs; P.block = false; P.pst = 0; P.rec = Math.max(P.rec, T.gbreakMs); emit('pbreak'); emit('banner', { text: 'Your posture broke' }); }
  }

  // ---- panels -----------------------------------------------------------------------------------------------------
  function stepOff(c, r) { const p = panAt(c, r); if (p && p.k === 'crack') { PAN[c][r] = { k: 'hole', t: T.holeMs, t0: T.holeMs }; emit('panel', { c, r, k: 'hole' }); } }
  function leavePanels(tiles, lv) {
    if (!T.hazards || !lv) return;
    for (const [c, r] of tiles) {
      if (c < 0 || c > 2) continue; const here = P.c === c && P.r === r;
      if (lv.k === 'fire') { PAN[c][r] = { k: 'fire', t: lv.ms || 2500, t0: lv.ms || 2500, tick: 0 }; emit('panel', { c, r, k: 'fire' }); continue; }
      let broken = 0; for (let x = 0; x < 3; x++) for (const q of PAN[x]) if (q && (q.k === 'hole' || q.k === 'crack')) broken++;
      if (broken >= 4) continue;                       // never more than four: always somewhere to stand
      const k = here || lv.k === 'crack' ? 'crack' : 'hole', ms = k === 'crack' ? T.crackMs : (lv.ms || T.holeMs);
      PAN[c][r] = { k, t: ms, t0: ms }; emit('panel', { c, r, k });
    }
  }

  // Panel steals move the border between the halves. Kit's Panel Steal takes the enemy's front column for ms; an enemy's
  // steal (an attack's steal) takes hers. Either one first wins back a column the other side holds. Whoever is left
  // standing on the wrong side steps back onto their own
  function setCols() {
    const was = PCOL[1]; PCOL[1] = 2 + (stealT > 0 ? 1 : 0) - (lostT > 0 ? 1 : 0);
    if (PCOL[1] === was) return;
    emit('steal', { on: stealT > 0, border: PCOL[1] + 1 });
    if (P.c > PCOL[1] && !P.home) {
      const c = PCOL[1], r = [P.r, 0, 1, 2].find(y => !isHole(c, y) && !occupied(c, y)) ?? P.r;
      emit('cardStep', { from: [P.c, P.r], to: [c, r] }); mover.place(c, r);
    }
    if (!E.dead && E.c <= PCOL[1]) { const nc = [1, 2, 3].map(d => PCOL[1] + d).find(x => x <= 5 && !isHole(x, E.r)); if (nc) { E.fx = E.x; E.fy = E.y; E.c = nc; E.mt = 0; emit('enemyStep'); } }
    if (E.home && E.home.c <= PCOL[1]) E.home.c = PCOL[1] + 1;
  }
  function steal(ms) { if (lostT > 0) lostT = 0; else stealT = Math.max(stealT, ms); setCols(); }
  function endSteal() { stealT = 0; setCols(); }
  function enemySteal(ms) { if (stealT > 0) stealT = 0; else lostT = Math.max(lostT, ms); setCols(); }
  // an enemy's Tear and Hurl: it tears up a panel on its side (the one in front of it, or the one it stands on, which
  // cracks) and throws it down Kit's row when the attack lands
  function rip(a) {
    const ahead = E.c - 1 >= efront() && !panAt(E.c - 1, E.r) ? E.c - 1 : null, c = ahead ?? E.c, k = ahead != null ? 'hole' : 'crack';
    if (panAt(c, E.r) && ahead == null) return null;
    const ms = a.rip || 5000; PAN[c][E.r] = { k, t: ms, t0: ms }; emit('panel', { c, r: E.r, k }); return c;
  }
  // an enemy stepping off a cracked panel leaves a hole, as Kit does on hers
  function eStepOff(c, r) { const p = panAt(c, r); if (p && p.k === 'crack') { PAN[c][r] = { k: 'hole', t: T.holeMs, t0: T.holeMs }; emit('panel', { c, r, k: 'hole' }); } }
  // back from a blink strike or a dash (onto her side as it is now)
  function goHome() {
    const h = P.home; if (!h) return; P.home = null; if (P.dead) return;
    const c = Math.min(h.c, PCOL[1]); emit('blink', { who: 'p', from: [P.c, P.r], to: [c, h.r] }); mover.place(c, h.r);
  }

  // ---- the player's actions ---------------------------------------------------------------------------------------
  const canAct = () => P.rec <= 0 && !mover.mv && !P.dead && !over;
  function cancelFocus() { if (focusP < 0) return; focusP = -1; focusHeld = false; emit('focusLost'); }   // press it again to charge again
  /* how fast the fight runs while Focus charges: 1 down to 0 at full charge, where time stops and the draft opens */
  const timeScale = () => focusP > 0 ? Math.pow(Math.max(0, 1 - focusP), T.focusCurve) : 1;
  const onTiles = (tiles, c, r) => tiles.some(([x, y]) => x === c && y === r);

  function useCard(slot) {
    const i = slot == null ? sel : slot, cp = hand[i], c = def(cp);
    if (!c) { emit('nope', { slot: i }); return; }
    if (c.unplayable) { emit('nope', { slot: i }); emit('banner', { text: c.n + ' cannot be played' }); return; }
    if (c.spell && !c.silence) { emit('nope', { slot: i }); return; }   // spells cast in the draft, never in the fight (Silencer is the exception)
    if (c.reverse && !E.last) { emit('nope', { slot: i }); return; }    // Reversal Cannon: nothing to fire back yet
    const cost = T.energyOn ? c.cost || 0 : 0;
    if (energy < cost) { emit('nope', { slot: i }); emit('banner', { text: 'Not enough energy' }); return; }
    energy -= cost; cancelFocus(); stats.cards++;
    const silenced = silenceNext; silenceNext = false;  // a Silencer played before this: this card works, then leaves the deck
    P.rec = T.recovery; P.act = { k: c.anim || 'slash', t0: gt, card: c };
    const blink = P.block && (c.anim === 'slash' || c.anim === 'thrust') && c.dmg > 0 && !E.dead && P.r === E.r && E.c - 1 !== P.c;
    let from = null;                                 // where a dash set out from: its blow is worked out from there
    if (c.shape === 'dash') {                        // down the row to the end (or just short of the enemy there), then home
      from = { c: P.c, r: P.r }; const home = P.home || from, to = !E.dead && E.r === P.r && E.c === 5 ? 4 : 5;
      emit('blink', { who: 'p', from: [P.c, P.r], to: [to, P.r], dash: true }); mover.place(to, P.r); P.home = home;
      P.rec = Math.max(P.rec, T.dashMs + 60); later.push({ at: gt + T.dashMs, fn: goHome });
    } else if (blink) {
      const home = P.home || { c: P.c, r: P.r }; emit('blink', { who: 'p', from: [P.c, P.r], to: [E.c - 1, P.r] });
      mover.place(E.c - 1, P.r); P.home = home;
      later.push({ at: gt + 300, fn: goHome });
    } else if (c.step) {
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
    if (c.heal) { const hv = Math.min(c.heal, P.max - P.hp); P.hp += hv; emit('heal', { v: hv }); }
    if (c.steal) steal(c.steal);
    if (c.selfDmg) {                                 // Self-Destruct Button: Kit takes hers first; if she falls, that's the fight
      selfHurt(c.selfDmg); if (P.dead || E.dead) return;
      emit('burst', { card: c, tiles: [[E.c, E.r]] }); hitEnemy(c.dmg); return;
    }
    if (c.reverse) {                                 // Reversal Cannon: the enemy's last attack, mirrored onto its side, at its damage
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
  function cardHit(c, tiles, c0, r0) {
    if (c.shape === 'wave') {                        // along the ground a panel at a time: it hits the enemy on the panel it reaches
      let done = false;                              // a hole stops it
      for (let k = c0 + 1; k < 6; k++) later.push({ at: gt + (k - c0 - 1) * T.waveMs, fn: () => {
        if (done) return; if (isHole(k, r0)) { done = true; return; }
        emit('wave', { card: c, c: k, r: r0 });
        if (c.breaks && k >= efront() && !panAt(k, r0)) { PAN[k][r0] = { k: 'crack', t: c.breaks, t0: c.breaks }; emit('panel', { c: k, r: r0, k: 'crack' }); }   // Fault Line
        if (!E.dead && E.c === k && E.r === r0) { done = true; resolve(true, c); } else if (k === 5) emit('whiff'); } });
      return;
    }
    if (c.shape === 'crack') {                       // tear up the panel ahead (a hole for a while) and throw it along the row
      const fc = c0 + 1; if (fc > 5 || isHole(fc, r0)) { emit('whiff'); return; }
      const under = !E.dead && E.c === fc && E.r === r0, k = under ? 'crack' : 'hole', ms = c.hole || 4000;
      PAN[fc][r0] = { k, t: ms, t0: ms }; emit('panel', { c: fc, r: r0, k });
      const hit = !E.dead && E.r === r0 && E.c >= fc;
      emit('shot', { card: c, r: r0, c0: fc, c1: hit ? E.c : 6, kind: 'slab' }); resolve(hit, c); return;
    }
    if (c.shape === 'dash') { const hit = !E.dead && onTiles(tiles, E.c, E.r); if (hit) emit('slashFx', { card: c, tiles: [[E.c, E.r]], kind: 'long' }); resolve(hit, c); return; }
    if (c.fx === 'shot') { const hit = !E.dead && onTiles(tiles, E.c, E.r); emit('shot', { card: c, r: r0, c0, c1: hit ? E.c : 6, kind: c.hits > 1 ? 'pellet' : 'ball' }); resolve(hit, c); return; }
    if (c.fx === 'spike') { emit('spike', { card: c, tiles }); resolve(!E.dead && onTiles(tiles, E.c, E.r), c); return; }
    if (c.fx === 'lob' || /^lob/.test(c.shape || '')) {
      const t = tiles.length ? tiles : [[c0 + 3, r0]];
      emit('lob', { card: c, from: [c0, r0], to: t[0] });
      later.push({ at: gt + LOB_MS, fn: () => { emit('burst', { card: c, tiles: t }); resolve(!E.dead && onTiles(t, E.c, E.r), c); } });
      return;
    }
    if (c.shape === 'row' || c.fx === 'beam') { const hit = !E.dead && onTiles(tiles, E.c, E.r); emit('beam', { card: c, r: r0, c0, c1: hit ? E.c : 6 }); resolve(hit, c); return; }
    if (c.fx === 'burst') emit('burst', { card: c, tiles }); else emit('slashFx', { card: c, tiles, kind: c.fx === 'wide' ? 'wide' : c.fx === 'thrust' ? 'long' : 'slash' });
    resolve(!E.dead && onTiles(tiles, E.c, E.r), c);
  }

  function guardDown() {
    if (P.gbrk > 0 || P.dead || over) { emit('fail'); return; }
    if (FL.drinkT >= 0) { emit('fail'); return; }
    cancelFocus(); P.block = true;
    if (gt - P.lastPress >= T.parryWhiff) { P.pst = 1; P.pt = eff.parryWin(); }     // mashing opens no window
    P.lastPress = gt; emit('raise');
  }
  function dodge() {
    if (!T.dodgeOn) return;                          // dodge is switched off for now (Tuning -> Dodge)
    if (dodgeCd > 0 || P.rec > 0 || P.dead || over || FL.drinkT >= 0) return;
    cancelFocus(); dodgeT = T.dodgeIf; dodgeCd = eff.dodgeCd(); emit('dodge');
  }
  function drink() {
    if (FL.drinkT >= 0 || focusP >= 0 || P.dead || over) return;
    if (P.block) { emit('fail'); return; }
    if (FL.n <= 0) { emit('fail'); emit('banner', { text: 'No flasks left' }); return; }
    if (T.punish && E.def.punish && !E.dead && E.broken <= 0 && !warns.length) E.atkCd = Math.min(E.atkCd, E.def.punish);   // it saw you raise the flask
    FL.n--; FL.drinkT = 0; FL.healed = false; stats.flasks++; emit('drink');
  }

  // ---- the draft (Focus) --------------------------------------------------------------------------------------------
  const room = () => hand.filter(x => !x).length;
  function openDraft() {
    draft.open = true; focusHeld = false; focusP = -1; buf.length = 0;
    const n = eff.dealt(); while (draft.hand.length < n) draft.hand.push(null);
    for (let i = 0; i < n; i++) if (!draft.hand[i]) draft.hand[i] = drawCard();
    for (let i = draft.hand.length - 1; i >= n; i--) if (!draft.hand[i]) draft.hand.splice(i, 1);   // a row grown by a spell shrinks back as it empties
    if (nextDraw) { dealIn(drawN(nextDraw)); nextDraw = 0; }   // Bull Market's card from last draft
    draft.discarding = 0; draft.thenDraw = 0;
    draft.sel = []; draft.src = -1; draft.msg = ''; draft.cur = Math.max(0, draft.hand.findIndex(x => x));
    emit('draftOpen');
  }
  const picked = () => draft.sel.map(i => draft.hand[i]);
  /* put cards into the draft: the empty places first, then new places at the end (the row grows) */
  function dealIn(cps) { for (const cp of cps) { const k = draft.hand.indexOf(null); if (k >= 0) draft.hand[k] = cp; else draft.hand.push(cp); } }
  function drawN(n) { const out = []; for (let k = 0; k < n; k++) { const cp = drawCard(); if (!cp) break; out.push(cp); } return out; }
  function drawSwords(n) {                           // Swordsman: sword cards from the draw pile, then the discard
    const out = [];
    for (const pile of [draw, discard]) for (let k = 0; k < pile.length && out.length < n; ) { if (def(pile[k]) && def(pile[k]).sword) out.push(pile.splice(k, 1)[0]); else k++; }
    return out;
  }
  /* take a card out of the draft (cast or discarded): its place empties, and picks and a marked fusion that pointed at it let go */
  function takeOut(i) { const cp = draft.hand[i]; draft.hand[i] = null; draft.sel = draft.sel.filter(k => k !== i); if (draft.src === i) draft.src = -1; discard.push(...(cp.parts || [cp])); return cp; }
  function castSpell(i) {
    const cp = draft.hand[i], c = def(cp); takeOut(i); draft.msg = ''; emit('spell', { id: c.id, at: i });
    if (c.discard) { const left = draft.hand.filter(Boolean).length; draft.discarding = Math.min(c.discard, left); draft.thenDraw = c.draw || 0; if (!draft.discarding) finishDiscard(); else draft.msg = `Discard ${draft.discarding}`; return; }
    if (c.draw) dealIn(drawN(c.draw));
    if (c.drawSword) dealIn(drawSwords(c.drawSword));
    if (c.drawNext) nextDraw += c.drawNext;           // Bull Market: more in the next draft
    if (c.purge) {                                    // Neuter: the draw pile's non-spells go to the discard (for this fight; a reshuffle brings them back)
      for (let k = draw.length - 1; k >= 0; k--) if (!(def(draw[k]) && def(draw[k]).spell)) discard.push(draw.splice(k, 1)[0]);
    }
    // c.limit (Ultimate Limiter) only does something in versus, which solo runs don't have
    draft.cur = Math.max(0, draft.hand.findIndex(x => x));
  }
  function finishDiscard() { draft.discarding = 0; draft.msg = ''; dealIn(drawN(draft.thenDraw)); draft.thenDraw = 0; draft.cur = Math.max(0, draft.hand.findIndex(x => x)); }
  function draftPick(i = draft.cur) {
    const cp = draft.hand[i]; if (!cp) return;
    if (draft.discarding > 0) {                      // Disgraceful Charity: these picks are thrown away
      takeOut(i); emit('discard', { at: i }); draft.discarding--;
      if (draft.discarding > 0 && draft.hand.some(x => x)) draft.msg = `Discard ${draft.discarding}`; else finishDiscard();
      return;
    }
    if (def(cp) && def(cp).spell && !def(cp).silence) { castSpell(i); return; }   // Silencer is picked and played like any card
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
    const f = { ...copy(r, cards), up: a.up || cp.up, code: WILD, parts: [...(a.parts || [a]), ...(cp.parts || [cp])] };   // fused cards are wild
    const at = draft.src; draft.hand[at] = f; draft.hand[i] = null;
    draft.sel = draft.sel.filter(k => k !== at && k !== i); draft.cur = at; draft.src = -1; emit('fuse', { at });
  }
  function draftConfirm() {
    if (draft.discarding > 0) { emit('fail'); return; }   // finish discarding first
    const chosen = picked();
    draft.sel.forEach(i => { draft.hand[i] = null; });
    let k = 0; for (let i = 0; i < 5 && k < chosen.length; i++) if (!hand[i]) hand[i] = chosen[k++];
    draft.open = false; boutT = 0; bouts++;
    if (!hand.some(x => x) && !draw.length && !discard.length) emit('banner', { text: 'Deck spent' });
    if (!hand[sel]) { const j = hand.findIndex(x => x); sel = j < 0 ? 0 : j; }
    if (T.turnBanner) intro = T.turnMs; emit('bout', { n: bouts });
  }
  function draftMove(d) { const n = draft.hand.length; draft.cur = (draft.cur + d + n) % n; draft.msg = ''; }

  // ---- the enemy ----------------------------------------------------------------------------------------------------
  function pickAttack() {
    let list = [...(E.def.attacks || []), ...(E.p2 && E.def.phase2 ? E.def.phase2.attacks || [] : [])];
    const al = list.filter(a => !a.aligned || P.r === E.r); if (al.length) list = al;
    let x = rand() * list.reduce((s, a) => s + (a.w || 1), 0);
    for (const a of list) { x -= a.w || 1; if (x <= 0) return a; }
    return list[0];
  }
  function patTiles(a) {
    const pc = P.c, pr = P.r, F = front(), inb = ([c, r]) => c >= 0 && c <= F && r >= 0 && r < 3, p = a.pattern || 'target';
    const line = r => Array.from({ length: F + 1 }, (_, c) => [c, r]);   // Kit's columns: one more while she holds a stolen one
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
  const enemyBusy = () => later.some(l => l.enemy);
  function enemyAttack(a, rep = 0, seeked = false, dimmed = false) {
    a = a || pickAttack(); if (!a) return;
    if (a.seek && T.seek && !rep && !seeked && E.r !== P.r) {   // row attacks and shockwaves step into your row first
      const ms = (E.def.move && E.def.move.ms) || 140; E.fx = E.x; E.fy = E.y; E.r = P.r; E.mt = 0; emit('enemyStep');
      later.push({ at: gt + ms + 60, enemy: true, fn: () => { if (!E.dead && E.broken <= 0 && !P.dead) enemyAttack(a, 0, true); } });
      return;
    }
    if (a.dim && T.dimOn && !rep && !dimmed) {         // a dim attack: the screen dims and time stops while the enemy winds up (Battle Network)
      dimT = dimMs = Math.max(100, a.dimMs || T.dimMs); dimA = a; E.atk = a; emit('dim', { atk: a, ms: dimMs }); return;
    }
    const dur = rep ? Math.max(420, Math.round(a.windup * .6)) : a.windup, dmg = Math.round(a.dmg * T.enemyDmg * (E.dmgMult || 1));
    const base = { parryable: a.parryable !== false, guardable: a.guard !== false, atk: a, rep, dmg };
    if (a.pattern === 'wave') {                        // a shockwave runs down the row panel by panel, front to back
      const row = a.row === 'player' ? P.r : E.r, tr = a.travel || 220;
      for (let k = 0; k <= front(); k++) warns.push({ ...base, tiles: [[front() - k, row]], t: 0, dur: dur + k * tr, sub: k > 0, wave: true });
    } else warns.push({ ...base, tiles: patTiles(a), t: 0, dur });
    if (!rep) E.last = { tiles: warns.filter(w => w.atk === a && !w.rep).flatMap(w => w.tiles), dmg, name: a.name || a.id };   // for Reversal Cannon
    E.charge = dur; E.cT0 = gt; E.atk = a; emit('warn', { atk: a });
    if (a.rip && !rep) E.ripC = rip(a);                // Tear and Hurl: the panel comes up as the telegraph starts
  }
  function enemyLand(w) {
    const a = w.atk; E.atk = a; E.swing = Math.max(390, (a && a.recovery) || 0); E.swT0 = gt;
    if (a && a.pattern === 'blink' && !E.dead) {
      const [tc, tr] = w.tiles[0]; let lc = Math.max(efront(), tc + 1); if (P.c === lc && P.r === tr) lc++;
      while (lc <= 5 && isHole(lc, tr)) lc++;
      if (lc <= 5 && (lc !== E.c || tr !== E.r)) { emit('blink', { who: 'e', from: [E.c, E.r], to: [lc, tr] }); E.home = E.home || { c: E.c, r: E.r }; E.c = lc; E.r = tr; E.x = E.fx = lc; E.y = E.fy = tr; E.mt = 1; }
    }
    emit('land', { tiles: w.tiles, atk: a }); leavePanels(w.tiles, a && a.leave);
    if (a && a.rip) { const hit = !P.dead && P.r === E.r; emit('shot', { r: E.r, c0: E.ripC ?? E.c, c1: hit ? P.c : -1, kind: 'slab', foe: true }); E.ripC = null; }
    if (a && a.steal && !E.dead) enemySteal(a.steal);   // Seize the Gate: Kit's front column is the enemy's for a while
    if (a && a.repeat && w.rep < a.repeat.n && !E.dead && E.broken <= 0 && !P.dead) later.push({ at: gt + (a.repeat.gap || 260), enemy: true, fn: () => { if (!E.dead && E.broken <= 0 && !P.dead) enemyAttack(a, w.rep + 1); } });
    else if (a && a.then && !w.wave && !E.dead && E.broken <= 0 && !P.dead) later.push({ at: gt + (a.then.gap || 260), enemy: true, fn: () => { if (!E.dead && E.broken <= 0 && !P.dead) enemyAttack(a.then); } });
  }

  // ---- input --------------------------------------------------------------------------------------------------------
  /* actions: 'use' (selected card), 's0'..'s4' (a slot), 'prev', 'next', 'guard', 'dodge', 'flask', 'focus', and in the draft
     'left', 'right', 'pick', 'combine', 'go'. release(a) for 'guard' and 'focus'. */
  function press(a) {
    if (over) return;
    if (draft.open) {
      if (a === 'left' || a === 'prev') draftMove(-1); else if (a === 'right' || a === 'next') draftMove(1);
      else if (a === 'pick' || a === 'use' || a === 'flask') draftPick(); else if (a === 'combine') draftCombine(); else if (a === 'go') draftConfirm();
      else if (/^s\d$/.test(a)) { const i = +a[1]; if (i < draft.hand.length) { draft.cur = i; draftPick(i); } }
      return;
    }
    if (intro > 0) return;
    if (a === 'focus') { if (!focusHeld) { focusHeld = true; nrWarned = false; } return; }
    if (a === 'flask') { if (!draft.open) drink(); return; }
    if (FL.drinkT >= 0 && (a === 'use' || a === 'guard' || a === 'dodge' || /^s\d$/.test(a))) { emit('fail'); return; }
    if (a === 'dodge') return dodge();
    if (a === 'guard') return guardDown();
    if (a === 'prev' || a === 'next') { const d = a === 'next' ? 1 : -1; for (let k = 1; k <= 5; k++) { const j = (sel + d * k + 25) % 5; if (hand[j]) { sel = j; emit('select'); break; } } return; }
    if (a === 'use') buf.push({ slot: null, t: gt }); else if (/^s\d$/.test(a)) buf.push({ slot: +a[1], t: gt });
  }
  function release(a) {
    if (a === 'guard') P.block = false;
    if (a === 'focus') focusHeld = false;          // let go early: time speeds back up (T.focusDrainMs)
  }

  // ---- time ---------------------------------------------------------------------------------------------------------
  /* dirPressed / dirHeld: movement input this tick (from input.js) */
  function update(dt, dirPressed = [], dirHeld = null) {
    if (draft.open) return;
    if (over) { overT += dt; return; }
    if (dimT > 0) {                                    // a dim attack: everything holds still; then it goes on as usual
      dimT -= dt; if (dimT > 0) return;
      dimT = 0; const a = dimA; dimA = null; emit('dimEnd');
      if (a && !E.dead && !P.dead) enemyAttack(a, 0, true, true); return;
    }
    if (stop > 0) { stop = Math.max(0, stop - dt); return; }
    if (intro > 0) { intro = Math.max(0, intro - dt); return; }
    // Focus: hold its button once the bout is old enough. The charge runs in real time and slows everything else, Kit too,
    // until time stops and the draft opens; let go early and it drains away, and time speeds back up
    if (focusHeld && focusP < 0) {
      if (boutT >= eff.boutMs() && FL.drinkT < 0 && P.pst !== 1) { focusP = 0; emit('focusStart'); }
      else if (!nrWarned) { nrWarned = true; if (boutT < eff.boutMs()) emit('banner', { text: 'Focus not ready' }); }
    }
    if (focusP >= 0) {
      if (focusHeld) { focusP += dt / T.focusMs; if (focusP >= 1) { openDraft(); return; } }
      else { focusP = T.focusDrainMs > 0 ? focusP - dt / T.focusDrainMs : -1; if (focusP <= 0) focusP = -1; }
    }
    dt *= timeScale();                               // from here on, the fight's own time
    gt += dt; boutT += dt;
    dodgeT = Math.max(0, dodgeT - dt); dodgeCd = Math.max(0, dodgeCd - dt);

    if (FL.drinkT >= 0) {
      FL.drinkT += dt;
      if (!FL.healed && FL.drinkT >= T.drinkMs * .55) { FL.healed = true; const hv = Math.min(eff.flaskHeal(), P.max - P.hp); P.hp += hv; emit('heal', { v: hv, flask: true }); }
      if (FL.drinkT >= T.drinkMs) FL.drinkT = -1;
    }

    // movement: Battle Network steps, slowed while drinking
    const slow = FL.drinkT >= 0 ? T.slowMult : 1;
    const free = P.rec <= 0 && !P.block && P.gbrk <= 0 && !P.dead;
    mover.update(dt / slow, free ? dirPressed : [], free ? dirHeld : null);
    for (const e of mover.events.splice(0)) { if (e.k === 'land') stepOff(e.from[0], e.from[1]); emit('p' + e.k, e); }

    P.rec = Math.max(0, P.rec - dt); P.inv = Math.max(0, P.inv - dt);
    if (stealT > 0) { stealT -= dt; if (stealT <= 0) endSteal(); }
    if (lostT > 0) { lostT -= dt; if (lostT <= 0) { lostT = 0; setCols(); } }
    if (E.home && E.home.c < efront()) E.home.c = efront();          // a blink's way home never lands on a stolen column
    if (P.guardT > 0) { P.guardT -= dt; if (P.guardT <= 0) { P.guardT = 0; P.guard = 0; } }
    // due follow-ups: take the list first, because one can clear others (a KO empties the queue, a posture break drops the
    // enemy's); a follow-up removed that way doesn't run
    for (const l of later.filter(l => gt >= l.at)) { const k = later.indexOf(l); if (k < 0) continue; later.splice(k, 1); l.fn(); }
    if (P.pst === 1) { P.pt -= dt; if (P.pt <= 0) { P.pst = 0; P.pt = 0; } }
    if (P.bstun > 0) { P.bstun -= dt; if (P.bstun <= 0) { P.bstun = 0; if (E.swing > 0 && !P.dead) emit('open'); } }
    if (P.gbrk > 0) { P.gbrk -= dt; if (P.gbrk <= 0) { P.gbrk = 0; P.post = 0; } }
    else if (P.post > 0) { P.pzT += dt; if (P.pzT > 600) P.post = Math.max(0, P.post - dt * T.postRegen / 1000); }

    // cards pressed while busy
    while (buf.length) {
      if (canAct()) { const a = buf.shift(); useCard(a.slot); continue; }
      if (gt - buf[0].t > T.buffer) { buf.shift(); continue; }
      break;
    }
    if (T.energyOn) energy = Math.min(5, energy + dt / (T.regen * 1000 * multOf('regenMult')));

    // the enemy
    const ED = E.def, gapM = T.atkGap / 1900 * (E.p2 && ED.phase2 ? ED.phase2.gapMult || 1 : 1);
    if (!E.dead && !P.dead) {
      if (E.home && E.swing <= 0 && E.broken <= 0) { const h = E.home; E.home = null; emit('blink', { who: 'e', from: [E.c, E.r], to: [h.c, h.r] }); E.c = h.c; E.r = h.r; E.x = E.fx = h.c; E.y = E.fy = h.r; E.mt = 1; }
      if (ED.phase2 && !E.p2 && E.hp <= E.max * (ED.phase2.at || .5)) { E.p2 = true; if (ED.phase2.banner) emit('banner', { text: ED.phase2.banner, big: true }); emit('phase2'); }
      const mv = ED.move;
      if (mv && T.enemyMove && !E.home && E.charge <= 0 && E.broken <= 0 && !(E.swing > 0) && !enemyBusy()) {
        E.moveCd -= dt;
        if (E.moveCd <= 0) {
          const evr = mv.every || [800, 1700]; E.moveCd = evr[0] + rand() * (evr[1] - evr[0]);
          const o = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [E.c + a, E.r + b])
            .filter(([c, r]) => c >= efront() && c <= 5 && r >= 0 && r <= 2 && !isHole(c, r) && !(P.c === c && P.r === r));
          if (o.length) { const [c, r] = o[rand() * o.length | 0]; eStepOff(E.c, E.r); E.fx = E.x; E.fy = E.y; E.c = c; E.r = r; E.mt = 0; emit('enemyStep'); }
        }
      }
      if (T.enemyAtk && aiOn && E.broken <= 0) {        // aiOn: the Attack Lab can stop the enemy picking its own
        E.atkCd -= dt;
        if (E.atkCd <= 0 && !E.home && !warns.length && !enemyBusy()) { const g = ED.gap || [1900, 3400]; E.atkCd = (g[0] + rand() * (g[1] - g[0])) * gapM; enemyAttack(); }
      }
    }
    if (E.mt < 1) { E.mt = Math.min(1, E.mt + dt / ((ED.move && ED.move.ms) || 130)); const e = 1 - Math.pow(1 - E.mt, 3); E.x = E.fx + (E.c - E.fx) * e; E.y = E.fy + (E.r - E.fy) * e; }
    if (E.broken > 0) { E.broken -= dt; if (E.broken <= 0) { E.broken = 0; E.post = 0; emit('banner', { text: 'Recovered' }); } }
    else { E.postT += dt; if (E.postT > 1500) E.post = Math.max(0, E.post - dt * .012); }
    E.charge = Math.max(0, E.charge - dt); E.swing = Math.max(0, E.swing - dt); E.flash = Math.max(0, E.flash - dt / 110); E.kb = Math.max(0, E.kb - dt / 160);

    // telegraphs land
    for (let i = warns.length - 1; i >= 0; i--) {
      const w = warns[i]; w.t += dt; if (w.t < w.dur) continue;
      warns.splice(i, 1);
      if (onTiles(w.tiles, P.c, P.r) && !P.dead) {
        if (P.pst === 1 && w.parryable) parried(w);
        else if (P.block && P.gbrk <= 0 && dodgeT <= 0 && w.guardable) guarded(w);
        else if (dodgeT > 0) emit('evade');
        else if (P.inv <= 0) hurtPlayer(w.dmg);
      }
      if (door && door.hp > 0 && onTiles(w.tiles, door.c, door.r)) { door.hp--; emit(door.hp > 0 ? 'doorHit' : 'doorBreak', { c: door.c, r: door.r, hp: door.hp }); }
      if (!w.sub) enemyLand(w);
      else { emit('land', { tiles: w.tiles, atk: w.atk, sub: true }); leavePanels(w.tiles, w.atk && w.atk.leave);
        const a = w.atk; if (a && a.then && !warns.some(x => x.wave) && !E.dead && E.broken <= 0 && !P.dead) later.push({ at: gt + (a.then.gap || 260), enemy: true, fn: () => { if (!E.dead && E.broken <= 0 && !P.dead) enemyAttack(a.then); } }); }
    }
    // panels: timers and burning
    for (let c = 0; c < 6; c++) for (let r = 0; r < 3; r++) {
      const q = PAN[c][r]; if (!q) continue; q.t -= dt;
      if (q.k === 'fire' && P.c === c && P.r === r && !P.dead && dodgeT <= 0) { q.tick -= dt; if (q.tick <= 0) { q.tick = 500; burnPlayer(T.fireTick); } }
      if (q.t <= 0) { PAN[c][r] = null; emit('panel', { c, r, k: null }); }
    }
  }

  // the fight opens on the draft
  openDraft();

  return {
    P, E, PAN, hand, draft, warns, FL, stats, mover, cards, def,
    get sel() { return sel; }, get energy() { return energy; }, get gt() { return gt; },
    get focus() { return focusP; }, get timeScale() { return timeScale(); }, get boutT() { return boutT; }, get boutMs() { return eff.boutMs(); }, get bouts() { return bouts; },
    get dodging() { return dodgeT > 0; }, get dodgeCd() { return dodgeCd; },
    get intro() { return intro; }, get over() { return over; }, get overT() { return overT; }, get stop() { return stop; },
    get stolen() { return stealT; },               // ms left on a Panel Steal (0: none)
    get lost() { return lostT; },                  // ms left on an enemy's steal of Kit's front column (0: none)
    get border() { return PCOL[1] + 1; },          // the enemy's first column: 3, or 4 / 2 while a column is stolen
    get pile() { return { draw: draw.length, discard: discard.length, exhausted: exhausted.length }; },
    /* what a run carries away: HP, charges left (capped, so a card's extra charge is for this fight only), stats */
    result() { return { won: !!(over && over.won), hp: Math.max(0, Math.round(P.hp)), flasks: Math.min(FL.n, FL.cap), stats: { ...stats }, enemyName: E.def.name, removed: [...removed], door: door ? (door.hp > 0 ? 'alive' : 'broken') : null }; },
    get door() { return door; },
    /* the Attack Lab: the enemy does this attack now (an attack in ENEMIES' format), if it's free to; ai turns its own
       picking on or off. busy: something of its own is still telegraphed or under way */
    attack(a) { if (over || draft.open || E.dead || E.broken > 0 || P.dead || !a) return false; enemyAttack(a); return true; },
    get ai() { return aiOn; }, set ai(v) { aiOn = !!v; },
    get busy() { return dimT > 0 || warns.length > 0 || enemyBusy() || !!E.home || later.some(l => l.enemy); },
    get dim() { return dimT > 0 ? { t: dimT, ms: dimMs, atk: dimA } : null; },
    get silencing() { return silenceNext; },
    picked, room, compatible, isHole, panAt,
    press, release, update, events: ev,
    /* testing: end the fight at once */
    devEnd(win) { if (over) return; draft.open = false; if (win) { E.broken = 0; hitEnemy(E.hp); } else { P.inv = 0; P.block = false; P.pst = 0; hurtPlayer(Math.max(1, P.hp)); } },
  };
}
