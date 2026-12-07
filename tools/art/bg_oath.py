"""[oath] The setup screen: a ruined apse where the knight swears the oath. Two braziers on
stone plinths at the sides, oath banners above them, the altar's lip across the bottom centre
with a tarnished-gold ring sigil. Light comes only from the two fires, so the middle (where the
cards are laid) falls off to near-black on its own."""
import math, numpy as np
from common import *
import scene

STONE = ['#07060a', '#0b0a0e', '#100e13', '#161318', '#1d181c', '#271e1f', '#342520', '#462f22', '#5e3d25', '#7d5029']
NIGHT = ['#0a0a12', '#0d0d17', '#11111d']
BR = ((70, 166), (410, 166))       # brazier light centres (flame base)
FLOOR = 204                         # where the back wall meets the floor


def sword_ring(xs, ys, cx, cy, r):
    """the oath sigil: a sword point-down, a ring set behind its guard like a halo"""
    gy = cy - 6                                                                           # guard height
    m = np.abs(np.hypot(xs - cx, ys - gy) - r) < 1.1                                      # ring
    m |= (np.abs(xs - cx) < 1.1) & (ys > gy - 8) & (ys < gy + 26)                          # grip + blade
    m |= (np.abs(xs - cx) < 2.1 - np.clip(ys - (gy + 22), 0, 9) * .3) & (ys >= gy + 2) & (ys < gy + 30)   # blade widens below the guard, tapers to the point
    m |= (np.abs(ys - gy) < 1) & (np.abs(xs - cx) < r + 3)                                # crossguard, wider than the ring
    m |= np.hypot(xs - cx, ys - (gy - 9)) < 1.8                                           # pommel
    return m


