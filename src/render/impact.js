/* Impact frames, as in anime: for a few frames at a big moment (a posture break, yours or the enemy's) the world
   vanishes and the fighters stand as hard silhouettes on a flat ground (black on white, its negative, or black on
   red), flickering between ink and negative, with impact lines bursting from where it happened; then the world slows
   down and eases back to full speed.
   During the frames everything in the scene but the fighters is hidden, the fog is off, the background is flat and
   the fighters are drawn black (paint(), after the fight view has set their look for the frame); the negative is a
   CSS invert on the game's canvas. The lines are a 480 x 270 pixel layer over the picture. The slow-down is a scale
   main.js applies to the world's clock. Tuning -> Impact frames has every number.
   createImpact({ stageEl, canvas, camera, scene, fighters }) -> { fire(worldPos, o), update(realDt), paint(), scale, style, active, stop() }
   o overrides the frames and the slow-down for one impact: { ms, flickMs, slow, slowMs, rampMs } (the final blows use their own rows) */
import * as THREE from 'three';
import { T } from '../tuning.js';
import { W as GW, H as GH } from './pipeline.js';
import { SPRITE_ZOOM } from './sprite.js';
import { retro } from '../audio.js';

let W = 480, H = 270;                                // the art grid's size, taken when an impact starts
// how long each flash holds before the flicker swaps: impactFlickMs, or this impact's own (koFlickMs, fallFlickMs)
const FILTER = { ink: 'grayscale(1) contrast(3)', negative: 'grayscale(1) contrast(3) invert(1)', red: '' };
const GROUND = { ink: 0xffffff, negative: 0xffffff, red: 0xb3141c };   // the negative is the ink, inverted
export const IMPACT_STYLES = ['ink', 'negative', 'red'];

