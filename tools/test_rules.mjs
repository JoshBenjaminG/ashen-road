// The fight rules, headless: card codes, the opening draft, a step, a card hit, a deflect and a held guard.
// usage: node tools/test_rules.mjs
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { createFight } = await import('../src/combat/fight.js');
const { CARDS, FUSIONS } = await import('../content/cards.js');
const { ENEMIES } = await import('../content/enemies.js');
const { copy, copyEntry, compatible } = await import('../src/combat/codes.js');
const { STARTER } = await import('../content/kit.js');
const { T } = await import('../src/tuning.js');
const N = T.draftDeal;                                   // cards a Focus deals (Tuning: draftDeal)
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const C = (id, code = 'a') => copy(id, CARDS, { code });
// card codes: picks go together if they're all the same card, or all share a code (* fills in)
ok(compatible([C('cleave', 'a'), C('lunge', 'a'), C('sweep', '*')]), 'cards with the same code go together, a wild with them');
ok(!compatible([C('cleave', 'a'), C('lunge', 'b')]), 'different cards with different codes do not');
ok(compatible([C('cleave', 'a'), C('cleave', 'b'), C('cleave', 'k')]), 'the same card goes together whatever its codes');
ok(!compatible([C('cleave', 'a'), C('cleave', 'b'), C('lunge', 'a')]), 'two codes and two cards do not');
{ const rolled = Array.from({ length: 200 }, () => copy('cleave', CARDS).code);
  ok(rolled.every(k => CARDS.cleave.codes.includes(k)) && new Set(rolled).size === 5, `a copy rolls one of its card's five codes (${[...new Set(rolled)].sort().join('')})`); }
ok(copy('steady_breath', CARDS).code === '*', 'wild cards are always *');
{ const d = STARTER.deck.map(e => copyEntry(e, CARDS)), d2 = STARTER.deck.map(e => copyEntry(e, CARDS));
  ok(d.map(c => c.code).join() === d2.map(c => c.code).join() && d.map(c => c.id + ':' + c.code).join() === STARTER.deck.join(), `the starter deck's codes are fixed (${d.map(c => c.id + ':' + c.code).join(' ')})`); }
