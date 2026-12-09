// The fight rules, headless: poker hands, the opening draft, a step, a card hit, a deflect and a held guard.
// usage: node tools/hd2d/test_rules.mjs
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { createFight } = await import('../../hd2d/src/combat/fight.js');
const { CARDS, FUSIONS } = await import('../../hd2d/content/cards.js');
const { ENEMIES } = await import('../../hd2d/content/enemies.js');
const { copy, classify } = await import('../../hd2d/src/combat/poker.js');
const { T } = await import('../../hd2d/src/tuning.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const C = (id, rank, suit) => ({ ...copy(id, CARDS), rank, suit });
// poker
ok(classify([C('cleave', 7, 's'), C('lunge', 7, 'h')]) === 'pair', 'pair');
ok(classify([C('cleave', 7, 's'), C('lunge', 8, 'h')]) === null, 'two different cards are not a hand');
ok(classify([C('cleave', 3, 's'), C('cleave', 4, 'h'), C('cleave', 5, 'd'), C('cleave', 6, 'c'), copy('steady_breath', CARDS)]) === 'straight', 'straight with a wild');
ok(classify([C('cleave', 14, 's'), C('cleave', 2, 'h'), C('cleave', 3, 'd'), C('cleave', 4, 'c'), C('cleave', 5, 's')]) === 'straight', 'ace-low straight');
ok(classify([C('cleave', 9, 's'), C('cleave', 9, 'h'), C('cleave', 4, 'd'), C('cleave', 4, 'c'), C('cleave', 4, 's')]) === 'full', 'full house');
// a fight
const deck = Array.from({ length: 10 }, () => C('cleave', 7, 's'));
const f = createFight({ cards: CARDS, fusions: FUSIONS, deck, enemyDef: ENEMIES.conscript, rand: () => .5 });
ok(f.draft.open && f.draft.hand.filter(Boolean).length === 6, 'the fight opens on a draft of 6');
T.turnBanner = 0; T.enemyAtk = 0; T.enemyMove = 0;
f.press('pick'); f.press('right'); f.press('pick'); f.press('go');
ok(!f.draft.open && f.hand.filter(Boolean).length === 2 && f.boutHand === 'pair', 'two sevens make a pair and go to the hand');
const tick = (ms, dirs = [], held = null) => { for (let t = 0; t < ms; t += 1000 / 60) f.update(1000 / 60, dirs, held); };
f.E.c = f.E.x = 3; f.E.r = f.E.y = 1;
tick(200, ['right']); tick(300);
ok(f.P.c === 2 && f.P.r === 1, 'Kit steps to the front column');
const hp0 = f.E.hp; f.press('use'); tick(400);
ok(f.E.hp === hp0 - Math.round(80 * 1.05), `a Cleave with a pair's 5% lands: ${hp0} -> ${f.E.hp}`);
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
console.log(fails ? fails + ' FAILED' : 'ALL RULE CHECKS PASSED'); process.exit(fails ? 1 : 0);