export function createImpact({ stageEl, canvas, camera, scene, fighters = () => [] }) {
  const layer = document.createElement('canvas'); layer.className = 'impact'; layer.width = W; layer.height = H; layer.hidden = true;
  canvas.after(layer);                              // over the picture, under the HUD
  const g = layer.getContext('2d'); g.imageSmoothingEnabled = false;
  let cur = null;                                    // this impact's own numbers, when fire() was given them
  const FLICK = () => Math.max(17, cur && cur.flickMs != null ? cur.flickMs : T.impactFlickMs);
  let frameT = 0, slowT = 0, flickT = 0, phase = 0, at = { x: W / 2, y: H / 2 }, style = null, saved = null;
  let src = null, spokes = [];                       // the point it follows (a fighter's live position) and its lines, fixed per impact
  const CHEST = 24;                                  // art pixels above a fighter's feet: where the lines burst from
  const bg = new THREE.Color();
  function world(on) {                                // hide everything but the fighters, or put it all back
    if (!scene) return;
    if (on && !saved) {
      const keep = new Set(fighters().map(f => f.root));
      saved = { fog: scene.fog, bg: scene.background, vis: scene.children.map(o => [o, o.visible]), shadows: fighters().map(f => [f.shadow, f.shadow.visible]) };
      scene.fog = null; for (const o of scene.children) o.visible = keep.has(o);
      for (const f of fighters()) f.shadow.visible = false;
    }
    if (!on && saved) {
      scene.fog = saved.fog; scene.background = saved.bg; for (const [o, v] of saved.vis) o.visible = v; for (const [o, v] of saved.shadows) o.visible = v;
      for (const f of fighters()) f.mat.color.setHex(0xffffff);
      saved = null;
    }
  }

  /* where the lines burst from: the fighter's chest on screen, followed every frame as the camera moves (a zoom closes in
     during the frames); sprites are pixel-sized, so the chest is a fixed number of pixels above the feet, times the zoom */
  const _v = new THREE.Vector3();
  function aim() {
    if (!src || !camera) { at = { x: W / 2, y: H / 2 }; return; }
    _v.copy(src).project(camera); at = { x: (_v.x + 1) / 2 * W, y: (1 - _v.y) / 2 * H - CHEST * SPRITE_ZOOM.k };
  }
  /* the spokes, drawn once per impact (in each colour) on a stamp twice the screen's size around its middle; each frame
     just places the stamp on the point of impact, so following the fighter costs nothing (it used to redraw and
     re-threshold the whole layer every frame, which dropped frames while the camera closed in) */
  let stamps = {};
  function stamp(color) {
    if (stamps[color]) return stamps[color];
    const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
    const s = c.getContext('2d'); s.fillStyle = color;
    const far = Math.hypot(W, H) * 1.2, cx = W, cy = H;
    for (const { a, w, r0 } of spokes) {
      s.beginPath(); s.moveTo(Math.round(cx + Math.cos(a) * r0), Math.round(cy + Math.sin(a) * r0));
      s.lineTo(cx + Math.cos(a - w) * far, cy + Math.sin(a - w) * far); s.lineTo(cx + Math.cos(a + w) * far, cy + Math.sin(a + w) * far);
      s.closePath(); s.fill();
    }
    const img = s.getImageData(0, 0, c.width, c.height), d = img.data;   // hard pixels only: knock out the soft edges
    for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0;
    s.putImageData(img, 0, 0);
    return (stamps[color] = c);
  }
  function lines(color) {                             // spokes from the point of impact out past the screen's edge
    g.clearRect(0, 0, W, H); if (!T.impactLines) return;
    g.drawImage(stamp(color), Math.round(at.x - W), Math.round(at.y - H));
  }
  function look() {
    const base = IMPACT_STYLES[Math.max(0, Math.min(2, T.impactStyle | 0))];
    style = T.impactFlicker && base !== 'red' ? (phase % 2 ? (base === 'ink' ? 'negative' : 'ink') : base) : base;
    world(true); if (scene) scene.background = bg.setHex(GROUND[style]);
    canvas.style.filter = FILTER[style];
    lines(style === 'negative' ? '#ffffff' : '#000000');
  }
  function end() { style = null; world(false); canvas.style.filter = ''; layer.hidden = true; g.clearRect(0, 0, W, H); }

  return {
    /* a big moment at worldPos (a THREE.Vector3): the frames, then the slow-down */
    fire(worldPos, o = null) {
      if (W !== GW || H !== GH) { W = GW; H = GH; layer.width = W; layer.height = H; }   // the grid's shape now (full screen can change it)
      if (!T.impactOn) return;
      cur = o; const n = (k, d) => (o && o[k] != null ? o[k] : d);
      src = worldPos || null; aim();
      stamps = {}; spokes = Array.from({ length: 34 }, (_, k) => ({ a: (k / 34) * Math.PI * 2 + (Math.random() - .5) * .16, w: (.004 + Math.random() * .016) * Math.PI, r0: 26 + Math.random() * 46 }));
      frameT = n('ms', T.impactMs); flickT = FLICK(); phase = 0; slowT = n('slowMs', T.impactSlowMs) + n('rampMs', T.impactRampMs);
      if (frameT > 0) { layer.hidden = false; look(); retro('impact_frame_sting'); }   // a stark sting under the frames
    },
    update(dt) {                                      // real time: the frames and the slow-down don't slow themselves
      if (frameT > 0) {
        frameT -= dt; flickT -= dt;
        if (frameT <= 0) end(); else if (flickT <= 0) { flickT = FLICK(); phase++; look(); }
      }
      if (slowT > 0) slowT -= dt;
    },
    /* how fast the world runs now: 1, or slower just after an impact (held, then easing back) */
    get scale() {
      if (slowT <= 0) return 1;
      const s = Math.max(.02, Math.min(1, cur && cur.slow != null ? cur.slow : T.impactSlow)), ramp = cur && cur.rampMs != null ? cur.rampMs : T.impactRampMs;
      if (slowT > ramp || ramp <= 0) return s;
      const u = 1 - slowT / ramp; return s + (1 - s) * u * u;   // ease back in
    },
    /* during the frames: the fighters as solid black shapes (call after the fight view has drawn them) */
    paint() {
      if (!style) return;
      aim(); lines(style === 'negative' ? '#ffffff' : '#000000');   // the lines follow the fighter as the camera moves
      const keep = new Set(fighters().map(f => f.root));
      if (scene) for (const o of scene.children) o.visible = keep.has(o);   // the fight view shows its panels each frame: hide them again
      for (const f of fighters()) { f.mat.color.setHex(0x000000); f.mat.emissiveIntensity = 0; f.shadow.visible = false; }
    },
    get style() { return style; },
    get at() { return { ...at }; },                 // where the lines burst from, in art pixels (for tests)
    get active() { return frameT > 0 || slowT > 0; },
    stop() { frameT = 0; slowT = 0; end(); },
  };
}
