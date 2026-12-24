import { T, buildRack, setT, refreshRack, RACK_ACTIONS } from './tuning.js';
import { createTuneIde } from './ui/tuneide.js';
import { createPipeline, RES } from './render/pipeline.js';
import { createCameraRig } from './camera.js';
import { createStage, STAGES } from './stage/stage.js';
import { buildNightRoad } from './stage/nightroad.js';
import { flame as flameStrip } from './stage/pixeltex.js';
import { createAir } from './render/particles.js';
import { createImpact } from './render/impact.js';
import { createClash } from './ui/clash.js';
import { createCutin } from './ui/cutin.js';
import { createCardLab } from './ui/cardlab.js';
import { createYouDied } from './ui/youdied.js';
import { createRewind } from './ui/rewind.js';
import { loadSheet, Sprite, SPRITE_ZOOM } from './render/sprite.js';
import { createAttackLab } from './ui/attacklab.js';
import { doorSheet } from './render/door.js';
import { tileX, tileZ, VIEW } from './combat/grid.js';
import { createFightView } from './render/fightview.js';
import { createPtView, loadPtArt } from './render/ptview.js';
import { createHud } from './ui/hud.js';
import { createScreens, gridFlat } from './ui/screens.js';
import { createGridMap, tileOfNode } from './render/gridmap.js';
import { createHero, heroPortrait } from './render/hero.js';
import { chibiURL } from './render/chibi.js';
import { createCardDemo } from './ui/carddemo.js';
import { createWipe } from './ui/wipe.js';
import { createTitleFire } from './ui/titlefire.js';
import { createMenuIntro } from './ui/menuintro.js';
import { createFight } from './combat/fight.js';
import { copy, copyEntry } from './combat/codes.js';
import { createRunner, NROWS } from './run/run.js';
import { createAchievements } from './run/achievements.js';
import { createAchToast } from './ui/achtoast.js';
import { createInput, ACTIONS } from './input.js';
import { writeLegend } from './ui/legend.js';
import { SFX, playClip, createLoop, retro } from './audio.js';
import { createMusic, TRACKS } from './music.js';
import { CARDS, FUSIONS, BONUS_POOL, RELICS, CARD_ICONS, RELIC_ICONS } from '../content/cards.js';
import { ENEMIES, ENCOUNTERS } from '../content/enemies.js';
import { ACTS } from '../content/acts.js';
import { EVENTS, SITES } from '../content/events.js';
import { VARIANTS } from '../content/variants.js';
import { HEROES } from '../content/heroes.js';
import { KIT, STARTER, PT_STARTER, PT_KITS, PT_BASIC, PT_FIRE, PT_NEEDS_FIRE, PT_MULTI, TRIAL_DECK, ATTRIBUTES, attrMods } from '../content/kit.js';
import { CAST, SCRIPT } from '../content/scenes.js';
import { MINIGAMES } from '../content/minigames.js';
import { pupSheet, cannonSheet } from './render/minigame.js';
import { createPlayer } from './scenes/player.js';
import { createCues } from './scenes/cues.js';
import { createDirector } from './scenes/director.js';

const STEP = 1000 / 60;
const canvas = document.getElementById('stage'), stageEl = canvas.parentElement;
const pipe = createPipeline(canvas);
new ResizeObserver(() => pipe.resize()).observe(canvas);
const stage = createStage(ACTS[0].stage), rig = createCameraRig(), air = createAir(stage.scene, stage.braziers, { ashMax: 3000 }), input = createInput(window);
function useStage(id) { const was = stage.env; stage.setEnv(id); if (stage.env !== was || !useStage.done) { air.setWeather(stage.weather); useStage.done = true; } }
useStage(ACTS[0].stage);
const impact = createImpact({ stageEl, canvas, camera: rig.camera, scene: stage.scene, fighters: () => [kitSprite, foeSprite, foe2Sprite].filter(Boolean) });
const rackEl = document.getElementById('rack'); buildRack(rackEl);
const atkEl = document.getElementById('atklab'), labBtn = document.getElementById('labBtn'), attackLab = createAttackLab({ el: atkEl, sfx: SFX });
labBtn.addEventListener('click', () => { attackLab.toggle(); labBtn.setAttribute('aria-pressed', String(attackLab.isOpen)); if (attackLab.isOpen) { rackEl.hidden = true; closeCardLab(); } labBtn.blur(); });
const clabBtn = document.getElementById('clabBtn');
const cardLab = createCardLab({ el: document.getElementById('cardlab'), cards: () => Object.values(CARDS).filter(c => !T.pt02 || c.pt), icons: CARD_ICONS, critAt: () => T.emberCritAt,
  onGive: (id, up) => {
    if (!fight || mode !== 'lab' || fight.over) return 'Start the Testing Grounds first.';
    const c = CARDS[id]; if (!c) return '';
    const k = fight.hand.indexOf(null), slot = k >= 0 ? k : fight.sel;
    fight.hand[slot] = copy(id, CARDS, { up: up && !!c.up });
    return `${c.n}${up && c.up ? '+' : ''} is in slot ${slot + 1}.`;
  },
  onHp: share => { if (fight && mode === 'lab' && !fight.over) fight.P.hp = Math.max(1, Math.round(fight.P.max * share)); } });
function closeCardLab() { cardLab.close(); clabBtn.setAttribute('aria-pressed', 'false'); }
clabBtn.addEventListener('click', () => { cardLab.toggle(); clabBtn.setAttribute('aria-pressed', String(cardLab.isOpen)); if (cardLab.isOpen) { rackEl.hidden = true; attackLab.close(); labBtn.setAttribute('aria-pressed', 'false'); } clabBtn.blur(); });
document.getElementById('rackBtn').addEventListener('click', () => { rackEl.hidden = !rackEl.hidden; if (!rackEl.hidden) closeCardLab(); if (!rackEl.hidden && attackLab.isOpen) { attackLab.close(); labBtn.setAttribute('aria-pressed', 'false'); } });
const handEl = document.getElementById('hand'), pickEl = document.querySelector('.foe-pick'), legendEl = document.querySelector('.legend');
writeLegend(legendEl, input.controls); input.controls.onChange(() => writeLegend(legendEl, input.controls));

const baseSheet = await loadSheet('assets/foe_base'), SHEETS = { foe_base: baseSheet };
for (const h of Object.values(HEROES)) SHEETS[h.sheet] = await loadSheet('assets/' + h.sheet);
const hero = createHero({ heroes: HEROES, sheets: SHEETS }), sheet = hero.sheet;
for (const v of Object.values(VARIANTS)) if (v.sheet && !SHEETS[v.sheet]) SHEETS[v.sheet] = await loadSheet('assets/' + v.sheet);
const lookOf = id => { if (id === 'kit' || id === 'shadow' || !VARIANTS[id]) return { sheet, swap: null, left: false, hero: hero.id };
  const v = VARIANTS[id], s = SHEETS[v.sheet] || baseSheet; return { sheet: s, swap: v.swap || null, left: s.meta.faces === 'left' }; };
