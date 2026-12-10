/* Cutscenes as a screenplay. content/scenes.js holds the cast (CAST) and every scene as one text (SCRIPT); this module
   reads that text into scenes, writes scenes back to text, and checks them. No drawing and no DOM, so the content check
   (tools/validate.mjs) and the Director (src/scenes/director.js) share it. The format is in CONTRACT.md, "Cutscenes".

     === first_blood                          a scene starts; its id
     title: First blood                       the header, before the first line: a title,
     on: fight_start conscript                what plays it (a trigger from TRIGGERS, and its argument),
     when: once, asc 1+                       conditions (CONDITIONS), and
     note: Keep it short.                     notes for whoever directs it (never shown in the game)
     Narrator: The road narrows.              a caption, with no speaker
     Kit (left, wary): Another one.           a line: who, then (side, expression, bubble style, entrance), then the words
       Still breathing.                       an indented line carries on the line above, on a new line
     // the conscript never speaks            a note on the beat below it
     >> shake 2                               a direction (DIRECTIONS)
*/

export const SIDES = ['left', 'right', 'center'];
export const STYLES = ['say', 'shout', 'think', 'whisper'];
export const ENTRANCES = ['slide', 'pop', 'fade', 'cut'];
export const NARRATOR = 'narrator';
/* every character's expressions, as poses of Kit's sheet, until there's art. A cast entry's poses add to these or replace them */
export const POSES = { neutral: 'idle', wary: 'guard', angry: 'palm', bold: 'kick', hurt: 'hurt', down: 'kneel', shock: 'deflect', rise: 'rising' };
export const exprsOf = c => [...new Set([...Object.keys(POSES), ...Object.keys((c && c.poses) || {}), ...Object.keys((c && c.art) || {})])];

/* what can play a scene. arg: what the trigger's argument picks from (none: it takes no argument) */
export const TRIGGERS = [
  { id: 'manual', label: 'Nothing (play it from the Director)' },
  { id: 'menu', label: 'The main menu is up (after the opening)' },
  { id: 'run_start', label: 'New run, before the Oath' },
  { id: 'oath_sworn', label: 'The Oath is sworn (over the map)' },
  { id: 'act_start', label: 'A new act begins (over its map)', arg: 'act' },
  { id: 'floor', label: 'Arriving on a floor', arg: 'floor' },
  { id: 'node', label: 'Entering a kind of node', arg: 'node' },
  { id: 'event', label: 'An event opens', arg: 'event' },
  { id: 'fight_start', label: 'A fight starts', arg: 'enemy' },
  { id: 'low_hp', label: "Kit's HP drops below a share (in a fight)", arg: 'percent' },
  { id: 'phase2', label: 'A boss reaches its second phase', arg: 'enemy' },
  { id: 'fight_won', label: 'A fight is won', arg: 'enemy' },
  { id: 'defeat', label: 'Kit falls (before the summary)' },
  { id: 'victory', label: 'The run is won (before the summary)' },
];
export const NODE_TYPES = ['fight', 'elite', 'event', 'shop', 'camp', 'boss'];

/* conditions, written after when: and separated by commas */
export const CONDITIONS = [
  { k: 'once', text: 'once', label: 'Only once, ever (in this browser)' },
  { k: 'oncePerRun', text: 'once per run', label: 'Once per run' },
  { k: 'firstRun', text: 'first run', label: 'Only on the first run' },
  { k: 'asc', text: 'asc N+', label: 'Ascension N or higher' },
  { k: 'flag', text: 'flag NAME', label: 'Only if a flag is set' },
  { k: 'noFlag', text: 'not flag NAME', label: 'Only if a flag is not set' },
  { k: 'chance', text: 'chance N%', label: 'Plays N% of the time' },
];

/* directions, written >> name args. args: what follows the name, for the Director's hint and the check */
export const DIRECTIONS = {
  wait: { args: 'ms', hint: 'Pause before the next beat.' },
  enter: { args: 'who side [expression]', hint: 'Put a character on stage without a line.' },
  exit: { args: 'who | all', hint: 'Take a character (or everyone) off.' },
  shake: { args: '[1-3]', hint: 'Shake the screen.' },
  flash: { args: '[#colour]', hint: 'A flash of light.' },
  sfx: { args: 'name', hint: 'Play a sound effect.' },
  dim: { args: '0-1', hint: 'How dark the game is behind the scene (default 0.45).' },
  bars: { args: 'on | off', hint: 'The letterbox bars.' },
  flag: { args: 'name', hint: 'Set a flag (for other scenes\' conditions).' },
  unflag: { args: 'name', hint: 'Clear a flag.' },
};

