globalThis.localStorage = { getItem: () => null, setItem() {} };
const { createFight } = await import('../src/combat/fight.js');
const { CARDS, FUSIONS, RELICS } = await import('../content/cards.js');
const { ENEMIES } = await import('../content/enemies.js');
const { copy } = await import('../src/combat/codes.js');
const { T } = await import('../src/tuning.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
T.enemyAtk = 0; T.enemyMove = 0; T.turnBanner = 0; T.dimOn = 0; T.blockCap = 50; T.hitOnStrike = 1;

const cp = id => copy(id.replace(/\+$/, ''), CARDS, { up: /\+$/.test(id) });
function mk(hand, { at = [1, 1], foe = [4, 1], foe2 = null, deck = [], hp = 200, relics = [] } = {}) {
  const f = createFight({ cards: CARDS, fusions: FUSIONS, deck: deck.map(cp), enemyDef: ENEMIES.conscript, enemyHpMult: 20, hp, maxHp: 200, rand: () => .5, relics: relics.map(id => RELICS[id]), partnerDef: foe2 ? ENEMIES.conscript : null });
  f.press('go');
  hand.forEach((id, i) => { f.hand[i] = id ? cp(id) : null; });
  f.mover.place(at[0], at[1]); f.E.c = f.E.x = f.E.fx = foe[0]; f.E.r = f.E.y = f.E.fy = foe[1];
  if (foe2) { const g = f.foes[1]; g.c = g.x = g.fx = foe2[0]; g.r = g.y = g.fy = foe2[1]; }
  return f;
}
const run = (f, ms, dirs = [], held = null) => { for (let t = 0; t < ms; t += 1000 / 60) f.update(1000 / 60, dirs, held); };
const use = (f, slot, ms = 700, held = null) => { f.press('s' + slot); run(f, ms, [], held); };
const dealt = (f, fn) => { const h0 = f.E.hp; fn(); return h0 - f.E.hp; };

{ const f = mk(['pt_strength', 'pt_double_tap', 'pt_gatling']); use(f, 0); use(f, 1);
  ok(dealt(f, () => use(f, 2, 3500)) === 192, 'Strength + Gatling Gun + Double Tap: 12 x 16 = 192 on a stationary target'); }
{ const f = mk(['pt_strength', 'pt_double_tap', 'pt_gatling']); use(f, 0); use(f, 1);
  const d = dealt(f, () => { const h0 = f.E.hp; f.press('s2'); for (let k = 0; k < 200 && h0 - f.E.hp < 32; k++) run(f, 1000 / 60); f.press('guard'); run(f, 3000); f.release('guard'); });
  ok(d === 64, `cancel the volley after two shots: four hits in all for 64 (${d})`); }
{ const f = mk(['pt_juggernaut', 'pt_brace', 'pt_brace', 'pt_shield_bash'], { foe: [3, 1], at: [2, 1] }); use(f, 0);
  const z = dealt(f, () => { use(f, 1); use(f, 2); });
  ok(f.P.blk === 50 && z === 70, `Juggernaut + two Brace: 50 Block and 70 indirect damage (${f.P.blk}, ${z})`);
  const b = dealt(f, () => use(f, 3));
  ok(b === 150 && f.P.blk === 0, `Shield Bash then deals 150 and spends the Block (${b}, ${f.P.blk})`); }
{ const f = mk(['pt_panel_steal', 'pt_close_quarters', 'pt_finisher'], { at: [2, 1], foe: [5, 1] }); use(f, 0); use(f, 1);
  run(f, 300, ['right']); run(f, 300); f.E.broken = 6000;
  ok(f.P.c === 3, `Panel Steal lets Kit step onto D2 (column ${f.P.c})`);
  const d = dealt(f, () => use(f, 2));
  ok(d === 215, `Close Quarters + Finisher from D2 on a broken target on F2: 215 (${d})`); }
{ const f = mk(['pt_strength', 'pt_close_quarters', 'pt_grass_seed', 'pt_fire_blade', 'pt_fire_blade'], { at: [1, 1], foe: [3, 1] }); use(f, 0); use(f, 1); use(f, 2);
  ok(f.pt.grass.length === 9, `Grass Seed from B2 covers a 3 x 3 patch around E2 (${f.pt.grass.length} tiles)`);
  f.mover.place(2, 1); const g = dealt(f, () => use(f, 3));
  ok(g === 248, `Strength + Fire Blade + Close Quarters on grass: (85 + 4 + 35) x 2 = 248 (${g})`);
  const b = dealt(f, () => use(f, 4));
  ok(b === 124, `the next hit on the now bare floor deals 124 (${b})`); }
{ const f = mk(['pt_double_tap', 'pt_crack'], { at: [1, 1], foe: [4, 1] }); use(f, 0);
  const d = dealt(f, () => use(f, 1, 1200));
  const holes = [0, 1, 2, 3, 4, 5].flatMap(c => [0, 1, 2].map(r => f.panAt(c, r))).filter(p => p && p.k === 'hole').length;
  ok(d === 160 && holes === 1, `Crack + Double Tap: one hole, two 80-damage shots (${holes} hole, ${d})`); }
{ const f = mk(['pt_everything_burns', 'pt_cannon', 'pt_echo'], { deck: ['pt_cannon'] }); use(f, 0);
  const a = dealt(f, () => use(f, 1)); const ex = f.pile.exhausted;
  const e = dealt(f, () => use(f, 2, 2600));
  ok(a === 105 && ex === 1 && e === 105 && f.pile.exhausted === 1, `Everything Burns + Echo: Cannon 105, exhausts once; Echo replays 105 and exhausts nothing more (${a}, ${e}, ${f.pile.exhausted})`); }
{ const f = mk(['pt_air_shot'], { at: [1, 1], foe: [3, 1] }); use(f, 0);
  ok(f.E.c === 4, `Air Shot pushes D2 back to E2 (column ${f.E.c})`); }
{ const f = mk(['pt_train_arrow', 'pt_train_arrow'], { at: [0, 1], foe: [5, 1] });
  const d = dealt(f, () => use(f, 0, 1000)); f.mover.place(2, 1); f.E.c = f.E.x = 3;
  const d2 = dealt(f, () => use(f, 1, 1000));
  ok(d === 125 && d2 === 25, `Train Arrow: A2 to F2 is five arrows for 125, C2 to D2 is 25 (${d}, ${d2})`); }
{ const f = mk(['pt_air_hockey'], { at: [2, 1], foe: [4, 1] });
  const d = dealt(f, () => use(f, 0, 1600));
  ok(d === 110, `Air Hockey: a stationary E2 foe takes 110 across the puck's path (${d})`); }
{ const f = mk(['pt_yo_yo'], { at: [1, 1], foe: [3, 1] }); const d = dealt(f, () => use(f, 0, 1000));
  const g = mk(['pt_yo_yo'], { at: [1, 1], foe: [4, 1] }); const d2 = dealt(g, () => use(g, 0, 1000));
  ok(d === 20 && d2 === 90, `Yo-Yo from B2: 20 on D2, 90 on E2 (${d}, ${d2})`); }
{ const f = mk(['pt_fire_pot'], { at: [2, 1], foe: [4, 1] }); const d = dealt(f, () => use(f, 0, 1000));
  const g = mk(['pt_fire_pot'], { at: [2, 1], foe: [5, 1] }); const d2 = dealt(g, () => use(g, 0, 1000));
  const h = mk(['pt_fire_pot'], { at: [2, 1], foe: [5, 0] }); const d3 = dealt(h, () => use(h, 0, 1000));
  ok(d === 65 && d2 === 30 && d3 === 0, `Fire Pot from C2: E2 65, F2 30, F1 safe (${d}, ${d2}, ${d3})`); }
{ const f = mk(['pt_wind_racket'], { at: [2, 1], foe: [3, 1] }); use(f, 0);
  ok(f.E.c === 5, `Wind Racket blows D2 to F2 on an open lane (column ${f.E.c})`); }
{ const f = mk(['pt_rock_cube', 'pt_air_shot'], { at: [1, 1], foe: [3, 1] }); use(f, 0);
  ok(f.pt.props.length === 1 && f.pt.props[0].c === 2, 'Rock Cube from B2 sits on C2');
  const d = dealt(f, () => use(f, 1, 900));
  ok(d === 120 && f.pt.props.length === 0, `Air Shot launches it into D2 for 120 (${d})`); }
{ const f = mk(['pt_black_bomb', 'pt_fire_pot'], { at: [1, 1], foe: [3, 1] }); use(f, 0);
  ok(f.pt.props.some(p => p.kind === 'bomb' && p.c === 4), 'Black Bomb from B2 lands on E2');
  const d = dealt(f, () => use(f, 1, 1000));
  ok(d === 65 + 150 && !f.pt.props.length, `Fire Pot hits D2 for 65 and its splash sets off the bomb for 150 (${d})`); }
{ const f = mk(['pt_spreader'], { at: [1, 1], foe: [4, 1], foe2: [3, 1] }); const g = f.foes[1], h2 = g.hp;
  const d = dealt(f, () => use(f, 0));
  ok(h2 - g.hp === 55 && d === 35, `Spreader: the foe on D2 takes 55, the one on E2 takes 35 (${h2 - g.hp}, ${d})`); }
{ const f = mk(['pt_juggernaut', 'pt_brace'], { at: [1, 1], foe: [5, 1], foe2: [3, 0] }); use(f, 0); const g = f.foes[1], h1 = f.E.hp, h2 = g.hp; use(f, 1);
  ok(h2 - g.hp === 35 && f.E.hp === h1, `Juggernaut in a two-enemy fight strikes the nearest foe for 35 (${h2 - g.hp}, ${h1 - f.E.hp})`); }
{ const f = mk(['pt_long_sword'], { at: [2, 1], foe: [3, 1], foe2: [4, 1] }); const g = f.foes[1], h1 = f.E.hp, h2 = g.hp; use(f, 0);
  ok(h1 - f.E.hp === 100 && h2 - g.hp === 100, `Long Sword hits both foes in the next 2 panels for 100 each (${h1 - f.E.hp}, ${h2 - g.hp})`); }
{ const f = mk(['pt_crack', 'pt_summon_black'], { at: [1, 1], foe: [4, 2] }); f.E.r = f.E.y = f.E.fy = 1; f.E.c = f.E.x = 4;
  use(f, 0); const d = dealt(f, () => use(f, 1, 900));
  ok(d === 150, `Summon Black over the hole Crack left: 150 to the nearest enemy (${d})`); }
{ const f = mk(['pt_sidestep'], { at: [1, 1] }); use(f, 0, 600, ['up']);
  ok(f.P.r === 0 && f.P.blk === 12, `Sidestep holding up: B2 to B1 with 12 Block (${f.P.c},${f.P.r}, ${f.P.blk})`); }
{ const f = mk(['pt_backflip', 'pt_backflip'], { at: [0, 1] }); use(f, 0);
  ok(f.P.c === 0 && f.P.blk === 0 && f.hand[0], 'Backflip at A2 is refused and costs nothing');
  f.mover.place(2, 1); use(f, 1); ok(f.P.c === 1 && f.P.blk === 15, `Backflip from C2 reaches B2 with 15 Block (${f.P.c}, ${f.P.blk})`); }
{ const f = mk(['pt_brace', 'pt_heavy_guard', 'pt_shield_bash'], { at: [1, 1], foe: [3, 1] }); f.P.blk = 20; use(f, 1, 100);
  ok(f.P.blk === 50 && f.pt.locked, `Heavy Guard: 20 Block reaches 50, and Kit is rooted (${f.P.blk})`);
  run(f, 300, ['up']); ok(f.P.r === 1, 'rooted: a move does nothing'); run(f, 400); ok(!f.pt.locked, 'and the lock ends'); }
{ const f = mk(['pt_juggernaut', 'pt_second_wind', 'pt_brace', 'pt_sidestep', 'pt_funeral_rites'], { foe: [3, 1] }); use(f, 0); use(f, 4);
  const d = dealt(f, () => use(f, 1));
  ok(f.P.blk === 36 && d === 35 + 40, `Second Wind exhausts two Skills for 36 Block; Juggernaut fires once, Funeral Rites twice (${f.P.blk}, ${d})`); }
{ const f = mk(['pt_juggernaut', 'pt_burning_pact', 'pt_long_sword'], { foe: [3, 1] }); use(f, 0);
  f.press('s1'); run(f, 100); ok(!!f.pt.targeting, 'Burning Pact asks which card to burn');
  const d = dealt(f, () => { f.press('use'); run(f, 400); });
  ok(f.P.blk === 30 && d === 35 && f.pile.exhausted === 1 && !f.hand[2], `it burns the spare sword: 30 Block, 35 from Juggernaut (${f.P.blk}, ${d})`); }
{ const f = mk(['pt_checkmate', 'pt_wind_racket'], { at: [2, 1], foe: [3, 1] }); f.press('s0'); run(f, 50);
  for (let k = 0; k < 3; k++) { f.update(1000 / 60, ['right']); run(f, 50); }
  f.press('use'); run(f, 100); use(f, 1, 300);
  const d = dealt(f, () => run(f, 3000));
  ok(f.E.c === 5 && d === 250, `Checkmate on F2, then Wind Racket pushes the foe onto it: 250 (${f.E.c}, ${d})`); }
{ const f = mk(['pt_cannon', 'pt_headbutt'], { at: [2, 1], foe: [3, 1], deck: ['pt_brace', 'pt_brace', 'pt_brace', 'pt_brace', 'pt_brace', 'pt_brace', 'pt_brace'] });
  use(f, 0); use(f, 1); f.draft.hand.fill(null);
  f.press('focus'); run(f, T.boutMs + T.focusMs + 600);
  ok(f.draft.open && f.pt.picker && f.pt.picker.kind === 'headbutt', 'after a Headbutt hit, the next draft opens on a choice from the discard');
  if (f.pt.picker) { const cp = f.pt.picker.opts.find(c => c.id === 'pt_cannon'); f.pt.picker.cur = f.pt.picker.opts.indexOf(cp); f.press('pick');
    ok(!f.pt.picker && f.draft.hand.includes(cp), 'the chosen Cannon goes on top of the deck and is the first card dealt'); } }
{ const f = createFight({ cards: CARDS, fusions: FUSIONS, deck: ['pt_blood_offering', 'pt_cannon', 'pt_cannon', 'pt_brace', 'pt_brace', 'pt_long_sword', 'pt_long_sword', 'pt_wide_sword', 'pt_grenade', 'pt_funeral_rites'].map(id => copy(id, CARDS)), enemyDef: ENEMIES.conscript, enemyHpMult: 20, hp: 9, maxHp: 200, rand: () => .5 });
  const k = f.draft.hand.findIndex(cp => cp && cp.id === 'pt_blood_offering');
  if (k >= 0) { f.draft.cur = k; const n0 = f.draft.hand.filter(Boolean).length; f.press('pick');
    ok(f.P.hp === 1 && f.draft.hand.filter(Boolean).length === n0 + 2 && f.pile.exhausted === 1, `Blood Offering at 9 HP: pay 8 (now ${f.P.hp}), draw 3, exhaust itself`); }
  else ok(true, 'Blood Offering not dealt with this seed; skipped'); }
{ const f = mk([], { deck: ['pt_cannon', 'pt_brace', 'pt_long_sword', 'pt_seek', 'pt_wide_sword', 'pt_grenade', 'pt_panel_steal', 'pt_hammer'] });
  f.press('focus'); run(f, T.boutMs + T.focusMs + 600);
  const k = f.draft.open ? f.draft.hand.findIndex(cp => cp && cp.id === 'pt_seek') : -1;
  if (k >= 0) { f.draft.cur = k; f.press('pick'); ok(!!f.pt.picker && f.pt.picker.kind === 'seek', 'Seek opens a choice from the draw pile');
    const want = f.pt.picker && f.pt.picker.opts[0]; f.press('pick'); ok(f.draft.hand.includes(want) && !f.pt.picker, `the chosen card (${want.id}) joins the draft`); }
  else ok(true, 'Seek not dealt with this seed; skipped'); }
{ const f = mk(['pt_checkmate'], { at: [2, 1], foe: [5, 1] }); f.press('s0'); run(f, 50); f.press('use'); run(f, 100);
  const g = mk([], { at: [2, 1], foe: [5, 1] }); const d = dealt(g, () => run(g, 3500));
  ok(d === 0, 'a new fight starts with nothing pending from the last one'); }
{ const f = mk(['pt_everything_burns', 'pt_cannon'], { deck: [] }); use(f, 0); use(f, 1); run(f, 200);
  ok(f.pt.emergency, 'Everything Burns with every attack exhausted unlocks the Ember Strike');
  f.mover.place(3, 1); f.E.c = f.E.x = 4; const d = dealt(f, () => use(f, 2, 1200));
  ok(d === 25, `the Ember Strike hits one tile ahead for 25 (${d})`); }
{ const f = mk(['pt_black_bomb', 'pt_fire_pot'], { at: [1, 1], foe: [3, 1] }); use(f, 0);
  const d = dealt(f, () => use(f, 1, 1000));
  const g = mk(['pt_black_bomb+', 'pt_fire_pot'], { at: [1, 1], foe: [3, 1] }); use(g, 0);
  const d2 = dealt(g, () => use(g, 1, 1000));
  ok(d === 65 + 150 && d2 === 65 + 185, `Black Bomb blasts for 150, Black Bomb+ for 185 (${d - 65}, ${d2 - 65})`); }
{ const f = mk(['pt_rock_cube+', 'pt_air_shot'], { at: [1, 1], foe: [3, 1] }); use(f, 0);
  const hp = f.pt.props[0] && f.pt.props[0].hp, d = dealt(f, () => use(f, 1, 900));
  ok(hp === 140 && d === 145, `Rock Cube+ makes a 140 HP block that launches for 145 (${hp}, ${d})`); }
{ const sp = CARDS.pt_strength.up.plus;
  const f = mk(['pt_strength+', 'pt_strength', 'pt_cannon']); use(f, 0); use(f, 1);
  ok(!!f.hand[1], 'a base Strength can\'t be played over Strength+');
  const d = dealt(f, () => use(f, 2));
  const g = mk(['pt_strength', 'pt_strength+', 'pt_cannon']); use(g, 0); use(g, 1);
  const d2 = dealt(g, () => use(g, 2));
  ok(d === 60 + sp && !g.hand[1] && d2 === 60 + sp, `Strength+ keeps its +${sp}, and replaces a base Strength already in play (${d}, ${d2})`); }
{ const f = mk(['pt_gatling+']); const d = dealt(f, () => use(f, 0, 3500));
  const g = mk(['pt_gatling+']);
  const d2 = dealt(g, () => { const h0 = g.E.hp; g.press('s0'); for (let k = 0; k < 200 && h0 - g.E.hp < 24; k++) run(g, 1000 / 60); g.press('guard'); run(g, 3000); g.release('guard'); });
  ok(d === 96 && d2 === 24, `Gatling Gun+: a full volley lands 8 hits for 96, a cancelled one stops at 24 (${d}, ${d2})`); }
{ const f = mk(['pt_cannon', 'pt_cannon+'], { deck: [] });
  const a = dealt(f, () => use(f, 0)), b = dealt(f, () => use(f, 1));
  f.hand.fill(null); f.draft.hand.fill(null); f.press('focus'); run(f, T.boutMs + T.focusMs + 600);
  const got = f.draft.open ? f.draft.hand.filter(c => c && c.id === 'pt_cannon').length : 0;
  f.draft.hand.forEach((c, i) => { if (c) { f.draft.cur = i; f.press('pick'); } }); f.press('go'); run(f, 100);
  const up = f.hand.findIndex(c => c && c.up), base = f.hand.findIndex(c => c && c.id === 'pt_cannon' && !c.up);
  const c = up >= 0 ? dealt(f, () => use(f, up)) : -1, d = base >= 0 ? dealt(f, () => use(f, base)) : -1;
  ok(a === 60 && b === 80 && got === 2 && c === 80 && d === 60, `Cannon hits for 60 and Cannon+ for 80, and each keeps its own number after the reshuffle (${a}, ${b}, ${c}, ${d})`); }
{ const f = mk(['pt_step_sword', 'pt_step_sword+'], { at: [1, 1], foe: [4, 1] }); use(f, 0, 700);
  const b = f.P.blk; use(f, 1, 700);
  ok(b === 0 && f.P.blk === 18 && f.P.c === 1, `Step Sword returns with no Block, Step Sword+ returns with 18 (${b}, ${f.P.blk})`); }
{ const f = mk(['pt_double_tap+', 'pt_cannon'], { foe: [4, 1] }); use(f, 0);
  ok(f.P.blk === 0, 'Double Tap+ gives no Block when armed');
  const d = dealt(f, () => use(f, 1, 1000));
  ok(d === 120 && f.P.blk === 12, `Double Tap+ repeats the Cannon and gives 12 Block when it fires (${d}, ${f.P.blk})`); }
{ const f = mk(['pt_cannon', 'pt_echo+'], { foe: [4, 1] }); use(f, 0); use(f, 1, 100);
  ok(f.P.blk === 20, `Echo+ gives 20 Block when it arms (${f.P.blk})`);
  const g = mk(['pt_echo+']); use(g, 0, 100);
  ok(g.P.blk === 0 && !!g.hand[0], 'with no attack to repeat, Echo+ is refused and gives nothing'); }
{ const f = mk([], { deck: ['pt_sacrifice+', 'pt_brace', 'pt_brace', 'pt_brace', 'pt_brace', 'pt_brace', 'pt_brace', 'pt_brace', 'pt_brace'] });
  f.P.blk = 30; f.press('focus'); run(f, T.boutMs + T.focusMs + 600);
  if (f.draft.open) f.draft.hand[0] = cp('pt_sacrifice+');
  const k = f.draft.open ? f.draft.hand.findIndex(cp => cp && cp.id === 'pt_sacrifice') : -1;
  if (k >= 0) { f.draft.cur = k; f.press('pick'); f.draft.cur = f.draft.hand.findIndex((cp, j) => cp && j !== k); f.press('pick');
    const mid = f.P.blk; f.press('go'); run(f, 100);
    ok(mid === 0 && f.P.blk === 15 && f.pile.exhausted === 1, `Sacrifice+ exhausts a card and its 15 Block lands after the Focus clears the old 30 (${mid}, ${f.P.blk})`); }
  else ok(true, 'Sacrifice+ not dealt with this seed; skipped'); }
{ const f = mk(['pt_long_sword'], { deck: ['pt_seek+', 'pt_brace', 'pt_brace', 'pt_brace', 'pt_brace', 'pt_brace', 'pt_brace'] });
  use(f, 0); f.press('focus'); run(f, T.boutMs + T.focusMs + 600);
  if (f.draft.open) f.draft.hand[0] = cp('pt_seek+');
  const k = f.draft.open ? f.draft.hand.findIndex(cp => cp && cp.id === 'pt_seek') : -1;
  if (k >= 0) { f.draft.cur = k; f.press('pick'); const pk = f.pt.picker, j = pk ? pk.opts.findIndex(c => c.id === 'pt_long_sword') : -1;
    ok(j >= 0 && pk.from[j] === 'discard', 'Seek+ also offers the Long Sword from the discard pile');
    if (j >= 0) { pk.cur = j; const want = pk.opts[j]; f.press('pick'); ok(f.draft.hand.includes(want) && f.pile.discard === 0, 'the Long Sword leaves the discard and joins the draft'); } }
  else ok(true, 'Seek+ not dealt with this seed; skipped'); }
for (const hp of [4, 5]) { const f = createFight({ cards: CARDS, fusions: FUSIONS, deck: ['pt_blood_offering+', 'pt_cannon', 'pt_cannon', 'pt_brace', 'pt_brace', 'pt_long_sword', 'pt_long_sword', 'pt_wide_sword', 'pt_grenade', 'pt_funeral_rites'].map(cp), enemyDef: ENEMIES.conscript, enemyHpMult: 20, hp, maxHp: 200, rand: () => .5 });
  f.draft.hand[0] = cp('pt_blood_offering+'); const k = 0;
  if (k >= 0) { f.draft.cur = k; f.press('pick');
    ok(hp === 4 ? f.P.hp === 4 && f.pile.exhausted === 0 : f.P.hp === 1 && f.pile.exhausted === 1, `Blood Offering+ at ${hp} HP: ${hp === 4 ? 'refused' : 'pays 4, leaving 1'} (${f.P.hp})`); }
  else ok(true, 'Blood Offering+ not dealt with this seed; skipped'); }
const fresh = (o = {}) => createFight({ cards: CARDS, fusions: FUSIONS, deck: (o.deck || Array(12).fill('pt_brace')).map(id => typeof id === 'string' ? cp(id) : id), top: o.top || [], gold: o.gold || 0, relics: (o.relics || []).map(id => RELICS[id]), enemyDef: ENEMIES.conscript, enemyHpMult: 20, hp: o.hp ?? 200, maxHp: 200, rand: () => .5 });
const deal = (f, ids) => { f.draft.hand = ids.map(id => (id ? cp(id) : null)); f.draft.cur = 0; return f.draft.hand; };
const focus = f => { f.press('focus'); run(f, T.boutMs + T.focusMs + 600); };
{ const f = fresh(); const h = deal(f, ['pt_curse_blood_debt', 'pt_brace']); f.draft.cur = 0; f.press('pick');
  ok(!f.draft.sel.length && /curse/.test(f.draft.msg), `a curse can't be readied (${f.draft.msg})`); }
{ const f = fresh(); deal(f, ['pt_quick_study', 'pt_curse_blood_debt', 'pt_brace']); f.draft.cur = 0; f.press('pick'); f.draft.cur = 1; f.press('pick'); f.press('go'); run(f, 100);
  ok(f.P.hp === 200 && f.pile.discard >= 1, `Blood Debt discarded by Quick Study before the draft closes costs nothing (${f.P.hp} HP)`); }
{ const f = fresh({ hp: 3 }); const [bd] = deal(f, ['pt_curse_blood_debt', 'pt_brace']); f.press('go'); run(f, 100);
  const a = f.P.hp, spent = f.pt.spent(bd);
  f.hand.fill(null); focus(f); const still = f.draft.hand.includes(bd); f.press('go'); run(f, 100);
  ok(a === 1 && spent && still && f.P.hp === 1, `Blood Debt left in at 3 HP ends at 1 HP, shows spent, stays in the draft and never charges again (${a}, ${f.P.hp})`); }
for (const id of ['pt_sidestep', 'pt_sidestep+']) { const f = fresh(); deal(f, ['pt_curse_lead_thread']); f.press('go'); run(f, 100);
  ['pt_juggernaut', id].forEach((x, i) => { f.hand[i] = cp(x); }); f.mover.place(1, 1); use(f, 0);
  const d = dealt(f, () => use(f, 1)), want = id === 'pt_sidestep' ? [0, 0] : [5, 35];
  ok(f.P.blk === want[0] && d === want[1] && f.pt.lead === 0, `Lead Thread then ${id === 'pt_sidestep' ? 'Sidestep' : 'Sidestep+'} with Juggernaut: ${want[0]} Block and ${want[1]} damage (${f.P.blk}, ${d})`); }
{ const f = fresh(); deal(f, ['pt_curse_lost_hour', 'pt_brace', 'pt_brace', 'pt_brace', 'pt_brace']);
  for (let i = 1; i < 5; i++) { f.draft.cur = i; f.press('pick'); } f.press('go'); run(f, 100); f.hand.fill(null); focus(f);
  ok(f.draft.open && f.draft.hand.length === 4 && f.draft.hand.filter(Boolean).length === 4, `Lost Hour: the next Focus draws 3 into 4 empty slots (${f.draft.hand.filter(Boolean).length - 1} drawn)`);
  f.draft.hand.forEach((c, i) => { if (c && c.id === 'pt_brace') { f.draft.cur = i; f.press('pick'); } }); f.press('go'); run(f, 100); f.hand.fill(null); focus(f);
  ok(f.draft.hand.filter(Boolean).length === 5, `and the Focus after that draws in full again (${f.draft.hand.filter(Boolean).length})`); }
for (const gold of [4, 50]) { const toll = cp('pt_curse_toll'); const f = fresh({ deck: [toll, ...Array(8).fill('pt_brace')], top: [toll], gold });
  ok(f.draft.hand.includes(toll) && f.result().goldLost === Math.min(6, gold) && f.pt.spent(toll), `Toll drawn with ${gold} gold loses ${Math.min(6, gold)} (${f.result().goldLost})`); }
{ const sf = cp('pt_curse_sealed_fate'), sk = cp('pt_seek'); const f = fresh({ deck: [sf, sk, ...Array(8).fill('pt_brace')], top: [sf, sk] });
  const k = f.draft.hand.indexOf(sk); f.draft.cur = k; f.press('pick');
  ok(f.draft.sealed && !f.pt.picker && f.draft.hand.includes(sk), `Sealed Fate stops Seek for the rest of the draft (${f.draft.msg})`);
  f.press('go'); run(f, 100); f.hand.fill(null); focus(f); ok(!f.draft.sealed, 'the seal lifts at the next draft'); }
{ const sk = cp('pt_seek'), bd = cp('pt_curse_blood_debt'); const f = fresh({ deck: [sk, bd, ...Array(8).fill('pt_brace')], top: [sk] });
  if (f.draft.hand.includes(bd)) f.draft.hand[f.draft.hand.indexOf(bd)] = cp('pt_brace');
  f.draft.cur = f.draft.hand.indexOf(sk); f.press('pick');
  ok(!!f.pt.picker && !f.pt.picker.opts.some(c => CARDS[c.id].type === 'curse'), 'Seek never offers a curse'); }
{ const f = fresh(); deal(f, ['pt_sacrifice', 'pt_curse_blood_debt', 'pt_brace']); f.draft.cur = 0; f.press('pick'); f.draft.cur = 1; f.press('pick');
  const ex = f.pt.exhausted; f.press('go'); run(f, 100);
  ok(ex === 1 && f.P.hp === 200, `Sacrifice can exhaust a curse, and an exhausted Blood Debt costs nothing (${ex} exhausted)`); }
{ const was = T.draftDeal; T.draftDeal = 2; const a = cp('pt_curse_dead_letter'), b = cp('pt_curse_blood_debt'), br = cp('pt_brace');
  const f = fresh({ deck: [br, a, b], top: [a, b] }); T.draftDeal = was;
  ok(f.draft.hand.includes(br), 'the opening deal holds at least one card you can ready, even with curses on top'); }

const R = id => 'pt_relic_' + id, relicState = (f, id) => f.pt.relics.find(r => r.id === R(id)) || {};
{ const f = mk(['pt_long_sword', 'pt_long_sword'], { foe: [3, 1], relics: [R('frayed_scabbard')] });
  use(f, 0); const a = f.E.post; use(f, 1); const b = f.E.post;
  ok(Math.abs(a - 20 * (ENEMIES.conscript.postureMult || 1)) < .5 && Math.abs(b - a) < .5 && relicState(f, 'frayed_scabbard').spent, `Frayed Scabbard: the first Sword hit adds 20 posture, the second adds none (${a.toFixed(1)}, ${b.toFixed(1)})`); }
{ const f = fresh({ relics: [R('brass_buckle')] }); f.press('go'); run(f, 100); const a = f.P.blk;
  f.hand.fill(null); focus(f); f.press('go'); run(f, 100);
  ok(a === 15 && f.P.blk === 0, `Brass Buckle: 15 Block once the opening draft closes, and only then (${a}, then ${f.P.blk})`); }
{ const f = fresh({ hp: 50, relics: [R('last_light')] }); f.press('go'); run(f, 100);
  ok(f.P.blk === 35 && relicState(f, 'last_light').spent, `Last Light: starting at 50 of 200 HP gives 35 Block when combat begins (${f.P.blk})`); }
{ const f = fresh({ hp: 64, relics: [R('last_light')] }); deal(f, ['pt_blood_offering', 'pt_brace']); f.draft.cur = 0; f.press('pick');
  const inDraft = f.P.blk; f.press('go'); run(f, 100);
  ok(f.P.hp === 56 && inDraft === 0 && f.P.blk === 35, `Last Light: Blood Offering to 56 HP in the draft queues 35 Block for when combat resumes (${f.P.hp} HP, ${f.P.blk} Block)`); }
{ const f = mk(['pt_grass_seed', 'pt_fire_blade', 'pt_fire_blade'], { at: [1, 1], foe: [3, 1], deck: Array(12).fill('pt_brace'), relics: [R('pressed_clover')] });
  const n0 = f.draft.hand.filter(Boolean).length; use(f, 0); f.mover.place(2, 1); use(f, 1); use(f, 2);
  f.hand.fill(null); focus(f);
  ok(f.draft.hand.filter(Boolean).length === n0 + 1, `Pressed Clover: igniting grass twice still draws just 1 extra next Focus (${n0} to ${f.draft.hand.filter(Boolean).length})`); }
{ const f = mk(['pt_sidestep', 'pt_sidestep'], { relics: [R('return_ticket')] }); use(f, 0); const a = f.P.blk; use(f, 1);
  ok(a === 24 && f.P.blk === 36, `Return Ticket: the first Sidestep gives 12 + 12 Block, the second only its own 12 (${a}, ${f.P.blk})`); }
{ const f = mk(['pt_step_sword'], { at: [1, 1], foe: [4, 1], relics: [R('return_ticket')] }); f.press('s0'); run(f, 60);
  ok(f.P.blk === 12, `Return Ticket: Step Sword's outward step counts (${f.P.blk} Block before the return)`); }
{ const f = mk(['pt_gatling', 'pt_gatling', 'pt_double_tap', 'pt_train_arrow'], { foe: [4, 1], relics: [R('counting_beads')] });
  use(f, 0, 1500); const a = f.P.blk; use(f, 1, 1500);
  ok(a === 12 && f.P.blk === 12, `Counting Beads: a 6-hit Gatling Gun gives 12 Block, once per Focus interval (${a}, ${f.P.blk})`); }
{ const f = mk(['pt_double_tap', 'pt_train_arrow'], { at: [1, 1], foe: [3, 1], relics: [R('counting_beads')] });
  use(f, 0); use(f, 1, 1500);
  ok(f.P.blk === 0, `Counting Beads: repeated hits don't count toward the 4 (${f.P.blk} Block from 2 + 2 arrows)`); }
{ const f = mk(['pt_second_wind', 'pt_brace', 'pt_brace', 'pt_brace'], { deck: Array(12).fill('pt_brace'), relics: [R('mourning_bell')] });
  const n0 = f.draft.hand.filter(Boolean).length, t0 = relicState(f, 'mourning_bell').t; use(f, 0); f.hand.fill(null); focus(f);
  ok(t0 === '0/3' && relicState(f, 'mourning_bell').spent && f.draft.hand.filter(Boolean).length === n0 + 2, `Mourning Bell: 3 exhausted means 2 extra cards next Focus (${n0} to ${f.draft.hand.filter(Boolean).length})`); }
{ const f = mk(['pt_panel_steal', 'pt_panel_steal'], { relics: [R('surveyors_chain')] }); use(f, 0, 100); const a = f.stolen; run(f, 12000); use(f, 1, 100);
  ok(a > CARDS.pt_panel_steal.ms + 2500 && f.stolen <= CARDS.pt_panel_steal.ms, `Surveyor's Chain: the first steal lasts 3 s longer, the next one doesn't (${Math.round(a)}, ${Math.round(f.stolen)})`); }
{ const f = mk(['pt_crack'], { at: [1, 1], foe: [4, 1], relics: [R('surveyors_chain')] }); use(f, 0, 50);
  ok(f.PAN[2][1] && f.PAN[2][1].t0 === CARDS.pt_crack.hole + 3000, `Surveyor's Chain: Crack's hole lasts 3 s longer (${f.PAN[2][1] && f.PAN[2][1].t0})`); }
{ const f = mk(['pt_air_shot', 'pt_air_shot'], { at: [1, 1], foe: [3, 1], relics: [R('broken_spur')] });
  use(f, 0); const a = f.E.post, c1 = f.E.c; use(f, 1);
  ok(c1 === 4 && Math.abs(a - 15 * (ENEMIES.conscript.postureMult || 1)) < .5 && Math.abs(f.E.post - a) < .5, `Broken Spur: the first push adds 15 posture, the next push that interval adds none (${a.toFixed(1)}, ${f.E.post.toFixed(1)})`); }
{ const f = mk(['pt_double_tap', 'pt_cannon'], { foe: [3, 1], relics: [R('twin_watch')] }); use(f, 0); use(f, 1, 1200);
  ok(f.pile.draw === 1 && f.pile.discard === 1 && relicState(f, 'twin_watch').spent, `Twin Watch: the repeat's hit puts the Cannon back on top of the draw pile (draw ${f.pile.draw}, discard ${f.pile.discard})`); }
{ const toll = cp('pt_curse_toll'); const f = fresh({ deck: [toll, ...Array(8).fill('pt_brace')], top: [toll], gold: 50, relics: [R('ash_locket')] });
  ok(f.result().goldLost === 0 && !f.draft.hand.includes(toll) && f.pt.exhausted === 1 && f.draft.hand.filter(Boolean).length === T.draftDeal - 1,
    `Ash Locket exhausts Toll before any gold is lost, and the draw isn't replaced (${f.result().goldLost} gold, ${f.draft.hand.filter(Boolean).length} cards)`); }
{ const f = mk(['pt_checkmate', 'pt_checkmate'], { foe: [4, 1], relics: [R('hourglass_heart')] });
  const miss = () => { f.press('s' + f.hand.findIndex(Boolean)); run(f, 200); run(f, 20, ['right']); run(f, 20); f.press('use'); run(f, 3300); };
  const a = dealt(f, miss), b = dealt(f, miss);
  ok(a === 125 && b === 0, `Hourglass Heart: a missed Checkmate beside the foe deals 125, once per fight (${a}, ${b})`); }
{ const f = mk(['pt_long_sword'], { at: [0, 1], foe: [4, 1] }); f.press('guard'); f.press('s0'); run(f, 120); f.release('guard');
  const ev = f.events.splice(0), b = ev.find(e => e.k === 'blink' && e.who === 'p'), hit = 20 * ENEMIES.conscript.hp - f.E.hp;
  run(f, 400); ok(b && b.to[0] === 3 && hit === CARDS.pt_long_sword.dmg && f.P.c === 0 && f.P.r === 1 && f.stats.blinks === 1, `Blink strike: guard + Long Sword in the enemy's row blinks beside it, hits for ${hit} and returns home (${f.P.c},${f.P.r})`); }
{ const f = mk(['pt_hammer'], { at: [0, 1], foe: [4, 1] }); f.press('guard'); f.press('s0'); run(f, 120); f.release('guard');
  ok(f.events.some(e => e.k === 'blink' && e.who === 'p'), 'Blink strike: Hammer (thrust, one ahead) blinks too'); }
{ const f = mk(['pt_long_sword'], { at: [0, 1], foe: [4, 1] }); f.press('s0'); run(f, 120);
  ok(!f.events.some(e => e.k === 'blink') && f.P.c === 0, 'Blink strike: without guard, Long Sword just swings where Kit stands'); }
{ const f = mk(['pt_cannon', 'pt_wide_sword'], { at: [0, 1], foe: [4, 1] }); f.press('guard'); f.press('s0'); run(f, 300); f.press('s1'); run(f, 300); f.release('guard');
  ok(!f.events.some(e => e.k === 'blink'), 'Blink strike: Cannon and Wide Sword never blink'); }
{ const f = mk(['pt_long_sword'], { at: [0, 1], foe: [4, 1] }); f.breakPanel(3, 1, 9000); f.press('guard'); f.press('s0'); run(f, 120); f.release('guard');
  ok(!f.events.some(e => e.k === 'blink') && f.P.c === 0, "Blink strike: no blink onto a hole beside the enemy"); }
{ const f = mk(['pt_long_sword'], { at: [0, 1], foe: [4, 1], foe2: [3, 1] }); f.press('guard'); f.press('s0'); run(f, 120); f.release('guard');
  const b = f.events.find(e => e.k === 'blink' && e.who === 'p'); ok(b && b.to[0] === 2, `Blink strike: with two enemies in the row it blinks beside the nearer one (${b && b.to})`); }
{ const f = mk(['pt_long_sword', 'pt_long_sword'], { at: [0, 1], foe: [4, 1] }); const bl = () => f.events.filter(e => e.k === 'blink' && e.who === 'p' && !e.dash && e.to[0] === 3).length;
  f.press('guard'); f.press('s0'); run(f, 700); f.release('guard'); f.press('guard'); f.press('s1'); run(f, 700); f.release('guard');
  const n1 = bl(); f.hand[0] = cp('pt_long_sword'); run(f, T.blinkCd); f.press('guard'); f.press('s0'); run(f, 300); f.release('guard');
  ok(n1 === 1 && bl() === 2, `Blink strike: after one, Kit waits blinkCd (${T.blinkCd} ms) before the next (${n1}, then ${bl()})`); }
{ const mkE = (hp, chance, seed = .1) => { T.emberChance = chance; const f = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 12 }, () => cp('pt_cannon')), enemyDef: ENEMIES.conscript, enemyHpMult: 20, hp, maxHp: 200, rand: () => seed }); return f; };
  const has = f => f.draft.hand.some(c => c && c.id === 'pt_last_ember');
  ok(!has(mkE(140, 1)), 'Last Ember: at 70% HP it is never dealt');
  ok(has(mkE(120, 1)), 'Last Ember: below 66% HP it can be dealt');
  ok(!has(mkE(120, .25, .5)), 'Last Ember: a roll over the chance deals nothing');
  const f = mkE(120, 1); ok(f.draft.hand.length === 6 && f.draft.hand.slice(0, 5).every(c => c && c.id === 'pt_cannon'), 'Last Ember: it comes as an extra place, after the normal five');
  ok(f.events.filter(e => e.k === 'emberDeal').length === 1, 'Last Ember: emberDeal fires once'); T.emberChance = .25; }
{ const lab = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 12 }, () => cp('pt_cannon')), enemyDef: ENEMIES.conscript, hp: 200, maxHp: 200, rand: () => .9, lab: true });
  T.emberLab = 1; const lab2 = createFight({ cards: CARDS, fusions: FUSIONS, deck: Array.from({ length: 12 }, () => cp('pt_cannon')), enemyDef: ENEMIES.conscript, hp: 200, maxHp: 200, rand: () => .9, lab: true }); T.emberLab = 0;
  ok(!lab.draft.hand.some(c => c && c.id === 'pt_last_ember') && lab2.draft.hand.some(c => c && c.id === 'pt_last_ember'), 'Last Ember: emberLab deals it at full HP in the Testing Grounds'); }
{ const f = mk(['pt_last_ember'], { at: [1, 1], foe: [5, 1], hp: 120 }); const h0 = f.E.hp; f.press('s0'); run(f, 20);
  const stopped = f.dim && f.dim.player && f.dim.player.tier === 'cutin'; const t0 = f.E.hp; run(f, T.emberCutinMs - 80);
  ok(stopped && f.E.hp === h0 && t0 === h0, 'Last Ember: playing it stops time with the cut-in, before any damage'); run(f, 400);
  ok(h0 - f.E.hp === 180, `Last Ember: above 25% HP it cuts the back of the row for 180 (${h0 - f.E.hp})`);
  ok(f.pile.exhausted === 1 && f.pile.discard === 0, 'Last Ember: it exhausts'); }
{ const f = mk(['pt_last_ember'], { at: [1, 1], foe: [3, 1], hp: 40 }); const h0 = f.E.hp; f.press('s0'); run(f, 20);
  ok(f.dim && f.dim.player && f.dim.player.tier === 'camera', 'Last Ember: below 25% HP the camera version plays'); run(f, T.emberCamMs + 400);
  ok(h0 - f.E.hp === 198, `Last Ember: critical, it deals 198 (${h0 - f.E.hp})`);
  const eh = f.events.find(e => e.k === 'emberHit'); ok(eh && eh.crit && eh.hit && eh.c === 3 && eh.r === 1, `Last Ember: emberHit names the enemy it struck (${eh && [eh.hit, eh.c, eh.r]})`); }
{ const f = mk(['pt_last_ember'], { at: [1, 1], foe: [4, 0], hp: 120 }); const h0 = f.E.hp; f.press('s0'); run(f, T.emberCutinMs + 400);
  ok(f.E.hp === h0, 'Last Ember: an enemy in another row is not hit'); }
{ const f = mk(['pt_last_ember', 'pt_cannon'], { at: [1, 1], foe: [5, 1], hp: 120 }); f.press('s0'); run(f, 100); f.press('s1'); f.press('guard'); run(f, 100);
  ok(f.hand[1] && f.hand[1].id === 'pt_cannon', 'Last Ember: no other card can be played while time is stopped'); f.skipStop(); run(f, 50);
  ok(!f.dim, 'Last Ember: skipStop ends the stop at once'); }
{ const kick = (f, ms = 500) => { f.press('kick'); run(f, ms); };
  const f = mk([null, null, null, null, null], { at: [2, 1], foe: [3, 1] });
  ok(T.kickOn === 1 && T.kickDmg === 10, 'the basic kick is on by default, for 10');
  ok(dealt(f, () => kick(f)) === 10 && f.stats.kicks === 1, 'with an empty hand, a kick hits the enemy on the panel in front of Kit for 10');
  f.E.c = f.E.x = f.E.fx = 4; ok(dealt(f, () => kick(f)) === 0, 'an enemy two panels away is out of reach');
  f.E.c = f.E.x = f.E.fx = 3; f.E.r = f.E.y = f.E.fy = 0; ok(dealt(f, () => kick(f)) === 0, 'so is one in the next row');
  f.E.r = f.E.y = f.E.fy = 1; T.kickDmg = 55; ok(dealt(f, () => kick(f)) === 55, 'the damage follows kickDmg (55)');
  T.kickOn = 0; const a0 = f.P.act; ok(dealt(f, () => kick(f)) === 0 && f.P.act === a0, 'with kickOn off the button does nothing');
  T.kickOn = 1; T.kickDmg = 10; }
{ const f = mk(['pt_strength'], { at: [2, 1], foe: [3, 1] }); use(f, 0);
  ok(dealt(f, () => { f.press('kick'); run(f, 500); }) === 10, 'the kick is flat: Strength does not add to it'); }
console.log(fails ? fails + ' FAILED' : 'ALL PLAYTEST CHECKS PASSED'); process.exit(fails ? 1 : 0);