const kitSprite = new Sprite(sheet); stage.scene.add(kitSprite.root);
const doorSprite = new Sprite(doorSheet()); stage.scene.add(doorSprite.root); doorSprite.root.visible = false;
const pupSprite = new Sprite(pupSheet()); stage.scene.add(pupSprite.root); pupSprite.root.visible = false; pupSprite.shadow.scale.set(.6, .6, .6);
const cannonSheetOnce = cannonSheet(), cannonSprites = [0, 1, 2].map(() => { const s = new Sprite(cannonSheetOnce, { scale: 2 }); s.root.visible = false; stage.scene.add(s.root); return s; });
const gridmap = createGridMap({ scene: stage.scene, air, sheet }), chibi = () => chibiURL(sheet.meta);
const clash = createClash({ stageEl, lookOf, variants: VARIANTS, sfx: SFX });
const cutin = createCutin({ stageEl, src: hero.def.cutin });
const died = createYouDied({ stageEl, sfx: SFX });
const rewind = createRewind({ stageEl, canvas, sfx: SFX, clip: playClip });
const view = createFightView({ scene: stage.scene, stage, air, rig, sheet, kitSprite, input, sfx: SFX });
const hud = createHud({ stageEl, handEl, canvas, pipe, rig, icons: CARD_ICONS, sheet });
let clashWas = false;
const hudEl = stageEl.querySelector('.hud');
const wipe = createWipe(stageEl);
document.documentElement.style.setProperty('--flame', `url(${flameStrip().toDataURL()})`);
const night = buildNightRoad(), fire = createTitleFire(), intro = createMenuIntro({ night, fire, sfx: SFX }), menuFire = createLoop('fire'), campFire = createLoop('fire'), rainLoop = createLoop('rain', 1200);
let introSeen = false;
const music = createMusic();
let musicFor = null, musicEnd = false;
const ROAD_SCREENS = new Set(['event', 'eventResult', 'cardPick']);
const MENU_SCENE = new Set(['menu', 'history', 'achievements', 'minigames']);
function menuShown() {
  const layer = stageEl.querySelector('.scr:not(.ovl)'), el = layer && layer.querySelector('.menu'); if (!el) return;
  el.style.setProperty('--blur', T.introBlur + 'ms');
  fire.attach(layer, el.querySelector('h1'));
  if (!introSeen && T.introOn) { introSeen = true; intro.start(el); return; }
  introSeen = true;
  if (intro.active) intro.skip();
  if (!night.lit) night.lightAll();
  fire.level(1);
}

const content = { CARDS, RELICS, EVENTS, SITES, ENEMIES, ENCOUNTERS, KIT, STARTER, PT_STARTER, PT_KITS, PT_BASIC, PT_FIRE, PT_NEEDS_FIRE, PT_MULTI, BONUS_POOL, ATTRIBUTES, attrMods, CARD_ICONS, RELIC_ICONS, ACTS };
const screens = createScreens({ stageEl, content, hero: Object.assign(hero, { portrait: () => heroPortrait(sheet) }), demo: createCardDemo(sheet, baseSheet), chibi, sound: (e, v) => retro(e, v) });
const achToast = createAchToast({ stageEl, sound: (e, v) => retro(e, v) }), achievements = createAchievements({ onUnlock: a => achToast.show(a) });
const peekEl = document.createElement('div'); peekEl.className = 'gpeek'; peekEl.hidden = true; stageEl.append(peekEl);
function peek(on) {
  const v = on && runner.run && runner.view(); peekEl.hidden = !(v && v.map);
  if (!peekEl.hidden) peekEl.innerHTML = `<div class="pk"><span>The road</span><span>${v.act + 1} / ${v.acts}</span></div>${gridFlat(v.map, chibi())}`;
}

const sprites = {};
const foeSpriteFor = id => sprites[id] || (sprites[id] = new Sprite(lookOf(id).sheet, { flip: !lookOf(id).left, swap: VARIANTS[id].swap, scale: VARIANTS[id].scale }));
const sprites2 = {}, foe2SpriteFor = id => sprites2[id] || (sprites2[id] = new Sprite(lookOf(id).sheet, { flip: !lookOf(id).left, swap: VARIANTS[id].swap, scale: VARIANTS[id].scale }));
const partnerOf = (id, want) => { const pp = ENEMIES[id] && ENEMIES[id].ptPartner; if (pp && ENEMIES[pp.enemy]) return { id: pp.enemy, hp: pp.hp ?? null }; return want && ENEMIES[want] ? { id: want, hp: null } : null; };
const ptView = createPtView({ scene: stage.scene, air, rig, art: await loadPtArt() });
let wasCamp = false;
let fight = null, foeSprite = null, foe2Sprite = null, fightFoe2 = null, mode = 'screen', onFightEnd = null, endT = 0, labDeck = null, fightFoe = null;
window.__hd = { T, rig, pipe, kitSprite, screens, input, wipe, night, intro, fire, music, stage, air, impact, clash, cutin, cardLab, died, rewind, gridmap };
window.__hd.menuFire = menuFire; window.__hd.campFire = campFire; window.__hd.rainLoop = rainLoop; window.__hd.hud = hud;

let glide = null, seamLayer = null;
function setMode(m, seam = false) { document.getElementById('bossline').hidden = true;
  if (m !== mode) { impact.stop(); clash.skip(); cutin.skip(); died.stop(); rewind.stop(); rig.release(1); }
  mode = m;
  const inFight = m === 'fight' || m === 'lab' || m === 'mini';
  hudEl.classList.toggle('mini', m === 'mini'); if (m !== 'mini') { pupSprite.root.visible = false; for (const s of cannonSprites) s.root.visible = false; }
  hudEl.hidden = !inFight || seam; handEl.hidden = true; pickEl.hidden = m !== 'lab'; if (m !== 'lab') closeCardLab();
  if (inFight && seam) { gridmap.exit(T.mapCamMs, () => kitSprite.root.position); rig.top(false); }
  else if (inFight) { screens.hide(); gridmap.leave(); rig.top(false, true); } else { view.reset(); ptView.reset(); flipSides(false); }  peek(false);
  rig.screen(!inFight);
  if (foeSprite) foeSprite.root.visible = inFight; if (foe2Sprite) foe2Sprite.root.visible = inFight;
}
const bossLineEl = document.getElementById('bossline');
function bossLine(f) {
  const b = T.bossTimeline && f && f.boss; bossLineEl.hidden = !b; if (!b) return;
  const L = b.log || {}, waitS = b.wait > 0 && !b.seq ? ` · recovering ${(b.wait / 1000).toFixed(1)} s` : '';
  bossLineEl.textContent = `Phase ${b.band} · ${b.seq ? `${b.seq} ${L.name || ''} · ${b.stance ? 'Still Water' : L.beat || ''}` : 'between sequences'}${waitS}${f.E.broken > 0 ? ' · broken' : ''}`;
}
function flipSides(on) {
  on = !!on; kitSprite.face(on); if (foeSprite && fightFoe) foeSprite.face(on === lookOf(fightFoe).left); if (foe2Sprite && fightFoe2) foe2Sprite.face(on === lookOf(fightFoe2).left);
  if (VIEW.flip === on) return; VIEW.flip = on; stage.reflow(); view.reflow();
}
function beginFight(enemyId, opts, onEnd, flip = false) {
  view.reset(); ptView.reset(); rewind.reset(); rig.release(1);  if (foeSprite) stage.scene.remove(foeSprite.root);
  if (foe2Sprite) stage.scene.remove(foe2Sprite.root);
  const pair = partnerOf(enemyId, opts.partnerId); foe2Sprite = pair ? foe2SpriteFor(pair.id) : null; fightFoe2 = pair ? pair.id : null;
  if (foe2Sprite) { stage.scene.add(foe2Sprite.root); foe2Sprite.root.visible = true; }
  foeSprite = foeSpriteFor(enemyId); stage.scene.add(foeSprite.root); foeSprite.root.visible = true; fightFoe = enemyId; flipSides(flip && ENEMIES[enemyId].tier !== 'boss');
  view.setFoe(foeSprite, VARIANTS[enemyId], foe2Sprite, pair ? VARIANTS[pair.id] : null); hud.setFoeScale(VARIANTS[enemyId].scale || 1); hud.quiet();
  const { partnerId, ...rest } = opts;
  fight = createFight({ cards: CARDS, fusions: T.pt02 ? [] : FUSIONS, enemyDef: ENEMIES[enemyId], partnerDef: pair ? ENEMIES[pair.id] : null, partnerHp: pair ? pair.hp : null, ...rest });
  onFightEnd = onEnd; endT = 0; fightFoe = enemyId; window.__hd.fight = fight; window.__hd.foeSprite = foeSprite; window.__hd.foe2Sprite = foe2Sprite;
  view.place(fight);
  if (fight.door) setTimeout(() => retro('treasure_door_appears'), 350);
}
const goes = (fn, on) => (on && T.wipeMs > 0 ? (retro('screen_wipe', .7), wipe.run(fn, T.wipeMs)) : fn());

