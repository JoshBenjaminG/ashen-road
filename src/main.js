/* The game: menus and the run's screens over the live stage (each act's own: src/stage/stage.js), run fights, and the Testing Grounds.
   Modes: 'screen' (a menu or run screen is up; Kit idles on the board behind it), 'fight' (a run's fight), 'lab'
   (the Testing Grounds: any opponent, endless restarts). Any overlay (the pause menu, the deck and map viewers, card
   info, Settings) pauses a fight while it's open. The run (run/run.js) owns the run's state; fights (combat/fight.js)
   own a fight's. Logic runs on a fixed 60 Hz step; drawing runs every frame. Cutscenes (src/scenes/) play over any of
   these when their trigger fires, and pause a fight while they play; the Scene Director edits them. */
import { T, buildRack, setT, RACK_ACTIONS } from './tuning.js';
import { createPipeline, RES } from './render/pipeline.js';
import { createCameraRig } from './camera.js';
import { createStage, STAGES } from './stage/stage.js';
import { buildNightRoad } from './stage/nightroad.js';
import { flame as flameStrip } from './stage/pixeltex.js';
import { createAir } from './render/particles.js';
import { createImpact } from './render/impact.js';
import { createClash } from './ui/clash.js';
import { createYouDied } from './ui/youdied.js';
import { createRewind } from './ui/rewind.js';
import { loadSheet, Sprite, SPRITE_ZOOM } from './render/sprite.js';
import { createAttackLab } from './ui/attacklab.js';
import { doorSheet } from './render/door.js';
import { tileX, tileZ } from './combat/grid.js';
import { createFightView } from './render/fightview.js';
import { createHud } from './ui/hud.js';
import { createScreens, gridFlat } from './ui/screens.js';
import { createGridMap, tileOfNode } from './render/gridmap.js';
import { chibiURL } from './render/chibi.js';
import { createCardDemo } from './ui/carddemo.js';
import { createWipe } from './ui/wipe.js';
import { createTitleFire } from './ui/titlefire.js';
import { createMenuIntro } from './ui/menuintro.js';
import { createFight } from './combat/fight.js';
import { copyEntry } from './combat/codes.js';
import { createRunner, NROWS } from './run/run.js';
import { createInput, ACTIONS } from './input.js';
import { writeLegend } from './ui/legend.js';
import { SFX, playClip, createLoop, retro } from './audio.js';
import { createMusic } from './music.js';
import { CARDS, FUSIONS, BONUS_POOL, RELICS, CARD_ICONS, RELIC_ICONS } from '../content/cards.js';
import { ENEMIES, ENCOUNTERS } from '../content/enemies.js';
import { ACTS } from '../content/acts.js';
import { EVENTS, SITES } from '../content/events.js';
import { VARIANTS } from '../content/variants.js';
import { KIT, STARTER, TRIAL_DECK, ATTRIBUTES, attrMods } from '../content/kit.js';
import { CAST, SCRIPT } from '../content/scenes.js';
import { createPlayer } from './scenes/player.js';
import { createCues } from './scenes/cues.js';
import { createDirector } from './scenes/director.js';

const STEP = 1000 / 60;
const canvas = document.getElementById('stage'), stageEl = canvas.parentElement;
const pipe = createPipeline(canvas);
new ResizeObserver(() => pipe.resize()).observe(canvas);
const stage = createStage(ACTS[0].stage), rig = createCameraRig(), air = createAir(stage.scene, stage.braziers, { ashMax: 3000 }), input = createInput(window);
/* the world around the board: each act's stage (content/acts.js), or the Testing Grounds' pick. Its weather comes with it */
function useStage(id) { const was = stage.env; stage.setEnv(id); if (stage.env !== was || !useStage.done) { air.setWeather(stage.weather); useStage.done = true; } }
useStage(ACTS[0].stage);
/* impact frames on posture breaks: a few frames of ink, then the world slows down and eases back (Tuning -> Impact frames) */
const impact = createImpact({ stageEl, canvas, camera: rig.camera, scene: stage.scene, fighters: () => [kitSprite, foeSprite].filter(Boolean) });
const rackEl = document.getElementById('rack'); buildRack(rackEl);
/* the Attack Lab (Testing Grounds only): build an attack and the enemy does it. It and Tuning share a place: one at a time */
const atkEl = document.getElementById('atklab'), labBtn = document.getElementById('labBtn'), attackLab = createAttackLab({ el: atkEl, sfx: SFX });
labBtn.addEventListener('click', () => { attackLab.toggle(); labBtn.setAttribute('aria-pressed', String(attackLab.isOpen)); if (attackLab.isOpen) rackEl.hidden = true; labBtn.blur(); });
document.getElementById('rackBtn').addEventListener('click', () => { rackEl.hidden = !rackEl.hidden; if (!rackEl.hidden && attackLab.isOpen) { attackLab.close(); labBtn.setAttribute('aria-pressed', 'false'); } });
const handEl = document.getElementById('hand'), pickEl = document.querySelector('.foe-pick'), legendEl = document.querySelector('.legend');
writeLegend(legendEl, input.controls); input.controls.onChange(() => writeLegend(legendEl, input.controls));

