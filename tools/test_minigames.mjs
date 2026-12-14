globalThis.localStorage = { getItem: () => null, setItem() {} };
const { createFight } = await import('../src/combat/fight.js');
const { CARDS } = await import('../content/cards.js');
const { ENEMIES } = await import('../content/enemies.js');
const { MINIGAMES } = await import('../content/minigames.js');
const { T } = await import('../src/tuning.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const STEP = 1000 / 60;
const tick = (f, ms, dirs = [], held = null) => { for (let t = 0; t < ms && !f.over; t += STEP) f.update(STEP, dirs, held); };
const make = (enemy, mini, rand = Math.random) => createFight({ cards: CARDS, fusions: [], deck: [], enemyDef: ENEMIES[enemy], hp: 200, maxHp: 200, flaskCap: 0, rand, mini });
T.turnBanner = 0; T.enemyAtk = 1; T.enemyMove = 1;

ok(MINIGAMES.length === 3 && MINIGAMES.every(g => !g.enemy || ENEMIES[g.enemy]), 'three minigames, each with a known enemy or none');
{
  const f = make('mini_archer', { kind: 'archer', lane: true, ammo: 30, noAttack: true });
  ok(!f.draft.open, 'a minigame opens with no draft');
  ok([0, 2].every(r => [0, 1, 2, 3, 4, 5].every(c => f.isHole(c, r))) && [0, 1, 2, 3, 4, 5].every(c => !f.isHole(c, 1)), 'Archer Defense: only the middle row is standing');
  tick(f, 300, ['up']); tick(f, 300);
  ok(f.P.r === 1, 'Kit cannot leave the lane');
  f.press('kick'); f.press('use'); f.press('focus'); f.press('s0'); tick(f, 400);
  ok(f.stats.kicks === 0 && f.stats.cards === 0 && f.focus < 0, 'no kick, no cards, no Focus');
  f.P.hp = f.P.max = 1e6;
  tick(f, 120000);
  ok(f.over && f.over.won && f.mini.ammo === 0, `the archer runs out of its 30 arrows and Kit wins (${f.mini.ammo} left)`);
  ok(f.stats.taken > 0, `Kit standing still takes the arrows (${f.stats.taken})`);
}
{
  const f = make('mini_archer', { kind: 'archer', lane: true, ammo: 30, noAttack: true });
  f.P.hp = f.P.max = 1e6; let tries = 0;
  while (!f.over && tries < 60) {
    while (!f.warns.length && !f.over) f.update(STEP);
    const w = f.warns[0]; if (!w) break;
    const left = w.dur - w.t - 80; for (let t = 0; t < left; t += STEP) f.update(STEP);
    f.press('guard'); for (let t = 0; t < 120; t += STEP) f.update(STEP); f.release('guard'); for (let t = 0; t < 200; t += STEP) f.update(STEP); tries++;
  }
  ok(f.stats.parries >= 10 && f.E.post === 0 && !f.E.broken, `the archer's posture never breaks (${f.stats.parries} deflects, posture ${f.E.post})`);
}
{
  const f = make('mini_cannons', { kind: 'cannons', ammo: 40, noAttack: true });
  f.P.hp = f.P.max = 1e6; let most = 0;
  for (let t = 0; t < 120000 && !f.over; t += STEP) { f.update(STEP); most = Math.max(most, f.warns.length); }
  ok(f.over && f.over.won && f.mini.ammo === 0, 'the cannons spend their 40 shots and Kit wins');
  ok(most >= 2, `cannon shots overlap (up to ${most} telegraphs at once)`);
}
{
  const f = make('mini_archer', { kind: 'archer', lane: true, ammo: 30, noAttack: true });
  tick(f, 180000);
  ok(f.over && !f.over.won && f.P.dead, 'Kit can still fall in a minigame');
}
{
  const runMs = 3000, f = make('conscript', { kind: 'protector', pup: { hp: 100, runMs }, noAttack: true }, () => .5);
  const p = f.mini.pup;
  ok(p.c === 2 && p.r === 1 && p.hp === 100, 'the pup starts in the front column');
  T.enemyAtk = 0;
  tick(f, runMs + 50);
  ok(p.c === 1, 'the pup runs back a column');
  tick(f, runMs * 2 + 50);
  ok(f.over && f.over.won && p.gone, 'the pup runs off the back and Kit wins');
}
{
  T.enemyAtk = 1; const was = T.miniPupAim; T.miniPupAim = 1;
  const f = make('conscript', { kind: 'protector', pup: { hp: 100, runMs: 60000 }, noAttack: true });
  f.P.hp = f.P.max = 1e6;
  tick(f, 60000);
  ok(f.over && !f.over.won && f.mini.pup.hp === 0 && !f.P.dead, 'attacks on the pup wear it down, and the minigame is lost when it falls');
  const g = make('conscript', { kind: 'protector', pup: { hp: 100, runMs: 60000 }, noAttack: true });
  g.P.hp = g.P.max = 1e6; const pp = g.mini.pup;
  const steps = [];
  if (pp.r < g.P.r) steps.push('up'); if (pp.r > g.P.r) steps.push('down');
  for (let k = g.P.c; k < pp.c; k++) steps.push('right');
  for (const d of steps) { tick(g, 30, [d]); tick(g, 300); }
  ok(g.P.c === pp.c && g.P.r === pp.r, 'Kit can stand on the pup');
  const hp0 = g.P.hp; T.enemyMove = 0; tick(g, 20000);
  ok(pp.hp === 100 && g.P.hp < hp0, `standing on the pup, Kit takes the hits for it (pup ${pp.hp}, Kit took ${hp0 - g.P.hp})`);
  T.miniPupAim = was; T.enemyMove = 1;
}
{
  T.enemyAtk = 0;
  const f = make('conscript', { kind: 'protector', pup: { hp: 100, runMs: 60000 }, noAttack: true }, () => .5), p = f.mini.pup;
  f.breakPanel(p.c, p.r, 5000); tick(f, 50);
  ok(p.c === 2 && p.r !== 1 && !f.isHole(p.c, p.r) && p.hp === 100, `a hole under the pup: it hops to a safe panel in its column (${p.c},${p.r})`);
  for (let r = 0; r < 3; r++) f.breakPanel(2, r, 5000); tick(f, 50);
  ok(p.c === 1 && !f.isHole(p.c, p.r), `its whole column gone: it hops to the next column (${p.c},${p.r})`);
  const g = make('conscript', { kind: 'protector', pup: { hp: 100, runMs: 1000 }, noAttack: true }, () => .5), q = g.mini.pup;
  tick(g, 30, ['up']); tick(g, 300); g.breakPanel(1, q.r, 5000); tick(g, 800);
  ok(q.c === 1 && q.r !== 1 && !g.isHole(q.c, q.r), `running back onto a hole, it hops clear (${q.c},${q.r})`);
  T.enemyAtk = 1;
}
console.log(fails ? `${fails} minigame check(s) failed` : 'minigames ok');
process.exit(fails ? 1 : 0);