const HEAD = ['title', 'on', 'when', 'note'];
const norm = s => String(s || '').toLowerCase().replace(/[\s_-]+/g, '');

/* who a speaker name means: a cast id, or a cast name, or narrator */
export function whoOf(name, cast) {
  const n = norm(name); if (n === NARRATOR) return NARRATOR;
  for (const [id, c] of Object.entries(cast || {})) if (norm(id) === n || norm(c.n) === n) return id;
  return null;
}
export const tagOf = (id, cast) => (id === NARRATOR ? 'Narrator' : (cast && cast[id] && cast[id].tag) || (id ? id[0].toUpperCase() + id.slice(1) : '?'));

export function parseCondition(s) {
  const t = String(s).trim().toLowerCase(); let m;
  if (t === 'once') return { k: 'once' };
  if (t === 'once per run') return { k: 'oncePerRun' };
  if (t === 'first run') return { k: 'firstRun' };
  if ((m = t.match(/^asc(?:ension)?\s*(\d+)\s*\+?$/))) return { k: 'asc', n: +m[1] };
  if ((m = t.match(/^not\s+flag\s+(\S+)$/))) return { k: 'noFlag', name: m[1] };
  if ((m = t.match(/^flag\s+(\S+)$/))) return { k: 'flag', name: m[1] };
  if ((m = t.match(/^chance\s*(\d+(?:\.\d+)?)\s*%?$/))) return { k: 'chance', p: +m[1] };
  return null;
}
export function writeCondition(c) {
  return { once: 'once', oncePerRun: 'once per run', firstRun: 'first run', asc: `asc ${c.n}+`, flag: `flag ${c.name}`, noFlag: `not flag ${c.name}`, chance: `chance ${c.p}%` }[c.k] || '';
}

export const blankScene = id => ({ id, title: '', on: 'manual', arg: '', when: [], notes: '', beats: [], line: 0 });

/* text -> { scenes, problems }. problems: [{ line, scene, msg }] for lines it couldn't read */
export function parse(text, cast = {}) {
  const scenes = [], problems = [];
  let sc = null, inHead = false, pendingNote = [], last = null;
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const bad = (i, msg) => problems.push({ line: i + 1, scene: sc && sc.id, msg });
  const push = (i, b) => { if (pendingNote.length) { b.note = pendingNote.join('\n'); pendingNote = []; } b.line = i + 1; sc.beats.push(b); last = b; inHead = false; };
  lines.forEach((raw, i) => {
    const line = raw.trimEnd(), t = line.trim();
    if (!t) return;
    let m;
    if ((m = t.match(/^===\s*(.*)$/))) {
      if (sc && pendingNote.length) { const b = sc.beats[sc.beats.length - 1]; if (b) b.note = [b.note, ...pendingNote].filter(Boolean).join('\n'); else sc.notes = [sc.notes, ...pendingNote].filter(Boolean).join('\n'); }
      pendingNote = []; last = null;
      const id = m[1].trim();
      if (!/^[a-z0-9_]+$/i.test(id)) bad(i, `a scene id is letters, digits and _ ("${id}")`);
      sc = { ...blankScene(id), line: i + 1 }; scenes.push(sc); inHead = true; return;
    }
    if (!sc) { if (!t.startsWith('//')) bad(i, 'this is before the first === scene'); return; }
    if (/^\s/.test(raw) && last && (last.k === 'line' || last.k === 'narrate') && !t.startsWith('//') && !t.startsWith('>>')) { last.text += '\n' + t; return; }
    if (t.startsWith('//')) { pendingNote.push(t.slice(2).trim()); return; }
    if ((m = t.match(/^([a-z]+)\s*:\s*(.*)$/i)) && inHead && HEAD.includes(m[1].toLowerCase())) {
      const k = m[1].toLowerCase(), v = m[2].trim();
      if (k === 'title') sc.title = v;
      else if (k === 'note') sc.notes = sc.notes ? sc.notes + '\n' + v : v;
      else if (k === 'on') { const [on, ...rest] = v.split(/\s+/); sc.on = (on || 'manual').toLowerCase(); sc.arg = rest.join(' '); }
      else if (k === 'when') for (const s of v.split(',').map(x => x.trim()).filter(Boolean)) { const c = parseCondition(s); if (c) sc.when.push(c); else bad(i, `unknown condition "${s}"`); }
      return;
    }
    if ((m = t.match(/^>>\s*(\S+)\s*(.*)$/))) { push(i, { k: 'do', cmd: m[1].toLowerCase(), args: m[2].trim() ? m[2].trim().split(/\s+/) : [] }); return; }
    if ((m = t.match(/^([^:()]+?)\s*(?:\(([^)]*)\))?\s*:\s*(.*)$/))) {
      const who = whoOf(m[1], cast) || norm(m[1]), mods = (m[2] || '').split(/[\s,]+/).filter(Boolean).map(x => x.toLowerCase());
      if (who === NARRATOR) { push(i, { k: 'narrate', text: m[3] }); return; }
      const b = { k: 'line', who, text: m[3] };
      for (const x of mods) { if (SIDES.includes(x)) b.side = x; else if (STYLES.includes(x)) b.style = x; else if (ENTRANCES.includes(x)) b.enter = x; else b.expr = x; }
      push(i, b); return;
    }
    bad(i, `can't read this line: "${t.slice(0, 60)}"`);
  });
  if (sc && pendingNote.length) { const b = sc.beats[sc.beats.length - 1]; if (b) b.note = [b.note, ...pendingNote].filter(Boolean).join('\n'); else sc.notes = [sc.notes, ...pendingNote].filter(Boolean).join('\n'); }
  return { scenes, problems };
}