const sheet = await loadSheet('assets/kit');
const kitSprite = new Sprite(sheet); stage.scene.add(kitSprite.root);
const doorSprite = new Sprite(doorSheet()); stage.scene.add(doorSprite.root); doorSprite.root.visible = false;   // the treasure door, when a fight has one
/* the grid map: the board from overhead with Kit as a cute head on her tile (src/render/gridmap.js) */
const gridmap = createGridMap({ scene: stage.scene, air, palette: sheet.meta.palette }), chibi = chibiURL(sheet.meta.palette);
/* the fight's opening clash: both fighters large in a band, a strike and a freeze, then the fight (Tuning -> Fight intro) */
const clash = createClash({ stageEl, sheet, variants: VARIANTS, sfx: SFX });
const died = createYouDied({ stageEl, sfx: SFX });
const rewind = createRewind({ stageEl, canvas, sfx: SFX, clip: playClip });
const view = createFightView({ scene: stage.scene, stage, air, rig, sheet, kitSprite, input, sfx: SFX });
const hud = createHud({ stageEl, handEl, canvas, pipe, rig, icons: CARD_ICONS, sheet });
let clashWas = false;
const hudEl = stageEl.querySelector('.hud');
const wipe = createWipe(stageEl);
document.documentElement.style.setProperty('--flame', `url(${flameStrip().toDataURL()})`);   // the sconce flame, for the menu's sconces
// the main menu's scene: the night road, its burning title and its opening (once per page load)
const night = buildNightRoad(), fire = createTitleFire(), intro = createMenuIntro({ night, fire, sfx: SFX }), menuFire = createLoop('fire'), campFire = createLoop('fire'), rainLoop = createLoop('rain', 1200);   // the fires' crackle: the menu's sconces, and the campfire
let introSeen = false;
const music = createMusic();
const MENU_SCENE = new Set(['menu', 'history']);
function menuShown() {                              // after the menu is (re)drawn: the fire follows it, the opening may start
  const layer = stageEl.querySelector('.scr:not(.ovl)'), el = layer && layer.querySelector('.menu'); if (!el) return;
  el.style.setProperty('--blur', T.introBlur + 'ms');
  fire.attach(layer, el.querySelector('h1'));
  if (!introSeen && T.introOn) { introSeen = true; intro.start(el); return; }
  introSeen = true;
  if (intro.active) intro.skip();                    // redrawn mid-opening: show it finished
  if (!night.lit) night.lightAll();
  fire.level(1);
}

// Kit's portrait for the Oath: her first idle frame, four times over, hard pixels
const portrait = (() => { const f = sheet.meta.frames[sheet.meta.anims.idle.cells[0]], c = document.createElement('canvas'), k = 4;
  c.width = f.w * k; c.height = f.h * k; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(sheet.img, f.x, f.y, f.w, f.h, 0, 0, f.w * k, f.h * k); return c.toDataURL(); })();
const content = { CARDS, RELICS, EVENTS, SITES, ENEMIES, ENCOUNTERS, KIT, STARTER, BONUS_POOL, ATTRIBUTES, attrMods, CARD_ICONS, RELIC_ICONS, ACTS };
const screens = createScreens({ stageEl, content, kitPortrait: portrait, demo: createCardDemo(sheet), chibi, sound: (e, v) => retro(e, v) });
/* the map in a fight (M, or the pause menu's The road): the grid drawn small at the top. It doesn't stop the fight */
const peekEl = document.createElement('div'); peekEl.className = 'gpeek'; peekEl.hidden = true; stageEl.append(peekEl);
function peek(on) {
  const v = on && runner.run && runner.view(); peekEl.hidden = !(v && v.map);
  if (!peekEl.hidden) peekEl.innerHTML = `<div class="pk"><span>The road</span><span>${v.act + 1} / ${v.acts}</span></div>${gridFlat(v.map, chibi)}`;
}

// ---- enemies and their looks ---------------------------------------------------------------------------------------
const sprites = {};
const foeSpriteFor = id => sprites[id] || (sprites[id] = new Sprite(sheet, { flip: true, swap: VARIANTS[id].swap, scale: VARIANTS[id].scale }));
let wasCamp = false;                                // were we at a campfire last frame (its torch catches once, on arrival)
let fight = null, foeSprite = null, mode = 'screen', onFightEnd = null, endT = 0, labDeck = null, fightFoe = null;
window.__hd = { T, rig, pipe, kitSprite, screens, input, wipe, night, intro, fire, music, stage, air, impact, clash, died, rewind, gridmap };
window.__hd.menuFire = menuFire; window.__hd.campFire = campFire; window.__hd.rainLoop = rainLoop; window.__hd.hud = hud;

