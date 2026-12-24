import * as THREE from 'three';
import { W, H } from '../render/pipeline.js';
import { tileX, tileZ, fwd, VIEW } from '../combat/grid.js';
import { WILD, codeLabel } from '../combat/codes.js';
import { T } from '../tuning.js';
import { gsap } from 'gsap';
import { cardSfx } from '../audio.js';
import { UI_ICONS, RELIC_ICONS } from '../../content/icons.js';
import { RELICS } from '../../content/cards.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

export function tagHTML(cp) {
  if (!cp) return '';
  if (!cp.code || cp.code === WILD) return '<b class="tag wild" title="Wild code: goes with any">*</b>';
  return `<b class="tag" title="Code ${codeLabel(cp.code)}">${codeLabel(cp.code)}</b>`;
}
export function cardHTML(cp, c, icons) {
  if (!c) return '<div class="card empty"></div>';
  const big = c.big != null ? c.big : c.unplayable ? '—' : c.dmg ? `${c.dmg}${c.hits > 1 ? '×' + c.hits : ''}` : c.heal ? `+${c.heal}` : c.guard ? `${Math.round(c.guard * 100)}%` : c.block ? String(c.block) : c.step ? (c.step > 0 ? '→' : '←') : c.draw || c.drawSword ? `+${c.draw || c.drawSword}` : '✦';
  const icon = icons[cp.id] ? `<img src="${icons[cp.id]}" alt="" draggable="false">` : '';
  return `<div class="card r-${esc(c.rarity || 'common')}${cp.up ? ' up' : ''}${cp.parts ? ' fused' : ''}${c.signature ? ' sig' : ''}" style="--c:${esc(c.c || '#e0bf62')}">
    ${tagHTML(cp)}${c.type ? `<i class="ty ty-${esc(c.type)}" title="${esc(c.type[0].toUpperCase() + c.type.slice(1))}"></i>` : ''}<div class="ic">${icon}</div><div class="nm">${esc(c.n)}${cp.up ? '+' : ''}</div>
    <div class="big">${esc(big)}</div></div>`;
}

