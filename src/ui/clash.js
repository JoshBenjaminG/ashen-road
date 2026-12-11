/* The fight's opening clash, after Pokemon Platinum's trainer intros: the screen dims, a band sweeps across, and Kit and
   her opponent come in large from either side. Both attack, or one attacks and the other guards (at random, or as
   Tuning says); they meet in the middle, freeze in a flash and a spark for a moment, and the fight starts.
   The fighters are frames of Kit's sheet (the enemy recoloured and facing left), outlined and scaled up with hard
   pixels. The fight holds still while it plays; any confirm or Esc skips it. Tuning -> Fight intro has its numbers.
   createClash({ stageEl, sheet, variants, sfx }) -> { play(enemyId, { stage, onEnd }), update(realDt), skip(), active } */
import { T } from '../tuning.js';
import { recolour } from '../render/sprite.js';

const CW = 120, CH = 62, AX = 60, AY = 58;           // every frame is drawn into this box, its anchor (the feet) at AX, AY
const BAND = { neon: ['#24103a', '#ff3aa8', '#3ad6ff'], japan: ['#3a1410', '#e0782a', '#f0c850'], castle: ['#141c2e', '#9fb4d8', '#e8eef6'], ashroad: ['#2a1a14', '#e0bf62', '#ff8a2a'] };
const MODES = ['both', 'kit', 'foe'];               // who attacks: both, Kit (the enemy guards), the enemy (Kit guards)

