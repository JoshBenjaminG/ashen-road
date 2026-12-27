import { T } from '../tuning.js';
import { copy, copyEntry, reserveUids, withCode } from '../combat/codes.js';
import { createAchievements } from './achievements.js';

const RUN_KEY = 'ashenHD.run.v1', HIST_KEY = 'ashenHD.history.v1', STAIN_KEY = 'ashenHD.bloodstain.v1', ASC_KEY = 'ashenHD.asc.v1';
export const ASC_MAX = 5;
const load = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
const PT_LOG = 'ashenHD.pt02.log';
const store = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

const ROW_TYPES = [null, { fight: 1 }, { fight: .6, event: .4 }, { fight: .4, event: .35, shop: .25 }, { fight: .4, elite: .3, event: .3 },
  { camp: .4, shop: .3, event: .3 }, { fight: .45, elite: .3, event: .25 }, { fight: .45, event: .3, shop: .25 },
  { fight: .35, elite: .35, event: .3 }, { camp: 1 }, null];
export const NROWS = ROW_TYPES.length;
export const GRID_COLS = 6, GRID_ROWS = GRID_COLS + 2;
export const GRID_TYPES = (() => { const w = {}, mid = ROW_TYPES.slice(1, -1);
  for (const r of mid) for (const [k, v] of Object.entries(r)) w[k] = (w[k] || 0) + v / mid.length; return w; })();
export const GRID_NO_ELITE = 2;
export const GRID_EARLY_TYPES = Object.fromEntries(Object.entries(GRID_TYPES).filter(([k]) => k !== 'elite'));
export const MAP_STYLES = ['grid', 'road'];
export const NODE_LABEL = { oath: 'Oath', fight: 'Fight', elite: 'Elite', event: '?', shop: 'Pedlar', camp: 'Campfire', boss: 'Boss' };