const player = createPlayer({ stageEl, lookOf, variants: VARIANTS, sfx: SFX });
let runner = null, director = null;
const cues = createCues({ player, CAST, SCRIPT,
  ctx: () => ({ runId: runner && runner.run && runner.run.id, asc: runner && runner.run ? runner.run.asc || 0 : 0, runsFinished: runner ? runner.history().length : 0 }),
  onStart: () => { if (fight && inFight()) { fight.release('guard'); fight.release('focus'); } } });
window.__hd.scenes = { player, cues };

let labBack = null;
let mapStyle = 'grid'; try { const k = localStorage.getItem('ashenHD.mapStyle'); if (k === 'grid' || k === 'road') mapStyle = k; } catch (e) {}
function gridFor(name, p, snap) {
  if (name === 'map' && p.view && p.view.mapStyle === 'grid') {
    const here = p.view.map.flat().find(n => n.state === 'here');
    rig.top(true, snap); gridmap.enter(tileOfNode(here), snap, kitSprite.root.position); view.showBoard();
  } else { if (gridmap.active) gridmap.leave(); rig.top(false, true); }
}
function gridProps(p) {
  if (!(p.view && p.view.mapStyle === 'grid')) return p;
  const go = p.onEnter, toMenu = p.onMenu;
  return { ...p, onMenu: () => { if (!gridmap.busy && toMenu) toMenu(); }, onEnter: id => { const n = p.view.map.flat().find(x => x.id === id); if (!n || n.state !== 'current') return;
    if (!gridmap.active) return go(id);
    if (gridmap.hop(tileOfNode(n), () => go(id))) stageEl.querySelector(`.scr .gnode[data-id="${id}"]`)?.classList.add('to'); } };
}
runner = createRunner({
  content,
  achievements,
  cue: (on, arg, then) => cues.cue(on, arg, then),
  mapStyle: () => mapStyle,
  ui: {
    show(name, p) {
      const seamOut = !!T.mapSeam && mode === 'fight' && name === 'reward' && mapStyle === 'grid';
      const cur = screens.current, leaving = !seamOut && (mode !== 'screen' || (cur === 'map' && name !== 'map') || (cur === 'menu' && name === 'oath')
        || (MENU_SCENE.has(name) && cur && !MENU_SCENE.has(cur)));
      const snap = leaving || mode !== 'screen' || !cur || MENU_SCENE.has(cur);
      if (name === 'map') p = gridProps(p);
      goes(() => { setMode('screen'); screens.show(name, p); if (name === 'menu') menuShown(); gridFor(name, p, snap); }, leaving);
    },
    lab(back) { labBack = back; goes(() => startLab(), true); },
    minigames(back) { miniBack = back; miniUi = this; this.show('minigames', miniProps()); },
    overlay(name, p) { screens.push(name, p); },
    close() { screens.pop(); },
    settings: () => openSettings(),
  },
  startFight(o, onEnd) {
    const seam = !!T.mapSeam && mode === 'screen' && screens.current === 'map' && gridmap.active && !screens.overlay;
    const begin = () => { setMode('fight', seam); useStage(o.stage || ACTS[0].stage);
      beginFight(o.enemyId, { deck: o.deck, gold: o.gold, relics: o.relics, mods: o.mods, hp: o.hp, maxHp: o.maxHp, flaskCap: o.flaskCap, flaskNow: o.flaskNow, door: o.door,
        enemyHpMult: o.enemyHpMult, enemyDmgMult: o.enemyDmgMult, partnerId: o.partnerId }, out => onEnd(out), !!T.flipHalf && !!o.half && o.kind !== 'boss'); };
    const intro = () => { if (T.clashOn) clash.play(o.enemyId, { stage: o.stage || ACTS[0].stage }); cues.fightStart(o.enemyId); };
    if (!seam) { goes(() => { begin(); intro(); }, true); return; }
    seamLayer = stageEl.querySelector('.scr:not(.ovl)'); if (seamLayer) seamLayer.classList.add('seam-out');
    begin(); glide = { t: 0, ms: Math.max(1, T.mapCamMs), done: intro };
  },
});
window.__hd.runner = runner; window.__hd.achToast = achToast;
window.__hd.glide = () => glide && { t: glide.t, ms: glide.ms };

