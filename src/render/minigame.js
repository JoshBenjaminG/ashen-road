import { bayer } from '../stage/pixeltex.js';

const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];

const PUP = {
  o: hex('#140e12'), F: hex('#c8915a'), L: hex('#e8bb80'), D: hex('#7a4a2a'), W: hex('#f0e6d6'), e: hex('#140e12'), n: hex('#2a1a16'), t: hex('#e06a6a'), g: hex('#ffffff'),
};
const PUP_ART = [
  [
    '....................',
    '..............oo....',
    '.............oDDo...',
    '............oFFFFoo.',
    '............oFegFFno',
    '.....o......oFFFFFo.',
    '....oFo....oLFFFtoo.',
    '....oFFooooLLFFFo...',
    '.....oFLLLLLLFFo....',
    '.....oFFFFFFFFFo....',
    '.....oFFWWWWWFFo....',
    '.....oFFoooooFFo....',
    '.....oFo.....oFo....',
    '.....oWo.....oWo....',
    '.....ooo.....ooo....',
  ],
  [
    '....................',
    '..............oo....',
    '.............oDDo...',
    '....o.......oFFFFoo.',
    '...oFo......oFegFFno',
    '...oFFo.....oFFFFFo.',
    '....oFFooooLFFFtoo..',
    '....oFLLLLLLLFFo....',
    '....oFFFFFFFFFFo....',
    '....oFFWWWWWWFFo....',
    '...oFFoooooooFFFo...',
    '..oFFo.......oFFo...',
    '.oWo..........oWo...',
    '.oo............oo...',
    '....................',
  ],
];

function sheetOf(frames, w, h, ax, pixel) {
  const c = document.createElement('canvas'); c.width = frames * (w + 1) + 1; c.height = h + 2;
  const ctx = c.getContext('2d'), img = ctx.createImageData(c.width, c.height);
  for (let f = 0; f < frames; f++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = pixel(f, x, y); if (!p) continue;
    img.data.set(p, ((y + 1) * c.width + 1 + f * (w + 1) + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  const frame = f => ({ x: 1 + f * (w + 1), y: 1, w, h, ax, ay: h });
  return { img: c, meta: { atlas: { w: c.width, h: c.height }, frames: Array.from({ length: frames }, (_, f) => frame(f)), anims: { idle: { cells: [0] } }, palette: {} } };
}

export function pupSheet() {
  const W = PUP_ART[0][0].length, H = PUP_ART[0].length;
  return sheetOf(PUP_ART.length, W, H, W / 2, (f, x, y) => { const k = PUP_ART[f][y][x]; return k === '.' ? null : PUP[k]; });
}

const CAN = {
  out: hex('#140e12'), iron: hex('#2b2a30'), ironM: hex('#45434c'), ironL: hex('#6b6874'), glint: hex('#9a96a4'),
  wood: hex('#5e3d2a'), woodL: hex('#7a5236'), woodD: hex('#3a241a'), gold: hex('#e0bf62'), bore: hex('#08060a'),
};
const CW = 28, CH = 20;
function cannonPixel(x, y) {
  const px = x + .5, py = y + .5;
  const wheel = Math.hypot(px - 16, py - 15);
  if (wheel <= 4.6) {
    if (wheel > 3.6) return CAN.out;
    if (wheel < 1.2) return CAN.gold;
    const a = Math.atan2(py - 15, px - 16), spoke = Math.abs(Math.sin(a * 3)) < .28;
    if (wheel > 2.8) return bayer(x, y) < .5 ? CAN.wood : CAN.woodD;
    return spoke ? CAN.woodL : null;
  }
  const carriage = px >= 9 && px <= 25 && py >= 9 && py <= 13 + (px - 9) * .12;
  if (carriage) { const edge = py < 10 || px > 24.4; return edge ? CAN.out : bayer(x, y) < .35 ? CAN.woodL : CAN.wood; }
  const breech = Math.hypot(px - 21, py - 7);
  const barrel = px >= 3 && px <= 21 && py >= 4 + (21 - px) * .04 && py <= 10 - (21 - px) * .04;
  const muzzle = px >= 1 && px <= 4.5 && py >= 3 && py <= 11;
  if (muzzle) { if (px < 2 || py < 4 || py > 10) return CAN.out; return py > 5.5 && py < 8.5 && px < 3.5 ? CAN.bore : CAN.ironM; }
  if (barrel || breech <= 3.4) {
    if ((barrel && (py < 5 || py > 9.2)) || (!barrel && breech > 2.6)) return CAN.out;
    if (Math.abs(px - 9) < .6 || Math.abs(px - 15) < .6) return CAN.gold;
    if (py < 6) return bayer(x, y) < .6 ? CAN.glint : CAN.ironL;
    if (py < 7.5) return CAN.ironL;
    return bayer(x, y) < .5 ? CAN.ironM : CAN.iron;
  }
  if (Math.hypot(px - 24.5, py - 7) < 1.4) return CAN.out;
  return null;
}
export function cannonSheet() { return sheetOf(1, CW, CH, CW / 2, (f, x, y) => cannonPixel(x, y)); }
