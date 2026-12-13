const mem = {}; globalThis.localStorage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const { createRunner, NROWS, GRID_ROWS, GRID_COLS, GRID_NO_ELITE } = await import('../src/run/run.js');
const { T } = await import('../src/tuning.js');
const C = await import('../content/cards.js'), E = await import('../content/enemies.js'), V = await import('../content/events.js'), K = await import('../content/kit.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };
const base = { CARDS: C.CARDS, RELICS: C.RELICS, EVENTS: V.EVENTS, SITES: V.SITES, ENEMIES: E.ENEMIES, ENCOUNTERS: E.ENCOUNTERS, KIT: K.KIT, STARTER: K.STARTER, BONUS_POOL: C.BONUS_POOL, ATTRIBUTES: K.ATTRIBUTES, attrMods: K.attrMods };

function rig(content, plan, { lose = false, mapStyle = 'road', out = {} } = {}) {
  const seen = [], fights = [];
  const run1 = (name, p) => { seen.push(name); try { plan(name, p, seen); } catch (e) { fails++; console.log('FAIL thrown on', name, e.message); } };
  const ui = { show: run1, overlay: (name, p) => run1('ov:' + name, p), close() { seen.push('close'); }, lab() {} };
  const startFight = (o, onEnd) => { seen.push('fight:' + o.enemyId); fights.push(o); onEnd({ won: !lose, hp: lose ? 0 : o.hp, flasks: o.flaskNow, stats: {}, enemyName: E.ENEMIES[o.enemyId].name, ...out }); };
  const r = createRunner({ ui, startFight, content, mapStyle });
  return { r, seen, fights };
}

for (const [id, ev] of Object.entries(V.EVENTS)) if (!ev.pt) ev.choices.forEach((ch, ci) => {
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
  ok(seen.includes('eventResult'), `${id} / ${ch.label}: no result screen (${seen.join(' > ')})`);
  ok(seen.filter(s => s === 'map').length >= 2, `${id} / ${ch.label}: never got back to the map (${seen.join(' > ')})`);
  ok(r.run && r.run.hp >= 1 && r.run.hp <= r.run.maxHp, `${id} / ${ch.label}: HP out of range ${r.run && r.run.hp}`);
});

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

for (const choice of [0, 1, 2]) {
  let step = 0;
  const { r, seen } = rig(base, (name, p) => {
    if (name === 'oath') return p.onConfirm(null);
    if (name === 'map') { if (!step++) { const n = r.run.map.rows[1][0]; n.type = 'camp'; r.run.hp = 50; p.onEnter(n.id); } return; }
    if (name === 'event' && p.site === 'camp' && p.event.choices.length === 3) return p.onChoose(choice);
    if (name === 'event' && p.site === 'camp') return p.onChoose(0);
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

{ let step = 0, fogged = null, mix = null;
  const { r, seen } = rig(base, (name, p) => {
    if (name === 'oath') return p.onConfirm(null);
    if (name === 'map') {
      if (step === 0) { mix = r.run.map.rows.slice(1, -1).flat().map(n => n.type); T.mapFog = 1; fogged = r.view().map.map(row => row.every(n => n.state === 'fog')); T.mapFog = 0; }
      if (step++ < 2) { const here = r.run.map.rows.flat().find(n => n.id === r.run.node), to = r.run.map.rows[here.row + 1].find(n => n.id === here.next.at(-1)); to.type = 'fight'; return p.onEnter(to.id); }
      return;
    }
    if (name === 'reward') return p.onPick(null);
  }, { mapStyle: 'grid' });
  r.newRun();
  const rows = r.run.map.rows;
  ok(r.run.map.style === 'grid' && rows.length === GRID_ROWS && rows[0][0].type === 'oath' && rows[GRID_ROWS - 1][0].type === 'boss', 'the grid runs from the start to the boss');
  ok(rows.slice(1, -1).length === GRID_COLS && rows.slice(1, -1).every(c => c.length === 3 && c.map(n => n.lane).join() === '0,1,2'), 'the grid is 6 columns of 3 tiles');
  ok(rows[0][0].next.length === 3 && rows[GRID_COLS].every(n => n.next.join() === rows[GRID_ROWS - 1][0].id), 'the start leads to all three lanes, and every lane of the last column to the boss');
  ok(rows.slice(1, GRID_COLS).every((c, k) => c.every((n, l) => n.next.includes(rows[k + 2][l].id) && n.next.every(id => Math.abs(rows[k + 2].findIndex(m => m.id === id) - l) <= 1))), 'every tile leads straight on in its lane, and at most one lane over');
  ok(mix && ['shop', 'elite', 'camp'].every(t => mix.includes(t)), 'a grid act has a pedlar, an elite and a campfire');
  ok(r.run.floor === 3 && seen.filter(s => s.startsWith('fight:')).length === 2, `two columns crossed on the grid (floor ${r.run.floor})`);
  ok(fogged && fogged.join() === 'false,false,false,true,true,true,true,false', `the fog hides columns 3 to 6 from the start, never the boss (${fogged})`);
  ok(r.view().mapStyle === 'grid' && r.view().map.length === GRID_ROWS, 'the view says it is the grid');
}
{ let step = 0, views = [];
  const ui = { show(name, p) {
    if (name === 'oath') return p.onConfirm(null);
    if (name === 'reward') return p.onPick(null);
    if (name !== 'map') return;
    views.push(p.view);
    if (step === 0) { step++; const t = r.run.map.rows[1][1]; t.type = 'fight'; return p.onEnter(t.id); }
    if (step === 1) { step++; const R = r.run.map.rows, off = R[2].find(n => !R[1][1].next.includes(n.id)); if (off) { p.onEnter(off.id); if (r.run.floor !== 2) return; }
      const on = R[2].find(n => n.id === R[1][1].next[0]); on.type = 'fight'; return p.onEnter(on.id); }
  }, overlay() {}, close() {}, lab() {} };
  const startFight = (o, onEnd) => onEnd({ won: true, hp: o.hp, flasks: o.flaskNow, stats: {}, enemyName: 'x' });
  const r = createRunner({ ui, startFight, content: base, mapStyle: 'grid' }); r.newRun();
  const v = views[1], here = r.run.map.rows[1][1];
  ok(v && v.board === undefined && v.map.flat().every(n => n.floor === undefined), 'a fight\'s cracks and holes never reach the map');
  ok(v && v.map[2].filter(n => n.state === 'current').map(n => n.id).join() === here.next.join(), `only the linked tiles of the next column can be picked (${v && v.map[2].map(n => n.state)})`);
  ok(r.run.floor === 3 && r.run.path.includes(here.next[0]), 'picking an unlinked tile does nothing; a linked one starts the floor');
}
{ let crossed = 0, stuck = 0, switches = 0;
  for (let i = 0; i < 400; i++) {
    const r = createRunner({ ui: { show(name, p) { if (name === 'oath') p.onConfirm(null); }, overlay() {}, close() {}, lab() {} }, startFight() {}, content: base, mapStyle: 'grid' }); r.newRun();
    const R = r.run.map.rows;
    for (let c = 1; c < GRID_COLS; c++) { const B = R[c + 1], ix = id => B.findIndex(m => m.id === id);
      R[c].forEach(n => { if (!n.next.length) stuck++; switches += n.next.length - 1; });
      if (R[c][0].next.map(ix).includes(1) && R[c][1].next.map(ix).includes(0)) crossed++;
      if (R[c][1].next.map(ix).includes(2) && R[c][2].next.map(ix).includes(1)) crossed++; }
  }
  ok(!crossed, `routes never cross (${crossed} crossings in 400 maps)`);
  ok(!stuck, `every tile has a way on (${stuck} dead ends)`);
  ok(switches > 400 * 2, `lane changes turn up (${(switches / 400).toFixed(1)} per map)`);
}
{ let menuP = null, done = false;
  const { r, seen } = rig(base, (name, p) => {
    if (name === 'oath') return p.onConfirm(null);
    if (name === 'map' && !done) { done = true; return p.onMenu(); }
    if (name === 'menu' && done) menuP = p;
  }, { mapStyle: 'grid' });
  r.newRun();
  ok(menuP && menuP.saved && seen.slice(-2).join() === 'map,menu', `the grid map's Main menu goes to the menu with the run saved (${seen.slice(-3)})`);
  if (menuP) { menuP.onContinue(); ok(seen[seen.length - 1] === 'map' && r.run.floor === 0, 'Continue from the menu comes back to the map where it was'); }
}
{ let early = 0, none = 0;
  for (let k = 0; k < 400; k++) {
    const r = createRunner({ ui: { show(name, p) { if (name === 'oath') p.onConfirm(null); }, overlay() {}, close() {}, lab() {} }, startFight() {}, content: base, mapStyle: 'grid' }); r.newRun();
    const R = r.run.map.rows; early += R.slice(1, GRID_NO_ELITE + 1).flat().filter(n => n.type === 'elite').length; if (!R.flat().some(n => n.type === 'elite')) none++;
  }
  ok(early === 0, `no elites in the grid's first ${GRID_NO_ELITE} columns (found ${early} in 400 maps)`);
  ok(none === 0, `every grid act still has an elite, later on (${none} of 400 had none)`);
}
{ let step = 0;
  const ui = { show(name, p) { if (name === 'oath') return p.onConfirm(null); if (name === 'map' && !step++) { const t = r.run.map.rows[1][1]; t.type = 'fight'; p.onEnter(t.id); } if (name === 'reward') p.onPick(null); }, overlay() {}, close() {}, lab() {} };
  const startFight = (o, onEnd) => onEnd({ won: true, hp: o.hp, flasks: o.flaskNow, stats: {}, enemyName: 'x', door: 'alive' });
  const r = createRunner({ ui, startFight, content: base, mapStyle: 'grid' }); r.newRun();
  const doors = r.run.map.rows[2].filter(n => n.type === 'door' && n.door);
  ok(doors.length === 1 && r.run.map.rows[1].every(n => n.type !== 'door'), `a standing door on the grid turns one tile of the next column gold (${r.run.map.rows[2].map(n => n.type)})`);
}

{ let step = 0, hp0 = 0;
  const { r, seen } = rig(base, (name, p) => {
    if (name === 'oath') return p.onConfirm(null);
    if (name === 'map') { if (!step++) { const n = r.run.map.rows[1][0]; n.type = 'camp'; r.run.points = 3; p.onEnter(n.id); } return; }
    if (name === 'event' && p.site === 'camp' && step === 1) { step++; hp0 = r.run.maxHp; return p.aside.onPick(); }
    if (name === 'ov:attune') { ok(p.points === 3 && p.attributes.length === 6, 'attune: 3 points and six attributes'); return p.onConfirm({ vig: 1, mig: 1 }); }
    if (name === 'event' && p.site === 'camp') return p.onChoose(0);
    if (name === 'eventResult') return p.onContinue();
  });
  r.newRun();
  ok(seen.includes('ov:attune') && seen.includes('close'), `attune: the overlay should open and close (${seen.join(' > ')})`);
  ok(r.run.attrs.vig === 11 && r.run.attrs.mig === 15, `attune: Vigor 11 and Might 15, got ${r.run.attrs.vig} / ${r.run.attrs.mig}`);
  ok(r.run.maxHp === hp0 + 10, `attune: a point of Vigor should give +10 max HP: ${hp0} -> ${r.run.maxHp}`);
  ok(r.run.points === 1 + 1, `attune: 1 point left, plus the floor's level-up: ${r.run.points}`);
}

{ for (const k of Object.keys(mem)) delete mem[k];
  const { r } = rig(base, (name, p) => {
    if (name === 'oath') return p.onConfirm(null);
    if (name === 'map') { if (r.run.floor === 0) { r.run.gold = 77; p.onEnter(r.run.map.rows[1][0].id); } }
  }, { lose: true });
  r.newRun();
  const stain = JSON.parse(mem['ashenHD.bloodstain.v1'] || 'null');
  ok(stain && stain.gold === 77 && stain.row === 1, `bloodstain: dying on row 1 with 77 gold should leave a stain there: ${JSON.stringify(stain)}`);
  let gold0 = 0, marked = null;
  const { r: r2 } = rig(base, (name, p) => {
    if (name === 'menu') ok(p.stain && p.stain.gold === 77, 'bloodstain: the menu should mention it');
    if (name === 'oath') return p.onConfirm(null);
    if (name === 'map' && r2.run.floor === 0) { marked = r2.run.map.rows[1].find(n => n.stain); ok(p.view.map[1].some(n => n.stain === 77), 'bloodstain: the map should show it');
      gold0 = r2.run.gold; return p.onEnter(marked.id); }
    if (name === 'reward') return p.onPick(null);
  });
  r2.menu(); r2.newRun();
  ok(marked && marked.stain === 0, 'bloodstain: the node should be cleared');
  ok(r2.run.gold >= gold0 + 77 + 25, `bloodstain: the 77 gold should come back on top of the fight's: ${gold0} -> ${r2.run.gold}`);
  ok(mem['ashenHD.bloodstain.v1'] == null, 'bloodstain: once taken back it is gone');
  const { r: r3 } = rig(base, (name, p) => { if (name === 'oath') return p.onConfirm(null); if (name === 'map' && r3.run.floor === 0) { r3.run.gold = 0; p.onEnter(r3.run.map.rows[1][0].id); } }, { lose: true });
  r3.newRun(); ok(mem['ashenHD.bloodstain.v1'] == null, 'bloodstain: dying with no gold leaves no stain');
}

{ for (const k of Object.keys(mem)) delete mem[k];
  const winRun = () => { const { r, seen } = rig(base, (name, p) => {
      if (name === 'oath') return p.onConfirm(null);
      if (name === 'map') { const here = r.run.map.rows.flat().find(n => n.id === r.run.node); return p.onEnter(here.next[0]); }
      if (name === 'reward') return p.onPick(null);
      if (name === 'event') { const i = p.event.choices.findIndex(c => p.canChoose(c).ok); return p.onChoose(i < 0 ? 0 : i); }
      if (name === 'eventResult') return p.onContinue();
      if (name === 'shop') return p.onLeave();
      if (name === 'cardPick') { const k = p.deck.findIndex(c => !p.filter || p.filter(c)); return p.onPick(k); }
      if (name === 'event' && p.site === 'camp') return p.onChoose(0);
    }); return { r, seen }; };
  let w = winRun(); w.r.newRun();
  ok(w.seen.includes('summary'), `ascension: the run should reach the summary (${w.seen.slice(-6).join(' > ')})`);
  ok(w.r.ascState().max === 1 && w.r.ascState().pick === 1, `ascension: winning at 0 should unlock tier 1: ${JSON.stringify(w.r.ascState())}`);
  mem['ashenHD.asc.v1'] = JSON.stringify({ max: 5, pick: 5 });
  let f5 = null, ascShown = null; const { r: r5, fights } = rig(base, (name, p) => {
    if (name === 'ascension') { ascShown = p; return p.onPick(p.pick); }
    if (name === 'oath') return p.onConfirm(null);
    if (name === 'map' && r5.run.floor === 0) { const n = r5.run.map.rows[1][0]; return p.onEnter(n.id); }
    if (name === 'reward') return p.onPick(null);
  });
  r5.newRun(); f5 = fights[0];
  ok(r5.run.asc === 5, 'ascension: a new run takes the chosen tier');
  ok(ascShown && ascShown.max === 5 && ascShown.pick === 5, `ascension: New Run should ask which tier, offering 0 to 5 and starting on the last pick: ${ascShown && JSON.stringify({ max: ascShown.max, pick: ascShown.pick })}`);
  ok(f5 && Math.abs(f5.enemyDmgMult - 1.15) < 1e-9 && Math.abs(f5.enemyHpMult - 1.15) < 1e-9, `ascension 5: a normal fight's enemy deals and has 15% more: ${f5 && [f5.enemyDmgMult, f5.enemyHpMult]}`);
  ok(f5 && f5.flaskCap === 2, `ascension 3+: one fewer flask: ${f5 && f5.flaskCap}`);
  const a = w.r.ascState(); ok(a.max === 5, 'ascension: never above 5');
}

{ for (const k of Object.keys(mem)) delete mem[k];
  const { r, seen } = rig(base, (name, p) => { if (name === 'oath') return p.onConfirm(null); });
  r.newRun(); r.abandon();
  const h = JSON.parse(mem['ashenHD.history.v1'] || '[]');
  ok(h[0] && h[0].result === 'abandoned' && seen.includes('summary') && !r.run, `abandon: should file the run and show the summary (${h[0] && h[0].result})`);
}
{
  let removeUid = null, fought = false;
  const mem2 = []; const ui = { show(name, p) { mem2.push(name);
      if (name === 'oath') return p.onConfirm(null);
      if (name === 'map' && !fought) { fought = true; const n = r.run.map.rows[1][0]; n.type = 'fight'; removeUid = r.run.deck[0].uid; return p.onEnter(n.id); }
      if (name === 'reward') return p.onPick(null); },
    overlay() {}, close() {}, lab() {} };
  const startFight = (o, onEnd) => onEnd({ won: true, hp: o.hp, flasks: o.flaskNow, stats: {}, enemyName: 'x', removed: [removeUid] });
  const r = createRunner({ ui, startFight, content: base, mapStyle: 'road' }); const n0 = (r.newRun(), r.run.deck.length);
  ok(removeUid != null && !r.run.deck.some(c => c.uid === removeUid), `Silencer: a removed card leaves the run's deck (${n0} cards before, ${r.run.deck.length} after)`);
}
{
  let phase = 0, here = null, doorNode = null, evShown = null; const T0 = (await import('../src/tuning.js')).T; const dc = T0.doorChance; T0.doorChance = 1;
  const ui = { show(name, p) {
      if (name === 'oath') return p.onConfirm(null);
      if (name === 'map') {
        if (phase === 0) { phase = 1; const n = r.run.map.rows[1][0]; n.type = 'fight'; return p.onEnter(n.id); }
        if (phase === 1) { phase = 2; here = r.run.map.rows.flat().find(n => n.id === r.run.node); doorNode = r.run.map.rows[here.row].find(n => n.type === 'door'); if (doorNode) p.onEnter(doorNode.id); return; }
        return; }
      if (name === 'reward') return p.onPick(null);
      if (name === 'event') { evShown = p.event; return p.onChoose(2); }
      if (name === 'eventResult') return p.onContinue(); },
    overlay() {}, close() {}, lab() {} };
  let asked = null;
  const startFight = (o, onEnd) => { asked = o.door; onEnd({ won: true, hp: o.hp, flasks: o.flaskNow, stats: {}, enemyName: 'x', door: o.door ? 'alive' : null }); };
  const r = createRunner({ ui, startFight, content: base, mapStyle: 'road' }); r.newRun(); T0.doorChance = dc;
  ok(asked === true, 'with doorChance 1 the fight is asked for a door');
  ok(doorNode && doorNode.row === here.row && here.next.includes(doorNode.id) && doorNode.next.length && doorNode.next.every(id => here.next.includes(id)),
    `a door node opens beside the current one, joined from it and leading on (${doorNode && doorNode.lane} beside ${here && here.lane})`);
  ok(evShown && evShown.rare, `behind it, a rare event (${evShown && evShown.id})`);
  ok(r.run.choosing && r.run.node === doorNode.id, 'and from it the road goes on');
}
{ const ptc = { ...base, PT_STARTER: K.PT_STARTER, PT_KITS: K.PT_KITS, PT_BASIC: K.PT_BASIC, PT_FIRE: K.PT_FIRE, PT_NEEDS_FIRE: K.PT_NEEDS_FIRE, PT_MULTI: K.PT_MULTI };
  const was = T.pt02; T.pt02 = 1;
  const allPt = d => d.every(c => C.CARDS[c.id] && C.CARDS[c.id].pt);
  for (const [id, ev] of Object.entries(V.EVENTS)) ev.choices.forEach((ch, ci) => {
    let done = false, blocked = null;
    const { r } = rig({ ...ptc, EVENTS: { [id]: ev } }, (name, p) => {
      if (name === 'oath') return p.onConfirm(null);
      if (name === 'map') { if (!done) { const n = r.run.map.rows[1][0]; n.type = 'event'; done = true; r.run.gold = 999; p.onEnter(n.id); } return; }
      if (name === 'event') { const q = p.canChoose(p.event.choices[ci]); blocked = !q.ok && /relic/i.test(q.why || ''); if (blocked) return; return p.onChoose(ci); }
      if (name === 'cardPick') { const k = p.deck.findIndex(c => !p.filter || p.filter(c)); return p.onPick(k < 0 ? null : k); }
      if (name === 'eventResult') return p.onContinue();
      if (name === 'reward') return p.onPick(p.cards && p.cards[0] ? { type: 'card', card: p.cards[0] } : null);
    });
    r.newRun();
    const relicy = JSON.stringify(ch.ops || []).includes('"relic"');
    ok(!blocked, `playtest ${id} / ${ch.label}: relic choice is greyed out though Brass Buckle and Last Light always fit`);
    ok(allPt(r.run.deck), `playtest ${id} / ${ch.label}: an old card got in (${r.run.deck.filter(c => !C.CARDS[c.id].pt).map(c => c.id)})`);
    ok(r.run.relics.every(rid => C.RELICS[rid].pt), `playtest ${id} / ${ch.label}: an old relic got in (${r.run.relics})`);
    ok(relicy || !r.run.relics.length, `playtest ${id} / ${ch.label}: gained a relic with no relic in the choice`);
  });
  for (const site of ['shop', 'camp']) { let step = 0, items = null;
    const { r } = rig(ptc, (name, p) => {
      if (name === 'oath') return p.onConfirm(null);
      if (name === 'map') { if (!step++) { const n = r.run.map.rows[1][0]; n.type = site; r.run.gold = 999; p.onEnter(n.id); } return; }
      if (name === 'shop') { items = p.items; return p.onLeave(); }
      if (name === 'event') return p.onChoose(2);
      if (name === 'reward') { items = p.cards.map(card => ({ kind: 'card', card })); return p.onPick(null); }
      if (name === 'eventResult') return p.onContinue();
    });
    const dig = T.digRelic; T.digRelic = site === 'camp' ? 0 : 100; r.newRun(); T.digRelic = dig;
    ok(items && items.length, `playtest ${site}: nothing offered`);
    ok(items && items.every(it => it.kind === 'remove' || (it.kind === 'card' && C.CARDS[it.card.id].pt) || (it.kind === 'relic' && C.RELICS[it.id].pt)), `playtest ${site}: offered ${items && items.map(it => it.kind === 'card' ? it.card.id : it.kind === 'relic' ? it.id : it.kind)}`);
  }
  { const shown = [];
    for (let k = 0; k < 60; k++) { let step = 0;
      const { r } = rig(ptc, (name, p) => {
        if (name === 'oath') return p.onConfirm(null);
        if (name === 'map') { if (!step++) { const n = r.run.map.rows[1][0]; n.type = k % 2 ? 'shop' : 'fight'; r.run.gold = 999; p.onEnter(n.id); } return; }
        if (name === 'shop') { p.items.forEach(it => it.card && shown.push(it.card.id)); return p.onLeave(); }
        if (name === 'reward') { p.cards.forEach(c => shown.push(c.id)); return p.onPick(null); }
      });
      r.newRun(); }
    ok(shown.length > 100 && shown.every(id => C.CARDS[id].pt && C.CARDS[id].type !== 'curse'), `playtest: no curse or retired card in a reward or pedlar card slot (${shown.length} offered)`); }
  { const ev = V.EVENTS.unsent_letter; let why = [], done = false;
    const { r } = rig({ ...ptc, EVENTS: { unsent_letter: ev } }, (name, p) => {
      if (name === 'oath') return p.onConfirm(null);
      if (name === 'map') { if (!done) { const n = r.run.map.rows[1][0]; n.type = 'event'; done = true; r.run.gold = 10;
        r.run.deck.push({ uid: 9001, id: 'pt_curse_toll', up: false, code: '*' }); p.onEnter(n.id); } return; }
      if (name === 'event') { why = p.event.choices.map(c => p.canChoose(c)); return p.onChoose(0); }
      if (name === 'eventResult') return p.onContinue();
    });
    r.newRun();
    const curses = r.run.deck.filter(c => C.CARDS[c.id].type === 'curse').map(c => c.id).sort();
    ok(why[0].ok && !why[1].ok && /already carry Toll/.test(why[1].why), `The Unsent Letter: the Toll bargain is greyed out while you carry Toll (${why[1].why})`);
    ok(r.run.gold === 70 && curses.join() === 'pt_curse_dead_letter,pt_curse_toll', `taking the fare adds Dead Letter and 60 gold (${r.run.gold}, ${curses})`);
    let why2 = null, done2 = false;
    const { r: r2 } = rig({ ...ptc, EVENTS: { red_forge: V.EVENTS.red_forge } }, (name, p) => {
      if (name === 'oath') return p.onConfirm(null);
      if (name === 'map') { if (!done2) { const n = r2.run.map.rows[1][0]; n.type = 'event'; done2 = true;
        r2.run.deck.push({ uid: 9001, id: 'pt_curse_toll', up: false, code: '*' }, { uid: 9002, id: 'pt_curse_dead_letter', up: false, code: '*' }); p.onEnter(n.id); } return; }
      if (name === 'event') { why2 = p.event.choices.map(c => p.canChoose(c)); return p.onChoose(3); }
      if (name === 'eventResult') return p.onContinue();
    });
    r2.newRun();
    ok(why2 && why2.slice(0, 3).every(q => !q.ok && /2 curses at most/.test(q.why)) && why2[3].ok, `The Red Forge: every bargain is greyed out with two curses in the deck (${why2 && why2[0].why})`); }
  { let done = false;
    const { r } = rig(ptc, (name, p) => {
      if (name === 'oath') return p.onConfirm(null);
      if (name === 'map') { if (!done) { const n = r.run.map.rows[1][0]; n.type = 'fight'; done = true; r.run.gold = 4; p.onEnter(n.id); } return; }
      if (name === 'reward') return p.onPick(null);
    }, { out: { goldLost: 6 } });
    r.newRun();
    ok(r.run.gold >= T.goldFight - 5 && r.run.log.some(l => /Toll took 4 gold/.test(l.text)), `Toll can only take the gold you have: 4 of 6 (${r.run.gold})`); }
  { const fitsDeck = (rid, deck) => (C.RELICS[rid].needs || []).every(g => g.some(n => n === 'curse' ? deck.some(c => C.CARDS[c.id].type === 'curse') : n === 'sword' ? deck.some(c => C.CARDS[c.id].sword) : deck.some(c => c.id === n)));
    const seen = {}, priced = []; let unfit = [];
    for (let k = 0; k < 120; k++) { let step = 0;
      const { r } = rig(ptc, (name, p) => {
        if (name === 'oath') return p.onConfirm(null);
        if (name === 'map') { if (!step++) { const n = r.run.map.rows[1][0]; n.type = 'shop'; if (k % 3 === 0) r.run.deck.push({ uid: 9100, id: 'pt_curse_toll', up: false, code: '*' }); p.onEnter(n.id); } return; }
        if (name === 'shop') { for (const it of p.items) if (it.kind === 'relic') { seen[it.id] = (seen[it.id] || 0) + 1; priced.push([it.id, it.price]); if (!fitsDeck(it.id, r.run.deck)) unfit.push(it.id); } return p.onLeave(); }
      });
      r.newRun(); }
    ok(Object.keys(seen).length >= 2 && Object.keys(seen).every(id => C.RELICS[id].pt), `pedlar offers Playtest 02 relics only (${Object.keys(seen)})`);
    ok(!unfit.length, `pedlar only offers relics the deck can use (offered ${unfit.slice(0, 3)})`);
    ok(!seen.pt_relic_hourglass_heart && !seen.pt_relic_twin_watch, 'no Checkmate, Double Tap or Echo in the starting deck, so no Hourglass Heart or Twin Watch');
    ok(seen.pt_relic_ash_locket > 0, `with a curse in the deck, Ash Locket can be offered (${seen.pt_relic_ash_locket || 0})`);
    const want = { common: T.ptRelicCommon, uncommon: T.ptRelicUncommon, rare: T.ptRelicRare };
    ok(priced.every(([id, pr]) => pr === want[C.RELICS[id].rarity]), `pedlar relic prices follow the tier (${priced.slice(0, 3).map(x => x.join(' '))})`);
    ok(T.ptRelicCommon === 90 && T.ptRelicUncommon === 130 && T.ptRelicRare === 175, 'relic prices default to 90, 130 and 175'); }
  for (const kind of ['fight', 'elite']) { let done = false, offered;
    const { r, fights } = rig(ptc, (name, p) => {
      if (name === 'oath') return p.onConfirm(null);
      if (name === 'map') { if (!done) { const n = r.run.map.rows[1][0]; n.type = kind; done = true; p.onEnter(n.id); } return; }
      if (name === 'reward') { offered = p.relic; return p.onPick(p.relic ? { type: 'relic', id: p.relic } : null); }
    });
    r.newRun();
    if (kind === 'fight') ok(!offered, `playtest: an ordinary fight offers no relic (${offered})`);
    else ok(offered && C.RELICS[offered].pt && r.run.relics.includes(offered), `playtest: an elite offers a Playtest 02 relic you can take (${offered})`); }
  { let done = false;
    const { r, fights } = rig(ptc, (name, p) => {
      if (name === 'oath') return p.onConfirm(null);
      if (name === 'map') { if (!done) { r.run.relics.push('pt_relic_brass_buckle', 'ember_locket'); const n = r.run.map.rows[1][0]; n.type = 'fight'; done = true; p.onEnter(n.id); } return; }
      if (name === 'reward') return p.onPick(null);
    });
    r.newRun();
    ok(fights[0] && fights[0].relics.map(x => x.id).join() === 'pt_relic_brass_buckle', `the fight gets the Playtest 02 relics you carry (${fights[0] && fights[0].relics.map(x => x.id)})`); }
  { let done = false;
    const { r } = rig(ptc, (name, p) => {
      if (name === 'oath') return p.onConfirm(null);
      if (name === 'map') { if (!done) { const n = r.run.map.rows[1][0]; n.type = 'camp'; done = true; p.onEnter(n.id); } return; }
      if (name === 'event') return p.onChoose(2);
      if (name === 'eventResult') return p.onContinue();
      if (name === 'reward') return p.onPick(null);
    });
    const dig = T.digRelic; T.digRelic = 100; r.newRun(); T.digRelic = dig;
    ok(r.run.relics.length === 1 && C.RELICS[r.run.relics[0]].pt, `digging at the campfire can turn up a Playtest 02 relic (${r.run.relics})`); }
  T.pt02 = was;
}
{ const rows = [];
  const { r, fights } = rig(base, (name, p) => {
    if (name === 'oath') return p.onConfirm(null);
    if (name === 'map') { if ((r.run.act || 0) > 0) return; for (const row of r.run.map.rows.slice(1, -1)) for (const n of row) n.type = 'fight';
      const n = p.view.map.flat().find(x => x.state === 'current'); if (n) { rows.push(n.row); p.onEnter(n.id); } return; }
    if (name === 'reward') return p.onPick(null);
    if (name === 'cardPick') return p.onPick(null);
    if (p && p.onContinue) return p.onContinue();
  }, { mapStyle: 'grid' });
  r.newRun();
  const per = GRID_COLS + 2, got = fights.slice(0, rows.length).map((f, i) => [rows[i], f.half]);
  ok(got.length >= GRID_COLS, `flip at half act: only ${got.length} fights in act 1`);
  for (const [row, half] of got) ok(half === row * 2 >= per, `flip at half act: column ${row} should${row * 2 >= per ? '' : ' not'} be flagged half`);
}

{ const { createAchievements, ACH_KEY } = await import('../src/run/achievements.js'); const { ACHIEVEMENTS } = await import('../content/achievements.js');
  ok(ACHIEVEMENTS.length === 20 && new Set(ACHIEVEMENTS.map(a => a.id)).size === 20, `achievements: there should be 20 with unique ids (${ACHIEVEMENTS.length})`);
  const a = createAchievements({ persist: false }), ids = l => l.map(x => x.id).sort().join();
  ok(ids(a.fight({ won: true, kind: 'fight', hp: 40, stats: { taken: 3, parries: 1 } })) === 'first_blood,steel_on_steel', 'achievements: a first win with a deflect');
  ok(ids(a.fight({ won: true, kind: 'boss', act: 0, hp: 4, stats: { taken: 9, flasks: 0, parries: 10, blinks: 1, kicks: 2 } })) === 'act1_boss,blink_strike,by_a_thread,kick,sober,unbreakable', 'achievements: an act 1 boss on low HP');
  ok(!a.fight({ won: false, kind: 'boss', act: 1, hp: 0, stats: {} }).length && !a.has('act2_boss'), 'achievements: losing to a boss unlocks nothing');
  ok(ids(a.fight({ won: true, kind: 'elite', act: 1, hp: 30, stats: {} })) === 'elite_hunter,untouched', 'achievements: an elite without being hit');
  ok(ids(a.run({ gold: 300, relics: [1, 2, 3, 4] })) === 'hoarder' && ids(a.run({ gold: 0, relics: [1, 2, 3, 4, 5] })) === 'collector', 'achievements: gold and relics');
  ok(ids(a.end({ result: 'victory', asc: 0 })) === 'end_of_the_road' && ids(a.end({ result: 'victory', asc: 1 })) === 'ascendant', 'achievements: Ascension needs a win at 1 or more');
  for (let i = 0; i < 21; i++) a.fight({ won: true, kind: 'fight', hp: 20, stats: { taken: 1 } });
  ok(ids(a.fight({ won: true, kind: 'fight', hp: 20, stats: { taken: 1 } })) === 'veteran' && a.view().find(x => x.id === 'veteran').progress === 25, 'achievements: Veteran at 25 wins');
  for (const k of Object.keys(mem)) delete mem[k];
  const { r, seen } = rig(base, (name, p) => {
    if (name === 'oath') return p.onConfirm(null);
    if (name === 'map') { const here = r.run.map.rows.flat().find(n => n.id === r.run.node); return p.onEnter(here.next[0]); }
    if (name === 'reward') return p.onPick(null);
    if (name === 'event' && p.site === 'camp') return p.onChoose(0);
    if (name === 'event') { const i = p.event.choices.findIndex(c => p.canChoose(c).ok); return p.onChoose(i < 0 ? 0 : i); }
    if (name === 'eventResult') return p.onContinue();
    if (name === 'shop') return p.onLeave();
    if (name === 'cardPick') { const k = p.deck.findIndex(c => !p.filter || p.filter(c)); return p.onPick(k); }
  }, { out: { stats: { taken: 2 } } });
  r.newRun();
  const got = JSON.parse(mem[ACH_KEY] || '{}').got || {}, acts = r.acts.length;
  ok(seen.includes('summary') && got.first_blood && got.end_of_the_road && got.act1_boss && (acts < 3 || got.act3_boss), `achievements: a won run should unlock its bosses and the win (${Object.keys(got).join()})`);
  let shown = null;
  const { r: r2 } = rig(base, (name, p) => { if (name === 'menu') p.onAchievements(); if (name === 'achievements') shown = p; });
  r2.menu(); ok(shown && shown.list.length === 20 && shown.list.find(x => x.id === 'first_blood').at > 0, 'achievements: the menu opens the page, with saved unlocks');
}

console.log(fails ? fails + ' FAILED' : 'ALL RUN CHECKS PASSED'); process.exit(fails ? 1 : 0);