const ORDER = [...new Set([...ENCOUNTERS.normal, ...(ENCOUNTERS.elite || []), ...(ENCOUNTERS.boss || []), ...Object.keys(ENEMIES)])];
const foeSel = document.getElementById('foeSel');
foeSel.innerHTML = ORDER.map(id => `<option value="${id}">${ENEMIES[id].tier === 'boss' ? 'Boss: ' : ENEMIES[id].tier === 'elite' ? 'Elite: ' : ENEMIES[id].tier === 'playtest' ? 'Playtest: ' : ''}${ENEMIES[id].name}</option>`).join('');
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
const heroSel = document.getElementById('heroSel');
heroSel.innerHTML = hero.list.map(h => `<option value="${h.id}">${h.n}</option>`).join(''); heroSel.value = hero.id;
heroSel.addEventListener('change', () => { hero.pick(heroSel.value); heroSel.blur(); });
hero.onChange(id => { kitSprite.reskin(); cutin.art(hero.def.cutin); gridmap.reskin(); heroSel.value = id; });
window.__hd.hero = hero;
window.__hd.setStage = id => { stageSel.value = id; stageSel.dispatchEvent(new Event('change')); };
const kitSel = document.getElementById('kitSel');
kitSel.innerHTML = '<option value="">Starters only</option>' + PT_KITS.map(k => `<option value="${k.id}">${k.n}</option>`).join('');
let labKit = ''; try { const k = localStorage.getItem('ashenHD.ptKit'); if (PT_KITS.some(x => x.id === k)) labKit = k; } catch (e) {}
kitSel.value = labKit;
kitSel.addEventListener('change', () => { labKit = kitSel.value; try { localStorage.setItem('ashenHD.ptKit', labKit); } catch (e) {} kitSel.blur(); if (mode === 'lab') startLab(); });
window.__hd.setKit = id => { kitSel.value = id; kitSel.dispatchEvent(new Event('change')); };
const mapSel = document.getElementById('mapSel'); mapSel.value = mapStyle;
mapSel.addEventListener('change', () => { mapStyle = mapSel.value === 'road' ? 'road' : 'grid'; try { localStorage.setItem('ashenHD.mapStyle', mapStyle); } catch (e) {} mapSel.blur(); });
const hitSliders = [];
const flipHalfEl = document.getElementById('flipHalf'), showFlipHalf = () => { flipHalfEl.checked = !!T.flipHalf; };
flipHalfEl.addEventListener('change', () => { setT('flipHalf', flipHalfEl.checked ? 1 : 0); refreshRack('flipHalf'); flipHalfEl.blur(); });
hitSliders.push(showFlipHalf); showFlipHalf();
const kickBtn = document.getElementById('kickBtn'), kickDmgEl = document.getElementById('kickDmg'), kickDmgOut = document.getElementById('kickDmgOut');
const showKick = () => { const on = !!T.kickOn; kickBtn.textContent = 'Kick: ' + (on ? 'On' : 'Off'); kickBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); kickDmgEl.value = T.kickDmg; kickDmgOut.textContent = T.kickDmg; kickDmgEl.disabled = !on; writeLegend(legendEl, input.controls); };
kickBtn.addEventListener('click', () => { setT('kickOn', T.kickOn ? 0 : 1); refreshRack('kickOn'); showKick(); kickBtn.blur(); });
kickDmgEl.addEventListener('input', () => { setT('kickDmg', Math.max(0, Math.min(100, +kickDmgEl.value | 0))); refreshRack('kickDmg'); showKick(); });
kickDmgEl.addEventListener('change', () => kickDmgEl.blur());
hitSliders.push(showKick); showKick();
rackEl.addEventListener('input', () => hitSliders.forEach(f => f()));
rackEl.addEventListener('change', () => hitSliders.forEach(f => f()));
const ideBtn = document.getElementById('ideBtn');
const ide = createTuneIde({ host: document.querySelector('.wrap') || document.body, onChange: () => hitSliders.forEach(f => f()), onBulk: () => { buildRack(rackEl); hitSliders.forEach(f => f()); }, onToggle: on => ideBtn.setAttribute('aria-pressed', String(on)) });
ideBtn.addEventListener('click', () => { ide.toggle(); ideBtn.blur(); });
rackEl.addEventListener('input', () => ide.refresh());
rackEl.addEventListener('change', () => ide.refresh());
window.__hd.ide = ide;
window.__hd.setMapStyle = k => { mapSel.value = k; mapSel.dispatchEvent(new Event('change')); };
function startLab() {
  hitSliders.forEach(f => f());
  setMode('lab'); useStage(labStage);
  const kit = T.pt02 && PT_KITS.find(k => k.id === labKit), extra = kit ? kit.cards.map(e => copyEntry(e, CARDS)) : [];
  labDeck = [...(T.pt02 ? PT_STARTER.deck : TRIAL_DECK).map(e => copyEntry(e, CARDS)), ...extra];
  beginFight(labFoe, { deck: labDeck, top: extra.slice(0, 2), mods: { ...attrMods(KIT.attrs), ...KIT.perk.mods }, hp: Math.max(1, Math.round(KIT.maxHp * cardLab.hp)), maxHp: KIT.maxHp, flaskCap: KIT.flasks, door: !!T.doorLab || Math.random() < T.doorChance, partnerId: labFoe2 || null, lab: true }, null, !!T.flipLab);
  if (kit) hud.say(`${kit.n} kit: ${kit.q}`);  if (T.clashOn && T.clashLab) clash.play(labFoe, { stage: labStage });
}
let miniId = null, miniBack = null, miniUi = null, miniShown = false, miniGame = null, pupX = null, pupZ = null, pupHopT = 0, pupHurt = 0, cannonKick = [0, 0, 0];
const miniProps = focus => ({ list: MINIGAMES, focus: focus || null, onPick: id => startMini(id), onBack: () => { if (miniBack) miniBack(); else runner.menu(); } });
function startMini(id) {
  const g = MINIGAMES.find(x => x.id === id); if (!g) return;
  miniId = id; miniGame = g; miniShown = false;
  goes(() => {
    while (screens.overlay) screens.pop();
    setMode('mini'); useStage(ACTS[0].stage);
    const enemy = g.enemy || ENCOUNTERS.normal[Math.random() * ENCOUNTERS.normal.length | 0];
    beginFight(enemy, { deck: [], mods: { ...attrMods(KIT.attrs), ...KIT.perk.mods }, hp: KIT.maxHp, maxHp: KIT.maxHp, flaskCap: 0,
      mini: { kind: g.id, lane: !!g.lane, ammo: g.ammo ? T[g.ammo] : null, noAttack: !!g.noAttack, pup: g.pup ? { hp: T.miniPupHp, runMs: T.miniPupRunMs } : null } }, null, false);
    pupX = null; pupZ = null; pupHopT = 0; pupHurt = 0; cannonKick = [0, 0, 0];
    hud.say(g.n, true);
  }, true);
}
function leaveMini() { miniShown = 'gone'; if (miniUi) miniUi.show('minigames', miniProps(miniId)); else runner.menu(); }
function miniResult() {
  miniShown = true;
  const r = fight.result(), won = r.won, m = r.mini || {}, g = miniGame || {};
  const text = won ? (m.pup ? `The pup made it out with ${m.pup.hp} of ${m.pup.max} HP. Kit has ${r.hp} HP left.` : `Kit outlasted every shot with ${r.hp} HP left.`)
    : fight.P.dead ? (m.ammo != null ? `Kit fell with ${m.ammo} shot${m.ammo === 1 ? '' : 's'} still to come.` : 'Kit fell.') : 'The pup fell.';
  screens.push('choices', { title: won ? `${g.n}: survived` : `${g.n}: failed`, text, onBack: () => { screens.pop(); leaveMini(); },
    items: [{ label: 'Try again', hint: 'R', on: () => { miniShown = 'gone'; screens.pop(); startMini(miniId); } },
      { label: 'Choose another event', on: () => { screens.pop(); leaveMini(); } },
      { label: 'Main menu', on: () => { miniShown = 'gone'; screens.pop(); runner.menu(); } }] });
}
function leaveLab() { const b = labBack; labBack = null; goes(() => (b ? b() : runner.menu()), true); }
window.__hd.setFoe = id => { foeSel.value = id; foeSel.dispatchEvent(new Event('change')); };
const foe2Sel = document.getElementById('foe2Sel');
foe2Sel.innerHTML = '<option value="">None</option>' + ENCOUNTERS.normal.map(id => `<option value="${id}">${ENEMIES[id].name}</option>`).join('');
let labFoe2 = ''; try { const k = localStorage.getItem('ashenHD.foe2'); if (ENEMIES[k]) labFoe2 = k; } catch (e) {}
foe2Sel.value = labFoe2;
foe2Sel.addEventListener('change', () => { labFoe2 = foe2Sel.value; try { localStorage.setItem('ashenHD.foe2', labFoe2); } catch (e) {} foe2Sel.blur(); if (mode === 'lab') startLab(); });
window.__hd.setFoe2 = id => { foe2Sel.value = id || ''; foe2Sel.dispatchEvent(new Event('change')); };
window.__hd.lab = () => startLab();

