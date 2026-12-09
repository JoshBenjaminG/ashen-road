/* Stage 2: a fight on the ash road. Kit (the Brawler, with a few extra cards) against a Hollow Conscript.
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
const kitSprite = new Sprite(sheet), V = VARIANTS.conscript;
const foeSprite = new Sprite(sheet, { flip: true, swap: V.swap, scale: V.scale });
stage.scene.add(kitSprite.root, foeSprite.root);
const view = createFightView({ scene: stage.scene, stage, air, rig, sheet, kitSprite, foeSprite, input, sfx: SFX });
const hud = createHud({ stageEl, handEl: document.getElementById('hand'), canvas, pipe, rig, icons: CARD_ICONS });

const mods = { ...attrMods(KIT.attrs), ...KIT.perk.mods };
let fight = null, restartT = 0;
function newFight() {
  view.reset();
  fight = createFight({ cards: CARDS, fusions: FUSIONS, deck: TRIAL_DECK.map(id => copy(id, CARDS)), enemyDef: ENEMIES.conscript,
    mods, hp: KIT.maxHp, maxHp: KIT.maxHp, flasks: KIT.flasks });
  restartT = 0; window.__hd.fight = fight;
}
window.__hd = { T, rig, pipe, kitSprite, foeSprite };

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
