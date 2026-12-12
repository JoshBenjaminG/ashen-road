globalThis.localStorage = { getItem: () => null, setItem() {} };
const { createFight } = await import('../src/combat/fight.js');
const { CARDS, FUSIONS } = await import('../content/cards.js');
const { ENEMIES } = await import('../content/enemies.js');
const { ACTS } = await import('../content/acts.js');
const { copy } = await import('../src/combat/codes.js');
const { T } = await import('../src/tuning.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
T.enemyAtk = 1; T.enemyMove = 1; T.turnBanner = 0; T.dimOn = 0; T.hitOnStrike = 1; T.bossSeqSpeed = 1; T.bossRecScale = 1;
const DT = 1000 / 60, cp = id => copy(id, CARDS, {});

function boss(id, { seq = 0, at = [1, 1], hp = 200, hand = [] } = {}) {
  T.bossSeq = seq; T.bossPhase = 0;
  const f = createFight({ cards: CARDS, fusions: FUSIONS, deck: [], enemyDef: ENEMIES[id], hp, maxHp: hp, rand: () => .5 });
  f.press('go'); f.mover.place(at[0], at[1]); hand.forEach((h, i) => { f.hand[i] = cp(h); }); f.events.length = 0;
  return f;
}
function untilSeq(f, max = 6000) {
  for (let t = 0; t < max; t += DT) { f.update(DT); const e = f.events.splice(0).find(e => e.k === 'bossSeq'); if (e) return e; }
  return null;
}
function play(f, ms, at = {}) {
  const evs = [], marks = Object.keys(at).map(Number).sort((a, b) => a - b); let k = 0;
  for (let t = 0; t <= ms; t += DT) { while (k < marks.length && t >= marks[k]) at[marks[k++]](f); f.update(DT); evs.push(...f.events.splice(0)); }
  return evs;
}
const goTo = (c, r) => f => f.mover.place(c, r);

ok(ACTS.map(a => a.boss).join() === 'architect,blind_ronin,hollow_sovereign' && ACTS.every(a => !a.bossHp), 'the three acts end with the Architect, the Blind Ronin and the Hollow Sovereign, with no extra boss HP multiplier');

{ const f = boss('architect', { seq: 4, at: [1, 1] }); const s = untilSeq(f);
  const h0 = f.P.hp; play(f, 2300, { 600: goTo(0, 1), 1000: goTo(0, 0), 1300: goTo(1, 0) });
  ok(s && s.id === 'D' && f.P.hp === h0, `Architect, Last train: from B2, A2 before 900, then A1 and B1 before 1600: every hit misses (${h0 - f.P.hp} taken)`); }
{ const f = boss('architect', { seq: 4, at: [1, 1] }); untilSeq(f);
  const h0 = f.P.hp; play(f, 2300, { 600: goTo(0, 1), 1000: goTo(0, 0), 1300: goTo(1, 0), 1700: goTo(1, 1) });
  ok(f.P.hp < h0, `Architect, Last train: stepping back onto B2 at 1700 takes the second Return Ticket (${h0 - f.P.hp} taken)`); }
{ const f = boss('architect', { seq: 4, at: [1, 1] }); untilSeq(f);
  const h0 = f.P.hp; play(f, 2300, { 600: goTo(0, 1), 1000: goTo(0, 0), 1300: goTo(1, 0), 1650: x => x.devPosture(100), 1700: goTo(1, 1) });
  ok(f.P.hp === h0 && f.E.broken > 0, `Architect: a posture break at 1650 removes the pending Return Ticket (${h0 - f.P.hp} taken)`); }
{ const f = boss('architect', { seq: 1, at: [1, 1] }); untilSeq(f); const evs = play(f, 1400);
  const w = evs.filter(e => e.k === 'warn'), h0 = 200;
  ok(w.length === 3 && f.P.hp < h0, `Architect, Departure: three Signal Shots down Kit's row (${w.length} telegraphs, ${h0 - f.P.hp} taken standing still)`); }

{ const f = boss('blind_ronin'); ok(f.E.c === 3 && f.E.r === 1, `the Blind Ronin starts on D2 (${f.E.c},${f.E.r})`); }
{ const a = ENEMIES.blind_ronin.seqs.A.beats, b = ENEMIES.blind_ronin.seqs.B.beats;
  ok(JSON.stringify(a[0]) === JSON.stringify(b[0]) && a[1].tell === 600 && b[1].tell === 600 && a[1].move !== b[1].move, 'Ronin: Two strokes and False rhythm match through 599 ms and split at 600'); }
{ const f = boss('blind_ronin', { seq: 5, at: [1, 1], hand: ['pt_gatling'] }); untilSeq(f); play(f, 40);
  const h0 = f.E.hp; f.press('s0'); const evs = play(f, 1600, {}); const shots = CARDS.pt_gatling.hits, per = CARDS.pt_gatling.dmg;
  ok(evs.filter(e => e.k === 'counter').length === 1 && h0 - f.E.hp === (shots - 1) * per, `Ronin, Still Water: a six-shot Gatling makes exactly one counter; the first shot is blocked (${evs.filter(e => e.k === 'counter').length} counters, ${h0 - f.E.hp} dealt)`); }
{ const f = boss('blind_ronin', { seq: 5, at: [2, 1], hand: ['pt_hammer'] }); untilSeq(f); play(f, 40);
  const h0 = f.E.hp; f.press('s0'); const evs = play(f, 1600);
  ok(evs.some(e => e.k === 'stanceBreak') && !evs.some(e => e.k === 'counter') && h0 - f.E.hp === CARDS.pt_hammer.dmg, `Ronin, Still Water: Hammer breaks the stance and lands in full, with no counter (${h0 - f.E.hp} dealt)`); }
{ const f = boss('blind_ronin', { seq: 5, at: [1, 1] }); untilSeq(f); const evs = play(f, 1200);
  ok(!evs.some(e => e.k === 'counter' || e.k === 'warn'), 'Ronin, Still Water: left alone, the stance expires without attacking'); }
{ const f = boss('blind_ronin', { seq: 3, at: [1, 1] }); untilSeq(f);
  const evs = play(f, 1700, { 700: x => x.devPosture(200) });
  ok(!evs.some(e => e.k === 'warn' && e.atk && e.atk.id === 'pursuit'), 'Ronin, Pursuit: breaking posture during the Return Cut cancels the Pursuit'); }
for (const r0 of [1, 0]) { const f = boss('blind_ronin', { seq: 2, at: [1, r0] }); untilSeq(f);
  const evs = play(f, 1800, { 1000: goTo(0, r0) }), k = (c, r) => f.PAN[c][r] && f.PAN[c][r].k, rows = r0 ? [0, 2] : [1];
  ok(evs.some(e => e.k === 'land' && e.atk && e.atk.id === 'falling_moon') && k(1, r0) === 'crack' && rows.every(r => k(1, r) !== 'crack'), `Ronin, Falling Moon: the crack is left on the centre tile only, Kit on row ${r0} (${[0, 1, 2].map(r => k(1, r) || '-').join(' ')})`); }
{ const f = boss('blind_ronin', { seq: 1, at: [1, 2] }); untilSeq(f); play(f, 300);
  ok(f.E.r === 2 && f.E.c === 3, `Ronin: he steps to the front cell in Kit's row as a sequence opens (${f.E.c},${f.E.r})`); }

{ const b = ENEMIES.hollow_sovereign.seqs.B.beats, d = ENEMIES.hollow_sovereign.seqs.D.beats;
  ok(JSON.stringify(b) === JSON.stringify(d.slice(0, 2)), 'Sovereign: Procession and False refuge match through 1100 ms'); }
{ const f = boss('hollow_sovereign', { seq: 4, at: [1, 1] }); untilSeq(f);
  const h0 = f.P.hp; play(f, 2700, { 1200: goTo(1, 0), 1900: goTo(0, 0) });
  ok(f.P.hp === h0, `Sovereign, False refuge: from B2, B1 after the grip turns, then A1 once Crownfall locks column B: both miss (${h0 - f.P.hp} taken)`); }
{ const f = boss('hollow_sovereign', { seq: 3, at: [1, 1] }); untilSeq(f); play(f, 1300);
  const w = f.warns.find(w => w.atk && w.atk.id === 'judgment'), keys = w ? w.tiles.map(t => t.join()) : [];
  ok(w && new Set(keys).size === keys.length && keys.filter(k => k === '1,1').length === 1, `Sovereign, Judgment: the cross holds each tile once, Kit's tile included (${keys.length} tiles)`); }

for (const id of ['architect', 'blind_ronin', 'hollow_sovereign']) {
  T.bossSeq = 0;
  const f = createFight({ cards: CARDS, fusions: FUSIONS, deck: [], enemyDef: ENEMIES[id], hp: 1e6, maxHp: 1e6, rand: Math.random });
  f.press('go'); f.mover.place(1, 1);
  const seen = [], phases = []; let threw = null;
  let cut1 = false, cut2 = false;
  try { for (let t = 0; t < 120000; t += DT) { if (!cut1 && t >= 40000) { cut1 = true; f.E.hp = Math.round(f.E.max * .5); } if (!cut2 && t >= 80000) { cut2 = true; f.E.hp = Math.round(f.E.max * .2); }
    f.update(DT); for (const e of f.events.splice(0)) { if (e.k === 'bossSeq') seen.push(e.id); if (e.k === 'phase2') phases.push(t); } if (f.draft.open) f.press('go'); } } catch (e) { threw = e; }
  const p = ENEMIES[id].phases;
  ok(!threw && seen.slice(0, p[0].open.length).join('') === p[0].open.join('') && phases.length === 2 && new Set(seen).size === Object.keys(ENEMIES[id].seqs).length,
    `${ENEMIES[id].name}: two minutes play the openers, change phase twice and reach every sequence without errors (${threw ? threw.message : seen.join('')})`);
  ok(!seen.some((s, i) => i && s === seen[i - 1] && ENEMIES[id].seqs[s].noRepeat), `${ENEMIES[id].name}: no sequence marked never-repeat comes twice in a row`);
}
{ const f = boss('blind_ronin', { at: [0, 1] }); f.bossPlay('B', false); const seen = new Set();
  for (let t = 0; t < 9000; t += DT) { f.update(DT); if (f.boss.seq) seen.add(f.boss.seq); }
  ok(seen.size === 1 && seen.has('B') && !f.boss.seq, `Attack Lab: playing one sequence runs it once, then the boss holds (${[...seen]})`);
  f.bossPlay('A', true); const seen2 = []; let last = null;
  for (let t = 0; t < 12000; t += DT) { f.update(DT); const q = f.boss.seq; if (q && q !== last) seen2.push(q); last = q; }
  ok(seen2.length >= 3 && seen2.every(q => q === 'A'), `Attack Lab: on a loop it repeats only that sequence (${seen2.join('')})`);
  f.bossRelease(true); ok(!f.boss.seq, 'Attack Lab: Stop ends it');
  const seen3 = new Set(); for (let t = 0; t < 12000; t += DT) { f.update(DT); if (f.boss.seq) seen3.add(f.boss.seq); }
  ok(seen3.size >= 2, `and the boss goes back to its own sequences (${[...seen3]})`); }
T.bossSeq = 0; T.bossPhase = 0;
console.log(fails ? fails + ' FAILED' : 'ALL BOSS CHECKS PASSED');
process.exit(fails ? 1 : 0);
