import { cardHTML } from './hud.js';

const KEY = 'ashenHD.cardLab.v1';
const HP_STEPS = [[1, 'Full'], [.66, '66%'], [.5, '50%'], [.25, '25%'], [.1, '10%'], [0, '1 HP']];
const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

export function createCardLab({ el, cards, icons, critAt, onGive, onHp }) {
  let s = { hp: 1, up: false, q: '' };
  try { s = { ...s, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  let shown = '', note = '';

  function list() {
    const q = s.q.trim().toLowerCase();
    return cards().filter(c => !q || c.n.toLowerCase().includes(q) || c.id.toLowerCase().includes(q) || (c.text || '').toLowerCase().includes(q));
  }
  function rows() {
    return list().map(c => `<button type="button" class="cl-row" data-id="${esc(c.id)}" title="${esc(c.text || '')}">${cardHTML({ id: c.id, up: s.up, code: '*' }, s.up && c.up ? { ...c, ...c.up } : c, icons)}<span class="cl-n">${esc(c.n)}${s.up ? '+' : ''}</span><span class="cl-r">${esc(c.rarity || '')}</span></button>`).join('') || '<p class="al-sub">No card matches.</p>';
  }
  function render() {
    el.innerHTML = `<h3>Card Lab</h3><p class="al-sub">Put any card in Kit's hand, and set her HP. Testing Grounds only.</p>
      <div class="cl-hp"><div class="cl-hprow"><b>Kit's HP</b><span class="cl-hpv"></span></div>
        <div class="cl-steps">${HP_STEPS.map(([v, t]) => `<button type="button" data-hp="${v}">${t}</button>`).join('')}</div>
        <input type="range" class="cl-slider" min="0" max="100" step="1" value="${Math.round(s.hp * 100)}" aria-label="Kit's HP, percent">
        <p class="al-sub cl-keep">Kept for every restart of the Testing Grounds.</p></div>
      <div class="cl-find"><input type="search" class="cl-q" placeholder="Search cards" value="${esc(s.q)}" aria-label="Search cards">
        <label><input type="checkbox" class="cl-up"${s.up ? ' checked' : ''}> Upgraded</label></div>
      <p class="al-sub cl-note">${esc(note)}</p>
      <div class="cl-list">${rows()}</div>`;
    shown = '';
  }
  function setHp(v) { s.hp = Math.max(0, Math.min(1, v)); save(); onHp(s.hp); const sl = el.querySelector('.cl-slider'); if (sl) sl.value = String(Math.round(s.hp * 100)); }
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.hp != null) { setHp(+b.dataset.hp); b.blur(); return; }
    if (b.dataset.id) { note = onGive(b.dataset.id, s.up) || ''; const n = el.querySelector('.cl-note'); if (n) n.textContent = note; b.blur(); }
  });
  el.addEventListener('input', e => {
    if (e.target.classList.contains('cl-slider')) setHp(+e.target.value / 100);
    else if (e.target.classList.contains('cl-q')) { s.q = e.target.value; save(); el.querySelector('.cl-list').innerHTML = rows(); }
  });
  el.addEventListener('change', e => { if (e.target.classList.contains('cl-up')) { s.up = e.target.checked; save(); el.querySelector('.cl-list').innerHTML = rows(); e.target.blur(); } });
  el.addEventListener('keydown', e => e.stopPropagation());

  return {
    get hp() { return s.hp; },
    get isOpen() { return !el.hidden; },
    open() { render(); el.hidden = false; },
    close() { el.hidden = true; },
    toggle() { if (el.hidden) this.open(); else this.close(); },
    update(f) {
      if (el.hidden || !f) return;
      const hp = Math.max(0, Math.round(f.P.hp)), crit = f.P.hp / f.P.max < critAt();
      const t = `${hp} / ${f.P.max}${crit ? ' · critical' : ''}`;
      if (t === shown) return; shown = t;
      const v = el.querySelector('.cl-hpv'); if (v) { v.textContent = t; v.classList.toggle('crit', crit); }
    },
  };
}
