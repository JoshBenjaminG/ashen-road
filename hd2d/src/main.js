/* The game: menus and the run's screens over the live ash road, run fights, and the Testing Grounds.
   Modes: 'screen' (a menu or run screen is up; Kit idles on the board behind it), 'fight' (a run's fight), 'lab'
   (the Testing Grounds: any opponent, endless restarts). The run (run/run.js) owns the run's state; fights
   (combat/fight.js) own a fight's. Logic runs on a fixed 60 Hz step; drawing runs every frame. */
import { T, buildRack } from './tuning.js';
import { createPipeline } from './render/pipeline.js';
import { createCameraRig } from './camera.js';
import { buildAshRoad } from './stage/ashroad.js';
import { createAir } from './render/particles.js';
import { loadSheet, Sprite } from './render/sprite.js';
import { createFightView } from './render/fightview.js';
import { createHud } from './ui/hud.js';
import { createScreens } from './ui/screens.js';
import { createFight } from './combat/fight.js';
import { copy } from './combat/poker.js';
import { createRunner } from './run/run.js';
import { createInput } from './input.js';
import { SFX } from './audio.js';
import { CARDS, FUSIONS, BONUS_POOL, RELICS, CARD_ICONS, RELIC_ICONS } from '../content/cards.js';
import { ENEMIES, ENCOUNTERS } from '../content/enemies.js';
import { EVENTS, SITES } from '../content/events.js';
import { VARIANTS } from '../content/variants.js';
import { KIT, STARTER, TRIAL_DECK, attrMods } from '../content/kit.js';

const STEP = 1000 / 60;
const canvas = document.getElementById('stage'), stageEl = canvas.parentElement;
const pipe = createPipeline(canvas);
new ResizeObserver(() => pipe.resize()).observe(canvas);
const stage = buildAshRoad(), rig = createCameraRig(), air = createAir(stage.scene, stage.braziers), input = createInput(window);
const rackEl = document.getElementById('rack'); buildRack(rackEl);
document.getElementById('rackBtn').addEventListener('click', () => { rackEl.hidden = !rackEl.hidden; });
const handEl = document.getElementById('hand'), pickEl = document.querySelector('.foe-pick');

const sheet = await loadSheet('assets/kit');
const kitSprite = new Sprite(sheet); stage.scene.add(kitSprite.root);
const view = createFightView({ scene: stage.scene, stage, air, rig, sheet, kitSprite, input, sfx: SFX });
const hud = createHud({ stageEl, handEl, canvas, pipe, rig, icons: CARD_ICONS });
const hudEl = stageEl.querySelector('.hud');

// Kit's portrait for the Oath: her first idle frame, four times over, hard pixels
const portrait = (() => { const f = sheet.meta.frames[sheet.meta.anims.idle.cells[0]], c = document.createElement('canvas'), k = 4;
  c.width = f.w * k; c.height = f.h * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(sheet.img, f.x, f.y, f.w, f.h, 0, 0, f.w * k, f.h * k); return c.toDataURL(); })();
const content = { CARDS, RELICS, EVENTS, SITES, ENEMIES, ENCOUNTERS, KIT, STARTER, BONUS_POOL, attrMods, CARD_ICONS, RELIC_ICONS };
const screens = createScreens({ stageEl, content, kitPortrait: portrait });

// ---- enemies and their looks ---------------------------------------------------------------------------------------
const sprites = {};
const foeSpriteFor = id => sprites[id] || (sprites[id] = new Sprite(sheet, { flip: true, swap: VARIANTS[id].swap, scale: VARIANTS[id].scale }));
let fight = null, foeSprite = null, mode = 'screen', onFightEnd = null, endT = 0;
window.__hd = { T, rig, pipe, kitSprite, screens };

function setMode(m) {
  mode = m;
  const inFight = m === 'fight' || m === 'lab';
  hudEl.hidden = !inFight; handEl.hidden = !inFight; pickEl.hidden = m !== 'lab';
  if (inFight) screens.hide(); else view.reset();
  rig.screen(!inFight);
  if (foeSprite) foeSprite.root.visible = inFight;
}
function beginFight(enemyId, opts, onEnd) {
  view.reset();
  if (foeSprite) stage.scene.remove(foeSprite.root);
  foeSprite = foeSpriteFor(enemyId); stage.scene.add(foeSprite.root); foeSprite.root.visible = true;
  view.setFoe(foeSprite, VARIANTS[enemyId]); hud.setFoeScale(VARIANTS[enemyId].scale || 1);
  fight = createFight({ cards: CARDS, fusions: FUSIONS, enemyDef: ENEMIES[enemyId], ...opts });
  onFightEnd = onEnd; endT = 0; window.__hd.fight = fight; window.__hd.foeSprite = foeSprite;
}