const inFight = () => mode === 'fight' || mode === 'lab' || mode === 'mini';
function openDeck() {
  const deck = mode === 'lab' ? labDeck : runner.run && runner.run.deck; if (!deck) return;
  if (screens.overlay === 'deck') return screens.pop();
  screens.push('deck', { deck, title: mode === 'lab' ? 'The trial deck' : 'Your deck' });
}
function openMap() {
  const v = runner.run && runner.view(); if (!v || !v.map) return;
  if (inFight() && v.mapStyle === 'grid') { while (screens.overlay) screens.pop(); return peek(peekEl.hidden); }
  if (screens.overlay === 'mapView') return screens.pop();
  screens.push('mapView', { view: v, floor: v.floor });
}
const wrapEl = document.querySelector('main.wrap'), fsBtn = document.getElementById('fsBtn');
const fullscreen = {
  on: () => document.fullscreenElement === wrapEl,
  async toggle() {
    try { if (this.on()) await document.exitFullscreen(); else await wrapEl.requestFullscreen({ navigationUI: 'hide' }); return true; }
    catch (e) { return false; }
  },
};
document.addEventListener('fullscreenchange', () => {
  fsBtn.textContent = fullscreen.on() ? 'Exit full screen' : 'Full screen';
  if (fullscreen.on() && T.introFullscreen && mode === 'screen' && screens.current === 'menu') {
    rackEl.hidden = true; if (director) director.toggle(false); player.stop();
    RACK_ACTIONS.replayIntro();
  }
});
fsBtn.addEventListener('click', () => { fsBtn.blur(); return fullscreen.toggle().then(ok => { if (!ok) { fsBtn.textContent = 'Full screen: not allowed here'; fsBtn.title = 'Open the game in its own browser tab to use full screen.'; } }); });
window.addEventListener('keydown', e => {
  if (e.altKey && (e.code === 'Enter' || e.code === 'NumpadEnter')) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) fullscreen.toggle(); }
}, true);
window.__hd.fullscreen = fullscreen;
const muteBtn = document.getElementById('muteBtn');
const showMute = () => { muteBtn.textContent = T.sound ? 'Mute' : 'Unmute'; muteBtn.setAttribute('aria-pressed', String(!T.sound)); };
muteBtn.addEventListener('click', () => { setT('sound', T.sound ? 0 : 1); showMute(); muteBtn.blur(); });
showMute();
function openSettings() {
  const opt = { sound: T.sound, volume: T.volume, music: T.music, rumble: T.rumble };
  screens.push('settings', { controls: input.controls, actions: ACTIONS.filter(a => (a.id !== 'dodge' || T.dodgeOn) && (a.id !== 'kick' || T.kickOn)), opt, fullscreen, setOpt(k, v) { setT(k, v); opt[k] = v; if (k === 'sound') showMute(); if (k !== 'rumble') SFX.ui?.(); } });
}
function selectedCard() { if (!fight) return null; return fight.draft.open ? fight.draft.hand[fight.draft.cur] : fight.hand[fight.sel]; }
function openPause() {
  if (!inFight() || screens.overlay) return;
  fight.release('guard'); fight.release('focus');
  const lab = mode === 'lab', mini = mode === 'mini', items = [{ label: 'Resume', on: () => screens.pop() }];
  if (!lab && !mini) items.push({ label: 'The road', hint: 'M', on: openMap });
  items.push({ label: 'Settings', on: openSettings });
  if (mini) items.push({ label: 'Restart the event', hint: 'R', on: () => { screens.pop(); startMini(miniId); } }, { label: 'Leave the event', on: () => { screens.pop(); leaveMini(); } });
  else if (lab) items.push({ label: 'Restart the fight', hint: 'R', on: () => { screens.pop(); startLab(); } }, { label: 'Leave the Testing Grounds', on: () => { screens.pop(); leaveLab(); } });
  else items.push({ label: 'Abandon the run', danger: true, on: () => screens.push('choices', { title: 'Abandon the run?', text: 'It goes in your history as abandoned. This can\'t be undone.',
    items: [{ label: 'Keep going', on: () => screens.pop() }, { label: 'Abandon the run', danger: true, on: () => { screens.pop(); screens.pop(); fight = null; runner.abandon(); } }] }) });
  screens.push('choices', { title: 'Paused', items });
}
screens.setHooks({
  deck: openDeck, map: openMap,
  relics: id => { const v = runner.view(); if (v) screens.push('relics', { relics: v.relics, focus: id }); },
  level: () => { const v = runner.view(); if (v) screens.push('attune', { attributes: ATTRIBUTES, attrs: v.attrs, points: v.points, level: v.level, readOnly: true }); },
});

function press(a) {
  if (!fight || !inFight() || screens.overlay || wipe.covering) return;
  if (a.startsWith('__cur')) { fight.draft.cur = +a.slice(5); return; }
  if (a.startsWith('__info')) { const cp = fight.hand[+a.slice(6)]; if (cp) screens.openInfo(cp); return; }
  if (a.startsWith('__dinfo')) { const cp = fight.draft.hand[+a.slice(7)]; if (cp) screens.openInfo(cp); return; }
  if (fight.draft.open) {
    if (a === 'down') return hud.draftGo(true);
    if (a === 'up') return hud.draftGo(false);
    if (hud.draftGoFocused) {
      if (a === 'pick' || a === 'use' || a === 'flask') { hud.draftGo(false); fight.press('go'); return; }
      if (a === 'left' || a === 'right' || a === 'prev' || a === 'next') { hud.draftGo(false); return; }
      hud.draftGo(false);
    }
  }
  fight.press(a);
}
hud.setPress(press);
for (const k of [0, 1, 2]) RACK_ACTIONS['jumpAct' + (k + 1)] = () => { while (screens.overlay) screens.pop(); if (intro.active) intro.skip(); player.stop(); runner.devJump(k); };
RACK_ACTIONS.testClash = () => { if (fight && inFight()) clash.play(fightFoe || labFoe, { stage: stage.env }); };
RACK_ACTIONS.testYouDied = () => died.play();
RACK_ACTIONS.achTest = () => achToast.show({ name: 'First Blood' });
RACK_ACTIONS.achReset = () => { achievements.reset(); if (screens.current === 'achievements') runner.menu('achievements'); };
RACK_ACTIONS.musicTestEnd = () => { const t = TRACKS[music.current]; if (t) music.seek((typeof t.loop === 'function' ? t.loop() : t.loop)[1] - 4); };
RACK_ACTIONS.musicTestOutro = () => music.outro(T.outroFade);
RACK_ACTIONS.ptCopyLog = () => { const log = runner.ptLog(), txt = JSON.stringify(log, null, 1);
  const done = ok => hud.say(ok ? `Copied ${log.length} log entries` : 'Could not copy: the log is in localStorage, ashenHD.pt02.log');
  try { navigator.clipboard.writeText(txt).then(() => done(true), () => done(false)); } catch (e) { done(false); } };
