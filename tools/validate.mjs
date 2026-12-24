const C = await import('../content/cards.js'), E = await import('../content/enemies.js'), V = await import('../content/events.js');
const K = await import('../content/kit.js'), VAR = await import('../content/variants.js');
const { CARDS, FUSIONS, BONUS_POOL, RELICS, CARD_ICONS, RELIC_ICONS } = C, { ENEMIES, ENCOUNTERS } = E, { EVENTS, SITES } = V;
let scenesN = 0;
const errs = [], warns = [], err = m => errs.push(m), warn = m => warns.push(m);
const num = v => typeof v === 'number' && isFinite(v);

const SHAPES = ['ahead1', 'ahead2', 'column', 'row', 'lob3', 'lob2', 'self', 'wave', 'dash', 'crack', 'back'];
const ANIMS = ['slash', 'thrust', 'cast', 'throw', 'shoot', 'backflip'], FX = ['slash', 'wide', 'thrust', 'beam', 'lob', 'burst', 'heal', 'ward', 'shot', 'spike'];
const RAR = ['starter', 'common', 'uncommon', 'rare', 'curse', 'fusion', 'versus', 'playtest'], RRAR = ['common', 'uncommon', 'rare', 'boss'];
const MODS = ['dmgMult', 'meleeMult', 'castMult', 'blockPostMult', 'regenMult', 'parryWin', 'postGain', 'breakMs', 'boutMs', 'dealt', 'dodgeCd',
  'flaskHeal', 'parryHeal', 'parryEnergy', 'energyStart', 'guardStart', 'flasks', 'maxHp', 'winHeal'];
const PATTERNS = ['target', 'enemyRow', 'playerRow', 'playerCol', 'cross', 'around', 'checker', 'col0', 'col1', 'col2', 'front', 'blink', 'wave'];
const OPS = ['hp', 'maxHp', 'gold', 'addCard', 'removeCard', 'upgrade', 'transform', 'duplicate', 'relic', 'flasks', 'chance', 'fight', 'elite', 'boss', 'event', 'shop', 'camp'];
const card = (id, where) => { if (!CARDS[id]) err(`${where}: no card "${id}"`); };

for (const [id, c] of Object.entries(CARDS)) {
  const w = `card ${id}`;
  if (c.id !== id) err(`${w}: id is "${c.id}"`);
  if (!c.n) err(`${w}: no name (n)`);
  if (!num(c.dmg) || c.dmg < 0) err(`${w}: dmg should be a number ≥ 0`);
  if (c.rarity === 'fusion' || c.wild) { if (c.codes && c.codes !== '*') err(`${w}: fused and wild cards are always code "*", not "${c.codes}"`); }
  else if (!/^[a-s*]{5}$/.test(c.codes || '') || new Set(c.codes).size !== 5) err(`${w}: codes should be five different letters from a to s (or *), got "${c.codes}"`);
  if (!ANIMS.includes(c.anim)) err(`${w}: anim "${c.anim}" isn't one of ${ANIMS.join(', ')}`);
  if (c.fx && !FX.includes(c.fx)) err(`${w}: fx "${c.fx}" isn't one of ${FX.join(', ')}`);
  if (!SHAPES.includes(c.shape) && !Array.isArray(c.tiles)) err(`${w}: shape "${c.shape}" isn't a known shape and there's no tiles array`);
  if (c.tiles) for (const t of c.tiles) if (!Array.isArray(t) || t.length !== 2 || !t.every(Number.isInteger)) err(`${w}: tiles entries are [dc, dr]`);
  if (!RAR.includes(c.rarity)) err(`${w}: rarity "${c.rarity}"`);
  if (c.guard && (c.guard < 0 || c.guard > 1)) err(`${w}: guard is a share, 0..1`);
  if (c.guard && !c.guardMs) err(`${w}: guard without guardMs`);
  if (c.step && ![-1, 1].includes(c.step)) err(`${w}: step is -1 or 1`);
  if (c.hits != null && (!Number.isInteger(c.hits) || c.hits < 1)) err(`${w}: hits is a whole number ≥ 1`);
  if (c.dmg > 0 && c.shape === 'self' && !c.selfDmg) err(`${w}: deals damage but its shape is self`);
  if (c.spell) {
    if (!c.wild) err(`${w}: spells are wild (wild: true, codes "*")`);
    if (!(c.draw > 0 || c.drawSword > 0 || c.discard > 0 || c.limit > 0 || c.purge || c.silence)) err(`${w}: a spell needs draw, drawSword, discard, limit, purge or silence`);
    if (c.dmg) err(`${w}: a spell never reaches the fight, so it deals no damage`);
  }
  if (c.versus && c.rarity !== 'versus') err(`${w}: versus-only cards have rarity "versus", so solo runs never offer them`);
  if (c.rarity === 'versus' && !c.versus) err(`${w}: rarity "versus" without versus: true`);
  if (c.text && c.text.length > 90) warn(`${w}: text is ${c.text.length} characters; under about 60 fits the card`);
  if (c.up) for (const k of Object.keys(c.up)) if (!(k in c) && !['text', 'hits', 'vsBroken', 'tiles'].includes(k)) warn(`${w}: up.${k} has no base value`);
  if (!CARD_ICONS[id]) warn(`${w}: no icon in content/icons.js`);
}
for (const k of Object.keys(CARD_ICONS)) if (!CARDS[k]) warn(`icons: CARD_ICONS.${k} has no card`);

