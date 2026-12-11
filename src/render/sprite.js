/* A 2D character in the 3D world: a card that leans back to face the camera, lit by the scene, with a contact shadow.
   Each frame of the atlas has an anchor (her hips and feet); the card stands that anchor on the character's spot.
   Pixels stay square and whole: the card is sized so one texel is one pixel of the 480x270 art grid at its distance
   (an s x s block at render scale s), and nudged each frame so its corner lands on a whole buffer pixel. */
import * as THREE from 'three';
import { T } from '../tuning.js';
import { W, H, RES } from './pipeline.js';
import { texture, blob } from '../stage/pixeltex.js';

export async function loadSheet(base) {
  const meta = await (await fetch(base + '.json')).json();
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = base + '.png'; });
  return { meta, img };
}

const hexRGB = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/* the atlas recoloured: swap maps palette roles to new hex colours */
export function recolour(sheet, swap) {
  const c = document.createElement('canvas'); c.width = sheet.img.width; c.height = sheet.img.height;
  const ctx = c.getContext('2d'); ctx.drawImage(sheet.img, 0, 0);
  if (!swap) return c;
  if (!swap.hairAccent && swap.hairDark) swap = { ...swap, hairAccent: swap.hairDark };   // Kit's orange tips: an enemy without its own takes its hair shade
  const img = ctx.getImageData(0, 0, c.width, c.height), d = img.data, map = new Map();
  for (const [role, from] of Object.entries(sheet.meta.palette)) if (swap[role]) map.set(hexRGB(from).join(','), hexRGB(swap[role]));
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const to = map.get(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); if (to) { d[i] = to[0]; d[i + 1] = to[1]; d[i + 2] = to[2]; } }
  ctx.putImageData(img, 0, 0); return c;
}

/* every sprite drawn bigger by this (the camera's held zoom on Kit's fall), in whole buffer pixels per texel */
export const SPRITE_ZOOM = { k: 1 };
let blobTex = null;
const _v = new THREE.Vector3(), _p = new THREE.Vector3();

export class Sprite {
  /* opts: { swap: palette roles -> hex, flip: face left, scale: size multiplier } */
  constructor(sheet, opts = {}) {
    this.sheet = sheet; this.flip = !!opts.flip; this.size = opts.scale || 1;
    const tex = texture(recolour(sheet, opts.swap), { wrap: false, mip: false });
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    this.tex = tex;
    this.mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: .5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex,
      emissiveIntensity: T.spriteGlow });
    this.card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat);
    this.card.castShadow = true;
    this.card.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .5 });
    this.pivot = new THREE.Group(); this.pivot.add(this.card);
    this.root = new THREE.Group(); this.root.add(this.pivot);
    if (!blobTex) blobTex = texture(blob(), { wrap: false, mip: false });
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(.62, .3), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: .8, color: 0x000000 }));
    this.shadow.rotation.x = -Math.PI / 2; this.shadow.position.y = .125; this.shadow.scale.setScalar(this.size); this.root.add(this.shadow);
    this.lift = 0; this.frame = -1; this.setFrame(sheet.meta.anims.idle.cells[0]);
  }

  setFrame(i) {
    if (i === this.frame) return; this.frame = i;
    const f = this.sheet.meta.frames[i], A = this.sheet.meta.atlas;
    this.f = f;
    const t = this.tex;
    if (this.flip) { t.repeat.set(-f.w / A.w, f.h / A.h); t.offset.set((f.x + f.w) / A.w, 1 - (f.y + f.h) / A.h); }
    else { t.repeat.set(f.w / A.w, f.h / A.h); t.offset.set(f.x / A.w, 1 - (f.y + f.h) / A.h); }
  }

  /* place the card for this camera: size, lean, and the whole-pixel nudge */
  update(camera, pitch) {
    const f = this.f; this.mat.emissiveIntensity = T.spriteGlow;
    this.root.getWorldPosition(_p);
    const dist = _v.copy(_p).sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3()));
    const m = this.size * SPRITE_ZOOM.k, k = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / H * m;   // world units per pixel
    this.pivot.rotation.x = -pitch;
    this.pivot.position.y = this.lift * k + .12;       // stand on the flagstone's top
    const ax = this.flip ? f.w - f.ax : f.ax;
    this.card.scale.set(f.w * k, f.h * k, 1);
    let cx = (f.w / 2 - ax) * k, cy = (f.ay - f.h / 2) * k;
    // whole pixels: project the anchor and round the card's top-left corner to the buffer's pixel grid
    this.card.position.set(0, 0, 0); this.pivot.updateMatrixWorld(true);
    _v.set(0, 0, 0).applyMatrix4(this.pivot.matrixWorld).project(camera);
    const S = RES.s, sx = ((_v.x * .5 + .5) * W - ax * m) * S, sy = ((-_v.y * .5 + .5) * H - f.ay * m) * S;
    cx += (Math.round(sx) - sx) / S * k / m; cy -= (Math.round(sy) - sy) / S * k / m;
    this.card.position.set(cx, cy, 0);
  }
}
