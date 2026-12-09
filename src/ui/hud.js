/* The fight's HUD, drawn as DOM over the stage: Kit's HP, flasks and Focus meter (top left), the enemy's name and HP
   (bottom), posture bars over each fighter, damage numbers, banners, the TURN banner, the hand row under the stage,
   the selected card over Kit's head, and the Focus draft. It reads the fight and sends input back through press(). */
import * as THREE from 'three';
import { W, H } from '../render/pipeline.js';
import { tileX, tileZ } from '../combat/grid.js';
import { GLYPH, RED, rankLabel, HANDS } from '../combat/poker.js';
import { T } from '../tuning.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

export function tagHTML(cp) {
  if (!cp) return '';
  if (cp.wild) return '<b class="tag wild" title="Wild">★</b>';
  return `<b class="tag ${RED[cp.suit] ? 'red' : ''}" title="${rankLabel(cp.rank)}${GLYPH[cp.suit]}">${rankLabel(cp.rank)}${GLYPH[cp.suit]}</b>`;
}
export function cardHTML(cp, c, icons, { full = false } = {}) {
  if (!c) return '<div class="card empty"></div>';
  const big = c.unplayable ? '—' : c.dmg ? `${c.dmg}${c.hits > 1 ? '×' + c.hits : ''}` : c.heal ? `+${c.heal}` : c.guard ? `${Math.round(c.guard * 100)}%` : c.step ? (c.step > 0 ? '→' : '←') : '✦';
  const icon = icons[cp.id] ? `<img src="${icons[cp.id]}" alt="" draggable="false">` : '';
  return `<div class="card r-${esc(c.rarity || 'common')}${cp.up ? ' up' : ''}${cp.parts ? ' fused' : ''}" style="--c:${esc(c.c || '#e0bf62')}">
    ${tagHTML(cp)}<div class="ic">${icon}</div><div class="nm">${esc(c.n)}${cp.up ? '+' : ''}</div>
    <div class="big">${esc(big)}</div><div class="ar">${esc(c.area || '')}</div>${full && c.text ? `<div class="tx">${esc(c.text)}</div>` : ''}</div>`;
}

