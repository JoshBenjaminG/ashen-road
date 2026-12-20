import { GROUPS, DEF, T, setT, refreshRack, RACK_ACTIONS, tuningText, applyTuning } from '../tuning.js';

const KEY = 'ashenHD.ide.v1';
const abc = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' });
const fileOf = h => h.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.tune';
const decs = n => { const s = String(n); const i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; };
const show = v => Number.isInteger(v) ? String(v) : String(+(+v).toFixed(4));
const clock = () => { const d = new Date(); return [d.getHours(), d.getMinutes(), d.getSeconds()].map(n => String(n).padStart(2, '0')).join(':'); };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export function createTuneIde({ onChange = () => {}, onBulk = () => {}, onToggle = () => {}, host = document.body } = {}) {
  const groups = [...GROUPS].sort((a, b) => abc(a.h, b.h)).map(g => ({ h: g.h, file: fileOf(g.h), rows: [...g.rows].sort((a, b) => abc(a.label || a.k, b.label || b.k)) }));
  const vars = groups.flatMap(g => g.rows.filter(r => r.t !== 'btn' && r.t !== 'pick').map(r => ({ r, g })));
  const byKey = Object.fromEntries(vars.map(v => [v.r.k, v]));
  const byFile = Object.fromEntries(groups.map(g => [g.file, g]));
  const st = { x: null, y: null, w: 820, h: 560, tabs: ['*'], cur: '*', pane: 'changes' };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  if (st.cur !== '*' && st.cur !== '~' && !byFile[st.cur]) st.cur = '*';
  st.tabs = st.tabs.filter(t => t === '*' || t === '~' || byFile[t]); if (!st.tabs.length) st.tabs = ['*'];
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const snap = {}; for (const { r } of vars) snap[r.k] = T[r.k];
  const undo = [], redo = [], log = [];
  const lines = {};
  let open = false, poll = 0, query = '', focusKey = null;

  const root = el('div', 'ide'); root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Tuning IDE');
  const bar = el('div', 'ide-bar');
  const dots = el('span', 'ide-dots'); dots.append(el('i'), el('i'), el('i'));
  const title = el('span', 'ide-title', 'ashen-road — tuning');
  const acts = el('span', 'ide-acts');
  const mk = (a, text, tip) => { const b = el('button', null, text); b.type = 'button'; b.dataset.a = a; if (tip) b.title = tip; acts.append(b); return b; };
  const undoB = mk('undo', 'Undo', 'Undo the last change (Ctrl+Z)');
  const redoB = mk('redo', 'Redo', 'Redo (Ctrl+Shift+Z)');
  mk('palette', 'Go to…', 'Find a variable or a command (Ctrl+P)');
  const copyB = mk('copy', 'Copy', 'Put the settings you have changed on the clipboard. The rack\'s Paste takes them too.');
  const pasteB = mk('paste', 'Paste', 'Set the Tuning from copied settings (everything else goes back to its default).');
  mk('reset', 'Reset all', 'Every variable back to its default. Undo brings them back.');
  const closeB = mk('close', '×', 'Close the IDE'); closeB.setAttribute('aria-label', 'Close the IDE'); closeB.className = 'ide-x';
  bar.append(dots, title, acts);

  const body = el('div', 'ide-body');
  const side = el('nav', 'ide-side'); side.setAttribute('aria-label', 'Explorer');
  const search = el('input', 'ide-search'); Object.assign(search, { type: 'search', placeholder: 'Search variables', spellcheck: false }); search.setAttribute('aria-label', 'Search variables');
  const tree = el('div', 'ide-tree');
  side.append(search, el('div', 'ide-h', 'Explorer'), tree);
  const main = el('section', 'ide-main');
  const tabs = el('div', 'ide-tabs'); tabs.setAttribute('role', 'tablist');
  const crumb = el('div', 'ide-crumb');
  const code = el('div', 'ide-code');
  const pane = el('div', 'ide-pane');
  const ptabs = el('div', 'ide-ptabs');
  const plist = el('div', 'ide-plist');
  const pbtn = {};
  for (const [p, t] of [['changes', 'Changes'], ['problems', 'Problems'], ['output', 'Output']]) { const b = el('button', null, t); b.type = 'button'; b.dataset.p = p; pbtn[p] = b; ptabs.append(b); }
  pane.append(ptabs, plist);
  main.append(tabs, crumb, code, pane);
  body.append(side, main);
  const status = el('div', 'ide-status');
  const live = el('span', 'ide-live', '● Live');
  const info = el('span', 'ide-info');
  const count = el('span', 'ide-count');
  status.append(live, info, count);
  const box = el('textarea', 'ide-box'); box.hidden = true; box.spellcheck = false; box.setAttribute('aria-label', 'Tuning settings');
  const pal = el('div', 'ide-pal'); pal.hidden = true;
  const palIn = el('input', 'ide-palin'); Object.assign(palIn, { type: 'text', placeholder: 'Variable name, or > for a command', spellcheck: false }); palIn.setAttribute('aria-label', 'Go to a variable or command');
  const palRes = el('div', 'ide-palres'); palRes.setAttribute('role', 'listbox');
  pal.append(palIn, palRes);
  root.append(bar, body, status, box, pal);
  host.append(root);

  const changed = () => vars.filter(({ r }) => T[r.k] !== DEF[r.k]);
  const outOfRange = () => vars.filter(({ r }) => r.t !== 'tog' && typeof T[r.k] === 'number' && r.min != null && (T[r.k] < r.min || T[r.k] > r.max));
  const say = text => { log.unshift(clock() + '  ' + text); log.length = Math.min(log.length, 80); if (st.pane === 'output') drawPane(); };
  const flash = (b, t) => { const t0 = b.textContent; b.textContent = t; setTimeout(() => { b.textContent = t0; }, 1100); };

  function apply(k, v, why) {
    const a = T[k];
    setT(k, v); snap[k] = v; refreshRack(k); onChange(k);
    say(`${k}  ${show(a)} → ${show(v)}${why ? '  (' + why + ')' : ''}`);
    drawLine(k); drawMeta();
  }
  function set(k, v) {
    if (T[k] === v) return;
    undo.push({ k, a: T[k], b: v }); redo.length = 0;
    apply(k, v);
  }
  function bulk(text, why) {
    const a = tuningText();
    const n = applyTuning(text); if (n < 0) return -1;
    for (const { r } of vars) snap[r.k] = T[r.k];
    undo.push({ bulk: true, a, b: tuningText() }); redo.length = 0;
    onBulk(); say(why); render();
    return n;
  }
  function step(dir, list, to) {
    const e = list.pop(); if (!e) return;
    to.push(e);
    if (e.bulk) { applyTuning(dir < 0 ? e.a : e.b); for (const { r } of vars) snap[r.k] = T[r.k]; onBulk(); say(dir < 0 ? 'undo: settings restored' : 'redo: settings applied'); render(); return; }
    apply(e.k, dir < 0 ? e.a : e.b, dir < 0 ? 'undo' : 'redo');
    reveal(e.k);
  }

  function visible() {
    const q = query.trim().toLowerCase();
    const out = [];
    for (const g of groups) {
      if (!q && st.cur !== '*' && st.cur !== '~' && st.cur !== g.file) continue;
      const rows = g.rows.filter(r => {
        if (st.cur === '~' && !q && (r.t === 'btn' || r.t === 'pick' || T[r.k] === DEF[r.k])) return false;
        if (!q) return true;
        return [r.k, r.label || '', r.hint || ''].some(s => s.toLowerCase().includes(q)) || g.h.toLowerCase().includes(q);
      });
      if (rows.length) out.push({ g, rows });
    }
    return out;
  }

  function lineFor(r, g, n, keyW) {
    const ln = el('div', 'ide-ln'); ln.dataset.k = r.k; ln.setAttribute('role', 'listitem');
    const gut = el('span', 'ide-gut');
    gut.append(el('span', 'ide-no', String(n)));
    const tx = el('span', 'ide-tx');
    ln.append(gut, tx);
    if (r.t === 'btn' || r.t === 'pick') {
      ln.classList.add('lens');
      if (r.t === 'btn') {
        const b = el('button', 'ide-lens', '▶ ' + (r.label || r.k)); b.type = 'button';
        b.addEventListener('click', () => { RACK_ACTIONS[r.k]?.(); say('ran  ' + (r.label || r.k)); });
        tx.append(b);
      } else {
        const s = el('select', 'ide-lens');
        s.innerHTML = '<option value=""></option>' + r.opts.map(() => '<option></option>').join('');
        s.options[0].textContent = '▶ ' + (r.label || r.k);
        r.opts.forEach(([v, t], i) => { s.options[i + 1].value = v; s.options[i + 1].textContent = t; });
        s.addEventListener('change', () => { const v = s.value; s.value = ''; if (v) { RACK_ACTIONS[r.k]?.(v); say('ran  ' + (r.label || r.k) + ': ' + v); } });
        tx.append(s);
      }
      if (r.hint) { ln.title = r.hint; tx.append(el('span', 'ide-hint', '// ' + r.hint)); }
      ln.addEventListener('pointerenter', () => tell(r, g));
      return ln;
    }
    const rv = el('button', 'ide-rv', '↺'); rv.type = 'button'; rv.title = 'Back to the default, ' + show(DEF[r.k]); rv.setAttribute('aria-label', 'Revert ' + r.k);
    rv.addEventListener('click', () => set(r.k, DEF[r.k]));
    gut.append(rv);
    const key = el('span', 'ide-key', r.k); key.style.minWidth = keyW + 'ch';
    tx.append(key, el('span', 'ide-op', ' = '));
    let val;
    if (r.t === 'tog') {
      val = el('button', 'ide-bool'); val.type = 'button';
      val.addEventListener('click', () => set(r.k, T[r.k] ? 0 : 1));
    } else {
      val = el('input', 'ide-num'); val.type = 'text'; val.inputMode = 'decimal'; val.spellcheck = false; val.autocomplete = 'off';
      const commit = () => {
        const s = val.value.trim(), v = Number(s);
        if (s === '' || !isFinite(v)) { val.value = show(T[r.k]); val.classList.remove('bad'); return; }
        set(r.k, v);
      };
      val.addEventListener('input', () => { const v = val.value.trim(); val.classList.toggle('bad', v === '' || !isFinite(Number(v))); val.style.width = Math.max(2, val.value.length + 1) + 'ch'; });
      val.addEventListener('change', commit);
      val.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); commit(); val.select(); }
        else if (e.key === 'Escape') { val.value = show(T[r.k]); val.classList.remove('bad'); val.blur(); e.preventDefault(); }
        else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); nudge(r, e.key === 'ArrowUp' ? 1 : -1, e); }
      });
      val.addEventListener('wheel', e => { if (document.activeElement !== val) return; e.preventDefault(); nudge(r, e.deltaY < 0 ? 1 : -1, e); }, { passive: false });
    }
    val.setAttribute('aria-label', r.k);
    tx.append(val);
    if (r.u) tx.append(el('span', 'ide-u', r.u));
    if (r.hint) { ln.title = r.hint; tx.append(el('span', 'ide-hint', '// ' + r.hint)); }
    const focus = () => { focusKey = r.k; tell(r, g); };
    val.addEventListener('focus', focus);
    ln.addEventListener('pointerenter', () => tell(r, g));
    ln.addEventListener('pointerleave', () => { const f = focusKey && byKey[focusKey]; if (f) tell(f.r, f.g); });
    lines[r.k] = { ln, val, r };
    return ln;
  }
  function nudge(r, dir, e) {
    const s = r.step || 1, k = e.shiftKey ? 10 : e.altKey ? .1 : 1;
    const d = decs(s * k) + (e.altKey ? 1 : 0);
    set(r.k, +((+T[r.k] || 0) + dir * s * k).toFixed(Math.min(6, d)));
  }
  function drawLine(k) {
    const L = lines[k]; if (!L || !L.ln.isConnected) return;
    const v = T[k], r = L.r;
    if (r.t === 'tog') { L.val.textContent = v ? 'true' : 'false'; L.val.setAttribute('aria-pressed', String(!!v)); L.val.classList.toggle('on', !!v); }
    else if (document.activeElement !== L.val || (!L.val.classList.contains('bad') && Number(L.val.value) !== v)) { L.val.value = show(v); L.val.style.width = Math.max(2, L.val.value.length + 1) + 'ch'; }
    L.ln.classList.toggle('mod', v !== DEF[k]);
    L.ln.classList.toggle('warn', r.t !== 'tog' && r.min != null && (v < r.min || v > r.max));
    if (r.t !== 'tog' && r.min != null && (v < r.min || v > r.max)) L.val.title = `Outside the rack's range, ${show(r.min)} to ${show(r.max)}`; else L.val.removeAttribute('title');
  }
  function tell(r, g) {
    info.textContent = '';
    if (r.t === 'btn' || r.t === 'pick') { info.append(el('b', null, r.label || r.k), el('span', null, '  ·  ' + g.h + (r.hint ? '  ·  ' + r.hint : ''))); return; }
    const bits = [g.h, 'default ' + show(DEF[r.k])];
    if (r.t === 'tog') bits.push('true or false'); else if (r.min != null) bits.push(`range ${show(r.min)} to ${show(r.max)}, step ${show(r.step)}`);
    if (r.u) bits.push(r.u);
    info.append(el('b', null, r.k), el('span', null, '  ·  ' + bits.join('  ·  ') + (r.hint ? '  ·  ' + r.hint : '')));
  }

  function render() {
    for (const k in lines) delete lines[k];
    code.textContent = '';
    const vis = visible();
    let n = 1;
    if (!vis.length) code.append(el('div', 'ide-empty', query ? 'No variable matches “' + query.trim() + '”.' : st.cur === '~' ? 'Nothing changed yet: every variable is at its default.' : 'Nothing here.'));
    for (const { g, rows } of vis) {
      const head = el('div', 'ide-ln cm'); const hg = el('span', 'ide-gut'); hg.append(el('span', 'ide-no', String(n++)));
      const ht = el('span', 'ide-tx'); ht.append(el('span', 'ide-cmt', '// ' + g.h));
      if (st.cur === '*' || query || st.cur === '~') { const o = el('button', 'ide-open', 'open ' + g.file); o.type = 'button'; o.addEventListener('click', () => go(g.file)); ht.append(o); }
      head.append(hg, ht); code.append(head);
      const keyW = Math.max(...rows.filter(r => r.t !== 'btn' && r.t !== 'pick').map(r => r.k.length), 4);
      for (const r of rows) code.append(lineFor(r, g, n++, keyW));
      const gap = el('div', 'ide-ln gap'); const gg = el('span', 'ide-gut'); gg.append(el('span', 'ide-no', String(n++))); gap.append(gg, el('span', 'ide-tx')); code.append(gap);
    }
    for (const k in lines) drawLine(k);
    drawTree(); drawTabs(); drawMeta();
    crumb.textContent = '';
    const where = query ? 'search: ' + query.trim() : st.cur === '*' ? 'all variables' : st.cur === '~' ? 'changed' : st.cur;
    crumb.append(el('span', null, 'tuning'), el('span', 'ide-sep', ' › '), el('span', null, where));
  }
  function drawTree() {
    tree.textContent = '';
    const ch = changed();
    const item = (id, name, badge, icon) => {
      const b = el('button', 'ide-file'); b.type = 'button'; b.dataset.f = id;
      if (st.cur === id && !query) b.classList.add('cur');
      b.append(el('span', 'ide-ico', icon), el('span', 'ide-fn', name));
      if (badge) b.append(el('span', 'ide-badge', String(badge)));
      b.addEventListener('click', () => go(id));
      tree.append(b);
    };
    item('*', 'All variables', 0, '◆');
    item('~', 'Changed', ch.length, '●');
    tree.append(el('div', 'ide-h sub', 'Groups'));
    for (const g of groups) item(g.file, g.h, ch.filter(v => v.g === g).length, '▤');
  }
  function drawTabs() {
    tabs.textContent = '';
    for (const id of st.tabs) {
      const t = el('div', 'ide-tab'); t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', String(st.cur === id && !query));
      const b = el('button', null, id === '*' ? 'All' : id === '~' ? 'Changed' : id); b.type = 'button';
      b.addEventListener('click', () => go(id));
      t.append(b);
      if (st.tabs.length > 1) { const x = el('button', 'ide-tx-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close ' + id); x.addEventListener('click', () => shut(id)); t.append(x); }
      tabs.append(t);
    }
  }
  function drawMeta() {
    const ch = changed(), pr = outOfRange();
    count.textContent = `${ch.length} changed  ·  ${vars.length} variables`;
    pbtn.changes.textContent = `Changes ${ch.length}`;
    pbtn.problems.textContent = `Problems ${pr.length}`;
    pbtn.problems.classList.toggle('hot', pr.length > 0);
    undoB.disabled = !undo.length; redoB.disabled = !redo.length;
    for (const b of tree.querySelectorAll('.ide-file')) {
      const id = b.dataset.f, n = id === '~' ? ch.length : id === '*' ? 0 : ch.filter(v => v.g.file === id).length;
      let bd = b.querySelector('.ide-badge');
      if (n && !bd) { bd = el('span', 'ide-badge'); b.append(bd); }
      if (bd) { if (n) bd.textContent = String(n); else bd.remove(); }
    }
    drawPane();
  }
  function drawPane() {
    for (const p in pbtn) pbtn[p].classList.toggle('cur', st.pane === p);
    plist.textContent = '';
    if (st.pane === 'output') {
      if (!log.length) plist.append(el('div', 'ide-empty', 'Edits you make here show up as a log.'));
      for (const t of log) plist.append(el('div', 'ide-out', t));
      return;
    }
    const list = st.pane === 'changes' ? changed() : outOfRange();
    if (!list.length) plist.append(el('div', 'ide-empty', st.pane === 'changes' ? 'Every variable is at its default.' : 'No problems: every number is inside its rack range.'));
    for (const { r, g } of list) {
      const row = el('div', 'ide-pr');
      const go1 = el('button', 'ide-go', r.k); go1.type = 'button'; go1.addEventListener('click', () => reveal(r.k, true));
      row.append(go1);
      if (st.pane === 'changes') {
        row.append(el('span', 'ide-was', show(DEF[r.k])), el('span', 'ide-arr', '→'), el('span', 'ide-now', r.t === 'tog' ? (T[r.k] ? 'true' : 'false') : show(T[r.k])));
        const rv = el('button', 'ide-mini', 'Revert'); rv.type = 'button'; rv.addEventListener('click', () => set(r.k, DEF[r.k])); row.append(rv);
      } else {
        row.append(el('span', 'ide-msg', `${show(T[r.k])} is ${T[r.k] < r.min ? 'below' : 'above'} the rack's range (${show(r.min)} to ${show(r.max)})`));
        const fx = el('button', 'ide-mini', 'Clamp'); fx.type = 'button'; fx.addEventListener('click', () => set(r.k, Math.min(r.max, Math.max(r.min, T[r.k])))); row.append(fx);
      }
      row.title = g.h;
      plist.append(row);
    }
  }

  function go(id) {
    query = ''; search.value = '';
    st.cur = id;
    if (!st.tabs.includes(id)) { st.tabs.push(id); while (st.tabs.length > 7) st.tabs.splice(st.tabs.findIndex(t => t !== id), 1); }
    keep(); render(); code.scrollTop = 0;
  }
  function shut(id) {
    st.tabs = st.tabs.filter(t => t !== id); if (!st.tabs.length) st.tabs = ['*'];
    if (st.cur === id) st.cur = st.tabs[st.tabs.length - 1];
    keep(); render();
  }
  function reveal(k, focusIt) {
    let L = lines[k];
    if (!L || !L.ln.isConnected) { const v = byKey[k]; if (!v) return; go(v.g.file); L = lines[k]; }
    if (!L) return;
    L.ln.scrollIntoView({ block: 'center' });
    L.ln.classList.remove('ping'); void L.ln.offsetWidth; L.ln.classList.add('ping');
    if (focusIt) { L.val.focus(); if (L.val.select) L.val.select(); }
  }

  const COMMANDS = [
    ['Show changed variables', () => go('~')],
    ['Show all variables', () => go('*')],
    ['Copy the changed settings', () => copyB.click()],
    ['Paste settings', () => pasteB.click()],
    ['Reset all to defaults', () => doReset()],
    ['Clamp every number to its rack range', () => { for (const { r } of outOfRange()) set(r.k, Math.min(r.max, Math.max(r.min, T[r.k]))); }],
    ['Close the IDE', () => api.close()],
  ];
  let palSel = 0, palItems = [];
  const fuzzy = (q, s) => { let i = 0; s = s.toLowerCase(); for (const c of q) { i = s.indexOf(c, i); if (i < 0) return -1; i++; } return i; };
  function palDraw() {
    const raw = palIn.value, cmd = raw.startsWith('>'), q = (cmd ? raw.slice(1) : raw).trim().toLowerCase();
    if (cmd) palItems = COMMANDS.filter(([t]) => !q || t.toLowerCase().includes(q)).map(([t, f]) => ({ t, sub: 'command', run: f }));
    else {
      const sc = [];
      for (const { r, g } of vars) {
        if (!q) { sc.push([0, r, g]); continue; }
        const a = r.k.toLowerCase().indexOf(q), f = fuzzy(q, r.k);
        if (a >= 0) sc.push([a === 0 ? 3 : 2, r, g]); else if (f >= 0) sc.push([1 - f / 100, r, g]); else if ((r.hint || '').toLowerCase().includes(q)) sc.push([.1, r, g]);
      }
      sc.sort((x, y) => y[0] - x[0] || abc(x[1].k, y[1].k));
      palItems = sc.slice(0, 40).map(([, r, g]) => ({ t: r.k, sub: g.h + '  ·  ' + (r.t === 'tog' ? (T[r.k] ? 'true' : 'false') : show(T[r.k])), run: () => reveal(r.k, true) }));
    }
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
    palRes.textContent = '';
    palItems.forEach((it, i) => {
      const b = el('button', 'ide-pi' + (i === palSel ? ' cur' : '')); b.type = 'button'; b.setAttribute('role', 'option'); b.setAttribute('aria-selected', String(i === palSel));
      b.append(el('span', 'ide-pt', it.t), el('span', 'ide-ps', it.sub));
      b.addEventListener('click', () => palGo(i));
      palRes.append(b);
    });
    if (!palItems.length) palRes.append(el('div', 'ide-empty', 'No match.'));
    palRes.children[palSel]?.scrollIntoView?.({ block: 'nearest' });
  }
  function palOpen(prefix = '') { pal.hidden = false; palIn.value = prefix; palSel = 0; palDraw(); palIn.focus(); }
  function palClose() { pal.hidden = true; }
  function palGo(i) { const it = palItems[i]; palClose(); if (it) it.run(); }
  palIn.addEventListener('input', () => { palSel = 0; palDraw(); });
  palIn.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); palSel = Math.min(palItems.length - 1, palSel + 1); palDraw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); palSel = Math.max(0, palSel - 1); palDraw(); }
    else if (e.key === 'Enter') { e.preventDefault(); palGo(palSel); }
    else if (e.key === 'Escape') { e.preventDefault(); palClose(); }
  });
  palIn.addEventListener('blur', () => setTimeout(() => { if (!pal.contains(document.activeElement)) palClose(); }, 120));

  function doReset() { if (!changed().length) return; bulk('{}', 'reset all to defaults'); }
  const take = text => { const n = bulk(text, 'pasted settings'); if (n < 0) return false; flash(pasteB, 'Pasted'); return true; };
  acts.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'undo') step(-1, undo, redo);
    else if (a === 'redo') step(1, redo, undo);
    else if (a === 'palette') palOpen();
    else if (a === 'reset') doReset();
    else if (a === 'close') api.close();
    else if (a === 'copy') {
      const text = tuningText();
      try { await navigator.clipboard.writeText(text); box.hidden = true; flash(copyB, 'Copied'); }
      catch (err) { box.hidden = false; box.value = text; box.dataset.mode = 'copy'; box.focus(); box.select(); }
    } else if (a === 'paste') {
      try { const text = await navigator.clipboard.readText(); if (!take(text)) flash(pasteB, 'Not settings'); }
      catch (err) { box.hidden = false; box.value = ''; box.dataset.mode = 'paste'; box.focus(); }
    }
  });
  box.addEventListener('input', () => { if (box.dataset.mode === 'paste' && take(box.value)) box.hidden = true; });
  box.addEventListener('blur', () => { box.hidden = true; });
  ptabs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; st.pane = b.dataset.p; keep(); drawPane(); });
  search.addEventListener('input', () => { query = search.value; render(); });
  search.addEventListener('keydown', e => {
    if (e.key === 'Escape' && search.value) { e.preventDefault(); search.value = ''; query = ''; render(); }
    else if (e.key === 'Enter') { const f = code.querySelector('.ide-num, .ide-bool'); if (f) { e.preventDefault(); f.focus(); if (f.select) f.select(); } }
  });

  root.addEventListener('keydown', e => {
    e.stopPropagation();
    const mod = e.ctrlKey || e.metaKey;
    if (mod && (e.key === 'p' || e.key === 'P')) { e.preventDefault(); palOpen(e.shiftKey ? '>' : ''); return; }
    if (mod && (e.key === 'f' || e.key === 'F')) { e.preventDefault(); search.focus(); search.select(); return; }
    const t = e.target, editing = t.classList && t.classList.contains('ide-num') && t.value.trim() !== show(T[byKey[t.getAttribute('aria-label')]?.r.k]);
    if (mod && !editing && t !== search && t !== palIn && t !== box) {
      if ((e.key === 'z' || e.key === 'Z') && !e.shiftKey) { e.preventDefault(); step(-1, undo, redo); return; }
      if ((e.key === 'z' || e.key === 'Z') && e.shiftKey || e.key === 'y' || e.key === 'Y') { e.preventDefault(); step(1, redo, undo); return; }
    }
    if (e.key === 'Escape' && !pal.hidden) { e.preventDefault(); palClose(); return; }
    if (e.key === 'Escape' && t === root) { e.preventDefault(); api.close(); }
  });
  root.addEventListener('keyup', e => e.stopPropagation());
  root.addEventListener('keypress', e => e.stopPropagation());

  let drag = null;
  bar.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    const b = root.getBoundingClientRect();
    drag = { dx: e.clientX - b.left, dy: e.clientY - b.top, id: e.pointerId };
    bar.setPointerCapture(e.pointerId); e.preventDefault();
  });
  bar.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    st.x = e.clientX - drag.dx; st.y = e.clientY - drag.dy; place();
  });
  const endDrag = e => { if (drag && e.pointerId === drag.id) { drag = null; keep(); } };
  bar.addEventListener('pointerup', endDrag); bar.addEventListener('pointercancel', endDrag);
  bar.addEventListener('dblclick', e => { if (e.target.closest('button')) return; st.x = null; st.y = null; st.w = 820; st.h = 560; place(); keep(); });
  function place() {
    const W = innerWidth, H = innerHeight;
    const w = Math.min(Math.max(520, st.w), W - 16), h = Math.min(Math.max(320, st.h), H - 16);
    root.style.width = w + 'px'; root.style.height = h + 'px';
    const x = st.x == null ? W - w - 16 : st.x, y = st.y == null ? 72 : st.y;
    root.style.left = Math.min(Math.max(8, x), W - w - 8) + 'px';
    root.style.top = Math.min(Math.max(8, y), H - h - 8) + 'px';
  }
  const ro = new ResizeObserver(() => {
    if (root.hidden) return;
    const b = root.getBoundingClientRect();
    if (Math.abs(b.width - st.w) > 2 || Math.abs(b.height - st.h) > 2) { st.w = Math.round(b.width); st.h = Math.round(b.height); keep(); }
  });
  ro.observe(root);
  addEventListener('resize', () => { if (open) place(); });

  function tick() {
    let moved = false;
    for (const { r } of vars) if (T[r.k] !== snap[r.k]) { snap[r.k] = T[r.k]; drawLine(r.k); moved = true; }
    if (moved) { drawMeta(); if (st.cur === '~' && !query) { const f = document.activeElement; if (!root.contains(f) || f === root) render(); } }
  }

  const api = {
    el: root,
    get isOpen() { return open; },
    open() {
      if (open) return;
      open = true; root.hidden = false;
      for (const { r } of vars) snap[r.k] = T[r.k];
      place(); render();
      poll = setInterval(tick, 400);
      root.tabIndex = -1; root.focus({ preventScroll: true });
      onToggle(true);
    },
    close() {
      if (!open) return;
      open = false; root.hidden = true; palClose(); box.hidden = true;
      clearInterval(poll);
      if (root.contains(document.activeElement)) document.activeElement.blur();
      onToggle(false);
    },
    toggle() { if (open) api.close(); else api.open(); },
    reveal(k) { if (!open) api.open(); reveal(k, true); },
    refresh() { if (open) tick(); },
  };
  return api;
}