FUSIONS.forEach((f, i) => { if (!Array.isArray(f) || f.length !== 3) return err(`fusion ${i}: [partA, partB, result]`); f.forEach(id => card(id, `fusion ${f.join(' + ')}`));
  if (CARDS[f[2]] && CARDS[f[2]].rarity !== 'fusion') err(`fusion ${f.join(' + ')}: the result should have rarity "fusion"`); });
const pairs = new Set(); for (const [a, b] of FUSIONS) { const k = [a, b].sort().join('+'); if (pairs.has(k)) err(`fusion ${k}: listed twice`); pairs.add(k); }
if (!Array.isArray(BONUS_POOL) || BONUS_POOL.length < 3) err('BONUS_POOL needs at least 3 cards'); else BONUS_POOL.forEach(id => card(id, 'BONUS_POOL'));
const entry = (e, w) => { const [id, code] = String(e).split(':'); card(id, w); if (code && CARDS[id] && !(CARDS[id].codes || '').includes(code)) err(`${w}: ${e}: "${code}" isn't one of ${id}'s codes (${CARDS[id].codes})`); };
K.STARTER.deck.forEach(e => entry(e, 'STARTER.deck')); K.TRIAL_DECK.forEach(e => entry(e, 'TRIAL_DECK'));
if (K.STARTER.relic && !RELICS[K.STARTER.relic]) err(`STARTER.relic: no relic "${K.STARTER.relic}"`);
for (const k of Object.keys(K.KIT.perk.mods || {})) if (!MODS.includes(k)) err(`KIT.perk.mods.${k} isn't a mod the game reads`);
for (const a of K.ATTRIBUTES) if (!(a.id in K.KIT.attrs)) err(`ATTRIBUTES: ${a.id} isn't one of Kit's attrs`);

for (const [id, r] of Object.entries(RELICS)) {
  const w = `relic ${id}`;
  if (r.id !== id) err(`${w}: id is "${r.id}"`);
  if (!r.n || !r.text) err(`${w}: needs n and text`);
  if (!RRAR.includes(r.rarity)) err(`${w}: rarity "${r.rarity}"`);
  for (const [k, v] of Object.entries(r.mods || {})) { if (!MODS.includes(k)) err(`${w}: mods.${k} isn't a mod the game reads`); if (!num(v)) err(`${w}: mods.${k} should be a number`); }
  if (!RELIC_ICONS[id]) warn(`${w}: no icon in content/icons.js`);
}

