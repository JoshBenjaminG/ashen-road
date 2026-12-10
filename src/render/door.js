/* The treasure door, drawn in code as a little sprite sheet for Sprite (sprite.js): an arched wooden door in a stone
   frame, with iron bands, gold studs and a ring. Frame 0 is whole; frame 1 is cracked, after its first hit.
   Hard-edged pixel art with ordered dithering, like the rest of the cast. */
import { bayer } from '../stage/pixeltex.js';

const DW = 26, DH = 40;                                // art pixels; Kit is 48 tall
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
const C = {
  out: hex('#140e12'), stoneD: hex('#3c3842'), stone: hex('#6b6570'), stoneL: hex('#8d8792'),
  woodD: hex('#3a241a'), wood: hex('#5e3d2a'), woodL: hex('#7a5236'), seam: hex('#24160f'),
  iron: hex('#2b2a30'), ironL: hex('#55535c'), gold: hex('#e0bf62'), goldD: hex('#8a6a2a'), hole: hex('#0d090c'),
};
const CX = 12.5, R = 12.5, RI = 9.2, TOPI = 3.2;      // the arch's centre and radii; the door sits inset in the stone

function pixel(x, y, cracked) {
  const px = x + .5, py = y + .5;
  const inArch = (r, inset) => py >= CX ? px >= inset && px <= DW - inset : Math.hypot(px - CX, py - CX) <= r;
  if (!inArch(R, 0) || y >= DH) return null;
  if (!inArch(R - 1, 1) || y === DH - 1) return C.out;                                    // outline
  const door = inArch(RI, TOPI) && y < DH - 3;
  if (!door) {                                                                           // the stone frame: blocks and light from the top left
    const blk = py < CX ? Math.floor((Math.atan2(py - CX, px - CX) + Math.PI) * 3) % 2 : Math.floor(y / 5) % 2;
    if (y >= DH - 3) return y === DH - 3 ? C.stoneL : C.stoneD;                            // the sill
    const edge = !inArch(RI + 1, TOPI - 1);
    const lit = px < CX ? .7 : .35;
    return (py >= CX && y % 5 === 0) || (blk && bayer(x, y) > .85) ? C.stoneD : edge && bayer(x, y) < lit ? C.stoneL : C.stone;
  }
  if (!inArch(RI - .9, TOPI + .9)) return C.out;                                          // the door's own dark edge
  if (cracked) {                                                                          // a split down the planks and a punched-out corner
    const crack = Math.abs(px - (11 + Math.sin(py * .9) * 1.6 + (py - 20) * .18)) < .9 && py > 8 && py < 33;
    const chip = Math.hypot(px - 8, py - 30) < 2.6 || Math.hypot(px - 16.5, py - 9) < 1.8;
    if (chip) return C.hole; if (crack) return C.hole;
    const off = px - (11 + Math.sin(py * .9) * 1.6 + (py - 20) * .18);                  // splintered edges: pale on one side, dark on the other
    if (py > 8 && py < 33 && off > 0 && off < 1.8) return C.woodL;
    if (py > 8 && py < 33 && off < 0 && off > -1.8 && bayer(x, y) > .3) return C.woodD;
    if (Math.hypot(px - 8, py - 30) < 3.6 || Math.hypot(px - 16.5, py - 9) < 2.8) return C.woodL;
  }
  const band = (y >= 12 && y <= 13) || (y >= 28 && y <= 29);
  if (band) { if ((x - 5) % 4 === 0 && y % 2 === 0) return C.gold; return y % 2 ? C.iron : C.ironL; }
  const ring = Math.hypot(px - 17.5, py - 21.5); if (ring > 1.1 && ring < 2.3) return py < 21.5 ? C.gold : C.goldD;   // the ring pull
  if (x === 17 && y === 19) return C.goldD;
  if ((x - 4) % 4 === 0) return C.seam;                                                   // plank seams
  const shade = (x - 4) % 4 === 1 ? .75 : (x - 4) % 4 === 3 ? .2 : .45;                  // each plank lit from the left
  const grain = (y * 7 + (x >> 2) * 13) % 11 === 0;
  return grain ? C.woodD : bayer(x, y) < shade ? C.woodL : bayer(x, y) < shade + .4 ? C.wood : C.woodD;
}

/* { meta, img } in the shape loadSheet gives, with one anim (idle) whose cells are the two frames */
export function doorSheet() {
  const c = document.createElement('canvas'); c.width = DW * 2 + 3; c.height = DH + 2;
  const ctx = c.getContext('2d'), img = ctx.createImageData(c.width, c.height);
  for (let f = 0; f < 2; f++) for (let y = 0; y < DH; y++) for (let x = 0; x < DW; x++) {
    const p = pixel(x, y, f === 1); if (!p) continue;
    const i = ((y + 1) * c.width + 1 + f * (DW + 1) + x) * 4; img.data.set(p, i);
  }
  ctx.putImageData(img, 0, 0);
  const frame = f => ({ x: 1 + f * (DW + 1), y: 1, w: DW, h: DH, ax: DW / 2, ay: DH });
  return { img: c, meta: { atlas: { w: c.width, h: c.height }, frames: [frame(0), frame(1)], anims: { idle: { cells: [0] } }, palette: {} } };
}
