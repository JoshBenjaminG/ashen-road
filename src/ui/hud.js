/* The fight's HUD, drawn as DOM over the stage: Kit's HP, flasks and Focus meter (top left), the enemy's name and HP
   (bottom), posture bars over each fighter, damage numbers, banners, the TURN banner, the hand row under the stage,
   the selected card over Kit's head, and the Focus draft. It reads the fight and sends input back through press(). */
import * as THREE from 'three';
import { W, H } from '../render/pipeline.js';
import { tileX, tileZ } from '../combat/grid.js';
import { WILD, codeLabel } from '../combat/codes.js';
import { T } from '../tuning.js';
import { gsap } from 'gsap';
import { cardSfx } from '../audio.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

export function tagHTML(cp) {
  if (!cp) return '';
  if (!cp.code || cp.code === WILD) return '<b class="tag wild" title="Wild code: goes with any">*</b>';
  return `<b class="tag" title="Code ${codeLabel(cp.code)}">${codeLabel(cp.code)}</b>`;
}
export function cardHTML(cp, c, icons) {
  if (!c) return '<div class="card empty"></div>';
  const big = c.unplayable ? '—' : c.dmg ? `${c.dmg}${c.hits > 1 ? '×' + c.hits : ''}` : c.heal ? `+${c.heal}` : c.guard ? `${Math.round(c.guard * 100)}%` : c.step ? (c.step > 0 ? '→' : '←') : c.draw || c.drawSword ? `+${c.draw || c.drawSword}` : '✦';
  const icon = icons[cp.id] ? `<img src="${icons[cp.id]}" alt="" draggable="false">` : '';
  return `<div class="card r-${esc(c.rarity || 'common')}${cp.up ? ' up' : ''}${cp.parts ? ' fused' : ''}" style="--c:${esc(c.c || '#e0bf62')}">
    ${tagHTML(cp)}<div class="ic">${icon}</div><div class="nm">${esc(c.n)}${cp.up ? '+' : ''}</div>
    <div class="big">${esc(big)}</div></div>`;   // name, icon, damage and rank/suit only: card info (I, Y, right-click) has the rest
}

