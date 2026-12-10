// The fight rules, headless: the opening hand, play -> discard + refill, the reshuffle, Focus freezing the opponent,
// a step, a card hit, a deflect and a held guard.
// usage: node tools/test_rules.mjs
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { createFight } = await import('../src/combat/fight.js');
const { CARDS } = await import('../content/cards.js');
const { ENEMIES } = await import('../content/enemies.js');
const { copy } = await import('../src/combat/deck.js');
const { T } = await import('../src/tuning.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
// the hand: the top of the deck, played cards go to the discard pile and the slot refills, the discard reshuffles
{
  T.turnBanner = 0; T.enemyAtk = 0; T.enemyMove = 0;
  const g = createFight({ cards: CARDS, deck: Array.from({ length: 5 }, () => copy('mend', CARDS)), enemyDef: ENEMIES.conscript, rand: () => .5 });
  ok(g.hand.length === 3 && g.hand.every(Boolean) && g.pile.draw === 2, `the fight deals 3 from the top of the deck (draw ${g.pile.draw})`);
  ok(!('draft' in g), 'there is no draft');
  const t = ms => { for (let x = 0; x < ms; x += 1000 / 60) g.update(1000 / 60); };
  const first = g.hand[0].uid; g.press('use'); t(T.recovery + 60);
  ok(g.hand[0] && g.hand[0].uid !== first && g.pile.discard === 1 && g.pile.draw === 1, `a played card goes to the discard and its slot refills (draw ${g.pile.draw}, discard ${g.pile.discard})`);
  g.press('use'); t(T.recovery + 60); g.press('use'); t(T.recovery + 60);
  ok(g.hand.every(Boolean) && g.pile.draw + g.pile.discard === 2, `the empty deck reshuffles the discard (draw ${g.pile.draw}, discard ${g.pile.discard})`);
}
// a fight
const C = id => copy(id, CARDS);
const deck = Array.from({ length: 10 }, () => C('cleave'));
const f = createFight({ cards: CARDS, deck, enemyDef: ENEMIES.conscript, rand: () => .5 });
ok(f.hand.filter(Boolean).length === 3, 'the hand opens with 3 cards');
const tick = (ms, dirs = [], held = null) => { for (let t = 0; t < ms; t += 1000 / 60) f.update(1000 / 60, dirs, held); };
f.E.c = f.E.x = 3; f.E.r = f.E.y = 1;
tick(200, ['right']); tick(300);
ok(f.P.c === 2 && f.P.r === 1, 'Kit steps to the front column');
const hp0 = f.E.hp; f.press('use'); tick(400);
ok(f.E.hp === hp0 - 80, `a Cleave lands for 80: ${hp0} -> ${f.E.hp}`);
ok(f.hand.filter(Boolean).length === 3, 'the hand is full again after playing');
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
// Focus: hold the flask button once the bout timer is full; the opponent and its telegraph freeze for T.focusFreeze
T.boutMs = 1000; tick(1500);
f.press('flask'); tick(T.tapMs + T.focusMs - 120);                 // almost charged...
T.enemyAtk = 1; f.E.atkCd = 0; tick(20); T.enemyAtk = 0;            // ...when the conscript starts an attack
const wf = f.warns[0];
ok(!!wf, 'the conscript telegraphs during the Focus charge');
tick(160); f.release('flask');
ok(f.frozen > 0, `a full Focus freezes the opponent (frozen ${Math.round(f.frozen)} ms)`);
const wt = wf.t; tick(1000);
ok(f.warns[0] === wf && wf.t === wt, `its telegraph waits while frozen (${Math.round(wt)} -> ${Math.round(wf.t)} ms)`);
tick(T.focusFreeze);
ok(f.frozen === 0 && (f.warns[0] !== wf || wf.t > wt), 'it thaws and the telegraph carries on');
// a blink strike that kills: the strike and the blink home are both queued, and the KO clears the queue mid-loop
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0;
  const k = createFight({ cards: CARDS, deck: Array.from({ length: 10 }, () => C('cleave')), enemyDef: ENEMIES.sapper, rand: () => .5 });
  const t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); };
  t(100); k.mover.place(0, 1); Object.assign(k.E, { c: 5, x: 5, r: 1, y: 1, mt: 1, hp: 40 });
  let err = null; try { k.press('guard'); t(40); k.press('use'); t(600); k.release('guard'); } catch (e) { err = e; }
  ok(!err && k.E.dead, `a blink strike that kills the enemy doesn't crash${err ? ': ' + err.message : ''}`);
}
console.log(fails ? fails + ' FAILED' : 'ALL RULE CHECKS PASSED'); process.exit(fails ? 1 : 0);
