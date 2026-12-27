import { cardHTML } from './hud.js';
import { DW, DH } from './carddemo.js';
import { codeLabel } from '../combat/codes.js';
import { T } from '../tuning.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const paras = t => String(t || '').split('\n\n').map(p => `<p>${esc(p)}</p>`).join('');
const PIX = {
  sconce: ['#########', '.#ooooo#.', '..#####..', '....#....', '....#....', '.#######.', '....#....', '....#....', '...###...'],
  oath: [".....###.....", ".....#o#.....", ".....###.....", "......#......", "......#......", ".####ooo####.", "..##.#o#.##..", ".....#o#.....", ".....#o#.....", ".....#o#.....", ".....#o#.....", "......#......", "...#######..."],
  fight: ["#...........#", ".#.........#.", "..#.......#..", "...#.....#...", "....#...#....", ".....#.#.....", "..#...#...#..", "...#.#.#.#...", "....#...#....", "...#.#.#.#...", "..#...#...#..", "##.........##", "##.........##"],
  elite: ["#...........#", "##.........##", ".##.#####.##.", "..##ooooo##..", "...#o###o#...", "..#o#.#.#o#..", "..#o#####o#..", "..#oo#.#oo#..", "...#ooooo#...", "....#o#o#....", "....#####....", ".............", "............."],
  event: ["....#####....", "...##...##...", "...##...##...", "........##...", ".......##....", "......##.....", "......##.....", "......##.....", ".............", "......##.....", "......##.....", ".............", "............."],
  shop: ["......#......", "....#####....", ".....###.....", "....#ooo#....", "...#ooooo#...", "..#ooooooo#..", ".#oooo#oooo#.", ".#ooo###ooo#.", ".#oooo#oooo#.", ".#ooooooooo#.", "..#ooooooo#..", "...#######...", "............."],
  camp: ["......#......", ".....##......", ".....##.#....", "....###o#....", "....#oo##....", "...##ooo##...", "...#ooooo#...", "...#oo#oo#...", "....#####....", ".##.......##.", "...##...##...", ".....###.....", "...##...##..."],
  boss: ["#...........#", "##.........##", ".##.......##.", "..##.....##..", "..#########..", ".###########.", ".##..###..##.", ".##..###..##.", ".###########.", "..####.####..", "...#######...", "...#.#.#.#...", "............."],
  door: ["....#####....", "...#ooooo#...", "..#ooooooo#..", "..#o#o#o#o#..", "..#o#o#o#o#..", "..#ooooo#o#..", "..#o#o#o#o#..", "..#o#o#o#o#..", "..#o#o#o#o#..", "..#ooooooo#..", "..#########..", ".............", "............."],
  check: ["......", ".....#", "....##", "#..##.", "####..", ".##..."],
  lock: [".###.", "#...#", "#...#", "#####", "##o##", "##o##", "#####"],
  stain: ["..##..#", ".####..", "######.", ".######", "#.####.", "..##...", ".#..#.."],
};
function pix(name, cls = '') {
  const rows = PIX[name], w = rows[0].length, h = rows.length; let r = '';
  rows.forEach((row, y) => { for (let x = 0; x < w;) { const ch = row[x]; if (ch === '.') { x++; continue; } let x2 = x; while (x2 < w && row[x2] === ch) x2++;
    r += `<rect x="${x}" y="${y}" width="${x2 - x}" height="1"${ch === 'o' ? ' class="p2"' : ''}/>`; x = x2; } });
  return `<svg class="pix ${cls}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true" fill="currentColor">${r}</svg>`;
}
const NODE_NAME = { oath: 'Oath', fight: 'Fight', elite: 'Elite', event: 'Event', door: 'Door', shop: 'Pedlar', camp: 'Campfire', boss: 'Boss', fog: 'Hidden' };
const bossFalls = r => `${(r.lastBoss || 'The Revenant').replace(/^the /i, 'The ')} falls`;
const gcol = n => n.row - 1, grow = n => (n.type === 'oath' || n.type === 'boss' ? 1 : Math.max(0, Math.min(2, Math.round(n.lane))));
const nodeLabel = n => `${n.name || NODE_NAME[n.type] || n.type}${n.stain ? `, your bloodstain: ${n.stain} gold` : ''}`;
function gridLinks(all) {
  const byId = Object.fromEntries(all.map(n => [n.id, n])), seen = s => s === 'here' || s === 'done';
  return all.flatMap(n => n.state === 'fog' ? [] : (n.next || []).map(id => byId[id]).filter(m => m && m.state !== 'fog').map(m => ({
    k: n.state === 'here' && m.state === 'current' ? 'live' : seen(n.state) && seen(m.state) ? 'done' : n.state === 'passed' || seen(n.state) ? 'gone' : 'ahead',
    a: [gcol(n), grow(n)], b: [gcol(m), grow(m)] })));
}
export function gridFlat(rows, chibi) {
  const all = rows.flat(), at = (c, r) => all.find(n => gcol(n) === c && grow(n) === r);
  let h = '';
  for (let c = -1; c <= 6; c++) for (let r = 0; r < 3; r++) {
    const n = at(c, r), board = c >= 0 && c < 6;
    if (!board && r !== 1) continue;
    const st = n ? n.state : 'none', here = st === 'here', ty = n ? n.type : 'none';
    const icon = here ? `<img class="ghead" src="${chibi}" alt="">` : n && ty !== 'oath' && ty !== 'fog' ? pix(ty, 'nico') : '';
    h += `<div class="gcell${board ? ' slab' : ''} t-${ty} s-${st}" style="grid-column:${c + 2};grid-row:${r + 1}" ${n ? `aria-label="${esc(here ? 'Kit is here' : nodeLabel(n))}"` : ''}>${icon}${st === 'done' ? `<span class="nmark">${pix('check')}</span>` : ''}${n && n.stain ? `<span class="nstain">${pix('stain')}</span>` : ''}</div>`;
  }
  const lines = gridLinks(all).map(({ k, a, b }) => { const ax = a[0] + 1.5, ay = a[1] + .5, bx = b[0] + 1.5, by = b[1] + .5, d = Math.hypot(bx - ax, by - ay), u = Math.min(.45, .26 / d);
    return `<line class="${k}" x1="${(ax + (bx - ax) * u).toFixed(3)}" y1="${(ay + (by - ay) * u).toFixed(3)}" x2="${(bx - (bx - ax) * u).toFixed(3)}" y2="${(by - (by - ay) * u).toFixed(3)}"/>`; }).join('');
  return `<div class="gridflat">${h}<svg class="glinks" viewBox="0 0 8 3" preserveAspectRatio="none" aria-hidden="true">${lines}</svg></div>`;
}
export const ASC_TEXT = ['', 'Enemies deal 15% more damage.', 'Enemies have 15% more HP.', 'One fewer flask charge.', 'Resting heals a third less.', 'Elites and the boss hit 20% harder still.'];

