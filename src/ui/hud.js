/* The fight's HUD, drawn as DOM over the stage: Kit's HP, flasks and Focus meter (top left), the enemy's name and HP
   (bottom), posture bars over each fighter, damage numbers, banners, the TURN banner, the hand row under the stage,
   the selected card over Kit's head. The Focus meter fills toward Focus, then counts down the opponent's freeze.
   It reads the fight and sends input back through press(). */
import * as THREE from 'three';
import { W, H } from '../render/pipeline.js';
import { tileX, tileZ } from '../combat/grid.js';
import { T } from '../tuning.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

export function cardHTML(cp, c, icons) {
  if (!c) return '<div class="card empty"></div>';
  const big = c.unplayable ? '—' : c.dmg ? `${c.dmg}${c.hits > 1 ? '×' + c.hits : ''}` : c.heal ? `+${c.heal}` : c.guard ? `${Math.round(c.guard * 100)}%` : c.step ? (c.step > 0 ? '→' : '←') : '✦';
  const icon = icons[cp.id] ? `<img src="${icons[cp.id]}" alt="" draggable="false">` : '';
  return `<div class="card r-${esc(c.rarity || 'common')}${cp.up ? ' up' : ''}${cp.parts ? ' fused' : ''}" style="--c:${esc(c.c || '#e0bf62')}">
    <div class="ic">${icon}</div><div class="nm">${esc(c.n)}${cp.up ? '+' : ''}</div>
    <div class="big">${esc(big)}</div></div>`;   // name, icon and damage only: card info (I, Y, right-click) has the rest
}

