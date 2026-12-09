/* Every out-of-fight screen, as DOM over the live 3D stage (the ash road shows through, blurred and dimmed).
   Screens never change the run: they call the callbacks they're given. Keyboard and pad move a focus ring spatially
   (input(action): up down left right to move, confirm to press, back to go back); the mouse and touch work too. */
import { cardHTML } from './hud.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const paras = t => String(t || '').split('\n\n').map(p => `<p>${esc(p)}</p>`).join('');
const NODE_ICON = { oath: '✦', fight: '⚔', elite: '☠', event: '?', shop: '⚖', camp: '♨', boss: '♛' };

export function createScreens({ stageEl, content, kitPortrait }) {
  const { CARDS, RELICS, CARD_ICONS, RELIC_ICONS } = content;
  const root = document.createElement('div'); root.className = 'scr'; root.hidden = true; stageEl.append(root);
  let cur = null, props = null, back = null, focusEl = null;
  const def = cp => { const c = CARDS[cp.id]; return c && cp.up && c.up ? { ...c, ...c.up } : c; };
  const card = (cp, o) => cardHTML(cp, def(cp), CARD_ICONS, o);
  const relicHTML = (id, extra = '') => { const r = RELICS[id] || { n: id, text: '' };
    return `<div class="relic r-${esc(r.rarity)}"><img src="${RELIC_ICONS[id] || ''}" alt=""><div><b>${esc(r.n)}</b><span>${esc(r.text)}</span>${extra}</div></div>`; };

  // ---- the run bar along the top of run screens ---------------------------------------------------------------------
  function bar(v) {
    if (!v) return '';
    return `<div class="rbar"><span class="hpb"><i style="width:${v.hp / v.maxHp * 100}%"></i><em>${v.hp} / ${v.maxHp}</em></span>
      <span class="flk">${Array.from({ length: v.flaskCap }, (_, i) => `<i class="${i < v.flasks ? 'on' : ''}"></i>`).join('')}</span>
      <span class="gold">◉ ${v.gold}</span><span class="lvl" title="Level ${v.level}${v.points ? `, ${v.points} to spend at a campfire` : ''}">Lv ${v.level}${v.points ? ` <b>+${v.points}</b>` : ''}</span>
      <span class="rel">${v.relics.map(id => `<img src="${RELIC_ICONS[id] || ''}" alt="${esc((RELICS[id] || {}).n)}" title="${esc((RELICS[id] || {}).n)}: ${esc((RELICS[id] || {}).text)}">`).join('')}</span>
      <span class="dk" title="Cards in your deck">▤ ${v.deck.length}</span></div>`;
  }

  // ---- focus ------------------------------------------------------------------------------------------------------------
  const focusables = () => [...root.querySelectorAll('[data-f]:not([disabled]):not(.off)')];
  function focus(el) {
    if (focusEl) focusEl.classList.remove('is-focus');
    focusEl = el || null; if (!el) return;
    el.classList.add('is-focus'); el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    if (cur === 'cardPick' && props.preview) renderPreview();
  }
  function move(dir) {
    const all = focusables(); if (!all.length) return;
    if (!focusEl || !all.includes(focusEl)) return focus(all[0]);
    const a = focusEl.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bd = Infinity;
    for (const el of all) { if (el === focusEl) continue; const b = el.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
      const along = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy, across = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
      if (along <= 4) continue; const d = along + across * 2.2; if (d < bd) { bd = d; best = el; } }
    if (best) focus(best);
  }
  function input(a) {
    if (root.hidden) return false;
    if (a === 'up' || a === 'down' || a === 'left' || a === 'right') { move(a); return true; }
    if (a === 'confirm') { if (focusEl) focusEl.click(); return true; }
    if (a === 'back') { if (back) back(); return true; }
    return false;
  }
  root.addEventListener('pointermove', e => { const el = e.target.closest('[data-f]'); if (el && el !== focusEl && !el.disabled) focus(el); });

  // ---- rendering a screen ---------------------------------------------------------------------------------------------
  function mount(html, { focusSel, onBack } = {}) {
    root.innerHTML = html; root.hidden = false; back = onBack || null; focusEl = null;
    root.querySelector('.panel')?.classList.add('enter');
    const f = (focusSel && root.querySelector(focusSel)) || focusables()[0]; focus(f);
  }
  const on = (sel, fn) => root.querySelectorAll(sel).forEach(el => el.addEventListener('click', e => { if (!el.disabled && !el.classList.contains('off')) fn(el, e); }));

  const S = {
    menu(p) {
      const date = r => new Date(r).toLocaleDateString();
      mount(`<div class="menu"><div class="title"><h1>The Ashen Road</h1><p>a road of ash, a stray, a long night</p></div>
        <nav>${p.saved ? `<button data-f data-a="continue">Continue <small>floor ${p.saved.floor + 1} · ${p.saved.hp} / ${p.saved.maxHp} HP</small></button>` : ''}
        <button data-f data-a="new">New Run</button><button data-f data-a="history"${p.hasHistory ? '' : ' disabled'}>History</button>
        <button data-f data-a="lab">Testing Grounds</button></nav></div>`);
      on('[data-a=continue]', () => p.onContinue()); on('[data-a=new]', () => p.onNewRun()); on('[data-a=history]', () => p.onHistory()); on('[data-a=lab]', () => p.onLab());
    },
    history(p) {
      const row = (r, i) => `<button class="hrow ${esc(r.result)}" data-f data-i="${i}"><span>${new Date(r.endedAt).toLocaleString()}</span><b>${r.result === 'victory' ? 'Victory' : r.result === 'defeat' ? 'Defeat' : 'Abandoned'}</b>
        <span>${r.floorsCleared} / 11 floors</span><span>${r.killedBy ? 'fell to ' + esc(r.killedBy) : r.result === 'victory' ? 'the Revenant falls' : ''}</span></button>
        <div class="hlog" hidden>${(r.log || []).map(l => `<div><b>${esc(l.floor)}</b> ${esc(l.title)}: ${esc(l.text)} <em>${esc(l.hpAfter)} HP</em></div>`).join('')}</div>`;
      mount(`<div class="panel wide"><h2>History</h2><div class="hist">${p.runs.length ? p.runs.map(row).join('') : '<p>No runs yet.</p>'}</div>
        <div class="foot"><button data-f data-a="back">Back</button></div></div>`, { onBack: p.onBack });
      on('.hrow', el => { const l = el.nextElementSibling; l.hidden = !l.hidden; }); on('[data-a=back]', () => p.onBack());
    },
    oath(p) {
      const k = p.kit, A = { vig: 'Vigor', res: 'Resolve', mig: 'Might', kin: 'Kindling', gra: 'Grace', dev: 'Devotion' };
      const step1 = () => {
        mount(`<div class="panel oath"><div class="who"><img class="portrait" src="${kitPortrait}" alt="Kit"></div>
          <div class="about"><p class="kicker">${esc(p.starter.n)}</p><h2>${esc(k.n)} <small>${esc(k.title)}</small></h2>
          <p class="stats">HP <b>${k.maxHp}</b> · Flasks <b>${k.flasks}</b></p>
          <div class="perk"><b>${esc(k.perk.n)}</b><span>${esc(k.perk.text)}</span></div>
          <div class="attrs">${Object.entries(k.attrs).map(([a, v]) => `<span>${A[a]} <b class="${v > 10 ? 'hi' : v < 10 ? 'lo' : ''}">${v}</b></span>`).join('')}</div>
          <p class="blurb">${esc(p.starter.blurb)}</p>
          <div class="foot"><button data-f data-a="back">Back</button><button data-f data-a="swear" class="go">Swear the oath</button></div></div></div>`, { focusSel: '[data-a=swear]', onBack: p.onBack });
        on('[data-a=swear]', step2); on('[data-a=back]', () => p.onBack());
      };
      const step2 = () => {
        mount(`<div class="panel"><h2>A parting gift</h2><p class="sub">Take one card into your deck.</p>
          <div class="cards">${p.bonus.map((cp, i) => `<button class="pick" data-f data-i="${i}">${card(cp, { full: true })}</button>`).join('')}</div>
          <div class="foot"><button data-f data-a="skip">Take nothing</button></div></div>`, { onBack: step1 });
        on('.pick', el => p.onConfirm(p.bonus[+el.dataset.i])); on('[data-a=skip]', () => p.onConfirm(null));
      };
      step1();
    },
    map(p) {
      const rows = p.view.map, n = rows.length;
      const pos = node => [(node.row + .5) / n * 100, (node.lane + .5) / 4 * 100];
      const byId = Object.fromEntries(rows.flat().map(x => [x.id, x]));
      const lines = rows.flat().flatMap(a => a.next.map(id => { const b = byId[id]; if (!b) return ''; const [x1, y1] = pos(a), [x2, y2] = pos(b);
        const lit = (a.state === 'done' || a.state === 'here') && (b.state === 'done' || b.state === 'here' || b.state === 'current');
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${lit ? 'lit' : ''}"/>`; })).join('');
      const nodes = rows.flat().map(x => { const [l, t] = pos(x);
        return `<button class="node ${x.type} ${x.state}" style="left:${l}%;top:${t}%" ${x.state === 'current' ? `data-f data-id="${x.id}"` : 'tabindex="-1"'} title="${esc(({ oath: 'Oath', fight: 'Fight', elite: 'Elite', event: 'Something on the road', shop: 'Pedlar', camp: 'Campfire', boss: 'Ashen Revenant' })[x.type])}"><span>${NODE_ICON[x.type]}</span></button>`; }).join('');
      mount(`${bar(p.view)}<div class="panel map"><div class="mh"><h2>The road</h2><p class="sub">${p.notice ? esc(p.notice) : 'Choose where to go next.'}</p></div>
        <div class="road"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${nodes}</div>
        <p class="legend2">⚔ fight · ☠ elite · ? event · ⚖ pedlar · ♨ campfire · ♛ the Revenant</p>
        ${p.levelUp ? `<div class="lvlup"><b>Level ${p.levelUp.to}</b><span>+${p.levelUp.pts} point${p.levelUp.pts === 1 ? '' : 's'} to spend at a campfire</span></div>` : ''}</div>`);
      on('.node[data-id]', el => p.onEnter(el.dataset.id));
    },
    reward(p) {
      mount(`${bar(p.view)}<div class="panel"><h2>${esc(p.title || 'Spoils')}</h2><p class="sub">${esc(p.prompt || 'Take one, or leave it all.')}</p>
        <div class="cards">${p.cards.map((cp, i) => `<button class="pick" data-f data-i="${i}">${card(cp, { full: true })}</button>`).join('')}
        ${p.relic ? `<button class="pick relic-pick" data-f data-a="relic">${relicHTML(p.relic, '<em>Relic</em>')}</button>` : ''}</div>
        <div class="foot"><button data-f data-a="skip">Take nothing</button></div></div>`);
      on('.pick[data-i]', el => p.onPick({ type: 'card', card: p.cards[+el.dataset.i] })); on('[data-a=relic]', () => p.onPick({ type: 'relic', id: p.relic })); on('[data-a=skip]', () => p.onPick(null));
    },
    event(p) {
      const ev = p.event;
      mount(`${bar(p.view)}<div class="panel event ${p.site || ''}"><h2>${esc(ev.title)}</h2><div class="body">${paras(ev.body)}</div>
        ${p.aside ? `<div class="aside"><button data-f data-a="aside">${esc(p.aside.label)} <small>Lv ${p.aside.badge}${p.aside.pts ? ` · ${p.aside.pts} to spend` : ''}</small></button></div>` : ''}
        <div class="choices">${ev.choices.map((c, i) => { const ok = p.canChoose(c);
          return `<button class="choice${ok.ok ? '' : ' off'}" data-f data-i="${i}" ${ok.ok ? '' : 'aria-disabled="true"'}><b>${esc(c.label)}</b>${c.hint ? `<span>${esc(c.hint)}</span>` : ''}${ok.ok ? '' : `<em>${esc(ok.why)}</em>`}</button>`; }).join('')}</div></div>`,
        { focusSel: '.choice:not(.off)' });
      on('.choice', el => p.onChoose(+el.dataset.i)); on('[data-a=aside]', () => p.aside.onPick());
    },
    eventResult(p) {
      const chip = c => c.card && def(c.card) ? `<span class="chip ${c.t}">${c.t === 'remove' ? '−' : c.t === 'upgrade' ? '▲' : '+'} ${esc(def(c.card).n)}${c.card.up ? '+' : ''}</span>` : c.id ? `<span class="chip relic">✦ ${esc((RELICS[c.id] || {}).n)}</span>` : '';
      mount(`${bar(p.view)}<div class="panel event ${p.site || ''}"><h2>${esc(p.event.title)}</h2><div class="body">${paras(p.text)}</div>
        ${p.mech ? `<p class="mech">${esc(p.mech)}</p>` : ''}<div class="chips">${(p.changes || []).map(chip).join('')}</div>
        <div class="foot"><button data-f data-a="go" class="go">Continue</button></div></div>`);
      on('[data-a=go]', () => p.onContinue());
    },
    cardPick(p) {
      mount(`${bar(p.view)}<div class="panel wide"><h2>${esc(p.title)}</h2><p class="sub">${esc(p.prompt || '')}</p>
        <div class="deckgrid">${p.deck.map((cp, i) => { const ok = !p.filter || p.filter(cp); return `<button class="pick${ok ? '' : ' off'}" data-f data-i="${i}">${card(cp)}</button>`; }).join('')}</div>
        <div class="preview"></div>
        <div class="foot">${p.cancellable ? '<button data-f data-a="cancel">Cancel</button>' : ''}</div></div>`, { onBack: p.cancellable ? () => p.onPick(null) : null });
      on('.pick', el => p.onPick(+el.dataset.i)); on('[data-a=cancel]', () => p.onPick(null));
    },
    shop(p) {
      const item = (it, i) => { const afford = p.view.gold >= it.price && !it.sold && (it.kind !== 'remove' || p.canRemove);
        const inner = it.kind === 'card' ? card(it.card, { full: true }) : it.kind === 'relic' ? relicHTML(it.id) : `<div class="remove"><b>${esc(p.site.removeName || 'Remove a card')}</b><span>Take one card out of your deck.</span></div>`;
        return `<button class="pick ware${it.sold ? ' sold' : ''}${afford ? '' : ' off'}" data-f data-i="${i}">${inner}<span class="price">${it.sold ? 'sold' : '◉ ' + it.price}</span></button>`; };
      mount(`${bar(p.view)}<div class="panel shop"><h2>${esc(p.site.title)}</h2><p class="sub">${esc(p.site.label || 'Coin for cards.')}</p>
        <div class="cards">${p.items.map(item).join('')}</div>
        <div class="foot"><button data-f data-a="leave" class="go">Move on</button></div></div>`, { focusSel: p.focus != null ? `.ware[data-i="${p.focus}"]` : null });
      on('.ware', el => p.onBuy(+el.dataset.i)); on('[data-a=leave]', () => p.onLeave());
    },
    summary(p) {
      const r = p.rec, st = r.stats || {}, t = Math.round((st.timeMs || 0) / 1000);
      mount(`<div class="panel wide summary ${esc(r.result)}"><h2>${r.result === 'victory' ? 'The Revenant falls' : r.result === 'defeat' ? 'Fallen on the road' : 'Abandoned'}</h2>
        <p class="sub">${r.floorsCleared} of ${p.nrows} floors · ${Math.floor(t / 60)}m ${t % 60}s · ${st.dealt || 0} dealt · ${st.taken || 0} taken · ${st.parries || 0} deflects${r.killedBy ? ` · fell to ${esc(r.killedBy)}` : ''}${r.result === 'defeat' && r.gold ? ` · ${r.gold} gold left where you fell` : ''}</p>
        <div class="hlog open">${(r.log || []).map(l => `<div><b>${esc(l.floor)}</b> ${esc(l.title)}: ${esc(l.text)} <em>${esc(l.hpAfter)} HP</em></div>`).join('')}</div>
        <div class="chips">${r.deck.map(n => `<span class="chip">${esc(n)}</span>`).join('')}</div>
        <div class="chips">${r.relics.map(id => `<span class="chip relic">✦ ${esc((RELICS[id] || {}).n)}</span>`).join('')}</div>
        <div class="foot"><button data-f data-a="done" class="go">Continue</button></div></div>`);
      on('[data-a=done]', () => p.onDone());
    },
  };

  function renderPreview() {
    const el = root.querySelector('.preview'); if (!el) return;
    const i = focusEl && focusEl.dataset.i != null ? +focusEl.dataset.i : -1, cp = props.deck[i];
    el.innerHTML = cp && (!props.filter || props.filter(cp)) ? `<div class="pv">${card(cp, { full: true })}<span>→</span>${card(props.preview(cp), { full: true })}</div>` : '';
  }

  return {
    show(name, p) { cur = name; props = p; S[name](p); },
    hide() { root.hidden = true; root.innerHTML = ''; cur = null; focusEl = null; },
    input, get current() { return root.hidden ? null : cur; }, get focused() { return focusEl; },
  };
}