export function createHud({ stageEl, handEl, canvas, pipe, rig, icons, sheet }) {
  const root = el('div', 'hud'); stageEl.append(root);
  root.innerHTML = `
    <div class="hud-kit"><div class="port"><canvas></canvas></div>
      <div class="kbars"><div class="kin"><div class="khp"><b></b><i></i><span></span></div><div class="kfoc" title="Focus: hold the Focus button once it fills"><i></i></div></div></div>
      <div class="flasks"></div></div>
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
      <div class="dfoot"><button type="button" class="dgo">Fight</button></div>
    </div>`;
  const $ = s => root.querySelector(s);
  const hp = $('.khp i'), hpGhost = $('.khp b'), hpT = $('.khp span'), fl = $('.flasks'), foc = $('.kfoc i'), focBox = $('.kfoc'), kitBox = $('.hud-kit'), kbars = $('.kbars');
  const kin = $('.kin'), khp = $('.khp');
  let ghost = 1, ghostWait = 0;   // the chunk a hit took, lingering pale behind the health before it drains
  const ehp = $('.fin i'), eGhost = $('.fin b'), ehpT = $('.fin span'), ename = $('.hud-foe .who'), p2m = $('.p2mark'), fbar = $('.fbar'), fin = $('.fin'), foeBox = $('.hud-foe');
  let eghost = 1, eghostWait = 0, eLast = null;
  const postK = $('.post.kit'), postF = $('.post.foe'), overCard = $('.over-card'), nums = $('.nums'), banner = $('.banner'), cardName = $('.card-name');
  /* the cards over Kit's head, after Battle Network's chips: each a square tile about the size of her head (a bevelled
     frame round its pixel icon, TILE art pixels across), drawn at the art grid's scale so its pixels stay whole. The icon
     (22 x 22) is redrawn at the face's size, each pixel taking the commonest colour in its patch, so it stays hard-edged.
     The hand stacks from the selected card (on top) through the ones after it, each a little up and to the right behind
     the last; the top one's name sits at the bottom left of the screen */
  const TILE = 18, FACE = TILE - 4, tiles = {};
  function shrink(img) {                                    // the icon at FACE x FACE, by majority colour per patch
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
      g.fillStyle = '#0c0c12'; g.fillRect(0, 0, TILE, TILE);                                   // the outline
      g.fillStyle = '#9aa0b0'; g.fillRect(1, 1, TILE - 2, TILE - 2);                           // the bevel: light top-left, dark bottom-right
      g.fillStyle = '#e4e8f0'; g.fillRect(1, 1, TILE - 2, 1); g.fillRect(1, 1, 1, TILE - 2);
      g.fillStyle = '#5a5e6c'; g.fillRect(1, TILE - 2, TILE - 2, 1); g.fillRect(TILE - 2, 1, 1, TILE - 2);
      g.fillStyle = '#1c2028'; g.fillRect(2, 2, TILE - 4, TILE - 4);                           // the face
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
  // the pad and keys reach Fight by pressing down from the cards (main.js), and pick it with A / Space
  let goFocus = false;
  function draftGo(v) { goFocus = !!v; dgo.classList.toggle('cur', goFocus); draftEl.classList.toggle('go-focus', goFocus); }   // the mouse's way out of the draft (keys: Enter, pad: Menu)
  dcards.addEventListener('contextmenu', e => { const c = e.target.closest('[data-i]'); if (!c) return; e.preventDefault(); press('__dinfo' + c.dataset.i); });
  dcards.addEventListener('mouseover', e => { const c = e.target.closest('[data-i]'); if (!c) return; if (goFocus) draftGo(false); press('__cur' + c.dataset.i); });   // the mouse moves the cursor: that card lifts
  dcards.addEventListener('click', e => { const c = e.target.closest('[data-i]'); if (!c) return; const i = +c.dataset.i; press('__cur' + i); press(e.shiftKey ? 'combine' : 'pick'); });

  // world -> stage CSS position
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
  /* Kit's portrait by her HP bar: her chest up from the sprite sheet, her face kept centred whatever the pose, hard
     pixels at a whole number of screen pixels each. Damage flashes it red and plays her hurt pose with a jolt; below
     portLow of her HP it holds the hurt pose and pulses red */
  const PW = 24, PH = 11, port = $('.port'), pc = port.firstChild, pg = pc.getContext('2d');
  /* per frame: where to centre the window: between the middle of her head (rows 2-7) and her eyes, at her eyes' height
     (or 8 rows down from the top of her head when they're hidden), from the sheet's pixels */
  const faceAt = {}, hexRGB = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16));
  const EYES = [sheet && sheet.meta.palette.eye, sheet && sheet.meta.palette.glint].filter(Boolean).map(hexRGB);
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
    return (faceAt[cell] = en ? { x: (hx + ex / en) / 2, y: ey / en } : { x: hx, y: top + 8 });
  }
  pc.width = PW; pc.height = PH;
  let portHit = 1e9, portFlashT = 1e9, portClock = 0, portK = 0, portKey = '';
  function portHurt() { portHit = 0; portFlashT = 0; kitRattle = 0; }
  let kitRattle = 1e9, foeRattle = 1e9;   // a hit rattles Kit's block (portrait, health, Focus) or the enemy's health
  function drawPortrait(f, dt) {
    port.hidden = !T.portOn || !sheet; if (port.hidden) return;
    const k = Math.max(1, Math.round(stageEl.clientHeight / H * T.portZoom));   // screen pixels per sprite pixel
    if (k !== portK) { portK = k; pc.style.width = PW * k + 'px'; pc.style.height = PH * k + 'px'; }
    portHit += dt; portFlashT += dt; portClock += dt;
    const P = f.P, A = sheet.meta.anims, hurtC = A.hurt.cells, idle = A.idle;
    const low = P.dead || P.hp / P.max < T.portLow, hurting = portHit < T.portHurtMs;
    const cell = hurting ? hurtC[Math.min(hurtC.length - 1, Math.floor(portHit / Math.max(1, T.portHurtMs) * hurtC.length))]
      : low ? hurtC[hurtC.length - 1] : idle.cells[Math.floor(portClock / (idle.ms || 120)) % idle.cells.length];
    const jolt = hurting ? T.portShake * (1 - portHit / Math.max(1, T.portHurtMs)) : 0;
    const dx = Math.round(jolt) * (Math.floor(portHit / 45) % 2 ? 1 : -1), dy = hurting || low ? 1 : 0;
    let red = portFlashT < T.portFlashMs ? T.portFlash * (1 - portFlashT / T.portFlashMs) : 0;
    if (low) red = Math.max(red, T.portPulse * (.5 - .5 * Math.cos(portClock / Math.max(50, T.portPulseMs) * Math.PI * 2)));
    port.style.setProperty('--red', red.toFixed(3)); port.classList.toggle('low', low);
    const key = cell + '|' + dx + '|' + dy + '|' + red.toFixed(2); if (key === portKey) return; portKey = key;
    const fr = sheet.meta.frames[cell];
    pg.clearRect(0, 0, PW, PH);
    const fc = faceOf(cell);
    pg.drawImage(sheet.img, fr.x, fr.y, fr.w, fr.h, Math.round(PW / 2 - fc.x - .5) + dx, Math.round(PH / 2 - fc.y - .5) + dy, fr.w, fr.h);   // a window on her eyes, as in Battle Network
    if (red > 0) { pg.globalCompositeOperation = 'source-atop'; pg.fillStyle = `rgba(255,44,32,${red})`; pg.fillRect(0, 0, PW, PH); pg.globalCompositeOperation = 'source-over'; }
  }
  function drawHand(f) {
    const key = f.hand.map(c => c ? c.uid + (c.up ? '+' : '') : '-').join(',') + '|' + f.sel;
    if (key === lastHand) return; lastHand = key;
    slots.forEach((b, i) => { const cp = f.hand[i]; b.innerHTML = `<span class="k">${i + 1}</span>` + cardHTML(cp, f.def(cp), icons); b.classList.toggle('sel', i === f.sel && !!cp); });
    const order = []; for (let k = 0; k < 5; k++) { const c = f.hand[(f.sel + k) % 5]; if (c) order.push(c); }
    overCard.innerHTML = order.map((c, i) => { const src = tileSrc(c.id); return src ? `<img src="${src}" alt="" style="--i:${i};z-index:${10 - i}">` : ''; }).join('');
    const top = order[0] && f.def(order[0]); cardName.textContent = top ? top.n + (order[0].up ? '+' : '') : '';
  }
  /* the draft: no panel, the cards in the middle of the screen over the fight, blurred and dimmed behind them. Each card
     keeps its element while it stays in the draft (keyed by uid), so moving the cursor only changes classes; a card new
     to the draft is dealt from the deck at the bottom left with GSAP: it flies to its place, turning face up */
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
      gsap.delayedCall(k * T.drawStagger / 1000, () => cardSfx('card_pick', T.cardDealVol));                        // off the deck: the same sound as picking a card
      gsap.delayedCall((k * T.drawStagger + T.drawMs * .55) / 1000, () => cardSfx('card_land', T.cardDealVol * .85));   // settling into its place (power3.out is mostly there by then)
    });
  }
  /* the fan: the cards overlap a little (fanOverlap of a card's width, more if they'd run off the screen) on a gentle
     arc, each turned a little from the middle; the card under the cursor lifts, straightens, grows and comes to the front */
  function layoutFan() {
    const els = [...dcards.children], n = els.length; if (!n) return;
    const ch = els[0].offsetHeight, cw = ch * .8, room = stageEl.clientWidth * .88;
    let step = cw * (1 - T.fanOverlap); if (n > 1 && (n - 1) * step + cw > room) step = (room - cw) / (n - 1);
    dcards.style.setProperty('--ov', (step - cw).toFixed(1) + 'px'); fanW = stageEl.clientWidth;
    els.forEach((e, i) => { const c = i - (n - 1) / 2;
      e.style.setProperty('--fr', (c * T.fanAngle).toFixed(2) + 'deg'); e.style.setProperty('--fy', (c * c * T.fanArc * ch).toFixed(1) + 'px'); e.style.setProperty('--z', i + 1); });
    draftEl.style.setProperty('--lift', T.fanLift); draftEl.style.setProperty('--grow', T.fanGrow);
  }
  function drawDraft(f, dt) {
    if (draftHold > 0) { draftHold -= dt; if (f.draft.open) { draftEl.hidden = true; stageEl.classList.remove('drafting'); return; } }   // a beat after the opening clash before the deal
    const d = f.draft;
    if (f !== dFight) { dFight = f; dEls.clear(); lastComp = ''; }   // a new fight: every card in its first draft is dealt
    stageEl.classList.toggle('drafting', d.open && T.draftBlur + T.draftDim > 0);
    if (d.open) { stageEl.style.setProperty('--dblur', (T.draftBlur * stageEl.clientHeight / H).toFixed(2) + 'px'); stageEl.style.setProperty('--ddim', T.draftDim); }
    draftEl.hidden = !d.open; if (!d.open) { lastDraft = ''; lastComp = ''; lastCur = -1; if (goFocus) draftGo(false); return; }
    if (stageEl.clientWidth !== fanW) layoutFan();
    const key = d.hand.map(c => (c ? c.uid : '-')).join(',') + '|' + d.sel.join(',') + '|' + d.cur + '|' + d.src + '|' + d.msg + '|' + d.discarding + '|' + f.hand.map(c => c ? c.uid : '-').join(',');
    if (key === lastDraft) return; lastDraft = key;
    draftEl.classList.toggle('discarding', d.discarding > 0);   // Disgraceful Charity: picks throw cards away until it's done
    const comp = d.hand.map(c => (c ? c.uid + (c.up ? '+' : '') : '-')).join(',');
    if (comp !== lastComp) {                         // the cards changed: reuse the ones still here, deal the new ones
      lastComp = comp; const fresh = [], keep = new Set();
      const els = d.hand.map(cp => {
        if (!cp) { const g = el('div', 'dc'); g.innerHTML = '<div class="dflip"><div class="card gone"></div></div>'; return g; }
        keep.add(cp.uid); let e = dEls.get(cp.uid);
        if (!e) { e = el('div', 'dc'); e.innerHTML = `<div class="dflip">${cardHTML(cp, f.def(cp), icons, { full: true })}<div class="cback"></div></div>`; dEls.set(cp.uid, e); fresh.push(e); }
        return e;
      });
      for (const u of [...dEls.keys()]) if (!keep.has(u)) dEls.delete(u);
      dcards.replaceChildren(...els); layoutFan(); dealt(fresh);
    }
    if (lastCur >= 0 && d.cur !== lastCur) cardSfx('card_hover', T.cardHoverVol); lastCur = d.cur;   // a fingertip across the next card
    [...dcards.children].forEach((e, i) => { e.dataset.i = i; e.classList.toggle('picked', d.sel.includes(i)); e.classList.toggle('cur', i === d.cur); e.classList.toggle('src', i === d.src); });
  }


  function update(f, dt, time) {
    // numbers and banners from the fight's events are handled in onEvent; here the steady parts
    const P = f.P, E = f.E;
    drawPortrait(f, dt);
    /* Kit's health and Focus run out of her portrait, ending in one diagonal cut (the HUD rows) */
    const v = Math.max(0, P.hp / P.max);
    if (v >= ghost) { ghost = v; ghostWait = T.hudGhostMs; } else if ((ghostWait -= dt) <= 0) ghost = Math.max(v, ghost - T.hudGhostDrain * dt / 1000);
    /* every fill keeps the diagonal: its right end is cut at the same slope as the bars' end, so a full bar meets the cut
       exactly. Health's top edge reaches the full width; the Focus gauge sits lower, where the cut has come in further */
    const BH = kin.offsetHeight || 1, h1 = khp.offsetHeight, h2 = focBox.offsetHeight, gap = BH - h1 - h2, BW = khp.offsetWidth;
    const slope = (parseFloat(kbars.style.getPropertyValue('--cut')) || 0) / BH, fw = BW - slope * (h1 + gap);
    khp.style.setProperty('--s', (slope * h1).toFixed(1) + 'px'); focBox.style.setProperty('--s', (slope * h2).toFixed(1) + 'px');
    hp.style.width = (v * BW).toFixed(1) + 'px'; hpGhost.style.width = (ghost * BW).toFixed(1) + 'px';
    hpT.hidden = !T.hudNumbers; if (T.hudNumbers) hpT.textContent = `${Math.max(0, Math.ceil(P.hp))} / ${P.max}`;
    kitBox.classList.toggle('low', !P.dead && v < T.portLow); fl.hidden = !T.hudFlasks;
    kbars.style.setProperty('--cut', (kbars.offsetHeight * T.hudCut).toFixed(1) + 'px'); kbars.style.setProperty('--bw', T.hudBarW + 'cqw');
    /* the rattle: a quick jitter that dies away over hudShakeMs, hudShake art pixels at its strongest */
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
    ename.hidden = !T.hudFoeName; if (T.hudFoeName) ename.textContent = (E.def.tier === 'boss' ? 'Boss · ' : E.def.tier === 'elite' ? 'Elite · ' : '') + E.def.name + (E.p2 ? ' · enraged' : '');
    root.classList.toggle('boss', E.def.tier === 'boss');
    /* the enemy's health, mirroring Kit's: her health's thickness, the same slope cut on its left end, draining toward the corner */
    const ev = Math.max(0, E.hp / E.max);
    if (E !== eLast) { eLast = E; eghost = ev; }       // a new fight starts with no lingering chunk
    if (ev >= eghost) { eghost = ev; eghostWait = T.hudGhostMs; } else if ((eghostWait -= dt) <= 0) eghost = Math.max(ev, eghost - T.hudGhostDrain * dt / 1000);
    const fh = khp.offsetHeight; fbar.style.setProperty('--fh', (fh + 4) + 'px'); fbar.style.setProperty('--bw', T.hudBarW + 'cqw');
    const fcut = (slope * fh).toFixed(1) + 'px'; fbar.style.setProperty('--cut', fcut); fin.style.setProperty('--cut', fcut);
    const FW = fin.offsetWidth; ehp.style.width = (ev * FW).toFixed(1) + 'px'; eGhost.style.width = (eghost * FW).toFixed(1) + 'px';
    ehpT.hidden = !T.hudNumbers; if (T.hudNumbers) ehpT.textContent = Math.ceil(E.hp);
    p2m.style.left = ((1 - (E.def.phase2 ? E.def.phase2.at : 0)) * FW).toFixed(1) + 'px'; p2m.hidden = !E.def.phase2 || E.p2;
    // posture bars over the fighters
    const kp = toStage(tileX(P.c), 1.05, tileZ(P.r)), fp = toStage(tileX(E.x), .3 + .82 * foeScale, tileZ(E.y));
    postK.hidden = !(P.post > 0 || P.gbrk > 0); place(postK, kp[0], kp[1]); postK.firstChild.style.width = (P.gbrk > 0 ? 100 : P.post) + '%'; postK.classList.toggle('broken', P.gbrk > 0);
    postF.hidden = !(E.post > 0 || E.broken > 0) || E.dead; place(postF, fp[0], fp[1]); postF.firstChild.style.width = (E.broken > 0 ? E.broken / E.brokenMax * 100 : E.post) + '%'; postF.classList.toggle('broken', E.broken > 0);
    // just over her head: her feet on the page, up by her height in art pixels (48) and a little (so it holds at any zoom)
    const oc = toStage(tileX(P.c), .12, tileZ(P.r)); place(overCard, oc[0], oc[1] - 50 * oc[2]); overCard.style.setProperty('--px', oc[2] + 'px');
    overCard.hidden = cardName.hidden = f.draft.open || P.dead;
    drawHand(f); drawDraft(f, dt);
    bannerT -= dt; if (bannerT <= 0) banner.classList.remove('on');
    const showTurn = f.intro > 0;
    turn.classList.toggle('on', showTurn);
    if (showTurn) { turn.firstChild.textContent = 'Turn ' + Math.max(1, f.bouts);   // each draft starts the next turn: Turn 1, Turn 2...
      turn.lastChild.textContent = ''; }
  }

  function onEvent(e, f) {
    const P = f.P, E = f.E, kx = tileX(P.c), kz = tileZ(P.r), ex = tileX(E.x), ez = tileZ(E.y);
    switch (e.k) {
      case 'hit': foeRattle = 0; num(ex, .25 + .7 * foeScale, ez, e.crit ? e.dmg + '!' : e.dmg, e.crit ? 'crit' : ''); break;
      case 'hurt': num(kx, .95, kz, e.dmg, 'hurt'); portHurt(); break;
      case 'chip': num(kx - .2, .75, kz, e.dmg, 'chip'); portHurt(); break;
      case 'burn': num(kx + .15, .9, kz, e.dmg, 'burn'); portHurt(); break;
      case 'guard': num(kx + .25, 1, kz, 'GUARD', 'guard'); break;
      case 'deflect': num(kx + .25, 1.05, kz, 'DEFLECT', 'deflect'); break;
      case 'evade': num(kx, 1, kz, 'EVADE', 'calm'); break;
      case 'heal': if (e.v > 0) num(kx, 1, kz, '+' + e.v, 'heal'); break;
      case 'num': num(kx, 1.1, kz, e.text, e.cls); break;
      case 'focusLost': num(kx, 1.1, kz, 'FOCUS LOST', 'calm'); break;
      case 'banner': say(e.text, e.big); break;
      case 'nope': { const b = slots[e.slot]; if (b) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); } break; }
    }
  }
  let foeScale = 1;
  return { update, onEvent, setPress(fn) { press = fn; }, say, setFoeScale(s) { foeScale = s; }, draftGo, get draftGoFocused() { return goFocus; }, holdDraft(ms) { draftHold = ms; } };
}
