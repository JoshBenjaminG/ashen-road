// The fight rules, headless: the draft's one-card-per-suit rule, the opening draft, a step, a card hit, a deflect and a held guard.
// usage: node tools/test_rules.mjs
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { createFight } = await import('../src/combat/fight.js');
const { CARDS, FUSIONS } = await import('../content/cards.js');
const { ENEMIES } = await import('../content/enemies.js');
const { copy, suitTaken } = await import('../src/combat/poker.js');
const { T } = await import('../src/tuning.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const C = (id, suit) => ({ ...copy(id, CARDS), suit });
// suits: one card of each suit per draft; wild cards never count
ok(!('rank' in copy('cleave', CARDS)), 'cards carry no value');
ok(suitTaken([C('cleave', 's')], C('lunge', 's')), 'a second spade is refused');
ok(!suitTaken([C('cleave', 's')], C('lunge', 'h')), 'a heart beside a spade is fine');
ok(!suitTaken([C('cleave', 's'), C('lunge', 'h')], copy('steady_breath', CARDS)), 'a wild card is always free');
// a fight
const deck = Array.from({ length: 10 }, (_, k) => C('cleave', 'shdc'[k % 4]));
const f = createFight({ cards: CARDS, fusions: FUSIONS, deck, enemyDef: ENEMIES.conscript, rand: () => .5 });
ok(f.draft.open && f.draft.hand.filter(Boolean).length === 6, 'the fight opens on a draft of 6');
T.turnBanner = 0; T.enemyAtk = 0; T.enemyMove = 0;
{ const d = f.draft, i = d.hand.findIndex(c => c && c.suit === 's'), j = d.hand.findIndex((c, k) => c && k !== i && c.suit === 's'), h = d.hand.findIndex(c => c && c.suit === 'h');
  d.cur = i; f.press('pick'); d.cur = j; f.press('pick');
  ok(d.sel.length === 1, `a second spade can't be picked in the same draft (${d.sel.length} picked)`);
  d.cur = h; f.press('pick'); f.press('go'); }
ok(!f.draft.open && f.hand.filter(Boolean).length === 2, 'a spade and a heart go to the hand');
const tick = (ms, dirs = [], held = null) => { for (let t = 0; t < ms; t += 1000 / 60) f.update(1000 / 60, dirs, held); };
f.E.c = f.E.x = 3; f.E.r = f.E.y = 1;
tick(200, ['right']); tick(300);
ok(f.P.c === 2 && f.P.r === 1, 'Kit steps to the front column');
const hp0 = f.E.hp; f.press('use'); tick(400);
ok(f.E.hp === hp0 - 80, `a Cleave lands for 80 (no poker bonus): ${hp0} -> ${f.E.hp}`);
// a deflect: an attack telegraphed on Kit, guard pressed just before it lands
T.enemyAtk = 1; f.E.atkCd = 0; tick(20);
ok(f.warns.length === 1, 'the conscript telegraphs an attack');
const w = f.warns[0]; tick(w.dur - w.t - 80); f.press('guard'); const post0 = f.E.post; tick(120); f.release('guard');
ok(f.P.hp === 200 && f.E.post > post0, `deflected: no damage, enemy posture ${post0.toFixed(0)} -> ${f.E.post.toFixed(0)}`);
T.enemyAtk = 0; tick(1500);
// held guard takes 70% off
T.enemyAtk = 1; f.E.atkCd = 0; tick(20); f.press('guard'); tick(T.parryWin + 20);   // past the deflect window, still holding
const w2 = f.warns[0]; tick(w2 ? w2.dur - w2.t + 30 : 0); f.release('guard'); T.enemyAtk = 0;
const want = Math.max(1, Math.round(w2.dmg * .3));
ok(f.P.hp === 200 - want && f.P.post > 0, `guarded: took ${200 - f.P.hp} (want ${want}), posture ${f.P.post.toFixed(0)}`);
// a blink strike that kills: the strike and the blink home are both queued, and the KO clears the queue mid-loop
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0;
  const k = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 10 }, (_, k) => C('cleave', 'shdc'[k % 4])), enemyDef: ENEMIES.sapper, rand: () => .5 });
  if (k.draft && k.draft.open) { k.press('pick'); k.press('go'); }
  const t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); };
  t(100); k.mover.place(0, 1); Object.assign(k.E, { c: 5, x: 5, r: 1, y: 1, mt: 1, hp: 40 });
  let err = null; try { k.press('guard'); t(40); k.press('use'); t(600); k.release('guard'); } catch (e) { err = e; }
  ok(!err && k.E.dead, `a blink strike that kills the enemy doesn't crash${err ? ': ' + err.message : ''}`);
}
console.log(fails ? fails + ' FAILED' : 'ALL RULE CHECKS PASSED'); process.exit(fails ? 1 : 0);
