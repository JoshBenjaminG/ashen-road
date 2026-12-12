globalThis.localStorage = { getItem: () => null, setItem() {} };
const { createFight } = await import('../src/combat/fight.js');
const { CARDS, FUSIONS } = await import('../content/cards.js');
const { ENEMIES } = await import('../content/enemies.js');
const { copy, copyEntry, compatible } = await import('../src/combat/codes.js');
const { STARTER } = await import('../content/kit.js');
const { T } = await import('../src/tuning.js');
T.panelCrackHits = 5; T.panelHoleHits = 5;
const N = T.draftDeal;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const C = (id, code = 'a') => copy(id, CARDS, { code });
ok(compatible([C('cleave', 'a'), C('lunge', 'a'), C('sweep', '*')]), 'cards with the same code go together, a wild with them');
ok(!compatible([C('cleave', 'a'), C('lunge', 'b')]), 'different cards with different codes do not');
ok(compatible([C('cleave', 'a'), C('cleave', 'b'), C('cleave', 'k')]), 'the same card goes together whatever its codes');
ok(!compatible([C('cleave', 'a'), C('cleave', 'b'), C('lunge', 'a')]), 'two codes and two cards do not');
{ const rolled = Array.from({ length: 200 }, () => copy('cleave', CARDS).code);
  ok(rolled.every(k => CARDS.cleave.codes.includes(k)) && new Set(rolled).size === 5, `a copy rolls one of its card's five codes (${[...new Set(rolled)].sort().join('')})`); }
