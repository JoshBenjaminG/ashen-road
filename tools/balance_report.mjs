import { readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { createReadStream } from 'node:fs';

const C = await import('../content/cards.js'), EN = await import('../content/enemies.js');
const files = process.argv.slice(2).filter(a => !a.startsWith('--'));
const outArg = (process.argv.find(a => a.startsWith('--out=')) || '').slice(6) || 'qa/balance_summary.json';
const nameOf = k => { const id = k.replace(/\+$/, ''); const c = C.CARDS[id]; return (c ? c.n : id) + (k.endsWith('+') ? '+' : ''); };
const relicName = id => (C.RELICS[id] ? C.RELICS[id].n || C.RELICS[id].name || id : id);
const enemyName = id => (EN.ENEMIES[id] ? EN.ENEMIES[id].name : id);
const mean = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
const pct = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : NaN; };
const r1 = x => Math.round(x * 10) / 10, r0 = x => Math.round(x);

async function load(file) {
  const runs = [];
  const rl = createInterface({ input: createReadStream(file), crlfDelay: Infinity });
  for await (const line of rl) if (line) runs.push(JSON.parse(line));
  return runs;
}

function analyse(runs) {
  const ok = runs.filter(r => !r.error), errors = runs.length - ok.length;
  const N = ok.length, floors = ok[0].floors;
  const won = r => (r.result === 'victory' ? 1 : 0);
  const overall = { runs: N, errors, winPct: r1(100 * mean(ok.map(won))), floorsMean: r1(mean(ok.map(r => r.floorsCleared))), floors };
  const reach = [0, 1, 2].map(a => r1(100 * mean(ok.map(r => (r.fights.some(f => f.act >= a) ? 1 : 0)))));
  overall.reachActPct = reach;
  const deathAct = [0, 1, 2].map(a => ok.filter(r => r.result !== 'victory' && (r.fights.at(-1) || {}).act === a).length);
  overall.deathsByAct = deathAct;
  const deathKind = {}; for (const r of ok) if (r.result !== 'victory') { const f = r.fights.at(-1); if (f) deathKind[f.kind] = (deathKind[f.kind] || 0) + 1; }
  overall.deathsByKind = deathKind;

  const enemies = {};
  const addE = (key, f) => {
    const e = enemies[key] ||= { n: 0, won: 0, taken: [], takenPct: [], ms: [], bouts: [], flasks: 0, deaths: 0, timeouts: 0, hurtBy: {}, parries: 0 };
    e.n++; e.won += f.won ? 1 : 0; e.taken.push(f.taken); e.takenPct.push(100 * f.taken / f.maxHp); e.ms.push(f.ms); e.bouts.push(f.bot ? f.bot.focus + 1 : 1);
    e.flasks += f.flasksUsed || 0; e.deaths += f.won ? 0 : 1; e.timeouts += f.timeout ? 1 : 0; e.parries += f.parries || 0;
    for (const [a, d] of Object.entries(f.hurtBy || {})) e.hurtBy[a] = (e.hurtBy[a] || 0) + d;
  };
  for (const r of ok) for (const f of r.fights) {
    const solo = !f.partner;
    addE(`${f.kind === 'event' ? 'fight' : f.kind}|${f.enemy}${solo ? '' : '+duo'}|${f.act}`, f);
    if (!solo) addE(`${f.kind === 'event' ? 'fight' : f.kind}|${f.partner}+duo|${f.act}`, f);
  }
  const enemyRows = Object.entries(enemies).map(([k, e]) => {
    const [kind, who, act] = k.split('|');
    const id = who.replace('+duo', '');
    const top = Object.entries(e.hurtBy).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([a, d]) => ({ attack: a, share: r0(100 * d / Math.max(1, e.taken.reduce((x, y) => x + y, 0))) }));
    return { kind, enemy: id, name: enemyName(id), duo: who.endsWith('+duo'), act: +act + 1, fights: e.n, winPct: r1(100 * e.won / e.n), takenMean: r0(mean(e.taken)), takenP90: r0(pct(e.taken, .9)),
      takenPctMaxHp: r1(mean(e.takenPct)), seconds: r1(mean(e.ms) / 1000), secondsP90: r1(pct(e.ms, .9) / 1000), bouts: r1(mean(e.bouts)), flasksPerFight: r1(e.flasks / e.n), deathPct: r1(100 * e.deaths / e.n), timeouts: e.timeouts, topAttacks: top };
  }).sort((a, b) => a.kind.localeCompare(b.kind) || a.act - b.act || b.takenMean - a.takenMean);

  const cards = {};
  const card = k => (cards[k] ||= { offered: 0, pickA: [], pickB: [], winA: [], winB: [], plays: 0, fightsInDeck: 0, dmg: 0, maxHit: 0, smithA: [], smithB: [], shop: 0 });
  for (const r of ok) {
    const fl = r.floorsCleared, w = won(r);
    for (const p of r.picks) {
      if (p.src === 'shop') { card(p.picked).shop++; continue; }
      for (const k of new Set(p.offered)) { const c = card(k); c.offered++; if (p.picked === k) { c.pickA.push(fl); c.winA.push(w); } else { c.pickB.push(fl); c.winB.push(w); } }
    }
    for (const s of r.smith) for (const id of new Set(s.options)) { const c = card(id + '+'); if (s.card === id) c.smithA.push(fl); else c.smithB.push(fl); }
    for (const f of r.fights) {
      const ids = new Set(f.deck.map(k => k.replace(/\+$/, '')));
      for (const id of ids) card(id).fightsInDeck++;
      if (f.pt) { for (const [id, n] of Object.entries(f.pt.played)) card(id).plays += n; for (const [id, d] of Object.entries(f.pt.dmg || {})) card(id).dmg += d; }
      for (const [id, d] of Object.entries(f.maxHit || {})) { const c = card(id); if (d > c.maxHit) c.maxHit = d; }
    }
  }
  const se = (a, b) => Math.sqrt((a.length ? sd(a) ** 2 / a.length : 0) + (b.length ? sd(b) ** 2 / b.length : 0));
  const cardRows = Object.entries(cards).filter(([k]) => C.CARDS[k.replace(/\+$/, '')]).map(([k, c]) => {
    const base = k.replace(/\+$/, ''), def = C.CARDS[base] || {};
    const eff = c.pickA.length && c.pickB.length ? mean(c.pickA) - mean(c.pickB) : NaN;
    const effWin = c.winA.length && c.winB.length ? 100 * (mean(c.winA) - mean(c.winB)) : NaN;
    const smith = c.smithA.length && c.smithB.length ? mean(c.smithA) - mean(c.smithB) : NaN;
    return { key: k, name: nameOf(k), type: def.type, curse: def.type === 'curse', offered: c.offered, taken: c.pickA.length,
      floorsEffect: r1(eff), floorsSE: r1(se(c.pickA, c.pickB)), winEffectPts: r1(effWin),
      playsPerFightInDeck: k.endsWith('+') ? null : r1(c.plays / Math.max(1, c.fightsInDeck)), dmgPerPlay: k.endsWith('+') ? null : r0(c.dmg / Math.max(1, c.plays)), maxHit: k.endsWith('+') ? null : c.maxHit,
      smithN: c.smithA.length, smithEffect: r1(smith), smithSE: r1(se(c.smithA, c.smithB)) };
  }).sort((a, b) => (b.floorsEffect || -99) - (a.floorsEffect || -99));

  const relics = {};
  for (const r of ok) for (const p of r.relicPicks) if (p.src === 'reward') {
    const x = relics[p.offered] ||= { A: [], B: [], wA: [], wB: [] };
    if (p.taken) { x.A.push(r.floorsCleared); x.wA.push(won(r)); } else { x.B.push(r.floorsCleared); x.wB.push(won(r)); }
  }
  const relicUse = {};
  for (const r of ok) for (const f of r.fights) if (f.pt && f.pt.relics) for (const [id, n] of Object.entries(f.pt.relics)) relicUse[id] = (relicUse[id] || 0) + (typeof n === 'number' ? n : 1);
  const relicRows = Object.entries(relics).map(([id, x]) => ({ id, name: relicName(id), offered: x.A.length + x.B.length, taken: x.A.length,
    floorsEffect: r1(mean(x.A) - mean(x.B)), floorsSE: r1(se(x.A, x.B)), winEffectPts: r1(100 * (mean(x.wA) - mean(x.wB))), triggers: relicUse[id] || 0 })).sort((a, b) => b.floorsEffect - a.floorsEffect);

  const strat = {};
  for (const r of ok) for (const f of r.fights) { const k = f.enemy + (f.partner ? '+' + f.partner : '') + '|' + f.act + '|' + f.kind; (strat[k] ||= []).push(f); }
  const curseIds = Object.keys(C.CARDS).filter(id => C.CARDS[id].type === 'curse' && id.startsWith('pt_'));
  const curseRows = curseIds.map(id => {
    let wsum = 0, dTaken = 0, dWin = 0, nWith = 0;
    for (const fs of Object.values(strat)) {
      const a = fs.filter(f => f.deck.includes(id)), b = fs.filter(f => !f.deck.some(k => curseIds.includes(k)));
      if (a.length < 3 || b.length < 3) continue;
      const wt = a.length; wsum += wt; nWith += a.length;
      dTaken += wt * (mean(a.map(f => f.taken)) - mean(b.map(f => f.taken)));
      dWin += wt * 100 * (mean(a.map(f => +f.won)) - mean(b.map(f => +f.won)));
    }
    const runsWith = ok.filter(r => r.fights.some(f => f.deck.includes(id))).length;
    return { id, name: nameOf(id), fightsWith: nWith, runsWith, extraDamageTakenPerFight: wsum ? r1(dTaken / wsum) : null, fightWinPtsChange: wsum ? r1(dWin / wsum) : null };
  }).sort((a, b) => (b.extraDamageTakenPerFight || 0) - (a.extraDamageTakenPerFight || 0));

  const bigHits = [];
  for (const r of ok) for (const f of r.fights) for (const b of f.big || []) bigHits.push({ card: nameOf(b.id), dmg: b.d, powers: b.powers.map(nameOf), enemy: enemyName(f.enemy), act: f.act + 1 });
  bigHits.sort((a, b) => b.dmg - a.dmg);
  const comboCount = {};
  for (const b of bigHits) { const k = b.card + (b.powers.length ? ' with ' + b.powers.join(' + ') : ''); const c = comboCount[k] ||= { n: 0, max: 0 }; c.n++; c.max = Math.max(c.max, b.dmg); }
  const combos = Object.entries(comboCount).sort((a, b) => b[1].max - a[1].max).slice(0, 15).map(([k, v]) => ({ combo: k, times: v.n, biggest: v.max }));

  const fightShape = {};
  for (const kind of ['fight', 'elite', 'boss']) {
    const fs = ok.flatMap(r => r.fights).filter(f => (f.kind === 'event' ? 'fight' : f.kind) === kind);
    fightShape[kind] = { n: fs.length, seconds: r1(mean(fs.map(f => f.ms)) / 1000), secondsP10: r1(pct(fs.map(f => f.ms), .1) / 1000), secondsP90: r1(pct(fs.map(f => f.ms), .9) / 1000),
      takenMean: r0(mean(fs.map(f => f.taken))), noDamagePct: r1(100 * mean(fs.map(f => (f.taken === 0 ? 1 : 0)))), cardsPlayed: r1(mean(fs.map(f => f.plays || 0))), focusPerFight: r1(mean(fs.map(f => f.bot ? f.bot.focus : 0))), blinksPerFight: r1(mean(fs.map(f => (f.bot && f.bot.blinks) || 0))) };
  }
  const deckSize = r1(mean(ok.map(r => (r.fights.at(-1) || { deck: [] }).deck.length)));
  return { overall: { ...overall, finalDeckSize: deckSize }, fightShape, enemies: enemyRows, cards: cardRows, relics: relicRows, curses: curseRows, combos, bigHits: bigHits.slice(0, 10) };
}