export function createRunner({ ui, startFight, content, rand = Math.random, cue = (on, arg, then) => { if (then) then(); }, mapStyle = 'grid', achievements = createAchievements() }) {
  const ach = achievements;
  const { CARDS, RELICS, EVENTS, SITES, ENEMIES, ENCOUNTERS, KIT, BONUS_POOL, attrMods, ATTRIBUTES = [] } = content;
  const pt = () => !!(T.pt02 && content.PT_STARTER);
  const starterNow = () => (pt() ? content.PT_STARTER : content.STARTER);
  const ptLog = rec => { const all = load(PT_LOG) || []; all.push({ t: Date.now(), run: run && run.id, act: run ? run.act || 0 : 0, floor: run ? run.floor : 0, ...rec }); store(PT_LOG, all.slice(-500)); };
  function ptOffer() {
    const kits = content.PT_KITS || [], pool = kits.flatMap(k => k.cards), own = new Set(run.deck.map(c => c.id));
    const ownsFire = (content.PT_FIRE || []).some(id => own.has(id));
    const ok = id => CARDS[id] && CARDS[id].type !== 'curse' && !(CARDS[id].type === 'power' && own.has(id)) && !(content.PT_MULTI || []).includes(id) && (ownsFire || !(content.PT_NEEDS_FIRE || []).includes(id));
    const taken = new Set(), pick = list => { const id = shuffled(list.filter(x => ok(x) && !taken.has(x)))[0] || shuffled(pool.filter(x => ok(x) && !taken.has(x)))[0]; if (id) taken.add(id); return id; };
    const ownedKits = kits.filter(k => k.cards.some(id => own.has(id))), related = ownedKits.length ? ownedKits.flatMap(k => k.cards) : pool;
    return [pick(content.PT_BASIC || []), pick(related), pick(pool)].filter(Boolean).map(id => copy(id, CARDS, { rand }));
  }
  const ptOne = () => { const own = new Set(run.deck.map(c => c.id)), p = (content.PT_KITS || []).flatMap(k => k.cards).filter(id => CARDS[id] && CARDS[id].type !== 'curse' && !(CARDS[id].type === 'power' && own.has(id)) && !(content.PT_MULTI || []).includes(id)); return p.length ? rnd(p) : null; };
  const relicOps = ops => (ops || []).some(o => o.op === 'relic' || relicOps(o.then) || relicOps(o.else));
  const opsWith = (ops, f) => (ops || []).some(o => f(o) || opsWith(o.then, f) || opsWith(o.else, f));
  const retired = id => pt() && CARDS[id] && !CARDS[id].pt;
  const ACTS = content.ACTS && content.ACTS.length ? content.ACTS : [{ id: 'road', name: 'The road', stage: 'ashroad', boss: 'revenant' }];
  const nActs = () => Math.max(1, Math.min(ACTS.length, T.acts | 0 || ACTS.length));
  const actOf = () => ACTS[Math.min(run && run.act || 0, ACTS.length - 1)];
  const styleNow = () => { const s = typeof mapStyle === 'function' ? mapStyle() : mapStyle; return MAP_STYLES.includes(s) ? s : 'grid'; };
  const isGrid = () => !!(run && run.map && run.map.style === 'grid');
  const perAct = () => (run && run.map ? run.map.rows.length : NROWS);
  const at = () => (run.act || 0) * perAct();
  const rnd = a => a[rand() * a.length | 0];
  const shuffled = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const wpick = w => { let r = rand() * Object.values(w).reduce((a, b) => a + b, 0); for (const [k, v] of Object.entries(w)) { r -= v; if (r <= 0) return k; } return Object.keys(w)[0]; };
  const def = cp => { const c = CARDS[cp.id]; return c && cp.up && c.up ? { ...c, ...c.up } : c; };
  const cname = cp => (cp ? (def(cp) || {}).n + (cp.up ? '+' : '') : '');
  const rname = id => (RELICS[id] || {}).n || id;
  const isCurse = id => !!(CARDS[id] && CARDS[id].type === 'curse');
  const curseOps = ops => { const out = []; opsWith(ops, o => { if (o.op === 'addCard' && o.id && isCurse(o.id)) out.push(o.id); return false; }); return out; };
  const canUp = cp => { const c = CARDS[cp.id]; return !cp.up && c && c.up && !c.unplayable && c.rarity !== 'curse'; };
  let run = null;

  function genMap() { return styleNow() === 'road' ? genRoad() : genGrid(); }
  function genGrid() {
    let id = 0; const node = (row, lane, type) => ({ id: 'n' + id++, row, lane, type, next: [] });
    const rows = [[node(0, 1, 'oath')]];
    for (let c = 1; c <= GRID_COLS; c++) rows.push([0, 1, 2].map(l => node(c, l, wpick(c <= GRID_NO_ELITE ? GRID_EARLY_TYPES : GRID_TYPES))));
    rows.push([node(GRID_ROWS - 1, 1, 'boss')]);
    for (let r = 0; r < rows.length - 1; r++) {
      const A = rows[r], B = rows[r + 1];
      if (A.length < 3 || B.length < 3) { for (const n of A) n.next = B.map(m => m.id); continue; }
      A.forEach((n, l) => { n.next = [B[l].id]; });
      for (const l of [0, 1]) if (rand() < T.mapSwitch) { const up = rand() < .5; A[up ? l + 1 : l].next.push(B[up ? l : l + 1].id); }
      for (const n of A) n.next.sort((a, b) => +a.slice(1) - +b.slice(1));
    }
    const byId = Object.fromEntries(rows.flat().map(n => [n.id, n]));
    for (const n of rows.slice(1, -2).flat()) for (const m of n.next.map(k => byId[k])) if (m.type === n.type && ['shop', 'elite', 'camp'].includes(n.type)) m.type = 'fight';
    const tiles = rows.slice(1, -1).flat();
    for (const t of ['shop', 'elite', 'camp']) if (!tiles.some(n => n.type === t)) { const c = tiles.filter(n => !['shop', 'elite', 'camp'].includes(n.type) && (t !== 'elite' || n.row > GRID_NO_ELITE)); if (c.length) rnd(c).type = t; }
    return { rows, style: 'grid' };
  }
  function genRoad() {
    const rows = []; let id = 0;
    for (let r = 0; r < NROWS; r++) {
      const ends = r === 0 || r === NROWS - 1, n = ends ? 1 : r === 1 || r === NROWS - 2 ? 3 : 2 + (rand() < .55 ? 1 : 0) + (rand() < .2 ? 1 : 0);
      const lanes = ends ? [1.5] : shuffled([0, 1, 2, 3]).slice(0, n).sort((a, b) => a - b);
      rows.push(lanes.map(l => ({ id: 'n' + id++, row: r, lane: l, type: r === 0 ? 'oath' : r === NROWS - 1 ? 'boss' : wpick(ROW_TYPES[r]), next: [] })));
    }
    for (let r = 0; r < NROWS - 1; r++) {
      const A = rows[r], B = rows[r + 1]; let i = 0, j = 0; A[0].next.push(B[0].id);
      while (i < A.length - 1 || j < B.length - 1) {
        if (i === A.length - 1) j++; else if (j === B.length - 1) i++;
        else { const both = Math.abs(A[i + 1].lane - B[j + 1].lane), ai = Math.abs(A[i + 1].lane - B[j].lane), bj = Math.abs(A[i].lane - B[j + 1].lane);
          if (both <= ai && both <= bj && rand() < .7) { i++; j++; } else if (ai < bj) i++; else j++; }
        if (!A[i].next.includes(B[j].id)) A[i].next.push(B[j].id);
      }
    }
    const byId = Object.fromEntries(rows.flat().map(n => [n.id, n]));
    for (const n of rows.flat()) for (const m of n.next.map(k => byId[k]))
      if (m.type === n.type && ['shop', 'elite', 'camp'].includes(n.type) && m.row < NROWS - 2) m.type = 'fight';
    const ensure = (t, okRows) => { if (rows.flat().some(n => n.type === t)) return; const c = rows.filter((_, r) => okRows.includes(r)).flat(); if (c.length) rnd(c).type = t; };
    ensure('shop', [3, 5, 7]); ensure('elite', [4, 6, 8]);
    return { rows, style: 'road' };
  }
  const nodeOf = id => run.map.rows.flat().find(n => n.id === id);
  const choicesOf = here => (here ? here.next : []);
  function mapView() {
    const here = nodeOf(run.node), choices = choicesOf(here);
    const boss = (ENEMIES[actOf().boss] || {}).name;
    const free = T.devMap && run.choosing;
    const fog = isGrid() && T.mapFog && here ? here.row + 3 : Infinity;
    return run.map.rows.map(row => row.map(n => { const state = free && n.id !== run.node && n.row > 0 ? 'current' : n.id === run.node ? 'here' : run.path.includes(n.id) ? 'done' : run.choosing && choices.includes(n.id) ? 'current' : n.row <= run.floor ? 'passed' : 'locked';
      return n.row >= fog && n.type !== 'boss' && state === 'locked' ? { id: n.id, row: n.row, lane: n.lane, type: 'fog', next: n.next, state: 'fog' } : { ...n, name: n.type === 'boss' ? boss : undefined, state }; }));
  }

  const relicMods = () => { const m = {}; for (const id of run.relics) for (const [k, v] of Object.entries((RELICS[id] || {}).mods || {})) m[k] = /Mult$/.test(k) ? (m[k] ?? 1) * v : (m[k] || 0) + v; return m; };
  function fightMods() {
    const m = { ...attrMods(run.attrs) };
    for (const src of [KIT.perk.mods, relicMods()]) for (const [k, v] of Object.entries(src)) m[k] = /Mult$/.test(k) ? (m[k] ?? 1) * v : (m[k] || 0) + v;
    delete m.maxHp; delete m.flasks;
    return m;
  }
  const flaskCap = () => Math.max(0, T.flasks + run.flasks + (relicMods().flasks || 0) - ((run.asc || 0) >= 3 ? 1 : 0));
  const flaskNow = () => (run.flaskNow == null ? flaskCap() : Math.min(run.flaskNow, flaskCap()));
  const relicPrice = id => { const r = RELICS[id] || {}; return r.pt ? ({ common: T.ptRelicCommon, uncommon: T.ptRelicUncommon, rare: T.ptRelicRare })[r.rarity] ?? T.priceRelic : T.priceRelic; };
  const priceOf = it => it.kind === 'remove' ? T.priceRemove : it.kind === 'relic' ? relicPrice(it.id) :
    ({ rare: T.priceRare, uncommon: T.priceUncommon })[(CARDS[it.card.id] || {}).rarity] || T.priceCommon;
  const cardsOf = r => Object.values(CARDS).filter(c => c.rarity === r).map(c => c.id);
  function rollCard(exclude) {
    const x = rand(), r = x < .1 ? 'rare' : x < .4 ? 'uncommon' : 'common';
    let p = cardsOf(r).filter(id => !exclude.includes(id)); if (!p.length) p = ['common', 'uncommon', 'rare'].flatMap(cardsOf).filter(id => !exclude.includes(id));
    return p.length ? rnd(p) : null;
  }
  const threeCards = () => { if (pt()) return ptOffer(); const ids = []; for (let i = 0; i < 3; i++) { const c = rollCard(ids); if (c) ids.push(c); } return ids.map(id => copy(id, CARDS, { rand })); };
  const has = n => n === 'curse' ? run.deck.some(c => isCurse(c.id)) : n === 'sword' ? run.deck.some(c => (CARDS[c.id] || {}).sword) : run.deck.some(c => c.id === n);
  const fits = r => !r.needs || r.needs.every(g => g.some(has));
  const relicPool = () => Object.values(RELICS).filter(r => r.rarity !== 'boss' && !run.relics.includes(r.id) && !!r.pt === !!pt() && (!pt() || fits(r)));
  function rollRelic(pool) {
    const all = relicPool(), p = pool ? all.filter(r => r.rarity === pool) : all;
    const r = p.length ? rnd(p) : all.length ? rnd(all) : null; return r ? r.id : null;
  }
  function gainRelic(id) {
    if (!id || run.relics.includes(id)) return; run.relics.push(id);
    const m = (RELICS[id] || {}).mods || {};
    if (m.maxHp) { run.maxHp = Math.max(1, run.maxHp + m.maxHp); run.hp = Math.max(1, Math.min(run.maxHp, run.hp + Math.max(0, m.maxHp))); }
  }

  const view = () => run && { hp: run.hp, maxHp: run.maxHp, gold: run.gold, deck: run.deck, relics: run.relics, flasks: flaskNow(), flaskCap: flaskCap(),
    level: run.level, points: run.points, floor: run.floor, asc: run.asc || 0, attrs: { ...run.attrs }, map: run.map && mapView(), mapStyle: run.map ? run.map.style || 'road' : styleNow(),
    act: run.act || 0, acts: nActs(), stage: actOf().stage };
  const log = (type, title, text) => run.log.push({ floor: at() + run.floor + 1, type, title, text, hpAfter: run.hp });
  const save = () => { store(RUN_KEY, run); ach.run(run); };
  const history = () => load(HIST_KEY) || [];
  function fileRun(result) {
    const rec = { id: run.id, startedAt: run.startedAt, endedAt: Date.now(), result, starter: run.starter || content.STARTER.id, hp: run.hp, maxHp: run.maxHp, level: run.level,
      deck: run.deck.map(cname), relics: [...run.relics], floorsCleared: result === 'victory' ? nActs() * perAct() : at() + Math.max(0, run.floorsCleared),
      floors: nActs() * perAct(), act: run.act || 0,
      killedBy: run.killedBy || null, lastBoss: (ENEMIES[actOf().boss] || {}).name || null, log: run.log, stats: { ...run.stats, timeMs: Date.now() - run.startedAt }, asc: run.asc || 0, gold: run.gold };
    const h = history(); h.unshift(rec); store(HIST_KEY, h.slice(0, 50)); store(RUN_KEY, null); run = null;
    return rec;
  }

  const ascState = () => { const a = load(ASC_KEY) || {}; const max = Math.max(0, Math.min(ASC_MAX, a.max | 0)); return { max, pick: Math.max(0, Math.min(max, a.pick | 0)) }; };
  function chooseAsc() {
    const a = ascState();
    ui.show('ascension', { max: a.max, pick: a.pick, onBack: () => { run = null; menu('new'); }, onPick: k => { a.pick = Math.max(0, Math.min(a.max, k)); store(ASC_KEY, a); run.asc = a.pick; oath(); } });
  }
  function unlockAsc() { const a = ascState(); if ((run.asc || 0) < a.max || a.max >= ASC_MAX) return 0; a.max++; a.pick = a.max; store(ASC_KEY, a); return a.max; }

  function menu(focus) {
    const saved = load(RUN_KEY), a = ascState(), stain = load(STAIN_KEY);
    ui.show('menu', { saved: saved && { floor: saved.floor, hp: saved.hp, maxHp: saved.maxHp, asc: saved.asc || 0 }, hasHistory: history().length > 0,
      stain: stain && stain.gold > 0 ? { ...stain, floor: (stain.act | 0) * (stain.rows || NROWS) + (stain.row | 0) + 1 } : null, focus: typeof focus === 'string' ? focus : null,
      onContinue: resume, onNewRun: newRun, onSettings: () => ui.settings && ui.settings(),
      onHistory: () => ui.show('history', { runs: history(), onBack: () => menu('history') }), onAchievements: () => ui.show('achievements', { list: ach.view(), onBack: () => menu('achievements') }),
      onLab: () => ui.lab(() => menu('lab')), onMinigames: () => ui.minigames(() => menu('minigames')) });
  }
  function newRun() {
    const saved = load(RUN_KEY);
    if (saved) { run = saved; finishSilently('abandoned'); }
    run = { id: Date.now().toString(36), startedAt: Date.now(), asc: ascState().pick, hp: KIT.maxHp, maxHp: KIT.maxHp, deck: [], relics: [], gold: T.goldStart,
      level: 1, points: 0, attrs: { ...KIT.attrs }, flasks: KIT.flasks - 3, flaskNow: null, floor: 0, node: null, path: [], map: genMap(),
      choosing: false, log: [], stats: {}, floorsCleared: 0, killedBy: null, after: null, stock: null, act: 0 };
    placeStain();
    cue('run_start', null, () => (ascState().max ? chooseAsc() : oath()));
  }
  function placeStain() {
    const stain = load(STAIN_KEY);
    if (!(stain && stain.gold > 0 && (stain.act | 0) === (run.act || 0))) return;
    const R = run.map.rows, last = isGrid() ? R.length - 2 : R.length - 1;
    const row = R[Math.max(1, Math.min(last, stain.row | 0))]; if (row && row.length) rnd(row).stain = stain.gold;
  }
  function finishSilently(result) { fileRun(result); }
  function oath() {
    const STARTER = starterNow(), bonus = pt() ? [] : shuffled(BONUS_POOL.filter(id => CARDS[id])).slice(0, 3).map(id => copy(id, CARDS, { rand }));
    ui.show('oath', { kit: KIT, starter: STARTER, bonus, asc: run.asc || 0, view: view(), onBack: () => (ascState().max ? chooseAsc() : (run = null, menu('new'))), onConfirm: pick => {
      run.deck = STARTER.deck.map(e => copyEntry(e, CARDS, { rand })); run.starter = STARTER.id;
      let txt = `${KIT.n} swore the ${STARTER.n} oath.`;
      if (STARTER.relic) { gainRelic(STARTER.relic); txt += ` Carries ${rname(STARTER.relic)}.`; }
      if (pick) { run.deck.push(pick); txt += ` Took ${cname(pick)}.`; } else if (bonus.length) txt += ' Took no bonus card.';
      run.node = run.map.rows[0][0].id; run.path = [run.node]; log('oath', 'Oath', txt);
      run.floorsCleared = 1; run.floor = 0; run.choosing = true; map(); cue('oath_sworn');
    } });
  }
  function map(levelUp, notice) {
    run.choosing = true; save();
    ui.show('map', { view: view(), levelUp, notice, nrows: perAct(), onEnter: enter, onMenu: () => menu() });
  }
  function resume() {
    run = load(RUN_KEY); if (!run) return menu();
    reserveUids(run.deck); run.deck.forEach(cp => withCode(cp, CARDS, rand));
    if (run.after === 'reward') return reward(run.afterElite);
    if (!run.choosing && run.node && nodeOf(run.node).row > 0) return enterNode(nodeOf(run.node));
    map();
  }
  function enter(id) {
    const here = nodeOf(run.node); if (!here || (!choicesOf(here).includes(id) && !(T.devMap && nodeOf(id) && nodeOf(id).row > 0))) return;
    run.node = id; run.path.push(id); run.floor = nodeOf(id).row; run.choosing = false; save();
    const n = nodeOf(id);
    cue('floor', n.row, () => cue('node', n.type, () => enterNode(n)));
  }
  function enterNode(n) {
    switch (n.type) {
      case 'fight': return fightFloor(rnd(ENCOUNTERS.normal), 'fight');
      case 'elite': return fightFloor((ENCOUNTERS.elite || [])[0] || rnd(ENCOUNTERS.normal), 'elite');
      case 'boss': return fightFloor(ENEMIES[actOf().boss] ? actOf().boss : 'revenant', 'boss');
      case 'event': return event();
      case 'door': return event(true);
      case 'shop': return shop();
      case 'camp': return camp();
    }
  }
  function fightFloor(enemyId, kind) {
    const e = ENEMIES[enemyId], standIn = kind === 'elite' && e.tier !== 'elite', a = run.asc || 0;
    const k = run.act || 0, actHp = (1 + k * T.actHpStep) * (kind === 'boss' ? actOf().bossHp || 1 : 1), actDm = 1 + k * T.actDmgStep;
    const hpM = (standIn ? 1.5 : 1) * (a >= 2 ? 1.15 : 1) * actHp, dmM = (standIn ? 1.25 : 1) * (a >= 1 ? 1.15 : 1) * (a >= 5 && (kind === 'elite' || kind === 'boss') ? 1.2 : 1) * actDm;
    const here = nodeOf(run.node), lastCol = isGrid() && here && here.row >= run.map.rows.length - 2;
    const door = (kind === 'fight' || kind === 'elite') && !lastCol && rand() < T.doorChance;
    const others = (ENCOUNTERS.normal || []).filter(id => id !== enemyId), partnerId = kind === 'fight' && T.duoChance > 0 && others.length && rand() < T.duoChance ? rnd(others) : null;
    startFight({ enemyId, partnerId, kind, door, half: run.floor * 2 >= perAct(), stage: actOf().stage, deck: run.deck, gold: run.gold, relics: run.relics.map(id => RELICS[id]).filter(r => r && r.pt), hp: run.hp, maxHp: run.maxHp, flaskCap: flaskCap(), flaskNow: flaskNow(), mods: fightMods(), enemyHpMult: hpM, enemyDmgMult: dmM, view: view() },
      out => afterFight(out, kind, enemyId));
  }
  function openDoor() {
    const here = nodeOf(run.node); if (!here) return;
    if (isGrid()) {
      const ahead = choicesOf(here).map(nodeOf).filter(n => n.type !== 'boss' && n.type !== 'door'); if (!ahead.length) return;
      const t = rnd(ahead); t.type = 'door'; t.door = true; log('door', 'Door', 'The door held. A tile ahead turned gold.'); return;
    }
    const row = run.map.rows[here.row], used = row.map(n => n.lane);
    const lane = [here.lane + 1, here.lane - 1, here.lane + .5, here.lane - .5].find(l => l >= -.5 && l <= 3.5 && !used.some(u => Math.abs(u - l) < .5)) ?? here.lane + .5;
    const ids = run.map.rows.flat().map(n => +n.id.slice(1)), id = 'n' + (Math.max(...ids) + 1);
    row.push({ id, row: here.row, lane, type: 'door', next: [...here.next], door: true }); row.sort((a, b) => a.lane - b.lane);
    here.next.unshift(id); log('door', 'Door', 'The door held. A way opened beside you.');
  }
  const theName = n => (/^The /.test(n) ? n : 'the ' + n);
  function afterFight(out, kind, enemyId) {
    if (out.pt) ptLog({ kind: 'fight', enemy: enemyId, won: !!out.won, hp: out.hp, deck: run.deck.map(c => c.id), ...out.pt });
    run.hp = out.hp; run.flaskNow = out.flasks;
    const toll = Math.min(run.gold, Math.max(0, out.goldLost | 0)); run.gold -= toll;
    if (out.removed && out.removed.length) {
      const gone = run.deck.filter(c => out.removed.includes(c.uid)); run.deck = run.deck.filter(c => !out.removed.includes(c.uid));
      if (gone.length) log('remove', 'Silenced', `${gone.map(cname).join(', ')} left the deck.`);
    }
    if (out.won && out.door === 'alive') openDoor();
    else if (out.door === 'broken') log('door', 'Door', 'The door broke.');
    for (const [k, v] of Object.entries(out.stats || {})) run.stats[k] = (run.stats[k] || 0) + v;
    if (!out.skipped) ach.fight({ won: !!out.won, kind, act: run.act || 0, hp: out.hp, stats: out.stats || {} });
    const st = out.stats || {}, detail = out.skipped ? '(Skipped for testing.)' : `${st.dealt || 0} dealt, ${st.taken || 0} taken, ${st.parries || 0} deflect${st.parries === 1 ? '' : 's'}, ${st.flasks || 0} flask${st.flasks === 1 ? '' : 's'}.${toll ? ` Toll took ${toll} gold.` : ''}`;
    const title = { boss: 'Boss', event: 'Ambush', elite: 'Elite' }[kind] || 'Fight', type = kind === 'event' ? 'fight' : kind;
    if (!out.won) { run.killedBy = out.enemyName; log(type, title, `Fell to ${theName(out.enemyName)}. ${detail}`); return finish('defeat'); }
    cue('fight_won', enemyId, () => won(out, kind, type, title, detail));
  }
  function won(out, kind, type, title, detail) {
    const wh = relicMods().winHeal || 0, heal = wh ? Math.min(wh, run.maxHp - run.hp) : 0; run.hp += heal;
    const gold = kind === 'boss' ? 0 : Math.max(0, Math.round(T.goldFight * (kind === 'elite' ? 1.6 : 1)) + Math.round((rand() - .5) * 10)); run.gold += gold;
    log(type, title, `Defeated ${theName(out.enemyName)}. ${detail}${heal ? ` Healed ${heal}.` : ''}${gold ? ` Found ${gold} gold.` : ''}`);
    run.floorsCleared = run.floor + 1;
    if (kind === 'boss' && (run.act || 0) >= nActs() - 1) return finish('victory');
    run.after = 'reward'; run.afterElite = kind === 'elite' || kind === 'boss'; save();
    reward(run.afterElite);
  }
  function reward(elite) {
    const cards = pt() ? ptOffer() : threeCards(), relic = pt() && !elite ? null : rollRelic(elite ? (rand() < .5 ? 'uncommon' : 'rare') : null);
    ui.show('reward', { cards, relic, view: view(), onPick: pick => {
      if (pt()) ptLog({ kind: 'reward', shown: cards.map(c => c.id), picked: pick && pick.type === 'card' ? pick.card.id : null });
      let t = 'Took nothing.';
      if (pick && pick.type === 'card') { run.deck.push(pick.card); t = `Took ${cname(pick.card)}.`; }
      else if (pick && pick.type === 'relic') { gainRelic(pick.id); t = `Took the relic ${rname(pick.id)}.`; }
      run.after = null; log('reward', 'Spoils', t); next();
    } });
  }
  function claimStain() {
    const n = nodeOf(run.node); if (!n || !n.stain) return '';
    const g = n.stain; n.stain = 0; run.gold += g; store(STAIN_KEY, null);
    log('stain', 'Bloodstain', `Took back ${g} gold from where you fell.`); return `You took back the ${g} gold you left here.`;
  }
  function next(notice) {
    const got = claimStain(); if (got) notice = notice ? notice + ' ' + got : got;
    run.floor++;
    if (run.floor >= perAct() || nodeOf(run.node).type === 'boss') return (run.act || 0) < nActs() - 1 ? nextAct(notice) : finish('victory');
    const from = run.level; run.level++; run.points += T.pointsPerLevel;
    map({ from, to: run.level, pts: T.pointsPerLevel }, notice);
  }
  function nextAct(notice) {
    run.act = (run.act || 0) + 1; run.map = genMap(); placeStain(); if (run.short) shorten();
    run.floor = 0; run.node = run.map.rows[0][0].id; run.path = [run.node]; run.floorsCleared = 1; run.stock = null;
    const heal = Math.min(run.maxHp - run.hp, Math.round(run.maxHp * T.actHeal)); run.hp += heal; run.flaskNow = null;
    log('act', actOf().name, heal ? `Healed ${heal}.` : 'Set out again.');
    const from = run.level; run.level++; run.points += T.pointsPerLevel;
    map({ from, to: run.level, pts: T.pointsPerLevel }, [notice, heal ? `Healed ${heal}.` : ''].filter(Boolean).join(' ') || undefined);
    cue('act_start', run.act + 1);
  }
  function finish(result) { cue({ victory: 'victory', defeat: 'defeat' }[result], null, () => filed(result)); }
  function filed(result) {
    let unlocked = 0;
    ach.end({ result, asc: run.asc || 0 });
    if (result === 'victory') { claimStain(); unlocked = unlockAsc(); }
    if (result === 'defeat') store(STAIN_KEY, run.gold > 0 ? { act: run.act || 0, row: Math.max(1, run.floor), rows: perAct(), gold: run.gold } : null);
    const rec = fileRun(result); ui.show('summary', { rec, unlocked, nrows: rec.floors, onDone: menu });
  }
  function abandon() { if (!run) return menu(); log('abandon', 'Abandoned', 'Left the road.'); finish('abandoned'); }

  function attune(back) {
    ui.overlay('attune', { attributes: ATTRIBUTES, attrs: { ...run.attrs }, points: run.points, level: run.level, view: view(),
      onBack: () => ui.close(),
      onConfirm: add => {
        const spent = []; let n = 0;
        for (const a of ATTRIBUTES) { const k = Math.max(0, add[a.id] | 0); if (!k || n + k > run.points) continue;
          run.attrs[a.id] += k; n += k; spent.push(`${a.n} +${k}`);
          if (a.id === 'vig') { run.maxHp += 10 * k; run.hp += 10 * k; } }
        run.points -= n; if (n) { log('camp', 'Attune', `${spent.join(', ')}.`); save(); }
        ui.close(); back();
      } });
  }

  function pickCard(title, prompt, filter, preview, cb, cancellable = true) {
    ui.show('cardPick', { title, prompt, deck: run.deck, filter, preview, view: view(), cancellable, onPick: k => cb(k == null ? null : k) });
  }

  function reqCheck(ch) {
    const q = ch.req || {};
    if (pt() && relicOps(ch.ops) && !relicPool().length) return { ok: false, why: 'No relic here you could use' };
    if (opsWith(ch.ops, o => o.op === 'upgrade' && o.all && (retired(o.all) || !run.deck.some(c => c.id === o.all && canUp(c))))) return { ok: false, why: 'Nothing here to upgrade' };
    if (opsWith(ch.ops, o => o.op === 'upgrade' && !o.all) && !run.deck.some(canUp)) return { ok: false, why: 'Nothing left to upgrade' };
    if (q.hasCard && retired(q.hasCard)) return { ok: false, why: 'Not in this build' };
    const adds = curseOps(ch.ops), held = run.deck.filter(c => isCurse(c.id));
    if (adds.length) {
      const dup = adds.find(id => held.some(c => c.id === id)); if (dup) return { ok: false, why: `You already carry ${CARDS[dup].n}` };
      if (held.length + adds.length > T.curseMax) return { ok: false, why: `You can carry ${T.curseMax} curse${T.curseMax === 1 ? '' : 's'} at most` };
    }
    if (q.minHp && run.hp < q.minHp) return { ok: false, why: `Needs ${q.minHp} HP` };
    if (q.minDeck && run.deck.length < q.minDeck) return { ok: false, why: `Needs ${q.minDeck} cards` };
    if (q.minGold && run.gold < q.minGold) return { ok: false, why: `Needs ${q.minGold} gold` };
    if (q.hasCard && !run.deck.some(c => c.id === q.hasCard)) return { ok: false, why: `Needs ${(CARDS[q.hasCard] || {}).n || q.hasCard}` };
    return { ok: true };
  }
  const addFromPool = pool => { if (pt()) return pool === 'curse' ? null : ptOne(); const ids = cardsOf(pool); return ids.length ? rnd(ids) : null; };
  function execOps(ops, notes, done) {
    let i = 0;
    const chg = (t, cp) => notes.changes.push({ t, card: cp });
    const step = () => {
      if (i >= ops.length) return done();
      const o = ops[i++];
      switch (o.op) {
        case 'hp': { const b = run.hp; run.hp = o.n > 0 ? Math.min(run.maxHp, run.hp + o.n) : Math.max(1, run.hp + o.n); notes.push(o.n > 0 ? `Healed ${run.hp - b}.` : `Lost ${b - run.hp} HP.`); return step(); }
        case 'maxHp': run.maxHp = Math.max(1, run.maxHp + o.n); if (o.n > 0) run.hp += o.n; run.hp = Math.min(run.hp, run.maxHp); notes.push(`Max HP ${o.n > 0 ? '+' : ''}${o.n}.`); return step();
        case 'gold': { const b = run.gold; run.gold = Math.max(0, run.gold + o.n); notes.push(o.n > 0 ? `Gained ${o.n} gold.` : `Paid ${b - run.gold} gold.`); return step(); }
        case 'flasks': { run.flasks += o.n; if (run.flaskNow != null) run.flaskNow = Math.max(0, run.flaskNow + o.n);
          notes.push(`${o.n > 0 ? '+' : ''}${o.n} flask charge${Math.abs(o.n) === 1 ? '' : 's'} for the run.`); return step(); }
        case 'addCard': { const id = o.id || addFromPool(o.pool || 'common'); if (id) { const cp = copy(id.replace(/\+$/, ''), CARDS, { rand, up: /\+$/.test(id) }); run.deck.push(cp); notes.push(`${cname(cp)} added to your deck.`); chg('add', cp); } return step(); }
        case 'removeCard':
          if (o.random) { const k = rand() * run.deck.length | 0, e = run.deck.splice(k, 1)[0]; if (e) { notes.push(`${cname(e)} removed.`); chg('remove', e); } return step(); }
          return pickCard('Remove a card', 'It will not come back.', null, null, k => { if (k != null) { const e = run.deck.splice(k, 1)[0]; notes.push(`${cname(e)} removed.`); chg('remove', e); } step(); }, false);
        case 'upgrade': {
          const up = k => { run.deck[k] = { ...run.deck[k], up: true }; notes.push(`${cname({ ...run.deck[k], up: false })} upgraded.`); chg('upgrade', run.deck[k]); };
          if (o.all) { let n = 0; run.deck.forEach((c, k) => { if (c.id === o.all && canUp(c)) { run.deck[k] = { ...c, up: true }; n++; } }); if (n) notes.push(`${n}× ${(CARDS[o.all] || {}).n} upgraded.`); return step(); }
          if (o.random) { const c = run.deck.map((_, k) => k).filter(k => canUp(run.deck[k])); if (c.length) up(rnd(c)); return step(); }
          return pickCard('Upgrade a card', 'Choose a card to make stronger.', canUp, c => ({ ...c, up: true }), k => { if (k != null) up(k); step(); }, false);
        }
        case 'transform': {
          const into = () => { if (pt()) return ptOne() || run.deck[0].id; const p = Object.values(CARDS).filter(c => !['starter', 'curse', 'fusion', 'versus', 'playtest'].includes(c.rarity)).map(c => c.id); return p.length ? rnd(p) : 'cleave'; };
          const tf = k => { const n = copy(into(), CARDS, { rand }); notes.push(`${cname(run.deck[k])} became ${cname(n)}.`); chg('remove', run.deck[k]); chg('add', n); run.deck[k] = n; };
          if (o.random) { if (run.deck.length) tf(rand() * run.deck.length | 0); return step(); }
          return pickCard('Transform a card', 'It becomes a random card.', null, null, k => { if (k != null) tf(k); step(); }, false);
        }
        case 'duplicate':
          return pickCard('Duplicate a card', 'A second copy joins your deck.', null, null, k => { if (k != null) { const c = run.deck[k], d = { ...copy(c.id, CARDS, { rand }), up: c.up }; run.deck.push(d); notes.push(`${cname(c)} duplicated.`); chg('add', d); } step(); }, false);
        case 'relic': { const id = o.id || rollRelic(o.pool); if (id) { gainRelic(id); notes.push(`Gained the relic ${rname(id)}.`); notes.changes.push({ t: 'relic', id }); } return step(); }
        case 'chance': { const yes = rand() < o.p; if (yes ? o.thenText : o.elseText) notes.push({ prose: yes ? o.thenText : o.elseText });
          ops = [...(yes ? o.then || [] : o.else || []), ...ops.slice(i)]; i = 0; return step(); }
        case 'fight': run.pendingFight = o.enemy; return step();
        default: return step();
      }
    };
    step();
  }
  function event(rare = false) {
    const all = Object.values(EVENTS).filter(e => !e.pt || pt()), pool = all.filter(e => !!e.rare === rare), evs = pool.length ? pool : all;
    if (!evs.length) { log('event', '?', 'The road was quiet.'); run.floorsCleared = run.floor + 1; return next(); }
    const ev = rnd(evs); run.floorsCleared = Math.max(run.floorsCleared, run.floor);
    cue('event', ev.id);
    ui.show('event', { event: ev, view: view(), canChoose: reqCheck, onChoose: i => {
      const ch = ev.choices[i]; if (!ch || !reqCheck(ch).ok) return;
      const notes = []; notes.changes = [];
      execOps(ch.ops || [], notes, () => {
        const prose = [ch.result, ...notes.filter(n => n.prose).map(n => n.prose)].filter(Boolean).join(' '), mech = notes.filter(n => !n.prose).join(' ');
        log('event', ev.title, `${ch.label}. ${mech || 'Nothing changed.'}`);
        if (!run.pendingFight) run.floorsCleared = run.floor + 1;
        save();
        ui.show('eventResult', { event: ev, text: prose, mech, changes: notes.changes, view: view(), onContinue: () => {
          if (run.pendingFight) { const e = run.pendingFight; run.pendingFight = null; fightFloor(e, 'event'); } else next();
        } });
      });
    } });
  }

  function shop() {
    const site = SITES.shop || { title: 'Pedlar' };
    if (!run.stock || run.stock.floor !== run.floor) {
      const items = threeCards().map(card => ({ kind: 'card', card }));
      const rel = rollRelic(); if (rel) items.push({ kind: 'relic', id: rel });
      items.push({ kind: 'remove' }); items.forEach(it => { it.price = priceOf(it); });
      run.stock = { floor: run.floor, items, bought: [] };
    }
    const st = run.stock;
    const again = focus => ui.show('shop', { site, items: st.items, view: view(), focus, canRemove: run.deck.length > 1, onBuy: i => {
      const it = st.items[i]; if (!it || it.sold || run.gold < it.price) return again(i);
      if (it.kind === 'remove') return pickCard(site.removeName || 'Remove a card', `For ${it.price} gold, the pedlar takes a card off your hands.`, null, null, k => {
        if (k != null) { run.gold -= it.price; it.sold = true; ach.note('buy'); st.bought.push(`removed ${cname(run.deck[k])}`); run.deck.splice(k, 1); } again(i); });
      run.gold -= it.price; it.sold = true; ach.note('buy');
      if (it.kind === 'card') { run.deck.push(it.card); st.bought.push(cname(it.card)); } else { gainRelic(it.id); st.bought.push(rname(it.id)); }
      save(); again(i);
    }, onLeave: () => { log('shop', site.title, st.bought.length ? `Bought ${st.bought.join(', ')}.` : 'Bought nothing.'); run.floorsCleared = run.floor + 1; run.stock = null; next(); } });
    again(null);
  }

  function camp(after) {
    const s = SITES.campfire || { title: 'Campfire' };
    const aside = back => ({ label: (s.attune && s.attune.label) || 'Attune', badge: run.level, pts: run.points, onPick: () => attune(back) });
    if (after) {
      const ev = { id: 'campfire', title: s.title, body: s.after || 'The fire has burned low.', choices: [{ label: (s.leave && s.leave.label) || 'Move on' }] };
      return ui.show('event', { event: ev, site: 'camp', view: view(), aside: aside(() => camp(true)), canChoose: () => ({ ok: true }), onChoose: () => { run.floorsCleared = run.floor + 1; next(); } });
    }
    const pct = T.restPct * ((run.asc || 0) >= 4 ? 2 / 3 : 1), heal = Math.max(0, Math.min(run.maxHp - run.hp, Math.round(run.maxHp * pct / 100)));
    const ev = { id: 'campfire', title: s.title, body: s.body || '', choices: [{ label: s.rest.label }, { label: (s.smith && s.smith.label) || 'Smith' }, { label: s.dig.label }] };
    const canSmith = run.deck.some(canUp);
    const done = (text, mech, changes) => { save(); ui.show('eventResult', { event: ev, site: 'camp', text, mech, changes, view: view(), onContinue: () => camp(true) }); };
    ui.show('event', { event: ev, site: 'camp', view: view(), aside: aside(() => camp()),
      canChoose: ch => (ch === ev.choices[1] && !canSmith ? { ok: false, why: 'Nothing left to smith' } : { ok: true }), onChoose: i => {
        if (i === 1) {
          if (!canSmith) return;
          return pickCard((s.smith && s.smith.title) || 'Upgrade a card', 'Choose a card to make stronger.', canUp, c => ({ ...c, up: true }), k => {
            if (k == null) return camp();
            const was = run.deck[k]; run.deck[k] = { ...was, up: true }; log('camp', s.title, `Smithed ${cname(was)}.`);
            done((s.smith && s.smith.result) || '', `${cname(was)} upgraded.`, [{ t: 'upgrade', card: run.deck[k] }]);
          });
        }
        if (i === 0) {
          const fill = flaskCap() - flaskNow(); run.hp += heal; run.flaskNow = null; ach.note('rest');
          const mech = [heal ? `Healed ${heal}.` : '', fill > 0 ? `Refilled ${fill} flask charge${fill === 1 ? '' : 's'}.` : ''].filter(Boolean).join(' ') || 'You were already whole.';
          log('camp', s.title, `Rested. ${mech}`); return done(s.rest.result || '', mech, []);
        }
        if (rand() * 100 < T.digRelic) { const id = rollRelic(); if (id) { gainRelic(id); log('camp', s.title, `Dug up ${rname(id)}.`); return done((s.dig && s.dig.relic) || '', `Found the relic ${rname(id)}.`, [{ t: 'relic', id }]); } }
        const cards = threeCards();
        ui.show('reward', { title: 'Unearthed', prompt: (s.dig && s.dig.cards) || 'Something is buried here.', cards, relic: null, view: view(), onPick: pick => {
          if (pick && pick.type === 'card') { run.deck.push(pick.card); log('camp', s.title, `Dug up ${cname(pick.card)}.`); done('', `${cname(pick.card)} added to your deck.`, [{ t: 'add', card: pick.card }]); }
          else { log('camp', s.title, 'Dug, and left it buried.'); done('', 'You left it buried.', []); }
        } });
      } });
  }

  return {
    menu, newRun, resume, abandon, get run() { return run; }, view, mapView, history, ascState, achievements: ach,
    ptLog: () => load(PT_LOG) || [], ptClear: () => store(PT_LOG, null),
    shortRoad() { if (!run) return; run.short = true; shorten(); if (run.choosing) map(); },
    devJump(k) {
      devRun(); devAct(k);
      log('act', actOf().name, '(Jumped here for testing.)'); map();
    },
    devVisit(type, act) {
      devRun(); if (act != null && act !== (run.act || 0)) devAct(act);
      run.after = null; run.stock = null;
      if (type === 'map') return map();
      const rows = run.map.rows;
      let n = rows.slice(1, -1).flat().find(x => x.type === type);
      if (!n) { n = rows[1][0]; n.type = type; }
      run.node = n.id; run.floor = n.row; run.choosing = false; if (!run.path.includes(n.id)) run.path.push(n.id); save();
      enterNode(n);
    },
    acts: ACTS,
  };
  function devRun() {
    if (run) return;
    const STARTER = starterNow();
    run = { id: Date.now().toString(36), startedAt: Date.now(), asc: ascState().pick, hp: KIT.maxHp, maxHp: KIT.maxHp, deck: STARTER.deck.map(e => copyEntry(e, CARDS, { rand })), relics: [], gold: T.goldStart,
      level: 1, points: 0, attrs: { ...KIT.attrs }, flasks: KIT.flasks - 3, flaskNow: null, floor: 0, node: null, path: [], map: null,
      choosing: false, log: [], stats: {}, floorsCleared: 0, killedBy: null, after: null, stock: null, act: 0 };
    run.starter = STARTER.id; if (STARTER.relic) gainRelic(STARTER.relic);
    devAct(0);
  }
  function devAct(k) {
    run.act = Math.max(0, Math.min(ACTS.length - 1, k)); run.map = genMap(); placeStain(); if (run.short) shorten();
    run.floor = 0; run.node = run.map.rows[0][0].id; run.path = [run.node]; run.floorsCleared = 1; run.after = null; run.stock = null;
  }
  function shorten() { const R = run.map.rows, boss = R[R.length - 1][0].id, ty = ['fight', 'shop', 'event', 'camp']; let prev = R[0][0];
      ty.forEach((t, k) => { const n = R[k + 1][0]; n.type = t; prev.next = [n.id]; prev = n; }); prev.next = [boss]; run.map.rows.forEach((row, r) => { if (r > 0 && r < 5) row.splice(1); }); R.slice(5, -1).forEach(row => row.length = 0); }
}
