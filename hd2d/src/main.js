/* Stage 3: fights on the ash road. Kit (the Brawler, with a few extra cards) against any enemy: the five normal ones,
   the Cindermarch Captain (elite) or the Ashen Revenant (boss), picked in the header.
   The rules (combat/fight.js) run on a fixed 60 Hz step; the 3D view (render/fightview.js) and the HUD (ui/hud.js)
   read the fight and react to its events. R restarts; N wins the fight at once (testing). */
import { T, buildRack } from './tuning.js';
import { createPipeline } from './render/pipeline.js';
import { createCameraRig } from './camera.js';
import { buildAshRoad } from './stage/ashroad.js';
import { createAir } from './render/particles.js';
import { loadSheet, Sprite } from './render/sprite.js';
import { createFightView } from './render/fightview.js';
import { createHud } from './ui/hud.js';
import { createFight } from './combat/fight.js';
import { copy } from './combat/poker.js';
import { createInput } from './input.js';
import { SFX } from './audio.js';
import { CARDS, FUSIONS, CARD_ICONS } from '../content/cards.js';
import { ENEMIES } from '../content/enemies.js';
import { VARIANTS } from '../content/variants.js';
import { KIT, TRIAL_DECK, attrMods } from '../content/kit.js';

const STEP = 1000 / 60;
const canvas = document.getElementById('stage'), stageEl = canvas.parentElement;
const pipe = createPipeline(canvas);
new ResizeObserver(() => pipe.resize()).observe(canvas);
const stage = buildAshRoad(), rig = createCameraRig(), air = createAir(stage.scene, stage.braziers), input = createInput(window);
const rackEl = document.getElementById('rack'); buildRack(rackEl);
document.getElementById('rackBtn').addEventListener('click', () => { rackEl.hidden = !rackEl.hidden; });

const sheet = await loadSheet('assets/kit');
const kitSprite = new Sprite(sheet);
stage.scene.add(kitSprite.root);
const view = createFightView({ scene: stage.scene, stage, air, rig, sheet, kitSprite, input, sfx: SFX });
const hud = createHud({ stageEl, handEl: document.getElementById('hand'), canvas, pipe, rig, icons: CARD_ICONS });

// the opponent: picked in the header, remembered in this browser
const ORDER = ['conscript', 'gravepicker', 'keybearer', 'sapper', 'lancer', 'captain', 'revenant'];
const foeSel = document.getElementById('foeSel');
foeSel.innerHTML = ORDER.map(id => `<option value="${id}">${ENEMIES[id].tier === 'boss' ? 'Boss: ' : ENEMIES[id].tier === 'elite' ? 'Elite: ' : ''}${ENEMIES[id].name}</option>`).join('');
let foeId = 'conscript'; try { const k = localStorage.getItem('ashenHD.foe'); if (ENEMIES[k]) foeId = k; } catch (e) {}
foeSel.value = foeId;
foeSel.addEventListener('change', () => { foeId = foeSel.value; try { localStorage.setItem('ashenHD.foe', foeId); } catch (e) {} foeSel.blur(); newFight(); });
const sprites = {};                                    // one recoloured sprite per enemy, made the first time it fights
function foeSpriteFor(id) {
  if (!sprites[id]) { const V = VARIANTS[id]; sprites[id] = new Sprite(sheet, { flip: true, swap: V.swap, scale: V.scale }); }
  return sprites[id];
}

const mods = { ...attrMods(KIT.attrs), ...KIT.perk.mods };
let fight = null, restartT = 0, foeSprite = null;
function newFight() {
  view.reset();
  if (foeSprite) stage.scene.remove(foeSprite.root);
  foeSprite = foeSpriteFor(foeId); stage.scene.add(foeSprite.root);
  view.setFoe(foeSprite, VARIANTS[foeId]); hud.setFoeScale(VARIANTS[foeId].scale || 1); window.__hd.foeSprite = foeSprite;
  fight = createFight({ cards: CARDS, fusions: FUSIONS, deck: TRIAL_DECK.map(id => copy(id, CARDS)), enemyDef: ENEMIES[foeId],
    mods, hp: KIT.maxHp, maxHp: KIT.maxHp, flasks: KIT.flasks });
  restartT = 0; window.__hd.fight = fight;
}
window.__hd = { T, rig, pipe, kitSprite, newFight, setFoe(id) { foeSel.value = id; foeSel.dispatchEvent(new Event('change')); } };

function press(a) {
  if (a === 'restart') return newFight();
  if (a === 'win') return fight.devEnd(true);
  if (a === 'push') return rig.push(kitSprite.root.position.clone().setY(.45));
  if (a === 'rack') { rackEl.hidden = !rackEl.hidden; return; }
  if (a.startsWith('__cur')) { fight.draft.cur = +a.slice(5); return; }
  if (fight.draft.open && (a === 'up' || a === 'down')) return;
  fight.press(a);
}
hud.setPress(press);

function tick(dt) {
  const inp = input.poll();
  for (const a of inp.pressed) press(a);
  for (const a of inp.released) fight.release(a);
  fight.update(dt, fight.draft.open ? [] : inp.dirPressed, fight.draft.open ? null : inp.held);
  if (fight.over) { restartT += dt; if (restartT > 2600) newFight(); }
}

let last = performance.now(), acc = 0, time = 0;
function frame(now) {
  const dt = Math.min(100, now - last); last = now; acc += dt;
  while (acc >= STEP) { acc -= STEP; time += STEP; tick(STEP); }
  for (const e of fight.events.splice(0)) { view.onEvent(e, fight); hud.onEvent(e, fight); }
  const pitch = rig.update(dt, time);
  stage.update(dt, time, rig.camera);
  air.update(dt, time);
  view.update(fight, dt, time);
  kitSprite.update(rig.camera, pitch); foeSprite.update(rig.camera, pitch);
  hud.update(fight, dt, time);
  pipe.render(stage.scene, rig.camera, rig.focusDist());
  requestAnimationFrame(frame);
}
newFight();
document.getElementById('loading').hidden = true;
requestAnimationFrame(frame);