def build():
    C = Canvas(bg=STONE[0]); xs, ys = C.xs, C.ys
    # light: two fires, falling off fast enough to leave the centre dark
    Lw = np.zeros((VH, VW))
    for bx, by in BR:
        d = np.hypot((xs - bx) * .95, (ys - by) * 1.1)
        Lw = Lw + 7.4 * np.clip(1 - d / 172, 0, 1) ** 1.55
    for cx_ in (197, 283):                    # the two altar candles
        Lw = Lw + 2.6 * np.clip(1 - np.hypot(xs - cx_, (ys - 238) * 1.6) / 34, 0, 1) ** 1.5
    # back wall: large ashlar, ramp-lit
    course = ys // 12; off = (course % 2) * 13
    bid = course * 131 + (xs + off) // 26
    bv = (rng(201).random(bid.max() + 1)[bid] - .5) * .5
    wn = vnoise(VW, VH, 24, 202)
    base = 1.3 + bv + (wn - .5) * .6 - np.clip((40 - ys) / 40, 0, 1) * .8
    mortar = ((ys % 12) == 11) | (((xs + off) % 26) == 25)
    base = base - mortar * .7
    # three tall lancet windows in the apse (night sky, barely lighter than the wall)
    wins = np.zeros((VH, VW), bool); sills = np.zeros((VH, VW), bool)
    for cx, top, w in ((176, 52, 20), (240, 40, 24), (304, 52, 20)):
        r_ = w * .8
        pt = (np.hypot(xs - (cx - w / 2 + r_), ys - top - 14) < r_) & (np.hypot(xs - (cx + w / 2 - r_), ys - top - 14) < r_) & (ys < top + 14)
        wm = pt | ((np.abs(xs - cx + .5) < w / 2) & (ys >= top + 14) & (ys < 150))
        wins |= wm; sills |= ndimage.binary_dilation(wm, iterations=2) & ~wm
    base = np.where(sills, base + .7, base)
    # pillars at the edges with a lit inner face
    pil = np.zeros((VH, VW), bool)
    for (x0, x1, lit_left) in ((10, 34, False), (446, 470, True)):
        m = (xs >= x0) & (xs < x1) & (ys < FLOOR)
        u = (xs - x0) / (x1 - x0); cyl = np.sqrt(np.clip(1 - (2 * u - 1) ** 2, 0, 1))
        face = (1 - u) if lit_left else u
        base = np.where(m, .6 + cyl * .6 + face * 1.0, base); pil |= m
        for y in range(0, FLOOR, 24): base = np.where(m & (ys == y), base - .8, base)
    # floor: perspective flagstones toward a vanishing point above the centre
    fm = ys >= FLOOR
    vy = 120; t = (ys - vy) / (VH - vy)
    rows = np.floor(np.log(np.maximum(ys - vy, 1)) * 7).astype(int)
    fx = (xs - 240) / np.maximum(ys - vy, 1)
    cols_ = np.floor(fx * 6 + (rows % 2) * .5).astype(int)
    fid = rows * 61 + cols_
    fv = (rng(203).random(4096)[fid % 4096] - .5) * .5
    seam = np.zeros((VH, VW), bool)
    seam[1:] |= rows[1:] != rows[:-1]
    seam[:, 1:] |= cols_[:, 1:] != cols_[:, :-1]
    fbase = 1.4 + fv - seam * .8 - np.clip((ys - 236) / 30, 0, 1) * .8
    base = np.where(fm, fbase, base)
    base = np.where((ys >= FLOOR - 3) & (ys < FLOOR), base - .9, base)       # skirting shadow
    # resolve the stone
    C.ramp(ys >= 0, STONE, np.clip(base + Lw, 0, 9) / 9)
    # window glass: deep night, a few stars, a dark mullion
    C.ramp(wins, NIGHT, np.clip(1 - (ys - 40) / 110, 0, 1))
    st = stars(C, 211, 10, wins & (ys < 120), cols=('#4a4258', '#2a2636', '#2a2636'), bright=.3)
    C.put(wins & ((xs == 240) | (xs == 239)) & (ys > 60), STONE[1])
    C.put(wins & (ys == 100), STONE[1])
    # oath banners hanging between the windows and the pillars: deep red, a ring-and-blade sigil
    RED = ['#1a080b', '#2a0c11', '#3f1218', '#58191e', '#741f24', '#86262a', '#a03230']
    GOLD = ['#4a3416', '#6e4c1c', '#8f6d22', '#b8892c', '#d9a843', '#e6bb55']
    for (bx0, bx1) in ((84, 122), (358, 396)):
        top, bot = 14, 118
        tn = vnoise(VW, VH, 3, bx0)
        tatter = bot - 6 + ((xs - bx0) % 7 < 4) * 6 - (tn * 8).astype(int)
        bm = (xs >= bx0) & (xs < bx1) & (ys >= top) & (ys < tatter)
        bm = clean(bm, 6)
        u = (xs - bx0) / (bx1 - bx0)
        fold = np.sin(u * math.pi * 3) * .7                                  # three soft vertical folds
        C.ramp(bm, RED, np.clip((fold * .6 + Lw * .55 + (tn - .5) * .4 - np.clip((bot - ys) / 100, 0, 1) * 1.6 + .6) / 6, 0, 1))
        C.put(bm & (ys == top), RED[0])
        C.rect(bx0 - 3, top - 3, bx1 - bx0 + 6, 3, '#2a2022'); C.rect(bx0 - 3, top - 3, bx1 - bx0 + 6, 1, '#4a3d33')   # pole
        # sigil: a downward sword through a ring (guard high, so it never reads as a letter)
        cx, cy = (bx0 + bx1) / 2 - .5, 62
        sig = sword_ring(xs, ys, cx, cy - 4, 7) & bm
        lit = Lw > 3.2
        C.put(sig, GOLD[1]); C.put(sig & lit, GOLD[2])
        C.put(sig & ~np.roll(sig, -1, 0) & lit, GOLD[3])                  # lower edges catch the fire below
        C.put(sig & ~np.roll(sig, 1, 0), GOLD[0])
    # plinths and braziers with fires
    BRZ = scene.brazier(); flame = flame_sprite(2)
    for bx, by in BR:
        pm = (xs >= bx - 14) & (xs < bx + 14) & (ys >= 196) & (ys < 222)
        sv = shade(pm, (bx < 240 and 1 or -1, -.2, .8), amb=.3, bevel=2)
        C.ramp(pm, STONE, np.clip((2 + Lw * .55 + sv * 2) / 9, 0, 1))
        C.put(pm & (ys == 196), STONE[8]); C.put(pm & (ys == 221), STONE[1])
        C.put(pm & (ys == 200), STONE[3])
        paste(C, BRZ, bx - 11, 196 - 30)
        paste(C, flame_sprite(2 if bx < 240 else 5), bx - 12, by + 9 - 40)
    # the altar lip across the bottom centre: a long slab, a carved ring sigil in tarnished gold
    am = (xs >= 150) & (xs < 330) & (ys >= 236)
    ab = 2.2 + (vnoise(VW, VH, 8, 220) - .5) * .5
    C.ramp(am, STONE, np.clip((ab + Lw * .7) / 9, 0, 1))
    C.ramp(am & (ys >= 236) & (ys < 242), STONE, np.clip((3.4 + Lw * .8) / 9, 0, 1))      # the altar top, catching the light
    C.put(am & (ys == 236), STONE[6]); C.put(am & (ys == 242), STONE[1])
    C.put(am & ((xs == 150) | (xs == 329)), STONE[3])
    C.put((xs >= 146) & (xs < 334) & (ys >= 233) & (ys < 236), STONE[1])     # shadow under the lip edge (top step)
    # a sword laid along the altar's face, incised and inlaid in tarnished gold
    sg = (np.hypot(xs - 204, ys - 253) < 2.2)                                            # pommel
    sg |= (xs >= 205) & (xs < 214) & (np.abs(ys - 253) < 1)                               # grip
    sg |= (xs >= 214) & (xs < 216) & (np.abs(ys - 253) < 5.5)                             # guard
    sg |= (xs >= 216) & (xs < 276) & (np.abs(ys - 253) < 1.6 - np.clip(xs - 266, 0, 10) * .14)   # blade to its point
    sg &= am
    C.put(sg, GOLD[2]); C.put(sg & ~np.roll(sg, 1, 0), GOLD[4]); C.put(sg & (xs >= 218) & (xs < 262) & (ys == 253), GOLD[1])   # fuller
    C.put(np.roll(sg, 1, 0) & am & ~sg, STONE[0])                          # carved: dark lower lip
    # two candles on the altar, low and steady
    for x in (196, 282):
        C.rect(x, 238, 3, 8, '#c8b89a'); C.rect(x + 2, 239, 1, 7, '#8a7258'); C.rect(x, 238, 3, 1, '#efe3c4')
        C.px(x + 1, 237, '#ffd77a'); C.px(x + 1, 236, '#ff8a2a'); C.px(x + 1, 235, '#c2501c')
    return C


if __name__ == '__main__':
    import os
    C = build(); im = C.img()
    print('oath', *save_png(im, os.path.join(ASSETS, 'bg_oath.png')))
    preview(im, 'oath_2x.png')