// ---- the run -------------------------------------------------------------------------------------------------------
let labBack = null;
const runner = createRunner({
  content,
  ui: {
    show(name, p) { setMode('screen'); screens.show(name, p); },
    lab(back) { labBack = back; startLab(); },
  },
  startFight(o, onEnd) {
    setMode('fight');
    beginFight(o.enemyId, { deck: o.deck, mods: o.mods, hp: o.hp, maxHp: o.maxHp, flaskCap: o.flaskCap, flaskNow: o.flaskNow,
      enemyHpMult: o.enemyHpMult, enemyDmgMult: o.enemyDmgMult }, out => onEnd(out));
  },
});
window.__hd.runner = runner;

// ---- the Testing Grounds -------------------------------------------------------------------------------------------
const ORDER = ['conscript', 'gravepicker', 'keybearer', 'sapper', 'lancer', 'captain', 'revenant'];
const foeSel = document.getElementById('foeSel');
foeSel.innerHTML = ORDER.map(id => `<option value="${id}">${ENEMIES[id].tier === 'boss' ? 'Boss: ' : ENEMIES[id].tier === 'elite' ? 'Elite: ' : ''}${ENEMIES[id].name}</option>`).join('');
let labFoe = 'revenant'; try { const k = localStorage.getItem('ashenHD.foe'); if (ENEMIES[k]) labFoe = k; } catch (e) {}
foeSel.value = labFoe;
foeSel.addEventListener('change', () => { labFoe = foeSel.value; try { localStorage.setItem('ashenHD.foe', labFoe); } catch (e) {} foeSel.blur(); if (mode === 'lab') startLab(); });
function startLab() {
  setMode('lab');
  beginFight(labFoe, { deck: TRIAL_DECK.map(id => copy(id, CARDS)), mods: { ...attrMods(KIT.attrs), ...KIT.perk.mods }, hp: KIT.maxHp, maxHp: KIT.maxHp, flaskCap: KIT.flasks }, null);
}
window.__hd.setFoe = id => { foeSel.value = id; foeSel.dispatchEvent(new Event('change')); };
window.__hd.lab = () => startLab();

// ---- input -------------------------------------------------------------------------------------------------------
const CONFIRM = new Set(['use', 'flask', 'go', 'pick']), BACK = new Set(['dodge', 'back']);
function press(a) {
  if (a === 'rack') { rackEl.hidden = !rackEl.hidden; return; }
  if (a === 'push') return rig.push(kitSprite.root.position.clone().setY(.45));
  if (mode === 'screen') {
    if (['up', 'down', 'left', 'right'].includes(a)) return screens.input(a);
    if (CONFIRM.has(a)) return screens.input('confirm');
    if (BACK.has(a)) return screens.input('back');
    return;
  }
  if (!fight) return;
  if (a === 'win') return fight.devEnd(true);
  if (mode === 'lab' && a === 'restart') return startLab();
  if (mode === 'lab' && a === 'back') { const b = labBack; labBack = null; return b ? b() : runner.menu(); }
  if (a.startsWith('__cur')) { fight.draft.cur = +a.slice(5); return; }
  if (fight.draft.open && (a === 'up' || a === 'down')) return;
  fight.press(a);
}
hud.setPress(press);

function tick(dt) {
  const inp = input.poll();
  for (const a of inp.pressed) press(a);
  if (!fight || mode === 'screen') return;
  for (const a of inp.released) fight.release(a);
  fight.update(dt, fight.draft.open ? [] : inp.dirPressed, fight.draft.open ? null : inp.held);
  if (fight.over) {
    endT += dt;
    if (mode === 'lab' && endT > 2600) startLab();
    if (mode === 'fight' && endT > 1700 && onFightEnd) { const cb = onFightEnd; onFightEnd = null; cb(fight.result()); }
  }
}

// ---- the frame ---------------------------------------------------------------------------------------------------
let last = performance.now(), acc = 0, time = 0;
const IA = sheet.meta.anims.idle;
function frame(now) {
  const dt = Math.min(100, now - last); last = now; acc += dt;
  while (acc >= STEP) { acc -= STEP; time += STEP; tick(STEP); }
  if (fight) for (const e of fight.events.splice(0)) if (mode !== 'screen') { view.onEvent(e, fight); hud.onEvent(e, fight); }
  const pitch = rig.update(dt, time);
  stage.update(dt, time, rig.camera);
  air.update(dt, time);
  if (fight && mode !== 'screen') { view.update(fight, dt, time); hud.update(fight, dt, time); foeSprite.update(rig.camera, pitch); }
  else {                                              // behind the screens: Kit idles on her side of the board
    kitSprite.setFrame(IA.cells[Math.floor(time / IA.ms) % IA.cells.length]); kitSprite.root.position.set(-1.5, 0, 0);
    kitSprite.lift = 0; kitSprite.root.visible = true; kitSprite.pivot.scale.set(1, 1, 1);
  }
  kitSprite.update(rig.camera, pitch);
  pipe.render(stage.scene, rig.camera, rig.focusDist());
  requestAnimationFrame(frame);
}
setMode('screen');
runner.menu();
document.getElementById('loading').hidden = true;
requestAnimationFrame(frame);
