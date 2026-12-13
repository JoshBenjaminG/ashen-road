import { T } from '../tuning.js';

export const PT_POWERS = ['pt_strength', 'pt_juggernaut', 'pt_close_quarters', 'pt_funeral_rites', 'pt_everything_burns'];
const MOVERS = ['pt_sidestep', 'pt_backflip', 'pt_step_sword'];

export function createPt(x) {
  const { P, PAN, hand, draft, later, emit, cards, def } = x;
  const gt = () => x.gt();
  let firing = null, cur = null;
  const at = (ms, fn) => { const s = firing; later.push({ at: gt() + Math.max(0, ms), fn: s ? () => { const was = cur; cur = s; try { fn(); } finally { cur = was; } } : fn, pt: true }); };
  const C = id => cards[id] || {};
  const powers = new Map(), props = [], grass = [], marks = [];
  const stats = { played: {}, dmg: {}, curses: {}, relics: {}, volleyCancels: 0, blockUsed: 0, ripostes: 0, holes: 0, lostToExhaust: 0, emergency: 0, launches: 0, blasts: 0 };
  let exhaustN = 0, ripT = 0, ripC = null, doubleTap = null, blockQ = 0, lastAtk = null, lockT = 0, gat = null, target = null, picker = null, mode = null;
  let ritesQ = 0, headbutt = null, emergencyOn = false, propId = 1, held = null;
  let lead = 0, lostDraw = 0, goldLost = 0;
  const spentC = new Set();
  const RL = new Map((x.relics || []).filter(r => r && r.id).map(r => [r.id, r])), relUsed = new Set(), relIv = new Set();
  let closes = 0;
  const RELIC = { scabbard: 'pt_relic_frayed_scabbard', buckle: 'pt_relic_brass_buckle', clover: 'pt_relic_pressed_clover', ticket: 'pt_relic_return_ticket',
    beads: 'pt_relic_counting_beads', bell: 'pt_relic_mourning_bell', chain: 'pt_relic_surveyors_chain', spur: 'pt_relic_broken_spur',
    watch: 'pt_relic_twin_watch', locket: 'pt_relic_ash_locket', light: 'pt_relic_last_light', heart: 'pt_relic_hourglass_heart' };
  const rel = id => RL.get(id) || {};
  const ready = id => RL.has(id) && !relUsed.has(id);
  const readyIv = id => RL.has(id) && !relIv.has(id);
  function fireRel(id, once = true) { (once ? relUsed : relIv).add(id); stats.relics[id] = (stats.relics[id] || 0) + 1; emit('ptRelic', { id }); }

  const onBoard = (c, r) => c >= 0 && c <= 5 && r >= 0 && r <= 2;
  const propAt = (c, r) => props.find(p => p.c === c && p.r === r && p.hp > 0 && p.live);
  const enemyAt = (c, r) => { const F = x.foeAt(c, r); if (F) x.setE(F); return !!F; };
  const solidAt = (c, r) => enemyAt(c, r) || !!propAt(c, r);
  const freeFloor = (c, r) => onBoard(c, r) && !x.isHole(c, r) && !solidAt(c, r) && !(P.c === c && P.r === r) && !x.doorAt(c, r);
  const ownFree = (c, r) => onBoard(c, r) && c <= x.front() && !x.isHole(c, r) && !x.occupied(c, r) && !propAt(c, r);
  const grassAt = (c, r) => grass.find(g => g.c === c && g.r === r);
  const has = id => powers.has(id);
  const pw = id => (powers.has(id) ? def(powers.get(id)) : C(id));
  const credit = (id, d) => { stats.dmg[id] = (stats.dmg[id] || 0) + d; };
  const isCurse = cp => { const c = cp && def(cp); return !!(c && c.type === 'curse'); };

  function firstSolid(c0, r) { for (let k = c0 + 1; k <= 5; k++) if (solidAt(k, r)) return k; return null; }

  function amount(base, o) {
    let d = base;
    if (!o.indirect) {
      if (has('pt_strength')) d += pw('pt_strength').plus;
      if (o.sword && has('pt_close_quarters')) d += pw('pt_close_quarters').plus;
      if (has('pt_everything_burns')) d *= pw('pt_everything_burns').mult;
    }
    return d;
  }
  function hitEnemy(d, o) {
    if (x.E.dead) return 0;
    d = Math.floor(d);
    let post = o.indirect ? (o.posture || 0) : (o.posture || 0) + (o.sword && has('pt_close_quarters') ? pw('pt_close_quarters').postPlus : 0);
    if (x.E.stance > 0 && !o.indirect && x.E.boss) { if (x.E.boss.onStanceHit(!!o.breakGuard)) { emit('num', { who: 'e', text: 'GUARD', cls: 'guard' }); credit(o.src || '?', 0); return 0; } }
    const guarded = x.E.guarding > 0 && !o.breakGuard;
    if (guarded) { d = Math.max(1, Math.floor(d * T.ptGuardCut)); post = 0; emit('num', { who: 'e', text: 'GUARD', cls: 'guard' }); }
    else if (x.E.guarding > 0 && o.breakGuard) { x.E.guarding = 0; x.E.guardOff = T.ptGuardBreakMs; emit('banner', { text: 'Guard broken' }); }
    if (!guarded && o.sword && ready(RELIC.scabbard)) { post += rel(RELIC.scabbard).posture || 0; fireRel(RELIC.scabbard); }
    x.hitEnemy(d, true); credit(o.src || '?', d);
    if (post && !x.E.dead) x.addPosture(post);
    if (cur && !o.indirect) directHit(cur);
    return d;
  }
  function directHit(s) {
    if (s.replay) {
      if (!ready(RELIC.watch) || !s.cp) return;
      const k = x.discard.indexOf(s.cp); if (k < 0) return;
      x.discard.splice(k, 1); x.drawPile().push(s.cp); fireRel(RELIC.watch); emit('ptTop', { id: s.cp.id }); emit('banner', { text: `Twin Watch: ${(def(s.cp) || {}).n || 'the card'} is back on top` });
      return;
    }
    s.hits = (s.hits || 0) + 1;
    const b = rel(RELIC.beads);
    if (s.hits === (b.hits || 4) && readyIv(RELIC.beads)) { fireRel(RELIC.beads, false); gain(b.block || 0); }
  }
  function hitProp(p, d, o) {
    if (!p || p.hp <= 0) return;
    if (o.fire && p.kind === 'bomb') { detonate(p); return; }
    p.hp = Math.max(0, p.hp - Math.floor(d)); emit('ptPropHit', { id: p.id, c: p.c, r: p.r, d: Math.floor(d) });
    if (p.hp <= 0) removeProp(p, 'broken');
  }
  function hitTile(c, r, base, o = {}) {
    if (!onBoard(c, r)) return false;
    let mult = 1;
    if (o.fire) { const g = grassAt(c, r); if (g) { mult = 2; grass.splice(grass.indexOf(g), 1); emit('ptGrass', { c, r, burn: true });
      if (ready(RELIC.clover)) { fireRel(RELIC.clover); x.addNextDraw(rel(RELIC.clover).draw || 1); } } }
    let hit = false;
    const pr = propAt(c, r);
    if (pr) { hit = true; if (o.launch && pr.kind === 'cube') launch(pr); else hitProp(pr, amount(base, o) * mult, o); }
    if (enemyAt(c, r)) { hit = true; hitEnemy(amount(base, o) * mult, o); }
    return hit;
  }

  function addProp(kind, c, r, hp, ms = Infinity, land = 0) {
    const p = { id: propId++, kind, c, r, hp, max: hp, t: ms, live: land <= 0 };
    props.push(p);
    if (land > 0) at(land, () => { if (freeFloor(c, r)) { p.live = true; emit('ptProp', { id: p.id, kind, c, r }); } else { props.splice(props.indexOf(p), 1); emit('whiff'); } });
    else emit('ptProp', { id: p.id, kind, c, r });
    return p;
  }
  function removeProp(p, how) { const k = props.indexOf(p); if (k >= 0) props.splice(k, 1); emit('ptPropGone', { id: p.id, kind: p.kind, c: p.c, r: p.r, how }); }
  function detonate(p) {
    removeProp(p, 'blast'); stats.blasts++;
    const tiles = []; for (let c = x.efront(); c <= 5; c++) for (let r = 0; r < 3; r++) tiles.push([c, r]);
    emit('burst', { tiles, card: { c: '#ff8a2a' } }); emit('ptBlast', { c: p.c, r: p.r });
    const blast = p.blast || C('pt_black_bomb').blast || 150;
    for (const [c, r] of tiles) {
      if (enemyAt(c, r)) hitEnemy(blast, { indirect: true, src: 'pt_black_bomb' });
      const q = propAt(c, r); if (q && q !== p) { q.hp = Math.max(0, q.hp - blast); if (q.hp <= 0) removeProp(q, 'broken'); }
    }
  }
  function launch(p) {
    removeProp(p, 'launch'); stats.launches++;
    const tick = p.tick || C('pt_rock_cube').tick || 60, dmg = p.launch || C('pt_rock_cube').launch || 120, r = p.r;
    let end = p.c;
    for (let k = p.c + 1; ; k++) {
      if (k > 5 || x.isHole(k, r)) { end = k; break; }
      if (solidAt(k, r)) { end = k; break; }
    }
    emit('ptLaunch', { from: [p.c, r], to: [Math.min(end, 6), r], ms: Math.max(1, end - p.c) * tick });
    at(Math.max(1, end - p.c) * tick, () => {
      if (end <= 5 && enemyAt(end, r)) hitEnemy(dmg, { indirect: true, src: 'pt_rock_cube' });
      else { const q = end <= 5 && propAt(end, r); if (q) { q.hp = Math.max(0, q.hp - dmg); if (q.hp <= 0) removeProp(q, 'broken'); } }
      emit('ptShatter', { c: Math.min(end, 5), r });
    });
  }
  function pushEnemy(dist, o) {
    if (x.E.dead) return 0;
    let moved = 0;
    for (let k = 0; k < dist; k++) {
      const nc = x.E.c + 1; if (nc > 5 || x.isHole(nc, x.E.r) || propAt(nc, x.E.r) || x.doorAt(nc, x.E.r) || x.foeAt(nc, x.E.r)) break;
      x.E.fx = x.E.x; x.E.fy = x.E.y; x.E.c = nc; x.E.mt = 0; moved++;
    }
    if (moved) { emit('enemyStep'); emit('ptPush', { c: x.E.c, r: x.E.r }); if (readyIv(RELIC.spur)) { fireRel(RELIC.spur, false); x.addPosture(rel(RELIC.spur).posture || 0); } }
    else if (o.posture) x.addPosture(o.posture);
    return moved;
  }

  function gain(v) {
    if (v > 0 && lead > 0) { const cut = Math.min(lead, v); lead = 0; v -= cut; emit('num', { who: 'p', text: `-${cut} BLOCK`, cls: 'curse' }); emit('ptCurse', { id: 'pt_curse_lead_thread', spent: true }); if (v <= 0) return; }
    const was = P.blk; x.gainBlock(v);
    if (P.blk > was && has('pt_juggernaut')) zap('pt_juggernaut', pw('pt_juggernaut').zap);
  }
  function zap(src, d) { const F = x.nearestFoe(); if (!F) return; x.setE(F); emit('ptZap', { src, c: x.E.c, r: x.E.r }); hitEnemy(d, { indirect: true, src }); }
  function exhaust(cp, from = 'fight') {
    const c = def(cp); x.exhausted.push(...(cp.parts || [cp])); exhaustN++;
    if (ready(RELIC.bell) && exhaustN >= (rel(RELIC.bell).count || 3)) { fireRel(RELIC.bell); x.addNextDraw(rel(RELIC.bell).draw || 2); }
    if (c && c.type === 'attack') stats.lostToExhaust++;
    emit('ptExhaust', { id: cp.id });
    if (has('pt_funeral_rites')) { if (draft.open) ritesQ++; else zap('pt_funeral_rites', pw('pt_funeral_rites').zap); }
  }

  function allCards() { return [...x.drawPile(), ...x.discard, ...hand.filter(Boolean), ...draft.hand.filter(Boolean)]; }
  const attacksLeft = () => allCards().filter(cp => def(cp) && def(cp).type === 'attack').length;

  function seqOf(c, cp) {
    return { c, id: c.id, cp, c0: P.c, r0: P.r, lead: T.hitOnStrike ? x.strike(c.anim) : 0,
      snap: { block: P.blk, exhausted: Math.min((c.id === 'pt_ashen_blade' && c.cap) || C('pt_ashen_blade').cap || 7, exhaustN), lost: Math.min((c.id === 'pt_regret' && c.cap) || C('pt_regret').cap || 120, Math.max(0, P.max - P.hp)) } };
  }

  const twoAhead = s => [[s.c0 + 1, s.r0], [s.c0 + 2, s.r0]].filter(([c, r]) => onBoard(c, r));
  const column = c => [[c, 0], [c, 1], [c, 2]].filter(([a, b]) => onBoard(a, b));
  const slash = (s, tiles, kind) => emit('slashFx', { card: s.c, tiles, kind });
  const ATK = {
    pt_cannon(s) { at(s.lead, () => shotRow(s, s.c.dmg)); },
    pt_last_ember(s) { at(s.lead, () => {
      const t = []; for (let c = x.front() + 1; c <= 5; c++) t.push([c, s.r0]);
      slash(s, t, 'wide'); const d = s.c.dmg * (1 + (s.crit ? s.c.crit || 0 : 0));
      let h = false, hitF = null;
      for (const [c, r] of t) { if (hitTile(c, r, d, { sword: true, src: s.id })) { h = true; if (!hitF && x.E.c === c && x.E.r === r) hitF = x.E; } }
      if (hitF) x.setE(hitF);
      if (!h) emit('whiff'); emit('emberHit', { crit: !!s.crit, hit: !!hitF, c: hitF ? hitF.c : null, r: hitF ? hitF.r : null }); }); },
    pt_long_sword(s) { at(s.lead, () => { const t = twoAhead(s); slash(s, t, 'long'); let h = false; for (const [c, r] of t) h = hitTile(c, r, s.c.dmg, { sword: true, src: s.id }) || h; if (!h) emit('whiff'); }); },
    pt_wide_sword(s) { at(s.lead, () => { const t = column(s.c0 + 1); slash(s, t, 'wide'); let h = false; for (const [c, r] of t) h = hitTile(c, r, s.c.dmg, { sword: true, posture: s.c.posture, src: s.id }) || h; if (!h) emit('whiff'); }); },
    pt_grenade(s) { const to = [s.c0 + 3, s.r0]; emit('lob', { card: s.c, from: [s.c0, s.r0], to, ms: s.c.lobMs });
      at(s.lead + s.c.lobMs, () => { if (!onBoard(...to) || x.isHole(...to)) { emit('whiff'); return; } emit('burst', { card: s.c, tiles: [to] }); if (!hitTile(to[0], to[1], s.c.dmg, { src: s.id })) emit('whiff'); }); },
    pt_gatling(s) {
      const g = s.replay ? null : (s.g = gat = { cancel: false, until: gt() + s.lead + (s.c.hits - 1) * s.c.gap, fired: 0 });
      for (let k = 0; k < s.c.hits; k++) at(s.lead + k * s.c.gap, () => {
        if (g && g.cancel) return; if (g) g.fired++;
        if (!g && s.g && s.g.cancel && k >= s.g.fired) return;
        const c1 = firstSolid(s.c0, s.r0); emit('shot', { card: s.c, r: s.r0, c0: s.c0, c1: c1 ?? 6, kind: 'pellet' });
        if (c1 != null) hitTile(c1, s.r0, s.c.dmg, { src: s.id });
      });
    },
    pt_shield_bash(s) { at(s.lead, () => {
      const c1 = [s.c0 + 1, s.c0 + 2].find(c => c <= 5 && solidAt(c, s.r0));
      slash(s, [[s.c0 + 1, s.r0]], 'long');
      if (c1 == null) { emit('whiff'); return; }
      const v = s.c.dmg + s.c.per * s.snap.block;
      hitTile(c1, s.r0, v, { src: s.id });
      if (!s.replay && P.blk > 0) { stats.blockUsed += P.blk; emit('blockSpend', { v: P.blk, left: 0 }); P.blk = 0; }
    }); },
    pt_finisher(s) { at(s.lead, () => { const t = twoAhead(s); slash(s, t, 'long'); let h = false;
      for (const [c, r] of t) h = hitTile(c, r, enemyAt(c, r) && x.E.broken > 0 ? s.c.broken : s.c.dmg, { sword: true, src: s.id }) || h; if (!h) emit('whiff'); }); },
    pt_air_shot(s) { at(s.lead, () => {
      const c1 = firstSolid(s.c0, s.r0); emit('shot', { card: s.c, r: s.r0, c0: s.c0, c1: c1 ?? 6, kind: 'ball' }); emit('ptGust', { r: s.r0, c0: s.c0, c1: c1 ?? 6 });
      if (c1 == null) { emit('whiff'); return; }
      const pr = propAt(c1, s.r0);
      if (pr && pr.kind === 'cube') { launch(pr); return; }
      hitTile(c1, s.r0, s.c.dmg, { src: s.id });
      if (enemyAt(c1, s.r0)) pushEnemy(1, { posture: s.c.posture });
    }); },
    pt_sonic_wave(s) {
      for (let k = s.c0 + 1, i = 0; k <= 5; k++, i++) { const c = k; at(s.lead + i * s.c.tick, () => {
        if (s.stopped) return; if (x.isHole(c, s.r0)) { s.stopped = true; return; }
        emit('wave', { card: s.c, c, r: s.r0 });
        const pr = propAt(c, s.r0); if (pr) { hitProp(pr, amount(s.c.dmg, {}), {}); s.stopped = true; return; }
        if (enemyAt(c, s.r0)) hitEnemy(amount(s.c.dmg, {}), { src: s.id });
      }); }
    },
    pt_spreader(s) { at(s.lead, () => {
      const c1 = firstSolid(s.c0, s.r0); emit('shot', { card: s.c, r: s.r0, c0: s.c0, c1: c1 ?? 6, kind: 'ball' });
      if (c1 == null) { emit('whiff'); return; }
      hitTile(c1, s.r0, s.c.dmg, { src: s.id });
      const around = [[c1 + 1, s.r0], [c1 - 1, s.r0], [c1, s.r0 - 1], [c1, s.r0 + 1]].filter(([c, r]) => onBoard(c, r));
      emit('burst', { card: s.c, tiles: around.filter(([c, r]) => solidAt(c, r)) });
      for (const [c, r] of around) hitTile(c, r, s.c.splash, { src: s.id });
    }); },
    pt_fire_blade(s) { at(s.lead, () => { const t = column(s.c0 + 1); slash(s, t, 'wide'); emit('burst', { card: s.c, tiles: t });
      let h = false; for (const [c, r] of t) h = hitTile(c, r, s.c.dmg, { sword: true, fire: true, src: s.id }) || h; if (!h) emit('whiff'); }); },
    pt_step_sword(s) {
      if (!s.replay) {
        const from = [P.c, P.r], to = [P.c + 1, P.r]; x.stepOff(P.c, P.r); emit('cardStep', { from, to }); x.mover.place(to[0], to[1]); moved();
        s.col = to[0] + 1; P.rec = Math.max(P.rec, 420);
        at(100, () => sweep()); at(300, () => { if (P.dead) return; if (P.c === to[0] && P.r === to[1] && ownFree(from[0], from[1])) { emit('cardStep', { from: to, to: from }); x.mover.place(from[0], from[1]); if (s.c.retBlock) gain(s.c.retBlock); } });
      } else at(0, () => sweep());
      function sweep() { const t = column(s.col); slash(s, t, 'wide'); let h = false; for (const [c, r] of t) h = hitTile(c, r, s.c.dmg, { sword: true, src: s.id }) || h; if (!h) emit('whiff'); }
    },
    pt_wood_strike(s) { at(s.lead, () => { const t = column(5); emit('spike', { card: s.c, tiles: t }); let h = false; for (const [c, r] of t) h = hitTile(c, r, s.c.dmg, { posture: s.c.posture, src: s.id }) || h; if (!h) emit('whiff'); }); },
    pt_wind_racket(s) { at(s.lead, () => {
      const t = column(s.c0 + 1); slash(s, t, 'wide'); emit('ptGust', { r: s.r0, c0: s.c0, c1: s.c0 + 1, column: true });
      for (const [c, r] of t) { const pr = propAt(c, r); if (pr && pr.kind === 'cube') launch(pr); }
      let h = false;
      for (const [c, r] of t) if (enemyAt(c, r)) { h = true; hitEnemy(amount(s.c.dmg, {}), { src: s.id }); pushEnemy(5, { posture: s.c.posture }); }
      else { const pr = propAt(c, r); if (pr) { h = true; hitProp(pr, amount(s.c.dmg, {}), {}); } }
      if (!h) emit('whiff');
    }); },
    pt_yo_yo(s) {
      let tip = s.c0 + 3;
      for (let k = s.c0 + 1; k < s.c0 + 3; k++) if (propAt(k, s.r0)) { tip = k; break; }
      emit('ptYoyo', { r: s.r0, c0: s.c0, c1: tip, ms: (tip - s.c0) * 60 + 2 * 80 });
      for (let k = s.c0 + 1, i = 1; k < tip; k++, i++) { const c = k; at(s.lead + i * 60, () => hitTile(c, s.r0, s.c.path, { src: s.id })); }
      for (let h = 0; h < s.c.hits; h++) at(s.lead + (tip - s.c0) * 60 + h * 80, () => { emit('slashFx', { card: s.c, tiles: [[tip, s.r0]], kind: 'slash' }); hitTile(tip, s.r0, s.c.dmg, { src: s.id }); });
    },
    pt_train_arrow(s) {
      const c1 = firstSolid(s.c0, s.r0), n = c1 == null ? 1 : 1 + Math.min(4, c1 - s.c0 - 1);
      for (let k = 0; k < n; k++) at(s.lead + k * s.c.gap, () => {
        const t = firstSolid(s.c0, s.r0); emit('ptArrow', { r: s.r0, c0: s.c0, c1: t ?? 6 });
        if (t != null) hitTile(t, s.r0, s.c.dmg, { src: s.id });
      });
    },
    pt_hammer(s) { at(s.lead, () => { const t = [[s.c0 + 1, s.r0]].filter(([c, r]) => onBoard(c, r)); slash(s, t, 'slash'); emit('ptSmash', { c: s.c0 + 1, r: s.r0 });
      if (!t.length || !hitTile(t[0][0], t[0][1], s.c.dmg, { posture: s.c.posture, breakGuard: true, src: s.id })) emit('whiff'); }); },
    pt_fire_pot(s) { const to = [s.c0 + 2, s.r0]; emit('lob', { card: s.c, from: [s.c0, s.r0], to, ms: s.c.lobMs });
      at(s.lead + s.c.lobMs, () => {
        if (!onBoard(...to)) { emit('whiff'); return; }
        const around = [[to[0] + 1, to[1]], [to[0] - 1, to[1]], [to[0], to[1] - 1], [to[0], to[1] + 1]].filter(([c, r]) => onBoard(c, r));
        emit('burst', { card: s.c, tiles: [to, ...around] });
        hitTile(to[0], to[1], s.c.dmg, { fire: true, src: s.id });
        for (const [c, r] of around) hitTile(c, r, s.c.splash, { fire: true, src: s.id });
      }); },
    pt_crack(s) {
      if (!s.replay) { const fc = s.c0 + 1, ext = ready(RELIC.chain) ? rel(RELIC.chain).ms || 0 : 0, ms = s.c.hole + ext;
        PAN[fc][s.r0] = { k: 'hole', t: ms, t0: ms }; emit('panel', { c: fc, r: s.r0, k: 'hole' }); stats.holes++; if (ext) fireRel(RELIC.chain); }
      at(s.lead, () => { const c1 = firstSolid(s.c0 + 1, s.r0); emit('shot', { card: s.c, r: s.r0, c0: s.c0 + 1, c1: c1 ?? 6, kind: 'slab' });
        if (c1 != null) hitTile(c1, s.r0, s.c.dmg, { src: s.id }); else emit('whiff'); });
    },
    pt_summon_black(s) {
      const fc = s.c0 + 1;
      if (s.replay ? s.hole : (s.hole = onBoard(fc, s.r0) && x.isHole(fc, s.r0)) && !x.E.dead) {
        const lock = s.lock || (s.lock = [x.E.c, x.E.r]);
        marks.push({ kind: 'summon', c: lock[0], r: lock[1], t: s.c.telegraph, max: s.c.telegraph });
        at(s.lead + s.c.telegraph, () => { emit('ptPhantom', { c: lock[0], r: lock[1] }); if (!hitTile(lock[0], lock[1], s.c.dmg, { sword: true, src: s.id })) emit('whiff'); });
      } else at(s.lead, () => { const t = [[fc, s.r0]].filter(([c, r]) => onBoard(c, r)); slash(s, t, 'slash'); if (!t.length || !hitTile(fc, s.r0, s.c.weak, { sword: true, src: s.id })) emit('whiff'); });
    },
    pt_air_hockey(s) {
      const c0 = x.efront(); let r = s.r0 > 0 ? s.r0 - 1 : s.r0 + 1, c = c0, dc = 1, dr = r < 2 ? 1 : -1, hits = 0;
      const path = [];
      for (let v = 0; v < s.c.visits; v++) {
        if (v > 0) { if (c + dc > 5 || c + dc < c0) dc = -dc; if (r + dr > 2 || r + dr < 0) dr = -dr; c += dc; r += dr; }
        if (!onBoard(c, r) || x.isHole(c, r) || propAt(c, r)) { path.push([c, r, true]); break; }
        path.push([c, r, false]);
      }
      emit('ptPuck', { path: path.map(([a, b]) => [a, b]), tick: s.c.tick, from: [s.c0, s.r0] });
      path.forEach(([pc, pr, stop], i) => at(s.lead + i * s.c.tick, () => {
        if (stop) { const q = propAt(pc, pr); if (q) hitProp(q, amount(s.c.dmg, {}), {}); return; }
        if (enemyAt(pc, pr) && hits < s.c.maxHits) { hits++; hitEnemy(amount(s.c.dmg, {}), { src: s.id }); }
      }));
    },
    pt_headbutt(s) { at(s.lead, () => { const t = [[s.c0 + 1, s.r0]].filter(([c, r]) => onBoard(c, r)); slash(s, t, 'slash');
      const hitE = t.length && enemyAt(t[0][0], t[0][1]);
      if (!t.length || !hitTile(t[0][0], t[0][1], s.c.dmg, { src: s.id })) { emit('whiff'); return; }
      if (hitE && !s.replay) headbutt = { src: s.cp && s.cp.uid }; }); },
    pt_ashen_blade(s) { at(s.lead, () => { const t = twoAhead(s); slash(s, t, 'long'); let h = false;
      for (const [c, r] of t) h = hitTile(c, r, s.c.dmg + s.c.per * s.snap.exhausted, { sword: true, src: s.id }) || h; if (!h) emit('whiff'); }); },
    pt_regret(s) { at(s.lead, () => { const t = twoAhead(s); slash(s, t, 'long'); let h = false;
      for (const [c, r] of t) h = hitTile(c, r, s.c.dmg + s.snap.lost, { sword: true, src: s.id }) || h; if (!h) emit('whiff'); }); },
  };
  function shotRow(s, base) {
    const c1 = firstSolid(s.c0, s.r0); emit('shot', { card: s.c, r: s.r0, c0: s.c0, c1: c1 ?? 6, kind: 'ball' });
    if (c1 == null) { emit('whiff'); return; }
    hitTile(c1, s.r0, base, { src: s.id });
  }
  function fire(seq, replay) {
    const s = replay ? { ...seq, replay: true, lead: 0, stopped: false, hits: 0 } : seq;
    const was = firing; firing = s;
    try { (ATK[s.id] || ATK.pt_cannon)(s); } finally { firing = was; }
    if (replay) emit('ptReplay', { c: s.c0, r: s.r0, id: s.id });
  }

  function canUse(c, i) {
    if (lockT > 0 && MOVERS.includes(c.id)) return 'Heavy Guard: you can\'t move yet';
    if (c.type === 'power' && has(c.id) && (powers.get(c.id).up || !(hand[i] && hand[i].up && hand[i].id === c.id))) return c.n + ' is already active';
    switch (c.id) {
      case 'pt_step_sword': return ownFree(P.c + 1, P.r) ? '' : 'No room to step forward';
      case 'pt_backflip': return ownFree(P.c - 1, P.r) ? '' : 'No room to step back';
      case 'pt_sidestep': return sideRow() == null ? 'No room to step aside' : '';
      case 'pt_yo_yo': return P.c + 3 <= 5 ? '' : 'Too close to the edge';
      case 'pt_crack': { const fc = P.c + 1; return onBoard(fc, P.r) && !x.isHole(fc, P.r) && !solidAt(fc, P.r) ? '' : 'Nothing to tear up ahead'; }
      case 'pt_black_bomb': return freeFloor(P.c + 3, P.r) ? '' : 'No room for a bomb there';
      case 'pt_rock_cube': return freeFloor(P.c + 1, P.r) ? '' : 'No room for a block there';
      case 'pt_echo': return lastAtk ? '' : 'No attack to repeat yet';
      case 'pt_second_wind': return hand.some((cp, k) => k !== i && cp && def(cp) && def(cp).type === 'skill') ? '' : 'No other skill to exhaust';
      case 'pt_burning_pact': return hand.some((cp, k) => k !== i && cp && !isCurse(cp)) ? '' : 'No other card to exhaust';
    }
    return '';
  }
  function sideRow() {
    const want = held && held.includes('up') ? [-1] : held && held.includes('down') ? [1] : [-1, 1];
    for (const d of want) if (ownFree(P.c, P.r + d)) return P.r + d;
    return null;
  }

  function begin(i, cp, c) {
    x.cancelFocus(); x.stats.cards++;
    P.rec = T.recovery; P.act = { k: c.anim || 'slash', t0: gt(), card: c };
    hand[i] = null;
    const burns = c.type === 'attack' && has('pt_everything_burns');
    if (burns && attacksLeft() === 0) emit('banner', { text: 'That was your last attack' });
    if (c.type === 'power') { powers.set(c.id, cp); emit('ptPower', { id: c.id }); }
    else if (burns || c.exhaust) exhaust(cp); else x.discard.push(...(cp.parts || [cp]));
    x.nextSel(i);
    stats.played[c.id] = (stats.played[c.id] || 0) + 1;
    emit('card', { card: c, slot: i, anim: c.anim || 'slash' });
  }

  function use(i, cp, c) {
    const why = canUse(c, i);
    if (why) { emit('nope', { slot: i }); emit('banner', { text: why }); return; }
    if (c.id === 'pt_burning_pact') { target = { kind: 'pact', slot: i, cur: hand.findIndex((h, k) => k !== i && h && !isCurse(h)) }; emit('ptTarget', { kind: 'pact' }); return; }
    if (c.id === 'pt_checkmate') { target = { kind: 'mate', slot: i, c: !x.E.dead ? x.E.c : x.efront(), r: !x.E.dead ? x.E.r : 1 }; emit('ptTarget', { kind: 'mate' }); return; }
    if (c.id === 'pt_last_ember') {
      const crit = P.hp / P.max < T.emberCritAt, seq = { ...seqOf(c, cp), crit };
      begin(i, cp, c); fire(seq, false);
      x.playerStop(crit ? T.emberCamMs : T.emberCutinMs, { card: c.id, name: c.n, tier: crit ? 'camera' : 'cutin', crit });
      return;
    }
    if (c.type === 'attack' && (c.anim === 'slash' || c.anim === 'thrust') && (c.shape === 'ahead1' || c.shape === 'ahead2')) x.blinkIn();
    const seq = c.type === 'attack' ? seqOf(c, cp) : null;
    begin(i, cp, c);
    if (seq) {
      if (c.id === 'pt_gatling') P.rec = Math.max(P.rec, seq.lead + (c.hits - 1) * c.gap + 60);
      fire(seq, false); lastAtk = seq;
      if (doubleTap) { const dt = doubleTap; doubleTap = null; emit('ptArm', { k: 'doubleTap', on: false }); at(dt.delay || 400, () => { fire(seq, true); if (dt.repBlock) gain(dt.repBlock); }); }
      return;
    }
    skill(c);
  }
  function skill(c) {
    switch (c.id) {
      case 'pt_brace': gain(c.block); break;
      case 'pt_riposte': ripT = c.ripMs; ripC = c; emit('ptArm', { k: 'riposte', on: true }); break;
      case 'pt_panel_steal': { const ext = ready(RELIC.chain) ? rel(RELIC.chain).ms || 0 : 0; if (x.steal(c.ms + ext) && ext) fireRel(RELIC.chain); break; }
      case 'pt_double_tap': doubleTap = c; emit('ptArm', { k: 'doubleTap', on: true }); break;
      case 'pt_sidestep': { const nr = sideRow(); if (nr == null) break; const from = [P.c, P.r]; x.stepOff(P.c, P.r); emit('cardStep', { from, to: [P.c, nr] }); x.mover.place(P.c, nr); gain(c.block); moved(); break; }
      case 'pt_backflip': { const from = [P.c, P.r]; x.stepOff(P.c, P.r); emit('cardStep', { from, to: [P.c - 1, P.r] }); x.mover.place(P.c - 1, P.r); gain(c.block); x.addNextDraw(c.drawNext); moved(); break; }
      case 'pt_heavy_guard': gain(c.block); lockT = c.lockMs; emit('ptArm', { k: 'lock', on: true }); break;
      case 'pt_grass_seed': { const to = [P.c + 3, P.r]; emit('lob', { card: c, from: [P.c, P.r], to, ms: c.lobMs });
        at(c.lobMs, () => { for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) { const gc = to[0] + dc, gr = to[1] + dr;
          if (!onBoard(gc, gr) || x.isHole(gc, gr)) continue; const g = grassAt(gc, gr); if (g) g.t = c.ms; else grass.push({ c: gc, r: gr, t: c.ms }); }
          emit('ptGrass', { c: to[0], r: to[1] }); }); break; }
      case 'pt_black_bomb': { const to = [P.c + 3, P.r]; emit('lob', { card: c, from: [P.c, P.r], to, ms: c.lobMs }); const b = addProp('bomb', to[0], to[1], c.hp, c.ms, c.lobMs); b.blast = c.blast; break; }
      case 'pt_rock_cube': { const q = addProp('cube', P.c + 1, P.r, c.hp); q.launch = c.launch; q.tick = c.tick; break; }
      case 'pt_second_wind': {
        let n = 0; hand.forEach((cp, k) => { if (cp && def(cp) && def(cp).type === 'skill') { hand[k] = null; exhaust(cp); n++; } });
        if (n) gain(c.block * n); break; }
      case 'pt_echo': {
        const s = lastAtk; if (!s) break;
        marks.push({ kind: 'echo', c: s.c0, r: s.r0, t: c.delay, max: c.delay, id: s.id });
        at(c.delay, () => fire(s, true)); if (c.armBlock) gain(c.armBlock); break; }
    }
  }

  function press(a) {
    if (!target) return false;
    if (a === 'guard' || a === 'dodge') { target = null; emit('ptTarget', { kind: null }); emit('banner', { text: 'Cancelled' }); return true; }
    if (target.kind === 'pact') {
      const opts = hand.map((h, k) => (h && k !== target.slot && !isCurse(h) ? k : -1)).filter(k => k >= 0);
      if (a === 'prev' || a === 'next') { const j = opts.indexOf(target.cur), d = a === 'next' ? 1 : -1; target.cur = opts[(j + d + opts.length) % opts.length]; emit('select'); return true; }
      if (/^s\d$/.test(a)) { const k = +a[1]; if (opts.includes(k)) { target.cur = k; emit('select'); } return true; }
      if (a === 'use') {
        const i = target.slot, cp = hand[i], c = def(cp), victim = hand[target.cur];
        if (!cp || !victim) { target = null; emit('ptTarget', { kind: null }); return true; }
        target = null; emit('ptTarget', { kind: null });
        hand[i] && begin(i, cp, c);
        const k = hand.indexOf(victim); if (k >= 0) hand[k] = null; exhaust(victim);
        gain(c.block); x.addNextDraw(c.drawNext); return true;
      }
      return true;
    }
    if (target.kind === 'mate') {
      if (a === 'use') {
        const i = target.slot, cp = hand[i], c = def(cp), tc = target.c, tr = target.r;
        target = null; emit('ptTarget', { kind: null }); if (!cp) return true;
        begin(i, cp, c);
        const m = { kind: 'mate', c: tc, r: tr, t: c.delay, max: c.delay }; marks.push(m);
        at(c.delay, () => {
          emit('burst', { card: c, tiles: [[tc, tr]] }); emit('ptMate', { c: tc, r: tr });
          if (enemyAt(tc, tr)) hitEnemy(c.mate, { indirect: true, src: 'pt_checkmate' });
          else if (ready(RELIC.heart)) heart(tc, tr);
          const q = propAt(tc, tr); if (q) { q.hp = Math.max(0, q.hp - c.mate); if (q.hp <= 0) removeProp(q, 'broken'); }
          if (P.c === tc && P.r === tr && !P.dead) x.hurtPlayer(c.mate);
        });
        return true;
      }
      return true;
    }
    return false;
  }
  function moveCursor(dirs) {
    if (!target || target.kind !== 'mate') return;
    for (const d of dirs) {
      const nc = target.c + (d === 'right' ? 1 : d === 'left' ? -1 : 0), nr = target.r + (d === 'down' ? 1 : d === 'up' ? -1 : 0);
      if (nc >= x.efront() && nc <= 5 && nr >= 0 && nr <= 2) { target.c = nc; target.r = nr; emit('ptCursor', { c: nc, r: nr }); }
    }
  }

  function cast(i) {
    const cp = draft.hand[i], c = def(cp);
    const draws = c.id === 'pt_seek' || c.draw > 0;
    if (draft.noDraw && draws) { emit('fail'); draft.msg = 'Battle Trance: no more draws this draft'; return; }
    if (draft.sealed && c.id === 'pt_seek') { emit('fail'); draft.msg = 'Sealed Fate: you can\'t search your piles this draft'; return; }
    switch (c.id) {
      case 'pt_quick_study': {
        x.takeOut(i); draft.msg = ''; emit('spell', { id: c.id, at: i });
        const left = draft.hand.filter(Boolean).length; draft.discarding = Math.min(c.discard, left); draft.thenDraw = c.draw;
        if (!draft.discarding) x.finishDiscard(); else draft.msg = `Discard ${draft.discarding}`; break; }
      case 'pt_blood_offering': {
        if (P.hp < c.hpCost + 1) { emit('fail'); draft.msg = `Needs at least ${c.hpCost + 1} HP`; return; }
        if (!x.drawPile().length && !x.discard.length) { emit('fail'); draft.msg = 'Nothing left to draw'; return; }
        draft.hand[i] = null; draft.sel = draft.sel.filter(k => k !== i); emit('spell', { id: c.id, at: i });
        exhaust(cp, 'draft'); x.selfHurt(c.hpCost); x.dealIn(x.drawN(c.draw)); break; }
      case 'pt_seek': {
        const byName = (a, b) => (def(a).n || '').localeCompare(def(b).n || '') || (a.up ? 1 : 0) - (b.up ? 1 : 0);
        const fromDraw = x.drawPile().filter(q => def(q) && !isCurse(q)).sort(byName), fromDiscard = c.seekDiscard ? x.discard.filter(q => def(q) && !isCurse(q)).sort(byName) : [];
        const pile = [...fromDraw, ...fromDiscard];
        if (!pile.length) { emit('fail'); draft.msg = c.seekDiscard ? 'Your draw and discard piles are empty' : 'Your draw pile is empty'; return; }
        picker = { kind: 'seek', src: cp.uid, opts: pile, from: pile.map(q => (fromDiscard.includes(q) ? 'discard' : 'draw')), cur: 0, title: fromDiscard.length ? 'Seek: choose a card, faded ones are from your discard (C to cancel)' : 'Seek: choose a card (C to cancel)' }; draft.msg = picker.title; emit('ptPicker', { on: true }); break; }
      case 'pt_sacrifice': {
        const ok = draft.hand.some((h, k) => h && k !== i && !draft.sel.includes(k));
        if (!ok) { emit('fail'); draft.msg = 'No other card to exhaust'; return; }
        mode = { kind: 'sacrifice', src: cp.uid }; draft.msg = 'Sacrifice: pick a card to exhaust (C to cancel)'; emit('raise'); break; }
      case 'pt_battle_trance': {
        x.takeOut(i); emit('spell', { id: c.id, at: i }); x.dealIn(x.drawN(c.draw)); draft.noDraw = true; draft.msg = 'No more draws this draft'; break; }
      default: x.castSpell(i);
    }
    draft.cur = Math.max(0, draft.hand.findIndex(Boolean));
  }
  function draftPress(a) {
    if (picker) {
      const n = picker.opts.length;
      if (a === 'left' || a === 'prev') { picker.cur = (picker.cur - 1 + n) % n; emit('select'); return true; }
      if (a === 'right' || a === 'next') { picker.cur = (picker.cur + 1) % n; emit('select'); return true; }
      if (a === 'pick' || a === 'use') { choose(picker.opts[picker.cur]); return true; }
      if (/^s\d$/.test(a)) { const k = +a[1]; if (k < n) { picker.cur = k; choose(picker.opts[k]); } return true; }
      if (a === 'combine') { const p = picker; picker = null; draft.msg = ''; emit('ptPicker', { on: false }); if (p.kind === 'headbutt' && p.fill) p.fill(); return true; }
      return true;
    }
    if (mode && mode.kind === 'sacrifice') {
      if (a === 'combine') { mode = null; draft.msg = ''; emit('select', { on: false }); return true; }
      if (a === 'pick' || a === 'use' || /^s\d$/.test(a)) {
        const j = /^s\d$/.test(a) ? +a[1] : draft.cur, src = draft.hand.findIndex(h => h && h.uid === mode.src), cp = draft.hand[j];
        if (!cp || j === src || draft.sel.includes(j)) { emit('fail'); return true; }
        const me = draft.hand[src]; draft.hand[j] = null; draft.hand[src] = null; draft.sel = draft.sel.filter(k => k !== j && k !== src);
        mode = null; draft.msg = ''; emit('spell', { id: 'pt_sacrifice', at: src }); emit('discard', { at: j });
        exhaust(cp, 'draft'); x.dealIn(x.drawN(def(me).draw)); x.discard.push(...(me.parts || [me])); blockQ += def(me).queueBlock || 0;
        draft.cur = Math.max(0, draft.hand.findIndex(Boolean)); return true;
      }
      if (a === 'go') { emit('fail'); return true; }
      return false;
    }
    return false;
  }
  function choose(cp) {
    const p = picker; picker = null; draft.msg = ''; emit('ptPicker', { on: false });
    if (p.kind === 'seek') {
      const pile = x.drawPile(), k = pile.indexOf(cp); if (k >= 0) pile.splice(k, 1); else { const j = x.discard.indexOf(cp); if (j >= 0) x.discard.splice(j, 1); }
      const src = draft.hand.findIndex(h => h && h.uid === p.src);
      if (src >= 0) { const me = draft.hand[src]; draft.hand[src] = null; draft.sel = draft.sel.filter(q => q !== src); emit('spell', { id: 'pt_seek', at: src }); exhaust(me, 'draft'); }
      x.dealIn([cp]); draft.cur = Math.max(0, draft.hand.findIndex(Boolean));
    } else if (p.kind === 'headbutt') {
      const k = x.discard.indexOf(cp); if (k >= 0) { x.discard.splice(k, 1); x.drawPile().push(cp); emit('ptTop', { id: cp.id }); }
      if (p.fill) p.fill();
    }
  }
  function onDraftOpen(fill) {
    relIv.clear();
    draft.noDraw = false; draft.sealed = false; mode = null; picker = null; target = null;
    if (!headbutt) return false;
    const h = headbutt; headbutt = null;
    const opts = x.discard.filter(cp => cp.uid !== h.src && def(cp) && !isCurse(cp));
    if (!opts.length) return false;
    picker = { kind: 'headbutt', opts, cur: 0, fill, title: 'Headbutt: put a card on top of your deck (C to skip)' }; draft.msg = picker.title; emit('ptPicker', { on: true });
    return true;
  }

  function spend(cp, c) { spentC.add(cp.uid); stats.curses[c.id] = (stats.curses[c.id] || 0) + 1; emit('ptCurse', { id: c.id, spent: true }); }
  function onDraw(cp) {
    if (!isCurse(cp) || spentC.has(cp.uid)) return cp;
    if (ready(RELIC.locket)) { fireRel(RELIC.locket); emit('banner', { text: `Ash Locket: ${def(cp).n} burns away` }); exhaust(cp, 'draw'); return false; }
    const c = def(cp);
    if (c.trigger !== 'draw') return cp;
    if (c.loseGold) { const n = Math.max(0, Math.min(c.loseGold, x.gold() - goldLost)); goldLost += n; emit('banner', { text: n ? `Toll: lost ${n} gold` : 'Toll: no gold to take' }); }
    if (c.seal) { draft.sealed = true; emit('banner', { text: 'Sealed Fate: no searching this draft' }); }
    spend(cp, c); return cp;
  }
  function onDraftClose() {
    for (const cp of draft.hand) {
      if (!isCurse(cp) || spentC.has(cp.uid)) continue;
      const c = def(cp); if (c.trigger !== 'close') continue;
      if (c.loseHp) { const n = Math.max(0, Math.min(c.loseHp, Math.ceil(P.hp) - 1)); if (n) { P.hp -= n; x.stats.taken += n; emit('hurt', { dmg: n, curse: true }); onHurt(); } }
      if (c.cutBlock) lead = c.cutBlock;
      if (c.cutDraw) lostDraw += c.cutDraw;
      spend(cp, c);
    }
    if (!closes++ && ready(RELIC.buckle)) { fireRel(RELIC.buckle); blockQ += rel(RELIC.buckle).block || 0; }
  }
  function takeLostDraw() { const n = lostDraw; lostDraw = 0; return n; }

  function moved() { if (!ready(RELIC.ticket)) return; fireRel(RELIC.ticket); gain(rel(RELIC.ticket).block || 0); }
  function onHurt() {
    const r = rel(RELIC.light);
    if (!ready(RELIC.light) || P.dead || P.hp <= 0 || P.hp > P.max * (r.at || .3)) return;
    fireRel(RELIC.light); emit('banner', { text: 'Last Light' });
    if (draft.open || !closes) blockQ += r.block || 0; else gain(r.block || 0);
  }
  function heart(tc, tr) {
    fireRel(RELIC.heart); const dmg = rel(RELIC.heart).dmg || 0;
    const t = [[tc + 1, tr], [tc - 1, tr], [tc, tr - 1], [tc, tr + 1]].filter(([c, r]) => onBoard(c, r) && c >= x.efront());
    emit('burst', { card: { c: '#c9a24a' }, tiles: t }); emit('banner', { text: 'Hourglass Heart' });
    for (const [c, r] of t) {
      if (enemyAt(c, r)) hitEnemy(dmg, { indirect: true, src: RELIC.heart });
      const q = propAt(c, r); if (q) { q.hp = Math.max(0, q.hp - dmg); emit('ptPropHit', { id: q.id, c, r, d: dmg }); if (q.hp <= 0) removeProp(q, 'broken'); }
    }
  }
  function relicView() {
    return [...RL.values()].map(r => {
      const spent = relUsed.has(r.id) || relIv.has(r.id);
      const t = r.id === RELIC.bell && !spent ? `${Math.min(exhaustN, r.count || 3)}/${r.count || 3}` : '';
      return { id: r.id, spent, t };
    });
  }

  function onDeflect() {
    if (ripT <= 0 || x.E.dead) return;
    ripT = 0; stats.ripostes++; emit('ptArm', { k: 'riposte', on: false });
    const c = ripC || C('pt_riposte'); ripC = null; emit('slashFx', { card: c, tiles: [[x.E.c, x.E.r]], kind: 'slash' });
    hitEnemy(c.rip, { indirect: true, posture: c.ripPost, src: 'pt_riposte' });
  }
  function onDefend() { if (gat && !gat.cancel && gt() < gat.until) { gat.cancel = true; stats.volleyCancels++; return true; } return false; }
  function onLand(w) {
    for (const [c, r] of w.tiles) { const q = propAt(c, r); if (q) { q.hp = Math.max(0, q.hp - (w.dmg || 0)); emit('ptPropHit', { id: q.id, c, r, d: w.dmg }); if (q.hp <= 0) removeProp(q, 'broken'); } }
  }
  function onBlockSpend(v) { stats.blockUsed += v; }

  function update(dt, dirPressed) {
    held = x.held();
    if (blockQ > 0) { const v = blockQ; blockQ = 0; gain(v); }
    if (ritesQ > 0) { const n = ritesQ; ritesQ = 0; for (let k = 0; k < n; k++) zap('pt_funeral_rites', pw('pt_funeral_rites').zap); }
    if (ripT > 0) { ripT -= dt; if (ripT <= 0) { ripT = 0; emit('ptArm', { k: 'riposte', on: false }); } }
    if (lockT > 0) { lockT -= dt; if (lockT <= 0) { lockT = 0; emit('ptArm', { k: 'lock', on: false }); } }
    for (const F of x.foes) if (F.guardOff > 0) F.guardOff = Math.max(0, F.guardOff - dt);
    if (target && target.kind === 'mate') moveCursor(dirPressed);
    for (let k = props.length - 1; k >= 0; k--) { const p = props[k]; if (!p.live || p.t === Infinity) continue; p.t -= dt; if (p.t <= 0) removeProp(p, 'fizzle'); }
    for (let k = grass.length - 1; k >= 0; k--) { grass[k].t -= dt; if (grass[k].t <= 0) { const g = grass.splice(k, 1)[0]; emit('ptGrass', { c: g.c, r: g.r, gone: true }); } }
    for (let k = marks.length - 1; k >= 0; k--) { marks[k].t -= dt; if (marks[k].t <= 0) marks.splice(k, 1); }
    const em = has('pt_everything_burns') && attacksLeft() === 0 && !later.some(l => l.pt);
    if (em !== emergencyOn) { emergencyOn = em; emit('ptEmergency', { on: em }); if (em) emit('banner', { text: 'Ember Strike: press use with no card' }); }
  }
  function strike() {
    stats.emergency++;
    P.rec = T.ptStrikeRec; P.act = { k: 'thrust', t0: gt(), card: null }; x.cancelFocus();
    emit('card', { card: { n: 'Ember Strike', c: '#ff8a3a' }, slot: -1, anim: 'thrust' });
    at(x.strike('thrust'), () => { const c = P.c + 1, r = P.r; emit('slashFx', { card: { c: '#ff8a3a' }, tiles: [[c, r]], kind: 'slash' });
      if (!onBoard(c, r) || !hitTile(c, r, T.ptStrikeDmg, { indirect: true, src: 'ember_strike' })) emit('whiff'); });
  }

  return {
    use, cast, press, draftPress, onDraftOpen, onDraw, onDraftClose, takeLostDraw, isCurse, onHurt, onDeflect, onDefend, onLand, onBlockSpend, update, strike, hitTile, addProp,
    propAt, solidAt, grassAt, canUse,
    get emergency() { return emergencyOn; },
    get locked() { return lockT > 0; },
    get targeting() { return target; },
    get picker() { return picker; },
    get mode() { return mode; },
    get powers() { return [...powers.keys()]; },
    get props() { return props; }, get grass() { return grass; }, get marks() { return marks; },
    get exhausted() { return exhaustN; },
    spent: cp => !!(cp && spentC.has(cp.uid)),
    get goldLost() { return goldLost; },
    get lead() { return lead; },
    get relics() { return relicView(); },
    get armed() { return { riposte: ripT, doubleTap: !!doubleTap, lock: lockT }; },
    get lastAttack() { return lastAtk ? lastAtk.id : null; },
    stats,
  };
}