export function createHud({ stageEl, handEl, canvas, pipe, rig, icons }) {
  const root = el('div', 'hud'); stageEl.append(root);
  root.innerHTML = `
    <div class="hud-kit"><div class="who">Kit</div>
      <div class="bar hp"><i></i><span></span></div>
      <div class="row"><div class="flasks"></div><div class="focus" title="Focus: hold the flask button once it fills to freeze the opponent"><i></i><span>FOCUS</span></div></div></div>
    <div class="hud-foe"><div class="who"></div><div class="bar ehp"><i></i><em class="p2mark"></em><span></span></div></div>
    <div class="post kit"><i></i></div><div class="post foe"><i></i></div>
    <div class="over-card"></div>
    <div class="nums"></div>
    <div class="banner"></div>
    <div class="turn"><b></b><span></span></div>`;
  const $ = s => root.querySelector(s);
  const hp = $('.hp i'), hpT = $('.hp span'), fl = $('.flasks'), foc = $('.focus i'), focBox = $('.focus');
  const ehp = $('.ehp i'), ehpT = $('.ehp span'), ename = $('.hud-foe .who'), p2m = $('.p2mark');
  const postK = $('.post.kit'), postF = $('.post.foe'), overCard = $('.over-card'), nums = $('.nums'), banner = $('.banner');
  const turn = $('.turn'), focLabel = $('.focus span');
  handEl.innerHTML = Array.from({ length: 5 }, (_, i) => `<button type="button" class="slot" data-i="${i}" aria-label="Card slot ${i + 1}"></button>`).join('');
  const slots = [...handEl.children];
  let press = () => {};
  slots.forEach((b, i) => { b.addEventListener('click', () => press('s' + i)); b.addEventListener('contextmenu', e => { e.preventDefault(); press('__info' + i); }); });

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

  let lastHand = '', lastFl = '';
  function drawHand(f) {
    const key = f.hand.map(c => c ? c.uid + (c.up ? '+' : '') : '-').join(',') + '|' + f.sel;
    if (key === lastHand) return; lastHand = key;
    const n = f.hand.length; handEl.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`; handEl.style.maxWidth = n * 128 + 'px';
    slots.forEach((b, i) => { b.hidden = i >= f.hand.length; if (b.hidden) return; const cp = f.hand[i]; b.innerHTML = `<span class="k">${i + 1}</span>` + cardHTML(cp, f.def(cp), icons); b.classList.toggle('sel', i === f.sel && !!cp); });
    const cp = f.hand[f.sel]; overCard.innerHTML = cp && icons[cp.id] ? `<img src="${icons[cp.id]}" alt="">` : '';
  }
  function update(f, dt, time) {
    // numbers and banners from the fight's events are handled in onEvent; here the steady parts
    const P = f.P, E = f.E;
    hp.style.width = (P.hp / P.max * 100) + '%'; hpT.textContent = `${Math.max(0, Math.ceil(P.hp))} / ${P.max}`;
    const flKey = f.FL.n + '|' + (f.FL.drinkT >= 0);
    if (flKey !== lastFl) { lastFl = flKey; fl.innerHTML = Array.from({ length: Math.max(f.FL.n, 0) }, () => '<i></i>').join('') || '<span>no flasks</span>'; fl.classList.toggle('drinking', f.FL.drinkT >= 0); }
    const ready = Math.min(1, f.boutT / f.boutMs), fz = f.frozen > 0;
    foc.style.width = (fz ? f.frozen / Math.max(1, T.focusFreeze) * 100 : f.focus >= 0 ? f.focus * 100 : ready * 100) + '%';
    focBox.classList.toggle('ready', ready >= 1 && !fz); focBox.classList.toggle('charging', f.focus >= 0); focBox.classList.toggle('frozen', fz);
    focLabel.textContent = fz ? 'FROZEN ' + (f.frozen / 1000).toFixed(1) + 's' : 'FOCUS';
    ename.textContent = (E.def.tier === 'boss' ? 'Boss · ' : E.def.tier === 'elite' ? 'Elite · ' : '') + E.def.name + (E.p2 ? ' · enraged' : '');
    root.classList.toggle('boss', E.def.tier === 'boss'); ehp.style.width = (E.hp / E.max * 100) + '%'; ehpT.textContent = Math.ceil(E.hp);
    p2m.style.left = ((E.def.phase2 ? E.def.phase2.at : 0) * 100) + '%'; p2m.hidden = !E.def.phase2 || E.p2;
    // posture bars over the fighters
    const kp = toStage(tileX(P.c), 1.05, tileZ(P.r)), fp = toStage(tileX(E.x), .3 + .82 * foeScale, tileZ(E.y));
    postK.hidden = !(P.post > 0 || P.gbrk > 0); place(postK, kp[0], kp[1]); postK.firstChild.style.width = (P.gbrk > 0 ? 100 : P.post) + '%'; postK.classList.toggle('broken', P.gbrk > 0);
    postF.hidden = !(E.post > 0 || E.broken > 0) || E.dead; place(postF, fp[0], fp[1]); postF.firstChild.style.width = (E.broken > 0 ? E.broken / E.brokenMax * 100 : E.post) + '%'; postF.classList.toggle('broken', E.broken > 0);
    const oc = toStage(tileX(P.c), 1.32, tileZ(P.r)); place(overCard, oc[0], oc[1]); overCard.hidden = P.dead;
    drawHand(f);
    bannerT -= dt; if (bannerT <= 0) banner.classList.remove('on');
    const showTurn = f.intro > 0;
    turn.classList.toggle('on', showTurn);
    if (showTurn) { turn.firstChild.textContent = 'Fight'; turn.lastChild.textContent = ''; }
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
      case 'freeze': num(ex, .45 + .8 * foeScale, ez, 'FROZEN', 'frozen'); break;
      case 'drawn': { const b = slots[e.slot]; if (b) { b.classList.remove('drawn'); void b.offsetWidth; b.classList.add('drawn'); } break; }
      case 'banner': say(e.text, e.big); break;
      case 'nope': { const b = slots[e.slot]; if (b) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); } break; }
    }
  }
  let foeScale = 1;
  return { update, onEvent, setPress(fn) { press = fn; }, say, setFoeScale(s) { foeScale = s; } };
}