function setMode(m) {
  if (m !== mode) { impact.stop(); clash.skip(); died.stop(); rewind.stop(); rig.release(1); }  // an impact frame, an opening clash or YOU DIED belongs to its fight
  mode = m;
  const inFight = m === 'fight' || m === 'lab';
  hudEl.hidden = !inFight; handEl.hidden = true; pickEl.hidden = m !== 'lab';   // the hand row under the stage is gone: the card shows over Kit's head
  if (inFight) { screens.hide(); gridmap.leave(); rig.top(false, true); } else view.reset();
  peek(false);
  rig.screen(!inFight);
  if (foeSprite) foeSprite.root.visible = inFight;
}
function beginFight(enemyId, opts, onEnd) {
  view.reset(); rewind.reset(); rig.release(1);       // a new fight starts at the usual framing (a fall may have left the camera close)
  if (foeSprite) stage.scene.remove(foeSprite.root);
  foeSprite = foeSpriteFor(enemyId); stage.scene.add(foeSprite.root); foeSprite.root.visible = true;
  view.setFoe(foeSprite, VARIANTS[enemyId]); hud.setFoeScale(VARIANTS[enemyId].scale || 1);
  fight = createFight({ cards: CARDS, fusions: FUSIONS, enemyDef: ENEMIES[enemyId], ...opts });
  onFightEnd = onEnd; endT = 0; fightFoe = enemyId; window.__hd.fight = fight; window.__hd.foeSprite = foeSprite;
  view.place(fight);                                 // both on their starting tiles from the first frame
  if (fight.door) setTimeout(() => retro('treasure_door_appears'), 350);   // a treasure door stands on Kit's side
}
/* the pixel wipe: between floors, into fights and out of them. The swap happens with the screen covered */
const goes = (fn, on) => (on && T.wipeMs > 0 ? (retro('screen_wipe', .7), wipe.run(fn, T.wipeMs)) : fn());

// ---- cutscenes: the player over the stage, and the cues that start it ------------------------------------------------
const player = createPlayer({ stageEl, sheet, variants: VARIANTS, sfx: SFX });
let runner = null, director = null;
const cues = createCues({ player, CAST, SCRIPT,
  ctx: () => ({ runId: runner && runner.run && runner.run.id, asc: runner && runner.run ? runner.run.asc || 0 : 0, runsFinished: runner ? runner.history().length : 0 }),
  onStart: () => { if (fight && inFight()) { fight.release('guard'); fight.release('focus'); } } });
window.__hd.scenes = { player, cues };

// ---- the run -------------------------------------------------------------------------------------------------------
let labBack = null;
/* which map new runs and acts get: the grid (the board from overhead) or the old branching road. The Testing Grounds'
   Map picker sets it; a map already made keeps its own */
let mapStyle = 'grid'; try { const k = localStorage.getItem('ashenHD.mapStyle'); if (k === 'grid' || k === 'road') mapStyle = k; } catch (e) {}
/* the grid map on screen: the camera rises overhead and Kit becomes the head on her tile; picking a tile hops the head
   there first. snap: at once, with no puff (under the wipe, or coming from the menu). Any other screen: back to the usual view */
function gridFor(name, p, snap) {
  if (name === 'map' && p.view && p.view.mapStyle === 'grid') {
    const here = p.view.map.flat().find(n => n.state === 'here');
    rig.top(true, snap); gridmap.enter(tileOfNode(here), snap, kitSprite.root.position);
  } else { if (gridmap.active) gridmap.leave(); rig.top(false, true); }
}
function gridProps(p) {
  if (!(p.view && p.view.mapStyle === 'grid')) return p;
  const go = p.onEnter;
  return { ...p, onEnter: id => { const n = p.view.map.flat().find(x => x.id === id); if (!n || n.state !== 'current') return;
    if (!gridmap.active) return go(id);
    if (gridmap.hop(tileOfNode(n), () => go(id))) stageEl.querySelector(`.scr .gnode[data-id="${id}"]`)?.classList.add('to'); } };   // the head lands there; a second pick in the air does nothing
}
runner = createRunner({
  content,
  cue: (on, arg, then) => cues.cue(on, arg, then),
  mapStyle: () => mapStyle,
  ui: {
    show(name, p) {
      const cur = screens.current, leaving = mode !== 'screen' || (cur === 'map' && name !== 'map') || (cur === 'menu' && name === 'oath')
        || (MENU_SCENE.has(name) && cur && !MENU_SCENE.has(cur));               // into the night road from a run's screen
      const snap = leaving || mode !== 'screen' || !cur || MENU_SCENE.has(cur);
      if (name === 'map') p = gridProps(p);
      goes(() => { setMode('screen'); screens.show(name, p); if (name === 'menu') menuShown(); gridFor(name, p, snap); }, leaving);
    },
    lab(back) { labBack = back; goes(() => startLab(), true); },
    overlay(name, p) { screens.push(name, p); },
    close() { screens.pop(); },
    settings: () => openSettings(),
  },
  startFight(o, onEnd) {
    goes(() => { setMode('fight'); useStage(o.stage || ACTS[0].stage);
      beginFight(o.enemyId, { deck: o.deck, mods: o.mods, hp: o.hp, maxHp: o.maxHp, flaskCap: o.flaskCap, flaskNow: o.flaskNow, door: o.door,
        enemyHpMult: o.enemyHpMult, enemyDmgMult: o.enemyDmgMult }, out => onEnd(out));
      if (T.clashOn) clash.play(o.enemyId, { stage: o.stage || ACTS[0].stage });
      cues.fightStart(o.enemyId); }, true);
  },
});
window.__hd.runner = runner;

