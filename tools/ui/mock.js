/* Mock content + runs for the UI harness. Real content (if present) is loaded first by harness.html;
   anything still missing is filled from here. */
(function () {
  function sq(col, mark) {
    const c = document.createElement('canvas'); c.width = c.height = 22;
    const g = c.getContext('2d');
    g.fillStyle = '#0b090e'; g.fillRect(2, 2, 18, 18);
    g.fillStyle = col; g.fillRect(3, 3, 16, 16);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(3, 3, 16, 2);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(3, 17, 16, 2);
    if (mark) { g.fillStyle = '#0b090e'; g.fillRect(9, 7, 4, 8); }
    return c.toDataURL();
  }
  const I = window.MOCK_ICONS || {};
  const cards = {
    cleave: { id: 'cleave', n: 'Cleave', cost: 1, dmg: 80, shape: 'ahead1', c: '#e0bf62', area: '1 tile ahead', rarity: 'starter', up: { dmg: 110 } },
    sweep: { id: 'sweep', n: 'Sweeping Arc', cost: 2, dmg: 80, shape: 'column', c: '#e0bf62', area: 'column ahead', rarity: 'starter', up: { dmg: 105 } },
    lunge: { id: 'lunge', n: 'Lunge', cost: 2, dmg: 70, shape: 'ahead2', c: '#e0bf62', area: '2 tiles ahead', rarity: 'common', step: 1, up: { dmg: 95, cost: 1 } },
    ember_bolt: { id: 'ember_bolt', n: 'Ember Bolt', cost: 1, dmg: 40, shape: 'row', c: '#ff8a2a', area: 'whole row', rarity: 'starter', up: { dmg: 60 } },
    fire_pot: { id: 'fire_pot', n: 'Fire Pot', cost: 1, dmg: 60, shape: 'lob3', c: '#e0603a', area: '3 tiles ahead', rarity: 'common', text: 'Lands after a short delay.', up: { dmg: 85 } },
    mend: { id: 'mend', n: 'Mend', cost: 1, dmg: 0, heal: 30, shape: 'self', c: '#b9e07a', area: 'self', rarity: 'starter', exhaust: true, up: { heal: 45 } },
    bulwark: { id: 'bulwark', n: 'Bulwark', cost: 1, dmg: 0, guard: .5, guardMs: 3000, shape: 'self', c: '#5f858c', area: 'self', rarity: 'common', up: { guard: .7 } },
    twin_cut: { id: 'twin_cut', n: 'Twin Cut', cost: 2, dmg: 45, hits: 2, shape: 'ahead1', c: '#e0bf62', area: '1 tile ahead', rarity: 'uncommon', text: 'Each hit adds posture.', posture: 10, up: { hits: 3 } },
    pyre: { id: 'pyre', n: 'Funeral Pyre', cost: 3, dmg: 150, shape: 'tiles', tiles: [[2, -1], [2, 0], [2, 1]], c: '#ec6418', area: 'column, 2 ahead', rarity: 'rare', text: 'Exhaust. Double damage against a broken foe.', vsBroken: 2, exhaust: true, up: { dmg: 200 } },
    second_wind: { id: 'second_wind', n: 'Second Wind', cost: 0, dmg: 0, energy: 2, shape: 'self', c: '#9cc3c9', area: 'self', rarity: 'uncommon', text: 'Refund 2 energy. Draw nothing.', up: { energy: 3, text: 'Refund 3 energy. Draw nothing.' } },
    ash_debt: { id: 'ash_debt', n: 'Ash Debt', cost: 0, dmg: 0, shape: 'self', c: '#86262a', area: '', rarity: 'curse', unplayable: true, text: 'Unplayable. Clogs your hand.' }
  };
  const iconMap = { cleave: 'sword', sweep: 'wide', lunge: 'long', ember_bolt: 'cannon', fire_pot: 'bomb', mend: 'recover' };
  const cols = { bulwark: '#5f858c', twin_cut: '#e6bb55', pyre: '#ec6418', second_wind: '#9cc3c9', ash_debt: '#86262a' };
  const cardIcons = {};
  Object.keys(cards).forEach(k => { cardIcons[k] = I[iconMap[k]] || sq(cols[k] || '#a39a8c'); });
  const relics = {
    oath_ring: { id: 'oath_ring', n: 'Oath Ring', text: 'Start each fight with a 30% guard for 5 seconds.', rarity: 'boss', mods: { guardStart: .3 } },
    ember_locket: { id: 'ember_locket', n: 'Ember Locket', text: 'Start each fight with 1 more energy.', rarity: 'common', mods: { energyStart: 1 } },
    pilgrim_flask: { id: 'pilgrim_flask', n: "Pilgrim's Flask", text: 'Flasks heal 20 more HP.', rarity: 'uncommon', mods: { flaskHeal: 20 } },
    cinder_eye: { id: 'cinder_eye', n: 'Cinder Eye', text: 'Successful parries refund 1 energy.', rarity: 'rare', mods: { parryEnergy: 1 } }
  };
  const relicIcons = { oath_ring: sq('#e0bf62', 1), ember_locket: sq('#ff8a2a'), pilgrim_flask: sq('#b9e07a'), cinder_eye: sq('#b8382f', 1) };
  const starters = [
    { id: 'vanguard', n: 'Vanguard', blurb: 'Close-range steel. Hits hard if you stand your ground.', c: '#e0bf62', relic: 'oath_ring',
      deck: ['cleave', 'cleave', 'cleave', 'cleave', 'cleave', 'sweep', 'sweep', 'sweep', 'lunge', 'lunge', 'mend', 'mend', 'bulwark', 'bulwark', 'ember_bolt', 'ember_bolt'] },
    { id: 'pyromancer', n: 'Ashbinder', blurb: 'Fire from afar. Keep your distance and let the embers work.', c: '#ff8a2a', relic: 'ember_locket',
      deck: ['ember_bolt', 'ember_bolt', 'ember_bolt', 'ember_bolt', 'fire_pot', 'fire_pot', 'fire_pot', 'fire_pot', 'cleave', 'cleave', 'cleave', 'mend', 'mend', 'second_wind', 'bulwark'] },
    { id: 'pilgrim', n: 'Pilgrim', blurb: 'Patience and mending. Outlast what you cannot outfight.', c: '#b9e07a', relic: null,
      deck: ['cleave', 'cleave', 'cleave', 'cleave', 'lunge', 'lunge', 'mend', 'mend', 'mend', 'bulwark', 'bulwark', 'bulwark', 'ember_bolt', 'ember_bolt', 'sweep', 'sweep', 'second_wind'] }
  ];
  const mockEvents = {
    drowned_chapel: { id: 'drowned_chapel', title: 'The Drowned Chapel', bg: 'shrine',
      body: 'Water has risen to the knees of the saints. A font still stands at the centre of the nave, its basin black and perfectly still.\n\nYou hear your own breath come back to you from the vaults, slower than you drew it.',
      choices: [
        { label: 'Kneel at the font', hint: 'Lose 20 HP. Upgrade a card.', req: { minHp: 21 }, ops: [], result: 'The cold climbs your arms. Something in your pack grows heavier, and sharper.' },
        { label: 'Take the votive coin', hint: 'Gain a relic. Add a curse.', req: { hasCard: 'pyre' }, ops: [], result: '...' },
        { label: 'Leave', hint: 'Nothing happens.', ops: [], result: 'You leave the saints to their water.' }
      ] }
  };
  window.CONTENT = window.CONTENT || {};
  const C = window.CONTENT;
  if (!C.cards) { C.cards = cards; C.cardIcons = cardIcons; C.__mockCards = true; }
  else { C.cardIcons = C.cardIcons || {}; }
  if (!C.relics) { C.relics = relics; C.relicIcons = relicIcons; }
  if (!C.starters) C.starters = starters;
  if (!C.bonusPool) C.bonusPool = ['twin_cut', 'pyre', 'second_wind'];
  if (!C.events) C.events = mockEvents;

  const ids = Object.keys(C.cards);
  const pick = (arr, n, off) => arr.slice(off || 0, (off || 0) + n);
  const nonStarter = ids.filter(k => C.cards[k].rarity !== 'starter' && C.cards[k].rarity !== 'curse');
  const curse = ids.find(k => C.cards[k].rarity === 'curse');
  const relicIds = Object.keys(C.relics);
  const st0 = C.starters[0];
  const deck = st0.deck.slice(0, 13).concat(st0.deck[0] + '+', nonStarter[0], nonStarter[1] + '+', curse || nonStarter[2]).filter(Boolean);
  window.MOCK = {
    run: { hp: 148, maxHp: 200, deck, relics: relicIds.slice(0, 3), floor: 2, flasks: 3, starter: st0.id },
    lowRun: { hp: 24, maxHp: 180, deck: deck.slice(0, 12), relics: [], floor: 3, flasks: 2, starter: C.starters[1].id },
    floors: (cur) => [['oath', 'Oath'], ['fight', 'Fight'], ['event', 'Unknown'], ['boss', 'Ashen Revenant']].map(([type, label], i) => ({ type, label, state: i < cur ? 'done' : i === cur ? 'current' : 'locked' })),
    rewardCards: pick(nonStarter, 3),
    bonusIds: (C.bonusPool || nonStarter).slice(0, 3),
    relic: relicIds[3] || relicIds[0],
    runs: [
      { id: 'r3', startedAt: Date.parse('2026-12-06T20:12:00'), endedAt: Date.parse('2026-12-06T20:31:40'), result: 'victory', starter: st0.id, hp: 64, maxHp: 200,
        deck, relics: relicIds.slice(0, 2), floorsCleared: 4, killedBy: 'Ashen Revenant',
        log: [
          { floor: 1, type: 'oath', title: 'Oath', text: `Swore the ${st0.n} oath. Took ${C.cards[nonStarter[0]].n}.`, hpAfter: 200 },
          { floor: 2, type: 'fight', title: 'Hollow Squire', text: 'Won in 48 s with 3 parries. Took Ember Locket.', hpAfter: 171 },
          { floor: 3, type: 'event', title: 'The Drowned Chapel', text: 'Knelt at the font. Lost 20 HP and upgraded Cleave.', hpAfter: 151 },
          { floor: 4, type: 'boss', title: 'Ashen Revenant', text: 'Felled the Revenant in 2:41. It broke twice.', hpAfter: 64 }
        ],
        stats: { parries: 14, damageDealt: 1240, damageTaken: 236, flasksUsed: 4, cardsPlayed: 61, timeMs: 1180000 } },
      { id: 'r2', startedAt: Date.parse('2026-12-05T22:40:00'), endedAt: Date.parse('2026-12-05T22:49:10'), result: 'defeat', starter: C.starters[1].id, hp: 0, maxHp: 200,
        deck: C.starters[1].deck, relics: [relicIds[1]], floorsCleared: 1, killedBy: 'Hollow Squire',
        log: [
          { floor: 1, type: 'oath', title: 'Oath', text: `Swore the ${C.starters[1].n} oath. Took nothing.`, hpAfter: 200 },
          { floor: 2, type: 'fight', title: 'Hollow Squire', text: 'Slain after 1:12. Missed every parry.', hpAfter: 0 }
        ],
        stats: { parries: 0, damageDealt: 210, damageTaken: 200, flasksUsed: 3, cardsPlayed: 19, timeMs: 550000 } },
      { id: 'r1', startedAt: Date.parse('2026-12-04T18:02:00'), result: 'abandoned', starter: C.starters[2].id, hp: 200, maxHp: 200, deck: C.starters[2].deck, relics: [], floorsCleared: 0, killedBy: null,
        log: [], stats: {} }
    ]
  };
  const ev = Object.values(C.events);
  window.MOCK.event = ev.find(e => (e.choices || []).some(c => c.req)) || ev[0];
})();