/* scenes -> text, in the same format */
export function writeScene(sc, cast = {}) {
  const out = [`=== ${sc.id}`];
  if (sc.title) out.push(`title: ${sc.title}`);
  out.push(`on: ${sc.on || 'manual'}${sc.arg ? ' ' + sc.arg : ''}`);
  if (sc.when && sc.when.length) out.push(`when: ${sc.when.map(writeCondition).filter(Boolean).join(', ')}`);
  for (const n of String(sc.notes || '').split('\n').filter(x => x.trim())) out.push(`note: ${n.trim()}`);
  if (sc.beats.length) out.push('');
  for (const b of sc.beats) {
    for (const n of String(b.note || '').split('\n').filter(x => x.trim())) out.push(`// ${n.trim()}`);
    const text = String(b.text || '').split('\n').map((l, k) => (k ? '  ' + l : l)).join('\n');
    if (b.k === 'narrate') out.push(`Narrator: ${text}`);
    else if (b.k === 'do') out.push(`>> ${b.cmd}${b.args && b.args.length ? ' ' + b.args.join(' ') : ''}`);
    else { const mods = [b.side, b.expr, b.style && b.style !== 'say' ? b.style : null, b.enter].filter(Boolean);
      out.push(`${tagOf(b.who, cast)}${mods.length ? ` (${mods.join(', ')})` : ''}: ${text}`); }
  }
  return out.join('\n');
}
export const write = (scenes, cast) => scenes.map(s => writeScene(s, cast)).join('\n\n\n') + '\n';