function analyseLab(rows) {
  const by = {};
  for (const x of rows) { const g = x.kind === 'fight' ? 'normal' : x.kind === 'elite' ? 'elite' : 'boss'; const b = (by[x.lab] ||= {}); const c = (b[g] ||= { n: 0, won: 0, ms: [], taken: [], maxHit: 0 }); c.n++; c.won += x.won ? 1 : 0; c.ms.push(x.ms); c.taken.push(x.taken); for (const d of Object.values(x.maxHit || {})) c.maxHit = Math.max(c.maxHit, d); }
  const base = by.starter;
  const rowsOut = Object.entries(by).map(([lab, b]) => {
    const o = { lab, name: lab === 'starter' ? 'starter deck' : lab.startsWith('combo:') || lab.startsWith('control:') ? lab : 'starter + 2 ' + nameOf(lab) };
    for (const g of ['normal', 'elite', 'boss']) { const c = b[g], z = base[g]; if (!c) continue;
      o[g] = { winPct: r1(100 * c.won / c.n), seconds: r1(mean(c.ms) / 1000), taken: r0(mean(c.taken)), fasterPct: r0(100 * (1 - mean(c.ms) / mean(z.ms))), lessDamagePct: r0(100 * (1 - mean(c.taken) / mean(z.taken))), maxHit: c.maxHit }; }
    return o;
  }).sort((a, b) => (b.boss ? b.boss.winPct : 0) - (a.boss ? a.boss.winPct : 0));
  return rowsOut;
}

const out = {};
for (const f of files) { const runs = await load(f);
  if (runs[0] && runs[0].lab) { out.lab = analyseLab(runs); console.log('lab', out.lab.length, 'decks'); continue; } const tag = (runs[0] && runs[0].skill) || f; out[tag] = analyse(runs); console.log(tag, JSON.stringify(out[tag].overall)); }
writeFileSync(outArg, JSON.stringify(out, null, 1));
console.log('wrote', outArg);
