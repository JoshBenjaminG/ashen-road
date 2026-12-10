/* The Scene Director: a panel beside the stage (the Scenes button by Tuning) for writing and directing cutscenes.
   Pick a scene from the dropdown; set what plays it (a trigger and its argument), its conditions and notes; edit its
   beats (lines, captions, directions), each with a note of its own; play it, or play it from any beat. The Script tab
   shows the same scene as text, the Cast tab who can appear, and Save how to keep your work.
   Edits are saved as a draft in this browser at once, and the game plays the draft. To put them in the repo, Download
   writes the whole of content/scenes.js. */
import { TRIGGERS, CONDITIONS, DIRECTIONS, SIDES, STYLES, ENTRANCES, NODE_TYPES, POSES, NARRATOR, exprsOf, tagOf, parse, writeScene, write, check, blankScene } from './script.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const clone = o => JSON.parse(JSON.stringify(o));
const opt = (v, label, sel) => `<option value="${esc(v)}"${String(v) === String(sel ?? '') ? ' selected' : ''}>${esc(label)}</option>`;

export function createDirector({ el, btn, cues, player, known }) {
  if (!el) return null;
  let cast = {}, scenes = [], cur = 0, beat = -1, tab = 'scene', scriptAll = false, timer = 0;
  const S = () => scenes[cur];

  function pull() { const b = cues.book; cast = clone(b.cast); scenes = clone(b.scenes); cur = Math.max(0, Math.min(cur, scenes.length - 1)); }
  function commit(now) {                              // save the draft (soon, or now), and tell the panel's status line
    clearTimeout(timer);
    const go = () => { cues.setBook(cast, scenes); status(); problems(); };
    if (now) go(); else timer = setTimeout(go, 250);
  }
  const argLabel = (sc) => {
    const t = TRIGGERS.find(x => x.id === sc.on); if (!t) return sc.on;
    if (!t.arg) return ({ manual: 'Director only', menu: 'Main menu', run_start: 'New run', oath_sworn: 'After the Oath', defeat: 'Kit falls', victory: 'Run won' })[sc.on] || t.label;
    const a = sc.arg && sc.arg !== 'any' ? sc.arg : null;
    const name = t.arg === 'enemy' ? (a ? known.enemyNames[a] || a : 'any enemy') : t.arg === 'event' ? (a ? known.eventNames[a] || a : 'any event')
      : t.arg === 'floor' ? (a ? 'floor ' + a : 'any floor') : t.arg === 'act' ? (a ? 'act ' + a : 'any act') : t.arg === 'percent' ? (a || '?') + '% HP' : a || 'any';
    return ({ act_start: 'Act', floor: 'Floor', node: 'Node', event: 'Event', fight_start: 'Fight starts', low_hp: 'Low HP', phase2: 'Phase 2', fight_won: 'Fight won' })[sc.on] + ': ' + name;
  };

  // ---- the frame -----------------------------------------------------------------------------------------------------
  el.innerHTML = `<div class="dr-top"><h2>Scene Director</h2>
      <label class="dr-pick"><span>Scene</span><select data-k="pick" aria-label="Scene"></select></label>
      <div class="dr-row"><button type="button" data-act="new">New scene</button><button type="button" data-act="dup">Copy</button><button type="button" data-act="del" class="danger">Delete</button></div>
    </div>
    <nav class="dr-tabs" role="tablist">${['scene', 'script', 'cast', 'save'].map(t => `<button type="button" role="tab" data-tab="${t}">${({ scene: 'Scene', script: 'Script', cast: 'Cast', save: 'Save' })[t]}</button>`).join('')}</nav>
    <div class="dr-body"></div><p class="dr-status"></p>`;
  const pickEl = el.querySelector('[data-k=pick]'), body = el.querySelector('.dr-body'), statusEl = el.querySelector('.dr-status');

  function fillPick() {
    pickEl.innerHTML = scenes.length ? scenes.map((sc, k) => opt(k, `${sc.title || sc.id} · ${argLabel(sc)}`, cur)).join('') : '<option>No scenes yet</option>';
    pickEl.disabled = !scenes.length;
  }
  function status() {
    const d = cues.book.draft, bad = cues.book.problems.length + check(scenes, cast, known).length;
    statusEl.innerHTML = `${d ? '<b>Draft</b>: your edits are saved in this browser and the game plays them. Save tab: download them for the repo.' : 'Matches content/scenes.js.'}${bad ? ` <em>${bad} problem${bad === 1 ? '' : 's'}</em>` : ''}`;
  }
  function render() {
    fillPick();
    el.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
    el.querySelector('[data-act=dup]').disabled = el.querySelector('[data-act=del]').disabled = !S();
    body.innerHTML = tab === 'scene' ? sceneTab() : tab === 'script' ? scriptTab() : tab === 'cast' ? castTab() : saveTab();
    if (tab === 'scene') problems();
    status();
  }

  // ---- Scene tab -------------------------------------------------------------------------------------------------------
  function argControl(sc) {
    const t = TRIGGERS.find(x => x.id === sc.on); if (!t || !t.arg) return '';
    const a = sc.arg || '';
    if (t.arg === 'percent') return `<label><span>Below</span><input type="number" data-k="arg" min="1" max="99" value="${esc(a || 30)}"><span>% HP</span></label>`;
    const list = t.arg === 'enemy' ? known.enemies.map(k => [k, known.enemyNames[k] || k]) : t.arg === 'event' ? known.events.map(k => [k, known.eventNames[k] || k])
      : t.arg === 'node' ? NODE_TYPES.map(k => [k, k]) : t.arg === 'act' ? Array.from({ length: Math.max(0, (known.acts || 3) - 1) }, (_, k) => [String(k + 2), 'Act ' + (k + 2)]) : Array.from({ length: known.floors - 1 }, (_, k) => [String(k + 1), 'Floor ' + (k + 1)]);
    return `<label><span>Which</span><select data-k="arg">${opt('', 'Any', a)}${list.map(([v, l]) => opt(v, l, a)).join('')}</select></label>`;
  }
  const has = (sc, k) => (sc.when || []).find(w => w.k === k);
  function sceneTab() {
    const sc = S(); if (!sc) return '<p class="dr-empty">No scenes yet. New scene starts one.</p>';
    const asc = has(sc, 'asc'), fl = has(sc, 'flag'), nf = has(sc, 'noFlag'), ch = has(sc, 'chance');
    return `<div class="dr-form">
      <label><span>Title</span><input data-k="title" value="${esc(sc.title)}" placeholder="What happens"></label>
      <label><span>Id</span><input data-k="id" value="${esc(sc.id)}" pattern="[a-z0-9_]+" title="Letters, digits and _"></label>
      <fieldset><legend>Plays when</legend>
        <select data-k="on" aria-label="Trigger">${TRIGGERS.map(t => opt(t.id, t.label, sc.on)).join('')}</select>
        <div class="dr-arg">${argControl(sc)}</div>
      </fieldset>
      <fieldset class="dr-when"><legend>Only if</legend>
        <label class="ck"><input type="checkbox" data-w="once"${has(sc, 'once') ? ' checked' : ''}> Once ever (in this browser)</label>
        <label class="ck"><input type="checkbox" data-w="oncePerRun"${has(sc, 'oncePerRun') ? ' checked' : ''}> Once per run</label>
        <label class="ck"><input type="checkbox" data-w="firstRun"${has(sc, 'firstRun') ? ' checked' : ''}> First run only</label>
        <label><span>Ascension at least</span><input type="number" data-w="asc" min="0" max="5" value="${asc ? asc.n : 0}"></label>
        <label><span>Flag set</span><input data-w="flag" value="${esc(fl ? fl.name : '')}" placeholder="none"></label>
        <label><span>Flag not set</span><input data-w="noFlag" value="${esc(nf ? nf.name : '')}" placeholder="none"></label>
        <label><span>Chance</span><input type="number" data-w="chance" min="1" max="100" value="${ch ? ch.p : 100}"><span>%</span></label>
      </fieldset>
      <label class="dr-notes"><span>Notes</span><textarea data-k="notes" rows="3" placeholder="For whoever directs this scene. Never shown in the game.">${esc(sc.notes)}</textarea></label>
    </div>
    <div class="dr-play"><button type="button" data-act="play" class="go">▶ Play</button><button type="button" data-act="playFrom"${beat < 0 ? ' disabled' : ''}>▶ From beat ${beat >= 0 ? beat + 1 : ''}</button><button type="button" data-act="stop">■ Stop</button></div>
    <ol class="dr-beats">${sc.beats.map(beatHTML).join('')}</ol>
    <div class="dr-row dr-add"><button type="button" data-add="line">+ Line</button><button type="button" data-add="narrate">+ Caption</button><button type="button" data-add="do">+ Direction</button></div>
    <ul class="dr-problems"></ul>`;
  }
  function beatHTML(b, i) {
    let head = '', text = '';
    if (b.k === 'line') {
      const c = cast[b.who];
      head = `<select data-b="who" aria-label="Who">${Object.keys(cast).map(id => opt(id, cast[id].n || id, b.who)).join('')}${c ? '' : opt(b.who, b.who + ' (not in the cast)', b.who)}</select>
        <select data-b="side" aria-label="Side">${opt('', 'side: stays', b.side)}${SIDES.map(s => opt(s, s, b.side)).join('')}</select>
        <select data-b="expr" aria-label="Expression">${opt('', 'face: stays', b.expr)}${exprsOf(c).map(e => opt(e, e, b.expr)).join('')}${b.expr && !exprsOf(c).includes(b.expr) ? opt(b.expr, b.expr + '?', b.expr) : ''}</select>
        <select data-b="style" aria-label="Bubble">${STYLES.map(s => opt(s === 'say' ? '' : s, s, b.style || '')).join('')}</select>
        <select data-b="enter" aria-label="Entrance">${opt('', 'enter: slide', b.enter)}${ENTRANCES.filter(e => e !== 'slide').map(e => opt(e, 'enter: ' + e, b.enter)).join('')}</select>`;
      text = `<textarea data-b="text" rows="2" placeholder="What they say">${esc(b.text)}</textarea>`;
    } else if (b.k === 'narrate') {
      head = '<b class="dr-kind">Caption</b>';
      text = `<textarea data-b="text" rows="2" placeholder="Narration, in a box at the top">${esc(b.text)}</textarea>`;
    } else {
      const d = DIRECTIONS[b.cmd];
      head = `<b class="dr-kind">&gt;&gt;</b><select data-b="cmd" aria-label="Direction">${Object.keys(DIRECTIONS).map(k => opt(k, k, b.cmd)).join('')}${d ? '' : opt(b.cmd, b.cmd + '?', b.cmd)}</select>
        <input data-b="args" value="${esc((b.args || []).join(' '))}" placeholder="${esc(d ? d.args : '')}" title="${esc(d ? d.hint : '')}">`;
    }
    const note = b.note != null && b.note !== '' || b.noteOpen;
    return `<li data-i="${i}" class="k-${b.k}${i === beat ? ' sel' : ''}"><div class="dr-bh"><span class="dr-n">${i + 1}</span>${head}</div>${text}
      ${note ? `<textarea class="dr-bnote" data-b="note" rows="1" placeholder="Note on this beat (not in the game)">${esc(b.note || '')}</textarea>` : ''}
      <div class="dr-bt"><button type="button" data-bact="play" title="Play from here">▶</button><button type="button" data-bact="note" title="A note on this beat">✎</button><button type="button" data-bact="up" title="Move up">↑</button><button type="button" data-bact="down" title="Move down">↓</button><button type="button" data-bact="copy" title="Copy">⧉</button><button type="button" data-bact="del" title="Delete">✕</button></div></li>`;
  }
  function problems() {
    const ul = body.querySelector('.dr-problems'); if (!ul || !S()) return;
    const id = S().id, list = check(scenes, cast, known).filter(p => p.scene === id);
    ul.innerHTML = list.map(p => `<li>${esc(p.msg)}</li>`).join('');
  }

  // ---- Script tab ----------------------------------------------------------------------------------------------------------
  function scriptTab() {
    const txt = scriptAll ? write(scenes, cast) : S() ? writeScene(S(), cast) : '';
    return `<div class="dr-row"><label class="ck"><input type="radio" name="drsc" data-k="scope" value="one"${scriptAll ? '' : ' checked'}> This scene</label><label class="ck"><input type="radio" name="drsc" data-k="scope" value="all"${scriptAll ? ' checked' : ''}> Every scene</label></div>
      <textarea class="dr-script" data-k="script" spellcheck="false" rows="22">${esc(txt)}</textarea>
      <div class="dr-row"><button type="button" data-act="apply" class="go">Apply</button><button type="button" data-act="revert">Revert</button></div>
      <ul class="dr-problems"></ul>
      <details class="dr-help"><summary>The format</summary><pre>=== scene_id
title: What happens
on: fight_start conscript
when: once, asc 1+
note: For whoever directs it

Narrator: A caption, at the top.
Kit (left, wary): A line. In brackets: side,
  expression, bubble (shout think whisper),
  entrance (pop fade cut). All optional.
// a note on the beat below
&gt;&gt; wait 400</pre><p>Directions: ${Object.entries(DIRECTIONS).map(([k, d]) => `<code>&gt;&gt; ${k} ${esc(d.args)}</code> ${esc(d.hint)}`).join('<br>')}</p>
<p>Conditions: ${CONDITIONS.map(c => `<code>${esc(c.text)}</code> ${esc(c.label)}`).join('<br>')}</p>
<p>Triggers: ${TRIGGERS.map(t => `<code>${t.id}${t.arg ? ' ' + t.arg : ''}</code> ${esc(t.label)}`).join('<br>')}</p></details>`;
  }
  function applyScript() {
    const ta = body.querySelector('[data-k=script]'), ul = body.querySelector('.dr-problems');
    const r = parse(ta.value, cast);
    if (r.problems.length) { ul.innerHTML = r.problems.map(p => `<li>Line ${p.line}: ${esc(p.msg)}</li>`).join(''); return; }
    if (scriptAll) { scenes = r.scenes; cur = Math.min(cur, Math.max(0, scenes.length - 1)); }
    else { if (!r.scenes.length) { ul.innerHTML = '<li>There is no === scene in the text.</li>'; return; } scenes.splice(cur, 1, ...r.scenes); }
    beat = -1; commit(true); render();
    const left = check(scenes, cast, known);
    body.querySelector('.dr-problems').innerHTML = left.length ? left.map(p => `<li>${esc(p.scene)}: ${esc(p.msg)}</li>`).join('') : '<li class="ok">Applied.</li>';
  }

  // ---- Cast tab ------------------------------------------------------------------------------------------------------------
  function castTab() {
    return `<p class="dr-hint">Everyone has the expressions ${Object.keys(POSES).join(', ')}, drawn as poses of Kit's sheet until there's art. Give an expression an image path (assets/cast/…) to use real art.</p>
      ${Object.entries(cast).map(([id, c]) => `<section class="dr-cast" data-id="${esc(id)}">
        <img class="dr-face" src="${esc(player.portrait(c, 'neutral'))}" alt="">
        <div class="dr-form">
          <label><span>Name</span><input data-c="n" value="${esc(c.n)}"></label>
          <label><span>In scripts</span><input value="${esc(tagOf(id, cast))}" disabled title="The id, written with a capital"></label>
          <label><span>Look</span><select data-c="look">${known.looks.map(l => opt(l, l === 'kit' ? 'Kit' : l === 'shadow' ? 'Silhouette' : (known.enemyNames[l] || l) + ' (recolour)', c.look || 'kit')).join('')}</select></label>
          <label><span>Stands</span><select data-c="side">${SIDES.map(s => opt(s, s, c.side || 'right')).join('')}</select></label>
          <label><span>Colour</span><input type="color" data-c="color" value="${esc(c.color || '#a39a8c')}"></label>
          <label><span>Voice</span><input type="number" data-c="voice" min="0" max="2000" step="10" value="${c.voice ?? 560}" title="The blip's pitch in Hz; 0 is silent"></label>
        </div>
        <details><summary>Expressions</summary><table class="dr-ex"><tbody>${exprsOf(c).map(e => `<tr data-e="${esc(e)}"><th>${esc(e)}</th>
          <td><select data-x="pose">${known.poses.map(p => opt(p, p, (c.poses && c.poses[e]) || POSES[e] || 'idle')).join('')}</select></td>
          <td><input data-x="art" value="${esc((c.art && c.art[e]) || '')}" placeholder="art path"></td></tr>`).join('')}</tbody></table>
          <div class="dr-row"><input data-k="newExpr" placeholder="new expression"><button type="button" data-cact="addExpr">Add</button></div></details>
        <button type="button" data-cact="del" class="danger">Remove ${esc(c.n || id)}</button>
      </section>`).join('')}
      <div class="dr-row"><input data-k="newId" placeholder="new character id (letters)"><button type="button" data-act="addCast" class="go">Add character</button></div>`;
  }

  // ---- Save tab ---------------------------------------------------------------------------------------------------------
  function saveTab() {
    const seen = cues.seen, played = Object.keys(seen.once), flags = Object.keys(seen.flags);
    return `<p class="dr-hint">Your edits are saved in this browser as you make them, and the game plays them straight away. They aren't in the repo until content/scenes.js is replaced: download it, then commit it (or drop it in the chat with Claude).</p>
      <div class="dr-row"><button type="button" data-act="download" class="go">Download scenes.js</button><button type="button" data-act="copyFile">Copy it</button></div>
      <div class="dr-row"><button type="button" data-act="discard" class="danger"${cues.book.draft ? '' : ' disabled'}>Discard my edits</button></div>
      <h3>Played in this browser</h3><p class="dr-hint">${played.length ? played.map(esc).join(', ') : 'Nothing yet.'}${flags.length ? `<br>Flags set: ${flags.map(esc).join(', ')}` : ''}</p>
      <div class="dr-row"><button type="button" data-act="resetSeen"${played.length || flags.length ? '' : ' disabled'}>Forget them (once-scenes play again)</button></div>
      <p class="dr-msg" aria-live="polite"></p>`;
  }
  const say = m => { const p = body.querySelector('.dr-msg'); if (p) p.textContent = m; };

  // ---- editing -----------------------------------------------------------------------------------------------------------
  function setWhen(k, v) {
    const sc = S(); sc.when = (sc.when || []).filter(w => w.k !== k);
    if (k === 'asc' && +v > 0) sc.when.push({ k, n: +v });
    if ((k === 'flag' || k === 'noFlag') && String(v).trim()) sc.when.push({ k, name: String(v).trim().split(/\s+/)[0] });
    if (k === 'chance' && +v > 0 && +v < 100) sc.when.push({ k, p: +v });
    if (['once', 'oncePerRun', 'firstRun'].includes(k) && v) sc.when.push({ k });
  }
  function onField(t, live) {
    const sc = S(), li = t.closest('[data-i]'), sec = t.closest('[data-id]');
    if (t.dataset.k === 'pick') { cur = +t.value; beat = -1; render(); return; }
    if (t.dataset.k === 'scope') { scriptAll = t.value === 'all'; render(); return; }
    if (t.dataset.k === 'script' || t.dataset.k === 'newExpr' || t.dataset.k === 'newId') return;
    if (sec && (t.dataset.c || t.dataset.x)) {
      const c = cast[sec.dataset.id];
      if (t.dataset.c) c[t.dataset.c] = t.dataset.c === 'voice' ? +t.value : t.value;
      if (t.dataset.x) { const e = t.closest('[data-e]').dataset.e, k = t.dataset.x === 'pose' ? 'poses' : 'art';
        c[k] = c[k] || {}; if (t.value && !(k === 'poses' && POSES[e] === t.value)) c[k][e] = t.value; else delete c[k][e]; }
      if (!live) { const img = sec.querySelector('.dr-face'); if (img) img.src = player.portrait(c, 'neutral'); }
      commit(); return;
    }
    if (!sc) return;
    if (li) {
      const b = sc.beats[+li.dataset.i], k = t.dataset.b;
      if (k === 'args') b.args = t.value.trim() ? t.value.trim().split(/\s+/) : [];
      else if (k) { if (t.value === '' && k !== 'text' && k !== 'note') delete b[k]; else b[k] = t.value; }
      if (!live && (k === 'who' || k === 'cmd')) render();
      commit(); if (!live) problems(); return;
    }
    if (t.dataset.w) { setWhen(t.dataset.w, t.type === 'checkbox' ? t.checked : t.value); commit(); if (!live) fillPick(); return; }
    const k = t.dataset.k;
    if (k === 'id') { const v = t.value.trim(); if (!/^[a-z0-9_]+$/i.test(v) || scenes.some((s, j) => j !== cur && s.id === v)) { t.setCustomValidity('Letters, digits and _, and not another scene\'s id'); t.reportValidity(); return; } t.setCustomValidity(''); sc.id = v; }
    else if (k === 'on') { sc.on = t.value; sc.arg = (TRIGGERS.find(x => x.id === t.value) || {}).arg === 'percent' ? '30' : ''; render(); }
    else if (k === 'arg') sc.arg = t.value;
    else if (k) sc[k] = t.value;
    commit(); if (!live) fillPick();
  }
  el.addEventListener('input', e => onField(e.target, true));
  el.addEventListener('change', e => onField(e.target, false));
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); const li = e.target.closest('[data-i]');
    if (li && !b && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) { beat = +li.dataset.i; render(); return; }
    if (!b) return; b.blur();                          // a focused button would also take the game's Space and Enter
    const sc = S();
    if (b.dataset.tab) { tab = b.dataset.tab; render(); return; }
    if (b.dataset.add && sc) {
      const nb = b.dataset.add === 'line' ? { k: 'line', who: lastWho(sc), text: '' } : b.dataset.add === 'narrate' ? { k: 'narrate', text: '' } : { k: 'do', cmd: 'wait', args: ['400'] };
      const at = beat >= 0 ? beat + 1 : sc.beats.length; sc.beats.splice(at, 0, nb); beat = at; commit(); render();
      const ta = body.querySelector(`[data-i="${at}"] textarea, [data-i="${at}"] input`); if (ta) ta.focus(); return;
    }
    if (b.dataset.bact && sc && li) {
      const i = +li.dataset.i, a = b.dataset.bact;
      if (a === 'play') { commit(true); beat = i; cues.preview(cues.book.scenes.find(s => s.id === sc.id) || sc, i); render(); return; }
      if (a === 'note') { sc.beats[i].noteOpen = true; render(); const ta = body.querySelector(`[data-i="${i}"] .dr-bnote`); if (ta) ta.focus(); return; }
      if (a === 'up' && i > 0) { [sc.beats[i - 1], sc.beats[i]] = [sc.beats[i], sc.beats[i - 1]]; beat = i - 1; }
      if (a === 'down' && i < sc.beats.length - 1) { [sc.beats[i + 1], sc.beats[i]] = [sc.beats[i], sc.beats[i + 1]]; beat = i + 1; }
      if (a === 'copy') { sc.beats.splice(i + 1, 0, clone(sc.beats[i])); beat = i + 1; }
      if (a === 'del') { sc.beats.splice(i, 1); beat = Math.min(beat, sc.beats.length - 1); }
      commit(); render(); return;
    }
    if (b.dataset.cact) {
      const sec = b.closest('[data-id]'), id = sec.dataset.id;
      if (b.dataset.cact === 'del') {
        const used = scenes.filter(s => s.beats.some(x => x.who === id || (x.k === 'do' && (x.args || [])[0] && x.args[0].toLowerCase() === id))).map(s => s.id);
        if (used.length && !b.dataset.sure) { b.dataset.sure = '1'; b.textContent = `In ${used.join(', ')}. Remove anyway?`; return; }
        delete cast[id];
      }
      if (b.dataset.cact === 'addExpr') { const v = sec.querySelector('[data-k=newExpr]').value.trim().toLowerCase(); if (!/^[a-z]+$/.test(v)) return; cast[id].poses = { ...(cast[id].poses || {}), [v]: 'idle' }; }
      commit(); render(); return;
    }
    switch (b.dataset.act) {
      case 'new': { let n = 1; while (scenes.some(s => s.id === 'scene_' + n)) n++;
        scenes.push({ ...blankScene('scene_' + n), title: 'New scene', beats: [{ k: 'line', who: 'kit', side: 'left', text: '' }] }); cur = scenes.length - 1; beat = 0; tab = 'scene'; commit(); render(); break; }
      case 'dup': if (sc) { let n = 2; while (scenes.some(s => s.id === sc.id + '_' + n)) n++; scenes.splice(cur + 1, 0, { ...clone(sc), id: sc.id + '_' + n, title: (sc.title || sc.id) + ' (copy)' }); cur++; commit(); render(); } break;
      case 'del': if (sc) { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = `Delete ${sc.id}?`; setTimeout(() => { b.textContent = 'Delete'; delete b.dataset.sure; }, 3000); return; }
        scenes.splice(cur, 1); cur = Math.max(0, cur - 1); beat = -1; commit(); render(); } break;
      case 'play': if (sc) { commit(true); cues.preview(cues.book.scenes.find(s => s.id === sc.id) || sc, 0); } break;
      case 'playFrom': if (sc && beat >= 0) { commit(true); cues.preview(cues.book.scenes.find(s => s.id === sc.id) || sc, beat); } break;
      case 'stop': player.stop(); break;
      case 'apply': applyScript(); break;
      case 'revert': render(); break;
      case 'addCast': { const v = body.querySelector('[data-k=newId]').value.trim().toLowerCase();
        if (!/^[a-z][a-z0-9_]*$/.test(v) || cast[v] || v === NARRATOR) { body.querySelector('[data-k=newId]').setCustomValidity('Lowercase letters, digits and _, not already in the cast'); body.querySelector('[data-k=newId]').reportValidity(); return; }
        cast[v] = { n: v[0].toUpperCase() + v.slice(1), color: '#a39a8c', look: 'shadow', side: 'right' }; commit(); render(); break; }
      case 'download': { commit(true); const blob = new Blob([cues.fileText()], { type: 'text/javascript' }), a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'scenes.js'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        say('Downloaded scenes.js. It replaces content/scenes.js.'); break; }
      case 'copyFile': commit(true); navigator.clipboard?.writeText(cues.fileText()).then(() => say('Copied the whole of content/scenes.js.'), () => say('The browser wouldn\'t copy here: use Download.')); break;
      case 'discard': if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Discard every edit? This can\'t be undone.'; return; }
        cues.discardDraft(); pull(); beat = -1; render(); say('Back to the repo\'s scenes.'); break;
      case 'resetSeen': cues.resetSeen(); render(); say('Every scene can play again.'); break;
    }
  });
  const lastWho = sc => { for (let k = (beat >= 0 ? beat : sc.beats.length - 1); k >= 0; k--) if (sc.beats[k] && sc.beats[k].k === 'line') return sc.beats[k].who; return 'kit'; };

  // ---- open and close ------------------------------------------------------------------------------------------------------
  const rack = document.getElementById('rack'), rackBtn = document.getElementById('rackBtn');
  function toggle(on = el.hidden) {
    el.hidden = !on; if (btn) btn.setAttribute('aria-pressed', String(on));
    if (on) { if (rack) rack.hidden = true; pull(); render(); }
  }
  if (btn) btn.addEventListener('click', () => { toggle(); btn.blur(); });
  if (rackBtn) rackBtn.addEventListener('click', () => { if (rack && !rack.hidden) toggle(false); });
  return { toggle, get open() { return !el.hidden; }, select(id) { const k = scenes.findIndex(s => s.id === id); if (k >= 0) { cur = k; render(); } } };
}
