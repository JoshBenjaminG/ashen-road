
const KEY = 'ashenHD.attackLab.v1';
const DEFAULTS = {
  type: 'instant', preset: 'custom', tiles: [[1, 1]], row: 'player', travel: 220,
  windup: 700, hits: 1, gap: 300, dmg: 30, recovery: 400, range: 'melee', fx: 'slash',
  parryable: true, guard: true, seek: false, leave: 'none', leaveMs: 4000,
  dim: false, dimMs: 900,
  loop: false, loopMs: 1200, own: false, bseq: 'A', bloop: false,
};
const PRESETS = [
  ['custom', 'The tiles below'], ['target', "Kit's tile"], ['playerRow', "Kit's row"], ['playerCol', "Kit's column"],
  ['enemyRow', "The enemy's row"], ['cross', 'A cross on Kit'], ['around', 'Kit and the 8 around her'], ['checker', 'Checkerboard'],
  ['random3', '3 random tiles'], ['random4', '4 random tiles'], ['col0', 'Back column'], ['col1', 'Middle column'], ['col2', 'Front column'],
];

export function createAttackLab({ el, sfx = {} }) {
  let s = { ...DEFAULTS };
  try { s = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  let since = 0, note = '', bdef = null, bplay = false, bwant = false, stopWant = false, phaseNo = 1;
  const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  function lanes(q) {
    const out = [];
    for (const b of q.beats) {
      if (b.step) { out.push({ kind: 'step', at: b.at, name: { front: 'Step: front', frontRow: "Step: Kit's row", home: 'Step: home' }[b.step] || 'Step' }); continue; }
      if (b.stance) { out.push({ kind: 'stance', at: b.at || 0, end: (b.at || 0) + b.stance, name: 'Still Water' }); continue; }
      const mv = (bdef.attacks || []).find(a => a.id === b.move) || {};
      const danger = mv.parryable === false && mv.guard === false;
      out.push({ kind: 'hit', at: b.tell, end: Math.max(...b.hits), hits: b.hits, name: mv.name || b.move, lock: b.lock || mv.lock || 'tile', danger, guardable: mv.guard !== false, dmg: mv.dmg });
    }
    if (q.enter) out.unshift({ kind: 'step', at: 0, name: { front: 'Enters: front', frontRow: "Enters: Kit's row", home: 'Enters: home' }[q.enter] || 'Enters' });
    return out;
  }
  function timeline() {
    const q = bdef.seqs[s.bseq]; if (!q) return '';
    const L = lanes(q), ph = (bdef.phases || [])[phaseNo - 1] || {}, cut = (ph.recCut || {})[s.bseq] || 0;
    const last = Math.max(0, ...L.map(l => l.end ?? l.at)), rec = Math.max(0, q.rec - cut), span = last + rec || 1, pc = ms => (100 * ms / span).toFixed(2) + '%';
    const LOCK = { row: "Kit's row", col: "Kit's column", tile: "Kit's tile", tileV: 'Kit\'s tile and above and below', front2: 'two front panels', row0: 'top row', row1: 'middle row', row2: 'bottom row', cross: 'cross on Kit' };
    const rows = L.map(l => {
      if (l.kind === 'step') return `<div class="al-lane"><span class="al-lname">${esc(l.name)}</span><div class="al-track"><i class="al-step" style="left:${pc(l.at)}" title="${l.at} ms"></i></div></div>`;
      if (l.kind === 'stance') return `<div class="al-lane"><span class="al-lname">${esc(l.name)}</span><div class="al-track"><i class="al-bar al-stance" style="left:${pc(l.at)};width:${pc(l.end - l.at)}" title="Stance ${l.at}–${l.end} ms, counter: ${esc((q.counter || {}).move || '')}"></i></div></div>`;
      const cls = l.danger ? ' al-danger' : l.guardable ? '' : ' al-noguard';
      return `<div class="al-lane"><span class="al-lname" title="${esc(LOCK[l.lock] || l.lock)}, ${l.dmg} damage${l.danger ? ', step out only' : ''}">${esc(l.name)}</span><div class="al-track"><i class="al-bar${cls}" style="left:${pc(l.at)};width:${pc(Math.max(1, l.end - l.at))}" title="Tell at ${l.at} ms"></i>${l.hits.map(h => `<i class="al-hitmark" style="left:${pc(h)}" title="Hit at ${h} ms"></i>`).join('')}</div></div>`;
    }).join('');
    return `<div class="al-tl" data-span="${span}">${rows}<div class="al-lane"><span class="al-lname">Recovery</span><div class="al-track"><i class="al-bar al-rec" style="left:${pc(last)};width:${pc(rec)}" title="${rec} ms${cut ? ` (${q.rec} less ${cut} in phase ${phaseNo})` : ''}"></i></div></div><i class="al-head" hidden></i></div>
      <p class="al-sub">${last + rec} ms in all: last hit at ${last} ms, then ${rec} ms of recovery. Orange can be guarded or deflected; red and white must be stepped out of.</p>`;
  }
  function bossPart() {
    if (!bdef) return '';
    const ids = Object.keys(bdef.seqs);
    if (!ids.includes(s.bseq)) s.bseq = ids[0];
    const inPhase = id => (bdef.phases || []).findIndex(p => (p.open || []).includes(id) || (p.bag || []).includes(id)) + 1;
    return `<div class="al-boss"><h4>${esc(bdef.name)}: sequences</h4>
      ${sel('bseq', 'Sequence', ids.map(id => [id, `${id} · ${bdef.seqs[id].name || id}${inPhase(id) > 1 ? ` · P${inPhase(id)}` : ''}`]), 'Pick one of the boss\'s sequences to see its beats and play it.')}
      ${timeline()}
      <div class="al-btns"><button type="button" data-a="bplay" class="go">${bplay ? 'Playing…' : 'Play sequence'}</button><button type="button" data-a="bstop">Stop</button></div>
      ${tog('bloop', 'Play it again after its recovery')}</div>`;
  }

  function attack() {
    const a = { id: 'lab_attack', name: 'Lab attack', w: 1, windup: s.windup, dmg: s.dmg, parryable: s.parryable, kind: 'physical', range: s.range, fx: s.fx, recovery: s.recovery };
    if (s.type === 'wave') { a.pattern = 'wave'; a.travel = s.travel; if (s.row === 'player') a.row = 'player'; }
    else if (s.type === 'blink') a.pattern = 'blink';
    else if (s.preset === 'custom') a.tiles = s.tiles.map(t => [...t]);
    else a.pattern = s.preset;
    if (!s.guard) a.guard = false;
    if (s.seek) a.seek = true;
    if (s.hits > 1) a.repeat = { n: s.hits - 1, gap: s.gap };
    if (s.leave !== 'none') a.leave = s.leave === 'crack' ? { k: 'crack' } : { k: s.leave, ms: s.leaveMs };
    if (s.dim) { a.dim = true; a.dimMs = s.dimMs; }
    return a;
  }

  const num = (k, label, min, max, step, unit, hint) => `<label class="al-row" title="${hint || ''}"><span>${label}</span>
    <input type="number" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}"><em>${unit || ''}</em></label>`;
  const sel = (k, label, opts, hint) => `<label class="al-row" title="${hint || ''}"><span>${label}</span><select data-k="${k}">${opts.map(([v, t]) => `<option value="${v}"${String(s[k] === true ? '1' : s[k] === false ? '' : s[k]) === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const tog = (k, label, hint) => `<label class="al-row al-tog" title="${hint || ''}"><span>${label}</span><input type="checkbox" data-k="${k}"${s[k] ? ' checked' : ''}></label>`;
  const on = (c, r) => s.tiles.some(([x, y]) => x === c && y === r);

  function draw() {
    const inst = s.type === 'instant', custom = inst && s.preset === 'custom';
    el.innerHTML = `<h3>Attack Lab</h3>${bossPart()}
      <p class="al-sub">Build an attack and the enemy does it. Kit's side: back column on the left, front on the right.</p>
      ${sel('dim', 'Attack', [['', 'Normal'], ['1', 'Dim: the screen dims and time stops']], 'Dim: before it winds up, the world dims and time stops while the enemy plays its attack (Battle Network). Then the telegraph and the hit go on as usual.')}
      ${s.dim ? num('dimMs', 'Dim for', 100, 4000, 50, 'ms', 'How long the screen stays dim, time stopped.') : ''}
      ${sel('type', 'Kind', [['instant', 'Instant'], ['wave', 'Wave'], ['blink', 'Blink']], 'Instant: the tiles light, then it lands on all of them. Wave: runs down a row, panel by panel. Blink: telegraphs Kit\'s tile, jumps in front of it and strikes, then jumps home.')}
      ${inst ? sel('preset', 'Tiles', PRESETS) : ''}
      ${custom ? `<div class="al-grid" role="group" aria-label="Kit's tiles">${[0, 1, 2].map(r => [0, 1, 2].map(c => `<button type="button" class="al-cell${on(c, r) ? ' on' : ''}" data-c="${c}" data-r="${r}" aria-pressed="${on(c, r)}" title="Column ${c}, row ${r}"></button>`).join('')).join('')}</div>` : ''}
      ${s.type === 'wave' ? sel('row', 'Row', [['player', "Kit's row"], ['enemy', "The enemy's row"]]) + num('travel', 'Travel', 40, 1000, 10, 'ms a panel', 'How long the wave takes to move one panel.') : ''}
      ${num('windup', 'Wind-up', 100, 4000, 10, 'ms', 'How long the tiles are telegraphed before it lands.')}
      ${num('hits', 'Hits', 1, 10, 1, '', 'How many times it lands. After the first, each repeat is telegraphed for 60% of the wind-up (at least 420 ms).')}
      ${s.hits > 1 ? num('gap', 'Between hits', 0, 3000, 10, 'ms', 'From one hit landing to the next being telegraphed.') : ''}
      ${num('dmg', 'Damage', 0, 500, 1, '', 'Before the enemy damage multiplier (Tuning: enemyDmg).')}
      ${num('recovery', 'Recovery', 0, 3000, 10, 'ms', 'How long the enemy stays committed after it lands.')}
      ${sel('range', 'Range', [['melee', 'Melee'], ['ranged', 'Ranged']], 'A guarded melee hit gives Kit a short blockstun; a ranged one a long one.')}
      ${sel('fx', 'Look', [['slash', 'Slash'], ['thrust', 'Thrust'], ['flame', 'Flame'], ['shock', 'Shock']])}
      ${tog('parryable', 'Can be deflected')}${tog('guard', 'Guarding helps')}${tog('seek', "Steps into Kit's row first")}
      ${sel('leave', 'Leaves', [['none', 'Nothing'], ['crack', 'Cracked panels'], ['hole', 'Holes'], ['fire', 'Fire']])}
      ${s.leave === 'hole' || s.leave === 'fire' ? num('leaveMs', 'For', 500, 20000, 250, 'ms') : ''}
      <div class="al-btns"><button type="button" data-a="fire" class="go">Attack now</button><button type="button" data-a="copy">Copy as data</button><button type="button" data-a="reset">Reset</button></div>
      ${tog('loop', 'Keep attacking')}${s.loop ? num('loopMs', 'Every', 200, 10000, 50, 'ms', 'From the end of one attack to the start of the next.') : ''}
      ${tog('own', 'Enemy uses its own attacks too')}
      <p class="al-note" aria-live="polite">${note}</p>`;
  }
  draw();

  el.addEventListener('change', e => {
    const k = e.target.dataset.k; if (!k) return;
    let v = e.target.type === 'checkbox' ? e.target.checked : e.target.type === 'number' ? +e.target.value : e.target.value;
    if (k === 'dim') v = v === '1';
    s[k] = v; if (k === 'hits') s.hits = Math.max(1, Math.round(v)); note = ''; save(); draw();
  });
  el.addEventListener('click', e => {
    const cell = e.target.closest('.al-cell');
    if (cell) { const c = +cell.dataset.c, r = +cell.dataset.r;
      s.tiles = on(c, r) ? s.tiles.filter(([x, y]) => !(x === c && y === r)) : [...s.tiles, [c, r]]; save(); draw(); sfx.select?.(); return; }
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'fire') want = true;
    if (a === 'bplay') { bwant = true; return; }
    if (a === 'bstop') { bwant = false; stopWant = true; return; }
    if (a === 'reset') { s = { ...DEFAULTS }; note = ''; save(); draw(); }
    if (a === 'copy') {
      const txt = JSON.stringify(attack(), null, 2);
      (navigator.clipboard?.writeText(txt) || Promise.reject()).then(() => { note = 'Copied. Paste it into an enemy\'s attacks in content/enemies.js (give it its own id and name).'; draw(); },
        () => { note = ''; draw(); const t = document.createElement('textarea'); t.className = 'al-copy'; t.value = txt; t.readOnly = true; el.append(t); t.select(); });
    }
  });

  let want = false;
  return {
    get isOpen() { return !el.hidden; },
    open() { el.hidden = false; }, close() { el.hidden = true; want = false; },
    toggle() { el.hidden = !el.hidden; if (el.hidden) want = false; },
    attack,
    update(fight, dt) {
      if (!fight) return;
      const labOn = !el.hidden, d = fight.E && fight.E.def && fight.E.def.seqs ? fight.E.def : null;
      if (d !== bdef) { bdef = d; bplay = bwant = false; draw(); }
      fight.ai = !labOn || s.own;
      if (!labOn) { if (bplay) { bplay = false; fight.bossRelease(true); } return; }
      if (bdef && fight.boss) {
        const B = fight.boss, head = el.querySelector('.al-head'), tl = el.querySelector('.al-tl');
        if (B.band !== phaseNo) { phaseNo = B.band; draw(); }
        if (stopWant) { stopWant = false; if (bplay) { bplay = false; fight.bossRelease(true); fight.ai = s.own; draw(); } }
        if (bwant && fight.bossPlay(s.bseq, s.bloop)) { bwant = false; bplay = true; draw(); }
        if (bplay) {
          fight.ai = true;
          if (!B.seq && !s.bloop) { bplay = false; fight.bossRelease(false); fight.ai = s.own; draw(); }
        }
        if (head && tl) { const on = bplay && B.seq === s.bseq; head.hidden = !on; if (on) head.style.left = `calc(var(--lw) + (100% - var(--lw)) * ${Math.min(1, B.t / +tl.dataset.span)})`; }
      }
      if (fight.busy) { since = 0; return; }
      since += dt;
      if (want || (s.loop && since >= s.loopMs)) { if (fight.attack(attack())) { want = false; since = 0; } }
    },
  };
}
