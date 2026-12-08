#!/usr/bin/env node
// Validates js/content/events.js against CONTRACT.md > Events.
// Usage: node tools/events/validate.js [path/to/events.js]
// Exit code 0 = pass (warnings allowed), 1 = errors.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SLICE = path.resolve(__dirname, '..', '..');
const file = process.argv[2] ? path.resolve(process.argv[2]) : path.join(SLICE, 'js/content/events.js');

const errors = [], warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

// ---- contract tables -------------------------------------------------------
const BGS = ['shrine', 'road', 'oath', 'summary'];
const CARD_POOLS = ['common', 'uncommon', 'rare', 'curse'];
const RELIC_POOLS = ['common', 'uncommon', 'rare', 'boss'];
const BASE_CARDS = ['cleave', 'sweep', 'lunge', 'ember_bolt', 'fire_pot', 'mend'];
const REQ_KEYS = { minHp: 'int>=1', hasCard: 'string', minDeck: 'int>=1', minGold: 'int>=1' };
const DECK_OPS = ['addCard', 'removeCard', 'upgrade', 'transform', 'duplicate'];
const WORDS = { min: 50, max: 110 };
const isInt = v => Number.isInteger(v);
const isNonEmptyStr = v => typeof v === 'string' && v.trim().length > 0;
const words = s => s.trim().split(/\s+/).filter(Boolean).length;
// sentence = terminal punctuation, optionally followed by closing quotes, then whitespace or end
const sentences = s => (s.trim().match(/[.!?]+[”"’')]*(?=\s|$)/g) || []).length;

function keysOnly(where, obj, allowed) {
  for (const k of Object.keys(obj)) if (!allowed.includes(k)) err(where, `unknown key "${k}"`);
}

// Each op: allowed keys and a check. Returns nothing; reports errors.
function checkOp(where, o, ctx) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return err(where, 'op is not an object');
  const flag = (k) => o[k] === true;
  switch (o.op) {
    case 'hp': case 'maxHp': case 'flasks': case 'gold':
      keysOnly(where, o, ['op', 'n']);
      if (!isInt(o.n) || o.n === 0) err(where, `${o.op}.n must be a non-zero integer`);
      if (o.op === 'hp' && o.n < 0) ctx.hpCost += -o.n;
      break;
    case 'addCard':
      keysOnly(where, o, ['op', 'id', 'pool']);
      if (('id' in o) === ('pool' in o)) err(where, 'addCard needs exactly one of id / pool');
      if ('pool' in o && !CARD_POOLS.includes(o.pool)) err(where, `addCard.pool "${o.pool}" not in ${CARD_POOLS}`);
      if ('id' in o) {
        if (!isNonEmptyStr(o.id)) err(where, 'addCard.id must be a string');
        else if (!BASE_CARDS.includes(o.id.replace(/\+$/, ''))) warn(where, `addCard.id "${o.id}" is not one of the 6 guaranteed base cards`);
      }
      ctx.deck = true;
      break;
    case 'removeCard':
      keysOnly(where, o, ['op', 'pick', 'random']);
      if (flag('pick') === flag('random')) err(where, 'removeCard needs exactly one of pick:true / random:true');
      ctx.removes++; ctx.deck = true;
      break;
    case 'upgrade': {
      keysOnly(where, o, ['op', 'pick', 'random', 'all']);
      const modes = [flag('pick'), flag('random'), 'all' in o].filter(Boolean).length;
      if (modes !== 1) err(where, 'upgrade needs exactly one of pick:true / random:true / all:<card id>');
      if ('all' in o && !isNonEmptyStr(o.all)) err(where, 'upgrade.all must be a card id');
      if ('all' in o && isNonEmptyStr(o.all) && !BASE_CARDS.includes(o.all)) warn(where, `upgrade.all "${o.all}" is not a guaranteed base card`);
      ctx.deck = true;
      break;
    }
    case 'transform': case 'duplicate':
      keysOnly(where, o, ['op', 'pick']);
      if (!flag('pick')) err(where, `${o.op} needs pick:true`);
      ctx.deck = true;
      break;
    case 'relic':
      keysOnly(where, o, ['op', 'id', 'pool']);
      if (('id' in o) === ('pool' in o)) err(where, 'relic needs exactly one of id / pool');
      if ('pool' in o && !RELIC_POOLS.includes(o.pool)) err(where, `relic.pool "${o.pool}" not in ${RELIC_POOLS}`);
      if ('id' in o) warn(where, `relic.id "${o.id}" is a specific id; prefer a pool`);
      break;
    case 'chance':
      keysOnly(where, o, ['op', 'p', 'then', 'else', 'thenText', 'elseText']);
      if (typeof o.p !== 'number' || !(o.p > 0 && o.p < 1)) err(where, 'chance.p must be a number in (0,1)');
      if (!Array.isArray(o.then)) err(where, 'chance.then must be an array of ops');
      if ('else' in o && !Array.isArray(o.else)) err(where, 'chance.else must be an array of ops');
      for (const k of ['thenText', 'elseText']) {
        if (k === 'elseText' && !('else' in o) && !(k in o)) continue;
        if (!isNonEmptyStr(o[k])) err(where, `chance.${k} missing`);
        else checkResultText(`${where}.${k}`, o[k]);
      }
      // Branch ops are checked recursively. HP costs inside a branch count as
      // possible costs (max of the two branches) for the minHp lint.
      {
        const branchCost = (arr, tag) => {
          const sub = { hpCost: 0, removes: 0, deck: false, fights: ctx.fights };
          (Array.isArray(arr) ? arr : []).forEach((x, i) => checkOp(`${where}.${tag}[${i}]`, x, sub));
          ctx.fights = sub.fights; ctx.removes = Math.max(ctx.removes, ctx.removes + sub.removes);
          if (sub.deck) ctx.deck = true;
          return sub.hpCost;
        };
        const a = branchCost(o.then, 'then'), b = branchCost(o.else, 'else');
        ctx.hpCost += Math.max(a, b);
      }
      break;
    case 'fight':
      keysOnly(where, o, ['op', 'enemy']);
      if (!isNonEmptyStr(o.enemy)) err(where, 'fight.enemy must be an enemy id');
      ctx.fights++;
      break;
    default:
      err(where, `unknown op "${o.op}"`);
  }
}

function checkResultText(where, s) {
  const n = sentences(s);
  if (n < 1 || n > 2) err(where, `result text must be 1-2 sentences (found ${n}): "${s}"`);
}

// ---- load ------------------------------------------------------------------
const src = fs.readFileSync(file, 'utf8');
if (!/^\s*(\/\/[^\n]*\n\s*)*window\.CONTENT\s*=\s*window\.CONTENT\s*\|\|\s*\{\}\s*;/.test(src))
  err('file', 'must start with window.CONTENT=window.CONTENT||{}; (comments allowed before it)');

const sentinel = { cards: { cleave: {} } };
const win = { CONTENT: sentinel };
const sandbox = { window: win };
sandbox.CONTENT = undefined;
vm.createContext(sandbox);
// In a browser, top-level `CONTENT` resolves to window.CONTENT; emulate that.
Object.defineProperty(sandbox, 'CONTENT', { get: () => win.CONTENT, set: v => { win.CONTENT = v; } });
try { vm.runInContext(src, sandbox, { filename: file }); }
catch (e) { console.error(`FAIL: events.js threw: ${e.stack}`); process.exit(1); }

const C = win.CONTENT;
if (C !== sentinel) err('file', 'window.CONTENT was replaced instead of extended');
if (!C.cards || !C.cards.cleave) err('file', 'clobbered another agent\'s CONTENT key');
for (const k of Object.keys(C)) if (!['cards', 'events'].includes(k)) err('file', `assigns a key it does not own: CONTENT.${k}`);
const E = C.events;
if (!E || typeof E !== 'object') { console.error('FAIL: CONTENT.events missing'); process.exit(1); }

// optional: real backgrounds manifest
let manifest = null;
try { manifest = JSON.parse(fs.readFileSync(path.join(SLICE, 'assets/backgrounds.json'), 'utf8')); } catch (_) {}

// ---- events ----------------------------------------------------------------
let totalFights = 0;
const ids = Object.keys(E);
if (ids.length < 1) err('events', 'no events');
for (const key of ids) {
  const ev = E[key], W = `events.${key}`;
  keysOnly(W, ev, ['id', 'title', 'bg', 'body', 'choices']);
  if (ev.id !== key) err(W, `id "${ev.id}" does not match its key`);
  if (!/^[a-z][a-z0-9_]*$/.test(key)) err(W, 'id must be snake_case');
  if (!isNonEmptyStr(ev.title)) err(W, 'missing title');
  if (!isNonEmptyStr(ev.bg)) err(W, 'missing bg');
  else {
    if (!BGS.includes(ev.bg)) err(W, `bg "${ev.bg}" not in ${BGS}`);
    if (manifest && !(ev.bg in manifest)) warn(W, `bg "${ev.bg}" not (yet) in assets/backgrounds.json`);
  }
  if (!isNonEmptyStr(ev.body)) err(W, 'missing body');
  else {
    const n = words(ev.body);
    if (n < WORDS.min || n > WORDS.max) err(W, `body is ${n} words (want ${WORDS.min}-${WORDS.max})`);
    const paras = ev.body.split('\n\n');
    if (paras.length < 1 || paras.length > 3) err(W, `body has ${paras.length} paragraphs (want 1-3)`);
    if (paras.some(p => !p.trim() || /\n/.test(p) || p !== p.trim())) err(W, 'paragraphs must be non-empty, single-line, separated by exactly \\n\\n');
  }
  if (!Array.isArray(ev.choices) || ev.choices.length < 2 || ev.choices.length > 3) { err(W, 'needs 2-3 choices'); continue; }

  let deckChoice = false, leave = false;
  const labels = new Set();
  ev.choices.forEach((ch, i) => {
    const CW = `${W}.choices[${i}]`;
    keysOnly(CW, ch, ['label', 'hint', 'req', 'ops', 'result']);
    if (!isNonEmptyStr(ch.label)) err(CW, 'missing label');
    if (labels.has(ch.label)) err(CW, 'duplicate label'); labels.add(ch.label);
    if (!isNonEmptyStr(ch.hint)) err(CW, 'missing hint');
    if (!isNonEmptyStr(ch.result)) err(CW, 'missing result'); else checkResultText(`${CW}.result`, ch.result);
    if (!Array.isArray(ch.ops)) { err(CW, 'ops must be an array'); return; }
    const ctx = { hpCost: 0, removes: 0, deck: false, fights: 0 };
    ch.ops.forEach((o, j) => checkOp(`${CW}.ops[${j}]`, o, ctx));
    totalFights += ctx.fights;
    if (ctx.deck) deckChoice = true;
    if (ch.ops.every(o => o && o.op === 'hp' && o.n > 0)) leave = true; // empty or a plain heal
    if ('req' in ch) {
      if (!ch.req || typeof ch.req !== 'object') err(CW, 'req must be an object');
      else for (const [k, v] of Object.entries(ch.req)) {
        if (!(k in REQ_KEYS)) err(CW, `unknown req key "${k}"`);
        else if (REQ_KEYS[k] === 'string' ? !isNonEmptyStr(v) : !(isInt(v) && v >= 1)) err(CW, `req.${k} must be ${REQ_KEYS[k]}`);
      }
    }
    const req = ch.req || {};
    // lints: HP costs should be gated so the choice can't be taken at a pointless 1 HP floor,
    // removals should keep a deck of reasonable size.
    if (ctx.hpCost > 0 && !(req.minHp > ctx.hpCost)) warn(CW, `costs up to ${ctx.hpCost} HP but req.minHp is ${req.minHp}; want >= ${ctx.hpCost + 1}`);
    if (ctx.removes > 0 && !req.minDeck) warn(CW, 'removes cards without req.minDeck');
    if (ctx.fights > 0 && !/fight/i.test(ch.hint || '')) err(CW, 'hint must say the choice starts a fight');
    if (/\bchance\b/.test(JSON.stringify(ch.ops)) && !/%/.test(ch.hint || '')) warn(CW, 'gamble hint should state the odds');
  });
  if (!deckChoice) err(W, 'no choice changes the deck');
  if (!leave) warn(W, 'no leave-style (empty ops) choice');
}
if (totalFights > 2) err('events', `fight op used ${totalFights} times (max 2: ambushes should stay rare)`);

// ---- report ----------------------------------------------------------------
for (const w of warnings) console.log('warn  ' + w);
for (const e of errors) console.log('ERROR ' + e);
const summary = ids.map(k => `${k} (${words(E[k].body || '')}w, ${(E[k].choices || []).length} choices)`).join('\n  ');
console.log(`\n${ids.length} events:\n  ${summary}`);
if (errors.length) { console.log(`\nFAIL: ${errors.length} error(s), ${warnings.length} warning(s)`); process.exit(1); }
console.log(`\nPASS: ${warnings.length} warning(s)`);