// a fight
const deck = Array.from({ length: 10 }, () => C('cleave'));
const f = createFight({ cards: CARDS, fusions: FUSIONS, deck, enemyDef: ENEMIES.conscript, rand: () => .5 });
ok(f.draft.open && f.draft.hand.filter(Boolean).length === N, `the fight opens on a draft of ${N}`);
T.turnBanner = 0; T.enemyAtk = 0; T.enemyMove = 0;
f.press('pick'); f.press('right'); f.press('pick'); f.press('go');
ok(!f.draft.open && f.hand.filter(Boolean).length === 2, 'two of the same card go to the hand together');
const tick = (ms, dirs = [], held = null) => { for (let t = 0; t < ms; t += 1000 / 60) f.update(1000 / 60, dirs, held); };
f.E.c = f.E.x = 3; f.E.r = f.E.y = 1;
tick(200, ['right']); tick(300);
ok(f.P.c === 2 && f.P.r === 1, 'Kit steps to the front column');
const hp0 = f.E.hp; f.press('use'); tick(400);
ok(f.E.hp === hp0 - 80, `a Cleave lands for a flat 80 (no poker bonus): ${hp0} -> ${f.E.hp}`);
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
  const k = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 10 }, () => C('cleave')), enemyDef: ENEMIES.sapper, rand: () => .5 });
  if (k.draft && k.draft.open) { k.press('pick'); k.press('go'); }
  const t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); };
  t(100); k.mover.place(0, 1); Object.assign(k.E, { c: 5, x: 5, r: 1, y: 1, mt: 1, hp: 40 });
  let err = null; try { k.press('guard'); t(40); k.press('use'); t(600); k.release('guard'); } catch (e) { err = e; }
  ok(!err && k.E.dead, `a blink strike that kills the enemy doesn't crash${err ? ': ' + err.message : ''}`);
}
// the shots, waves and panel tricks: one fight per check, a deck of that card, Kit and the enemy placed by hand
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0; T.hitOnStrike = 0;
  const setup = (id, kc, kr, ec, er) => {
    const k = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 10 }, () => C(id)), enemyDef: ENEMIES.conscript, rand: () => .5 });
    k.press('pick'); k.press('go'); k.mover.place(kc, kr); Object.assign(k.E, { c: ec, x: ec, r: er, y: er, mt: 1 });
    k.t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); }; k.hits = () => k.events.filter(e => e.k === 'hit').length; return k;
  };
  let k = setup('cannon', 1, 1, 4, 1); k.press('use'); k.t(100);
  ok(k.hits() === 1 && k.events.some(e => e.k === 'shot' && e.c1 === 4), 'Cannon hits the first enemy in the row');
  k = setup('cannon', 1, 0, 4, 1); k.press('use'); k.t(100); ok(k.hits() === 0, 'Cannon misses an enemy in another row');
  k = setup('gatling', 0, 2, 5, 2); k.press('use'); k.t(1500); ok(k.hits() === 6, `Gatling Gun lands six shots (${k.hits()})`);
  k = setup('grenade', 1, 1, 4, 1); k.press('use'); k.t(200); const g0 = k.hits(); k.t(400);
  ok(g0 === 0 && k.hits() === 1, 'Grenade lands 3 ahead after its delay');
  k = setup('grenade', 1, 1, 5, 1); k.press('use'); k.t(700); ok(k.hits() === 0, 'Grenade misses an enemy 4 ahead');
  k = setup('sonic_wave', 0, 1, 5, 1); k.press('use'); k.t(4 * T.waveMs - 40); const w0 = k.hits(); k.t(120);
  ok(w0 === 0 && k.hits() === 1, 'Sonic Wave reaches the back of the row a panel at a time, then hits');
  k = setup('sonic_wave', 0, 1, 5, 1); k.PAN[3][1] = { k: 'hole', t: 9999, t0: 9999 }; k.press('use'); k.t(800); ok(k.hits() === 0, 'a hole stops Sonic Wave');
  k = setup('wood_strike', 1, 2, 5, 0); k.press('use'); k.t(100); ok(k.hits() === 1, "Wood Strike hits the enemy's back column from any row");
  k = setup('wood_strike', 1, 1, 4, 1); k.press('use'); k.t(100); ok(k.hits() === 0, 'Wood Strike misses an enemy in the middle column');
  k = setup('dash', 0, 1, 4, 1); k.press('use'); k.t(50);
  ok(k.hits() === 1 && k.P.c === 5, `Dash hits the enemy in the row and runs to the end (${k.P.c})`);
  k.t(T.dashMs + 50); ok(k.P.c === 0 && k.P.r === 1, `Dash brings Kit back where she started (${k.P.c},${k.P.r})`);
  k = setup('dash', 0, 1, 5, 1); k.press('use'); k.t(50); ok(k.P.c === 4, 'Dash stops short of an enemy at the back');
  k = setup('panel_steal', 2, 1, 3, 1); k.press('use'); k.t(300);
  ok(k.stolen > 0 && k.E.c === 4, `Panel Steal takes the front column and shoves the enemy off it (enemy at ${k.E.c})`);
  k.t(400); k.update(1000 / 60, ['right']); k.t(400); ok(k.P.c === 3, `Kit can stand on the stolen column (${k.P.c})`);
  T.enemyMove = 1; k.t(6000); const ec = k.E.c; T.enemyMove = 0;
  ok(ec >= 4, `the enemy keeps off the stolen column (${ec})`);
  k.t(4000); ok(!k.stolen && k.P.c === 2, `when it ends, the column goes back and Kit with it (${k.P.c})`);
  k = setup('crack', 1, 1, 4, 1); k.press('use'); k.t(100);
  ok(k.isHole(2, 1) && k.hits() === 1, 'Crack breaks the panel ahead and the throw hits the enemy');
  k.t(4100); ok(!k.isHole(2, 1), 'the panel comes back');
  k = setup('crack', 2, 0, 4, 1); k.press('use'); k.t(100); const enemyHole = k.isHole(3, 0); T.enemyMove = 1;
  let onHole = false; for (let i = 0; i < 35; i++) { k.t(100); if (k.isHole(3, 0) && k.E.c === 3 && k.E.r === 0) onHole = true; } T.enemyMove = 0;
  ok(enemyHole && !onHole && k.hits() === 0, "Crack can break the enemy's panel, and the enemy keeps off the hole");
}
// the new cards' fusions
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0; T.hitOnStrike = 0;
  const has = (a, b, r) => FUSIONS.some(([x, y, z]) => z === r && ((x === a && y === b) || (x === b && y === a)));
  ok(has('cannon', 'cannon', 'hi_cannon') && has('grenade', 'fire_pot', 'cluster_bomb') && has('crack', 'sonic_wave', 'fault_line'), 'Hi Cannon, Cluster Bomb and Fault Line are fusions');
  const setup = (id, kc, kr, ec, er) => {
    const k = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 10 }, () => C(id)), enemyDef: ENEMIES.conscript, rand: () => .5 });
    k.press('pick'); k.press('go'); k.mover.place(kc, kr); Object.assign(k.E, { c: ec, x: ec, r: er, y: er, mt: 1 });
    k.t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); }; k.hits = () => k.events.filter(e => e.k === 'hit').length; return k;
  };
  let k = setup('cluster_bomb', 1, 1, 4, 0); k.press('use'); k.t(600); ok(k.hits() === 1, 'Cluster Bomb hits anywhere in the column 3 ahead');
  k = setup('fault_line', 0, 1, 5, 1); k.press('use'); k.t(800);
  ok(k.hits() === 1 && k.panAt(3, 1)?.k === 'crack' && k.panAt(4, 1)?.k === 'crack' && !k.panAt(2, 1), "Fault Line cracks the enemy's panels it crosses, not Kit's");
  k.E.c = k.E.x = 4; T.enemyMove = 1; for (let i = 0; i < 60 && k.E.c === 4 && k.E.r === 1; i++) k.t(100); T.enemyMove = 0;
  ok(k.isHole(4, 1), 'an enemy stepping off a cracked panel leaves a hole');
}
// enemies using panels: the Keybearer's Seize the Gate takes Kit's front column; the Sapper's Tear and Hurl
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0; T.hitOnStrike = 0; T.seek = 1;
  const only = (id, aid) => ({ ...ENEMIES[id], move: null, attacks: ENEMIES[id].attacks.filter(a => a.id === aid), phase2: null });
  const setup = (def, kc, kr, ec, er, card = 'cleave') => {
    const k = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 10 }, () => C(card)), enemyDef: def, rand: () => .5 });
    k.press('pick'); k.press('go'); k.mover.place(kc, kr); Object.assign(k.E, { c: ec, x: ec, r: er, y: er, mt: 1, atkCd: 9e9 });
    k.t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); }; return k;
  };
  let k = setup(only('keybearer', 'seize_gate'), 2, 1, 3, 1);
  T.enemyAtk = 1; k.E.atkCd = 0; k.t(20); T.enemyAtk = 0; const w = k.warns[0];
  ok(w && w.tiles.every(([c]) => c === 2), 'Seize the Gate telegraphs on Kit\'s front column');
  k.t(1000);
  ok(k.lost > 0 && k.border === 2 && k.P.c === 1 && k.P.hp < 200, `it takes the column, pushes Kit back and hits her (border ${k.border}, Kit at ${k.P.c}, HP ${k.P.hp})`);
  k.update(1000 / 60, ['right']); k.t(400); ok(k.P.c === 1, 'Kit can\'t step onto the taken column');
  Object.assign(k.E, { c: 2, x: 2 }); k.t(7500);
  ok(!k.lost && k.border === 3 && k.E.c === 3, `when it ends the column comes back and an enemy on it steps off (border ${k.border}, enemy at ${k.E.c})`);
  k = setup(only('keybearer', 'seize_gate'), 1, 1, 4, 1, 'panel_steal');
  T.enemyAtk = 1; k.E.atkCd = 0; k.t(20); T.enemyAtk = 0; k.t(1000); const lost0 = k.lost > 0;
  k.hand[0] = C('panel_steal'); k.press('s0'); k.t(200); ok(lost0 && !k.lost && !k.stolen && k.border === 3, `Panel Steal first wins back a taken column (border ${k.border})`);
  k.hand[0] = C('panel_steal'); k.t(300); k.press('s0'); k.t(200); ok(k.stolen > 0 && k.border === 4, 'then a second takes the enemy\'s');
  T.enemyAtk = 1; k.E.atkCd = 0; k.t(20); T.enemyAtk = 0; k.t(1000);
  ok(!k.stolen && !k.lost && k.border === 3, `and Seize the Gate first wins the enemy's column back (border ${k.border})`);
  k = setup(only('sapper', 'tear_hurl'), 0, 2, 4, 1);
  T.enemyAtk = 1; k.E.atkCd = 0; k.t(400); T.enemyAtk = 0;
  ok(k.E.r === 2 && k.isHole(3, 2), `Tear and Hurl steps into Kit's row and tears up the panel in front of it (row ${k.E.r})`);
  const hp0 = k.P.hp; k.t(1200);
  ok(k.P.hp < hp0 && k.events.some(e => e.k === 'shot' && e.foe && e.c1 === 0), `and throws it down her row (HP ${hp0} -> ${k.P.hp})`);
  T.seek = 1;
}
// the draft with codes: a mismatched pick is refused; a fused card is wild, so it joins any picks
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0;
  const deck = [C('lunge', 'b'), C('cleave', 'a'), C('sweep', 'a'), C('cannon', 'b'), C('cannon', 'd'), C('ember_bolt', 'c')];
  const dd = T.draftDeal; T.draftDeal = deck.length;      // deal the whole deck, so every card here is in the draft
  const k = createFight({ cards: CARDS, fusions: FUSIONS, deck, enemyDef: ENEMIES.conscript, rand: () => .99 }); T.draftDeal = dd;
  const at = id => k.draft.hand.findIndex(c => c && c.id === id && !k.draft.sel.includes(k.draft.hand.indexOf(c)));
  const pick = i => { k.draft.cur = i; k.press('pick'); };
  pick(k.draft.hand.findIndex(c => c && c.id === 'cleave')); pick(k.draft.hand.findIndex(c => c && c.id === 'sweep'));
  const n0 = k.draft.sel.length; pick(k.draft.hand.findIndex(c => c && c.id === 'lunge'));
  ok(n0 === 2 && k.draft.sel.length === 2 && /same code/.test(k.draft.msg), `Cleave A + Sweeping Arc A go together; a Lunge B is refused (${k.draft.msg})`);
  const c1 = k.draft.hand.findIndex(c => c && c.id === 'cannon' && c.code === 'b'), c2 = k.draft.hand.findIndex(c => c && c.id === 'cannon' && c.code === 'd');
  k.draft.cur = c1; k.press('combine'); k.draft.cur = c2; k.press('combine');
  const fused = k.draft.hand.find(c => c && c.id === 'hi_cannon');
  ok(fused && fused.code === '*', 'two Cannons fuse into a wild Hi Cannon');
  pick(k.draft.hand.indexOf(fused)); ok(k.draft.sel.length === 3, 'the wild Hi Cannon joins the A picks');
  k.press('go'); ok(!k.draft.open && k.hand.filter(Boolean).length === 3, 'and all three go to the hand');
  ok(T.dodgeOn === 0, 'dodge is off by default'); const cd = k.dodgeCd; k.press('dodge'); ok(!k.dodging && k.dodgeCd === cd, 'and the dodge button does nothing');
}
// Focus: holding its button slows the fight's time to a stop, which opens the draft; let go early and time speeds back up
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0; T.focusMs = 1200; T.focusCurve = 1; T.focusDrainMs = 400;
  const k = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 10 }, () => C('cleave')), enemyDef: ENEMIES.conscript, rand: () => .5 });
  k.press('pick'); k.press('go');
  const t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); };
  t(T.boutMs + 100);
  k.press('focus'); const g0 = k.gt; t(600); const ran = k.gt - g0, ts = k.timeScale;
  ok(k.focus > .4 && ts < .6 && ran > 300 && ran < 560, `600 ms of Focus: time at ${ts.toFixed(2)}×, the fight ran ${ran.toFixed(0)} ms`);
  k.release('focus'); t(150); ok(k.focus >= 0 && k.timeScale > ts, 'let go early: the charge drains and time speeds back up');
  t(400); ok(k.focus < 0 && k.timeScale === 1 && !k.draft.open, 'and once drained, time runs at full speed');
  k.press('focus'); t(1250); ok(k.draft.open, 'a full charge stops time and opens the draft');
  k.release('focus'); k.press('go');
  const fl = k.FL.n; t(T.boutMs + 100); k.press('flask'); ok(k.FL.n === fl - 1 && k.FL.drinkT >= 0 && k.focus < 0, 'the flask button drinks at once, and charges no Focus');
}
// the spells and the new fighting cards (each card is put into the draft or the hand by hand)
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0;
  const mk = (deck = Array.from({ length: 16 }, () => C('cleave'))) => {
    const k = createFight({ cards: CARDS, fusions: FUSIONS, deck, enemyDef: ENEMIES.conscript, rand: () => .5 });
    k.t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); }; return k;
  };
  const live = k => k.draft.hand.filter(Boolean).length;
  const cast = (k, id) => { k.draft.hand[0] = C(id); k.draft.cur = 0; k.press('pick'); };
  const inHand = (k, id) => { k.press('go'); k.t(50); k.hand[0] = C(id); k.P.rec = 0; return 's0'; };
  // Pot of DeerG: picking it casts it; it leaves the draft for the discard and 2 more cards come in, so the row grows past 6
  let k = mk(); cast(k, 'pot_of_deerg');
  ok(live(k) === N + 1 && k.draft.hand.length === N + 1 && !k.draft.sel.length && k.pile.discard === 1,
    `Pot of DeerG casts: it goes to the discard and draws 2 (${live(k)} cards, ${k.draft.hand.length} places)`);
  k.press('pick'); k.press('go'); ok(!k.draft.open && !k.hand.some(c => c && c.id === 'pot_of_deerg'), 'a spell never reaches the hand');
  // Swordsman: draws sword cards from the deck, skipping the rest
  k = mk([...Array.from({ length: 6 }, () => C('ember_bolt')), ...Array.from({ length: 10 }, () => C('cleave'))]);
  for (let i = 0; i < k.draft.hand.length; i++) k.draft.hand[i] = C('ember_bolt');
  cast(k, 'swordsman');
  const swords = k.draft.hand.filter(c => c && CARDS[c.id].sword).length;
  ok(swords === 2 && live(k) === N + 1, `Swordsman draws 2 sword cards (${swords})`);
  // Disgraceful Charity: you choose 2 to discard (Fight waits), then 2 are drawn
  k = mk(); cast(k, 'disgraceful_charity');
  ok(k.draft.discarding === 2, 'Disgraceful Charity asks for 2 discards');
  k.draft.cur = 3; k.press('pick'); k.press('go');
  ok(k.draft.open && k.draft.discarding === 1 && !k.draft.hand[3], 'you choose the discard, and Fight waits until both are gone');
  k.draft.cur = 4; const left = live(k); k.press('pick');
  ok(k.draft.discarding === 0 && live(k) === left - 1 + 2 && k.pile.discard === 3, `then 2 cards are drawn (${live(k)} in the draft, ${k.pile.discard} discarded)`);
  // Ultimate Limiter: versus only, so solo runs never offer it
  ok(CARDS.ultimate_limiter.rarity === 'versus', 'Ultimate Limiter is versus-only');
  // Self-Destruct Button: Kit takes 400 first, so at 200 HP she falls and the enemy is untouched
  k = mk(); let s0 = inHand(k, 'self_destruct'), e0 = k.E.hp; k.press(s0); k.t(50);
  ok(k.P.dead && k.over && !k.over.won && k.E.hp === e0, 'Self-Destruct Button at 200 HP: Kit falls first and loses');
  k = mk(); s0 = inHand(k, 'self_destruct'); k.P.hp = k.P.max = 500; k.press(s0); k.t(50);
  ok(!k.P.dead && k.P.hp === 100 && k.E.dead, `with more than 400 HP she survives and the enemy takes 400 (Kit ${k.P.hp})`);
  // Reversal Cannon: nothing to fire back until the enemy attacks; then its last attack, mirrored, at its damage
  k = mk(); s0 = inHand(k, 'reversal_cannon'); k.press(s0); k.t(30);
  ok(k.hand[0] && k.hand[0].id === 'reversal_cannon', 'Reversal Cannon stays in the hand until the enemy has attacked');
  Object.assign(k.E, { c: 4, x: 4, r: 1, y: 1, mt: 1 }); k.mover.place(1, 1);
  T.enemyAtk = 1; k.E.atkCd = 0; k.t(20); T.enemyAtk = 0; k.warns.length = 0; k.E.charge = 0;
  const last = k.E.last; e0 = k.E.hp;
  const onIt = last && last.tiles.map(([x, y]) => [5 - x, y]).some(([x, y]) => x === k.E.c && y === k.E.r);
  k.P.rec = 0; k.press(s0); k.t(30);
  ok(last && !k.hand[0] && (onIt ? k.E.hp < e0 : k.E.hp === e0), `Reversal Cannon fires back ${last && last.name} (${last && last.dmg}): enemy ${e0} -> ${k.E.hp}${onIt ? '' : ', not standing in it'}`);
  // and when the enemy stands in its own mirrored attack, it takes the attack's damage
  k = mk(); s0 = inHand(k, 'reversal_cannon'); k.E.last = { tiles: [[1, 1]], dmg: 33, name: 'test' }; Object.assign(k.E, { c: 4, x: 4, r: 1, y: 1, mt: 1 });
  e0 = k.E.hp; k.press(s0); k.t(30); ok(k.E.hp === e0 - 33, `mirrored onto the enemy's tile, it deals the attack's damage (${e0} -> ${k.E.hp})`);
  // no loop: firing it back never becomes the enemy's 'last attack', queues nothing, and the enemy's own follow-ups (repeats,
  // blinks, rips, steals) don't come with it, so two Reversal Cannons fire the same attack twice and that's all
  { const before = k.E.last; k.hand[0] = C('reversal_cannon'); k.P.rec = 0; const q = k.warns.length; k.press('s0'); k.t(30);
    ok(k.E.last === before && k.warns.length === q && !k.E.home, 'Reversal Cannon leaves the last attack as it was and starts nothing else'); }
  // Goblin Mode: nothing happens
  k = mk(); s0 = inHand(k, 'goblin_mode');
  const snap = JSON.stringify([k.P.hp, k.E.hp, k.E.post, k.P.post, k.FL.n]); k.press(s0); k.t(400);
  ok(JSON.stringify([k.P.hp, k.E.hp, k.E.post, k.P.post, k.FL.n]) === snap && !k.hand[0], 'Goblin Mode: it plays, and nothing happens');
}
// Pinwheel, Bull Market, Neuter, Silencer
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0;
  const mk = (deck = Array.from({ length: 20 }, () => C('cleave'))) => {
    const k = createFight({ cards: CARDS, fusions: FUSIONS, deck, enemyDef: ENEMIES.conscript, rand: () => .5 });
    k.t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); }; return k;
  };
  const live = k => k.draft.hand.filter(Boolean).length;
  const cast = (k, id) => { k.draft.hand[0] = C(id); k.draft.cur = 0; k.press('pick'); };
  let k = mk(); cast(k, 'pinwheel'); ok(live(k) === N + 6 && k.draft.hand.length === N + 6, `Pinwheel draws 7 (${live(k)} in the draft)`);
  // Bull Market: 1 now, 1 more in the next draft (on top of the usual deal)
  k = mk(); cast(k, 'bull_market'); ok(live(k) === N, 'Bull Market draws 1 now');
  for (let i = 0; i < k.draft.hand.length; i++) k.draft.hand[i] = null;
  k.press('go'); k.t(T.boutMs + 100); k.press('focus'); k.t(T.focusMs + 100); k.release('focus');
  ok(k.draft.open && live(k) === N + 1, `and 1 more in the next draft (${live(k)})`);
  // Neuter: every non-spell in the draw pile goes to the discard; spells stay
  k = mk([...Array.from({ length: 6 }, () => C('lunge')), ...Array.from({ length: 6 }, () => C('cleave')), C('pinwheel'), C('pot_of_deerg')]);
  const pile0 = k.pile.draw, disc0 = k.pile.discard; cast(k, 'neuter');
  ok(k.pile.draw <= 2 && k.pile.discard === disc0 + 1 + (pile0 - k.pile.draw), `Neuter: the draw pile keeps only its spells (${pile0} -> ${k.pile.draw})`);
  // Silencer: picked like a card (not cast in the draft); played, it arms; the next card works and is removed for good
  k = mk(); k.draft.hand[0] = C('silencer'); k.draft.cur = 0; k.press('pick');
  ok(k.draft.sel.includes(0), 'Silencer is picked into the hand, not cast in the draft');
  k.press('go'); k.t(50); const sil = k.hand.findIndex(c => c && c.id === 'silencer');
  k.mover.place(2, 1); Object.assign(k.E, { c: 3, x: 3, r: 1, y: 1, mt: 1 });
  k.press('s' + sil); k.t(300); ok(k.silencing, 'played, Silencer arms');
  k.hand[0] = C('cleave'); const uid = k.hand[0].uid, e0 = k.E.hp; k.P.rec = 0; k.press('s0'); k.t(300);
  ok(k.E.hp < e0 && !k.silencing && k.result().removed.includes(uid) && k.pile.exhausted >= 1, 'the next card works, then is out of the fight and on the removed list');
}
// the treasure door: on Kit's side, off her start, blocks its tile; the enemy's hits wear it down, and it breaks after doorHits
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0; T.doorHits = 2;
  const mk = door => { const k = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 12 }, () => C('cleave')), enemyDef: ENEMIES.conscript, rand: () => .5, door });
    k.press('pick'); k.press('go'); k.t = (ms, dirs = []) => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60, dirs); }; return k; };
  let k = mk(false); ok(!k.door && k.result().door === null, 'no door unless the fight asks for one');
  k = mk(true); const d = k.door;
  ok(d && d.c <= 1 && !(d.c === 1 && d.r === 1) && d.hp === 2, `a door stands on Kit's back two columns, off her start (${d && d.c},${d && d.r})`);
  // walk Kit at it: she can't stand on its tile
  k.mover.place(d.c, d.r === 0 ? 1 : d.r - 1 >= 0 ? d.r - 1 : 1); k.t(30);
  const toward = d.r > k.P.r ? 'down' : 'up'; k.t(200, [toward]); k.t(300);
  ok(!(k.P.c === d.c && k.P.r === d.r), `Kit can't step onto the door (she's at ${k.P.c},${k.P.r})`);
  // the enemy's attack lands on it: once cracks it, twice breaks it
  const hit = () => { k.warns.push({ tiles: [[d.c, d.r]], dmg: 30, t: 0, dur: 1, atk: { name: 'test' }, sub: true }); k.t(40); };
  hit(); ok(d.hp === 1 && k.result().door === 'alive', 'one hit: the door holds, cracked');
  hit(); ok(d.hp === 0 && k.result().door === 'broken', 'a second hit: the door breaks');
  k.mover.place(d.c, d.r === 2 ? 1 : d.r + 1); k.t(30); const away = d.r < k.P.r ? 'up' : 'down'; k.t(200, [away]); k.t(300);
  ok(k.P.c === d.c && k.P.r === d.r, 'once broken, its tile is free again');
}
// a dim attack: time holds (nothing telegraphed, the clock still) for its dimMs, then it's telegraphed as usual
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0; T.dimOn = 1;
  const k = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 12 }, () => C('cleave')), enemyDef: ENEMIES.conscript, rand: () => .5 });
  k.press('pick'); k.press('go'); const t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); }; t(50);
  const a = { id: 'x', name: 'X', w: 1, pattern: 'target', windup: 500, dmg: 10, dim: true, dimMs: 800 };
  ok(k.attack(a) && k.dim && k.busy, 'a dim attack starts by dimming');
  const g0 = k.gt; t(400); ok(k.dim && k.gt === g0 && !k.warns.length, `while dim, time holds (clock ${g0} -> ${k.gt}) and nothing is telegraphed yet`);
  t(450); ok(!k.dim && k.warns.length === 1, 'when the dim lifts, the attack is telegraphed as usual');
  T.dimOn = 0; t(1200); ok(k.attack(a) && !k.dim && k.warns.length === 1, 'with dimOn off, a dim attack is an ordinary one'); T.dimOn = 1;
}
console.log(fails ? fails + ' FAILED' : 'ALL RULE CHECKS PASSED'); process.exit(fails ? 1 : 0);