// ---- the Testing Grounds -------------------------------------------------------------------------------------------
const ORDER = ['conscript', 'gravepicker', 'keybearer', 'sapper', 'lancer', 'captain', 'revenant'];
const foeSel = document.getElementById('foeSel');
foeSel.innerHTML = ORDER.map(id => `<option value="${id}">${ENEMIES[id].tier === 'boss' ? 'Boss: ' : ENEMIES[id].tier === 'elite' ? 'Elite: ' : ''}${ENEMIES[id].name}</option>`).join('');
/* the opponent: a regular enemy to start with (the boss was the default until Dec 2026: a browser that still has it
   saved from then starts over, once). The picker remembers what you choose */
let labFoe = 'conscript';
try { if (!localStorage.getItem('ashenHD.foe.v2')) { localStorage.removeItem('ashenHD.foe'); localStorage.setItem('ashenHD.foe.v2', '1'); }
  const k = localStorage.getItem('ashenHD.foe'); if (ENEMIES[k]) labFoe = k; } catch (e) {}
foeSel.value = labFoe;
foeSel.addEventListener('change', () => { labFoe = foeSel.value; try { localStorage.setItem('ashenHD.foe', labFoe); } catch (e) {} foeSel.blur(); if (mode === 'lab') startLab(); });
const stageSel = document.getElementById('stageSel');
stageSel.innerHTML = Object.entries(STAGES).map(([k, s]) => `<option value="${k}">${s.name}</option>`).join('');
let labStage = ACTS[0].stage; try { const k = localStorage.getItem('ashenHD.stage'); if (STAGES[k]) labStage = k; } catch (e) {}
stageSel.value = labStage;
stageSel.addEventListener('change', () => { labStage = stageSel.value; try { localStorage.setItem('ashenHD.stage', labStage); } catch (e) {} stageSel.blur(); if (mode === 'lab') useStage(labStage); });
window.__hd.setStage = id => { stageSel.value = id; stageSel.dispatchEvent(new Event('change')); };
const mapSel = document.getElementById('mapSel'); mapSel.value = mapStyle;
mapSel.addEventListener('change', () => { mapStyle = mapSel.value === 'road' ? 'road' : 'grid'; try { localStorage.setItem('ashenHD.mapStyle', mapStyle); } catch (e) {} mapSel.blur(); });
window.__hd.setMapStyle = k => { mapSel.value = k; mapSel.dispatchEvent(new Event('change')); };
function startLab() {
  setMode('lab'); useStage(labStage); labDeck = TRIAL_DECK.map(e => copyEntry(e, CARDS));
  beginFight(labFoe, { deck: labDeck, mods: { ...attrMods(KIT.attrs), ...KIT.perk.mods }, hp: KIT.maxHp, maxHp: KIT.maxHp, flaskCap: KIT.flasks, door: !!T.doorLab || Math.random() < T.doorChance }, null);
  if (T.clashOn && T.clashLab) clash.play(labFoe, { stage: labStage });
}
function leaveLab() { const b = labBack; labBack = null; goes(() => (b ? b() : runner.menu()), true); }
window.__hd.setFoe = id => { foeSel.value = id; foeSel.dispatchEvent(new Event('change')); };
window.__hd.lab = () => startLab();

