/* Stage 1: the ash road with Kit on it. Kit moves on her 3x3 with Battle Network timing; a Hollow Conscript (Kit,
   recoloured) wanders the enemy's side. Logic runs on a fixed 60 Hz step; drawing runs every frame. */
import * as THREE from 'three';
import { T, buildRack } from './tuning.js';
import { createPipeline } from './render/pipeline.js';
import { createCameraRig } from './camera.js';
import { buildAshRoad } from './stage/ashroad.js';
import { createAir } from './render/particles.js';
import { loadSheet, Sprite } from './render/sprite.js';
import { createMover, DIRS } from './combat/movement.js';
import { tileX, tileZ, PLAYER_COLS, ENEMY_COLS } from './combat/grid.js';
import { createInput } from './input.js';
import { VARIANTS } from '../content/variants.js';

const STEP = 1000 / 60;
const canvas = document.getElementById('stage');
const pipe = createPipeline(canvas);
new ResizeObserver(() => pipe.resize()).observe(canvas);

const stage = buildAshRoad();
const rig = createCameraRig();
const air = createAir(stage.scene, stage.braziers);
const input = createInput(window);
const rackEl = document.getElementById('rack');
buildRack(rackEl);
document.getElementById('rackBtn').addEventListener('click', () => { rackEl.hidden = !rackEl.hidden; });

const sheet = await loadSheet('assets/kit');
const A = sheet.meta.anims;

/* a fighter: a mover (the rules) and a sprite (the look) */
function fighter(c, r, cols, opts) {
  const sprite = new Sprite(sheet, opts), mover = createMover(c, r, cols);
  stage.scene.add(sprite.root);
  return { sprite, mover, idleOff: Math.random() * 1000, lean: 0 };
}
const kit = fighter(1, 1, PLAYER_COLS, {});
const foe = fighter(4, 1, ENEMY_COLS, { flip: true, swap: VARIANTS.conscript.swap, scale: VARIANTS.conscript.scale });
let foeWait = 1800;

function place(f, time) {
  const m = f.mover, s = f.sprite;
  let x = tileX(m.c), z = tileZ(m.r), lift = 0, cell;
  if (m.phase === 'out') {                            // the leap: still on the old panel, rising toward the new one
    const [dc, dr] = DIRS[m.mv.dir]; x += dc * .14; z += dr * .1; lift = 3; cell = A.step.cells[0];
  } else if (m.phase === 'in') cell = A.step.cells[1];
  else if (m.phase === 'end') cell = A.step.cells[2];
  else { const ic = A.idle.cells; cell = ic[Math.floor((time + f.idleOff) / A.idle.ms) % ic.length]; }
  if (m.bump > 0) { const k = Math.sin(m.bump / 120 * Math.PI) * .07; x += m.bumpDir[0] * k; z += m.bumpDir[1] * k; }
  s.setFrame(cell); s.lift = lift;
  s.root.position.set(x, 0, z);
}

function tick(dt, time) {
  const inp = input.poll();
  if (inp.pressed.includes('push')) rig.push(new THREE.Vector3(kit.sprite.root.position.x, .45, kit.sprite.root.position.z));
  if (inp.pressed.includes('rack')) rackEl.hidden = !rackEl.hidden;
  kit.mover.update(dt, inp.dirPressed, inp.held);
  // the stand-in enemy wanders its side so the stage has life
  foeWait -= dt;
  const want = foeWait <= 0 && !foe.mover.busy() ? Object.keys(DIRS)[Math.random() * 4 | 0] : null;
  if (want) foeWait = 1600 + Math.random() * 1200;
  foe.mover.update(dt, want ? [want] : [], null);
  for (const f of [kit, foe]) for (const e of f.mover.events.splice(0)) {
    if (e.k === 'land') air.puff(tileX(e.c), tileZ(e.r));
    if (e.k === 'bump' && f === kit) rig.shake(.25);
  }
}

let last = performance.now(), acc = 0, time = 0;
function frame(now) {
  const dt = Math.min(100, now - last); last = now; acc += dt;
  while (acc >= STEP) { acc -= STEP; time += STEP; tick(STEP, time); }
  const pitch = rig.update(dt, time);
  stage.update(dt, time, rig.camera);
  air.update(dt, time);
  place(kit, time); place(foe, time);
  kit.sprite.update(rig.camera, pitch); foe.sprite.update(rig.camera, pitch);
  pipe.render(stage.scene, rig.camera, rig.focusDist());
  requestAnimationFrame(frame);
}
document.getElementById('loading').hidden = true;
requestAnimationFrame(frame);

window.__hd = { T, kit, foe, rig, pipe };            // for the test scripts
