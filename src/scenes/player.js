/* Plays a cutscene over the stage, in the manner of The World Ends with You: letterbox bars, the game dimmed behind,
   character cutouts that slide in from the sides, and comic speech bubbles whose words type out. Confirm (or a click)
   finishes the words, then moves on; Esc or Back skips the rest of the scene. Directions (>> wait, shake, flash, sfx,
   enter, exit, dim, bars, flag) run as they come. The cutouts are Kit's sprite frames, recoloured per character and
   outlined, until a character has art (CAST[id].art[expression]).
   play(scene, cast, { from, onEnd, onFlag }) · input(action) · update(dt) · stop() · active · state() */
import { T } from '../tuning.js';
import { recolour } from '../render/sprite.js';
import { POSES, NARRATOR, whoOf, tagOf } from './script.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const SLOT = { left: [21, 37], right: [79, 63], center: [50, 50] };   // where cutouts stand (% across): first, then second on a side
const MOVE_MS = 280;

export function createPlayer({ stageEl, sheet, variants = {}, sfx = {} }) {
  const root = document.createElement('div'); root.className = 'cut'; root.hidden = true;
  root.innerHTML = '<div class="cut-dim"></div><div class="cut-cast"></div><div class="cut-bars"><i></i><i></i></div><div class="cut-talk"></div><div class="cut-flash"></div><div class="cut-skip">Esc · skip</div>';
  stageEl.append(root);
  const castEl = root.querySelector('.cut-cast'), talkEl = root.querySelector('.cut-talk'), flashEl = root.querySelector('.cut-flash');
  root.addEventListener('click', e => { e.stopPropagation(); input('confirm'); });
  root.addEventListener('contextmenu', e => e.preventDefault());

  // ---- cutouts: a frame of Kit's sheet, recoloured, with a dark and a light outline, four times over -----------------------
  const sheets = {}, cuts = {};
  function cutout(look, pose) {
    const key = look + '/' + pose; if (cuts[key]) return cuts[key];
    const shadow = look === 'shadow', v = variants[look];
    const src = sheets[look] || (sheets[look] = recolour(sheet, v ? v.swap : null));
    const an = sheet.meta.anims[pose] || sheet.meta.anims.idle, f = sheet.meta.frames[an.cells[Math.min(an.cells.length - 1, 1)] ?? an.cells[0]];
    const P = 3, w = f.w + P * 2, h = f.h + P * 2, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.drawImage(src, f.x, f.y, f.w, f.h, P, P, f.w, f.h);
    const img = g.getImageData(0, 0, w, h), d = img.data, a = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3]);
    const ring = (test, rgb) => { const mark = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!a(x, y) && test(x, y)) mark.push(y * w + x);
      for (const k of mark) { d[k * 4] = rgb[0]; d[k * 4 + 1] = rgb[1]; d[k * 4 + 2] = rgb[2]; d[k * 4 + 3] = 255; } };
    if (shadow) for (let k = 0; k < d.length; k += 4) if (d[k + 3]) { d[k] = 18; d[k + 1] = 14; d[k + 2] = 20; }
    const near = (x, y) => a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1);
    ring(near, shadow ? [122, 58, 28] : [11, 9, 14]);
    ring(near, shadow ? [40, 22, 16] : [244, 239, 228]);
    g.putImageData(img, 0, 0);
    const k = 4, out = document.createElement('canvas'); out.width = w * k; out.height = h * k;
    const o = out.getContext('2d'); o.imageSmoothingEnabled = false; o.drawImage(c, 0, 0, w * k, h * k);
    return (cuts[key] = out.toDataURL());
  }
  const srcFor = (c, expr) => { const e = expr || 'neutral';
    if (c.art && c.art[e]) return c.art[e];
    if (c.art && !c.poses?.[e] && !POSES[e] && c.art.neutral) return c.art.neutral;
    return cutout(c.look || 'kit', (c.poses && c.poses[e]) || POSES[e] || 'idle'); };

  // ---- state --------------------------------------------------------------------------------------------------------
  let sc = null, cast = {}, i = -1, opts = {}, typing = null, waitT = 0, waiting = false, ending = 0, onStage = {}, speaker = null, blipN = 0, closed = false;
  const who = name => whoOf(name, cast) || name;
  function place() {                                   // stand everyone on their side, in the order they came on
    const bySide = { left: [], right: [], center: [] };
    for (const [id, s] of Object.entries(onStage)) if (!s.leaving) bySide[s.side].push(id);
    for (const [side, ids] of Object.entries(bySide)) ids.forEach((id, k) => { const s = onStage[id], x = SLOT[side][Math.min(k, 1)];
      s.el.style.setProperty('--x', x + '%'); s.el.style.zIndex = 10 - k; s.el.classList.toggle('flip', side === 'right' || (side === 'center' && !!cast[id] && cast[id].side === 'right')); });
  }
  function enter(id, side, expr, how = 'slide', instant = false) {
    const c = cast[id] || { n: tagOf(id), look: 'shadow' };
    side = side || (onStage[id] && onStage[id].side) || c.side || 'right';
    let s = onStage[id];
    if (!s) {
      const el = document.createElement('div'); el.className = 'co'; el.dataset.who = id; el.innerHTML = '<img alt="">';
      castEl.append(el); s = onStage[id] = { el, side, expr: null };
      el.classList.add('from-' + (side === 'center' ? 'below' : side), 'in-' + (instant ? 'cut' : how));
      if (!instant) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on'))); else el.classList.add('on');
    }
    if (s.side !== side) { s.el.classList.remove('from-left', 'from-right', 'from-below'); s.el.classList.add('from-' + (side === 'center' ? 'below' : side)); }
    s.side = side;
    const e = expr || s.expr || 'neutral';
    if (e !== s.expr) {                                // a new face hops; the same picture under another name doesn't
      const img = s.el.querySelector('img'), src = srcFor(c, e), changed = img.getAttribute('src') !== src; img.src = src;
      if (changed && s.expr && !instant) { s.el.classList.remove('hop'); void s.el.offsetWidth; s.el.classList.add('hop'); } s.expr = e; }
    place();
  }
  function exit(id) {
    const ids = id === 'all' ? Object.keys(onStage) : [id];
    for (const k of ids) { const s = onStage[k]; if (!s) continue; s.leaving = true; s.el.classList.remove('on'); setTimeout(() => s.el.remove(), MOVE_MS + 60); delete onStage[k]; }
    place();
  }
  function setSpeaker(id) {
    speaker = id;
    for (const [k, s] of Object.entries(onStage)) s.el.classList.toggle('dim', !!id && k !== id);
  }
  const setDim = v => root.style.setProperty('--dim', String(Math.max(0, Math.min(1, v))));
  const setBars = on => root.classList.toggle('bars', !!on);

  // ---- bubbles --------------------------------------------------------------------------------------------------------
  function bubble(b) {
    talkEl.querySelectorAll('.bub, .cap').forEach(x => x.remove());   // the last line goes at once, so two bubbles never overlap
    const el = document.createElement('div'), text = String(b.text || '');
    if (b.k === 'narrate') { el.className = 'cap'; el.innerHTML = '<p></p>'; }
    else {
      const c = cast[b.who] || {}, s = onStage[b.who], side = s ? s.side : 'center';
      el.className = `bub ${b.style || 'say'} at-${side}`;
      el.style.setProperty('--c', c.color || '#a39a8c');
      if (s && side !== 'center') { const x = parseFloat(s.el.style.getPropertyValue('--x')) || 50; el.style.setProperty(side === 'left' ? '--l' : '--r', (side === 'left' ? x + 7 : 100 - x + 7) + '%'); }
      el.innerHTML = `<b class="nm">${esc(c.n || tagOf(b.who, cast))}</b><p></p>`;
    }
    talkEl.append(el);
    typing = { el: el.querySelector('p'), text, n: 0, t: 0, done: false, voice: (cast[b.who] || {}).voice || (b.k === 'narrate' ? 0 : 560) };
    drawText();
  }
  function drawText() {
    const y = typing, shown = y.text.slice(0, y.n), rest = y.text.slice(y.n);
    y.el.innerHTML = `<span>${esc(shown).replace(/\n/g, '<br>')}</span><span class="rest">${esc(rest).replace(/\n/g, '<br>')}</span>${y.done ? '<i class="more"></i>' : ''}`;
  }
  function finishText() { if (!typing || typing.done) return; typing.n = typing.text.length; typing.done = true; drawText(); }

  // ---- the beats --------------------------------------------------------------------------------------------------------
  function stage(b, instant) {                         // a beat's effect on who stands where, without words or waiting
    if (b.k === 'line') enter(b.who, b.side, b.expr, b.enter || 'slide', instant);
    if (b.k !== 'do') return;
    const a = b.args || [];
    if (b.cmd === 'enter') enter(who(a[0]), a[1], a[2], a[3] || 'slide', instant);
    if (b.cmd === 'exit') exit(a[0] === 'all' ? 'all' : who(a[0]));
    if (b.cmd === 'dim') setDim(+a[0]);
    if (b.cmd === 'bars') setBars(a[0] !== 'off');
    if (b.cmd === 'flag' || b.cmd === 'unflag') opts.onFlag && opts.onFlag(a[0], b.cmd === 'flag');
  }
  function next() {
    waiting = false; waitT = 0;
    for (;;) {
      i++;
      if (!sc || i >= sc.beats.length) return end();
      const b = sc.beats[i];
      if (b.k === 'line' || b.k === 'narrate') {
        if (b.k === 'line') { stage(b); setSpeaker(b.who); if (b.style === 'shout') shake(1); } else setSpeaker(null);
        bubble(b); waiting = true; return;
      }
      stage(b);
      const a = b.args || [];
      if (b.cmd === 'wait') { waitT = Math.max(0, +a[0] || 0); return; }
      if (b.cmd === 'shake') shake(+a[0] || 1);
      if (b.cmd === 'flash') flash(a[0]);
      if (b.cmd === 'sfx' && sfx[a[0]]) sfx[a[0]]();
      if (b.cmd === 'enter' || b.cmd === 'exit') { waitT = MOVE_MS; return; }
    }
  }
  function shake(n) {
    stageEl.style.setProperty('--amp', Math.max(1, Math.min(3, n)) + 'px');
    stageEl.classList.remove('shk'); void stageEl.offsetWidth; stageEl.classList.add('shk');
    clearTimeout(shake.t); shake.t = setTimeout(() => stageEl.classList.remove('shk'), 450);
  }
  function flash(col) {
    flashEl.style.background = /^#[0-9a-f]{3,8}$/i.test(col || '') ? col : '#fff3dc';
    flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go');
  }
  function end() {
    if (ending || !sc) return;
    ending = MOVE_MS + 40; waiting = false; typing = null;
    talkEl.querySelectorAll('.bub, .cap').forEach(x => x.classList.add('gone'));
    for (const s of Object.values(onStage)) s.el.classList.remove('on');
    root.classList.remove('bars', 'on');
  }
  function close() {
    const cb = opts.onEnd; sc = null; ending = 0; closed = true; root.hidden = true; castEl.innerHTML = ''; talkEl.innerHTML = ''; onStage = {};
    stageEl.classList.remove('in-scene'); document.body.classList.remove('in-scene');
    if (cb) cb();
  }

  function play(scene, castIn, o = {}) {
    if (sc) close();
    sc = scene; cast = castIn || {}; opts = o; i = -1; typing = null; waiting = false; waitT = 0; ending = 0; onStage = {}; speaker = null;
    castEl.innerHTML = ''; talkEl.innerHTML = '';
    root.hidden = false; setDim(T.sceneDim ?? .45); setBars(true);
    stageEl.classList.add('in-scene'); document.body.classList.add('in-scene');
    requestAnimationFrame(() => root.classList.add('on'));
    const from = Math.max(0, Math.min(sc.beats.length, o.from | 0));
    for (let k = 0; k < from; k++) stage(sc.beats[k], true);   // starting partway: everyone already where they'd be
    i = from - 1; next();
  }
  function input(a) {
    if (!sc || ending) return;
    if (a === 'esc' || a === 'back' || a === 'pause') {         // skip: the flags the rest of the scene sets are still set
      for (let k = i + 1; k < sc.beats.length; k++) { const b = sc.beats[k]; if (b.k === 'do' && (b.cmd === 'flag' || b.cmd === 'unflag')) stage(b, true); }
      return end();
    }
    if (a !== 'confirm') return;
    if (typing && !typing.done) return finishText();
    if (waitT > 0) { waitT = 0; return next(); }
    if (waiting) next();
  }
  function update(dt) {
    if (!sc) return;
    if (ending) { ending -= dt; if (ending <= 0) close(); return; }
    if (waitT > 0) { waitT -= dt; if (waitT <= 0) next(); return; }
    const y = typing; if (!y || y.done) return;
    y.t += dt;
    const per = 1000 / Math.max(1, T.sceneCps || 48);
    let moved = false;
    while (!y.done && y.t >= per) {
      const ch = y.text[y.n]; y.n++; y.t -= per; moved = true;
      if ('.!?…'.includes(ch) && y.text[y.n] !== '.' ) y.t -= per * 5; else if (ch === ',' || ch === ';' || ch === '—') y.t -= per * 2.5;
      if (y.voice && T.sceneBlips && /\S/.test(ch) && blipN++ % 2 === 0) sfx.talk && sfx.talk(y.voice);
      if (y.n >= y.text.length) y.done = true;
    }
    if (moved) drawText();
  }
  return {
    play, input, update, stop: () => { if (sc) close(); }, portrait: (c, expr) => srcFor(c || {}, expr),
    get active() { return !!sc; },
    /* true once just after a scene closes: keys pressed as it faded out are dropped, not passed to the game */
    takeClosed() { const c = closed; closed = false; return c; },
    get scene() { return sc; },
    state: () => (sc ? { id: sc.id, beat: i, typing: !!(typing && !typing.done), waiting, onStage: Object.keys(onStage), speaker, ending: ending > 0 } : null),
  };
}