function attack(a, w) {
  if (!a.id || !a.name) err(`${w}: needs id and name`);
  if (!num(a.windup) || a.windup < 150) err(`${w}: windup should be a number of ms (≥ 150)`);
  if (!num(a.dmg)) err(`${w}: dmg should be a number`);
  if (!PATTERNS.includes(a.pattern) && !/^random\d$/.test(a.pattern) && !Array.isArray(a.tiles)) err(`${w}: pattern "${a.pattern}" isn't known and there's no tiles array`);
  if (a.pattern === 'wave' && !num(a.travel)) err(`${w}: a wave needs travel (ms per panel)`);
  if (a.range && !['melee', 'ranged'].includes(a.range)) err(`${w}: range is melee or ranged`);
  if (a.leave && !['crack', 'hole', 'fire'].includes(a.leave.k)) err(`${w}: leave.k is crack, hole or fire`);
  if (a.then) attack(a.then, w + ' > then');
}
for (const [id, e] of Object.entries(ENEMIES)) {
  const w = `enemy ${id}`;
  if (e.id !== id) err(`${w}: id is "${e.id}"`);
  if (!num(e.hp) || e.hp <= 0) err(`${w}: hp`);
  if (!['normal', 'elite', 'boss', 'playtest', 'minigame'].includes(e.tier)) err(`${w}: tier "${e.tier}"`);
  if (!Array.isArray(e.gap) || e.gap.length !== 2) err(`${w}: gap is [min, max] ms`);
  if (!e.attacks || !e.attacks.length) err(`${w}: no attacks`);
  (e.attacks || []).forEach(a => attack(a, `${w} attack ${a.id}`));
  if (e.phase2) (e.phase2.attacks || []).forEach(a => attack(a, `${w} phase 2 attack ${a.id}`));
  if (e.seqs) {
    const mv = new Set((e.attacks || []).map(a => a.id)), LOCKS = ['row', 'col', 'tile', 'tileV', 'front2', 'row0', 'row1', 'row2', 'cross'];
    if (e.start && (!Array.isArray(e.start) || e.start[0] < 3 || e.start[0] > 5 || e.start[1] < 0 || e.start[1] > 2)) err(`${w}: start should be [column 3–5, row 0–2]`);
    for (const [k, q] of Object.entries(e.seqs)) {
      const sw = `${w} sequence ${k}`;
      if (!num(q.rec) || q.rec < 0) err(`${sw}: rec (recovery ms) should be a number`);
      if (!Array.isArray(q.beats) || !q.beats.length) err(`${sw}: no beats`);
      for (const b of q.beats || []) {
        if (b.stance) { if (!q.counter || !mv.has(q.counter.move)) err(`${sw}: a stance needs counter.move, one of the enemy's attacks`); continue; }
        if (b.step) { if (!['front', 'frontRow', 'home'].includes(b.step)) err(`${sw}: step "${b.step}"`); continue; }
        if (!mv.has(b.move)) err(`${sw}: move "${b.move}" isn't one of the enemy's attacks`);
        const lock = b.lock || ((e.attacks || []).find(a => a.id === b.move) || {}).lock;
        if (!LOCKS.includes(lock)) err(`${sw}: lock "${lock}" isn't one of ${LOCKS.join(', ')}`);
        if (!num(b.tell) || !Array.isArray(b.hits) || !b.hits.length || b.hits.some(h => !num(h) || h < b.tell + 150)) err(`${sw}: each beat needs a tell and hits at least 150 ms after it`);
      }
    }
    if (!Array.isArray(e.phases) || !e.phases.length) err(`${w}: sequences need phases`);
    for (const [i, p] of (e.phases || []).entries()) for (const id of [...(p.open || []), ...(p.bag || [])]) if (!e.seqs[id]) err(`${w} phase ${i + 1}: no sequence "${id}"`);
  }
  const v = VAR.VARIANTS[id];
  if (!v) err(`${w}: no look in content/variants.js`);
  else { if (!Number.isInteger(v.scale) || v.scale < 1) err(`variant ${id}: scale should be a whole number ≥ 1`);
    for (const [role, hex] of Object.entries(v.swap || {})) if (!/^#[0-9a-f]{6}$/i.test(hex)) err(`variant ${id}: swap.${role} should be #rrggbb`); }
}
{ const { MINIGAMES } = await import('../content/minigames.js'), { DEF } = await import('../src/tuning.js'), seen = new Set();
  for (const g of MINIGAMES) { const w = `minigame ${g.id}`;
    if (seen.has(g.id)) err(`${w}: the id is used twice`); seen.add(g.id);
    if (!g.n || !g.text || !g.rule) err(`${w}: needs n, text and rule`);
    if (g.enemy && !ENEMIES[g.enemy]) err(`${w}: no enemy "${g.enemy}"`);
    if (g.ammo && !(g.ammo in DEF)) err(`${w}: ammo "${g.ammo}" isn't a tuning key`);
    if (!g.ammo && !g.pup) err(`${w}: needs ammo or a pup, or it can't be won`); } }
for (const [tier, ids] of Object.entries(ENCOUNTERS)) for (const id of ids) if (!ENEMIES[id]) err(`ENCOUNTERS.${tier}: no enemy "${id}"`);
for (const t of ['normal', 'elite', 'boss']) if (!(ENCOUNTERS[t] || []).length) err(`ENCOUNTERS.${t} is empty`);

function ops(list, w) {
  for (const o of list || []) {
    if (!OPS.includes(o.op)) { err(`${w}: unknown op "${o.op}"`); continue; }
    if (o.op === 'addCard' && o.id) card(o.id, w);
    if (o.op === 'addCard' && o.pool && !['common', 'uncommon', 'rare', 'curse'].includes(o.pool)) err(`${w}: addCard pool "${o.pool}"`);
    if (o.op === 'upgrade' && o.all) card(o.all, w);
    if (o.op === 'relic' && o.id && !RELICS[o.id]) err(`${w}: no relic "${o.id}"`);
    if (o.op === 'fight' && o.enemy && !ENEMIES[o.enemy]) err(`${w}: no enemy "${o.enemy}"`);
    if (['hp', 'maxHp', 'gold', 'flasks'].includes(o.op) && !num(o.n)) err(`${w}: ${o.op} needs a number n`);
    if (o.op === 'chance') { if (!(o.p > 0 && o.p < 1)) err(`${w}: chance p is between 0 and 1`); ops(o.then, w + ' > then'); ops(o.else, w + ' > else'); }
  }
}
for (const [id, ev] of Object.entries(EVENTS)) {
  const w = `event ${id}`;
  if (ev.id !== id) err(`${w}: id is "${ev.id}"`);
  if (!ev.title || !ev.body) err(`${w}: needs title and body`);
  if (!ev.choices || !ev.choices.length) err(`${w}: no choices`);
  (ev.choices || []).forEach((ch, i) => {
    const cw = `${w} choice ${i + 1}`;
    if (!ch.label) err(`${cw}: no label`);
    for (const k of Object.keys(ch.req || {})) if (!['minHp', 'minDeck', 'minGold', 'hasCard'].includes(k)) err(`${cw}: req.${k} isn't known`);
    if (ch.req && ch.req.hasCard) card(ch.req.hasCard, cw);
    ops(ch.ops, cw);
  });
  if (!(ev.choices || []).some(ch => !ch.req)) warn(`${w}: every choice has a req; one should always be open`);
}
if (!SITES.shop || !SITES.campfire) err('SITES needs shop and campfire');
else for (const k of ['rest', 'smith', 'dig', 'attune']) if (!SITES.campfire[k]) err(`SITES.campfire.${k} is missing`);

{
  const SC = await import('../content/scenes.js'), S = await import('../src/scenes/script.js'), { NROWS } = await import('../src/run/run.js');
  const fs = await import('node:fs'), audio = fs.readFileSync(new URL('../src/audio.js', import.meta.url), 'utf8');
  const sfx = [...audio.slice(audio.indexOf('export const SFX')).matchAll(/^  (\w+):/gm)].map(m => m[1]);
  const { CAST, SCRIPT } = SC, r = S.parse(SCRIPT, CAST);
  for (const p of r.problems) err(`scenes, line ${p.line}: ${p.msg}`);
  for (const p of S.check(r.scenes, CAST, { enemies: Object.keys(ENEMIES), events: Object.keys(EVENTS), sfx, floors: NROWS, acts: (await import('../content/acts.js')).ACTS.length })) err(`scene ${p.scene} (line ${p.line}): ${p.msg}`);
  for (const [id, c] of Object.entries(CAST)) {
    if (!/^[a-z][a-z0-9_]*$/.test(id) || id === S.NARRATOR) err(`cast ${id}: an id is lowercase letters, digits and _ (and not narrator)`);
    if (!c.n) err(`cast ${id}: no name (n)`);
    if (c.look && c.look !== 'kit' && c.look !== 'shadow' && !VAR.VARIANTS[c.look]) err(`cast ${id}: look "${c.look}" is kit, shadow or an id in content/variants.js`);
    if (c.side && !S.SIDES.includes(c.side)) err(`cast ${id}: side is ${S.SIDES.join(', ')}`);
    for (const [e, path] of Object.entries(c.art || {})) if (!fs.existsSync(new URL('../' + path, import.meta.url))) err(`cast ${id}: art for ${e} isn't there (${path})`);
  }
  if (S.write(r.scenes, CAST) !== SCRIPT) warn('scenes: SCRIPT isn\'t in the tidy form the Director writes (harmless; the Director\'s Download tidies it)');
  scenesN = r.scenes.length;
}

{
  const { ACTS } = await import('../content/acts.js'), fs = await import('node:fs');
  const stageSrc = fs.readFileSync(new URL('../src/stage/stage.js', import.meta.url), 'utf8'), stages = [...stageSrc.slice(stageSrc.indexOf('export const STAGES')).matchAll(/^  (\w+): \{ name/gm)].map(m => m[1]);
  if (!ACTS.length) err('acts: there are none');
  for (const a of ACTS) {
    if (!stages.includes(a.stage)) err(`act ${a.id}: no stage "${a.stage}" (${stages.join(', ')})`);
    if (!ENEMIES[a.boss]) err(`act ${a.id}: no enemy "${a.boss}" for its boss`);
  }
}

{ const { ACHIEVEMENTS } = await import('../content/achievements.js'), seen = new Set();
  const WHEN = { win: 0, win_elite: 0, boss: 'act', victory: 0, defeat: 0, deflects: 'n', blinks: 'n', kicks: 'n', flawless: 0, low_hp: 'n', boss_no_flask: 0, wins: 'n', buy: 0, rest: 0, gold: 'n', relics: 'n' };
  for (const a of ACHIEVEMENTS) {
    const at = `achievement ${a.id || '?'}`;
    if (!a.id || seen.has(a.id)) err(`${at}: missing or repeated id`); seen.add(a.id);
    if (!a.name || !a.text) err(`${at}: needs a name and a text`);
    if (!(a.when in WHEN)) err(`${at}: unknown when '${a.when}'`);
    else if (WHEN[a.when] && !(num(a[WHEN[a.when]]) && a[WHEN[a.when]] > 0)) err(`${at}: '${a.when}' needs a positive ${WHEN[a.when]}`);
  }
}
const { HEROES } = await import('../content/heroes.js'), hfs = await import('node:fs');
for (const [id, h] of Object.entries(HEROES)) {
  const w = `hero ${id}`, at = p => new URL('../' + p, import.meta.url);
  if (h.id !== id) err(`${w}: id is "${h.id}"`); if (!h.n) err(`${w}: needs a name`);
  for (const p of [h.cutin, `assets/${h.sheet}.png`, `assets/${h.sheet}.json`]) if (!p || !hfs.existsSync(at(p))) err(`${w}: ${p} isn't there`);
  if (!hfs.existsSync(at(`assets/${h.sheet}.json`))) continue;
  const { anims, frames } = JSON.parse(hfs.readFileSync(at(`assets/${h.sheet}.json`), 'utf8'));
  for (const [k, n] of Object.entries({ idle: 1, step: 3, kick: 9, palm: 8, rising: 8, guard: 1, deflect: 2, hurt: 2, kneel: 2, sideKick: 7 })) if (!anims[k] || anims[k].cells.length < n) err(`${w}: ${k} needs ${n} frames`);
  for (const [k, a] of Object.entries(anims)) if (a.cells.some(c => !frames[c])) err(`${w}: ${k} points at a frame that isn't there`);
  if (anims.cannon && (anims.cannon.seq || []).length !== anims.cannon.cells.length) err(`${w}: cannon needs one time in seq per frame`);
}
for (const m of warns) console.log('warn:', m);
for (const m of errs) console.log('ERROR:', m);
console.log(errs.length ? `${errs.length} error(s), ${warns.length} warning(s)` : `content ok: ${Object.keys(CARDS).length} cards, ${FUSIONS.length} fusions, ${Object.keys(RELICS).length} relics, ${Object.keys(ENEMIES).length} enemies, ${Object.keys(EVENTS).length} events, ${scenesN} scenes; ${warns.length} warning(s)`);
process.exit(errs.length ? 1 : 0);