export function createHud({ stageEl, handEl, canvas, pipe, rig, icons, sheet }) {
  const root = el('div', 'hud'); stageEl.append(root); root.style.setProperty('--spent', `url("${UI_ICONS.curse_spent}")`);
  root.innerHTML = `
    <div class="hud-kit"><div class="port"><canvas></canvas></div>
      <div class="kbars"><div class="kin"><div class="khp"><b></b><i></i><span></span></div><div class="kfoc" title="Focus: hold the Focus button once it fills"><i></i></div></div></div>
      <div class="flasks"></div><div class="kblock" hidden title="Block: soaks HP damage until the next draft"><img src="assets/ui/block.svg" alt=""><span></span></div><div class="kpow" hidden></div></div>
    <div class="ptprompt" hidden></div>
    <div class="hud-foe"><div class="fbar"><div class="fin"><b></b><i></i><em class="p2mark"></em><span></span></div></div><div class="who"></div></div>
    <div class="post kit"><i></i></div><div class="post foe"><i></i></div>
    <div class="over-card"></div>
    <div class="card-name"></div>
    <div class="nums"></div>
    <div class="banner"></div>
    <div class="turn"><b></b><span></span></div>
    <div class="draft" hidden>
      <div class="ddeck"><i></i><i></i><i></i></div>
      <div class="dcards"></div>
      <div class="dmsg"></div>
      <div class="dfoot"><button type="button" class="dgo">Fight</button></div>
    </div>`;
  const $ = s => root.querySelector(s);
  const hp = $('.khp i'), hpGhost = $('.khp b'), hpT = $('.khp span'), fl = $('.flasks'), foc = $('.kfoc i'), focBox = $('.kfoc'), kitBox = $('.hud-kit'), kbars = $('.kbars');
  const kin = $('.kin'), khp = $('.khp'), kblk = $('.kblock'), kblkN = $('.kblock span'), kpow = $('.kpow'), dmsg = $('.dmsg'), ptPrompt = $('.ptprompt');
  let lastPow = '', lastPrompt = '';
  let ghost = 1, ghostWait = 0;
  const ehp = $('.fin i'), eGhost = $('.fin b'), ehpT = $('.fin span'), ename = $('.hud-foe .who'), p2m = $('.p2mark'), fbar = $('.fbar'), fin = $('.fin'), foeBox = $('.hud-foe');
  let eghost = 1, eghostWait = 0, eLast = null;
  const postK = $('.post.kit'), postF = $('.post.foe'), postF2 = postF.cloneNode(true), overCard = $('.over-card'), nums = $('.nums'), banner = $('.banner'), cardName = $('.card-name');
  const TILE = 18, FACE = TILE - 4, tiles = {};
  function shrink(img) {
    const s = document.createElement('canvas'); s.width = img.width; s.height = img.height; const sg = s.getContext('2d'); sg.drawImage(img, 0, 0);
    const src = sg.getImageData(0, 0, s.width, s.height).data, out = document.createElement('canvas'); out.width = out.height = FACE;
    const og = out.getContext('2d'), o = og.createImageData(FACE, FACE), k = s.width / FACE;
    for (let y = 0; y < FACE; y++) for (let x = 0; x < FACE; x++) {
      const tally = new Map(); let clear = 0;
      for (let v = Math.floor(y * k); v < Math.ceil((y + 1) * k); v++) for (let u = Math.floor(x * k); u < Math.ceil((x + 1) * k); u++) {
        const i = (v * s.width + u) * 4; if (src[i + 3] < 128) { clear++; continue; } const c = (src[i] << 16) | (src[i + 1] << 8) | src[i + 2]; tally.set(c, (tally.get(c) || 0) + 1); }
      let best = -1, n = 0; for (const [c, m] of tally) if (m > n) { n = m; best = c; }
      const j = (y * FACE + x) * 4; if (best < 0 || clear > n * 1.6) continue;
      o.data[j] = best >> 16; o.data[j + 1] = (best >> 8) & 255; o.data[j + 2] = best & 255; o.data[j + 3] = 255;
    }
    og.putImageData(o, 0, 0); return out;
  }
  function tileSrc(id) {
    if (tiles[id] !== undefined) return tiles[id];
    tiles[id] = null; const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = TILE; const g = c.getContext('2d');
      g.fillStyle = '#0c0c12'; g.fillRect(0, 0, TILE, TILE);
      g.fillStyle = '#9aa0b0'; g.fillRect(1, 1, TILE - 2, TILE - 2);
      g.fillStyle = '#e4e8f0'; g.fillRect(1, 1, TILE - 2, 1); g.fillRect(1, 1, 1, TILE - 2);
      g.fillStyle = '#5a5e6c'; g.fillRect(1, TILE - 2, TILE - 2, 1); g.fillRect(TILE - 2, 1, 1, TILE - 2);
      g.fillStyle = '#1c2028'; g.fillRect(2, 2, TILE - 4, TILE - 4);
      g.drawImage(shrink(img), 2, 2);
      tiles[id] = c.toDataURL(); lastHand = ''; };
    img.src = icons[id] || ''; return null;
  }
  const turn = $('.turn'), draftEl = $('.draft'), dcards = $('.dcards');
  handEl.innerHTML = Array.from({ length: 5 }, (_, i) => `<button type="button" class="slot" data-i="${i}" aria-label="Card slot ${i + 1}"></button>`).join('');
  const slots = [...handEl.children];
  let press = () => {};
  slots.forEach((b, i) => { b.addEventListener('click', () => press('s' + i)); b.addEventListener('contextmenu', e => { e.preventDefault(); press('__info' + i); }); });
  const dgo = $('.dgo');
  dgo.addEventListener('click', () => { draftGo(false); press('go'); });
  let goFocus = false;
  function draftGo(v) { goFocus = !!v; dgo.classList.toggle('cur', goFocus); draftEl.classList.toggle('go-focus', goFocus); }
  dcards.addEventListener('contextmenu', e => { const c = e.target.closest('[data-i]'); if (!c) return; e.preventDefault(); press('__dinfo' + c.dataset.i); });
  dcards.addEventListener('mouseover', e => { const c = e.target.closest('[data-i]'); if (!c) return; if (goFocus) draftGo(false); press('__cur' + c.dataset.i); });
  dcards.addEventListener('click', e => { const c = e.target.closest('[data-i]'); if (!c) return; const i = +c.dataset.i; if (draftEl.classList.contains('picking')) { press('s' + i); return; } press('__cur' + i); press(e.shiftKey ? 'combine' : 'pick'); });

  const v = new THREE.Vector3();
  function toStage(x, y, z) {
    v.set(x, y, z).project(rig.camera);
    const r = canvas.getBoundingClientRect(), s = r.width / canvas.width, vw = pipe.view;
    return [(vw.x + (v.x * .5 + .5) * vw.w) * s, (canvas.height - vw.y - vw.h + (-v.y * .5 + .5) * vw.h) * s, vw.w * s / W];
  }
  const place = (e, x, y) => { e.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`; };

  function num(x, y, z, text, cls) {
    const [sx, sy] = toStage(x, y, z), n = el('div', 'num ' + (cls || ''), esc(text));
    n.style.left = sx + 'px'; n.style.top = sy + 'px'; nums.append(n); setTimeout(() => n.remove(), 750);
  }
  let bannerT = 0;
  function say(text, big) { banner.textContent = text; banner.className = 'banner on' + (big ? ' big' : ''); bannerT = big ? 2000 : 1100; }

  let lastHand = '', lastDraft = '', lastFl = '';
  const PW = 24, PH = 11, port = $('.port'), pc = port.firstChild, pg = pc.getContext('2d');
  let faceAt = {}, pixAt = {}, EYES = [], skinOf = null;
  const hexRGB = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
  function reskin() {
    if (!sheet || skinOf === sheet.img) return; skinOf = sheet.img; faceAt = {}; pixAt = {}; portKey = '';
    EYES = [sheet.meta.palette.eye, sheet.meta.palette.glint].filter(Boolean).map(hexRGB);
  }
  function pix(cell) {
    if (pixAt[cell]) return pixAt[cell];
    const fr = sheet.meta.frames[cell], s = document.createElement('canvas'); s.width = fr.w; s.height = fr.h;
    const g = s.getContext('2d'); g.drawImage(sheet.img, fr.x, fr.y, fr.w, fr.h, 0, 0, fr.w, fr.h);
    return (pixAt[cell] = { w: fr.w, h: fr.h, d: g.getImageData(0, 0, fr.w, fr.h).data });
  }
  function headMatch(cell) {
    const ref = sheet.meta.anims.idle.cells[0], rf = faceOf(ref); if (!rf.eyes) return null;
    const A = pix(ref), B = pix(cell), fx = Math.round(rf.x), fy = Math.round(rf.y);
    const px = (P, x, y) => (x < 0 || y < 0 || x >= P.w || y >= P.h ? -1 : (y * P.w + x) * 4);
    let best = Infinity, bx = 0, by = 0;
    for (let ty = 0; ty < Math.min(B.h, 26); ty++) for (let tx = 0; tx < B.w; tx++) {
      let cost = 0;
      for (let dy = -8; dy <= 4 && cost < best; dy++) for (let dx = -8; dx <= 7; dx++) {
        const i = px(A, fx + dx, fy + dy), j = px(B, tx + dx, ty + dy), a = i >= 0 && A.d[i + 3] > 0, b = j >= 0 && B.d[j + 3] > 0;
        if (a && b) { const r = A.d[i] - B.d[j], g = A.d[i + 1] - B.d[j + 1], u = A.d[i + 2] - B.d[j + 2]; cost += (r * r + g * g + u * u) / 65025; }
        else if (a !== b) cost += 3;
      }
      if (cost < best) { best = cost; bx = tx; by = ty; }
    }
    return { x: bx, y: by };
  }
  function faceOf(cell) {
    if (faceAt[cell]) return faceAt[cell];
    const fr = sheet.meta.frames[cell], R = Math.min(fr.h, 18), s = document.createElement('canvas'); s.width = fr.w; s.height = R;
    const g = s.getContext('2d'); g.drawImage(sheet.img, fr.x, fr.y, fr.w, R, 0, 0, fr.w, R);
    const d = g.getImageData(0, 0, fr.w, R).data, at = (x, y) => (y * fr.w + x) * 4;
    let top = -1, sum = 0, n = 0, ex = 0, ey = 0, en = 0;
    for (let y = 0; y < R; y++) for (let x = 0; x < fr.w; x++) { const p = at(x, y); if (!d[p + 3]) continue; if (top < 0) top = y;
      if (EYES.some(c => c[0] === d[p] && c[1] === d[p + 1] && c[2] === d[p + 2])) { ex += x; ey += y; en++; } }
    for (let y = top + 2; y < Math.min(R, top + 8); y++) { let lo = -1, hi = -1; for (let x = 0; x < fr.w; x++) if (d[at(x, y) + 3]) { if (lo < 0) lo = x; hi = x; } if (lo >= 0) { sum += (lo + hi) / 2; n++; } }
    const hx = n ? sum / n : fr.ax;
    if (en) return (faceAt[cell] = { x: (hx + ex / en) / 2, y: ey / en, eyes: true });
    faceAt[cell] = { x: hx, y: top + 8 };
    return (faceAt[cell] = headMatch(cell) || faceAt[cell]);
  }
  pc.width = PW; pc.height = PH;
  let portHit = 1e9, portFlashT = 1e9, portClock = 0, portK = 0, portKey = '';
  function portHurt() { portHit = 0; portFlashT = 0; kitRattle = 0; }
  let kitRattle = 1e9, foeRattle = 1e9;
  function drawPortrait(f, dt) {
    port.hidden = !T.portOn || !sheet; if (port.hidden) return; reskin();
    const k = Math.max(1, Math.round(stageEl.clientHeight / H * T.portZoom));
    if (k !== portK) { portK = k; pc.style.width = PW * k + 'px'; pc.style.height = PH * k + 'px'; }
    portHit += dt; portFlashT += dt; portClock += dt;
    const P = f.P, A = sheet.meta.anims, hurtC = A.hurt.cells, idle = A.idle;
    const low = P.dead || P.hp / P.max < T.portLow, hurting = portHit < T.portHurtMs;
    const cell = hurting ? hurtC[Math.min(hurtC.length - 1, Math.floor(portHit / Math.max(1, T.portHurtMs) * hurtC.length))]
      : low ? hurtC[hurtC.length - 1] : idle.cells[Math.floor(portClock / (idle.ms || 120)) % idle.cells.length];
    const jolt = hurting ? T.portShake * (1 - portHit / Math.max(1, T.portHurtMs)) : 0;
    const dx = Math.round(jolt) * (Math.floor(portHit / 45) % 2 ? 1 : -1), dy = hurting || low ? Math.round(T.portDrop) : 0;
    let red = portFlashT < T.portFlashMs ? T.portFlash * (1 - portFlashT / T.portFlashMs) : 0;
    if (low) red = Math.max(red, T.portPulse * (.5 - .5 * Math.cos(portClock / Math.max(50, T.portPulseMs) * Math.PI * 2)));
    port.style.setProperty('--red', red.toFixed(3)); port.classList.toggle('low', low);
    const key = cell + '|' + dx + '|' + dy + '|' + red.toFixed(2); if (key === portKey) return; portKey = key;
    const fr = sheet.meta.frames[cell];
    pg.clearRect(0, 0, PW, PH);
    const fc = faceOf(cell);
    pg.drawImage(sheet.img, fr.x, fr.y, fr.w, fr.h, Math.round(PW / 2 - fc.x - .5) + dx, Math.round(PH / 2 - fc.y - .5) + dy, fr.w, fr.h);
    if (red > 0) { pg.globalCompositeOperation = 'source-atop'; pg.fillStyle = `rgba(255,44,32,${red})`; pg.fillRect(0, 0, PW, PH); pg.globalCompositeOperation = 'source-over'; }
  }
  function drawHand(f) {
    const tg = f.pt && f.pt.targeting, aim = tg && tg.kind === 'pact' ? tg.cur : -1;
    const key = f.hand.map(c => c ? c.uid + (c.up ? '+' : '') : '-').join(',') + '|' + f.sel + '|' + aim + '|' + (f.pt && f.pt.emergency);
    if (key === lastHand) return; lastHand = key;
    slots.forEach((b, i) => { const cp = f.hand[i]; b.innerHTML = `<span class="k">${i + 1}</span>` + (cp || !(f.pt && f.pt.emergency) ? cardHTML(cp, f.def(cp), icons) : '<div class="card ember"><div class="nm">Ember Strike</div><div class="big">25</div></div>');
      b.classList.toggle('sel', i === f.sel && !!cp); b.classList.toggle('aim', i === aim); });
    const order = []; for (let k = 0; k < 5; k++) { const c = f.hand[(f.sel + k) % 5]; if (c) order.push(c); }
    overCard.innerHTML = order.map((c, i) => { const src = tileSrc(c.id); return src ? `<img src="${src}" alt="" style="--i:${i};z-index:${10 - i}">` : ''; }).join('');
    const top = order[0] && f.def(order[0]); cardName.textContent = top ? top.n + (order[0].up ? '+' : '') : '';
  }
  const dEls = new Map(), deckEl = $('.ddeck');
  let lastComp = '', dFight = null, lastCur = -1, fanW = 0, draftHold = 0;
  function dealt(els) {
    if (!T.drawAnim || !els.length) return;
    const dr = deckEl.getBoundingClientRect(), dx0 = dr.left + dr.width / 2, dy0 = dr.top + dr.height / 2;
    els.forEach((e, k) => {
      const fl = e.firstChild, r = e.getBoundingClientRect();
      gsap.killTweensOf(fl);
      gsap.fromTo(fl, { x: dx0 - (r.left + r.width / 2), y: dy0 - (r.top + r.height / 2), rotationY: 180, rotation: -T.drawTilt, scale: dr.height / Math.max(1, r.height) },
        { x: 0, y: 0, rotationY: 0, rotation: 0, scale: 1, duration: T.drawMs / 1000, delay: k * T.drawStagger / 1000, ease: 'power3.out', clearProps: 'transform' });
      gsap.delayedCall(k * T.drawStagger / 1000, () => cardSfx('card_pick', T.cardDealVol));
      gsap.delayedCall((k * T.drawStagger + T.drawMs * .55) / 1000, () => cardSfx('card_land', T.cardDealVol * .85));
    });
  }
  function layoutFan() {
    const els = [...dcards.children], n = els.length; if (!n) return;
    const ch = els[0].offsetHeight, cw = ch * .8, room = stageEl.clientWidth * .88;
    let step = cw * (1 - T.fanOverlap); if (n > 1 && (n - 1) * step + cw > room) step = (room - cw) / (n - 1);
    dcards.style.setProperty('--ov', (step - cw).toFixed(1) + 'px'); fanW = stageEl.clientWidth;
    els.forEach((e, i) => { const c = i - (n - 1) / 2;
      e.style.setProperty('--fr', (c * T.fanAngle).toFixed(2) + 'deg'); e.style.setProperty('--fy', (c * c * T.fanArc * ch).toFixed(1) + 'px'); e.style.setProperty('--z', i + 1); });
    draftEl.style.setProperty('--lift', T.fanLift); draftEl.style.setProperty('--grow', T.fanGrow);
  }
  function drawPt(f) {
    const pt = f.pt, a = pt ? pt.armed : null;
    const items = pt ? [...pt.powers.map(id => ({ id, cls: 'on' })), ...(a.riposte > 0 ? [{ id: 'pt_riposte', cls: 'arm', t: (a.riposte / 1000).toFixed(1) }] : []),
      ...(a.doubleTap ? [{ id: 'pt_double_tap', cls: 'arm' }] : []), ...(a.lock > 0 ? [{ id: 'pt_heavy_guard', cls: 'lock' }] : []),
      ...pt.relics.map(r => ({ id: r.id, cls: 'rel' + (r.spent ? ' spent' : ''), t: r.t, rel: true }))] : [];
    const ex = pt ? pt.exhausted : 0, key = items.map(i => i.id + i.cls + (i.t || '')).join(',') + '|' + ex;
    if (key !== lastPow) { lastPow = key;
      kpow.innerHTML = items.map(i => { const c = i.rel ? RELICS[i.id] : f.def({ id: i.id }), src = i.rel ? RELIC_ICONS[i.id] : icons[i.id];
        return `<i class="${i.cls}" title="${c ? esc(c.n + (i.rel ? ': ' + c.text : '')) : i.id}">${src ? `<img src="${src}" alt="">` : ''}${i.t ? `<b>${i.t}</b>` : ''}</i>`; }).join('')
        + (ex ? `<span class="kex" title="Exhausted this fight">${ex} exhausted</span>` : '');
      kpow.hidden = !items.length && !ex; }
    if (!kpow.hidden) { const kb = kblk.hidden ? 0 : kblk.offsetWidth + 8; kpow.style.left = ((port.hidden ? 0 : port.offsetWidth + 6) + kb) + 'px'; }
    const tg = pt && pt.targeting, vic = tg && tg.kind === 'pact' && f.hand[tg.cur] && f.def(f.hand[tg.cur]);
    const pr = tg ? (tg.kind === 'pact' ? `Burning Pact: burn ${vic ? vic.n : 'a card'}? Q/E or 1–5 to change, use to confirm, guard to cancel` : 'Checkmate: aim with the arrows, use to confirm, guard to cancel') : '';
    if (pr !== lastPrompt) { lastPrompt = pr; ptPrompt.textContent = pr; ptPrompt.hidden = !pr; }
  }
  function drawDraft(f, dt) {
    if (draftHold > 0) { draftHold -= dt; if (f.draft.open) { draftEl.hidden = true; stageEl.classList.remove('drafting'); return; } }
    const d = f.draft;
    if (f !== dFight) { dFight = f; dEls.clear(); lastComp = ''; }
    stageEl.classList.toggle('drafting', d.open && T.draftBlur + T.draftDim > 0);
    if (d.open) { stageEl.style.setProperty('--dblur', (T.draftBlur * stageEl.clientHeight / H).toFixed(2) + 'px'); stageEl.style.setProperty('--ddim', T.draftDim); }
    draftEl.hidden = !d.open; if (!d.open) { lastDraft = ''; lastComp = ''; lastCur = -1; if (goFocus) draftGo(false); return; }
    if (stageEl.clientWidth !== fanW) layoutFan();
    const pk = f.pt && f.pt.picker, list = pk ? pk.opts : d.hand, cur = pk ? pk.cur : d.cur;
    const spent = cp => !!(cp && f.pt && f.pt.spent(cp));
    const key = (pk ? 'P' + pk.kind : '') + list.map(c => (c ? c.uid + (spent(c) ? 's' : '') : '-')).join(',') + '|' + d.sel.join(',') + '|' + cur + '|' + d.src + '|' + d.msg + '|' + d.discarding + '|' + f.hand.map(c => c ? c.uid : '-').join(',');
    if (key === lastDraft) return; lastDraft = key;
    draftEl.classList.toggle('discarding', d.discarding > 0 || !!(f.pt && f.pt.mode)); draftEl.classList.toggle('picking', !!pk);
    dmsg.textContent = d.msg || ''; dmsg.hidden = !d.msg;
    const comp = (pk ? 'P' : '') + list.map(c => (c ? c.uid + (c.up ? '+' : '') : '-')).join(',');
    if (comp !== lastComp) {
      lastComp = comp; const fresh = [], keep = new Set();
      const els = list.map(cp => {
        if (!cp) { const g = el('div', 'dc'); g.innerHTML = '<div class="dflip"><div class="card gone"></div></div>'; return g; }
        keep.add(cp.uid); let e = dEls.get(cp.uid);
        if (!e) { e = el('div', 'dc'); e.innerHTML = `<div class="dflip">${cardHTML(cp, f.def(cp), icons, { full: true })}<div class="cback"></div></div>`; dEls.set(cp.uid, e); fresh.push(e); }
        return e;
      });
      for (const u of [...dEls.keys()]) if (!keep.has(u)) dEls.delete(u);
      dcards.replaceChildren(...els); layoutFan(); dealt(fresh);
    }
    if (lastCur >= 0 && cur !== lastCur) cardSfx('card_hover', T.cardHoverVol); lastCur = cur;
    [...dcards.children].forEach((e, i) => { e.dataset.i = i; e.classList.toggle('picked', !pk && d.sel.includes(i)); e.classList.toggle('cur', i === cur); e.classList.toggle('src', !pk && i === d.src); e.classList.toggle('from-discard', !!(pk && pk.from && pk.from[i] === 'discard')); e.classList.toggle('spent', spent(list[i])); });
  }


  function update(f, dt, time) {
    const P = f.P, E = f.E, FS = f.foes || [E], hpSum = FS.reduce((s, F) => s + Math.max(0, F.hp), 0), maxSum = FS.reduce((s, F) => s + F.max, 0);
    if (!postF2.parentNode) postF.after(postF2);
    drawPortrait(f, dt);
    const v = Math.max(0, P.hp / P.max);
    if (v >= ghost) { ghost = v; ghostWait = T.hudGhostMs; } else if ((ghostWait -= dt) <= 0) ghost = Math.max(v, ghost - T.hudGhostDrain * dt / 1000);
    const BH = kin.offsetHeight || 1, h1 = khp.offsetHeight, h2 = focBox.offsetHeight, gap = BH - h1 - h2, BW = khp.offsetWidth;
    const slope = (parseFloat(kbars.style.getPropertyValue('--cut')) || 0) / BH, fw = BW - slope * (h1 + gap);
    khp.style.setProperty('--s', (slope * h1).toFixed(1) + 'px'); focBox.style.setProperty('--s', (slope * h2).toFixed(1) + 'px');
    hp.style.width = (v * BW).toFixed(1) + 'px'; hpGhost.style.width = (ghost * BW).toFixed(1) + 'px';
    hpT.hidden = !T.hudNumbers; if (T.hudNumbers) hpT.textContent = `${Math.max(0, Math.ceil(P.hp))} / ${P.max}`;
    kitBox.classList.toggle('low', !P.dead && v < T.portLow); fl.hidden = !T.hudFlasks;
    kblk.hidden = !(P.blk > 0 || T.pt02); if (!kblk.hidden) { kblk.classList.toggle('zero', !(P.blk > 0)); kblkN.textContent = Math.round(P.blk || 0); kblk.style.left = (port.hidden ? 0 : port.offsetWidth + 6) + 'px'; }
    kbars.style.setProperty('--cut', (kbars.offsetHeight * T.hudCut).toFixed(1) + 'px'); kbars.style.setProperty('--bw', T.hudBarW + 'cqw');
    const rattle = (el, t) => { if (t >= T.hudShakeMs || T.hudShake <= 0) { if (el.style.transform) el.style.transform = ''; return; }
      const a = T.hudShake * stageEl.clientHeight / H * (1 - t / T.hudShakeMs);
      el.style.transform = `translate(${((Math.random() * 2 - 1) * a).toFixed(1)}px, ${((Math.random() * 2 - 1) * a * .6).toFixed(1)}px)`; };
    kitRattle += dt; foeRattle += dt; rattle(kitBox, kitRattle); rattle(foeBox, foeRattle);
    kbars.style.setProperty('--hpshare', T.hudHpShare + 'fr'); kitBox.style.setProperty('--pulse', T.portPulseMs + 'ms');
    const flKey = f.FL.n + '|' + (f.FL.drinkT >= 0);
    if (flKey !== lastFl) { lastFl = flKey; fl.innerHTML = Array.from({ length: Math.max(f.FL.n, 0) }, () => '<i></i>').join('') || '<span>no flasks</span>'; fl.classList.toggle('drinking', f.FL.drinkT >= 0); }
    const ready = Math.min(1, f.boutT / f.boutMs);
    foc.style.width = ((f.focus >= 0 ? f.focus : ready) * fw).toFixed(1) + 'px';
    focBox.classList.toggle('ready', ready >= 1); focBox.classList.toggle('charging', f.focus >= 0);
    ename.hidden = !T.hudFoeName; if (T.hudFoeName) ename.textContent = (E.def.tier === 'boss' ? 'Boss · ' : E.def.tier === 'elite' ? 'Elite · ' : '') + FS.map(F => F.def.name).join(' & ') + (E.p2 ? ' · enraged' : '');
    root.classList.toggle('boss', E.def.tier === 'boss'); root.classList.toggle('flip', VIEW.flip);
    const ev = Math.max(0, hpSum / maxSum);
    if (E !== eLast) { eLast = E; eghost = ev; }
    if (ev >= eghost) { eghost = ev; eghostWait = T.hudGhostMs; } else if ((eghostWait -= dt) <= 0) eghost = Math.max(ev, eghost - T.hudGhostDrain * dt / 1000);
    const fh = khp.offsetHeight; fbar.style.setProperty('--fh', (fh + 4) + 'px'); fbar.style.setProperty('--bw', T.hudBarW + 'cqw');
    const fcut = (slope * fh).toFixed(1) + 'px'; fbar.style.setProperty('--cut', fcut); fin.style.setProperty('--cut', fcut);
    const FW = fin.offsetWidth; ehp.style.width = (ev * FW).toFixed(1) + 'px'; eGhost.style.width = (eghost * FW).toFixed(1) + 'px';
    ehpT.hidden = !T.hudNumbers; if (T.hudNumbers) ehpT.textContent = Math.ceil(hpSum);
    p2m.style.left = ((1 - (E.def.phase2 ? E.def.phase2.at : 0)) * FW).toFixed(1) + 'px'; p2m.hidden = !E.def.phase2 || E.p2 || FS.length > 1;
    const kp = toStage(tileX(P.c), 1.05, tileZ(P.r)), fp = toStage(tileX(E.x), .3 + .82 * foeScale, tileZ(E.y));
    postK.hidden = !(P.post > 0 || P.gbrk > 0); place(postK, kp[0], kp[1]); postK.firstChild.style.width = (P.gbrk > 0 ? 100 : P.post) + '%'; postK.classList.toggle('broken', P.gbrk > 0);
    postF.hidden = !(E.post > 0 || E.broken > 0) || E.dead; place(postF, fp[0], fp[1]); postF.firstChild.style.width = (E.broken > 0 ? E.broken / E.brokenMax * 100 : E.post) + '%'; postF.classList.toggle('broken', E.broken > 0);
    const F2 = FS[1]; postF2.hidden = !F2 || !(F2.post > 0 || F2.broken > 0) || F2.dead;
    if (!postF2.hidden) { const p2 = toStage(tileX(F2.x), .3 + .82 * foeScale, tileZ(F2.y)); place(postF2, p2[0], p2[1]); postF2.firstChild.style.width = (F2.broken > 0 ? F2.broken / F2.brokenMax * 100 : F2.post) + '%'; postF2.classList.toggle('broken', F2.broken > 0); }
    const oc = toStage(tileX(P.c), .12, tileZ(P.r)); place(overCard, oc[0], oc[1] - 50 * oc[2]); overCard.style.setProperty('--px', oc[2] + 'px');
    overCard.hidden = cardName.hidden = f.draft.open || P.dead;
    drawHand(f); drawDraft(f, dt); drawPt(f);
    bannerT -= dt; if (bannerT <= 0) banner.classList.remove('on');
    const showTurn = f.intro > 0;
    turn.classList.toggle('on', showTurn);
    if (showTurn) { turn.firstChild.textContent = 'Turn ' + Math.max(1, f.bouts);
      turn.lastChild.textContent = ''; }
  }

  function onEvent(e, f) {
    const P = f.P, E = (e.fi && f.foes && f.foes[e.fi]) || f.E, kx = tileX(P.c), kz = tileZ(P.r), ex = tileX(E.x), ez = tileZ(E.y);
    switch (e.k) {
      case 'hit': foeRattle = 0; num(ex, .25 + .7 * foeScale, ez, e.crit ? e.dmg + '!' : e.dmg, e.crit ? 'crit' : ''); break;
      case 'hurt': num(kx, .95, kz, e.dmg, 'hurt'); portHurt(); break;
      case 'chip': num(kx - .2 * fwd(), .75, kz, e.dmg, 'chip'); portHurt(); break;
      case 'burn': num(kx + .15 * fwd(), .9, kz, e.dmg, 'burn'); portHurt(); break;
      case 'guard': num(kx + .25 * fwd(), 1, kz, 'GUARD', 'guard'); break;
      case 'deflect': num(kx + .25 * fwd(), 1.05, kz, 'DEFLECT', 'deflect'); break;
      case 'evade': num(kx, 1, kz, 'EVADE', 'calm'); break;
      case 'heal': if (e.v > 0) num(kx, 1, kz, '+' + e.v, 'heal'); break;
      case 'num': num(kx, 1.1, kz, e.text, e.cls); break;
      case 'focusLost': num(kx, 1.1, kz, 'FOCUS LOST', 'calm'); break;
      case 'banner': say(e.text, e.big); break;
      case 'nope': { const b = slots[e.slot]; if (b) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); } break; }
    }
  }
  let foeScale = 1;
  return { update, onEvent, setPress(fn) { press = fn; }, say, quiet() { bannerT = 0; banner.classList.remove('on'); }, setFoeScale(s) { foeScale = s; }, draftGo, get draftGoFocused() { return goFocus; }, holdDraft(ms) { draftHold = ms; } };
}