ok(copy('steady_breath', CARDS).code === '*', 'wild cards are always *');
{ const d = STARTER.deck.map(e => copyEntry(e, CARDS)), d2 = STARTER.deck.map(e => copyEntry(e, CARDS));
  ok(d.map(c => c.code).join() === d2.map(c => c.code).join() && d.map(c => c.id + ':' + c.code).join() === STARTER.deck.join(), `the starter deck's codes are fixed (${d.map(c => c.id + ':' + c.code).join(' ')})`); }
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
T.enemyAtk = 1; f.E.atkCd = 0; tick(20);
ok(f.warns.length === 1, 'the conscript telegraphs an attack');
const w = f.warns[0]; tick(w.dur - w.t - 80); f.press('guard'); const post0 = f.E.post; tick(120); f.release('guard');
ok(f.P.hp === 200 && f.E.post > post0, `deflected: no damage, enemy posture ${post0.toFixed(0)} -> ${f.E.post.toFixed(0)}`);
T.enemyAtk = 0; tick(1500);
T.enemyAtk = 1; f.E.atkCd = 0; tick(20); f.press('guard'); tick(T.parryWin + 20);
const w2 = f.warns[0]; tick(w2 ? w2.dur - w2.t + 30 : 0); f.release('guard'); T.enemyAtk = 0;
const want = Math.max(1, Math.round(w2.dmg * .3));
ok(f.P.hp === 200 - want && f.P.post > 0, `guarded: took ${200 - f.P.hp} (want ${want}), posture ${f.P.post.toFixed(0)}`);
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0;
  const k = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 10 }, () => C('cleave')), enemyDef: ENEMIES.sapper, rand: () => .5 });
  if (k.draft && k.draft.open) { k.press('pick'); k.press('go'); }
  const t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); };
  t(100); k.mover.place(0, 1); Object.assign(k.E, { c: 5, x: 5, r: 1, y: 1, mt: 1, hp: 40 });
  let err = null; try { k.press('guard'); t(40); k.press('use'); t(600); k.release('guard'); } catch (e) { err = e; }
  ok(!err && k.E.dead, `a blink strike that kills the enemy doesn't crash${err ? ': ' + err.message : ''}`);
}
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
  ok(k.HITS[2][1] === 1 + T.panelHoleBonus && k.panAt(2, 1)?.k === 'crack' && k.hits() === 1, `Crack hits the panel ahead for ${1 + T.panelHoleBonus}, cracking it, and the throw hits the enemy (${k.HITS[2][1]})`);
  k.strike(2, 1, T.panelHoleHits); k.t(20000); ok(k.isHole(2, 1), 'ten hits make a hole, and it stays for the rest of the fight');
  k = setup('crack', 2, 0, 4, 1); k.strike(3, 0, (T.panelCrackHits + T.panelHoleHits)); const enemyHole = k.isHole(3, 0); T.enemyMove = 1;
  let onHole = false; for (let i = 0; i < 35; i++) { k.t(100); if (k.isHole(3, 0) && k.E.c === 3 && k.E.r === 0) onHole = true; } T.enemyMove = 0;
  ok(enemyHole && !onHole, "the enemy keeps off a hole on its side");
}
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
  ok(k.hits() === 1 && k.HITS[3][1] === 1 + T.panelCrackBonus && k.HITS[4][1] === 1 + T.panelCrackBonus && k.HITS[2][1] === 1, `Fault Line hits every panel it crosses, the enemy's ${T.panelCrackBonus} more (${k.HITS.map(c => c[1])})`);
  k.E.c = k.E.x = 4; k.E.r = k.E.y = 1; k.strike(4, 1, (T.panelCrackHits + T.panelHoleHits));
  ok(!k.isHole(4, 1) && k.panAt(4, 1)?.k === 'crack', 'a panel worn through under the enemy holds while it stands there');
  T.enemyMove = 1; for (let i = 0; i < 60 && k.E.c === 4 && k.E.r === 1; i++) k.t(100); T.enemyMove = 0;
  ok(k.isHole(4, 1), 'and breaks into a hole when it steps off');
}
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0; T.hitOnStrike = 0;
  const k = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 10 }, () => C('cleave')), enemyDef: ENEMIES.conscript, rand: () => .5 });
  k.press('pick'); k.press('go'); k.mover.place(1, 1);
  const t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); };
  for (let n = 1; n < T.panelCrackHits; n++) k.strike(0, 0);
  ok(!k.panAt(0, 0), `${T.panelCrackHits - 1} hits leave a panel healthy`);
  k.strike(0, 0); ok(k.panAt(0, 0)?.k === 'crack', `the ${T.panelCrackHits}th cracks it`);
  for (let n = 1; n < T.panelHoleHits; n++) k.strike(0, 0); ok(!k.isHole(0, 0), `${T.panelHoleHits - 1} more leave it cracked`);
  k.strike(0, 0); ok(k.isHole(0, 0), `the ${T.panelHoleHits}th more makes a hole`);
  t(30000); ok(k.isHole(0, 0) && k.HITS[0][0] === (T.panelCrackHits + T.panelHoleHits), 'cracks and holes never heal in a fight');
  k.strike(0, 0, 3); ok(k.HITS[0][0] === (T.panelCrackHits + T.panelHoleHits), 'a hole takes no more hits');
  const a = { id: 'test_hit', w: 1, tiles: [[1, 0], [2, 2]], windup: 200, dmg: 0, parryable: true };
  const h0 = k.HITS[1][0], h1 = k.HITS[2][2]; k.attack(a); t(400);
  ok(k.HITS[1][0] === h0 + 1 && k.HITS[2][2] === h1 + 1, `an enemy attack hits each panel it lands on once (${k.HITS[1][0]}, ${k.HITS[2][2]})`);
  const e0 = k.HITS[2][1]; Object.assign(k.E, { c: 3, x: 3, r: 1, y: 1, mt: 1 }); k.hand[0] = C('cleave'); k.P.rec = 0; k.press('s0'); t(300);
  ok(k.HITS[2][1] === e0 + 1, `Kit's Cleave hits the panel it lands on (${e0} -> ${k.HITS[2][1]})`);
  T.kitPanelHits = 0; k.hand[0] = C('cleave'); k.P.rec = 0; k.press('s0'); t(300);
  ok(k.HITS[2][1] === e0 + 1, `with kitPanelHits off, Kit's Cleave leaves the panel alone (${k.HITS[2][1]})`);
  const off0 = k.HITS[0][1]; k.attack({ id: 'test_hit2', w: 1, tiles: [[0, 1]], windup: 200, dmg: 0, parryable: true }); t(400);
  ok(k.HITS[0][1] === off0 + 1, 'but the enemy\'s attacks still wear panels'); T.kitPanelHits = 1;
  k.mover.place(0, 2); k.P.rec = 0; const d0 = k.HITS[0][2], d1 = k.HITS[1][2], dp = k.stats.parries, dhp = k.P.hp;
  k.attack({ id: 'test_defl', w: 1, tiles: [[0, 2], [1, 2]], windup: 200, dmg: 5, parryable: true, leave: { k: 'crack' } }); t(150); k.press('guard'); t(250); k.release('guard'); t(300);
  ok(k.stats.parries === dp + 1 && k.P.hp === dhp, `Kit deflects an attack on her tile (parries ${dp} -> ${k.stats.parries})`);
  ok(k.HITS[0][2] === d0 && !k.panAt(0, 2), `a deflect spares Kit's own panel, hits and what the attack leaves (${d0} -> ${k.HITS[0][2]}, ${k.panAt(0, 2)?.k || 'whole'})`);
  ok(k.HITS[1][2] > d1, `the attack's other panels still take it (${d1} -> ${k.HITS[1][2]})`);
  { const ld = k.events.filter(e => e.k === 'land' && e.atk && e.atk.id === 'test_defl').pop(); ok(ld && ld.defl && ld.defl[0] === 0 && ld.defl[1] === 2, `the landing names the deflected panel, so the view skips its fire there (${ld && JSON.stringify(ld.defl)})`); }
  k.mover.place(1, 1); k.strike(1, 1, (T.panelCrackHits + T.panelHoleHits)); ok(!k.isHole(1, 1), 'a panel worn through under Kit holds while she stands on it');
  k.update(1000 / 60, ['up']); t(400); ok(k.isHole(1, 1) && k.P.r === 0, 'and breaks into a hole once she steps off');
  const b = k.result().board; ok(b.length === 6 && b[0][0] === (T.panelCrackHits + T.panelHoleHits) && b[1][1] === (T.panelCrackHits + T.panelHoleHits), 'the fight reports every panel\'s hits when it ends');
}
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
  ok(k.E.r === 2 && k.HITS[3][2] === T.panelHoleBonus && !k.isHole(3, 2), `Tear and Hurl steps into Kit's row and tears at the panel in front of it, ${T.panelHoleBonus} hits (row ${k.E.r}, ${k.HITS[3][2]})`);
  const hp0 = k.P.hp; k.t(1200);
  ok(k.P.hp < hp0 && k.events.some(e => e.k === 'shot' && e.foe && e.c1 === 0), `and throws it down her row (HP ${hp0} -> ${k.P.hp})`);
  T.seek = 1;
}
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0;
  const deck = [C('lunge', 'b'), C('cleave', 'a'), C('sweep', 'a'), C('cannon', 'b'), C('cannon', 'd'), C('ember_bolt', 'c')];
  const dd = T.draftDeal; T.draftDeal = deck.length;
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
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0;
  const mk = (deck = Array.from({ length: 16 }, () => C('cleave'))) => {
    const k = createFight({ cards: CARDS, fusions: FUSIONS, deck, enemyDef: ENEMIES.conscript, rand: () => .5 });
    k.t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); }; return k;
  };
  const live = k => k.draft.hand.filter(Boolean).length;
  const cast = (k, id) => { k.draft.hand[0] = C(id); k.draft.cur = 0; k.press('pick'); };
  const inHand = (k, id) => { k.press('go'); k.t(50); k.hand[0] = C(id); k.P.rec = 0; return 's0'; };
  let k = mk(); cast(k, 'pot_of_deerg');
  ok(live(k) === N + 1 && k.draft.hand.length === N + 1 && !k.draft.sel.length && k.pile.discard === 1,
    `Pot of DeerG casts: it goes to the discard and draws 2 (${live(k)} cards, ${k.draft.hand.length} places)`);
  k.press('pick'); k.press('go'); ok(!k.draft.open && !k.hand.some(c => c && c.id === 'pot_of_deerg'), 'a spell never reaches the hand');
  k = mk([...Array.from({ length: 6 }, () => C('ember_bolt')), ...Array.from({ length: 10 }, () => C('cleave'))]);
  for (let i = 0; i < k.draft.hand.length; i++) k.draft.hand[i] = C('ember_bolt');
  cast(k, 'swordsman');
  const swords = k.draft.hand.filter(c => c && CARDS[c.id].sword).length;
  ok(swords === 2 && live(k) === N + 1, `Swordsman draws 2 sword cards (${swords})`);
  k = mk(); cast(k, 'disgraceful_charity');
  ok(k.draft.discarding === 2, 'Disgraceful Charity asks for 2 discards');
  k.draft.cur = 3; k.press('pick'); k.press('go');
  ok(k.draft.open && k.draft.discarding === 1 && !k.draft.hand[3], 'you choose the discard, and Fight waits until both are gone');
  k.draft.cur = 4; const left = live(k); k.press('pick');
  ok(k.draft.discarding === 0 && live(k) === left - 1 + 2 && k.pile.discard === 3, `then 2 cards are drawn (${live(k)} in the draft, ${k.pile.discard} discarded)`);
  ok(CARDS.ultimate_limiter.rarity === 'versus', 'Ultimate Limiter is versus-only');
  k = mk(); let s0 = inHand(k, 'self_destruct'), e0 = k.E.hp; k.press(s0); k.t(50);
  ok(k.P.dead && k.over && !k.over.won && k.E.hp === e0, 'Self-Destruct Button at 200 HP: Kit falls first and loses');
  k = mk(); s0 = inHand(k, 'self_destruct'); k.P.hp = k.P.max = 500; k.press(s0); k.t(50);
  ok(!k.P.dead && k.P.hp === 100 && k.E.dead, `with more than 400 HP she survives and the enemy takes 400 (Kit ${k.P.hp})`);
  k = mk(); s0 = inHand(k, 'reversal_cannon'); k.press(s0); k.t(30);
  ok(k.hand[0] && k.hand[0].id === 'reversal_cannon', 'Reversal Cannon stays in the hand until the enemy has attacked');
  Object.assign(k.E, { c: 4, x: 4, r: 1, y: 1, mt: 1 }); k.mover.place(1, 1);
  T.enemyAtk = 1; k.E.atkCd = 0; k.t(20); T.enemyAtk = 0; k.warns.length = 0; k.E.charge = 0;
  const last = k.E.last; e0 = k.E.hp;
  const onIt = last && last.tiles.map(([x, y]) => [5 - x, y]).some(([x, y]) => x === k.E.c && y === k.E.r);
  k.P.rec = 0; k.press(s0); k.t(30);
  ok(last && !k.hand[0] && (onIt ? k.E.hp < e0 : k.E.hp === e0), `Reversal Cannon fires back ${last && last.name} (${last && last.dmg}): enemy ${e0} -> ${k.E.hp}${onIt ? '' : ', not standing in it'}`);
  k = mk(); s0 = inHand(k, 'reversal_cannon'); k.E.last = { tiles: [[1, 1]], dmg: 33, name: 'test' }; Object.assign(k.E, { c: 4, x: 4, r: 1, y: 1, mt: 1 });
  e0 = k.E.hp; k.press(s0); k.t(30); ok(k.E.hp === e0 - 33, `mirrored onto the enemy's tile, it deals the attack's damage (${e0} -> ${k.E.hp})`);
  { const before = k.E.last; k.hand[0] = C('reversal_cannon'); k.P.rec = 0; const q = k.warns.length; k.press('s0'); k.t(30);
    ok(k.E.last === before && k.warns.length === q && !k.E.home, 'Reversal Cannon leaves the last attack as it was and starts nothing else'); }
  k = mk(); s0 = inHand(k, 'goblin_mode');
  const snap = JSON.stringify([k.P.hp, k.E.hp, k.E.post, k.P.post, k.FL.n]); k.press(s0); k.t(400);
  ok(JSON.stringify([k.P.hp, k.E.hp, k.E.post, k.P.post, k.FL.n]) === snap && !k.hand[0], 'Goblin Mode: it plays, and nothing happens');
}
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0;
  const mk = (deck = Array.from({ length: 20 }, () => C('cleave'))) => {
    const k = createFight({ cards: CARDS, fusions: FUSIONS, deck, enemyDef: ENEMIES.conscript, rand: () => .5 });
    k.t = ms => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60); }; return k;
  };
  const live = k => k.draft.hand.filter(Boolean).length;
  const cast = (k, id) => { k.draft.hand[0] = C(id); k.draft.cur = 0; k.press('pick'); };
  let k = mk(); cast(k, 'pinwheel'); ok(live(k) === N + 6 && k.draft.hand.length === N + 6, `Pinwheel draws 7 (${live(k)} in the draft)`);
  k = mk(); cast(k, 'bull_market'); ok(live(k) === N, 'Bull Market draws 1 now');
  for (let i = 0; i < k.draft.hand.length; i++) k.draft.hand[i] = null;
  k.press('go'); k.t(T.boutMs + 100); k.press('focus'); k.t(T.focusMs + 100); k.release('focus');
  ok(k.draft.open && live(k) === N + 1, `and 1 more in the next draft (${live(k)})`);
  k = mk([...Array.from({ length: 6 }, () => C('lunge')), ...Array.from({ length: 6 }, () => C('cleave')), C('pinwheel'), C('pot_of_deerg')]);
  const pile0 = k.pile.draw, disc0 = k.pile.discard; cast(k, 'neuter');
  ok(k.pile.draw <= 2 && k.pile.discard === disc0 + 1 + (pile0 - k.pile.draw), `Neuter: the draw pile keeps only its spells (${pile0} -> ${k.pile.draw})`);
  k = mk(); k.draft.hand[0] = C('silencer'); k.draft.cur = 0; k.press('pick');
  ok(k.draft.sel.includes(0), 'Silencer is picked into the hand, not cast in the draft');
  k.press('go'); k.t(50); const sil = k.hand.findIndex(c => c && c.id === 'silencer');
  k.mover.place(2, 1); Object.assign(k.E, { c: 3, x: 3, r: 1, y: 1, mt: 1 });
  k.press('s' + sil); k.t(300); ok(k.silencing, 'played, Silencer arms');
  k.hand[0] = C('cleave'); const uid = k.hand[0].uid, e0 = k.E.hp; k.P.rec = 0; k.press('s0'); k.t(300);
  ok(k.E.hp < e0 && !k.silencing && k.result().removed.includes(uid) && k.pile.exhausted >= 1, 'the next card works, then is out of the fight and on the removed list');
}
{
  T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0; T.doorHits = 2;
  const mk = door => { const k = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 12 }, () => C('cleave')), enemyDef: ENEMIES.conscript, rand: () => .5, door });
    k.press('pick'); k.press('go'); k.t = (ms, dirs = []) => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60, dirs); }; return k; };
  let k = mk(false); ok(!k.door && k.result().door === null, 'no door unless the fight asks for one');
  k = mk(true); const d = k.door;
  ok(d && d.c <= 1 && !(d.c === 1 && d.r === 1) && d.hp === 2, `a door stands on Kit's back two columns, off her start (${d && d.c},${d && d.r})`);
  k.mover.place(d.c, d.r === 0 ? 1 : d.r - 1 >= 0 ? d.r - 1 : 1); k.t(30);
  const toward = d.r > k.P.r ? 'down' : 'up'; k.t(200, [toward]); k.t(300);
  ok(!(k.P.c === d.c && k.P.r === d.r), `Kit can't step onto the door (she's at ${k.P.c},${k.P.r})`);
  const hit = () => { k.warns.push({ tiles: [[d.c, d.r]], dmg: 30, t: 0, dur: 1, atk: { name: 'test' }, sub: true }); k.t(40); };
  hit(); ok(d.hp === 1 && k.result().door === 'alive', 'one hit: the door holds, cracked');
  hit(); ok(d.hp === 0 && k.result().door === 'broken', 'a second hit: the door breaks');
  k.mover.place(d.c, d.r === 2 ? 1 : d.r + 1); k.t(30); const away = d.r < k.P.r ? 'up' : 'down'; k.t(200, [away]); k.t(300);
  ok(k.P.c === d.c && k.P.r === d.r, 'once broken, its tile is free again');
}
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
{ T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0; T.blockCap = 50; T.focusMs = 1200; T.focusCurve = 1; T.dimOn = 0;
  const mk = (id, mods = {}) => createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 10 }, () => copy(id, CARDS)), enemyDef: ENEMIES.conscript, mods, rand: () => .5 });
  const run = (k, ms, dirs = []) => { for (let x = 0; x < ms; x += 1000 / 60) k.update(1000 / 60, dirs, null); };
  const pick3 = k => { k.press('pick'); k.press('right'); k.press('pick'); k.press('right'); k.press('pick'); k.press('go'); run(k, 100); };
  const k = mk('pt_brace'); pick3(k);
  k.press('use'); run(k, 300); ok(k.P.blk === 25, `Brace gives 25 Block (${k.P.blk})`);
  k.press('use'); run(k, 300); k.press('use'); run(k, 300); ok(k.P.blk === 50, `Block stacks to its cap of 50 (${k.P.blk})`);
  const a = ENEMIES.conscript.attacks[0], hp0 = k.P.hp; k.attack(a); run(k, 3000);
  const d = Math.round(a.dmg);
  ok(k.P.hp === hp0 - Math.max(0, d - 50) && k.P.blk === Math.max(0, 50 - d), `an unguarded ${d} hit spends Block first: HP ${hp0} -> ${k.P.hp}, Block 50 -> ${k.P.blk}`);
  run(k, T.boutMs + 100); const before = k.P.blk; k.press('focus'); run(k, 1300); ok(before > 0 && k.draft.open && k.P.blk === 0, `Block clears when the draft opens (${before} -> ${k.P.blk})`);
  const s = mk('pt_long_sword', { meleeMult: 1.16, dmgMult: 1.2 }); pick3(s); s.E.c = s.E.x = 3; s.E.r = s.E.y = 1;
  run(s, 200, ['right']); run(s, 300); const e0 = s.E.hp; s.press('use'); run(s, 400);
  ok(s.E.hp === e0 - 100, `a playtest card deals its printed damage, whatever the attribute and relic bonuses (${e0 - s.E.hp})`);
  const g = mk('pt_grenade'); pick3(g); g.E.c = g.E.x = 4; g.E.r = g.E.y = 1; const g0 = g.E.hp; g.press('use');
  run(g, 500); const mid = g.E.hp; run(g, 400);
  ok(mid === g0 && g.E.hp === g0 - 120, `Grenade lands on the panel 3 ahead after about 0.6 s for 120 (${g0} -> ${mid} -> ${g.E.hp})`);
}
{
  T.enemyAtk = 1; T.enemyMove = 1; T.turnBanner = 0; T.clashOn = 0;
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const deck = Array.from({ length: 10 }, () => copy('cleave', CARDS, { code: 'a' }));
  const mkF = partner => { const fx = createFight({ cards: CARDS, fusions: FUSIONS, deck, enemyDef: ENEMIES.conscript, partnerDef: partner ? ENEMIES.sentry : null, hp: 1e6, maxHp: 1e6, rand: rnd }); fx.press('go'); return fx; };
  const play = (fx, ms) => { const n = [0, 0]; let shared = 0; for (let t = 0; t < ms; t += 1000 / 60) { fx.update(1000 / 60); for (const e of fx.events.splice(0)) if (e.k === 'warn') n[e.fi || 0]++; if (fx.foes.length > 1 && !fx.foes[0].dead && !fx.foes[1].dead && fx.foes[0].c === fx.foes[1].c && fx.foes[0].r === fx.foes[1].r) shared++; if (fx.draft.open) fx.press('go'); } return { n, shared }; };
  const solo = play(mkF(false), 120000), d = mkF(true);
  ok(d.foes.length === 2 && d.foes[1].c === 5 && d.foes[1].r !== 1, `a two-enemy fight puts the second foe on the back column, off the first's row (${d.foes[1].c},${d.foes[1].r})`);
  const two = play(d, 120000);
  const ratio = two.n[0] / solo.n[0];
  ok(ratio > T.duoAtkRate * .6 && ratio < T.duoAtkRate * 1.5, `with two alive, the first attacks about ${Math.round(T.duoAtkRate * 100)}% as often as alone (${two.n[0]} vs ${solo.n[0]} in 2 min)`);
  ok(two.n[1] > 0 && two.n[1] < solo.n[0] * .7, `the second attacks too, about as rarely (${two.n[1]})`);
  ok(two.shared === 0, `the two never stand on the same tile (${two.shared} frames)`);
  const e1 = mkF(true); for (const fz of e1.foes) { fz.c = fz.x = fz.fx = 4; } e1.foes[0].r = e1.foes[0].y = 1; e1.foes[1].r = e1.foes[1].y = 0;
  e1.foes[1].hp = 1; e1.foes[1].broken = 0;
  const h0 = e1.foes[0].hp; e1.hand[0] = copy('cleave', CARDS, { code: 'a' }); e1.mover.place(3, 0); e1.press('s0'); for (let t = 0; t < 500; t += 1000 / 60) e1.update(1000 / 60);
  ok(e1.foes[1].dead && e1.foes[0].hp === h0 && !e1.over, `a Cleave hits the foe in Kit's row; the other is untouched and the fight goes on (${e1.foes[1].dead}, ${e1.over})`);
  const after = play(e1, 60000).n[0], alone = play(mkF(false), 60000).n[0];
  ok(after > alone * .6, `once one falls, the other attacks at its normal rate again (${after} vs ${alone} in a minute)`);
  e1.foes[0].broken = 0; e1.devEnd(true);
  ok(e1.over && e1.over.won && e1.result().enemyName === 'Hollow Conscript & Hollow Sentry', `the fight is won only when both fall (${e1.result().enemyName})`);
  T.enemyAtk = 0; T.enemyMove = 0;
}
{
  const deck = Array.from({ length: 10 }, () => copy('cleave', CARDS, { code: 'a' }));
  const fx = createFight({ cards: CARDS, fusions: FUSIONS, deck, enemyDef: ENEMIES.conscript, partnerDef: ENEMIES.sentry, hp: 1, maxHp: 100, rand: () => .5 });
  fx.press('go'); fx.mover.place(1, 1);
  const hitKit = { id: 'test_hit', name: 'Test', pattern: 'target', windup: 300, dmg: 50, parryable: true, kind: 'physical', range: 'ranged' };
  fx.attack({ ...hitKit, id: 'test_a' }); fx.attack({ ...hitKit, id: 'test_b' });
  let threw = null; try { for (let t = 0; t < 800; t += 1000 / 60) fx.update(1000 / 60); } catch (e) { threw = e; }
  ok(!threw && fx.P.dead && fx.over && !fx.over.won, `two attacks landing on Kit in the same frame end the fight without a crash (${threw ? threw.message : 'no error'})`);
}
console.log(fails ? fails + ' FAILED' : 'ALL RULE CHECKS PASSED'); process.exit(fails ? 1 : 0);