RACK_ACTIONS.ptClearLog = () => { runner.ptClear(); hud.say('Playtest log cleared'); };
RACK_ACTIONS.musicVisit = song => {
  while (screens.overlay) screens.pop(); if (intro.active) intro.skip(); player.stop();
  const go = { map: ['map'], camp: ['camp'], pedlar: ['shop'], event: ['event'], neon: ['fight', 0], elite: ['elite'], battle: ['fight', 1] }[song];
  if (song === 'menu') runner.menu(); else if (go) runner.devVisit(...go);
};
function emberCut(e) {
  const cam = e.tier === 'camera', cutMs = cam ? Math.max(300, e.ms - 450) : e.ms;
  cutin.play({ title: e.name, ms: cutMs, stage: stage.env, onEnd: cam ? () => { if (fight && inFight()) rig.zoom(kitSprite.root.position.clone().setY(.45), T.emberZoom, 160, Math.max(0, e.ms - cutMs) + 350, 420); } : null });
}
function emberWhip(e) {
  if (!e.crit) return;
  rig.hold(Math.min(1, T.emberShake * .5));
  if (!e.hit) return;
  const spr = e.fi && foe2Sprite ? foe2Sprite : foeSprite; if (!spr) return;
  const at = spr.root.position.clone().setY(.45);
  rig.zoom(at, T.emberWhipZoom, 1, T.emberWhipMs + T.emberWhipHold, T.emberWhipOut, { moveMs: T.emberWhipMs, yaw: T.emberWhipYaw * (VIEW.flip ? -1 : 1) });
  if (T.emberImpact) impact.fire(spr.root.position);
}
const breakZoom = p => rig.zoom(p.clone().setY(.45), T.breakZoom, T.breakZoomIn, T.breakZoomHold, T.breakZoomOut);
const koZoom = p => rig.zoom(p.clone().setY(.45), T.koZoom, T.koZoomIn, T.koZoomHold, T.koZoomOut);
RACK_ACTIONS.testImpact = () => { if (fight && inFight() && foeSprite) { impact.fire(foeSprite.root.position); breakZoom(foeSprite.root.position); } else impact.fire(null); };
const koImpact = () => ({ ms: T.koImpactMs, flickMs: T.koFlickMs, slow: T.koSlow, slowMs: T.koSlowMs, rampMs: T.koRampMs });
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
window.addEventListener('pointerdown', e => { if (intro.active && stageEl.contains(e.target)) { e.preventDefault(); e.stopPropagation(); intro.skip(); } }, true);
function system(a) {
  if (a === 'rack') { rackEl.hidden = !rackEl.hidden; return true; }
  if (a === 'push') { rig.push(kitSprite.root.position.clone().setY(.45)); return true; }
  return false;
}
function menuInput(a) {
  if (system(a)) return;
  if (a === 'deck') return openDeck();
  if (a === 'map') return openMap();
  if (a === 'pause') { if (inFight() && screens.overlay) screens.input('back'); return; }
  screens.input(a);
}
function fightSys(a) {
  if (system(a)) return;
  if (a === 'esc' || (a === 'pause' && !fight.draft.open)) return openPause();
  if (a === 'deck') return openDeck();
  if (a === 'map') return openMap();
  if (a === 'info') { const cp = selectedCard(); if (cp) screens.openInfo(cp); return; }
  if (a === 'win') return fight.devEnd(true);
  if (a === 'restart' && mode === 'lab') return startLab();
  if (a === 'restart' && mode === 'mini') return startMini(miniId);
}

function tick(dt) {
  const inp = input.poll();
  if (wipe.covering) return;
  if (intro.active) { if (inp.menu.length) intro.skip(); return; }
  if (glide) {
    if (fight && inFight()) for (const a of inp.released) fight.release(a);
    return;
  }
  if (clash.active) {
    for (const a of inp.menu) if (a === 'confirm' || a === 'esc' || a === 'back' || a === 'pause') clash.skip();
    if (fight && inFight()) for (const a of inp.released) fight.release(a);
    return;
  }
  if (cues.busy || player.takeClosed()) {
    for (const a of inp.menu) player.input(a);
    if (fight && inFight()) for (const a of inp.released) fight.release(a);
    return;
  }
  const onMap = screens.overlay === 'mapView' || (!screens.overlay && screens.current === 'map');
  input.opts.stickNav = !onMap;
  if (onMap) { const [lx, , rx] = inp.axes, x = Math.abs(lx) > T.deadzone ? lx : Math.abs(rx) > T.deadzone ? rx : 0; if (x) screens.panMap(x, dt); }
  if (mode === 'screen' || screens.overlay) {
    for (const a of inp.menu) menuInput(a);
    if (fight && inFight()) for (const a of inp.released) fight.release(a);
    return;
  }
  if (!fight) return;
  if (fight.dim && fight.dim.player) {
    for (const a of inp.menu) if (a === 'confirm' || a === 'back' || a === 'esc' || a === 'pause') { fight.skipStop(); cutin.skip(); }
  } else {
    for (const a of inp.sys) fightSys(a);
    if (screens.overlay) return;
    for (const a of (fight.draft.open ? inp.draft : inp.pressed)) { if (a === 'info') fightSys('info'); else press(a); }
  }
  for (const a of inp.released) fight.release(a);
  const mir = a => (VIEW.flip && a === 'left' ? 'right' : VIEW.flip && a === 'right' ? 'left' : a);
  fight.update(dt, fight.draft.open ? [] : inp.dirPressed.map(mir), fight.draft.open ? null : mir(inp.held));
  if (fight.over) {
    endT += dt;
    const fell = !fight.result().won && (mode !== 'mini' || fight.P.dead), wait = n => (fell ? Math.max(n, died.hold + rewind.len) : n);
    if (fell && endT > died.hold && !rewind.started) { died.stop(); rewind.play(); rig.release(T.fallZoomOut); }
    if (mode === 'lab' && endT > wait(T.labRestartMs)) { died.stop(); startLab(); }
    if (mode === 'mini' && endT > wait(T.miniEndMs) && !miniShown && !screens.overlay) miniResult();
    if (mode === 'fight' && endT > wait(T.endHoldMs) && onFightEnd) { const cb = onFightEnd; onFightEnd = null; cb(fight.result()); }
  }
}