// ---- overlays: viewers, card info, Settings and the pause menu --------------------------------------------------------
const inFight = () => mode === 'fight' || mode === 'lab';
function openDeck() {
  const deck = mode === 'lab' ? labDeck : runner.run && runner.run.deck; if (!deck) return;
  if (screens.overlay === 'deck') return screens.pop();
  screens.push('deck', { deck, title: mode === 'lab' ? 'The trial deck' : 'Your deck' });
}
function openMap() {
  const v = runner.run && runner.view(); if (!v || !v.map) return;
  if (inFight() && v.mapStyle === 'grid') { while (screens.overlay) screens.pop(); return peek(peekEl.hidden); }   // the peek: the fight goes on
  if (screens.overlay === 'mapView') return screens.pop();
  screens.push('mapView', { view: v, floor: v.floor });
}
// ---- full screen: the stage and the hand alone, on black (Alt+Enter, the Full screen button, or Settings) -------------
const wrapEl = document.querySelector('main.wrap'), fsBtn = document.getElementById('fsBtn');
const fullscreen = {
  on: () => document.fullscreenElement === wrapEl,
  async toggle() {                                    // resolves false if the browser (or a frame around the page) refuses
    try { if (this.on()) await document.exitFullscreen(); else await wrapEl.requestFullscreen({ navigationUI: 'hide' }); return true; }
    catch (e) { return false; }
  },
};
document.addEventListener('fullscreenchange', () => {
  fsBtn.textContent = fullscreen.on() ? 'Exit full screen' : 'Full screen';
  // showing the game to someone: full screen on the main menu plays the opening from the top, with the panels closed
  if (fullscreen.on() && T.introFullscreen && mode === 'screen' && screens.current === 'menu') {
    rackEl.hidden = true; if (director) director.toggle(false); player.stop();
    RACK_ACTIONS.replayIntro();
  }
});
fsBtn.addEventListener('click', () => { fsBtn.blur(); return fullscreen.toggle().then(ok => { if (!ok) { fsBtn.textContent = 'Full screen: not allowed here'; fsBtn.title = 'Open the game in its own browser tab to use full screen.'; } }); });
window.addEventListener('keydown', e => {             // Alt+Enter, before the game sees the Enter
  if (e.altKey && (e.code === 'Enter' || e.code === 'NumpadEnter')) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) fullscreen.toggle(); }
}, true);
window.__hd.fullscreen = fullscreen;
// mute: the Mute button by Tuning turns all sound off and on (the same switch as Sound in Settings)
const muteBtn = document.getElementById('muteBtn');
const showMute = () => { muteBtn.textContent = T.sound ? 'Mute' : 'Unmute'; muteBtn.setAttribute('aria-pressed', String(!T.sound)); };
muteBtn.addEventListener('click', () => { setT('sound', T.sound ? 0 : 1); showMute(); muteBtn.blur(); });
showMute();
function openSettings() {
  const opt = { sound: T.sound, volume: T.volume, music: T.music, rumble: T.rumble };
  screens.push('settings', { controls: input.controls, actions: ACTIONS.filter(a => a.id !== 'dodge' || T.dodgeOn), opt, fullscreen, setOpt(k, v) { setT(k, v); opt[k] = v; if (k === 'sound') showMute(); if (k !== 'rumble') SFX.ui?.(); } });
}
function selectedCard() { if (!fight) return null; return fight.draft.open ? fight.draft.hand[fight.draft.cur] : fight.hand[fight.sel]; }
function openPause() {
  if (!inFight() || screens.overlay) return;
  fight.release('guard'); fight.release('focus');
  const lab = mode === 'lab', items = [{ label: 'Resume', on: () => screens.pop() }];
  if (!lab) items.push({ label: 'The road', hint: 'M', on: openMap });
  items.push({ label: 'Settings', on: openSettings });
  if (lab) items.push({ label: 'Restart the fight', hint: 'R', on: () => { screens.pop(); startLab(); } }, { label: 'Leave the Testing Grounds', on: () => { screens.pop(); leaveLab(); } });
  else items.push({ label: 'Abandon the run', danger: true, on: () => screens.push('choices', { title: 'Abandon the run?', text: 'It goes in your history as abandoned. This can\'t be undone.',
    items: [{ label: 'Keep going', on: () => screens.pop() }, { label: 'Abandon the run', danger: true, on: () => { screens.pop(); screens.pop(); fight = null; runner.abandon(); } }] }) });
  screens.push('choices', { title: 'Paused', items });
}
screens.setHooks({
  deck: openDeck, map: openMap,
  relics: id => { const v = runner.view(); if (v) screens.push('relics', { relics: v.relics, focus: id }); },
  level: () => { const v = runner.view(); if (v) screens.push('attune', { attributes: ATTRIBUTES, attrs: v.attrs, points: v.points, level: v.level, readOnly: true }); },
});

// ---- input -------------------------------------------------------------------------------------------------------
function press(a) {                                   // a fight action (from the bindings, or the hand and draft buttons)
  if (!fight || !inFight() || screens.overlay || wipe.covering) return;
  if (a.startsWith('__cur')) { fight.draft.cur = +a.slice(5); return; }
  if (a.startsWith('__info')) { const cp = fight.hand[+a.slice(6)]; if (cp) screens.openInfo(cp); return; }
  if (a.startsWith('__dinfo')) { const cp = fight.draft.hand[+a.slice(7)]; if (cp) screens.openInfo(cp); return; }
  if (fight.draft.open) {                             // the draft: down moves onto the Fight button, up back to the cards
    if (a === 'down') return hud.draftGo(true);
    if (a === 'up') return hud.draftGo(false);
    if (hud.draftGoFocused) {
      if (a === 'pick' || a === 'use' || a === 'flask') { hud.draftGo(false); fight.press('go'); return; }
      if (a === 'left' || a === 'right' || a === 'prev' || a === 'next') { hud.draftGo(false); return; }   // back to the card you were on
      hud.draftGo(false);
    }
  }
  fight.press(a);
}
hud.setPress(press);
/* the rack's Replay the opening: the menu's opening again, with its music, to try the timings */
/* dev: jump to the start of an act, from anywhere (Tuning -> Acts) */
for (const k of [0, 1, 2]) RACK_ACTIONS['jumpAct' + (k + 1)] = () => { while (screens.overlay) screens.pop(); if (intro.active) intro.skip(); player.stop(); runner.devJump(k); };
/* the rack's Try it: an impact frame now, on the enemy in a fight (or the middle of the screen) */
/* the rack's Try it for the opening clash: play it again over the fight going on */
RACK_ACTIONS.testClash = () => { if (fight && inFight()) clash.play(fightFoe || labFoe, { stage: stage.env }); };
RACK_ACTIONS.testYouDied = () => died.play();
/* the camera at a posture break and the enemy's final blow (Tuning -> Impact frames): close in on whoever, hold, pull back */
const breakZoom = p => rig.zoom(p.clone().setY(.45), T.breakZoom, T.breakZoomIn, T.breakZoomHold, T.breakZoomOut);
const koZoom = p => rig.zoom(p.clone().setY(.45), T.koZoom, T.koZoomIn, T.koZoomHold, T.koZoomOut);
RACK_ACTIONS.testImpact = () => { if (fight && inFight() && foeSprite) { impact.fire(foeSprite.root.position); breakZoom(foeSprite.root.position); } else impact.fire(null); };
const koImpact = () => ({ ms: T.koImpactMs, flickMs: T.koFlickMs, slow: T.koSlow, slowMs: T.koSlowMs, rampMs: T.koRampMs });   // a final blow's impact
/* Kit's fall: a long impact on her, time nearly stopped, and the camera closing in on her until the rewind starts */
const fallImpact = () => { impact.fire(kitSprite.root.position, { ms: T.fallImpactMs, flickMs: T.fallFlickMs, slow: T.fallSlow, slowMs: T.fallSlowMs, rampMs: T.fallRampMs });
  if (T.fallZoom > 0) rig.zoom(kitSprite.root.position.clone().setY(.45), T.fallZoom, T.fallZoomMs, Infinity, T.fallZoomOut); };
