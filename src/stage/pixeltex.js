/* Pixel-art textures drawn in code: hard pixels, a few shades per material, Bayer-dithered gradients.
   Every texture is drawn at about one texel per screen pixel on the board, so the world matches Kit's pixels. */
import * as THREE from 'three';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (BAYER[(x & 3) + (y & 3) * 4] + .5) / 16;

export function rng(seed) {                       // small seeded generator (mulberry32)
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* smooth value noise on a wrapping grid of `cell` px, so textures tile */
export function noise2(w, h, cell, rand) {
  const gw = Math.ceil(w / cell), gh = Math.ceil(h / cell), g = [];
  for (let i = 0; i < gw * gh; i++) g.push(rand());
  const at = (x, y) => g[((y % gh + gh) % gh) * gw + ((x % gw + gw) % gw)];
  const s = t => t * t * (3 - 2 * t);
  return (x, y) => { const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = s(fx - x0), ty = s(fy - y0);
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx, b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx;
    return a + (b - a) * ty; };
}

export const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/* draw w x h pixels: fn(x, y) returns a palette index (dithered by the caller) or a [r,g,b,a] */
export function paint(w, h, fn) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'), img = ctx.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = fn(x, y), i = (y * w + x) * 4;
    d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = v.length > 3 ? v[3] : 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/* pick a shade from a ramp with ordered dithering: t in 0..1 */
export const ramp = (pal, t, x, y) => { const n = pal.length - 1, f = Math.max(0, Math.min(n, t * n)), i = Math.floor(f);
  return pal[Math.min(n, i + (f - i > bayer(x, y) ? 1 : 0))]; };

export function texture(canvas, { repeat = [1, 1], wrap = true, mip = true } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = mip ? THREE.NearestMipmapNearestFilter : THREE.NearestFilter;
  t.generateMipmaps = mip;
  if (wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

/* one flagstone: worn slab, bevelled edges, cracks and ash in the joints. side 'player' is cool steel, 'enemy' rust */
export function flagstone(seed, side) {
  const r = rng(seed), S = 52;
  const pal = (side === 'player' ? ['#262a31', '#353b44', '#454d57', '#58626c', '#6d7882'] : ['#2c2423', '#3d302c', '#4f3d36', '#634b41', '#78594b']).map(hex);
  const n1 = noise2(S, S, 13, r), n2 = noise2(S, S, 5, r);
  const cracks = new Set();
  for (let k = 0; k < 2 + (r() * 3 | 0); k++) {           // cracks: short random walks from an edge or a point
    let x = r() * S | 0, y = r() * S | 0, dx = r() < .5 ? 1 : -1, dy = r() < .5 ? 1 : -1;
    for (let s = 0; s < 8 + r() * 18; s++) { cracks.add(x + y * S); if (r() < .55) x += dx; else y += dy; if (r() < .12) dx = -dx; x = Math.max(2, Math.min(S - 3, x)); y = Math.max(2, Math.min(S - 3, y)); }
  }
  return paint(S, S, (x, y) => {
    const e = Math.min(x, y, S - 1 - x, S - 1 - y);
    let t = .35 + .35 * n1(x, y) + .22 * n2(x, y) - .15 * Math.hypot(x - S / 2, y - S / 2) / S;
    if (e <= 1) return pal[0];                                                // the joint: two pixels
    if (e === 2) t += (x < S / 2 && y < S / 2) || y === 2 ? .25 : -.2;       // bevel: lit top-left, shaded bottom-right
    if (cracks.has(x + y * S)) return pal[0];
    if (cracks.has(x - 1 + y * S) || cracks.has(x + (y - 1) * S)) t += .18;   // the crack's lit lip
    if (n2(x * 3, y * 3) > .8 && bayer(x, y) > .5) return [128, 120, 118];   // ash caught in the stone
    return ramp(pal, t, x, y);
  });
}

export function flagSides(side) {                     // the slab's edges: plain darker stone
  const pal = (side === 'player' ? ['#1d2026', '#2a2f36', '#363c45'] : ['#221b1a', '#30251f', '#3d2f29']).map(hex);
  const r = rng(side === 'player' ? 7 : 8), n = noise2(16, 8, 4, r);
  return paint(16, 8, (x, y) => ramp(pal, .2 + .7 * n(x, y) - y * .04, x, y));
}

export function road(seed = 3) {                      // packed ash and broken cobbles under the board
  const r = rng(seed), S = 64, pal = ['#1c1819', '#272123', '#332b2c', '#40383a', '#4f4647'].map(hex);
  const n1 = noise2(S, S, 16, r), n2 = noise2(S, S, 4, r);
  const stones = []; for (let k = 0; k < 14; k++) stones.push([r() * S, r() * S, 3 + r() * 5]);
  return paint(S, S, (x, y) => {
    let t = .3 + .35 * n1(x, y) + .25 * n2(x, y);
    for (const [sx, sy, sr] of stones) { const dx = Math.min(Math.abs(x - sx), S - Math.abs(x - sx)), dy = Math.min(Math.abs(y - sy), S - Math.abs(y - sy)), d = Math.hypot(dx, dy * 1.3);
      if (d < sr) { t = d > sr - 1 ? .05 : .55 + .3 * (1 - d / sr) - (dy > 0 && y > sy ? .1 : 0); break; } }
    return ramp(pal, t, x, y);
  });
}

export function ash(seed = 4) {                       // the grey ash fields
  const r = rng(seed), S = 64, pal = ['#2b282d', '#3a363b', '#4b464a', '#5e585a', '#736c6b', '#8a8280'].map(hex);
  const n1 = noise2(S, S, 22, r), n2 = noise2(S, S, 6, r), n3 = noise2(S, S, 2, r);
  return paint(S, S, (x, y) => {
    let t = .25 + .45 * n1(x, y) + .2 * n2(x, y) + .12 * n3(x, y);
    if (n3(x + 17, y + 5) > .86) t -= .3;               // cinders
    if (n3(x * 7 + 3, y * 5) > .97 && bayer(x, y) > .8) return [214, 110, 48];  // a rare live ember
    return ramp(pal, t, x, y);
  });
}

export function bark(seed = 5) {
  const r = rng(seed), pal = ['#120f10', '#1d1818', '#2a2322', '#3a302d'].map(hex), n = noise2(16, 32, 3, r);
  return paint(16, 32, (x, y) => ramp(pal, .3 + .5 * n(x * .5, y * 2) + (x % 5 === 0 ? -.3 : 0), x, y));
}

export function stone(seed = 6) {
  const r = rng(seed), pal = ['#1f1c22', '#2c2830', '#3a353e', '#4a444e', '#5c5560'].map(hex);
  const n1 = noise2(32, 32, 8, r), n2 = noise2(32, 32, 3, r);
  return paint(32, 32, (x, y) => ramp(pal, .3 + .4 * n1(x, y) + .25 * n2(x, y) - ((y % 11 === 0) ? .3 : 0), x, y));
}

/* dusk sky: deep violet overhead to an ember band at the horizon, a few stars and a pale moon */
export function sky(seed = 9) {
  const r = rng(seed), w = 640, h = 96;
  const pal = ['#0d0b14', '#151122', '#1f1830', '#2d1f3a', '#46263d', '#6a2f39', '#953f33', '#c2582a', '#e07a35'].map(hex);
  const stars = new Set(); for (let k = 0; k < 120; k++) stars.add((r() * w | 0) + (r() * h * .5 | 0) * w);
  const mx = w * .68, my = h * .34, mr = 7;
  return paint(w, h, (x, y) => {
    const dm = Math.hypot(x - mx, y - my);
    if (dm < mr) return dm < mr - 1 || bayer(x, y) > .4 ? (x - mx + y - my < -6 ? [236, 230, 216] : [206, 200, 196]) : [150, 140, 150];
    if (stars.has(x + y * w)) return [200, 196, 220];
    let t = Math.pow(y / h, 1.5) * 1.05 + Math.max(0, .16 - dm / 300);        // brighter near the horizon and the moon
    return ramp(pal, t, x, y);
  });
}

/* a silhouette layer on transparency: distant mountains, or ruined towers with a few lit windows */
export function skyline(kind, seed) {
  const r = rng(seed), w = 512, h = 96;
  const col = kind === 'mountains' ? hex('#1a1424') : hex('#120e17'), lit = [255, 138, 42];
  const prof = new Float32Array(w); const n = noise2(w, 1, kind === 'mountains' ? 64 : 24, r), n2 = noise2(w, 1, 9, r);
  for (let x = 0; x < w; x++) prof[x] = kind === 'mountains' ? h * (.25 + .45 * n(x, 0) + .12 * n2(x, 0)) : h * (.12 + .1 * n(x, 0));
  const towers = [], windows = new Set();
  if (kind === 'ruins') for (let k = 0; k < 9; k++) {
    const x0 = r() * w | 0, tw = 6 + (r() * 14 | 0), th = h * (.35 + r() * .5);
    towers.push([x0, tw, th, r()]);
    for (let q = 0; q < 2; q++) if (r() < .5) windows.add((x0 + 2 + (r() * (tw - 4) | 0)) + ((h - th + 4 + (r() * th * .5 | 0)) | 0) * w);
  }
  return paint(w, h, (x, y) => {
    let top = h - prof[x];
    for (const [x0, tw, th, b] of towers) if (x >= x0 && x < x0 + tw) {
      let t = h - th; if (b > .5 && x > x0 + tw * .6) t += (x - x0 - tw * .6) * 2;   // a broken top
      if ((x - x0) % 5 === 2 && y < t + 3) t += 3;                                       // crenels
      top = Math.min(top, t);
    }
    if (y < top) return [0, 0, 0, 0];
    if (windows.has(x + y * w) || windows.has(x + (y - 1) * w)) return lit;
    return col;
  });
}

/* four frames of a brazier flame, side by side (16 x 24 each) */
export function flame(seed = 11) {
  const r = rng(seed), fw = 16, fh = 24, pal = [[120, 30, 18], [194, 80, 28], [236, 100, 24], [255, 138, 42], [255, 208, 120], [255, 244, 214]];
  const n = noise2(fw * 4, fh * 2, 4, r);
  return paint(fw * 4, fh, (x, y) => {
    const f = x / fw | 0, lx = x % fw - fw / 2 + .5, ly = fh - y;
    const wob = (n(x * 1.3 + f * 7, y * .7 + f * 5) - .5) * 5, width = (fh - ly) / fh * 7 * Math.min(1, ly / 6) + 1;
    const d = Math.abs(lx - wob * (ly / fh)) / width;
    if (d > 1 || ly < 1) return [0, 0, 0, 0];
    const t = (1 - d) * .8 + (1 - ly / fh) * .5 - (n(x * 2, y * 2 + f * 9) - .5) * .4;
    if (t < .15) return [0, 0, 0, 0];
    return [...ramp(pal, t, x, y), 255];
  });
}

/* a soft round contact shadow (alpha only), dithered */
export function blob() {
  const S = 32;
  return paint(S, S, (x, y) => { const d = Math.hypot((x - S / 2 + .5) / (S / 2), (y - S / 2 + .5) / (S / 2));
    return [0, 0, 0, d < 1 && (1 - d) * 1.4 > bayer(x, y) ? 150 : 0]; });
}

/* the menu's night sky: near black overhead, a cold navy band at the horizon, and sparse stars (no moon: it's its own disc) */
export function nightSky(seed = 31) {
  const r = rng(seed), w = 1024, h = 256;
  const pal = ['#020207', '#04050c', '#070912', '#0b0e1b', '#111628', '#182036', '#202a44'].map(hex);
  const stars = new Map(); for (let k = 0; k < 340; k++) stars.set((r() * w | 0) + (r() * h * .72 | 0) * w, r());
  return paint(w, h, (x, y) => {
    const s = stars.get(x + y * w);
    if (s != null) return s > .85 ? [214, 220, 240] : s > .5 ? [120, 128, 160] : [70, 76, 104];
    return ramp(pal, Math.pow(y / h, 2.2) * 1.05, x, y);
  });
}

/* the moon: a pale disc, its seas and craters, a dithered limb; transparent outside */
export function moon(seed = 33) {
  const r = rng(seed), S = 56, R = S / 2 - 1;
  const pal = ['#5a5d6e', '#7d8092', '#a3a5b2', '#c9c9cc', '#e6e3da', '#f6f2e6'].map(hex);
  const seas = noise2(S, S, 14, r), fine = noise2(S, S, 4, r);
  const craters = Array.from({ length: 9 }, () => [r() * S, r() * S, 1.5 + r() * 3.5]);
  return paint(S, S, (x, y) => {
    const dx = x - S / 2 + .5, dy = y - S / 2 + .5, d = Math.hypot(dx, dy) / R;
    if (d > 1) return [0, 0, 0, 0];
    let t = .92 - Math.pow(d, 3) * .45 - (dx + dy) / (R * 6);            // limb darkening, lit a little from the upper left
    t -= Math.max(0, seas(x, y) - .52) * 1.6 + (fine(x, y) - .5) * .12;
    for (const [cx, cy, cr] of craters) { const k = Math.hypot(x - cx, y - cy) / cr; if (k < 1) t -= k > .7 ? -.08 : .12; }
    return [...ramp(pal, t, x, y), 255];
  });
}

/* a soft radial glow (smooth, not pixel art: light may be soft). Used for the moon's halo and the sconces' bloom */
export function glow(size = 128, color = '#ffffff') {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, color); gr.addColorStop(.25, color + '66'); gr.addColorStop(1, color + '00');
  g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* the night road's cobbles: rounded setts in cool grey, dark joints, a few cracked or sunken; pale enough to catch moonlight */
export function cobbles(seed = 35) {
  const r = rng(seed), S = 64, pal = ['#1d1f28', '#2c303c', '#3d424f', '#515767', '#686f80', '#828a9c', '#9ba3b4'].map(hex);
  const n1 = noise2(S, S, 16, r), n2 = noise2(S, S, 3, r);
  const cells = []; for (let gy = 0; gy < 8; gy++) for (let gx = 0; gx < 6; gx++)   // staggered rows of setts
    cells.push([(gx + (gy & 1) * .5 + (r() - .5) * .25) * S / 6, (gy + .5 + (r() - .5) * .2) * S / 8, r()]);
  return paint(S, S, (x, y) => {
    let d1 = 1e9, d2 = 1e9, sh = 0;
    for (const [cx, cy, s] of cells) {
      const dx = Math.min(Math.abs(x - cx), S - Math.abs(x - cx)), dy = Math.min(Math.abs(y - cy), S - Math.abs(y - cy)), d = Math.hypot(dx * .9, dy * 1.25);
      if (d < d1) { d2 = d1; d1 = d; sh = s; } else if (d < d2) d2 = d;
    }
    const edge = d2 - d1;
    if (edge < 1.3) return ramp(pal, .05 + n2(x, y) * .1, x, y);                 // the joints, packed with ash
    let t = .42 + (sh - .5) * .3 + (n1(x, y) - .5) * .25 + (n2(x, y) - .5) * .12 + Math.min(.18, edge * .03);   // rounded tops catch more light
    if (sh < .08) t -= .22;                                                         // a sunken sett
    return ramp(pal, t, x, y);
  });
}