export function createClash({ stageEl, sheet, variants = {}, sfx = {} }) {
  const root = document.createElement('div'); root.className = 'clash'; root.hidden = true;
  root.innerHTML = '<div class="clash-dim"></div><div class="clash-band"><i></i></div><img class="clash-f kit" alt=""><img class="clash-f foe" alt=""><div class="clash-spark"></div><div class="clash-flash"></div>';
  stageEl.append(root);
  const kitEl = root.querySelector('.kit'), foeEl = root.querySelector('.foe'), bandEl = root.querySelector('.clash-band'), sparkEl = root.querySelector('.clash-spark'), flashEl = root.querySelector('.clash-flash');

  // ---- frames: a cell of the sheet in its look, outlined (dark, then light), feet on the box's anchor -------------------
  const sheets = {}, cache = {};
  function frame(look, cell, flip) {
    const key = look + '/' + cell + '/' + flip; if (cache[key]) return cache[key];
    const src = sheets[look] || (sheets[look] = recolour(sheet, look === 'kit' ? null : (variants[look] || {}).swap));
    const f = sheet.meta.frames[cell], c = document.createElement('canvas'); c.width = CW; c.height = CH;
    const g = c.getContext('2d'), ax = flip ? f.w - f.ax : f.ax;
    g.save(); if (flip) { g.translate(CW, 0); g.scale(-1, 1); }
    g.drawImage(src, f.x, f.y, f.w, f.h, flip ? CW - (AX - ax) - f.w : AX - ax, AY - f.ay, f.w, f.h); g.restore();
    const img = g.getImageData(0, 0, CW, CH), d = img.data, a = (x, y) => (x < 0 || y < 0 || x >= CW || y >= CH ? 0 : d[(y * CW + x) * 4 + 3]);
    const ring = rgb => { const m = []; for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) m.push(y * CW + x);
      for (const k of m) { d[k * 4] = rgb[0]; d[k * 4 + 1] = rgb[1]; d[k * 4 + 2] = rgb[2]; d[k * 4 + 3] = 255; } };
    ring([11, 9, 14]); ring([244, 239, 228]); g.putImageData(img, 0, 0);
    return (cache[key] = c.toDataURL());
  }
  const anims = sheet.meta.anims;
  const cells = name => (anims[name] || anims.idle).cells;

  // ---- the play ------------------------------------------------------------------------------------------------------------
  let on = null;                                     // { t, plan, ... } while playing
  function play(enemyId, { stage = 'ashroad', onEnd } = {}) {
    const m = T.clashMode | 0, mode = m >= 1 && m <= 3 ? MODES[m - 1] : MODES[Math.random() * 3 | 0];
    const move = () => (Math.random() < .5 ? 'kick' : 'palm');
    const big = (variants[enemyId] || {}).scale > 1;
    on = { t: 0, mode, enemyId, onEnd, hit: false, done: false, kitMove: move(), foeMove: move(), big };
    const [b0, b1, b2] = BAND[stage] || BAND.ashroad;
    root.style.setProperty('--b0', b0); root.style.setProperty('--b1', b1); root.style.setProperty('--b2', b2);
    root.style.setProperty('--size', T.clashSize + 'cqh'); root.style.setProperty('--dim', String(T.clashDim));
    root.classList.remove('on', 'hit', 'out'); sparkEl.className = 'clash-spark'; root.hidden = false;
    stageEl.classList.add('in-clash');
    pose(0); void root.offsetWidth;
  }
  /* where each fighter stands (% across) and which frame it shows, t ms in (at clashSpeed 1) */
  const ENTER = 240, READY = 420, LUNGE = 220;
  function pose(t) {
    const o = on, hit = READY + LUNGE, attack = who => o.mode === 'both' || o.mode === who;
    const place = (el, who) => {
      const side = who === 'kit' ? -1 : 1, start = 50 + side * 28, meet = 50 + side * (o.mode === 'both' ? 13 : 10.5);   // where they meet: a kick's reach apart (two kicks, or a kick and a guard)
      let x = start, cell;
      const seq = cells(attack(who) ? (who === 'kit' ? o.kitMove : o.foeMove) : 'guard'), strike = Math.min(4, seq.length - 1);
      if (t < ENTER) { const u = t / ENTER; x = 50 + side * (28 + 40 * (1 - u) * (1 - u)); cell = cells('step')[(t / 70 | 0) % cells('step').length]; }
      else if (t < READY) { cell = attack(who) ? seq[0] : cells('guard')[0]; }
      else if (t < hit) { const u = (t - READY) / LUNGE; x = attack(who) || o.mode === 'both' ? start + (meet - start) * (u * u) : start + (meet - start) * u; cell = attack(who) ? seq[Math.min(strike, Math.floor(u * (strike + 1)))] : cells('guard')[0]; }
      else { x = meet; cell = attack(who) ? seq[strike] : cells('guard')[0]; }
      el.style.setProperty('--x', x + '%');
      const src = frame(who === 'kit' ? 'kit' : o.enemyId, cell, who !== 'kit'); if (el.getAttribute('src') !== src) el.src = src;
    };
    place(kitEl, 'kit'); place(foeEl, 'foe');
    foeEl.classList.toggle('big', o.big);
  }
  function update(dt) {
    const o = on; if (!o) return;
    o.t += dt * Math.max(.2, T.clashSpeed);
    // the band's streaks: racing by, then slowing to a drift at the collision (eased over a quarter second)
    const fast = 1 / .45, slow = fast * Math.max(0, T.clashBandSlow), k = o.hit ? Math.min(1, (o.since || 0) / 250) : 0;
    o.bp = ((o.bp || 0) + dt / 1000 * (fast + (slow - fast) * (1 - (1 - k) * (1 - k)))) % 1;
    root.style.setProperty('--bp', o.bp.toFixed(4));
    const hitAt = READY + LUNGE, out = hitAt + T.clashFreeze * Math.max(.2, T.clashSpeed), end = out + 300;
    if (o.t > 30) root.classList.add('on');
    if (o.t < hitAt) pose(o.t);
    else if (!o.hit) {                                 // contact: the frame freezes in a flash and a spark
      o.hit = true; pose(hitAt); root.classList.add('hit');
      sparkEl.className = T.clashSpark ? 'clash-spark go ' + o.mode : 'clash-spark';   // the blue starburst at contact: off for now (clashSpark)
      flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go');
      if (o.mode === 'both') { sfx.crit && sfx.crit(); } else { sfx.deflect && sfx.deflect(); }
    }
    if (o.hit) {                                       // from the collision to the end: the shake, fading out
      o.since = (o.since || 0) + dt; o.jit = (o.jit || 0) - dt;
      if (o.jit <= 0) { o.jit = 35; const a = shakeNow() * 1.4;
        root.style.setProperty('--sx', ((Math.random() - .5) * 2 * a).toFixed(2) + 'cqh'); root.style.setProperty('--sy', ((Math.random() - .5) * 2 * a).toFixed(2) + 'cqh'); }
    }
    if (o.t >= out && !root.classList.contains('out')) root.classList.add('out');
    if (o.t >= end) finish();
  }
  /* the shake: full at the collision, fading away (eased) to nothing as the intro ends */
  const span = () => T.clashFreeze * Math.max(.2, T.clashSpeed) + 300;
  const shakeNow = () => { if (!on || !on.hit) return 0; const u = Math.min(1, Math.max(0, (on.t - (READY + LUNGE)) / span()));
    return Math.max(0, T.clashShake) * .55 * (1 - u) * (1 - u); };
  function finish() {
    const cb = on && on.onEnd; on = null; root.hidden = true; root.style.setProperty('--sx', '0px'); root.style.setProperty('--sy', '0px'); root.classList.remove('on', 'hit', 'out'); stageEl.classList.remove('in-clash');
    if (cb) cb();
  }
  return {
    play, update,
    skip() { if (on) finish(); },
    get active() { return !!on; },
    /* how hard the camera should shake now (0 before the contact) */
    get shake() { return shakeNow(); },
    state: () => on && { t: on.t, mode: on.mode, hit: on.hit },
  };
}