export function createScreens({ stageEl, content, hero, demo, chibi = () => '', sound = () => {} }) {
  const { CARDS, RELICS, CARD_ICONS, RELIC_ICONS } = content;
  const def = cp => { const c = CARDS[cp.id]; return c && cp.up && c.up ? { ...c, ...c.up } : c; };
  const relicHTML = (id, extra = '') => { const r = RELICS[id] || { n: id, text: '' };
    return `<div class="relic r-${esc(r.rarity)}"><img src="${RELIC_ICONS[id] || ''}" alt=""><div><b>${esc(r.n)}</b><span>${esc(r.text)}</span>${extra}</div></div>`; };
  let hooks = {};
  const layers = [];

  function makeLayer(cls) {
    const el = document.createElement('div'); el.className = cls; el.hidden = true; stageEl.append(el);
    const L = { el, name: null, props: null, back: null, focusEl: null, cards: [], onClose: null };
    L.card = (cp, o) => { L.cards.push(cp); return cardHTML(cp, def(cp), CARD_ICONS, o).replace('<div class="card', `<div data-ci="${L.cards.length - 1}" class="card`); };
    L.mount = (html, { focusSel, onBack } = {}) => {
      L.cards = []; el.innerHTML = typeof html === 'function' ? html() : html; el.hidden = false; L.back = onBack || null; L.focusEl = null; L.onInfo = null; L.onFocus = null;
      el.querySelector('.panel')?.classList.add('enter');
      focus(L, (focusSel && el.querySelector(focusSel)) || focusables(L)[0]);
    };
    L.on = (sel, fn) => el.querySelectorAll(sel).forEach(x => x.addEventListener('click', e => {
      if (!x.disabled && !x.classList.contains('off')) { sound(clickSound(L, x)); fn(x, e); }
      else if (L.name === 'shop' && x.matches('.ware')) sound('not_enough_gold');
    }));
    el.addEventListener('pointermove', e => { const x = e.target.closest('[data-f]'); if (x && x !== L.focusEl && !x.disabled) focus(L, x, false); });
    el.addEventListener('contextmenu', e => { const x = e.target.closest('[data-ci]') || e.target.closest('[data-f]')?.querySelector('[data-ci]'); if (x) { e.preventDefault(); openInfo(L.cards[+x.dataset.ci]); } });
    el.addEventListener('click', e => { const b = e.target.closest('[data-bar]'); if (b && hooks[b.dataset.bar]) { e.stopPropagation(); hooks[b.dataset.bar](b.dataset.arg); } });
    return L;
  }
  const base = makeLayer('scr'); layers.push(base);
  const top = () => layers[layers.length - 1];

  function bar(v) {
    if (!v) return '';
    const rel = id => RELICS[id] || {};
    return `<div class="rbar"><span class="hpb" title="Health"><i style="width:${v.hp / v.maxHp * 100}%"></i><em>${v.hp} / ${v.maxHp}</em></span>
      <span class="flk" title="Flask charges: ${v.flasks} of ${v.flaskCap}">${Array.from({ length: v.flaskCap }, (_, i) => `<i class="${i < v.flasks ? 'on' : ''}"></i>`).join('')}</span>
      <span class="gold" title="Gold">◉ ${v.gold}</span>
      <button type="button" class="tb lvl" data-bar="level" title="Level ${v.level}${v.points ? `: ${v.points} point${v.points === 1 ? '' : 's'} to spend at a campfire` : ''}">Lv ${v.level}${v.points ? ` <b>+${v.points}</b>` : ''}</button>
      ${v.asc ? `<span class="ascb" title="Ascension ${v.asc}">A${v.asc}</span>` : ''}
      <span class="rel">${v.relics.map(id => `<button type="button" class="tb" data-bar="relics" data-arg="${esc(id)}" title="${esc(rel(id).n)}: ${esc(rel(id).text)}"><img src="${RELIC_ICONS[id] || ''}" alt="${esc(rel(id).n)}"></button>`).join('')}</span>
      <button type="button" class="tb mapb" data-bar="map" title="The road (M)">⌖</button>
      <button type="button" class="tb dk" data-bar="deck" title="Your deck (Tab)">▤ ${v.deck.length}</button></div>`;
  }

  function clickSound(L, x) {
    const a = x.dataset.a, n = L.name;
    if (x.dataset.snd) return x.dataset.snd;
    if (a === 'back' || a === 'cancel') return 'back_cancel';
    if (n === 'map' && x.matches('.node')) return 'choose_node';
    if (n === 'reward') return a === 'relic' ? 'gain_relic' : a === 'skip' ? 'skip' : x.matches('.pick') ? 'pick_card' : 'confirm';
    if (n === 'event' && x.matches('.choice')) { const ev = L.props.event;
      return ev && ev.id === 'campfire' && ev.choices.length === 3 ? ['rest_heal', 'smith_upgrade', 'dig'][+x.dataset.i] : 'choose_option'; }
    if (n === 'shop' && x.matches('.ware')) { const it = L.props.items[+x.dataset.i]; return it && it.kind === 'remove' ? 'remove_card' : 'buy'; }
    if (n === 'attune' && a === 'plus') return 'attune_point';
    if (n === 'settings') return a === 'vol' || a === 'mus' ? 'settings_slider_tick' : 'settings_toggle';
    return 'confirm';
  }

  const focusables = L => [...L.el.querySelectorAll('[data-f]:not([disabled]):not(.off)')];
  function focus(L, el, scroll = true) {
    if (L.focusEl) L.focusEl.classList.remove('is-focus');
    L.focusEl = el || null; if (!el) return;
    el.classList.add('is-focus');
    const rv = el.closest?.('.roadview');
    if (rv && rv._show) { if (scroll) rv._show(el); } else if (scroll) el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    if (L.onFocus) L.onFocus(el);
    if (L.name === 'cardPick' && L.props.preview) renderPreview(L);
  }
  function move(L, dir) {
    const all = focusables(L); if (!all.length) return;
    if (!L.focusEl || !all.includes(L.focusEl)) return focus(L, all[0]);
    if (L.focusEl.dataset.step && (dir === 'left' || dir === 'right')) { sound('settings_slider_tick'); return L.focusEl.dispatchEvent(new CustomEvent('step', { detail: dir === 'left' ? -1 : 1 })); }
    const a = L.focusEl.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bd = Infinity;
    for (const el of all) { if (el === L.focusEl) continue; const b = el.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
      const along = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy, across = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
      if (along <= 4) continue; const d = along + across * 2.2; if (d < bd) { bd = d; best = el; } }
    if (best) { sound(best.closest('.roadview') || best.matches('.gnode') ? 'move_node' : 'cursor_move'); focus(L, best); }
  }
  function input(a) {
    const L = top(); if (L.el.hidden) return false;
    if (a === 'up' || a === 'down' || a === 'left' || a === 'right') { move(L, a); return true; }
    if (a === 'confirm') { if (L.focusEl) L.focusEl.click(); return true; }
    if (a === 'back' || a === 'esc') { if (L.back) { sound('back_cancel'); L.back(); } return true; }
    if (a === 'info' && L.onInfo && L.onInfo()) return true;
    if (a === 'info') { const x = L.focusEl && (L.focusEl.matches('[data-ci]') ? L.focusEl : L.focusEl.querySelector('[data-ci]')); if (x) { openInfo(L.cards[+x.dataset.ci]); return true; } }
    return false;
  }
  function openInfo(cp) { if (cp && def(cp)) push('cardInfo', { cp }); }

  function road(rows, pick) {
    const n = rows.length, all = rows.flat(), by = Object.fromEntries(all.map(x => [x.id, x]));
    const X = r => 4 + r / Math.max(1, n - 1) * 92, Y = l => 13 + l / 3 * 74, on = s => s === 'done' || s === 'here';
    const lines = all.flatMap(a => a.next.map(id => { const b = by[id]; if (!b) return '';
      const cls = on(a.state) && on(b.state) ? 'path' : a.state === 'here' && b.state === 'current' ? 'open' : a.state === 'passed' || b.state === 'passed' ? 'gone' : '';
      return `<line class="${cls}" x1="${X(a.row)}" y1="${Y(a.lane)}" x2="${X(b.row)}" y2="${Y(b.lane)}" vector-effect="non-scaling-stroke"/>`; })).join('');
    const nodes = all.map(x => {
      const live = pick && x.state === 'current', name = x.name || NODE_NAME[x.type];
      return `<button type="button" class="node t-${x.type} s-${x.state}" style="--x:${X(x.row)};--y:${Y(x.lane)}" ${live ? `data-f data-id="${x.id}"` : 'tabindex="-1"'} aria-label="${esc(name)}${x.stain ? `, your bloodstain: ${x.stain} gold` : ''}">
        <span class="dia" aria-hidden="true"></span>${pix(x.type, 'nico')}${x.state === 'done' ? `<span class="nmark">${pix('check')}</span>` : ''}
        ${x.stain ? `<span class="nstain" title="Your bloodstain: ${x.stain} gold">${pix('stain')}</span>` : ''}</button>`; }).join('');
    return `<div class="roadview"><div class="road" style="width:${Math.max(1, T.mapWidth) * 100}%"><svg class="edges" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${nodes}</div></div>`;
  }
  function panRoad(L) {
    const v = L.el.querySelector('.roadview'); if (!v) return;
    const at = v.querySelector('.node.s-here') || v.querySelector('.node.s-current');
    if (at) v.scrollLeft = Math.max(0, at.offsetLeft - v.clientWidth * .3);
    const edges = () => { const m = v.scrollWidth - v.clientWidth; v.classList.toggle('pan-l', v.scrollLeft > 2); v.classList.toggle('pan-r', v.scrollLeft < m - 2); };
    edges(); v.addEventListener('scroll', edges);
    const max = () => v.scrollWidth - v.clientWidth, clamp = x => Math.max(0, Math.min(max(), x));
    let pos = v.scrollLeft, target = pos, prev = performance.now();
    let panSnd = 0; const panSound = () => { const n = performance.now(); if (n - panSnd > 320) { panSnd = n; sound('pan'); } };
    v.addEventListener('wheel', e => { e.preventDefault(); if (e.deltaY) { const t0 = target; target = clamp(target + (e.deltaY < 0 ? 1 : -1) * v.clientWidth * T.mapStep); if (target !== t0) panSound(); } }, { passive: false });
    v._nudge = px => { const t0 = target; target = clamp(target + px); if (Math.abs(target - t0) > .5) panSound(); };
    v._show = el => { const m = v.clientWidth * .15, x = el.offsetLeft;
      if (x < target + m) target = clamp(x - m); else if (x > target + v.clientWidth - m) target = clamp(x - v.clientWidth + m); };
    const step = now => { if (!v.isConnected) return;
      const dt = Math.min(100, now - prev); prev = now;
      if (Math.abs(target - pos) > .3) { pos += (target - pos) * (1 - Math.exp(-dt / Math.max(1, T.mapEase))); v.scrollLeft = pos; }
      else if (pos !== target) { pos = target; v.scrollLeft = pos; }
      requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }


  let menuPage = 'root';
  const S = {
    menu(p, L) {
      L.mount(`<div class="menu"><div class="title"><h1>Untitled: <span class="subt">You Can/not Die</span></h1></div>
        <nav></nav></div>`);
      const PAGES = {
        root: [['play', 'New Run', () => page('play')], ['options', 'Options', () => page('options')]],
        play: [p.saved && ['continue', 'Continue', p.onContinue], ['new', 'Start New Run', p.onNewRun], ['minigames', 'Future Events', p.onMinigames]].filter(Boolean),
        options: [['history', 'History', p.onHistory, !p.hasHistory], ['achievements', 'Achievements', p.onAchievements], ['minigames', 'Future Events', p.onMinigames], ['lab', 'Testing Grounds', p.onLab], ['settings', 'Settings', p.onSettings]],
      };
      const nav = L.el.querySelector('.menu nav');
      function page(name, at) {
        menuPage = name; const items = name === 'root' ? PAGES.root : [...PAGES[name], ['back', 'Back', () => page('root', name)]];
        nav.innerHTML = items.map(([id, label, , off]) => `<button type="button" data-f data-a="${id}"${off ? ' disabled' : ''}><span class="msc" aria-hidden="true"><i class="glow"></i><i class="fl"></i>${pix('sconce', 'iron')}</span><span class="mt">${label}</span></button>`).join('');
        for (const [id, , run] of items) L.on(`.menu nav [data-a=${id}]`, () => run());
        L.back = name === 'root' ? null : () => page('root', name);
        focus(L, (at && nav.querySelector(`[data-a=${at}]:not([disabled])`)) || focusables(L)[0]);
      }
      const holds = n => PAGES[n].some(x => x[0] === p.focus);
      page(!p.focus ? 'root' : holds(menuPage) ? menuPage : ['play', 'options'].find(holds) || 'root', p.focus);
    },
    history(p, L) {
      const row = (r, i) => `<button class="hrow ${esc(r.result)}" data-f data-i="${i}"><span>${new Date(r.endedAt).toLocaleString()}</span><b>${r.result === 'victory' ? 'Victory' : r.result === 'defeat' ? 'Defeat' : 'Abandoned'}${r.asc ? ` <small>A${r.asc}</small>` : ''}</b>
        <span>${r.floorsCleared} / ${r.floors || 11} floors</span><span>${r.killedBy ? 'fell to ' + esc(r.killedBy) : r.result === 'victory' ? esc(bossFalls(r)).replace(/^The /, 'the ') : ''}</span></button>
        <div class="hlog" hidden>${(r.log || []).map(l => `<div><b>${esc(l.floor)}</b> ${esc(l.title)}: ${esc(l.text)} <em>${esc(l.hpAfter)} HP</em></div>`).join('')}</div>`;
      L.mount(`<div class="panel wide"><h2>History</h2><div class="hist">${p.runs.length ? p.runs.map(row).join('') : '<p>No runs yet.</p>'}</div>
        <div class="foot"><button data-f data-a="back">Back</button></div></div>`, { onBack: p.onBack });
      L.on('.hrow', el => { const l = el.nextElementSibling; l.hidden = !l.hidden; }); L.on('[data-a=back]', () => p.onBack());
    },
    minigames(p, L) {
      const row = g => `<button class="mgrow" data-f data-g="${esc(g.id)}"><b>${esc(g.n)}</b><span>${esc(g.text)}</span><small>${esc(g.rule)}</small></button>`;
      L.mount(`<div class="panel wide"><h2>Future Events</h2><div class="mgs">${p.list.map(row).join('')}</div>
        <div class="foot"><button data-f data-a="back">Back</button></div></div>`, { focusSel: p.focus ? `[data-g="${p.focus}"]` : null, onBack: p.onBack });
      L.on('.mgrow', el => p.onPick(el.dataset.g)); L.on('[data-a=back]', () => p.onBack());
    },
    achievements(p, L) {
      const got = p.list.filter(a => a.at).length;
      const row = a => `<div class="arow${a.at ? ' got' : ''}" data-f><span class="aico">${pix(a.at ? 'check' : 'lock')}</span><span class="atx"><b>${esc(a.name)}</b><small>${esc(a.text)}</small></span>
        <em>${a.at ? new Date(a.at).toLocaleDateString() : a.progress != null ? `${a.progress} / ${a.n}` : 'Locked'}</em></div>`;
      L.mount(`<div class="panel wide"><h2>Achievements <small class="acount">${got} / ${p.list.length}</small></h2><div class="achs">${p.list.map(row).join('')}</div>
        <div class="foot"><button data-f data-a="back">Back</button></div></div>`, { onBack: p.onBack });
      L.on('[data-a=back]', () => p.onBack());
    },
    ascension(p, L) {
      const rules = k => (k ? Array.from({ length: k }, (_, i) => ASC_TEXT[i + 1]).join(' ') : 'The road as it is.');
      L.mount(`<div class="panel asc"><h2>Ascension</h2>
        <div class="ascs">${Array.from({ length: p.max + 1 }, (_, k) => `<button data-f data-k="${k}">${k ? `Ascension ${k}` : 'Off'}</button>`).join('')}</div>
        <p class="sub ascd">${esc(rules(p.pick))}</p>
        <div class="foot"><button data-f data-a="back">Back</button></div></div>`, { focusSel: `[data-k="${p.pick}"]`, onBack: p.onBack });
      const d = L.el.querySelector('.ascd');
      L.onFocus = el => { if (el && el.dataset.k != null) d.textContent = rules(+el.dataset.k); };
      L.on('[data-k]', el => p.onPick(+el.dataset.k)); L.on('[data-a=back]', () => p.onBack());
    },
    oath(p, L) {
      const k = p.kit;
      const step1 = (focusSel = '[data-a=swear]') => {
        L.mount(`<div class="panel oath"><div class="who"><img class="portrait" src="${hero.portrait()}" alt="${esc(hero.def.n)}"></div>
          <div class="about">${p.asc ? `<p class="kicker">Ascension ${p.asc}</p>` : ''}<div class="heroes"><button type="button" data-f data-a="hprev" aria-label="Previous character">‹</button><h2>${esc(hero.def.n)}</h2><button type="button" data-f data-a="hnext" aria-label="Next character">›</button></div>
          <p class="stats">HP <b>${k.maxHp}</b> · Flasks <b>${k.flasks}</b></p>
          <div class="perk"><b>${esc(k.perk.n)}</b><span>${esc(k.perk.text)}</span></div>
          <div class="foot"><button data-f data-a="back">Back</button><button data-f data-a="swear" class="go">Swear the oath</button></div></div></div>`, { focusSel, onBack: p.onBack });
        for (const [a, d] of [['hprev', -1], ['hnext', 1]]) L.on(`[data-a=${a}]`, () => { hero.turn(d); step1(`[data-a=${a}]`); });
        L.on('[data-a=swear]', () => (p.bonus.length ? step2() : p.onConfirm(null))); L.on('[data-a=back]', () => p.onBack());
      };
      const step2 = () => {
        L.mount(() => `<div class="panel"><h2>A parting gift</h2><p class="sub">Take one card into your deck.</p>
          <div class="cards">${p.bonus.map((cp, i) => `<button class="pick" data-f data-i="${i}">${L.card(cp, { full: true })}</button>`).join('')}</div>
          <div class="foot"><button data-f data-a="skip">Take nothing</button></div></div>`, { onBack: () => step1() });
        L.on('.pick', el => p.onConfirm(p.bonus[+el.dataset.i])); L.on('[data-a=skip]', () => p.onConfirm(null));
      };
      step1();
    },
    map(p, L) {
      const lvl = p.levelUp ? `<div class="lvlup"><b>Level ${p.levelUp.to}</b><span>+${p.levelUp.pts} point${p.levelUp.pts === 1 ? '' : 's'} to spend at a campfire</span></div>` : '';
      if (p.view.mapStyle === 'grid') {
        const all = p.view.map.flat(), here = all.find(n => n.state === 'here');
        const links = gridLinks(all).map(l => `<line class="${l.k}" data-a="${l.a}" data-b="${l.b}"/>`).join('');
        const tiles = all.filter(n => n.type !== 'oath').map(n => { const live = n.state === 'current';
          return `<button type="button" class="node gnode t-${n.type} s-${n.state}" data-gc="${gcol(n)}" data-gr="${grow(n)}" ${live ? `data-f data-id="${n.id}"` : 'tabindex="-1"'} aria-label="${esc(n.state === 'here' ? 'Kit is here' : nodeLabel(n))}">
            <span class="dia" aria-hidden="true"></span>${n.state === 'here' || n.type === 'fog' ? '' : pix(n.type, 'nico')}${n.state === 'done' ? `<span class="nmark">${pix('check')}</span>` : ''}
            ${n.stain && n.state !== 'fog' ? `<span class="nstain" title="Your bloodstain: ${n.stain} gold">${pix('stain')}</span>` : ''}</button>`; }).join('');
        L.mount(`${bar(p.view)}<div class="gridmap">${tiles}<svg class="glinks" aria-hidden="true">${links}</svg></div><div class="gridfoot">${p.notice ? `<p class="mnote">${esc(p.notice)}</p>` : ''}${lvl}</div><div class="foot gmenu"><button type="button" data-f data-a="menu">Main menu</button></div>`,
          { focusSel: `.gnode[data-f][data-gr="${here ? grow(here) : 1}"]` });
        L.on('.gnode[data-id]', el => p.onEnter(el.dataset.id));
        L.on('[data-a=menu]', () => p.onMenu && p.onMenu());
        return;
      }
      L.mount(`${bar(p.view)}<div class="mapfull">${road(p.view.map, true)}${p.notice ? `<p class="mnote">${esc(p.notice)}</p>` : ''}
        ${p.levelUp ? `<div class="lvlup"><b>Level ${p.levelUp.to}</b><span>+${p.levelUp.pts} point${p.levelUp.pts === 1 ? '' : 's'} to spend at a campfire</span></div>` : ''}</div>`);
      L.on('.node[data-id]', el => p.onEnter(el.dataset.id)); panRoad(L);
    },
    reward(p, L) {
      L.mount(() => `${bar(p.view)}<div class="panel"><h2>${esc(p.title || 'Spoils')}</h2><p class="sub">${esc(p.prompt || 'Take one, or leave it all.')}</p>
        <div class="cards">${p.cards.map((cp, i) => `<button class="pick" data-f data-i="${i}">${L.card(cp, { full: true })}</button>`).join('')}
        ${p.relic ? `<button class="pick relic-pick" data-f data-a="relic">${relicHTML(p.relic, '<em>Relic</em>')}</button>` : ''}</div>
        <div class="foot"><button data-f data-a="skip">Take nothing</button></div></div>`);
      L.on('.pick[data-i]', el => p.onPick({ type: 'card', card: p.cards[+el.dataset.i] })); L.on('[data-a=relic]', () => p.onPick({ type: 'relic', id: p.relic })); L.on('[data-a=skip]', () => p.onPick(null));
    },
    event(p, L) {
      const ev = p.event;
      L.mount(`${bar(p.view)}<div class="panel event ${p.site || ''}"><h2>${esc(ev.title)}</h2><div class="body">${paras(ev.body)}</div>
        ${p.aside ? `<div class="aside"><button data-f data-a="aside">${esc(p.aside.label)} <small>Lv ${p.aside.badge}${p.aside.pts ? ` · ${p.aside.pts} to spend` : ''}</small></button></div>` : ''}
        <div class="choices">${ev.choices.map((c, i) => { const ok = p.canChoose(c);
          return `<button class="choice${ok.ok ? '' : ' off'}" data-f data-i="${i}" ${ok.ok ? '' : 'aria-disabled="true"'}><b>${esc(c.label)}</b>${c.hint ? `<span>${esc(c.hint)}</span>` : ''}${ok.ok ? '' : `<em>${esc(ok.why)}</em>`}</button>`; }).join('')}</div></div>`,
        { focusSel: '.choice:not(.off)' });
      L.on('.choice', el => p.onChoose(+el.dataset.i)); L.on('[data-a=aside]', () => p.aside.onPick());
    },
    eventResult(p, L) {
      const chip = c => c.card && def(c.card) ? `<span class="chip ${c.t}">${c.t === 'remove' ? '−' : c.t === 'upgrade' ? '▲' : '+'} ${esc(def(c.card).n)}${c.card.up ? '+' : ''}</span>` : c.id ? `<span class="chip relic">✦ ${esc((RELICS[c.id] || {}).n)}</span>` : '';
      L.mount(`${bar(p.view)}<div class="panel event ${p.site || ''}"><h2>${esc(p.event.title)}</h2><div class="body">${paras(p.text)}</div>
        ${p.mech ? `<p class="mech">${esc(p.mech)}</p>` : ''}<div class="chips">${(p.changes || []).map(chip).join('')}</div>
        <div class="foot"><button data-f data-a="go" class="go">Continue</button></div></div>`);
      L.on('[data-a=go]', () => p.onContinue());
    },
    cardPick(p, L) {
      L.mount(() => `${bar(p.view)}<div class="panel wide"><h2>${esc(p.title)}</h2><p class="sub">${esc(p.prompt || '')}</p>
        <div class="deckgrid">${p.deck.map((cp, i) => { const ok = !p.filter || p.filter(cp); return `<button class="pick${ok ? '' : ' off'}" data-f data-i="${i}">${L.card(cp)}</button>`; }).join('')}</div>
        <div class="preview"></div>
        <div class="foot">${p.cancellable ? '<button data-f data-a="cancel">Cancel</button>' : ''}</div></div>`, { onBack: p.cancellable ? () => p.onPick(null) : null });
      L.on('.pick', el => p.onPick(+el.dataset.i)); L.on('[data-a=cancel]', () => p.onPick(null));
    },
    shop(p, L) {
      const item = (it, i) => { const afford = p.view.gold >= it.price && !it.sold && (it.kind !== 'remove' || p.canRemove);
        const inner = it.kind === 'card' ? L.card(it.card, { full: true }) : it.kind === 'relic' ? relicHTML(it.id) : `<div class="remove"><b>${esc(p.site.removeName || 'Remove a card')}</b><span>Take one card out of your deck.</span></div>`;
        return `<button class="pick ware${it.sold ? ' sold' : ''}${afford ? '' : ' off'}" data-f data-i="${i}">${inner}<span class="price">${it.sold ? 'sold' : '◉ ' + it.price}</span></button>`; };
      L.mount(() => `${bar(p.view)}<div class="panel shop"><h2>${esc(p.site.title)}</h2><p class="sub">${esc(p.site.label || 'Coin for cards.')}</p>
        <div class="cards">${p.items.map(item).join('')}</div>
        <div class="foot"><button data-f data-a="leave" class="go">Move on</button></div></div>`, { focusSel: p.focus != null ? `.ware[data-i="${p.focus}"]` : null });
      L.on('.ware', el => p.onBuy(+el.dataset.i)); L.on('[data-a=leave]', () => p.onLeave());
    },
    summary(p, L) {
      const r = p.rec, st = r.stats || {}, t = Math.round((st.timeMs || 0) / 1000);
      L.mount(`<div class="panel wide summary ${esc(r.result)}"><h2>${r.result === 'victory' ? esc(bossFalls(r)) : r.result === 'defeat' ? 'Fallen on the road' : 'Abandoned'}</h2>
        <p class="sub">${r.asc ? `Ascension ${r.asc} · ` : ''}${r.floorsCleared} of ${p.nrows} floors · ${Math.floor(t / 60)}m ${t % 60}s · ${st.dealt || 0} dealt · ${st.taken || 0} taken · ${st.parries || 0} deflects${r.killedBy ? ` · fell to ${esc(r.killedBy)}` : ''}${r.result === 'defeat' && r.gold ? ` · ${r.gold} gold left where you fell` : ''}</p>
        ${p.unlocked ? `<p class="unlock">Ascension ${p.unlocked} unlocked: ${esc(ASC_TEXT[p.unlocked])}</p>` : ''}
        <div class="hlog open">${(r.log || []).map(l => `<div><b>${esc(l.floor)}</b> ${esc(l.title)}: ${esc(l.text)} <em>${esc(l.hpAfter)} HP</em></div>`).join('')}</div>
        <div class="chips">${r.deck.map(n => `<span class="chip">${esc(n)}</span>`).join('')}</div>
        <div class="chips">${r.relics.map(id => `<span class="chip relic">✦ ${esc((RELICS[id] || {}).n)}</span>`).join('')}</div>
        <div class="foot"><button data-f data-a="done" class="go">Continue</button></div></div>`);
      L.on('[data-a=done]', () => p.onDone());
    },

    choices(p, L) {
      L.mount(`<div class="panel small"><h2>${esc(p.title)}</h2>${p.text ? `<p class="sub">${esc(p.text)}</p>` : ''}
        <div class="choices">${p.items.map((it, i) => `<button class="choice${it.danger ? ' danger' : ''}" data-f data-i="${i}"><b>${esc(it.label)}</b>${it.hint ? `<span>${esc(it.hint)}</span>` : ''}</button>`).join('')}</div></div>`,
        { onBack: p.onBack });
      L.on('.choice', el => p.items[+el.dataset.i].on());
    },
    deck(p, L) {
      const order = p.deck.map((cp, i) => i).sort((a, b) => (def(p.deck[a]) || {}).n.localeCompare((def(p.deck[b]) || {}).n) || (p.deck[a].up ? 1 : 0) - (p.deck[b].up ? 1 : 0));
      L.mount(() => `<div class="panel wide"><h2>${esc(p.title || 'Your deck')} <small>${p.deck.length} cards</small></h2><p class="sub">Choose a card to see it played.</p>
        <div class="deckgrid">${order.map(i => `<button class="pick" data-f data-i="${i}">${L.card(p.deck[i])}</button>`).join('')}</div>
        <div class="foot"><button data-f data-a="back">Back</button></div></div>`, { onBack: p.onBack });
      L.on('.pick', el => openInfo(p.deck[+el.dataset.i])); L.on('[data-a=back]', () => p.onBack());
    },
    cardbase(p, L) {
      const ORDER = ['starter', 'common', 'uncommon', 'rare', 'fusion', 'curse', 'versus', 'playtest'];
      const NAME = { starter: 'Starter', common: 'Common', uncommon: 'Uncommon', rare: 'Rare', fusion: 'Fusions', curse: 'Curses', versus: 'Versus only', playtest: 'Playtest 02' };
      let up = !!p.up;
      const all = Object.values(CARDS).filter(c => !T.pt02 || c.pt).sort((a, b) => ORDER.indexOf(a.rarity) - ORDER.indexOf(b.rarity) || a.n.localeCompare(b.n));
      const cps = all.map((c, i) => ({ uid: -1 - i, id: c.id, up: up && !!c.up, code: c.codes || '*' }));
      const draw = () => {
        cps.forEach((cp, i) => { cp.up = up && !!all[i].up; });
        L.mount(() => `<div class="panel wide cardbase"><h2>Cardbase <small>${all.length} cards</small></h2>
          <div class="cbase">${ORDER.filter(r => all.some(c => c.rarity === r)).map(r => `<h3>${NAME[r]}</h3>
            <div class="deckgrid">${cps.map((cp, i) => all[i].rarity === r ? `<button class="pick" data-f data-i="${i}">${L.card(cp)}</button>` : '').join('')}</div>`).join('')}</div>
          <div class="foot"><button data-f data-a="up" aria-pressed="${up}">${up ? 'Show base cards' : 'Show upgraded'}</button><button data-f data-a="back" class="go">Close</button></div></div>`,
          { onBack: p.onBack, focusSel: '[data-a=up]' });
        L.on('.pick', el => openInfo(cps[+el.dataset.i])); L.on('[data-a=back]', () => p.onBack());
        L.on('[data-a=up]', () => { up = !up; draw(); });
      };
      draw();
    },
    mapView(p, L) {
      if (p.view.mapStyle === 'grid') {
        L.mount(`<div class="panel gridview"><h2>The road</h2>${gridFlat(p.view.map, chibi())}<div class="foot"><button data-f data-a="back">Back</button></div></div>`, { onBack: p.onBack });
        L.on('[data-a=back]', () => p.onBack()); return;
      }
      L.mount(`<div class="mapfull">${road(p.view.map, false)}<div class="foot"><button data-f data-a="back">Back</button></div></div>`, { onBack: p.onBack }); panRoad(L);
      L.on('[data-a=back]', () => p.onBack());
    },
    relics(p, L) {
      L.mount(`<div class="panel"><h2>Relics</h2><div class="rlist">${p.relics.length ? p.relics.map(id => `<div data-f tabindex="-1" class="rl${id === p.focus ? ' sel' : ''}" data-id="${esc(id)}">${relicHTML(id)}</div>`).join('') : '<p>None yet.</p>'}</div>
        <div class="foot"><button data-f data-a="back">Back</button></div></div>`, { focusSel: p.focus ? `[data-id="${p.focus}"]` : null, onBack: p.onBack });
      L.on('[data-a=back]', () => p.onBack());
    },
    attune(p, L) {
      const add = Object.fromEntries(p.attributes.map(a => [a.id, 0]));
      const left = () => p.points - Object.values(add).reduce((s, v) => s + v, 0);
      const draw = focusId => {
        L.mount(`<div class="panel attune"><h2>${p.readOnly ? `Level ${p.level}` : 'Attune'} <small>${p.readOnly ? (p.points ? `${p.points} point${p.points === 1 ? '' : 's'} to spend at a campfire` : 'nothing to spend') : `${left()} of ${p.points} point${p.points === 1 ? '' : 's'} left`}</small></h2>
          <p class="sub">${p.readOnly ? 'You gain a level and a point after every floor. Spend them at a campfire, through Attune.' : 'Each point raises an attribute by one. 10 is ordinary.'}</p>
          <div class="atts">${p.attributes.map(a => { const v = p.attrs[a.id] + add[a.id];
            return `<div class="att"><b>${esc(a.n)}</b><span class="what">${esc(a.what)} · ${esc(a.per)} per point</span>
              <span class="val ${v > 10 ? 'hi' : v < 10 ? 'lo' : ''}">${v}${add[a.id] ? ` <em>+${add[a.id]}</em>` : ''}</span>
              ${p.readOnly ? '' : `<button data-f data-a="minus" data-id="${a.id}" ${add[a.id] ? '' : 'disabled'} aria-label="Less ${esc(a.n)}">−</button><button data-f data-a="plus" data-id="${a.id}" ${left() > 0 ? '' : 'disabled'} aria-label="More ${esc(a.n)}">+</button>`}</div>`; }).join('')}</div>
          <div class="foot"><button data-f data-a="back">${p.readOnly ? 'Back' : 'Cancel'}</button>${p.readOnly ? '' : `<button data-f data-a="ok" class="go" ${left() < p.points ? '' : 'disabled'}>Confirm</button>`}</div></div>`,
          { focusSel: focusId || (p.readOnly ? null : '[data-a=plus]'), onBack: p.onBack });
        L.on('[data-a=plus]', el => { if (left() > 0) { add[el.dataset.id]++; draw(`[data-a=${left() > 0 ? 'plus' : 'minus'}][data-id=${el.dataset.id}]`); } });
        L.on('[data-a=minus]', el => { if (add[el.dataset.id]) { add[el.dataset.id]--; draw(`[data-a=${add[el.dataset.id] ? 'minus' : 'plus'}][data-id=${el.dataset.id}]`); } });
        L.on('[data-a=ok]', () => p.onConfirm({ ...add })); L.on('[data-a=back]', () => p.onBack());
      };
      draw();
    },
    settings(p, L) {
      const C = p.controls, B = C.binds;
      const draw = (focusSel, msg) => {
        const slot = (a, kind, i) => { const v = B[a.id][kind][i];
          return `<button data-f class="bind${v == null ? ' none' : ''}" data-a="bind" data-act="${a.id}" data-kind="${kind}" data-slot="${i}">${v == null ? '—' : esc(C.name(v, kind))}</button>`; };
        L.mount(`<div class="panel wide settings"><h2>Settings</h2>
          <div class="opts"><button data-f data-a="opt" data-k="sound">Sound <b>${p.opt.sound ? 'on' : 'off'}</b></button>
            <button data-f data-a="vol" data-step="1">Volume <b>${Math.round(p.opt.volume * 100)}%</b> <small>←→</small></button>
            <button data-f data-a="mus" data-step="1">Music <b>${Math.round(p.opt.music * 100)}%</b> <small>←→</small></button>
            <button data-f data-a="opt" data-k="rumble">Controller rumble <b>${p.opt.rumble ? 'on' : 'off'}</b></button>
            ${p.fullscreen ? `<button data-f data-a="fs">Full screen <b>${p.fullscreen.on() ? 'on' : 'off'}</b> <small>Alt+Enter</small></button>` : ''}</div>
          <h3>Controls <small>${msg ? `<span class="warn">${esc(msg)}</span>` : 'Choose a slot, then press the key, mouse button or pad button (Esc cancels). To leave a slot unbound: right-click it, press I or the pad\'s Y on it, or Backspace while it waits. Menus always use the standard buttons.'}</small></h3>
          <div class="binds"><div class="bh"><span></span><span>Keyboard and mouse</span><span>Controller</span></div>
            ${p.actions.map(a => `<div class="br"><span>${esc(a.n)}</span><span>${slot(a, 'keys', 0)}${slot(a, 'keys', 1)}</span><span>${slot(a, 'pad', 0)}${slot(a, 'pad', 1)}</span></div>`).join('')}</div>
          <div class="foot"><button data-f data-a="reset">Reset controls</button><button data-f data-a="back" class="go">Done</button></div></div>`, { focusSel, onBack: p.onBack });
        L.on('[data-a=opt]', el => { p.setOpt(el.dataset.k, p.opt[el.dataset.k] ? 0 : 1); draw(`[data-k=${el.dataset.k}]`); });
        const vol = d => { p.setOpt('volume', Math.max(0, Math.min(1, Math.round((p.opt.volume + d * .1) * 10) / 10))); draw('[data-a=vol]'); };
        L.on('[data-a=vol]', () => vol(p.opt.volume >= 1 ? -10 : 1)); L.el.querySelector('[data-a=vol]').addEventListener('step', e => vol(e.detail));
        const mus = d => { p.setOpt('music', Math.max(0, Math.min(1, Math.round((p.opt.music + d * .1) * 10) / 10))); draw('[data-a=mus]'); };
        L.on('[data-a=mus]', () => mus(p.opt.music >= 1 ? -10 : 1)); L.el.querySelector('[data-a=mus]').addEventListener('step', e => mus(e.detail));
        L.on('[data-a=reset]', () => { C.reset(); draw('[data-a=reset]', 'Controls reset to the defaults.'); });
        L.on('[data-a=fs]', () => p.fullscreen.toggle().then(ok => draw('[data-a=fs]', ok ? '' : 'Full screen isn\'t allowed here. Open the game in its own browser tab to use it.')));
        L.on('[data-a=back]', () => { C.cancelCapture(); p.onBack(); });
        const unbind = el => { const { act, kind } = el.dataset, sl = +el.dataset.slot;
          if (B[act][kind][sl] == null) return draw(`[data-act=${act}][data-kind=${kind}][data-slot="${sl}"]`, 'That slot is already unbound.');
          C.clear(act, kind, sl); draw(`[data-act=${act}][data-kind=${kind}][data-slot="${sl}"]`, 'Slot cleared: unbound.'); };
        L.onInfo = () => { const el = L.focusEl; if (!el || !el.matches('[data-a=bind]') || C.capturing) return false; unbind(el); return true; };
        L.el.querySelectorAll('[data-a=bind]').forEach(el => el.addEventListener('contextmenu', e => { e.preventDefault(); if (!C.capturing) unbind(el); }));
        L.on('[data-a=bind]', el => {
          const { act, kind } = el.dataset, sl = +el.dataset.slot, sel = `[data-act=${act}][data-kind=${kind}][data-slot="${sl}"]`;
          el.textContent = kind === 'pad' ? 'press a pad button…' : 'press a key…'; el.classList.add('wait');
          const prevBack = L.back; L.back = null;
          const off = e => { if (e.code === 'Backspace' || e.code === 'Delete') { e.preventDefault(); e.stopImmediatePropagation(); C.cancelCapture(); window.removeEventListener('keydown', off, true); L.back = prevBack;
            if (B[act][kind][sl] != null) C.clear(act, kind, sl); draw(sel, 'Slot cleared: unbound.'); } };
          window.addEventListener('keydown', off, true);
          C.capture(kind, v => { window.removeEventListener('keydown', off, true); setTimeout(() => { L.back = prevBack; }, 0);
            if (v == null) return draw(sel);
            const r = C.set(act, kind, sl, v), nm = C.name(v, kind);
            draw(sel, r === 'reserved' ? `${nm} is kept for menus and testing.` : r && r !== act ? `${nm} moved from “${(p.actions.find(a => a.id === r) || {}).n}”.` : `${nm} set.`);
          });
        });
      };
      draw(); L.onClose = () => C.cancelCapture();
    },
    cardInfo(p, L) {
      const c = def(p.cp), up = !p.cp.up && CARDS[p.cp.id].up;
      const facts = [c.dmg ? `${c.dmg}${c.hits > 1 ? ' × ' + c.hits : ''} damage` : '', c.heal ? `heals ${c.heal}` : '', c.guard ? `${Math.round(c.guard * 100)}% guard for ${(c.guardMs / 1000).toFixed(1)} s` : '',
        c.posture ? `+${c.posture} posture` : '', c.step ? (c.step > 0 ? 'steps forward' : 'steps back') : '', c.exhaust ? 'exhausts' : '', c.vsBroken ? `×${c.vsBroken} vs a broken foe` : '',
        `${c.anim || 'slash'}`, `${c.rarity}`, c.spell ? 'spell: casts in the draft' : '', `codes ${(c.codes || '*').split('').map(codeLabel).join(' ')}`].filter(Boolean);
      const UPN = { dmg: v => `${v} damage`, heal: v => `heals ${v}`, guard: v => `${Math.round(v * 100)}% guard`, guardMs: v => `for ${(v / 1000).toFixed(1)} s`, cost: v => `costs ${v}`,
        posture: v => `+${v} posture`, exhaust: v => (v ? 'exhausts' : 'no longer exhausts'), unplayable: v => (v ? 'unplayable' : 'playable') };
      const upTxt = up ? (up.text || Object.entries(up).map(([k, v]) => (UPN[k] ? UPN[k](v) : '')).filter(Boolean).join(', ')) : '';
      L.mount(() => `<div class="panel cinfo"><div class="ci-card">${L.card(p.cp, { full: true })}</div>
        <div class="ci-side"><h2>${esc(c.n)}${p.cp.up ? '+' : ''} <small>${esc(c.area || '')}</small></h2>
          <canvas class="ci-demo" width="${DW}" height="${DH}" aria-label="A demo of ${esc(c.n)}"></canvas>
          <p class="ci-txt">${esc(c.text || '')}</p><p class="ci-facts">${facts.map(esc).join(' · ')}</p>
          ${upTxt ? `<p class="ci-up">Upgraded: ${esc(upTxt)}</p>` : ''}
          <div class="foot"><button data-f data-a="back" class="go">Close</button></div></div></div>`, { onBack: p.onBack || (() => pop()) });
      L.on('[data-a=back]', () => (p.onBack || pop)());
      if (demo) demo.play(L.el.querySelector('.ci-demo'), c);
      L.onClose = () => demo && demo.stop();
    },
  };

  const DELTA = { dmg: 'Damage', hits: 'Hits', block: 'Block', heal: 'Heal', posture: 'Posture', cost: 'Cost', draw: 'Draw', hp: 'HP', blast: 'Blast', launch: 'Launch',
    splash: 'Splash', path: 'Path', broken: 'Vs broken', weak: 'Weak hit', per: 'Per card', cap: 'Cap', plus: 'Bonus', postPlus: 'Posture bonus', zap: 'Zap',
    rip: 'Riposte', ripPost: 'Riposte posture', mate: 'Mark', hpCost: 'HP cost', discard: 'Discard', drawNext: 'Next draw', visits: 'Bounces', maxHits: 'Max hits',
    retBlock: 'Block on return', repBlock: 'Block on repeat', armBlock: 'Block on arming', queueBlock: 'Block after Focus' };
  const MS = { delay: 'Delay', ripMs: 'Riposte window', lockMs: 'Locked', ms: 'Lasts', telegraph: 'Mark delay', hole: 'Hole lasts' };
  function upDelta(a, b) {
    if (!a || !b) return '';
    const out = [];
    for (const k of Object.keys(b)) {
      if (a[k] === b[k] || typeof b[k] !== 'number') continue;
      if (k === 'mult') out.push(`Damage bonus ${Math.round(((a[k] || 1) - 1) * 100)}% → ${Math.round((b[k] - 1) * 100)}%`);
      else if (DELTA[k]) out.push(`${DELTA[k]} ${a[k] || 0} → ${b[k]}`);
      else if (MS[k]) out.push(`${MS[k]} ${((a[k] || 0) / 1000).toFixed(1)} s → ${(b[k] / 1000).toFixed(1)} s`);
    }
    if (b.seekDiscard && !a.seekDiscard) out.push('Also searches your discard pile');
    if (!a.exhaust !== !b.exhaust) out.push(b.exhaust ? 'Now exhausts' : 'No longer exhausts');
    return out.join(' · ') || (b.text !== a.text ? b.text : '');
  }

  function renderPreview(L) {
    const el = L.el.querySelector('.preview'); if (!el) return;
    const i = L.focusEl && L.focusEl.dataset.i != null ? +L.focusEl.dataset.i : -1, cp = L.props.deck[i];
    if (!(cp && (!L.props.filter || L.props.filter(cp)))) { el.innerHTML = ''; return; }
    const nx = L.props.preview(cp), d = upDelta(def(cp), def(nx));
    el.innerHTML = `<div class="pv">${cardHTML(cp, def(cp), CARD_ICONS, { full: true })}<span>→</span>${cardHTML(nx, def(nx), CARD_ICONS, { full: true })}</div>${d ? `<div class="pvd">${esc(d)}</div>` : ''}`;
  }
  function onOpen(name, p, L) {
    const once = { deck: 'viewer_open', cardInfo: 'card_info_open', cardbase: 'cardbase_open', eventResult: 'result_reveal', reward: 'gain_gold' }[name];
    if (once) sound(once);
    if (name === 'choices' && p.title === 'Paused') sound('pause_open', T.pauseSndVol);
    if (name === 'summary') { sound(p.rec && p.rec.result === 'victory' ? 'won' : 'lost_summary'); if (p.unlocked) setTimeout(() => sound('ascension_unlocked'), 900); }
    if (name === 'map') {
      if (p.levelUp) setTimeout(() => sound('level_up'), 250);
      if (p.notice && /gold you left here/.test(p.notice)) sound('bloodstain_pickup');
      if (L.el.querySelector('.node.t-door.s-current')) setTimeout(() => sound('door_node_appears'), 500);
    }
  }
  function closeLayer(L) { if (L.onClose) L.onClose(); L.onClose = null; }
  function pop() {
    if (layers.length < 2) return;
    const L = layers.pop(); closeLayer(L); L.el.remove();
    if (L.name === 'choices' && L.props && L.props.title === 'Paused') sound('pause_close', T.pauseSndVol);
    const t = top(); if (t.focusEl && !t.el.contains(t.focusEl)) t.focusEl = null; if (t.focusEl) t.focusEl.classList.add('is-focus');
  }
  function push(name, p = {}) {
    const L = makeLayer('scr ovl'); L.el.style.zIndex = 6 + layers.length; layers.push(L);
    L.name = name; L.props = p; p.onBack = p.onBack || (() => pop());
    S[name](p, L); onOpen(name, p, L); return L;
  }

  return {
    show(name, p) { while (layers.length > 1) pop(); closeLayer(base); base.name = name; base.props = p; S[name](p, base); onOpen(name, p, base); },
    hide() { while (layers.length > 1) pop(); closeLayer(base); base.el.hidden = true; base.el.innerHTML = ''; base.name = null; base.focusEl = null; },
    push, pop, input, openInfo, setHooks(h) { hooks = h; },
    get current() { return base.el.hidden ? null : base.name; },
    get overlay() { return layers.length > 1 ? top().name : null; },
    get focused() { return top().focusEl; },
    panMap(x, dt) { const v = top().el.querySelector('.roadview'); if (v && v._nudge) v._nudge(x * v.clientWidth * T.mapStick * dt / 1000); },
  };
}