let last = performance.now(), acc = 0, time = 0, held = 0, menuCued = false;
window.__hd.advance = ms => { held += ms; };
function frame(now) {
  let dt = Math.max(0, Math.min(100, now - last)) * (window.__hd.timeScale ?? 1); last = Math.max(last, now);
  if (window.__hd.timeScale === 0) { dt = Math.min(100, held); held -= dt; }
  const ws = impact.scale;
  acc += dt * ws; impact.update(dt);
  clash.update(wipe.covering ? 0 : dt); cutin.update(dt); died.update(dt); rewind.update(dt);
  if (clash.shake) rig.hold(clash.shake);
  cues.pump(!wipe.covering && !intro.active && !clash.active && !glide);
  if (mode === 'screen' && runner.run) useStage((ACTS[runner.run.act || 0] || ACTS[0]).stage);
  while (acc >= STEP) { acc -= STEP; time += STEP; tick(STEP); }
  player.update(dt);
  if (clash.active) clashWas = true; else if (clashWas) { clashWas = false; hud.holdDraft(T.drawAfterClash); }
  const live = fight && inFight(), paused = live && (!!screens.overlay || player.active || clash.active || !!glide);
  if (fight) for (const e of fight.events.splice(0)) if (live) { view.onEvent(e, fight); ptView.onEvent(e, fight);
    if (!(T.youDiedOn && e.k === 'banner' && e.text === 'Fallen')) hud.onEvent(e, fight);
    if (e.k === 'fallen' && T.youDiedOn) died.play();
    if (e.k === 'phase2' && mode === 'fight') cues.cue('phase2', fightFoe);
    if (e.k === 'break' && foeSprite) { const at = (e.fi && foe2Sprite ? foe2Sprite : foeSprite).root.position; if (T.impactBreak) impact.fire(at); breakZoom(at); }
    if (e.k === 'dim' && e.player) emberCut(e);
    if (e.k === 'emberHit') emberWhip(e);
    if (e.k === 'pbreak') { if (T.impactPBreak) impact.fire(kitSprite.root.position); breakZoom(kitSprite.root.position); }
    if (e.k === 'ko' && foeSprite) { if (T.impactKO) impact.fire(foeSprite.root.position, koImpact()); koZoom(foeSprite.root.position); }
    if (e.k === 'fallen' && T.impactFall) fallImpact();
    if (mode === 'mini') miniEvent(e); }
  if (mode === 'fight') cues.fightTick(fight, fightFoe);
  if (mode === 'screen' && screens.current === 'menu' && !intro.active && !screens.overlay) { if (!menuCued) { menuCued = true; cues.cue('menu'); } }
  else if (screens.current !== 'menu') menuCued = false;
  const onNight = mode === 'screen' && (MENU_SCENE.has(screens.current) || !screens.current);
  const opening = intro.active; intro.update(dt); fire.update(dt);
  if ((muteBtn.textContent === 'Mute') !== !!T.sound) showMute();
  const rr = runner.run, here = rr && !rr.choosing && rr.map && rr.map.rows.flat().find(n => n.id === rr.node);
  if (onNight) {
    if (intro.active) {
      const at = intro.lockAt - T.musicLead;
      if (intro.time >= at) music.play('menu', { from: T.musicFrom + Math.max(0, -at) / 1000, fadeMs: Math.max(1, intro.lockAt - intro.time) });
    }
    else music.play('menu', opening ? { now: true, from: T.musicFrom + T.musicLead / 1000 } : { from: T.musicFrom });
  } else if (fight && inFight()) {
    if (!T.battleMusic || (mode === 'lab' && !T.battleInLab)) { if (music.want || music.mode === 'loop') music.stop(); musicFor = null; }
    else if (musicFor !== fight) {
      musicFor = fight; musicEnd = false;
      const foe = ENEMIES[fightFoe], node = rr && rr.map && rr.map.rows.flat().find(n => n.id === rr.node);
      const kind = mode === 'fight' ? node && node.type : foe && foe.tier;
      music.play(kind === 'elite' ? 'elite' : stage.env === 'neon' ? 'neon' : 'battle');
    }
    else if (fight.over && !musicEnd) { musicEnd = true; if (fight.result().won) music.outro(T.outroFade); else music.stop(T.battleFallFade); }
  } else if (mode === 'screen') {
    musicFor = null;
    const sc = screens.current, site = here && here.type;
    const song = sc === 'map' ? 'map' : sc === 'shop' ? 'pedlar' : sc === 'reward' && site === 'camp' ? 'camp' : !ROAD_SCREENS.has(sc) ? null
      : site === 'camp' ? 'camp' : site === 'event' || site === 'door' ? 'event' : null;
    if (sc === 'oath') { if (music.current === 'menu' && music.mode === 'loop') music.outro(T.outroFade); }
    else if (song && T.sceneMusic) music.play(song);
    else if (song && ['map', 'camp', 'pedlar', 'event'].includes(music.current)) music.stop();
  }
  music.duck(onNight && screens.overlay === 'settings' ? T.settingsDuck : fight && inFight() && fight.draft.open ? T.draftDuck : 1);
  music.update(dt);
  menuFire.set(onNight && intro.lit >= 1 ? (intro.lit >= 2 ? T.fireRise : 1) : 0); menuFire.update(dt, T.fireVol);
  const atCamp = mode === 'screen' && !!here && here.type === 'camp';
  if (atCamp && !wasCamp) SFX.ignite?.(); wasCamp = atCamp;
  campFire.set(atCamp ? 1 : 0); campFire.update(dt, T.campFireVol);
  rainLoop.set(!onNight && stage.weather && stage.weather.kind === 'rain' ? 1 : 0); rainLoop.update(dt, T.rainVol);
  if (onNight) {
    night.update(dt, time);
    pipe.render(night.scene, night.camera, night.focusDist(), { dof: T.menuDof, dofRange: T.menuDofRange }); fpsTick(now);
    wipe.update(dt); requestAnimationFrame(frame); return;
  }
  const pitch = rig.update(dt, time);
  SPRITE_ZOOM.k = T.zoomPixelSnap ? Math.max(1, Math.round(rig.zoomScale * RES.s) / RES.s) : Math.max(1, rig.zoomScale);
  const fs = fight && inFight() ? fight.timeScale : 1;
  const wdt = dt * ws * fs;
  stage.update(wdt, time, rig.camera);
  air.update(wdt, time);
  if (live && mode === 'lab') { attackLab.update(fight, dt); cardLab.update(fight); }
  if (live) { if (clash.active || glide) view.place(fight);
    if (glide) { const ks = gridmap.active ? gridmap.kitScale : 1; kitSprite.root.visible = ks > 0; kitSprite.pivot.scale.set(ks, ks, 1); }
    if (!paused) { view.update(fight, wdt, time); ptView.update(fight, wdt, time, pitch); hud.update(fight, wdt, time); bossLine(fight);
      if (rewind.active) rewind.apply(kitSprite, foeSprite); else if (!fight.over) rewind.record(kitSprite, foeSprite, wdt); }
    foeSprite.update(rig.camera, pitch); if (foe2Sprite) foe2Sprite.update(rig.camera, pitch);
    if (mode === 'mini') miniDraw(dt, time, pitch);
    const dr = fight.door; doorSprite.root.visible = !!dr && dr.hp > 0;
    if (doorSprite.root.visible) { doorSprite.setFrame(dr.hp >= dr.max ? 0 : 1); doorSprite.root.position.set(tileX(dr.c), 0, tileZ(dr.r)); doorSprite.update(rig.camera, pitch); } }
  else {
    doorSprite.root.visible = false;
    const IA = sheet.meta.anims.idle; kitSprite.setFrame(IA.cells[Math.floor(time / IA.ms) % IA.cells.length]); kitSprite.root.position.set(-1.5, 0, 0);
    const ks = gridmap.active ? gridmap.kitScale : 1;
    kitSprite.lift = 0; kitSprite.root.visible = ks > 0; kitSprite.pivot.scale.set(ks, ks, 1);
  }
  kitSprite.update(rig.camera, pitch);
  if (gridmap.active) { rig.camera.updateMatrixWorld(); gridmap.update(dt, time, rig.camera);
    if (mode === 'screen' && screens.current === 'map') { const L = stageEl.querySelector('.scr:not(.ovl)'); gridmap.layout(L, canvas, rig.camera, rig.topAmount);
      if (!gridmap.busy && L) { const el = L.querySelector('.gnode:hover') || L.querySelector('.gnode.is-focus'); gridmap.look(el ? { c: +el.dataset.gc, r: +el.dataset.gr } : null); } } }
  if (glide) {
    glide.t += dt; if (seamLayer && seamLayer.isConnected) gridmap.layout(seamLayer, canvas, rig.camera, rig.topAmount);
    if (glide.t >= glide.ms + 80 || mode !== 'fight') {
      const g = glide; glide = null; if (seamLayer) seamLayer.classList.remove('seam-out'); seamLayer = null;
      if (mode === 'fight') { screens.hide(); hudEl.hidden = false; g.done(); }
    }
  }
  impact.paint();
  const te = rig.topAmount, post0 = fs < 1 ? { ...stage.post, satMul: 1 - T.focusGrey * (1 - fs) } : stage.post;
  if (window.__hd.noDraw) { stage.scene.updateMatrixWorld(); rig.camera.updateMatrixWorld(); }
  else pipe.render(stage.scene, rig.camera, rig.focusDist(), te > 0 ? { ...post0, dof: (post0.dof ?? T.dof) * (1 - te), tilt: (post0.tilt || 0) * (1 - te) } : post0);
  fpsTick(now);
  wipe.update(dt);
  requestAnimationFrame(frame);
}
const miniEl = document.createElement('div'); miniEl.className = 'minibar'; hudEl.append(miniEl);
let miniHtml = '';
function miniEvent(e) {
  if (e.k === 'pupHit') { pupHurt = 1; air.spark(tileX(e.c), .35, tileZ(e.r), 0xff6a5a, 10, { spread: 1.2 }); SFX.hurt?.(); }
  else if (e.k === 'pupSafe') { air.spark(tileX(e.c), .4, tileZ(e.r), 0xcfeeff, 8, { spread: 1 }); }
  else if (e.k === 'pupRun') { SFX.step?.(); if (e.to[0] >= 0) hud.say('The pup runs back'); }
  else if (e.k === 'pupHop') { pupHopT = 1; air.puff(tileX(e.from[0]), tileZ(e.from[1]), 4); SFX.step?.(); hud.say('The pup hops clear'); }
  else if (e.k === 'pupDown') { air.spark(tileX(e.c), .4, tileZ(e.r), 0xff5a64, 24, { spread: 2, life: 600 }); }
  else if (e.k === 'land' && e.atk && e.atk.fx === 'cannon') for (const [, r] of e.tiles) cannonKick[r] = 1;
}
function miniDraw(dt, time, pitch) {
  const m = fight.mini, g = miniGame || {}; if (!m) return;
  if (g.cannons) {
    foeSprite.root.visible = false;
    cannonSprites.forEach((s, r) => { cannonKick[r] = Math.max(0, cannonKick[r] - dt / 220); s.root.visible = true;
      s.root.position.set(tileX(5) + cannonKick[r] * .12, 0, tileZ(r)); s.update(rig.camera, pitch); });
  }
  const p = m.pup;
  if (p) {
    const tx = tileX(p.c), tz = tileZ(p.r) + .12; if (pupX == null) { pupX = tx; pupZ = tz; }
    const moving = Math.abs(tx - pupX) > .02 || Math.abs(tz - pupZ) > .02; pupX += (tx - pupX) * Math.min(1, dt / 90); pupZ += (tz - pupZ) * Math.min(1, dt / 90);
    pupHopT = Math.max(0, pupHopT - dt / 260); pupSprite.lift = Math.sin(pupHopT * Math.PI) * 10;
    pupSprite.root.visible = p.hp > 0 && (!p.gone || Math.abs(tx - pupX) > .05);
    pupSprite.face(moving && tx < pupX - .02); pupSprite.setFrame(moving ? (time / 90 | 0) % 2 : (time / 500 | 0) % 6 === 5 ? 1 : 0);
    pupSprite.root.position.set(pupX, 0, pupZ); pupHurt = Math.max(0, pupHurt - dt / 200);
    pupSprite.update(rig.camera, pitch); pupSprite.mat.emissiveIntensity = T.spriteGlow + pupHurt * 1.6;
  }
  const bar = (v, max) => `<span class="mbar"><i style="width:${Math.max(0, Math.min(100, v / max * 100)).toFixed(1)}%"></i></span>`;
  let h = `<b>${g.n || ''}</b>`;
  if (m.ammo != null) h += `<em>${g.cannons ? 'Shots' : 'Arrows'} left <strong>${m.ammo}</strong> / ${m.ammoMax}</em>${bar(m.ammo, m.ammoMax)}`;
  if (p) h += `<em>Pup <strong>${Math.ceil(p.hp)}</strong> / ${p.max} HP · ${p.gone ? 'safe' : `column ${p.c + 1}, runs in ${(Math.max(0, p.t) / 1000).toFixed(1)} s`}</em>${bar(p.hp, p.max)}`;
  if (h !== miniHtml) { miniHtml = h; miniEl.innerHTML = h; }
}
const fpsEl = document.createElement('div'); fpsEl.className = 'fps'; fpsEl.hidden = true; stageEl.append(fpsEl);
let fpsLast = 0, fpsMs = 16.7, fpsShown = 0;
function fpsTick(now) {
  const d = fpsLast ? now - fpsLast : 16.7; fpsLast = now; fpsMs += (Math.min(250, d) - fpsMs) * .05;
  fpsEl.hidden = !T.showFps; if (!T.showFps || now - fpsShown < 250) return; fpsShown = now;
  fpsEl.textContent = `${Math.round(1000 / fpsMs)} fps · ${fpsMs.toFixed(1)} ms · ${RES.s}×`;
}
const cardsBtn = document.getElementById('cardsBtn');
cardsBtn.addEventListener('click', () => { cardsBtn.blur();
  if (screens.overlay === 'cardbase' || screens.overlay === 'cardInfo') { while (screens.overlay === 'cardInfo' || screens.overlay === 'cardbase') screens.pop(); return; }
  screens.push('cardbase', { onBack: () => screens.pop() }); });
director = createDirector({ el: document.getElementById('director'), btn: document.getElementById('sceneBtn'), cues, player,
  known: { enemies: Object.keys(ENEMIES), events: Object.keys(EVENTS), sfx: Object.keys(SFX), floors: NROWS, acts: ACTS.length, enemyNames: Object.fromEntries(Object.entries(ENEMIES).map(([k, e]) => [k, e.name])),
    eventNames: Object.fromEntries(Object.entries(EVENTS).map(([k, e]) => [k, e.title])), looks: ['kit', ...Object.keys(VARIANTS), 'shadow'], poses: Object.keys(sheet.meta.anims) } });
setMode('screen');
runner.menu();
document.getElementById('loading').hidden = true;
requestAnimationFrame(frame);