/* the file content/scenes.js, for the Director's download */
export function fileText(cast, scenes) {
  const lit = s => '`' + s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${') + '`';
  const key = k => (/^[a-z_][a-z0-9_]*$/i.test(k) ? k : JSON.stringify(k));
  const obj = o => (o && typeof o === 'object' ? `{ ${Object.entries(o).filter(([, v]) => v != null && v !== '' && !(typeof v === 'object' && !Object.keys(v).length)).map(([k, v]) => `${key(k)}: ${obj(v)}`).join(', ')} }` : JSON.stringify(o));
  const castTxt = Object.entries(cast).map(([id, c]) => `  ${key(id)}: ${obj(c)},`).join('\n');
  return `/* Cutscenes: the cast and every scene. The format is in CONTRACT.md, "Cutscenes". Edit this file by hand or with the
   Scene Director (the Scenes button by Tuning), whose Download writes this whole file. */

/* who can appear. n: the name on their bubbles. look: 'kit', an enemy id from content/variants.js (Kit recoloured) or
   'shadow' (a silhouette). side: where they stand by default. Every character has the expressions neutral wary angry bold
   hurt down shock rise, drawn as poses of Kit's sheet; poses: { expression: pose } adds or changes one (poses: idle step kick
   palm rising guard deflect hurt kneel). art: { expression: 'assets/cast/....png' } replaces the pose once there's real art. */
export const CAST = {
${castTxt}
};

export const SCRIPT = ${lit(write(scenes, cast))};
`;
}

/* problems a scene has: unknown speakers, triggers, arguments, directions. known: { enemies, events, sfx, floors } */
export function check(scenes, cast = {}, known = {}) {
  const out = [], seen = new Set();
  const say = (sc, b, msg) => out.push({ scene: sc.id, line: b ? b.line : sc.line, msg });
  for (const sc of scenes) {
    if (seen.has(sc.id)) say(sc, null, `two scenes are called ${sc.id}`); seen.add(sc.id);
    const tr = TRIGGERS.find(t => t.id === sc.on);
    if (!tr) say(sc, null, `"${sc.on}" isn't a trigger (${TRIGGERS.map(t => t.id).join(', ')})`);
    else if (tr.arg && sc.arg && sc.arg !== 'any') {
      const a = sc.arg;
      if (tr.arg === 'enemy' && known.enemies && !known.enemies.includes(a)) say(sc, null, `no enemy "${a}"`);
      if (tr.arg === 'event' && known.events && !known.events.includes(a)) say(sc, null, `no event "${a}"`);
      if (tr.arg === 'node' && !NODE_TYPES.includes(a)) say(sc, null, `"${a}" isn't a node type (${NODE_TYPES.join(', ')})`);
      if (tr.arg === 'floor' && !(Number.isInteger(+a) && +a >= 1 && (!known.floors || +a < known.floors))) say(sc, null, `floor should be 1 to ${(known.floors || 11) - 1}`);
      if (tr.arg === 'percent' && !(+a > 0 && +a < 100)) say(sc, null, 'low_hp takes a share of HP, 1 to 99');
      if (tr.arg === 'act' && !(Number.isInteger(+a) && +a >= 2 && (!known.acts || +a <= known.acts))) say(sc, null, `act_start is act 2 to ${known.acts || 3} (act 1 starts with the run: use oath_sworn)`);
    } else if (tr.arg === 'percent' && !sc.arg) say(sc, null, 'low_hp needs a share of HP, like low_hp 30');
    if (!sc.beats.length) say(sc, null, 'has no lines yet');
    for (const b of sc.beats) {
      if (b.k === 'line') {
        const c = cast[b.who];
        if (!c) say(sc, b, `no one called "${b.who}" in the cast`);
        else if (b.expr && !exprsOf(c).includes(b.expr)) say(sc, b, `${tagOf(b.who, cast)} has no "${b.expr}" expression (${exprsOf(c).join(', ')})`);
        if (!String(b.text || '').trim()) say(sc, b, 'an empty line');
      }
      if (b.k === 'do') {
        const d = DIRECTIONS[b.cmd], a = b.args || [];
        if (!d) { say(sc, b, `>> ${b.cmd} isn't a direction (${Object.keys(DIRECTIONS).join(', ')})`); continue; }
        if (b.cmd === 'wait' && !(+a[0] >= 0)) say(sc, b, '>> wait needs a time in ms');
        if ((b.cmd === 'enter' || b.cmd === 'exit') && !(a[0] === 'all' && b.cmd === 'exit') && !whoOf(a[0], cast)) say(sc, b, `>> ${b.cmd}: no one called "${a[0] || ''}"`);
        if (b.cmd === 'enter' && a[1] && !SIDES.includes(a[1])) say(sc, b, `>> enter: side is ${SIDES.join(', ')}`);
        if (b.cmd === 'sfx' && known.sfx && !known.sfx.includes(a[0])) say(sc, b, `>> sfx: no sound "${a[0] || ''}"`);
        if ((b.cmd === 'flag' || b.cmd === 'unflag') && !a[0]) say(sc, b, `>> ${b.cmd} needs a name`);
        if (b.cmd === 'dim' && !(+a[0] >= 0 && +a[0] <= 1)) say(sc, b, '>> dim takes 0 to 1');
        if (b.cmd === 'bars' && !['on', 'off'].includes(a[0])) say(sc, b, '>> bars takes on or off');
      }
    }
  }
  return out;
}