RACK_ACTIONS.testFallImpact = () => { if (!(fight && inFight())) return; fallImpact(); setTimeout(() => rig.release(T.fallZoomOut), 3500); };
RACK_ACTIONS.testKoImpact = () => { if (fight && inFight() && foeSprite) { impact.fire(foeSprite.root.position, koImpact()); koZoom(foeSprite.root.position); } else impact.fire(null, koImpact()); };
RACK_ACTIONS.replayIntro = () => {
  if (mode !== 'screen' || screens.current !== 'menu') return;
  while (screens.overlay) screens.pop();
  const el = stageEl.querySelector('.scr:not(.ovl) .menu'); if (!el) return;
  music.cut(); fire.level(0); intro.start(el);
};
// a click on the game skips the opening (clicks on the tuning rack don't: you may be timing it)
window.addEventListener('pointerdown', e => { if (intro.active && stageEl.contains(e.target)) { e.preventDefault(); e.stopPropagation(); intro.skip(); } }, true);
function system(a) {                                  // keys that work everywhere
  if (a === 'rack') { rackEl.hidden = !rackEl.hidden; return true; }
  if (a === 'push') { rig.push(kitSprite.root.position.clone().setY(.45)); return true; }
  return false;
}
function menuInput(a) {                               // a screen or an overlay is on top
  if (system(a)) return;
  if (a === 'deck') return openDeck();
  if (a === 'map') return openMap();
  if (a === 'pause') { if (inFight() && screens.overlay) screens.input('back'); return; }
  screens.input(a);
}
function fightSys(a) {                                // the fight is on top
  if (system(a)) return;
  if (a === 'esc' || (a === 'pause' && !fight.draft.open)) return openPause();
  if (a === 'deck') return openDeck();
  if (a === 'map') return openMap();
  if (a === 'info') { const cp = selectedCard(); if (cp) screens.openInfo(cp); return; }
  if (a === 'win') return fight.devEnd(true);
  if (a === 'restart' && mode === 'lab') return startLab();
}

function tick(dt) {
  const inp = input.poll();
  if (wipe.covering) return;                          // the screen is going dark: nothing lands until the swap
  if (intro.active) { if (inp.menu.length) intro.skip(); return; }   // any button skips the opening, and goes no further
  if (clash.active) {                                // the opening clash: the fight waits; confirm or Esc skips it
    for (const a of inp.menu) if (a === 'confirm' || a === 'esc' || a === 'back' || a === 'pause') clash.skip();
    if (fight && inFight()) for (const a of inp.released) fight.release(a);
    return;
  }
  if (cues.busy || player.takeClosed()) {            // a cutscene: confirm moves it on, Esc skips it; the fight waits
    for (const a of inp.menu) player.input(a);
    if (fight && inFight()) for (const a of inp.released) fight.release(a);
    return;
  }
  // the map: the sticks pan it (left or right stick, sideways); the d-pad picks the node
  const onMap = screens.overlay === 'mapView' || (!screens.overlay && screens.current === 'map');
  input.opts.stickNav = !onMap;
  if (onMap) { const [lx, , rx] = inp.axes, x = Math.abs(lx) > T.deadzone ? lx : Math.abs(rx) > T.deadzone ? rx : 0; if (x) screens.panMap(x, dt); }
  if (mode === 'screen' || screens.overlay) {
    for (const a of inp.menu) menuInput(a);
    if (fight && inFight()) for (const a of inp.released) fight.release(a);
    return;
  }
  if (!fight) return;
  for (const a of inp.sys) fightSys(a);
  if (screens.overlay) return;
  for (const a of (fight.draft.open ? inp.draft : inp.pressed)) { if (a === 'info') fightSys('info'); else press(a); }   // the draft is a menu: fixed buttons, not the bindings
  for (const a of inp.released) fight.release(a);
  fight.update(dt, fight.draft.open ? [] : inp.dirPressed, fight.draft.open ? null : inp.held);
  if (fight.over) {
    endT += dt;
    const fell = !fight.result().won, wait = n => (fell ? Math.max(n, died.hold + rewind.len) : n);   // a fall waits for YOU DIED and the rewind
    if (fell && endT > died.hold && !rewind.started) { died.stop(); rewind.play(); rig.release(T.fallZoomOut); }   // the camera pulls back out for the rewind
    if (mode === 'lab' && endT > wait(2600)) { died.stop(); startLab(); }
    if (mode === 'fight' && endT > wait(1700) && onFightEnd) { const cb = onFightEnd; onFightEnd = null; cb(fight.result()); }
  }
}

