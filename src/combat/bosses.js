import { T } from '../tuning.js';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function createBoss(x) {
  const D = x.def, moves = Object.fromEntries((D.attacks || []).map(a => [a.id, a])), phases = D.phases || [{ at: 1, open: [], bag: Object.keys(D.seqs) }];
  const s = { band: 0, queue: [...(phases[0].open || [])], bag: [], last: null, recent: [], seq: null, wait: D.firstWait ?? 600, count: 0, sinceClean: 0, stance: null, log: null };

  const speed = () => Math.max(.2, T.bossSeqSpeed || 1);
  const forcedBand = () => Math.min(phases.length, Math.max(0, T.bossPhase | 0)) - 1;
  const bandFor = frac => { let b = 0; phases.forEach((p, i) => { if (frac <= p.at) b = i; }); return b; };

  function refill() {
    const bag = [...(phases[s.band].bag || [])];
    for (let i = bag.length - 1; i > 0; i--) { const j = x.rand() * (i + 1) | 0; [bag[i], bag[j]] = [bag[j], bag[i]]; }
    if (bag.length > 1 && bag[0] === s.last) bag.push(bag.shift());
    s.bag = bag;
  }
  function allowed(id) {
    const q = D.seqs[id] || {};
    if (q.noRepeat && s.last === id) return false;
    if (q.maxIn && s.recent.slice(-(q.maxIn[1] - 1)).filter(r => r === id).length >= q.maxIn[0]) return false;
    return true;
  }
  function nextId() {
    if (s.only && D.seqs[s.only]) return s.only;
    const f = T.bossSeq | 0; if (f > 0 && D.seqs[LETTERS[f - 1]]) return LETTERS[f - 1];
    if (s.queue.length) return s.queue.shift();
    for (let k = 0; k < 8; k++) {
      if (!s.bag.length) refill();
      const i = s.bag.findIndex(id => id !== s.last && allowed(id));
      if (i >= 0) return s.bag.splice(i, 1)[0];
      if (s.bag.length) { const id = s.bag.shift(); if (allowed(id)) return id; }
    }
    return Object.keys(D.seqs)[0];
  }

  function lockTiles(lock) {
    const P = x.P, F = x.front(), pc = P.c, pr = P.r, inb = ([c, r]) => c >= 0 && c <= F && r >= 0 && r < 3;
    const line = r => Array.from({ length: F + 1 }, (_, c) => [c, r]), col = c => [[c, 0], [c, 1], [c, 2]];
    switch (lock) {
      case 'row': return line(pr);
      case 'col': return col(pc);
      case 'tile': return [[pc, pr]];
      case 'tileV': return [[pc, pr - 1], [pc, pr], [pc, pr + 1]].filter(inb);
      case 'front2': return [[F, pr], [F - 1, pr]].filter(inb);
      case 'row0': return line(0);
      case 'row1': return line(1);
      case 'row2': return line(2);
      case 'cross': return [...line(pr), [pc, 0], [pc, 1], [pc, 2]].filter(([c, r], i, a) => a.findIndex(([c2, r2]) => c2 === c && r2 === r) === i);
    }
    return [[pc, pr]];
  }

  function frontTile(preferRow) {
    const E = x.E, c = x.efront(), rows = [preferRow, preferRow - 1, preferRow + 1, preferRow - 2, preferRow + 2].filter(r => r >= 0 && r <= 2);
    if (E.c === c && rows[0] === E.r) return null;
    for (const r of rows) if (x.free(c, r)) return [c, r];
    return null;
  }
  function stepToward(tc, tr) {
    const E = x.E; if (E.c === tc && E.r === tr) return null;
    const opts = [[E.c + Math.sign(tc - E.c), E.r], [E.c, E.r + Math.sign(tr - E.r)]].filter(([c, r]) => (c !== E.c || r !== E.r) && x.free(c, r));
    return opts[0] || null;
  }
  function moveFor(kind) {
    const E = x.E, P = x.P;
    if (kind === 'frontRow') return frontTile(P.r);
    if (kind === 'front') return frontTile(E.r);
    if (kind === 'home') { const [hc, hr] = D.start || [4, 1]; return stepToward(Math.max(hc, x.efront()), hr); }
    return null;
  }

  function begin(id) {
    const q = D.seqs[id], v = speed(), evs = [];
    for (const b of q.beats) {
      if (b.step) { evs.push({ at: b.at / v, kind: 'step', step: b.step }); continue; }
      if (b.stance) { evs.push({ at: (b.at || 0) / v, kind: 'stance', ms: b.stance / v }); continue; }
      evs.push({ at: b.tell / v, kind: 'tell', beat: b });
    }
    evs.sort((a, b) => a.at - b.at);
    const lastHit = Math.max(0, ...q.beats.filter(b => b.hits).flatMap(b => b.hits)) / v;
    s.seq = { id, t: 0, evs, end: lastHit, rec: q.rec };
    s.log = { seq: id, name: q.name || id, phase: s.band + 1, beat: '' };
    if (q.enter) { const to = moveFor(q.enter); if (to) x.move(to[0], to[1]); }
    x.emit('bossSeq', { id, name: q.name || id, phase: s.band + 1 });
  }
  function tell(b) {
    const mv = moves[b.move]; if (!mv) return;
    const tiles = lockTiles(b.lock || mv.lock || 'tile'), v = speed(), at = [x.P.c, x.P.r];
    for (const h of b.hits) x.warn(mv, tiles, Math.max(60, (h - b.tell) / v), at);
    s.log.beat = mv.name;
  }
  function finish(recOverride) {
    const id = s.seq.id, cut = (phases[s.band].recCut || {})[id] || 0;
    let rec = Math.max(0, (recOverride ?? s.seq.rec) - cut) * (T.bossRecScale ?? 1);
    if (rec >= 1300) s.sinceClean = 0; else if (++s.sinceClean >= 3) { rec = Math.max(rec, 1300 * (T.bossRecScale ?? 1)); s.sinceClean = 0; }
    s.last = id; s.recent.push(id); if (s.recent.length > 6) s.recent.shift();
    s.seq = null; s.stance = null; x.E.stance = 0; s.wait = rec; s.count++;
  }
  function cancel() {
    s.seq = null; s.stance = null; x.E.stance = 0;
  }

  function tick(dt) {
    const E = x.E;
    if (E.dead || x.P.dead) return;
    if (E.broken > 0) { if (s.seq) cancel(); s.wait = Math.max(s.wait, D.afterBreak ?? 500); return; }
    const fb = forcedBand(), want = fb >= 0 ? fb : bandFor(E.hp / E.max);
    if (s.seq) {
      s.seq.t += dt;
      for (const ev of s.seq.evs) {
        if (ev.done || ev.at > s.seq.t) continue;
        ev.done = true;
        if (ev.kind === 'tell') tell(ev.beat);
        else if (ev.kind === 'step') { const to = moveFor(ev.step); if (to) x.move(to[0], to[1]); }
        else if (ev.kind === 'stance') { s.stance = { left: ev.ms }; E.stance = 1; x.emit('stance'); s.log.beat = 'Still Water'; }
      }
      if (s.stance) {
        if (s.stance.countered) { if (s.seq.t >= s.seq.end && !x.mine()) finish(D.seqs[s.seq.id].recHit ?? 1000); }
        else { s.stance.left -= dt; if (s.stance.left <= 0) finish(D.seqs[s.seq.id].rec); }
        return;
      }
      if (s.seq.t >= s.seq.end && s.seq.evs.every(e => e.done) && !x.mine()) finish();
      return;
    }
    if (s.pause) return;
    if (s.wait > 0) { s.wait -= dt; return; }
    if (want > s.band) {
      for (let b = s.band + 1; b <= want; b++) s.queue.push(...(phases[b].open || []));
      s.band = want; s.bag = []; E.p2 = true;
      x.emit('phase2'); s.wait = 700; return;
    }
    begin(nextId());
  }

  function onStanceHit(breaker) {
    if (!s.stance || s.stance.countered) return false;
    if (breaker) { s.stance = null; x.E.stance = 0; x.emit('stanceBreak'); finish(D.seqs[s.seq.id].rec); return false; }
    s.stance.countered = true; x.E.stance = 0;
    const q = D.seqs[s.seq.id], c = q.counter, v = speed();
    tell({ move: c.move, tell: 0, hits: [c.ms], lock: c.lock || 'row' });
    s.seq.end = s.seq.t + c.ms / v;
    x.emit('counter');
    return true;
  }

  function play(id, keep) {
    if (!D.seqs[id] || x.E.dead) return false;
    cancel(); s.wait = 0; s.only = keep ? id : null; s.pause = !keep; begin(id); return true;
  }
  function release(stop) { if (stop) cancel(); s.only = null; s.pause = false; }

  return {
    tick, onStanceHit, cancel, play, release,
    get state() { return { band: s.band + 1, seq: s.seq && s.seq.id, t: s.seq ? s.seq.t * speed() : 0, wait: s.wait, stance: !!s.stance, log: s.log }; },
  };
}
