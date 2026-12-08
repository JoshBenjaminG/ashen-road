// Checks every enemy attack against Battle Network 6 movement: can a player who reacts in time step out of it?
// usage: node tools/enemy/fairness.js
// A step's hitbox switches 50 ms after the press and a full step takes 218 ms, so escaping in n steps takes
// REACT + 50 + (n-1)*218 ms from the moment the telegraph appears. "margin" is the wind-up minus that.
// An attack with no dodge margin is fine if it can be deflected or guarded; one that can't be is UNFAIR (exit 1).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
global.window = global; global.CONTENT = {};
require(path.join(ROOT, 'js/content/enemies.js'));
const eng = fs.readFileSync(path.join(ROOT, 'js/engine.js'), 'utf8');
const m = /const REVENANT=(\{[\s\S]*?\}\]\}\});\n/.exec(eng);
const ASSET = { rev: {} };
const REV = m ? eval('(' + m[1].replace(/;$/, '') + ')') : null;
const DEF = eval('(' + /const DEF=(\{.*?\});/.exec(eng)[1] + ')');
const REACT = 250, OUT = DEF.moveOut, STEP = DEF.moveOut + DEF.moveIn + DEF.moveEnd;

const inb = ([c, r]) => c >= 0 && c < 3 && r >= 0 && r < 3;
function tilesFor(a, pc, pr, er) {
  const p = a.pattern || 'target';
  switch (p) {
    case 'target': case 'blink': return [[pc, pr]];
    case 'enemyRow': return [[0, er], [1, er], [2, er]];
    case 'playerRow': return [[0, pr], [1, pr], [2, pr]];
    case 'playerCol': return [[pc, 0], [pc, 1], [pc, 2]];
    case 'cross': return [[pc, pr], [pc - 1, pr], [pc + 1, pr], [pc, pr - 1], [pc, pr + 1]].filter(inb);
    case 'around': { const t = []; for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) t.push([pc + dc, pr + dr]); return t.filter(inb) }
    case 'col0': case 'col1': case 'col2': { const c = +p[3]; return [[c, 0], [c, 1], [c, 2]] }
    case 'front': return [[2, 0], [2, 1], [2, 2]];
  }
  return [[pc, pr]];   // random n: the target tile is always in it; the rest is luck
}
function stepsOut(set, pc, pr) {
  const key = (c, r) => c + ',' + r, hit = new Set(set.map(([c, r]) => key(c, r)));
  if (!hit.has(key(pc, pr))) return 0;
  const seen = new Set([key(pc, pr)]); let fr = [[pc, pr]];
  for (let d = 1; d < 9; d++) {
    const nx = [];
    for (const [c, r] of fr) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const q = [c + dc, r + dr]; if (!inb(q) || seen.has(key(...q))) continue;
      if (!hit.has(key(...q))) return d; seen.add(key(...q)); nx.push(q);
    }
    fr = nx;
  }
  return Infinity;
}
function worst(a, windup) {
  let min = Infinity;
  for (let pc = 0; pc < 3; pc++) for (let pr = 0; pr < 3; pr++) {
    if (a.pattern === 'wave') { const t = windup + (2 - pc) * (a.travel || 220); min = Math.min(min, t - (REACT + OUT)); continue }
    const er = a.seek || a.pattern === 'enemyRow' ? pr : 1;
    const n = stepsOut(tilesFor(a, pc, pr, er), pc, pr);
    min = Math.min(min, n === Infinity ? -Infinity : windup - (REACT + OUT + (n - 1) * STEP));
  }
  return min;
}
const rows = []; let bad = 0;
function check(e, a, label, rep) {
  const windup = rep ? Math.max(420, Math.round(a.windup * .6)) : a.windup;
  const mg = worst(a, windup), answer = [a.parryable !== false && 'deflect', a.guard !== false && 'guard', 'dodge roll'].filter(Boolean);
  let st = mg >= 0 ? 'step out' : (a.parryable !== false || a.guard !== false) ? 'deflect/guard' : 'roll only';
  if (mg < -150 && a.parryable === false && a.guard === false) { st = 'UNFAIR'; bad++ }
  rows.push([e.id, label, a.pattern, windup, a.dmg, mg === -Infinity ? 'none' : Math.round(mg), st, answer.join('/')]);
}
for (const e of [...Object.values(CONTENT.enemies || {}), REV].filter(Boolean)) {
  for (const a of [...(e.attacks || []), ...((e.phase2 || {}).attacks || [])]) {
    check(e, a, a.name); if (a.repeat) check(e, a, a.name + ' (follow-up x' + a.repeat.n + ')', 1);
    let t = a.then; while (t) { check(e, t, '  then ' + (t.pattern || 'target')); t = t.then }
  }
}
const W = [14, 34, 10, 6, 4, 7, 14];
console.log(['enemy', 'attack', 'pattern', 'windup', 'dmg', 'margin', 'answer'].map((h, i) => h.padEnd(W[i])).join(' '));
for (const r of rows) console.log(r.slice(0, 7).map((v, i) => String(v).padEnd(W[i])).join(' '));
console.log(`\nreaction ${REACT} ms, hitbox switch ${OUT} ms, step ${STEP} ms. margin = wind-up minus the time to step out from the worst panel.`);
console.log(bad ? `UNFAIR: ${bad}` : 'fair: every attack can be stepped out of, deflected, guarded or rolled through');
process.exit(bad ? 1 : 0);