export function createHud({ stageEl, handEl, canvas, pipe, rig, icons }) {
  const root = el('div', 'hud'); stageEl.append(root);
  root.innerHTML = `
    <div class="hud-kit"><div class="who">Kit</div>
      <div class="bar hp"><i></i><span></span></div>
      <div class="row"><div class="flasks"></div><div class="focus" title="Focus: hold the flask button once it fills"><i></i><span>FOCUS</span></div></div></div>
    <div class="hud-foe"><div class="who"></div><div class="bar ehp"><i></i><em class="p2mark"></em><span></span></div></div>
    <div class="post kit"><i></i></div><div class="post foe"><i></i></div>
    <div class="over-card"></div>
    <div class="nums"></div>
    <div class="banner"></div>
    <div class="turn"><b></b><span></span></div>
    <div class="draft" hidden>
      <div class="dh"><h2>Choose your cards</h2><p class="dinfo"></p></div>
      <div class="dcards"></div>
      <div class="dfoot"><div class="dhand"></div><button type="button" class="dcombine">Combine</button><button type="button" class="dgo">Fight</button></div>
      <p class="dkeys"><kbd>←→</kbd> move · <kbd>Space</kbd> / <kbd>F</kbd> pick · <kbd>C</kbd> combine · <kbd>Enter</kbd> fight · click to pick, shift-click to combine<br>pad: <kbd>D-pad</kbd> / <kbd>LB</kbd><kbd>RB</kbd> move · <kbd>A</kbd> pick · <kbd>Y</kbd> combine · <kbd>Menu</kbd> fight</p>
    </div>`;
  const $ = s => root.querySelector(s);
  const hp = $('.hp i'), hpT = $('.hp span'), fl = $('.flasks'), foc = $('.focus i'), focBox = $('.focus');
  const ehp = $('.ehp i'), ehpT = $('.ehp span'), ename = $('.hud-foe .who'), p2m = $('.p2mark');
  const postK = $('.post.kit'), postF = $('.post.foe'), overCard = $('.over-card'), nums = $('.nums'), banner = $('.banner');
  const turn = $('.turn'), draftEl = $('.draft'), dinfo = $('.dinfo'), dcards = $('.dcards'), dhand = $('.dhand');
  handEl.innerHTML = Array.from({ length: 5 }, (_, i) => `<button type="button" class="slot" data-i="${i}" aria-label="Card slot ${i + 1}"></button>`).join('');
  const slots = [...handEl.children];
  let press = () => {};
  slots.forEach((b, i) => { b.addEventListener('click', () => press('s' + i)); b.addEventListener('contextmenu', e => { e.preventDefault(); press('__info' + i); }); });
  $('.dcombine').addEventListener('click', () => press('combine'));
  $('.dgo').addEventListener('click', () => press('go'));
  dcards.addEventListener('contextmenu', e => { const c = e.target.closest('[data-i]'); if (!c) return; e.preventDefault(); press('__dinfo' + c.dataset.i); });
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
  function drawHand(f) {
    const key = f.hand.map(c => c ? c.uid + (c.up ? '+' : '') : '-').join(',') + '|' + f.sel;
    if (key === lastHand) return; lastHand = key;
    slots.forEach((b, i) => { const cp = f.hand[i]; b.innerHTML = `<span class="k">${i + 1}</span>` + cardHTML(cp, f.def(cp), icons); b.classList.toggle('sel', i === f.sel && !!cp); });
    const cp = f.hand[f.sel]; overCard.innerHTML = cp && icons[cp.id] ? `<img src="${icons[cp.id]}" alt="">` : '';
  }
  function drawDraft(f) {
    const d = f.draft;
    draftEl.hidden = !d.open; if (!d.open) { lastDraft = ''; return; }
    const pick = f.picked(), hk = pick.length ? f.classify(pick) : null;
    const key = d.hand.map(c => (c ? c.uid : '-')).join(',') + '|' + d.sel.join(',') + '|' + d.cur + '|' + d.src + '|' + d.msg + '|' + f.hand.map(c => c ? c.uid : '-').join(',');
    if (key === lastDraft) return; lastDraft = key;
    dcards.style.gridTemplateColumns = `repeat(${d.hand.length}, minmax(0, 1fr))`;
    dcards.innerHTML = d.hand.map((cp, i) => `<div class="dc${d.sel.includes(i) ? ' picked' : ''}${i === d.cur ? ' cur' : ''}${i === d.src ? ' src' : ''}" data-i="${i}">${cp ? cardHTML(cp, f.def(cp), icons, { full: true }) : '<div class="card gone"></div>'}</div>`).join('');
    const bonus = hk ? Math.round(HANDS[hk].b * T.pokerBonus * 100) : 0;
    dinfo.innerHTML = d.msg ? `<span class="warn">${esc(d.msg)}</span>` :
      `Picked ${pick.length} of ${f.room()} · ${hk ? `<b>${esc(HANDS[hk].n)}</b>${bonus ? ` +${bonus}% damage this bout` : ''}` : pick.length ? '<span class="warn">not a hand yet</span>' : 'pick cards that make a poker hand'} · draw ${f.pile.draw} · discard ${f.pile.discard}`;
    dhand.innerHTML = f.hand.map(cp => `<i class="${cp ? 'full' : ''}">${cp ? tagHTML(cp) : ''}</i>`).join('');
  }

  function update(f, dt, time) {
    // numbers and banners from the fight's events are handled in onEvent; here the steady parts
    const P = f.P, E = f.E;
    hp.style.width = (P.hp / P.max * 100) + '%'; hpT.textContent = `${Math.max(0, Math.ceil(P.hp))} / ${P.max}`;
    const flKey = f.FL.n + '|' + (f.FL.drinkT >= 0);
    if (flKey !== lastFl) { lastFl = flKey; fl.innerHTML = Array.from({ length: Math.max(f.FL.n, 0) }, () => '<i></i>').join('') || '<span>no flasks</span>'; fl.classList.toggle('drinking', f.FL.drinkT >= 0); }
    const ready = Math.min(1, f.boutT / f.boutMs);
    foc.style.width = (f.focus >= 0 ? f.focus * 100 : ready * 100) + '%';
    focBox.classList.toggle('ready', ready >= 1); focBox.classList.toggle('charging', f.focus >= 0);
    ename.textContent = (E.def.tier === 'boss' ? 'Boss · ' : E.def.tier === 'elite' ? 'Elite · ' : '') + E.def.name + (E.p2 ? ' · enraged' : '');
    root.classList.toggle('boss', E.def.tier === 'boss'); ehp.style.width = (E.hp / E.max * 100) + '%'; ehpT.textContent = Math.ceil(E.hp);
    p2m.style.left = ((E.def.phase2 ? E.def.phase2.at : 0) * 100) + '%'; p2m.hidden = !E.def.phase2 || E.p2;
    // posture bars over the fighters
    const kp = toStage(tileX(P.c), 1.05, tileZ(P.r)), fp = toStage(tileX(E.x), .3 + .82 * foeScale, tileZ(E.y));
    postK.hidden = !(P.post > 0 || P.gbrk > 0); place(postK, kp[0], kp[1]); postK.firstChild.style.width = (P.gbrk > 0 ? 100 : P.post) + '%'; postK.classList.toggle('broken', P.gbrk > 0);
    postF.hidden = !(E.post > 0 || E.broken > 0) || E.dead; place(postF, fp[0], fp[1]); postF.firstChild.style.width = (E.broken > 0 ? E.broken / E.brokenMax * 100 : E.post) + '%'; postF.classList.toggle('broken', E.broken > 0);
    const oc = toStage(tileX(P.c), 1.32, tileZ(P.r)); place(overCard, oc[0], oc[1]); overCard.hidden = f.draft.open || P.dead;
    drawHand(f); drawDraft(f);
    bannerT -= dt; if (bannerT <= 0) banner.classList.remove('on');
    const showTurn = f.intro > 0;
    turn.classList.toggle('on', showTurn);
    if (showTurn) { turn.firstChild.textContent = f.bouts > 1 ? 'Bout ' + f.bouts : 'Fight'; const hk = f.boutHand;
      turn.lastChild.textContent = hk && hk !== 'high' ? `${HANDS[hk].n} · +${Math.round(HANDS[hk].b * T.pokerBonus * 100)}% damage` : ''; }
  }

  function onEvent(e, f) {
    const P = f.P, E = f.E, kx = tileX(P.c), kz = tileZ(P.r), ex = tileX(E.x), ez = tileZ(E.y);
    switch (e.k) {
      case 'hit': num(ex, .25 + .7 * foeScale, ez, e.crit ? e.dmg + '!' : e.dmg, e.crit ? 'crit' : ''); break;
      case 'hurt': num(kx, .95, kz, e.dmg, 'hurt'); break;
      case 'chip': num(kx - .2, .75, kz, e.dmg, 'chip'); break;
      case 'burn': num(kx + .15, .9, kz, e.dmg, 'burn'); break;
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
  return { update, onEvent, setPress(fn) { press = fn; }, say, setFoeScale(s) { foeScale = s; } };
}
