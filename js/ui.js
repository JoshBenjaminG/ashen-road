/* ui.js: out-of-combat screens for the vertical slice (owner: UI agent).
   Defines window.UI. Plain browser JS, no modules, no network.
   Screens render into the #screen overlay from props; they never mutate run state,
   they only call the callbacks they were given. See CONTRACT.md > UI API. */
(function () {
  'use strict';

  /* ---------- small helpers ---------- */
  const ESC = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const COLOR = c => (typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c)) ? c : '#a39a8c';
  const CAP = s => String(s || '').replace(/(^|[_\s-])(\w)/g, (m, a, b) => (a ? ' ' : '') + b.toUpperCase());
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV'];
  const paras = t => String(t || '').split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => `<p>${ESC(p).replace(/\n/g, '<br>')}</p>`).join('');
  const fmtTime = ms => { if (!(ms >= 0)) return '–'; const s = Math.round(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0'); };
  const fmtDate = t => { const d = new Date(t); if (isNaN(d)) return 'Unknown date'; return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
  const UC = s => s.charAt(0).toUpperCase() + s.slice(1);
  const the = n => /^(the|a|an)\s/i.test(n) ? ESC(n) : 'the ' + ESC(n);
  const num = n => (typeof n === 'number' && isFinite(n)) ? Math.round(n).toLocaleString('en-GB') : '–';

  let R = null;            // the #screen root
  let CONTENT_REF = null;  // content object passed to init (falls back to window.CONTENT)
  let BG = {};             // background manifest key -> path
  let S = null;            // the current screen instance
  let tipEl = null;

  const CT = () => CONTENT_REF || window.CONTENT || {};

  /* ---------- card data ---------- */
  function cardData(entry) {
    entry = String(entry == null ? '' : entry);
    const pp = window.Poker ? Poker.parse(entry) : { id: entry.replace(/\+$/, ''), up: entry.endsWith('+') };
    const isUp = pp.up, id = pp.id;
    const b = (CT().cards || {})[id];
    if (!b) return { id, n: CAP(id) || '?', cost: '?', dmg: 0, area: '', text: '', c: '#a39a8c', rarity: 'common', isUp, missing: true, base: {}, ups: {} };
    const ups = (isUp && b.up) ? b.up : {};
    const d = Object.assign({}, b, ups);
    d.id = id; d.isUp = isUp; d.base = b; d.ups = ups;
    return d;
  }
  function rulesText(d) {
    let t = d.text || '';
    const extra = [];
    if (!t) {
      if (d.heal > 0 && d.dmg > 0) extra.push(`Heal ${d.heal}.`);
      if (d.guard > 0) extra.push(`Guard ${Math.round(d.guard * 100)}%${d.guardMs ? ` for ${+(d.guardMs / 1000).toFixed(1)}s` : ''}.`);
      if (d.posture > 0) extra.push(`+${d.posture} posture.`);
      if (d.energy > 0) extra.push(`Refund ${d.energy} energy.`);
      if (d.flask > 0) extra.push(`+${d.flask} flask this fight.`);
      if (d.step) extra.push(`Step ${d.step > 0 ? 'forward' : 'back'} first.`);
      if (d.vsBroken > 1) extra.push(`×${d.vsBroken} vs broken.`);
      if (d.unplayable) extra.push('Unplayable.');
    }
    if (d.exhaust && !/exhaust/i.test(t)) extra.push('Exhaust.');
    return [t].concat(extra).filter(Boolean).join(' ');
  }
  function cardLine(entry) {
    const d = cardData(entry), bits = [];
    if (d.unplayable) bits.push('Unplayable'); else if (window.Engine && Engine.energyOn) bits.push(`${d.cost} energy`);
    if (d.dmg > 0) bits.push(`${d.dmg} damage${d.hits > 1 ? ` ×${d.hits}` : ''}`);
    else if (d.heal > 0) bits.push(`heal ${d.heal}`);
    if (d.area) bits.push(d.area);
    const t = rulesText(d);
    return `<b>${ESC(d.n)}${d.isUp ? '+' : ''}</b> <span>${ESC(bits.join(' · '))}${t ? '. ' + ESC(t) : ''}</span>`;
  }
  function cardHTML(entry, o) {
    o = o || {};
    const d = cardData(entry);
    const curse = d.rarity === 'curse';
    const unplay = !!d.unplayable;
    const chg = (...ks) => ks.some(k => k in d.ups) ? ' ui-chg' : '';
    const icon = (CT().cardIcons || {})[d.id];
    let stat = '';
    if (d.dmg > 0) stat = `<span class="ui-dmg${chg('dmg', 'hits')}">${d.dmg}${d.hits > 1 ? `<i>×${d.hits}</i>` : ''}</span>`;
    else if (d.heal > 0) stat = `<span class="ui-dmg ui-heal${chg('heal')}">+${d.heal}</span>`;
    else if (d.guard > 0) stat = `<span class="ui-dmg ui-guard${chg('guard')}">${Math.round(d.guard * 100)}%</span>`;
    const txt = rulesText(d);
    const cls = ['ui-card', 'r-' + (d.rarity || 'common')];
    if (d.isUp) cls.push('is-up');
    if (curse) cls.push('is-curse');
    if (d.missing) cls.push('is-missing');
    if (o.cls) cls.push(o.cls);
    return `<div class="${cls.join(' ')}" style="--c:${COLOR(d.c)}"${o.attrs ? ' ' + o.attrs : ''}>` +
      `<span class="ui-cost${chg('cost')}"><span>${unplay ? '–' : ESC(d.cost)}</span></span>` + suitHTML(entry) +
      (o.count > 1 ? `<span class="ui-count">×${o.count}</span>` : '') +
      `<span class="ui-art">${icon ? `<img class="ui-ico" src="${ESC(icon)}" alt="">` : '<span class="ui-ico ui-noico"></span>'}</span>` +
      `<b class="ui-cn">${ESC(d.n)}${d.isUp ? '<em>+</em>' : ''}</b>` + stat +
      (d.area ? `<small class="ui-area${chg('area', 'shape', 'tiles')}">${ESC(d.area)}</small>` : '') +
      (txt ? `<span class="ui-txt${chg('text', 'heal', 'guard', 'guardMs', 'energy', 'exhaust', 'posture', 'flask', 'vsBroken')}">${ESC(txt)}</span>` : '') +
      `</div>`;
  }
  /* the card's poker suit and value, as a small chip under the cost */
  function suitHTML(entry) {
    const l = window.Poker && Poker.label(entry);
    return l ? `<span class="ui-suit is-${l.cls}" title="${ESC(l.title)}">${ESC(l.txt)}</span>` : '';
  }
  function groupDeck(deck, byType) {
    const m = new Map();
    (deck || []).forEach(e => { const k = byType && window.Poker ? Poker.strip(e) : e; m.set(k, (m.get(k) || 0) + 1); });
    return [...m].map(([entry, count]) => ({ entry, count, d: cardData(entry) }))
      .sort((a, b) => ((a.d.rarity === 'curse') - (b.d.rarity === 'curse')) || ((+a.d.cost || 0) - (+b.d.cost || 0)) || a.d.n.localeCompare(b.d.n) || (a.d.isUp - b.d.isUp));
  }
  function miniStats(d) {
    const v = d.dmg > 0 ? `${d.dmg}${d.hits > 1 ? '×' + d.hits : ''}` : d.heal > 0 ? `+${d.heal}` : d.guard > 0 ? `${Math.round(d.guard * 100)}%` : '';
    return `<em class="ui-dls"><i class="ui-mc">${d.unplayable ? '–' : ESC(d.cost)}</i>${v ? `<span class="${d.heal > 0 && !(d.dmg > 0) ? 'is-heal' : ''}">${v}</span>` : ''}</em>`;
  }
  function relicData(id) {
    const r = (CT().relics || {})[id];
    return r ? r : { id, n: CAP(id), text: '', rarity: 'common', missing: true };
  }
  function relicIcon(id, cls) {
    const src = (CT().relicIcons || {})[id];
    return src ? `<img class="${cls || 'ui-ri'}" src="${ESC(src)}" alt="">` : `<span class="${cls || 'ui-ri'} ui-noico"></span>`;
  }
  function relicBtn(id, key) {
    const r = relicData(id);
    return `<button type="button" class="ui-relic" data-f="${key}" data-tipt="${ESC(r.n)}" data-tip="${ESC(r.text)}" data-info="${ESC(`<b>${ESC(r.n)}</b> ${ESC(r.text || '')}`)}" aria-label="${ESC(r.n + '. ' + (r.text || ''))}">${relicIcon(id)}</button>`;
  }
  function starterName(id) {
    const s = (CT().starters || []).find(x => x.id === id);
    return s ? s.n : CAP(id || 'Unknown');
  }

  /* ---------- pixel icons (inline SVG, crisp) ---------- */
  const PIX = {
    oath: [
      '.....###.....',
      '.....#o#.....',
      '.....###.....',
      '......#......',
      '......#......',
      '.####ooo####.',
      '..##.#o#.##..',
      '.....#o#.....',
      '.....#o#.....',
      '.....#o#.....',
      '.....#o#.....',
      '......#......',
      '...#######...'],
    fight: [
      '#...........#',
      '.#.........#.',
      '..#.......#..',
      '...#.....#...',
      '....#...#....',
      '.....#.#.....',
      '..#...#...#..',
      '...#.#.#.#...',
      '....#...#....',
      '...#.#.#.#...',
      '..#...#...#..',
      '##.........##',
      '##.........##'],
    event: [
      '....#####....',
      '...##...##...',
      '...##...##...',
      '........##...',
      '.......##....',
      '......##.....',
      '......##.....',
      '......##.....',
      '.............',
      '......##.....',
      '......##.....',
      '.............',
      '.............'],
    boss: [
      '#...........#',
      '##.........##',
      '.##.......##.',
      '..##.....##..',
      '..#########..',
      '.###########.',
      '.##..###..##.',
      '.##..###..##.',
      '.###########.',
      '..####.####..',
      '...#######...',
      '...#.#.#.#...',
      '.............'],
    reward: [
      '.............',
      '..#########..',
      '.#ooooooooo#.',
      '.###########.',
      '.#ooooooooo#.',
      '.#oooo#oooo#.',
      '.#ooo###ooo#.',
      '.#oooo#oooo#.',
      '.#ooooooooo#.',
      '.###########.',
      '.............',
      '.............',
      '.............'],
    dot: [
      '.............', '.............', '.............', '.............',
      '.....###.....', '....#####....', '....#####....', '....#####....', '.....###.....',
      '.............', '.............', '.............', '.............'],
    shop: [
      '......#......',
      '....#####....',
      '.....###.....',
      '....#ooo#....',
      '...#ooooo#...',
      '..#ooooooo#..',
      '.#oooo#oooo#.',
      '.#ooo###ooo#.',
      '.#oooo#oooo#.',
      '.#ooooooooo#.',
      '..#ooooooo#..',
      '...#######...',
      '.............'],
    camp: [
      '......#......',
      '.....##......',
      '.....##.#....',
      '....###o#....',
      '....#oo##....',
      '...##ooo##...',
      '...#ooooo#...',
      '...#oo#oo#...',
      '....#####....',
      '.##.......##.',
      '...##...##...',
      '.....###.....',
      '...##...##...'],
    remove: [
      '..#######....',
      '..#.....#....',
      '..#.....#....',
      '..#.....#....',
      '..#...#.#.#..',
      '..#....###...',
      '..#.....#....',
      '..#....###...',
      '..#...#.#.#..',
      '..#######....',
      '.............'],
    arrow: ['....#..', '....##.', '#######', '#######', '....##.', '....#..'],
    check: ['......', '.....#', '....##', '#..##.', '####..', '.##...'],
    stain: ['..##..#', '.####..', '######.', '.######', '#.####.', '..##...', '.#..#..'],
    elite: [
      '#...........#',
      '##.........##',
      '.##.#####.##.',
      '..##ooooo##..',
      '...#o###o#...',
      '..#o#.#.#o#..',
      '..#o#####o#..',
      '..#oo#.#oo#..',
      '...#ooooo#...',
      '....#o#o#....',
      '....#####....',
      '.............',
      '.............'],
    lock: ['.####.', '##..##', '##..##', '######', '##..##', '######']
  };
  /* the main menu's sconces: a brass cup on an iron bracket, cold until its option is chosen, then lit with a three-frame
     flame (stepped, like the rest of the pixel art). Drawn as crisp SVG rects from these rows; one letter per colour. */
  const SCONCE_PAL = { y: '#ffd890', o: '#ff9a3c', r: '#c2501c', d: '#5a2414', B: '#c09a52', b: '#8a6a3a', k: '#1a1418', i: '#3a3440', I: '#5e5666' };
  const SCONCE_BASE = ['.......', '.......', '.......', '.......', '.......', 'BbbkbbB', '.bbbbb.', '..bbb..', '...i...', '.iIIIi.', '..iii..'];
  const SCONCE_FLAME = [
    ['...y...', '..yo...', '..ooy..', '.rooor.', '..rdr..'],
    ['....y..', '...oy..', '..oyo..', '.roooo.', '..rdr..'],
    ['..y....', '..yo...', '..ooo..', '.ryoor.', '..rdr..']];
  function pixc(rows, cls) {
    let r = '';
    rows.forEach((row, y) => { let x = 0; while (x < row.length) { const ch = row[x]; if (ch === '.') { x++; continue; } let x2 = x; while (x2 < row.length && row[x2] === ch) x2++; r += `<rect x="${x}" y="${y}" width="${x2 - x}" height="1" fill="${SCONCE_PAL[ch]}"/>`; x = x2; } });
    return `<svg class="${cls}" viewBox="0 0 7 11" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
  }
  const SCONCE = `<span class="ui-sconce" aria-hidden="true">${pixc(SCONCE_BASE, 'ui-sc-base')}<span class="ui-sc-flame">${SCONCE_FLAME.map((f, i) => pixc(f, 'ui-sc-f ui-sc-f' + i)).join('')}</span></span>`;
  function pix(name, cls) {
    const rows = PIX[name] || PIX.dot, h = rows.length, w = rows[0].length;
    let r = '';
    rows.forEach((row, y) => {
      let x = 0;
      while (x < w) {
        const ch = row[x];
        if (ch === '.') { x++; continue; }
        let x2 = x; while (x2 < w && row[x2] === ch) x2++;
        r += `<rect x="${x}" y="${y}" width="${x2 - x}" height="1"${ch === 'o' ? ' class="p2"' : ''}/>`;
        x = x2;
      }
    });
    return `<svg class="ui-pix ${cls || ''}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true" fill="currentColor">${r}</svg>`;
  }
  const TYPE_ICON = { oath: 'oath', fight: 'fight', event: 'event', boss: 'boss', reward: 'reward', elite: 'elite', shop: 'shop', camp: 'camp', stain: 'stain' };

  /* ---------- shared chrome ---------- */
  const K = s => `<kbd class="ui-k">${s}</kbd>`;
  const PB = (b, cls) => `<i class="ui-xb ${cls || 'sh'}">${b}</i>`;
  const HINT = {
    move: [`${K('↑')}${K('↓')}${K('←')}${K('→')} move`, `${PB('D-pad')} move`],
    vmove: [`${K('↑')}${K('↓')} move`, `${PB('D-pad')} move`],
    choose: [`${K('Space')}/${K('Enter')} choose`, `${PB('A', 'a')} choose`],
    take: [`${K('Space')}/${K('Enter')} take`, `${PB('A', 'a')} take`],
    enter: [`${K('Space')}/${K('Enter')} enter`, `${PB('A', 'a')} enter`],
    open: [`${K('Space')}/${K('Enter')} open`, `${PB('A', 'a')} open`],
    cont: [`${K('Space')}/${K('Enter')} continue`, `${PB('A', 'a')} continue`],
    scroll: [`${K('↑')}${K('↓')} scroll`, `${PB('D-pad')} scroll`],
    back: [`${K('L')}/${K('Esc')} back`, `${PB('B', 'b')} back`],
    close: [`${K('L')}/${K('Esc')} close`, `${PB('B', 'b')} close`],
    cancel: [`${K('L')}/${K('Esc')} cancel`, `${PB('B', 'b')} cancel`],
    skipb: [`${K('L')} to Skip`, `${PB('B', 'b')} to Skip`],
    buy: [`${K('Space')}/${K('Enter')} buy`, `${PB('A', 'a')} buy`],
    leave: [`${K('L')} leave`, `${PB('B', 'b')} leave`],
    adjust: [`${K('←')}${K('→')} or ${K('Space')} add / take back`, `${PB('D-pad')} ←→ or ${PB('A', 'a')} add / take back`],
    info: [`${K('I')} info`, `${PB('Y', 'y')} info`]
  };
  function hints(keys) {
    const ks = keys.filter(k => HINT[k]);
    return `<div class="ui-hints"><p class="kbonly">${ks.map(k => `<span>${HINT[k][0]}</span>`).join('')}</p><p class="padonly">${ks.map(k => `<span>${HINT[k][1]}</span>`).join('')}</p></div>`;
  }
  function foot(keys, buttons) {
    return `<footer class="ui-foot">${hints(keys)}<div class="ui-fbtns">${buttons || ''}</div></footer>`;
  }
  function head(title, sub, aside) {
    return `<header class="ui-head"><div class="ui-htxt"><h2 class="ui-h">${title}</h2>${sub ? `<p class="ui-sub">${sub}</p>` : ''}</div>${aside || ''}</header><i class="ui-rule" aria-hidden="true"></i>`;
  }
  const btn = (key, label, cls, extra) => `<button type="button" class="ui-btn ${cls || ''}" data-f="${key}"${extra ? ' ' + extra : ''}>${label}</button>`;
  function runChip(run) {
    if (!run) return '';
    const hp = run.hp != null ? `<span><i>HP</i> <b>${num(run.hp)}</b><small>/${num(run.maxHp)}</small></span>` : '';
    const dk = run.deck ? `<span><i>Deck</i> <b>${run.deck.length}</b></span>` : '';
    return `<div class="ui-chip">${hp}${dk}</div>`;
  }
  function bgHTML(key, shade) {
    const path = key && BG[key];
    const img = path ? `--img:url('${String(new URL(path, document.baseURI).href).replace(/['\\()\s]/g, m => '\\' + m)}');` : '';
    return `<div class="ui-bg ui-shade-${shade || 'std'}" style="${img}" aria-hidden="true"></div>`;
  }

  /* ---------- focus model ---------- */
  function scope() { return (R && (R.querySelector('.ui-modal') || R)) || null; }
  function focusables() {
    const sc = scope(); if (!sc) return [];
    return [...sc.querySelectorAll('[data-f]')].filter(e => {
      if (sc === R && e.closest('.ui-modal')) return false;
      const r = e.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });
  }
  function curEl() {
    if (!S || S.curKey == null) return null;
    const sc = scope();
    return sc ? sc.querySelector(`[data-f="${CSS.escape(S.curKey)}"]`) : null;
  }
  function setCur(el, o) {
    o = o || {};
    if (!S || !el) return;
    R.querySelectorAll('.ui-cur').forEach(e => { if (e !== el) e.classList.remove('ui-cur'); });
    el.classList.add('ui-cur');
    const changed = S.curKey !== el.dataset.f;
    S.curKey = el.dataset.f;
    if (o.scroll !== false) reveal(el);
    showTip(el);
    if ((changed || o.force) && S.onCur) S.onCur(S.curKey, el);
  }
  function scrollParent(el) {
    let p = el.parentElement;
    while (p && p !== R) {
      const cs = getComputedStyle(p);
      if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX) && (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)) return p;
      p = p.parentElement;
    }
    return null;
  }
  function reveal(el) {
    let p = scrollParent(el);
    while (p) {
      const pr = p.getBoundingClientRect(), er = el.getBoundingClientRect(), m = 8;
      if (er.height > pr.height - 2 * m || er.top < pr.top + m) p.scrollTop -= (pr.top + m - er.top);
      else if (er.bottom > pr.bottom - m) p.scrollTop += (er.bottom - pr.bottom + m);
      if (er.left < pr.left + m) p.scrollLeft -= (pr.left + m - er.left);
      else if (er.right > pr.right - m) p.scrollLeft += (er.right - pr.right + m);
      p = scrollParent(p);
    }
  }
  function scrollStep(el, dir) {
    if (!el) return false;
    const d = dir === 'up' ? -1 : 1;
    if (d < 0 && el.scrollTop <= 0) return false;
    if (d > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 1) return false;
    el.scrollTop += d * Math.max(24, el.clientHeight * 0.45);
    return true;
  }
  function spatial(from, dir) {
    const els = focusables().filter(e => e !== from);
    if (!from) return els[0] || null;
    const a = from.getBoundingClientRect();
    const acx = a.left + a.width / 2, acy = a.top + a.height / 2;
    let best = null, bs = Infinity;
    for (const e of els) {
      const b = e.getBoundingClientRect();
      const bcx = b.left + b.width / 2, bcy = b.top + b.height / 2;
      let p, s;
      if (dir === 'left' || dir === 'right') {
        p = dir === 'right' ? bcx - acx : acx - bcx;
        const edge = dir === 'right' ? b.left - a.left : a.right - b.right;
        if (p <= 2 || edge <= 0) continue;
        s = Math.max(0, Math.max(a.top, b.top) - Math.min(a.bottom, b.bottom));
        if (s > 0) s += Math.abs(bcy - acy) * 0.25;
      } else {
        p = dir === 'down' ? bcy - acy : acy - bcy;
        const edge = dir === 'down' ? b.top - a.top : a.bottom - b.bottom;
        if (p <= 2 || edge <= 0) continue;
        s = Math.max(0, Math.max(a.left, b.left) - Math.min(a.right, b.right));
        s += Math.abs(bcx - acx) * 0.15;
      }
      const score = p + s * 3;
      if (score < bs) { bs = score; best = e; }
    }
    return best;
  }
  function move(dir) {
    const el = curEl();
    const vert = dir === 'up' || dir === 'down';
    const own = el && (el.hasAttribute('data-scroll') ? el : el.querySelector(':scope > [data-scroll]'));
    if (own && vert && scrollStep(own, dir)) return;
    const nx = spatial(el, dir);
    if (nx) { setCur(nx); return; }
    if (vert) {
      const sc = (el && el.closest('[data-scroll]')) || (scope() && scope().querySelector('[data-scroll]'));
      if (sc && scrollStep(sc, dir)) return;
    }
    if (el) nope(el, dir);
  }
  function cycle(d) {
    const els = focusables(); if (!els.length) return;
    const i = els.indexOf(curEl());
    setCur(els[(i + d + els.length) % els.length]);
  }
  function mark(el) {
    if (!el || !el.classList) return;
    const t = el.scrollTop > 2, b = el.scrollTop + el.clientHeight < el.scrollHeight - 2;
    el.classList.toggle('ui-more-t', t); el.classList.toggle('ui-more-b', b);
  }
  function markAll() { if (R) R.querySelectorAll('[data-scroll]').forEach(mark); }
  function nope(el, dir) {   // dir (optional): the way you pushed, so the element can strain that way and snap back
    const d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir] || [0, 0];
    el.style.setProperty('--nx', d[0]); el.style.setProperty('--ny', d[1]);
    el.classList.remove('ui-nope'); void el.offsetWidth; el.classList.add('ui-nope');
  }
  function activate(el) {
    if (!S || !el) return;
    if (el.getAttribute('aria-disabled') === 'true' || el.disabled) { nope(el); return; }
    if (S.act) S.act(el.dataset.f, el);
  }

  /* ---------- tooltip ---------- */
  function showTip(el) {
    if (!tipEl || !R) return;
    if (!el || !el.hasAttribute('data-tipt')) { tipEl.hidden = true; return; }
    tipEl.innerHTML = `<b>${ESC(el.dataset.tipt)}</b>${el.dataset.tip ? `<span>${ESC(el.dataset.tip)}</span>` : ''}`;
    tipEl.hidden = false;
    const rr = R.getBoundingClientRect(), er = el.getBoundingClientRect(), tr = tipEl.getBoundingClientRect();
    const sx = R.offsetWidth ? rr.width / R.offsetWidth : 1; // stage may be CSS-scaled
    let x = (er.left + er.width / 2 - rr.left) / sx - tr.width / sx / 2;
    let y = (er.top - rr.top) / sx - tr.height / sx - 6;
    if (y < 4) y = (er.bottom - rr.top) / sx + 6;
    x = Math.max(4, Math.min(x, R.offsetWidth - tr.width / sx - 4));
    tipEl.style.left = x + 'px'; tipEl.style.top = y + 'px';
  }

  /* ---------- rendering ---------- */
  function render(keepKey) {
    if (!R || !S) return;
    const saved = {};
    if (keepKey) R.querySelectorAll('[data-scroll]').forEach(e => { saved[e.dataset.scroll] = e.scrollTop; });
    R.innerHTML = `<div class="ui-s ui-${S.name}">${bgHTML(S.bg, S.shade)}<div class="ui-c">${S.html()}</div></div><div class="ui-tip" role="tooltip" hidden></div>`;
    tipEl = R.querySelector('.ui-tip');
    if (keepKey) R.querySelectorAll('[data-scroll]').forEach(e => { if (saved[e.dataset.scroll] != null) e.scrollTop = saved[e.dataset.scroll]; });
    const sc = scope();
    const want = keepKey ? S.curKey : (S.first || null);
    let el = want != null && sc.querySelector(`[data-f="${CSS.escape(want)}"]`);
    if (!el || (sc === R && el.closest('.ui-modal'))) el = focusables()[0];
    if (el) setCur(el, { force: true });
    else S.curKey = null;
    markAll();
  }
  function lock(scr) {
    scr.locked = true;
    setTimeout(() => { if (S === scr) scr.locked = false; }, 350);
  }
  function fire(fn, ...args) {
    const scr = S;
    if (typeof fn !== 'function') return;
    lock(scr);
    try { fn(...args); } catch (e) { scr.locked = false; throw e; }
  }
  /* ---------- little choice animations: play one on the chosen element, dim the rest, then fire the callback ---------- */
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function puff(el, n) {
    if (!el || !R) return;
    const r = el.getBoundingClientRect(), b = R.getBoundingClientRect(), c = document.createElement('div');
    c.className = 'ui-puff'; c.style.left = (r.left - b.left + r.width / 2) + 'px'; c.style.top = (r.top - b.top + r.height / 2) + 'px';
    const cols = ['#ece6d8', '#c9c0b0', '#a39a8c', '#6e6658'];
    for (let i = 0; i < (n || 18); i++) {
      const s = document.createElement('i'), a = i / (n || 18) * 6.283 + Math.random() * .5, d = r.width * (.35 + Math.random() * .55);
      s.style.setProperty('--dx', (Math.cos(a) * d).toFixed(1) + 'px'); s.style.setProperty('--dy', (Math.sin(a) * d * .75 - r.height * .12).toFixed(1) + 'px');
      const z = Math.round(r.width * (.07 + Math.random() * .08)); s.style.width = s.style.height = z + 'px'; s.style.marginLeft = s.style.marginTop = (-z / 2) + 'px';
      s.style.background = cols[i % cols.length]; s.style.animationDelay = (Math.random() * 70 | 0) + 'ms'; c.appendChild(s);
    }
    R.appendChild(c); setTimeout(() => c.remove(), 950);
  }
  function ghost(el) {      // a copy of the card slides off to the side (duplicate)
    if (!el || !R) return;
    const r = el.getBoundingClientRect(), b = R.getBoundingClientRect(), g = el.cloneNode(true);
    g.className = 'ui-ghost'; g.removeAttribute('data-f'); Object.assign(g.style, { left: (r.left - b.left) + 'px', top: (r.top - b.top) + 'px', width: r.width + 'px', height: r.height + 'px' });
    R.appendChild(g); setTimeout(() => g.remove(), 800);
  }
  function animThen(el, kind, ms, fn, ...args) {
    const scr = S;
    if (calm()) return fire(fn, ...args);
    scr.locked = true;
    const root = R.querySelector('.ui-s'); if (root) root.classList.add('ui-leaving');
    if (el) { el.classList.add('ui-fx', 'ui-fx-' + kind); el.classList.remove('ui-cur'); }
    if (kind === 'poof') setTimeout(() => puff(el), 110);
    if (kind === 'duplicate') ghost(el);
    setTimeout(() => { if (S !== scr) return; scr.locked = false; fire(fn, ...args); }, ms);
  }

  /* ---------- deck viewer (modal layer, used by the map) ---------- */
  const PORT = {};
  let portRaf = 0;
  function portSheet(key) {
    if (PORT[key]) return PORT[key];
    const kc = Object.values(CT().characters || {}).find(c => c.sprite === 'knight');
    const cs = key === 'knight' ? (window.ASSET && ASSET.knight && Object.assign({ stance: (kc && kc.stance) || '2' }, ASSET.knight, { src: ASSET.knight.src })) : (CT().charSprites || {})[key];
    if (!cs) return null;
    const im = new Image(); im.src = cs.src || cs.sheet;
    const fi = {}; cs.frames.forEach((n, k) => { fi[n] = k; });
    return (PORT[key] = { im, cs, fi });
  }
  function paintPorts(now) {
    const cvs = R ? R.querySelectorAll('canvas[data-port]') : [];
    if (!cvs.length) { portRaf = 0; return; }
    cvs.forEach(c => {
      const p = portSheet(c.dataset.port); if (!p || !p.im.complete || !p.im.naturalWidth) return;
      const g = c.getContext('2d'), cs = p.cs, cols = cs.cols || 1e9;
      const k = p.fi['s' + (cs.stance || '0') + '_idle' + (c.dataset.still ? 0 : (now / 160 | 0) % 6)]; if (k == null) return;
      g.imageSmoothingEnabled = false; g.clearRect(0, 0, c.width, c.height);
      g.drawImage(p.im, (k % cols) * cs.w + 14, Math.floor(k / cols) * cs.h + 10, 72, 74, 0, 0, 72, 74);   // crop to the figure
    });
    portRaf = requestAnimationFrame(paintPorts);
  }
  function startPorts() { if (!portRaf) portRaf = requestAnimationFrame(paintPorts); }
  function deckModal(deck, title) {
    const g = groupDeck(deck);
    return `<div class="ui-modal" data-modal="deck"><div class="ui-mbox ui-panel" role="dialog" aria-label="Deck">` +
      head(title || 'Deck', `${(deck || []).length} cards`) +
      `<div class="ui-grid ui-dgrid" data-scroll="deck">${g.length ? g.map((x, i) => `<button type="button" class="ui-cbtn" style="--i:${Math.min(i, 14)}" data-f="dk${i}" data-entry="${ESC(x.entry)}" aria-label="${ESC(x.d.n)}">${cardHTML(x.entry, { count: x.count })}</button>`).join('') : '<p class="ui-empty">Your deck is empty.</p>'}</div>` +
      foot(['move', 'info', 'close'], btn('close', 'Close')) +
      `</div></div>`;
  }
  /* the branching road: rows run left to right (row 0, the Oath, at the left; the boss at the right), lanes top to bottom.
     mv = {rows:[[{id,type,lane,row,next,label,state}]], floor, total}. state: done | here | current | passed | locked.
     pick: 'choices' makes only the current choices focusable (the map screen); 'all' makes every node focusable (viewer). */
  const NODE_TIP = { oath: 'Where you swore your oath.', fight: 'A fight.', elite: 'A tougher fight. Always offers a relic.', event: 'Something on the road.',
    shop: 'The pedlar: cards, a relic, and a card removed for a price.', camp: 'Rest, or dig. Attune your attributes.', boss: 'The Ashen Revenant.' };
  function bmapHTML(mv, pick) {
    if (!mv || !mv.rows) return '';
    const rows = mv.rows, n = rows.length, all = rows.flat(), by = Object.fromEntries(all.map(x => [x.id, x]));
    const X = r => 4 + r / Math.max(1, n - 1) * 92, Y = l => 13 + l / 3 * 74;
    const on = s => s === 'done' || s === 'here';
    const lines = all.flatMap(a => a.next.map(id => {
      const b = by[id]; if (!b) return '';
      const cls = on(a.state) && on(b.state) ? 'is-path' : a.state === 'here' && b.state === 'current' ? 'is-open' : (a.state === 'passed' || b.state === 'passed') ? 'is-gone' : '';
      return `<line class="${cls}" x1="${X(a.row)}" y1="${Y(a.lane)}" x2="${X(b.row)}" y2="${Y(b.lane)}" vector-effect="non-scaling-stroke"/>`;
    })).join('');
    const nodes = all.map(x => {
      const lab = x.label || NODE_NAME[x.type] || CAP(x.type), focus = pick === 'all' || (pick === 'choices' && x.state === 'current');
      const tag = focus ? 'button type="button"' : 'span', end = focus ? 'button' : 'span';
      const sr = { done: 'cleared', here: 'you are here', current: 'you can go here', passed: 'not taken', locked: 'ahead' }[x.state] || '';
      const tip = `<b>${ROMAN[x.row] || x.row + 1} · ${ESC(lab)}</b> ${NODE_TIP[x.type] || ''}${x.stain ? ` <em class="ui-stip">Your bloodstain lies here: ${num(x.stain)} gold. Clear this floor to take it back.</em>` : ''}`;
      const showL = x.state === 'current' || x.type === 'boss' || x.state === 'here';
      return `<${tag} class="ui-node ui-bnode t-${ESC(x.type)} s-${x.state}" style="--x:${X(x.row)};--y:${Y(x.lane)}"${focus ? ` data-f="n${x.id}" data-info="${ESC(tip)}"` : ' aria-hidden="true"'} aria-label="Floor ${x.row + 1}, ${ESC(lab)}, ${sr}">` +
        `<span class="ui-dia" aria-hidden="true"></span>${pix(TYPE_ICON[x.type] || 'dot', 'ui-nico')}` +
        (x.state === 'done' ? `<span class="ui-nmark">${pix('check')}</span>` : '') +
        (x.stain ? `<span class="ui-stain" title="Your bloodstain">${pix('stain')}</span>` : '') +
        (showL ? `<span class="ui-bl">${ESC(lab)}</span>` : '') + `</${end}>`;
    }).join('');
    return `<div class="ui-bmap"><svg class="ui-bedges" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>${nodes}</div>`;
  }
  function mapModal(mv) {
    return `<div class="ui-modal" data-modal="map"><div class="ui-mbox ui-mbox-map ui-panel" role="dialog" aria-label="Map">` +
      head('The Road', `Act I · Floor ${Math.min((mv && mv.floor || 0) + 1, mv && mv.total || 1)} of ${mv && mv.total || 1}`) +
      `<div class="ui-mpath">${bmapHTML(mv, 'all')}</div><p class="ui-mdetail" data-detail>&nbsp;</p>` +
      foot(['move', 'close'], btn('close', 'Close')) +
      `</div></div>`;
  }
  function setDetail(el) {
    const d = R.querySelector(S && S.modal ? '.ui-modal [data-detail]' : '[data-detail]');
    if (!d) return;
    const e = el && el.dataset.entry;
    if (e != null) d.innerHTML = cardLine(e);
    else if (el && el.dataset.info) d.innerHTML = el.dataset.info;
    else d.innerHTML = '&nbsp;';
  }

  /* ======================================================================
     SCREENS. Each factory returns {name, bg, shade, first, html(), act(key), back(), pauseBack, onCur()}
     ====================================================================== */
  const SCR = {};

  /* ---- menu ---- */
  /* ---------- the main menu's living background and title card ----------
     A 480x270 canvas over the menu background (same cover fit) redraws only what moves: stars twinkle, the moon's halo breathes
     and a glint crosses it, the keep's one lit window flickers. Positions come from the background itself (tools/art/bg_keep.py:
     moon (382,60) r27, window at x 370..372, y 96..101); stars are found by scanning the image for isolated bright pixels.
     Everything is drawn pixel by pixel with ordered dithering, stepped at ~12 fps like the rest of the pixel art. */
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const bay = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;
  let menuFxSrc = null;           // {data, stars:[{x,y,c,ph,sp,big}]} from the background image, computed once
  function menuFxPrep(cb) {
    if (menuFxSrc) return cb(menuFxSrc);
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = 480; c.height = 270;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      let d; try { d = g.getImageData(0, 0, 480, 270).data; } catch (e) { return; }
      const L = (x, y) => { const i = (y * 480 + x) * 4; return d[i] + d[i + 1] + d[i + 2]; };
      const stars = [];
      for (let y = 2; y < 200; y++) for (let x = 2; x < 478; x++) {
        if (Math.hypot(x - 382, y - 60) < 34) continue;                        // not the moon
        const l = L(x, y);
        if (l < 190) continue;
        const nb = Math.max(L(x - 1, y), L(x + 1, y), L(x, y - 1), L(x, y + 1));
        if (l - nb < 45) continue;                                            // a lone bright pixel: a star (a cross's centre counts)
        const r = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, u = r - Math.floor(r);
        stars.push({ x, y, l, ph: u * 6.283, sp: .6 + u * 1.4, big: l > 480, sky: [d[((y - 2) * 480 + x) * 4], d[((y - 2) * 480 + x) * 4 + 1], d[((y - 2) * 480 + x) * 4 + 2]] });
      }
      menuFxSrc = { d, stars }; cb(menuFxSrc);
    };
    im.src = BG.menu;
  }
  function menuFx(cv, lightAt) {   // lightAt: performance.now() time the keep's window lights (0: already lit)
    const g = cv.getContext('2d'), calmNow = calm();
    let src = null, raf = 0, last = -1, lit = lightAt || 0;
    const px = (x, y, c) => { g.fillStyle = c; g.fillRect(x, y, 1, 1); };
    const at = (x, y) => { const i = (y * 480 + x) * 4, D = src.d; return [D[i], D[i + 1], D[i + 2]]; };
    function frame(now) {
      if (!cv.isConnected) return;                                            // the menu is gone: stop
      raf = requestAnimationFrame(frame);
      const step = Math.floor(now / 83);                                       // ~12 fps, stepped like the rest of the pixel art
      if (step === last || !src) return; last = step;
      const t = now / 1000;
      g.clearRect(0, 0, 480, 270);
      // stars: dim, rest, brighten; the bright ones sometimes flare into a small cross
      for (const s of src.stars) {
        const b = Math.sin(t * s.sp + s.ph) + .35 * Math.sin(t * s.sp * 2.7 + s.ph * 3);
        if (b < -.9) { const k = s.sky; px(s.x, s.y, `rgb(${k[0]},${k[1]},${k[2]})`); }
        else if (b > 1.05) {
          px(s.x, s.y, '#f4ecdc');
          if (s.big || b > 1.25) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) px(s.x + dx, s.y + dy, b > 1.25 ? '#a89cb0' : '#5a5068');
          if (s.big && b > 1.25) for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) px(s.x + dx, s.y + dy, '#4a4258');
        }
      }
      // the moon: a halo that breathes (dithered, only on open sky, never over the keep), and a slow band of light across its face
      const mx = 382, my = 60, mr = 27, breathe = .5 + .5 * Math.sin(t * 1.1);
      for (let y = my - mr - 5; y <= my + mr + 5; y++) for (let x = mx - mr - 5; x <= mx + mr + 5; x++) {
        const r = Math.hypot(x - mx, y - my);
        if (r <= mr + .5 || r > mr + 5) continue;
        const o = at(x, y); if (o[0] + o[1] + o[2] < 60 || o[0] > 120) continue;   // keep silhouette / clouds' bright edge: leave alone
        const dens = (1 - (r - mr) / 5) * (.06 + .24 * breathe);
        if (bay(x, y) < dens) px(x, y, r < mr + 2.5 ? '#5a5266' : '#3e3750');
      }
      const band = ((t * 9) % 90) - 30;                                          // a soft band of light drifting across the face
      for (let y = my - mr; y <= my + mr; y++) for (let x = mx - mr; x <= mx + mr; x++) {
        if (Math.hypot(x - mx, y - my) > mr - .5) continue;
        const o = at(x, y); if (o[0] < 150) continue;                             // only lit moon pixels
        const k = 1 - Math.abs((x - mx) + (y - my) * .6 - band) / 9;
        if (k > 0 && bay(x + 1, y) < k * .45) px(x, y, '#f6f0e2');
      }
      const gp = (t % 7.5) / .6;                                                // every 7.5 s a glint swells on the rim, then fades
      if (gp < 1) {
        const gx = mx - 18, gy = my - 19, n = gp < .5 ? Math.round(gp * 8) : Math.round((1 - gp) * 8);
        px(gx, gy, '#ffffff');
        for (let i = 1; i <= n; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) px(gx + dx * i, gy + dy * i, i < n / 2 + 1 ? '#f6f0e2' : '#a89cb0');
      }
      // the lit window: three flame columns that rise and fall, and a flickering spill of light on the stone around it
      const wx = 370, wy = 96, f = step, ign = (now - lit) / 600;           // ign: 0 when it's lit, 1 once the flame has grown
      const hsh = i => { const r = Math.sin((f + i * 17) * 12.9898) * 43758.5453; return r - Math.floor(r); };
      g.fillStyle = ign < 0 ? '#06050a' : '#2a0e08'; g.fillRect(wx, wy, 3, 6);   // before it lights, the window is as dark as the wall
      if (ign >= 0 && ign < .25) px(wx + 1, wy + 5, (step & 1) ? '#ffd890' : '#c2501c');   // a spark catches
      else if (ign >= .25) for (let i = 0; i < 3; i++) {
        const grow = Math.min(1, (ign - .25) / .75);
        const h = Math.max(1, Math.round((3 + Math.floor(hsh(i) * 3) + (i === 1 ? 1 : 0)) * grow) - (i !== 1 && grow < .6 ? 1 : 0));  // 3..6 tall, the middle one tallest
        for (let j = 0; j < h; j++) px(wx + i, wy + 5 - j, j >= h - 1 ? '#5a2414' : j >= h - 2 ? '#c2501c' : i === 1 && j < 2 ? '#ffd890' : '#ff9a3c');
      }
      const spill = ign < .25 ? 0 : (.25 + .35 * hsh(9)) * Math.min(1, ign);
      for (let y = wy - 3; y < wy + 9; y++) for (let x = wx - 3; x < wx + 6; x++) {
        if (x >= wx && x < wx + 3 && y >= wy && y < wy + 6) continue;
        const r = Math.hypot(x - (wx + 1), y - (wy + 3)); if (r > 4.5) continue;
        const o = at(x, y); if (o[0] + o[1] + o[2] > 60) continue;              // only on the dark keep wall
        if (bay(x, y) < spill * (1 - r / 4.5)) px(x, y, r < 2.6 ? '#3a160c' : '#22100c');
      }
      // match the menu's left-side shade, so effects sit in the picture instead of on top of it
      g.globalCompositeOperation = 'source-atop';
      const sh = g.createLinearGradient(0, 0, 480, 0);
      sh.addColorStop(0, 'rgba(8,7,12,.82)'); sh.addColorStop(.42, 'rgba(8,7,12,.55)'); sh.addColorStop(.75, 'rgba(8,7,12,.08)'); sh.addColorStop(1, 'rgba(8,7,12,.08)');
      g.fillStyle = sh; g.fillRect(0, 0, 480, 270);
      g.globalCompositeOperation = 'source-over';
    }
    menuFxPrep(sv => { src = sv; if (calmNow) { frame(0); cancelAnimationFrame(raf); } });
    if (!calmNow) raf = requestAnimationFrame(frame);
    return { light() { if (lit > performance.now()) lit = performance.now() - 600; } };
  }
  /* flames on the title: a second 480x270 canvas over the menu (same fit as the background) on which small flame tongues lick up
     from the top edges of the letters and embers drift off them. The letters are found by drawing the title, in its own font,
     into a scratch canvas at the background's pixel scale and taking the topmost lit pixel of each column. Stepped at
     ~16 fps; the palette is the keep window's. rate(now) says how strong the fire is (0..1, more for a burst). */
  function titleFlames(fg, scr, rate) {
    const g = fg.getContext('2d'), P = [], FL = ['#fff0c0', '#ffd890', '#ff9a3c', '#c2501c', '#5a2414'];
    let tops = [], measured = 0, last = -1;
    function measure(now) {
      measured = now;
      const t = scr.querySelector('.ui-h1t'); if (!t) return;
      const sr = scr.getBoundingClientRect(), tr = t.getBoundingClientRect(); if (!sr.width) return;
      const k = 480 / sr.width, cs = getComputedStyle(t);
      const c = document.createElement('canvas'); c.width = 480; c.height = 270;
      const x = c.getContext('2d'); x.font = `${cs.fontWeight} ${parseFloat(cs.fontSize) * k}px ${cs.fontFamily}`; x.textBaseline = 'alphabetic';
      const m = x.measureText(t.textContent), asc = m.actualBoundingBoxAscent || parseFloat(cs.fontSize) * k * .75;
      const ox = (tr.left - sr.left) * k, oy = (tr.top - sr.top) * k + (tr.height * k - (asc + (m.actualBoundingBoxDescent || 0))) / 2 + asc;
      x.fillStyle = '#fff'; x.fillText(t.textContent, ox, oy);
      const d = x.getImageData(0, 0, 480, 270).data, on = (xx, yy) => d[(yy * 480 + xx) * 4 + 3] > 110;
      tops = [];
      for (let xx = 0; xx < 480; xx++) for (let yy = 1; yy < 269; yy++) if (on(xx, yy)) { tops.push([xx, yy]); break; }   // the top of each column: flames lick from the outline, not inside the letters
    }
    function frame(now) {
      if (!fg.isConnected) return;
      requestAnimationFrame(frame);
      if (!measured || now - measured > 700) measure(now);                  // the title swells during the card: follow it
      const step = Math.floor(now / 62); if (step === last) return;
      const n = step - last; last = step;
      const r = rate(now);
      if (tops.length && r > 0) {
        for (let i = 0; i < 9 * r * Math.min(n, 3); i++) { const [x, y] = tops[(Math.random() * tops.length) | 0]; P.push({ x, y, h: 2 + (Math.random() * (2 + 4 * Math.min(r, 1))) | 0, w: Math.random() < .4 ? 2 : 1, life: 3 + (Math.random() * 5 | 0), t: 0, k: 'tongue' }); }
        for (let e = 0; e < (Math.random() < .9 * r % 1 ? 1 : 0) + Math.floor(.9 * r); e++) { const [x, y] = tops[(Math.random() * tops.length) | 0]; P.push({ x, y: y - 2, vx: (Math.random() - .5) * .5, vy: -.45 - Math.random() * .5, life: 14 + (Math.random() * 16 | 0), t: 0, k: 'ember' }); }
      }
      g.clearRect(0, 0, 480, 270);
      for (let i = P.length - 1; i >= 0; i--) {
        const q = P[i]; q.t++;
        if (q.t > q.life) { P.splice(i, 1); continue; }
        const a = q.t / q.life;
        if (q.k === 'tongue') {                                              // a 1px flame column that rises, thins and goes out
          const h = Math.max(1, Math.round(q.h * (a < .5 ? 1 : 2 * (1 - a)))), lift = Math.round(a * 2), sway = (q.t + q.x) % 3 === 0 ? (q.x & 1 ? 1 : -1) : 0;
          for (let j = 0; j < h; j++) { g.fillStyle = FL[Math.min(4, Math.floor(j / Math.max(1, h) * 3 + a * 2))]; g.fillRect(q.x + (j >= h - 2 ? sway : 0), q.y - 1 - lift - j, j < h / 2 ? q.w : 1, 1); }
        } else {                                                             // an ember: drifts up, sways, cools
          q.x += q.vx + Math.sin((q.t + q.y) * .5) * .25; q.y += q.vy;
          g.fillStyle = FL[Math.min(4, 1 + Math.floor(a * 4))]; g.fillRect(Math.round(q.x), Math.round(q.y), 1, 1);
        }
      }
    }
    return { start() { requestAnimationFrame(frame); }, burst(n) { for (let i = 0; i < n && tops.length; i++) { const [x, y] = tops[(Math.random() * tops.length) | 0]; P.push({ x, y: y - 1, vx: (Math.random() - .5) * 1.4, vy: -.6 - Math.random() * 1.1, life: 10 + (Math.random() * 14 | 0), t: 0, k: 'ember' }); } } };
  }
  /* the opening, once per page load (any key or click skips it): the moon and the keep alone; at 2 s the keep's window lights;
     at 5 s the title card: a pale silhouette fades in, swells to a white-hot bloom and the gold lettering resolves out of the
     light; when it snaps in (7.3 s) the rest of the menu snaps in with it, and an ember halo lingers on the title and fades. */
  let menuIntroSeen = false;
  const INTRO_LIGHT = 2000, INTRO_TITLE = 5000, INTRO_LOCK = INTRO_TITLE + 2300;
  SCR.menu = p => {
   const intro = !menuIntroSeen && !calm();
   let introT = [], introOn = intro, fx = null, flames = null;
   function introEnd(skip) {
     if (!introOn) return; introOn = false; menuIntroSeen = true; introT.forEach(clearTimeout);
     if (fx) fx.light();
     if (flames) setTimeout(() => flames && flames.burst(skip ? 14 : 36), 16);   // the title catches as it snaps in
     const s = R && R.querySelector('.ui-s.ui-menu'); if (!s) return;
     s.classList.add('is-locked', 'is-ready'); if (skip) s.classList.add('is-skip');
   }
   return {
    name: 'menu', bg: 'menu', shade: 'left', first: p.focus || (p.save ? 'cont' : 'new'),
    onKey(a) { if (introOn) { introEnd(true); return true; } return false; },
    html() {
      queueMicrotask(() => {
        const s = R && R.querySelector('.ui-s.ui-menu'); if (!s) return;
        const fg = s.querySelector('.ui-fgfx');
        if (fg && !fg.dataset.on && !calm()) {
          fg.dataset.on = 1; s.appendChild(fg);                                // over everything, sized like the background
          flames = titleFlames(fg, s, () => introOn ? 0 : 1);   // no fire until the title snaps in; then it catches all at once
          flames.start();
        }
        const cv = s.querySelector('.ui-bgfx'); if (cv && !cv.dataset.on) { cv.dataset.on = 1; s.insertBefore(cv, s.querySelector('.ui-c'));   // sized like the background, not the content box
          fx = menuFx(cv, introOn ? performance.now() + INTRO_LIGHT : 0); }
        if (introOn && !s.classList.contains('is-intro')) {
          s.classList.add('is-intro');
          introT.push(setTimeout(() => s.classList.add('is-title'), INTRO_TITLE));
          introT.push(setTimeout(() => introEnd(false), INTRO_LOCK));
          R.addEventListener('pointerdown', () => introEnd(true), { once: true });
          const anyKey = e => { window.removeEventListener('keydown', anyKey, true); if (!introOn) return; e.preventDefault(); e.stopPropagation(); introEnd(true); };
          window.addEventListener('keydown', anyKey, true);   // any key at all skips it, and that press goes no further
        } else if (!introOn) s.classList.add('is-ready');
      });
      const sv = p.save, as = p.asc;
      const items = [
        ...(sv ? [['cont', 'Continue', '', '']] : []),
        ['new', 'New Run', '', ''],
        ...(as ? [['asc', `Ascension ${as.level ? num(as.level) : 'off'}`, ESC(as.text), as.level ? ' is-asc' : '']] : []),
        ['hist', 'History', '', p.hasHistory ? '' : ' is-dim'],
        ['lab', 'Testing Grounds', '', '']
      ];
      const ttl = ESC(p.title || 'The Ashen Road');
      return `<canvas class="ui-bgfx" width="480" height="270" aria-hidden="true"></canvas><canvas class="ui-fgfx" width="480" height="270" aria-hidden="true"></canvas><div class="ui-menu">` +
        `<div class="ui-title">${p.kicker ? `<span class="ui-kicker">${ESC(p.kicker)}</span>` : ''}<h1 class="ui-h1"><span class="ui-h1t">${ttl}</span><span class="ui-h1g" aria-hidden="true">${ttl}</span></h1><i class="ui-rule" aria-hidden="true"></i>${p.subtitle ? `<p class="ui-tag">${ESC(p.subtitle)}</p>` : ''}</div>` +
        `<nav class="ui-mlist" aria-label="Main menu">${items.map(([k, l, s, c], i) => `<button type="button" class="ui-mi${c}" style="--i:${i}" data-f="${k}">${SCONCE}<b>${l}</b>${s ? `<small>${s}</small>` : ''}</button>`).join('')}</nav>` +
        `</div>` + foot(['vmove', 'choose'], p.onSettings ? btn('settings', 'Settings', 'ui-setbtn') : '');
    },
    act(k) { if (introOn) { introEnd(true); return; } if (k === 'settings') fire(p.onSettings); else if (k === 'cont') fire(p.onContinue); else if (k === 'new') fire(p.onNewRun); else if (k === 'asc') fire(p.onAsc); else if (k === 'hist') fire(p.onHistory); else if (k === 'lab') fire(p.onLab); },
    back() { return false; }
   };
  };

  /* ---- settings: a list of setting pages (only Controls so far). p: {onControls, onBack} ---- */
  SCR.settings = p => {
    const items = [['controls', 'Controls', 'Rebind fight controls for keyboard, mouse and controller.', p.onControls]];
    return {
      name: 'settings', bg: 'menu', shade: 'std', first: p.focus || items[0][0],
      html() {
        return head('Settings', '') +
          `<div class="ui-body ui-setwrap"><nav class="ui-setlist ui-panel" aria-label="Settings">` +
          items.map(([k, l, d]) => `<button type="button" class="ui-setrow" data-f="${k}"><b>${l}</b><span>${d}</span><i class="ui-chev" aria-hidden="true">›</i></button>`).join('') +
          `</nav></div>` + foot(['vmove', 'open', 'back'], btn('back', 'Back'));
      },
      act(k) { if (k === 'back') return fire(p.onBack); const it = items.find(x => x[0] === k); if (it) fire(it[3]); },
      back() { fire(p.onBack); return true; }, pauseBack: true
    };
  };

  /* ---- controls: rebind fight controls. p: {controls: Engine.controls, onBack}
     Each action has two slots per device. Choosing a slot waits for the next key / mouse button / wheel (or pad button);
     Esc cancels, Backspace clears, right-click on a slot clears it. Menus are not remapped. ---- */
  SCR.controls = p => {
    const C = p.controls;
    const st = { dev: 'kb', cap: null, note: '' };
    const name = (dev, v) => dev === 'kb' ? C.keyName(v) : C.padName(v);
    const label = id => (C.actions.find(a => a.id === id) || {}).label || id;
    let scr;
    function capture(a, slot) {
      st.cap = { a, slot }; st.note = '';
      render(true);
      C.capture(st.dev, v => {
        const dev = st.dev; st.cap = null;
        if (v == null) st.note = '';
        else if (v === 'clear') { C.bind(dev, a, slot, 'clear'); st.note = `${label(a)}: slot cleared.`; }
        else {
          const from = C.bind(dev, a, slot, v);
          st.note = from ? `${name(dev, v)} moved from ${label(from)} to ${label(a)}.` : `${label(a)}: ${name(dev, v)}.`;
          if (window.Engine) Engine.sfx('select');
        }
        if (S === scr) render(true);
      });
    }
    return scr = {
      name: 'controls', bg: 'menu', shade: 'std', first: 'b:up:0',
      html() {
        const b = C.get(st.dev), dev = st.dev;
        const tab = (k, l) => `<button type="button" class="ui-btn ui-ctab${st.dev === k ? ' is-on' : ''}" data-f="t-${k}" aria-pressed="${st.dev === k}">${l}</button>`;
        const slot = (a, i) => {
          const v = b[a][i], cap = st.cap && st.cap.a === a && st.cap.slot === i;
          const txt = cap ? (dev === 'kb' ? 'Press a key…' : 'Press a button…') : v != null ? ESC(name(dev, v)) : '–';
          return `<button type="button" class="ui-cslot${cap ? ' is-cap' : ''}${v == null && !cap ? ' is-empty' : ''}" data-f="b:${a}:${i}" aria-label="${ESC(label(a))}, ${i ? 'second' : 'first'} binding: ${v != null ? ESC(name(dev, v)) : 'none'}">${txt}</button>`;
        };
        const rows = C.actions.map(({ id, label: l }) => `<li class="ui-crow"><span class="ui-cact">${ESC(l)}</span>${slot(id, 0)}${slot(id, 1)}</li>`).join('');
        const help = st.cap ? (dev === 'kb' ? 'Press a key, mouse button or wheel. Esc cancels, Backspace clears.' : 'Press a button on your controller. Esc cancels.')
          : st.note ? ESC(st.note) : (dev === 'pad' && !C.padConnected ? 'No controller found. Press a button on it, then choose a slot.' : 'Choose a slot, then press the new input. Right-click a slot to clear it.');
        return head('Controls', 'Fight controls. Menus always use the standard buttons.', `<div class="ui-ctabs">${tab('kb', 'Keyboard &amp; mouse')}${tab('pad', 'Controller')}</div>`) +
          `<div class="ui-body ui-cwrap ui-panel"><ol class="ui-clist" data-scroll="main">${rows}</ol></div>` +
          `<p class="ui-cnote${st.cap ? ' is-cap' : ''}" aria-live="polite">${help}</p>` +
          foot(['move', 'choose', 'back'], btn('reset', 'Reset to defaults') + btn('back', 'Back'));
      },
      act(k) {
        if (st.cap) return;
        if (k === 'back') { C.cancel(); return fire(p.onBack); }
        if (k === 'reset') { C.reset(st.dev); st.note = `${st.dev === 'kb' ? 'Keyboard & mouse' : 'Controller'} reset to defaults.`; return render(true); }
        if (k === 't-kb' || k === 't-pad') { st.dev = k.slice(2); st.note = ''; return render(true); }
        if (k.startsWith('b:')) { const [, a, i] = k.split(':'); capture(a, +i); }
      },
      onKey(a) { return !!st.cap; },
      back() { if (st.cap) return true; C.cancel(); fire(p.onBack); return true; }, pauseBack: true,
      clear(k) { if (st.cap || !k.startsWith('b:')) return; const [, a, i] = k.split(':'); C.bind(st.dev, a, +i, 'clear'); st.note = `${label(a)}: slot cleared.`; render(true); }
    };
  };

  /* ---- history ---- */
  SCR.history = p => {
    const runs = (p.runs || []).slice().sort((a, b) => (new Date(b.startedAt || 0)) - (new Date(a.startedAt || 0)));
    const open = new Set();
    const total = p.totalFloors || 4;
    const resLabel = r => r === 'victory' ? 'Victory' : r === 'defeat' ? 'Fallen' : 'Abandoned';
    const fate = run => run.result === 'victory' ? `Felled ${the(run.killedBy || 'Ashen Revenant')}` : run.killedBy ? `Slain by ${the(run.killedBy)}` : '';
    return {
      name: 'history', bg: 'summary', shade: 'std', first: runs.length ? 'r0' : 'back',
      html() {
        const list = runs.length ? runs.map((run, i) => {
          const isOpen = open.has(i);
          const log = (run.log || []).map(l => `<li class="ui-tl t-${ESC(l.type)}">${pix(TYPE_ICON[l.type] || 'dot', 'ui-tli')}<span class="ui-tlf">${ROMAN[(l.floor || 1) - 1] || l.floor || ''}</span><span class="ui-tlt"><b>${ESC(l.title || CAP(l.type))}</b> <span>${ESC(l.text || '')}</span></span><span class="ui-tlhp">${l.hpAfter != null ? `HP ${num(l.hpAfter)}` : ''}</span></li>`).join('');
          return `<li class="ui-hitem${isOpen ? ' is-open' : ''}">` +
            `<button type="button" class="ui-hrow res-${ESC(run.result)}" data-f="r${i}" aria-expanded="${isOpen}">` +
            `<span class="ui-res">${resLabel(run.result)}</span>` +
            `<span class="ui-hmain"><b>${ESC(starterName(run.starter))}</b><span>${fate(run)}</span></span>` +
            `<span class="ui-hmeta"><span>${num(run.floorsCleared || 0)}/${total} floors</span><span>${fmtDate(run.startedAt)}</span></span>` +
            `<span class="ui-chev" aria-hidden="true">${isOpen ? '▴' : '▾'}</span></button>` +
            (isOpen ? `<ol class="ui-tlist ui-hlog">${log || '<li class="ui-empty">No floors were logged.</li>'}</ol>` : '') +
            `</li>`;
        }).join('') : '';
        return head('History', '') +
          `<div class="ui-body ui-hwrap">` +
          (runs.length ? `<ol class="ui-hlist" data-scroll="main">${list}</ol>` :
            `<div class="ui-panel ui-emptybox">${pix('event', 'ui-eicon')}<b>No runs yet.</b></div>`) +
          `</div>` + foot(runs.length ? ['vmove', 'open', 'back'] : ['back'], btn('back', 'Back'));
      },
      act(k) {
        if (k === 'back') return fire(p.onBack);
        const i = +k.slice(1);
        if (open.has(i)) open.delete(i); else open.add(i);
        render(true);
        const el = curEl(); if (el) { const li = el.closest('.ui-hitem'); if (li) reveal(li); }
      },
      back() { fire(p.onBack); return true; }, pauseBack: true
    };
  };

  /* ---- oath (2 steps) ---- */
  SCR.oath = p => {
    const st = { step: 1, starter: null, view: 0 };
    const starters = p.starters || CT().starters || [];
    const bonus = p.bonusIds || [];
    const chOf = s => (CT().characters || {})[s && s.id] || null;
    function infoHTML(s) {
      if (!s) return '';
      const ch = chOf(s), pk = (ch && ch.perk) || {};
      return `<span class="ui-cs-class">${ESC(s.n)}</span>` +
        (ch ? `<h2 class="ui-cs-name">${ESC(ch.n)} <small>${ESC(ch.title || '')}</small></h2>` +
          `<span class="ui-cs-stats"><span><i>HP</i> <b>${ch.maxHp}</b></span><span><i>Flasks</i> <b>${ch.flasks}</b></span></span>` +
          (pk.n ? `<span class="ui-cs-perk"><b>${ESC(pk.n)}</b><small>${ESC(pk.text || '')}</small></span>` : '') : '');
    }
    function thumbHTML(s, i) {
      const ch = chOf(s);
      return `<button type="button" class="ui-cs-thumb" data-f="s${i}" style="--c:${COLOR(s.c)}" aria-label="${ESC(s.n + (ch ? ', ' + ch.n : ''))}">` +
        (ch ? (ch.portrait ? `<img class="ui-cs-tface${ch.portraitArt ? ' art' : ''}" src="${ESC(ch.portrait)}" alt="" draggable="false"${ch.portraitFace ? ` style="--face:${ESC(ch.portraitFace)}"` : ''}>`
          : `<canvas width="72" height="74" data-port="${ESC(ch.sprite)}" data-still="1"></canvas>`) : `<b>${ESC(s.n[0] || '?')}</b>`) + `</button>`;
    }
    // the big figure: the character's drawn portrait where it has one (shown as drawn, at a whole-number scale),
    // otherwise its sprite sheet's idle
    function bigHTML(ch) {
      return ch.portrait ? `<img class="ui-cs-portrait${ch.portraitArt ? ' art' : ''}" src="${ESC(ch.portrait)}" alt="" draggable="false">`
        : `<canvas class="ui-cs-big" width="72" height="74" data-port="${ESC(ch.sprite)}" data-big="1"></canvas>`;
    }
    function showChar(i) {
      const s = starters[i]; if (!s || !R) return;
      st.view = i;
      const box = R.querySelector('[data-csinfo]'), stage = R.querySelector('.ui-cs-stage'), cs = R.querySelector('.ui-cs');
      if (box) box.innerHTML = infoHTML(s);
      const ch = chOf(s);
      if (stage && ch) stage.innerHTML = bigHTML(ch);
      if (cs) cs.style.setProperty('--c', COLOR(s.c));
    }

    return {
      name: 'oath', bg: 'oath', shade: 'std', first: 's0',
      html() {
        const steps = `<ol class="ui-steps" aria-label="Steps"><li class="${st.step === 1 ? 'is-on' : 'is-done'}">I · Oath</li><li class="${st.step === 2 ? 'is-on' : ''}">II · Gift</li></ol>`;
        if (st.step === 1) {
          setTimeout(startPorts, 0);
          const v = starters[st.view] || starters[0], vch = chOf(v);
          if (!starters.length) return `<div class="ui-body"><p class="ui-empty">No starter decks are defined.</p></div>` + foot(['back'], btn('back', 'Back'));
          return `<div class="ui-body ui-cs" style="--c:${COLOR(v.c)}">` +
            `<div class="ui-cs-stage" aria-hidden="true">${vch ? bigHTML(vch) : ''}</div>` +
            `<div class="ui-cs-info ui-panel" data-csinfo>${infoHTML(v)}</div>` +
            `<nav class="ui-cs-row" aria-label="Characters">${starters.map(thumbHTML).join('')}</nav>` +
            `</div>` + foot(['move', 'choose', 'back'], btn('back', 'Back'));
        }
        const s = starters[st.starter] || {};
        return head('A Parting Gift', '', steps) +
          `<div class="ui-body ui-row4">${bonus.map((id, i) => `<button type="button" class="ui-cbtn" style="--i:${i}" data-f="b${i}" data-entry="${ESC(id)}" aria-label="${ESC(cardData(id).n)}">${cardHTML(id)}</button>`).join('')}</div>` +
          foot(['move', 'take', 'info', 'back'], btn('back', 'Back') + btn('skip', 'Take nothing'));
      },
      onCur(k, el) { setDetail(el); if (st.step === 1 && k && k[0] === 's' && k !== 'skip') showChar(+k.slice(1)); },
      act(k) {
        if (k === 'back') return this.back();
        if (k[0] === 's' && k !== 'skip') { const go = () => { st.starter = +k.slice(1); st.step = 2; this.first = 'b0'; const sd = starters[st.starter] || {}, sc = chOf(sd) || {}; if (window.DeckView) DeckView.set({ deck: sd.deck || [], relics: sd.relic ? [sd.relic] : [], hp: sc.maxHp || 200, maxHp: sc.maxHp || 200, flasks: sc.flasks || 3, force: true }); render(); }; window.Transitions ? Transitions.run(go) : go(); return; }
        const s = starters[st.starter];
        if (!s) return;
        if (k === 'skip') return animThen(null, 'skip', 240, p.onConfirm, { starterId: s.id, bonusId: null });
        if (k[0] === 'b') return animThen(curEl(), 'take', 520, p.onConfirm, { starterId: s.id, bonusId: bonus[+k.slice(1)] });
      },
      back() {
        if (st.step === 2) { const go = () => { st.step = 1; this.first = 's' + (st.starter || 0); if (window.DeckView) DeckView.set(null); render(); }; window.Transitions ? Transitions.run(go) : go(); return true; }
        if (typeof p.onBack === 'function') { fire(p.onBack); return true; }
        return false;
      },
      pauseBack: true
    };
  };

  /* ---- map ---- */
  const NODE_LINE = {
    oath: '', fight: '', event: '', boss: ''
  };
  const NODE_NAME = { oath: 'Oath', fight: 'Fight', elite: 'Elite', event: 'Unknown', boss: 'Boss', shop: 'Pedlar', camp: 'Campfire' };
  SCR.map = p => {
    const mv = p.map || { rows: [] };
    const run = p.run || {};
    const ch = mv.rows.flat().filter(x => x.state === 'current');
    const st = { modal: false };
    return {
      name: 'map', bg: 'map', shade: 'map', first: ch.length ? 'n' + ch[0].id : 'deck',
      get modal() { return st.modal; },
      html() {
        const lu = p.levelUp ? `<div class="ui-lvl-dim" aria-hidden="true"></div><div class="ui-lvlup" aria-live="polite"><div class="ui-lvl-burst" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--a:${i * 360 / 14}deg;--d:${(i % 3) * 40}ms"></i>`).join('')}</div>` +
          `<b class="ui-lvl-h">Level up</b><span class="ui-lvl-n"><s>${num(p.levelUp.from)}</s><i>→</i><em>${num(p.levelUp.to)}</em></span>` +
          (p.levelUp.pts ? `<small>+${num(p.levelUp.pts)} attribute point${p.levelUp.pts === 1 ? '' : 's'}</small>` : '') + `</div>` : '';
        return `<div class="ui-mapgrid ui-mapsolo"><div class="ui-pathcol ui-bcol"><h2 class="ui-h ui-maph">The Road <small>Floor ${num(Math.min(mv.floor + 1, mv.total))} of ${num(mv.total)}${mv.asc ? ` · Ascension ${num(mv.asc)}` : ''}</small></h2>${p.notice ? `<p class="ui-mnotice" role="status">${pix('stain')}<span>${ESC(p.notice)}</span></p>` : ''}${bmapHTML(mv, 'choices')}<p class="ui-mdetail" data-detail>&nbsp;</p></div></div>` + lu +
          foot(['move', 'enter', 'info'], '') + (st.modal ? deckModal(run.deck, 'Your Deck') : '');
      },
      onCur(k, el) { const d = R && R.querySelector('.ui-bcol [data-detail]'); if (d) d.innerHTML = el && el.dataset.info ? el.dataset.info : '&nbsp;'; },
      act(k) {
        if (k === 'close') { this.close(); return; }
        if (k === 'deck' && window.DeckView) { DeckView.show(); return; }
        if (k === 'deck') { st.modal = true; this.first = 'dk0'; render(); return; }
        if (k === 'enter') { const f = UI.focused; if (f && f[0] === 'n') fire(p.onEnter, f.slice(1)); return; }
        if (k[0] === 'n' && ch.some(x => 'n' + x.id === k)) { fire(p.onEnter, k.slice(1)); return; }
        if (k.startsWith('rel')) return; // relic: tooltip only
      },
      close() {
        const m = R && R.querySelector('.ui-modal'), scr = S, self = this;
        const done = () => { st.modal = false; self.first = 'deck'; render(); };
        if (!m || calm()) return done();
        scr.locked = true; m.classList.add('ui-mclose');
        setTimeout(() => { if (S === scr) scr.locked = false; done(); }, 130);
      },
      back() { if (st.modal) { this.close(); return true; } return false; },
      get pauseBack() { return st.modal; }
    };
  };

  function relicCard(id) {
    const rel = relicData(id);
    return `<div class="ui-card is-relic r-${ESC(rel.rarity || 'common')}"><span class="ui-rtag">Relic</span><span class="ui-art">${relicIcon(id, 'ui-ico')}</span><b class="ui-cn">${ESC(rel.n)}</b><small class="ui-area">${ESC(CAP(rel.rarity || 'common'))}</small><span class="ui-txt">${ESC(rel.text || '')}</span></div>`;
  }

  /* ---- shop: the ash pedlar. Items: {kind:'card'|'relic'|'remove', id, price, sold} ---- */
  SCR.shop = p => {
    const items = p.items || [], site = p.site || {};
    const gold = +p.gold || 0;
    const poor = it => !it.sold && gold < it.price;
    const blocked = it => it.sold || poor(it) || (it.kind === 'remove' && p.canRemove === false);
    const coin = '<img class="ui-coin" src="assets/coin_icon.png" alt="">';
    const firstOk = Math.max(0, items.findIndex(it => !blocked(it)));
    return {
      name: 'shop', bg: site.bg || 'shop', shade: 'center',
      first: p.focus != null ? 's' + p.focus : (items.some(it => !blocked(it)) ? 's' + firstOk : 'leave'),
      html() {
        const tiles = items.map((it, i) => {
          const inner = it.kind === 'card' ? cardHTML(it.id) : it.kind === 'relic' ? relicCard(it.id) :
            `<div class="ui-card is-service"><span class="ui-rtag">Service</span><span class="ui-art">${pix('remove', 'ui-ico')}</span><b class="ui-cn">${ESC(site.removeName || 'Remove a card')}</b></div>`;
          const name = it.kind === 'card' ? cardData(it.id).n : it.kind === 'relic' ? relicData(it.id).n : (site.removeName || 'Remove a card');
          return `<div class="ui-sitem${it.sold ? ' is-sold' : ''}${poor(it) ? ' is-poor' : ''}${it.kind === 'relic' ? ' is-rel' : ''}">` +
            `<button type="button" class="ui-cbtn" style="--i:${i}" data-f="s${i}"${it.kind === 'card' ? ` data-entry="${ESC(it.id)}"` : ''}${blocked(it) ? ' aria-disabled="true"' : ''} aria-label="${ESC(name)}, ${it.sold ? 'sold' : it.price + ' gold'}">${inner}</button>` +
            `<span class="ui-price">${it.sold ? '<b>Sold</b>' : `${coin}<b>${num(it.price)}</b>`}</span></div>`;
        }).join('');
        return head(ESC(site.title || 'Pedlar'), '') +
          `<div class="ui-body ui-row4 ui-shoprow${p.again ? ' ui-noin' : ''}">${tiles}</div>` +
          foot(['move', 'buy', 'info', 'leave'], btn('leave', 'Leave'));
      },
      onCur(k, el) {
        if (!window.CardInfo) return;
        const it = k && k[0] === 's' ? items[+k.slice(1)] : null;
        CardInfo.mini(it && it.kind === 'card' && !it.sold ? it.id : null, el, { above: true });
      },
      act(k) {
        if (k === 'leave') { if (window.CardInfo) CardInfo.mini(null); return animThen(null, 'skip', 200, p.onLeave); }
        if (k[0] !== 's') return;
        const i = +k.slice(1), it = items[i], el = curEl();
        if (!it || blocked(it)) { if (el) { el.classList.remove('ui-deny'); void el.offsetWidth; el.classList.add('ui-deny'); } return; }
        if (window.CardInfo) CardInfo.mini(null);
        if (it.kind === 'remove') return fire(p.onBuy, i);
        return animThen(el, 'take', 420, p.onBuy, i);
      },
      back() { const el = R.querySelector('[data-f="leave"]'); if (el) setCur(el); return true; },
      pauseBack: false
    };
  };

  /* ---- reward ---- */
  SCR.reward = p => {
    const cards = p.cards || [];
    const rel = p.relic ? relicData(p.relic) : null;
    return {
      name: 'reward', bg: p.bg || 'road', shade: 'center', first: 'c0',
      html() {
        const rb = rel ? `<button type="button" class="ui-cbtn ui-relpick" style="--i:4" data-f="relic" data-info="${ESC(`<b>${ESC(rel.n)}</b> <span>Relic · ${ESC(CAP(rel.rarity || 'common'))}. ${ESC(rel.text || '')}</span>`)}" aria-label="Relic: ${ESC(rel.n)}">` +
          relicCard(p.relic) + `</button>` : '';
        return head(ESC(p.title || 'Spoils'), '') +
          `<div class="ui-body ui-row4">${cards.map((id, i) => `<button type="button" class="ui-cbtn" style="--i:${i}" data-f="c${i}" data-entry="${ESC(id)}" aria-label="${ESC(cardData(id).n)}">${cardHTML(id)}</button>`).join('')}${rb ? `<span class="ui-or" aria-hidden="true">or</span>${rb}` : ''}</div>` +
          foot(['move', 'take', 'info', 'skipb'], btn('skip', 'Skip'));
      },
      onCur(k, el) { setDetail(el); if (window.CardInfo) CardInfo.mini(el && el.dataset.entry, el); },
      act(k) {
        if (window.CardInfo) CardInfo.mini(null);
        if (k === 'skip') return animThen(null, 'skip', 240, p.onPick, null);
        if (k === 'relic') return animThen(curEl(), 'take', 520, p.onPick, { type: 'relic', id: p.relic });
        if (k[0] === 'c') return animThen(curEl(), 'take', 520, p.onPick, { type: 'card', id: cards[+k.slice(1)] });
      },
      back() { const el = R.querySelector('[data-f="skip"]'); if (el) setCur(el); return true; },
      pauseBack: false
    };
  };

  /* ---- event + eventResult ---- */
  function evLayout(ev, run, inner, keys) {
    return `<div class="ui-evgrid"><div class="ui-evleft"></div>` +
      `<section class="ui-evpanel ui-panel"><h2 class="ui-h">${ESC(ev.title || 'Unknown')}</h2><i class="ui-rule" aria-hidden="true"></i>${inner}${foot(keys, '')}</section></div>`;
  }
  SCR.event = p => {
    const ev = p.event || {};
    const ch = ev.choices || [];
    const can = c => { try { const r = p.canChoose ? p.canChoose(c) : { ok: true }; return r && typeof r === 'object' ? r : { ok: !!r }; } catch (e) { return { ok: true }; } };
    const firstOk = Math.max(0, ch.findIndex(c => can(c).ok));
    return {
      name: 'event', bg: ev.bg || 'shrine', shade: 'event', first: 'c' + firstOk,
      html() {
        const choices = ch.map((c, i) => {
          const r = can(c);
          return `<button type="button" class="ui-choice${r.ok ? '' : ' is-off'}" style="--i:${i}" data-f="c${i}"${r.ok ? '' : ' aria-disabled="true"'}>` +
            `<span class="ui-cl">${r.ok ? '<i class="ui-dot" aria-hidden="true"></i>' : `<i class="ui-lock" aria-hidden="true">${pix('lock')}</i>`}${ESC(c.label)}</span>` +
            (c.hint ? `<span class="ui-ch">${ESC(c.hint)}</span>` : '') +
            (!r.ok ? `<span class="ui-why">${ESC(r.why || 'Unavailable')}</span>` : '') + `</button>`;
        }).join('');
        // an optional side action that isn't part of the choice (the campfire's Attune): set apart above the choices
        const as = p.aside ? `<div class="ui-evaside"><button type="button" class="ui-aside" data-f="aside"><span class="ui-aside-ic" aria-hidden="true">${p.aside.badge != null ? `<b>${ESC(p.aside.badge)}</b>` : ''}</span>${ESC(p.aside.label)}${p.aside.pts ? `<i>${num(p.aside.pts)}</i>` : ''}</button></div>` : '';
        return evLayout(ev, p.run, `<div class="ui-evbody" data-f="body" data-scroll="main" tabindex="0" aria-label="Event text">${paras(ev.body)}</div>${as}<div class="ui-choices">${choices}</div>`, ['vmove', 'choose']);
      },
      act(k) {
        if (k === 'aside') { if (p.aside && p.aside.onPick) fire(p.aside.onPick); return; }
        if (k === 'body') { const c = R.querySelector('[data-f="c0"]'); if (c) setCur(c); return; }
        const i = +k.slice(1), c = ch[i];
        if (!c) return;
        if (!can(c).ok) { nope(curEl()); return; }
        animThen(curEl(), 'choose', 340, p.onChoose, i);
      },
      back() { return false; }
    };
  };
  SCR.eventResult = p => {
    const ev = p.event || {};
    return {
      name: 'event', bg: ev.bg || 'shrine', shade: 'event', first: 'go',
      html() {
        const ch = (p.changes || []).slice(0, 6), LBL = { add: 'Added', remove: 'Removed', upgrade: 'Upgraded', relic: 'Relic' };
        if (ch.some(c => c.t === 'remove')) setTimeout(() => { if (!R) return; R.querySelectorAll('.ui-chg-remove .ui-card').forEach(c => puff(c, 14)); }, 900);
        const strip = ch.length ? `<div class="ui-changes" aria-label="Changes">${ch.map((c, i) => `<div class="ui-chg ui-chg-${c.t}" style="--i:${i}">` +
          (c.t === 'relic' ? `<div class="ui-card is-relic"><span class="ui-art">${relicIcon(c.id, 'ui-ico')}</span><b class="ui-cn">${ESC((relicData(c.id) || {}).n || c.id)}</b></div>` : cardHTML(c.e)) +
          `<span class="ui-chgl">${LBL[c.t] || ''}</span></div>`).join('')}</div>` : '';
        return evLayout(ev, p.run, `<div class="ui-evbody ui-evres" data-f="body" data-scroll="main" tabindex="0" aria-label="Result">${paras(p.text || '')}</div>${strip}<div class="ui-choices ui-evgo">${btn('go', 'Continue', 'ui-primary')}</div>`, ['cont']);
      },
      act(k) { if (k === 'go') fire(p.onContinue); else { const g = R.querySelector('[data-f="go"]'); if (g) setCur(g); } },
      back() { return false; }
    };
  };

  /* ---- attrs: spend attribute points. p: {title, bg, attrs, points, level, maxHpFor(v), onConfirm(attrs), onBack} ---- */
  SCR.attrs = p => {
    const defs = CT().attributes || [], base = { ...(p.attrs || {}) }, cur = { ...base };
    const left = () => (p.points || 0) - defs.reduce((n, d) => n + (cur[d.id] - base[d.id]), 0);
    const show = (id, a) => CT().attrShow ? CT().attrShow(id, a, { maxHpFor: p.maxHpFor }) : String(a[id]);
    const rowInner = (d) => {
      const up = cur[d.id] - base[d.id];
      return `<span class="ui-at-n">${ESC(d.n)}</span><span class="ui-at-v">${num(cur[d.id])}${up ? `<em>+${up}</em>` : ''}</span>` +
        `<span class="ui-at-e"><i>${ESC(d.what)}</i> ${ESC(show(d.id, base))}${up ? ` <b>→ ${ESC(show(d.id, cur))}</b>` : ''}</span>`;
    };
    const head = () => `Level ${num(p.level || 1)} · ${left() ? `<b>${num(left())}</b> point${left() === 1 ? '' : 's'} to spend` : 'no points to spend'}`;
    const paint = () => {
      if (!R) return;
      defs.forEach((d, i) => { const el = R.querySelector(`[data-f="a${i}"]`); if (el) { el.innerHTML = rowInner(d); el.classList.toggle('is-up', cur[d.id] > base[d.id]); } });
      const h = R.querySelector('[data-athead]'); if (h) h.innerHTML = head();
      R.querySelectorAll('[data-f^="a"]').forEach(el => el.classList.toggle('is-max', !left()));
    };
    const bump = (k, n) => {
      const i = +k.slice(1), d = defs[i]; if (!d) return false;
      if (n > 0 && left() <= 0) { const el = curEl(); if (el) { el.classList.remove('ui-deny'); void el.offsetWidth; el.classList.add('ui-deny'); } return true; }
      if (n < 0 && cur[d.id] <= base[d.id]) return true;
      cur[d.id] += n; paint(); return true;
    };
    return {
      name: 'attrs', bg: p.bg || 'camp', shade: 'event', first: 'a0',
      html() {
        const rows = defs.map((d, i) => `<button type="button" class="ui-attr${!left() ? ' is-max' : ''}" style="--i:${i}" data-f="a${i}" title="${ESC(d.per)} per point" aria-label="${ESC(d.n)}">${rowInner(d)}</button>`).join('');
        return `<div class="ui-evgrid"><div class="ui-evleft"></div><section class="ui-evpanel ui-panel ui-atpanel"><h2 class="ui-h">${ESC(p.title || 'Attune')}</h2><i class="ui-rule" aria-hidden="true"></i>` +
          `<p class="ui-at-head" data-athead>${head()}</p><div class="ui-attrs">${rows}</div>` +
          foot(['vmove', 'adjust', 'back'], btn('back', 'Back') + btn('ok', 'Confirm', 'ui-primary')) + `</section></div>`;
      },
      onKey(a) {
        const k = S && S.curKey;
        if (!k || k[0] !== 'a') return false;
        if (a === 'right' || a === 'next' || a === 'use' || a === 'flask' || a === 'go') return bump(k, 1);
        if (a === 'left' || a === 'prev') return bump(k, -1);
        return false;
      },
      act(k) {
        if (k === 'ok') return fire(p.onConfirm, { ...cur });
        if (k === 'back') return fire(p.onBack);
        if (k[0] === 'a') bump(k, 1);
      },
      back() { const changed = defs.some(d => cur[d.id] !== base[d.id]); if (changed) { defs.forEach(d => cur[d.id] = base[d.id]); paint(); return true; } fire(p.onBack); return true; },
      pauseBack: false
    };
  };

  /* ---- cardPick ---- */
  SCR.cardPick = p => {
    const deck = p.deck || [];
    const ok = deck.map(e => { try { return p.filter ? !!p.filter(e) : true; } catch (er) { return true; } });
    const firstOk = ok.indexOf(true);
    const hasPrev = typeof p.preview === 'function';
    return {
      name: 'cardPick', bg: p.bg || 'shrine', shade: 'center', first: firstOk >= 0 ? 'k' + firstOk : (p.cancellable ? 'cancel' : 'none'),
      html() {
        const grid = deck.map((e, i) => ok[i]
          ? `<button type="button" class="ui-cbtn" style="--i:${Math.min(i, 18)}" data-f="k${i}" data-entry="${ESC(e)}" aria-label="${ESC(cardData(e).n)}">${cardHTML(e)}</button>`
          : `<div class="ui-cbtn is-off" style="--i:${Math.min(i, 18)}" aria-hidden="true">${cardHTML(e)}</div>`).join('');
        const btns = (p.cancellable ? btn('cancel', 'Cancel') : '') + (firstOk < 0 && !p.cancellable ? btn('none', 'Continue') : '');
        return head(ESC(p.title || 'Choose a card'), ESC(p.prompt || '')) +
          `<div class="ui-body ui-pick${hasPrev ? ' has-prev' : ''}">` +
          `<div class="ui-grid" data-scroll="main">${firstOk < 0 ? '<p class="ui-empty">No card here can be chosen.</p>' : ''}${grid}</div>` +
          (hasPrev ? `<aside class="ui-prev ui-panel" aria-live="polite"><p class="ui-kick">Preview</p><div class="ui-ba" data-ba></div></aside>` : '') +
          `</div>` +
          foot(p.cancellable ? ['move', 'choose', 'info', 'cancel'] : ['move', 'choose', 'info'], btns);
      },
      onCur(k, el) {
        setDetail(el);
        const ba = R.querySelector('[data-ba]');
        if (!ba) return;
        const e = el && el.dataset.entry;
        if (e == null) { ba.innerHTML = '<p class="ui-empty">Select a card to see the change.</p>'; return; }
        let after = null;
        try { after = p.preview(e); } catch (er) { after = null; }
        ba.innerHTML = `<div class="ui-bac">${cardHTML(e)}</div><span class="ui-arrow" aria-hidden="true">${pix('arrow')}</span><div class="ui-bac">${after != null ? cardHTML(after) : '<p class="ui-empty">No change</p>'}</div>`;
      },
      act(k) {
        if (k === 'cancel') return fire(p.onPick, null);
        if (k === 'none') return fire(p.onPick, null);
        if (k[0] === 'k') {
          const i = +k.slice(1), el = curEl(), mode = p.mode || 'pick';
          if (mode === 'upgrade' && hasPrev && el) { setTimeout(() => { try { const a = p.preview(deck[i]); if (a != null) el.innerHTML = cardHTML(a); } catch (er) {} }, 230); }
          const fx = { remove: 'poof', upgrade: 'upgrade', transform: 'transform', duplicate: 'duplicate' }[mode] || 'take';
          return animThen(el, fx, fx === 'upgrade' ? 760 : fx === 'poof' ? 620 : 600, p.onPick, i);
        }
      },
      back() { if (p.cancellable) { fire(p.onPick, null); return true; } return false; },
      get pauseBack() { return !!p.cancellable; }
    };
  };

  /* ---- summary ---- */
  SCR.summary = p => {
    const run = p.run || {};
    const total = p.totalFloors || 4;
    return {
      name: 'summary', bg: 'summary', shade: 'std', first: 'done',
      html() {
        const win = run.result === 'victory';
        const word = win ? 'Victory' : run.result === 'abandoned' ? 'Abandoned' : 'Fallen';
        const st = run.stats || {};
        const time = st.timeMs != null ? st.timeMs : (run.endedAt && run.startedAt ? new Date(run.endedAt) - new Date(run.startedAt) : null);
        const fate = win ? '' : run.killedBy ? `Slain by ${the(run.killedBy)}.` : '';
        const log = (run.log || []).map((l, i, a) => `<li class="ui-tl t-${ESC(l.type)}${!win && i === a.length - 1 && run.result === 'defeat' ? ' is-death' : ''}">${pix(TYPE_ICON[l.type] || 'dot', 'ui-tli')}<span class="ui-tlf">${ROMAN[(l.floor || 1) - 1] || l.floor || ''}</span><span class="ui-tlt"><b>${ESC(l.title || CAP(l.type))}</b> <span>${ESC(l.text || '')}</span></span><span class="ui-tlhp">${l.hpAfter != null ? `HP ${num(l.hpAfter)}` : ''}</span></li>`).join('');
        const g = groupDeck(run.deck, true);
        const icons = CT().cardIcons || {};
        const deckL = g.map(x => `<li class="ui-dli${x.d.isUp ? ' is-up' : ''}${x.d.rarity === 'curse' ? ' is-curse' : ''}">${icons[x.d.id] ? `<img src="${ESC(icons[x.d.id])}" alt="">` : '<i class="ui-noico"></i>'}<b>${x.count}×</b><span>${ESC(x.d.n)}${x.d.isUp ? '+' : ''}</span></li>`).join('');
        const rels = (run.relics || []).map(id => { const r = relicData(id); return `<li>${relicIcon(id)}<span><b>${ESC(r.n)}</b><small>${ESC(r.text || '')}</small></span></li>`; }).join('');
        const stats = [['Floors', `${num(run.floorsCleared || 0)} / ${total}`], ['Level', run.level != null ? num(run.level) : '–'], ['HP left', `${num(run.hp)} / ${num(run.maxHp)}`], ['Time', fmtTime(time)], ['Parries', num(st.parries)], ['Damage dealt', num(st.damageDealt)], ['Damage taken', num(st.damageTaken)], ['Cards played', num(st.cardsPlayed)], ['Flasks drunk', num(st.flasksUsed)]];
        if (run.lostGold) stats.push(['Gold left where you fell', num(run.lostGold)]);
        if (run.asc) stats.push(['Ascension', num(run.asc)]);
        if (run.ascUnlocked) stats.push(['Unlocked', `Ascension ${num(run.ascUnlocked)}`]);
        return `<header class="ui-banner ${win ? 'is-win' : 'is-loss'}"><span class="ui-bword">${word}</span><span class="ui-bsub">${ESC(starterName(run.starter))}${fate ? ' · ' + fate : ''}</span></header>` +
          `<div class="ui-body ui-sumgrid">` +
          `<section class="ui-panel ui-sumroad" data-f="road" tabindex="0" aria-label="Floor log"><div class="ui-scin" data-scroll="road"><h3 class="ui-h3">The Road</h3><ol class="ui-tlist">${log || '<li class="ui-empty">No floors were logged.</li>'}</ol></div></section>` +
          `<section class="ui-panel ui-sumside" data-f="side" tabindex="0" aria-label="Deck, relics and record"><div class="ui-scin" data-scroll="side">` +
          `<h3 class="ui-h3">Record</h3><dl class="ui-stats">${stats.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` +
          `<h3 class="ui-h3">Relics <small>${(run.relics || []).length}</small></h3><ul class="ui-rlist">${rels || '<li class="ui-empty">None</li>'}</ul>` +
          `<h3 class="ui-h3">Deck <small>${(run.deck || []).length}</small></h3><ul class="ui-dl ui-dl2">${deckL || '<li class="ui-empty">Empty</li>'}</ul>` +
          `</div></section></div>` +
          foot(['move', 'scroll', 'cont'], btn('done', 'Continue', 'ui-primary'));
      },
      act(k) { if (k === 'done') fire(p.onDone); else { const d = R.querySelector('[data-f="done"]'); if (d) setCur(d); } },
      back() { const d = R.querySelector('[data-f="done"]'); if (d) setCur(d); return true; },
      pauseBack: false
    };
  };

  /* ---------- events (pointer, touch, DOM focus) ---------- */
  function bind() {
    R.addEventListener('mousedown', e => { if (e.target.closest('[data-f]')) e.preventDefault(); });
    R.addEventListener('pointermove', e => {
      if (!S || e.pointerType === 'touch') return;
      const el = e.target.closest('[data-f]');
      if (!el || !R.contains(el) || el.closest('.ui-modal') !== (scope() === R ? null : scope())) return;
      if (S.curKey !== el.dataset.f) setCur(el, { scroll: false });
    });
    R.addEventListener('click', e => {
      if (!S || S.locked) return;
      const el = e.target.closest('[data-f]');
      if (!el) {
        const m = e.target.closest('.ui-modal');
        if (m && !e.target.closest('.ui-mbox') && S.back) S.back();
        return;
      }
      // keyboard-generated clicks (detail 0) are ignored: the lead forwards keys through UI.input
      if (e.detail === 0) return;
      if (scope() !== R && !el.closest('.ui-modal')) return;
      setCur(el, { scroll: false });
      activate(el);
    });
    R.addEventListener('contextmenu', e => {          // a screen can offer right-click actions (Controls: clear a slot)
      const el = e.target.closest('[data-f]');
      if (!S || !S.clear || !el) return;
      e.preventDefault(); setCur(el, { scroll: false }); S.clear(el.dataset.f);
    });
    R.addEventListener('focusin', e => {
      const el = e.target.closest && e.target.closest('[data-f]');
      if (el && S && S.curKey !== el.dataset.f) setCur(el);
    });
    R.addEventListener('scroll', e => { mark(e.target); if (tipEl && !tipEl.hidden) showTip(curEl()); }, true);
    if (window.ResizeObserver) new ResizeObserver(() => { if (!S) return; markAll(); const c = curEl(); if (c) { reveal(c); showTip(c); } }).observe(R);
  }

  /* ---------- public API ---------- */
  const UI = {
    init(o) {
      o = o || {};
      R = o.root || document.getElementById('screen');
      CONTENT_REF = o.content || null;
      BG = o.backgrounds || {};
      if (!R) throw new Error('UI.init: no root element');
      R.classList.add('screen');
      if (!R.dataset.uiBound) { bind(); R.dataset.uiBound = '1'; }
      return UI;
    },
    setBackgrounds(b) { BG = b || {}; },
    show(name, props) {
      if (!R) UI.init({});
      const f = SCR[name];
      if (!f) { console.warn('UI.show: unknown screen', name); return false; }
      S = f(props || {});
      S.screen = name;
      S.curKey = null;
      R.hidden = false;
      R.dataset.ui = name;
      render(false);
      return true;
    },
    hide() {
      S = null;
      if (!R) return;
      R.hidden = true;
      R.innerHTML = '';
      delete R.dataset.ui;
    },
    input(a) {
      if (!S || !R || R.hidden) return false;
      if (S.locked) return true;
      if (S.onKey && S.onKey(a)) return true;
      switch (a) {
        case 'up': case 'down': case 'left': case 'right': move(a); return true;
        case 'prev': cycle(-1); return true;
        case 'next': cycle(1); return true;
        case 'use': case 'flask': case 'go': activate(curEl()); return true;
        case 'dodge': return S.back ? S.back() !== false : false;
        case 'pause': return (S.pauseBack && S.back) ? S.back() !== false : false;
      }
      return false;
    },
    card: cardHTML,
    deckHTML: (deck, title) => deckModal(deck, title),
    mapHTML: mv => mapModal(mv),
    relicIcon: (id, cls) => relicIcon(id, cls),
    relicData: id => relicData(id),
    cardLine,
    cardData,
    get current() { return S ? S.screen : null; },
    get focused() { return S ? S.curKey : null; }
  };
  window.UI = UI;
})();