// ---- the frame ---------------------------------------------------------------------------------------------------
let last = performance.now(), acc = 0, time = 0, held = 0, menuCued = false;
window.__hd.advance = ms => { held += ms; };
const IA = sheet.meta.anims.idle;
function frame(now) {
  // a frame's timestamp can be a little before the clock read at start-up: never a negative step. timeScale: testing only
  // testing: with timeScale 0 the game holds still, and __hd.advance(ms) moves it on by exactly that much
  let dt = Math.max(0, Math.min(100, now - last)) * (window.__hd.timeScale ?? 1); last = Math.max(last, now);
  if (window.__hd.timeScale === 0) { dt = Math.min(100, held); held -= dt; }
  const ws = impact.scale;                           // the world's speed: below 1 just after an impact frame
  acc += dt * ws; impact.update(dt);
  clash.update(wipe.covering ? 0 : dt); died.update(dt); rewind.update(dt);              // it waits for the wipe to clear
  if (clash.shake) rig.hold(clash.shake);            // and shakes the camera from its contact to its end
  cues.pump(!wipe.covering && !intro.active && !clash.active);         // a queued cutscene starts once the screen is clear
  if (mode === 'screen' && runner.run) useStage((ACTS[runner.run.act || 0] || ACTS[0]).stage);   // the run's screens stand on its act's stage
  while (acc >= STEP) { acc -= STEP; time += STEP; tick(STEP); }
  player.update(dt);
  if (clash.active) clashWas = true; else if (clashWas) { clashWas = false; hud.holdDraft(T.drawAfterClash); }   // the clash's hit stands alone, then the cards are dealt
  const live = fight && inFight(), paused = live && (!!screens.overlay || player.active || clash.active);
  if (fight) for (const e of fight.events.splice(0)) if (live) { view.onEvent(e, fight);
    if (!(T.youDiedOn && e.k === 'banner' && e.text === 'Fallen')) hud.onEvent(e, fight);   // YOU DIED takes the place of the small Fallen
    if (e.k === 'fallen' && T.youDiedOn) died.play();
    if (e.k === 'phase2' && mode === 'fight') cues.cue('phase2', fightFoe);
    if (e.k === 'break' && foeSprite) { if (T.impactBreak) impact.fire(foeSprite.root.position); breakZoom(foeSprite.root.position); }
    if (e.k === 'pbreak') { if (T.impactPBreak) impact.fire(kitSprite.root.position); breakZoom(kitSprite.root.position); }
    // the final blow, either way: a longer impact and a deeper slow-down (Tuning -> Impact frames, the ko rows)
    if (e.k === 'ko' && foeSprite) { if (T.impactKO) impact.fire(foeSprite.root.position, koImpact()); koZoom(foeSprite.root.position); }
    if (e.k === 'fallen' && T.impactFall) fallImpact(); }
  if (mode === 'fight') cues.fightTick(fight, fightFoe);
  // the menu trigger: once the main menu is up and its opening done (again each time you come back to it)
  if (mode === 'screen' && screens.current === 'menu' && !intro.active && !screens.overlay) { if (!menuCued) { menuCued = true; cues.cue('menu'); } }
  else if (screens.current !== 'menu') menuCued = false;
  const onNight = mode === 'screen' && (MENU_SCENE.has(screens.current) || !screens.current);
  const opening = intro.active; intro.update(dt); fire.update(dt);
  if ((muteBtn.textContent === 'Mute') !== !!T.sound) showMute();   // the rack's Sound switch, too
  // the menu's song, on the night road only. In the opening it starts musicLead ms before the title's snap (from
  // musicFrom s into the song) and fades in over that lead, reaching full volume on the snap. Skip the opening and it starts where
  // it would be at the snap. Coming back to the menu later, it fades in.
  if (!onNight) music.stop();
  else if (intro.active) {                          // it rises from silence over the lead, and is at full volume on the snap
    const at = intro.lockAt - T.musicLead;
    if (intro.time >= at) music.play('menu', { from: T.musicFrom + Math.max(0, -at) / 1000, fadeMs: Math.max(1, intro.lockAt - intro.time) });
  }
  else music.play('menu', opening ? { now: true, from: T.musicFrom + T.musicLead / 1000 } : { from: T.musicFrom });
  music.duck(onNight && screens.overlay === 'settings' ? T.settingsDuck : 1);   // Settings over the menu: the music sinks to half
  music.update(dt);
  // the fires crackling on the menu: from the first sconce, louder from the second, fading whenever you leave the menu
  menuFire.set(onNight && intro.lit >= 1 ? (intro.lit >= 2 ? T.fireRise : 1) : 0); menuFire.update(dt, T.fireVol);
  // the campfire: the torch catches as you arrive, then it crackles for as long as you're there
  const rr = runner.run, here = rr && !rr.choosing && rr.map && rr.map.rows.flat().find(n => n.id === rr.node);
  const atCamp = mode === 'screen' && !!here && here.type === 'camp';
  if (atCamp && !wasCamp) SFX.ignite?.(); wasCamp = atCamp;
  campFire.set(atCamp ? 1 : 0); campFire.update(dt, T.campFireVol);
  // rain: while a rainy stage is on screen (its fights, its run screens, the Testing Grounds), not on the night menu
  rainLoop.set(!onNight && stage.weather && stage.weather.kind === 'rain' ? 1 : 0); rainLoop.update(dt, T.rainVol);
  if (onNight) {                                      // the menu: the night road, with its own camera
    night.update(dt, time);
    pipe.render(night.scene, night.camera, night.focusDist(), { dof: T.menuDof, dofRange: T.menuDofRange }); fpsTick(now);
    wipe.update(dt); requestAnimationFrame(frame); return;
  }
  const pitch = rig.update(dt, time);
  // a camera zoom (breaks, final blows, Kit's fall) draws the sprites bigger too: smoothly, or in whole pixels (zoomPixelSnap)
  SPRITE_ZOOM.k = T.zoomPixelSnap ? Math.max(1, Math.round(rig.zoomScale * RES.s) / RES.s) : Math.max(1, rig.zoomScale);
  const fs = fight && inFight() ? fight.timeScale : 1;   // Focus charging: the fight's time slows to a stop
  const wdt = dt * ws * fs;                          // the world's step: slowed after an impact frame or by Focus; the camera and screens keep real time
  stage.update(wdt, time, rig.camera);
  air.update(wdt, time);
  if (live && mode === 'lab') attackLab.update(fight, dt);   // the Attack Lab: the enemy's own attacks off or on, and the ones built there
  if (live) { if (clash.active) view.place(fight);    // the opening clash: the fight waits, but the two stand where they start
    if (!paused) { view.update(fight, wdt, time); hud.update(fight, wdt, time);
      if (rewind.active) rewind.apply(kitSprite, foeSprite); else if (!fight.over) rewind.record(kitSprite, foeSprite, wdt); }   // the last moments, kept for a fall
    foeSprite.update(rig.camera, pitch);
    const dr = fight.door; doorSprite.root.visible = !!dr && dr.hp > 0;
    if (doorSprite.root.visible) { doorSprite.setFrame(dr.hp >= dr.max ? 0 : 1); doorSprite.root.position.set(tileX(dr.c), 0, tileZ(dr.r)); doorSprite.update(rig.camera, pitch); } }
  else {                                              // behind the screens: Kit idles on her side of the board
    doorSprite.root.visible = false;
    kitSprite.setFrame(IA.cells[Math.floor(time / IA.ms) % IA.cells.length]); kitSprite.root.position.set(-1.5, 0, 0);
    const ks = gridmap.active ? gridmap.kitScale : 1;   // on the grid map she's the head instead
    kitSprite.lift = 0; kitSprite.root.visible = ks > 0; kitSprite.pivot.scale.set(ks, ks, 1);
  }
  kitSprite.update(rig.camera, pitch);
  if (gridmap.active) { rig.camera.updateMatrixWorld(); gridmap.update(dt, time, rig.camera);
    if (mode === 'screen' && screens.current === 'map') gridmap.layout(stageEl.querySelector('.scr:not(.ovl)'), canvas, rig.camera, rig.topAmount); }
  impact.paint();                                    // in an impact frame: the fighters as silhouettes (after their own updates)
  pipe.render(stage.scene, rig.camera, rig.focusDist(), fs < 1 ? { ...stage.post, satMul: 1 - T.focusGrey * (1 - fs) } : stage.post);   // colour drains as time slows
  fpsTick(now);
  wipe.update(dt);
  requestAnimationFrame(frame);
}
// Tuning's showFps: frames per second and frame time (averaged), and the render scale, in the stage's corner
const fpsEl = document.createElement('div'); fpsEl.className = 'fps'; fpsEl.hidden = true; stageEl.append(fpsEl);
let fpsLast = 0, fpsMs = 16.7, fpsShown = 0;
function fpsTick(now) {
  const d = fpsLast ? now - fpsLast : 16.7; fpsLast = now; fpsMs += (Math.min(250, d) - fpsMs) * .05;
  fpsEl.hidden = !T.showFps; if (!T.showFps || now - fpsShown < 250) return; fpsShown = now;
  fpsEl.textContent = `${Math.round(1000 / fpsMs)} fps · ${fpsMs.toFixed(1)} ms · ${RES.s}×`;
}
// the Cardbase: the Cards button by Full screen opens every card in the game (again to close); it pauses a fight like any overlay
const cardsBtn = document.getElementById('cardsBtn');
cardsBtn.addEventListener('click', () => { cardsBtn.blur();
  if (screens.overlay === 'cardbase' || screens.overlay === 'cardInfo') { while (screens.overlay === 'cardInfo' || screens.overlay === 'cardbase') screens.pop(); return; }
  screens.push('cardbase', { onBack: () => screens.pop() }); });
// the Scene Director: the Scenes button by Tuning
director = createDirector({ el: document.getElementById('director'), btn: document.getElementById('sceneBtn'), cues, player,
  known: { enemies: Object.keys(ENEMIES), events: Object.keys(EVENTS), sfx: Object.keys(SFX), floors: NROWS, acts: ACTS.length, enemyNames: Object.fromEntries(Object.entries(ENEMIES).map(([k, e]) => [k, e.name])),
    eventNames: Object.fromEntries(Object.entries(EVENTS).map(([k, e]) => [k, e.title])), looks: ['kit', ...Object.keys(VARIANTS), 'shadow'], poses: Object.keys(sheet.meta.anims) } });
setMode('screen');
runner.menu();
document.getElementById('loading').hidden = true;
requestAnimationFrame(frame);
