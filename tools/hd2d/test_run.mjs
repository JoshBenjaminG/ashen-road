// The run's rules, headless: every choice of every event, the pedlar, the campfire's three choices, a reward, and
// the map's shape. A stub stands in for the screens and answers each one the simplest way.
// usage: node tools/hd2d/test_run.mjs
const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const { createRunner, NROWS } = await import('../../hd2d/src/run/run.js');
const C = await import('../../hd2d/content/cards.js'), E = await import('../../hd2d/content/enemies.js'), V = await import('../../hd2d/content/events.js'), K = await import('../../hd2d/content/kit.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const base = { CARDS: C.CARDS, RELICS: C.RELICS, EVENTS: V.EVENTS, SITES: V.SITES, ENEMIES: E.ENEMIES, ENCOUNTERS: E.ENCOUNTERS, KIT: K.KIT, STARTER: K.STARTER, BONUS_POOL: C.BONUS_POOL, attrMods: K.attrMods };

/* a runner whose screens answer themselves; `plan` decides what to do on each screen */
function rig(content, plan) {
  const seen = [];
  const ui = { show(name, p) { seen.push(name); try { plan(name, p, seen); } catch (e) { fails++; console.log('FAIL thrown on', name, e.message); } }, lab() {} };
  const startFight = (o, onEnd) => { seen.push('fight:' + o.enemyId); onEnd({ won: true, hp: o.hp, flasks: o.flaskNow, stats: {}, enemyName: E.ENEMIES[o.enemyId].name }); };
  const r = createRunner({ ui, startFight, content });
  return { r, seen };
}

// every event, every choice
for (const [id, ev] of Object.entries(V.EVENTS)) ev.choices.forEach((ch, ci) => {
  let done = false;
  const { r, seen } = rig({ ...base, EVENTS: { [id]: ev } }, (name, p) => {
    if (name === 'menu') return;
    if (name === 'oath') return p.onConfirm(null);
    if (name === 'map') { if (!done) { const n = r.run.map.rows[1][0]; n.type = 'event'; done = true;
      r.run.gold = 999; while (r.run.deck.length < 14) r.run.deck.push({ ...r.run.deck[0], uid: 5000 + r.run.deck.length }); p.onEnter(n.id); } return; }
    if (name === 'event') return p.onChoose(ci);
    if (name === 'cardPick') { const k = p.deck.findIndex(c => !p.filter || p.filter(c)); return p.onPick(k < 0 ? null : k); }
    if (name === 'eventResult') return p.onContinue();
    if (name === 'reward') return p.onPick(null);
  });
  r.newRun();
  // the choice ran: we got its result screen and moved on to the map (or a fight first)
  ok(seen.includes('eventResult'), `${id} / ${ch.label}: no result screen (${seen.join(' > ')})`);
  ok(seen.filter(s => s === 'map').length >= 2, `${id} / ${ch.label}: never got back to the map (${seen.join(' > ')})`);
  ok(r.run && r.run.hp >= 1 && r.run.hp <= r.run.maxHp, `${id} / ${ch.label}: HP out of range ${r.run && r.run.hp}`);
});

// the pedlar: buy what we can afford, remove a card, leave
{ let step = 0;
  const { r, seen } = rig(base, (name, p) => {
    if (name === 'oath') return p.onConfirm(null);
    if (name === 'map') { if (!step++) { const n = r.run.map.rows[1][0]; n.type = 'shop'; r.run.gold = 999; p.onEnter(n.id); } return; }
    if (name === 'shop') { const i = p.items.findIndex(it => !it.sold); if (i >= 0 && step < 6) { step++; return p.onBuy(i); } return p.onLeave(); }
    if (name === 'cardPick') return p.onPick(0);
  });
  r.newRun();
  ok(r.run.relics.length === 2, `pedlar: the relic should be bought (relics ${r.run.relics})`);
  ok(r.run.deck.length === 10 + 3 - 1, `pedlar: 3 cards bought and 1 removed from 10 should leave 12, got ${r.run.deck.length}`);
  ok(r.run.gold < 999, 'pedlar: gold should be spent');
}

// the campfire: rest, smith, dig
for (const choice of [0, 1, 2]) {
  let step = 0;
  const { r, seen } = rig(base, (name, p) => {
    if (name === 'oath') return p.onConfirm(null);
    if (name === 'map') { if (!step++) { const n = r.run.map.rows[1][0]; n.type = 'camp'; r.run.hp = 50; p.onEnter(n.id); } return; }
    if (name === 'event' && p.site === 'camp' && p.event.choices.length === 3) return p.onChoose(choice);
    if (name === 'event' && p.site === 'camp') return p.onChoose(0);   // move on
    if (name === 'cardPick') { const k = p.deck.findIndex(c => !p.filter || p.filter(c)); return p.onPick(k); }
    if (name === 'reward') return p.onPick({ type: 'card', card: p.cards[0] });
    if (name === 'eventResult') return p.onContinue();
  });
  r.newRun();
  if (choice === 0) ok(r.run.hp === 50 + Math.round(r.run.maxHp * .3), `rest should heal 30% of max HP: ${r.run.hp}`);
  if (choice === 1) ok(r.run.deck.some(c => c.up), 'smith should upgrade a card');
  if (choice === 2) ok(r.run.deck.length === 11 || r.run.relics.length === 2, 'dig should find a card or a relic');
  ok(seen.filter(s => s === 'map').length >= 2, `campfire ${choice}: should end back on the map (${seen.join(' > ')})`);
}

// a fight's reward, and the map's shape
{ let step = 0;
  const { r, seen } = rig(base, (name, p) => {
    if (name === 'oath') return p.onConfirm(p.bonus[0]);
    if (name === 'map') { if (!step++) p.onEnter(r.run.map.rows[1][0].id); return; }
    if (name === 'reward') return p.onPick({ type: 'card', card: p.cards[0] });
  });
  r.newRun();
  ok(seen.some(s => s.startsWith('fight:')), 'row 1 should be a fight');
  ok(r.run.deck.length === 12, `the gift and a reward card should make 12, got ${r.run.deck.length}`);
  ok(r.run.gold > 60, 'a won fight should pay gold');
  ok(r.run.level === 2, 'finishing a floor should level up');
  const rows = r.run.map.rows;
  ok(rows.length === NROWS && rows[0][0].type === 'oath' && rows[NROWS - 1][0].type === 'boss', 'the road runs from the Oath to the boss');
  ok(rows[1].every(n => n.type === 'fight') && rows[NROWS - 2].every(n => n.type === 'camp'), 'row 1 is fights and the row before the boss campfires');
  ok(rows.slice(0, -1).flat().every(n => n.next.length > 0), 'every node leads somewhere');
}
console.log(fails ? fails + ' FAILED' : 'ALL RUN CHECKS PASSED'); process.exit(fails ? 1 : 0);
