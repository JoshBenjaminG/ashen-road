"""[road] Arena for the first, normal fight: an overgrown ruined road through a shallow ravine at
dusk. A low sun sits inside a broken gate arch on the horizon; every rim and lit edge faces it.
Layout (CONTRACT.md): scenery and horizon in the top ~130 px, the board (x 60-420, y 137-236) sits
on dark, low-detail road stone, the HUD corner (x 8-200, y 8-50) is plain sky and the bottom
band (y 238-270) is plain dark earth."""
import math, numpy as np
from common import *

SUN = (302, 104, 11)
HZ = 114                         # horizon (where the distant road meets the hills)

SKY = ['#100c1a', '#150f20', '#1b1325', '#23172a', '#2d1b2d', '#3a1f2f', '#48252f', '#582c2f', '#6b352e']
SKY_X = ['#7e3f2c', '#93492b', '#a8562c', '#bd652f', '#d07836', '#e08f42']
FAR, FAR_RIM = '#3d2230', '#6a3a33'
MID, MID_RIM = '#26161f', '#4e2c2b'
ROCK = ['#120c10', '#18100f', '#1f1513', '#2a1b17', '#3a251d']
ROCK_RIM = '#6a3f2c'
LEAF = ['#0f110e', '#151912', '#1c2016', '#26281a', '#363320', '#5e452a']
GROUND = ['#0b080a', '#100b0d', '#150f10', '#1b1313', '#221816', '#2a1d19', '#33231c', '#3e2a1f']
STONE = ['#0e0b0e', '#141013', '#1a1517', '#211b1c', '#2a2222', '#352a27', '#463428']


def rim_toward(C, mask, col, sx):
    """rim on the edge that faces the sun: right side for things left of it, left side otherwise"""
    m = mask.copy(); xs = C.xs
    L = mask & (xs < sx); R = mask & (xs >= sx)
    if L.any(): sil_rim(C, L, col, 1, 0)
    if R.any(): sil_rim(C, R, col, -1, 0)
    sil_rim(C, mask, col, 0, -1)


def foliage(C, cx, cy, rx, ry, seed, sx, sy, lit=True, mask_out=None):
    """a clump of leaves: noisy ellipse, cleaned, shaded toward the sun with dithered steps"""
    xs, ys = C.xs, C.ys
    n = vnoise(VW, VH, 3, seed) * .6 + vnoise(VW, VH, 6, seed + 1) * .4
    d = np.hypot((xs - cx) / rx, (ys - cy) / ry)
    m = clean(d + (n - .5) * .7 < 1, 6)
    if mask_out is not None: mask_out |= m
    # light term: how much the pixel faces the sun (offset from centre toward the sun)
    vx, vy = sx - cx, sy - cy; L = math.hypot(vx, vy) or 1; vx, vy = vx / L, vy / L
    f = ((xs - cx) / rx * vx + (ys - cy) / ry * vy) * .5 + .35 + (n - .5) * .5
    C.ramp(m, LEAF[:5] if lit else LEAF[:3], np.clip(f, 0, 1))
    if lit: sil_rim(C, m, LEAF[5], int(np.sign(vx)), 0)
    if lit: sil_rim(C, m, LEAF[4], 0, -1)
    return m


def build():
    C = Canvas(bg=SKY[0]); xs, ys = C.xs, C.ys
    sx, sy, sr = SUN
    # sky + sun glow as a lift of the ramp index (ordered steps, no speckle)
    sky = SKY + SKY_X; n0 = len(SKY) - 1
    idx = np.clip(ys / HZ, 0, 1) * n0
    d = np.hypot((xs - sx) / 1.7, ys - sy)
    idx = idx + 6.0 * np.clip((95 - d) / 95, 0, 1) ** 2.0
    C.ramp(ys >= 0, sky, idx / (len(sky) - 1))
    # long thin clouds, tapered, lit from below by the low sun; kept out of the HUD corner
    n = vnoise(VW, VH, 13, 61)
    for xc, half, yc, th in ((360, 120, 30, 3.2), (300, 110, 50, 2.4), (420, 70, 66, 2.0), (236, 46, 70, 1.6), (130, 50, 84, 1.4)):
        taper = np.clip(1 - np.abs(xs - xc) / half, 0, 1) ** .6
        band = np.abs(ys - yc - np.sin(xs * .025 + yc) * 2) < th * taper * (.6 + .8 * n)
        band = clean(band & ~((xs < 210) & (ys < 54)), 10)
        C.put(band, '#2a1828')
        under = band & ~np.roll(band, -1, 0)
        near = np.hypot(xs - sx, (ys - sy) * 2) < 190
        C.put(under & near, '#8a4a2e'); C.put(under & ~near, '#4a2a2d')
    # the sun, low, a hard disc with two quantised rings
    ds = np.hypot(xs - sx + .5, ys - sy + .5)
    C.put(ds < sr + 1, '#e8a04a'); C.put(ds < sr, '#ffc46a'); C.put(ds < sr - 3, '#ffe2a0')
    # far hills (atmospheric, warm), mid hills
    hA = ridge(xs, 108, [(6, .021, 2.0), (3, .06, .5), (1.5, .14, 1)], seed=62, nz=2)
    mA = ys > hA; C.put(mA, FAR); rim_toward(C, mA, FAR_RIM, sx)
    hB = ridge(xs, 116, [(4, .03, .7), (2.5, .08, 2.2)], seed=63, nz=2)
    mB = ys > hB; C.put(mB, MID); rim_toward(C, mB, MID_RIM, sx)
    # tree line on the mid hills: irregular crowns (noise-edged, cleaned), a few taller ones
    r = rng(64); tl = np.zeros((VH, VW), bool); tn = vnoise(VW, VH, 2, 69)
    for x in list(range(140, 268, 6)) + list(range(338, 410, 6)):
        x += int(r.integers(-2, 3)); h = int(hB[0, min(x, VW - 1)]) + 1
        rx_ = r.uniform(2.5, 5); ry_ = rx_ * r.uniform(1.0, 1.8)
        tl |= np.hypot((xs - x) / rx_, (ys - h + ry_ * .7) / ry_) + (tn - .5) * .5 < 1
    tl = clean(tl, 4) & (ys < HZ + 2)
    C.put(tl, MID); rim_toward(C, tl, MID_RIM, sx)
    # the old gate arch on the horizon, framing the sun: chipped, a bite out of its crown, ivy
    A = '#140c10'; am = np.zeros((VH, VW), bool); AX, AY = 302.5, 64
    am |= (xs >= 274) & (xs < 284) & (ys >= AY) & (ys < HZ + 1)                        # pillars
    am |= (xs >= 321) & (xs < 331) & (ys >= AY) & (ys < HZ + 1)
    am |= (xs >= 272) & (xs < 286) & (ys >= AY - 1) & (ys < AY + 3)                    # imposts
    am |= (xs >= 319) & (xs < 333) & (ys >= AY - 1) & (ys < AY + 3)
    am |= (xs >= 272) & (xs < 286) & (ys >= HZ - 3) & (ys < HZ + 1)                    # plinths
    am |= (xs >= 319) & (xs < 333) & (ys >= HZ - 3) & (ys < HZ + 1)
    rd = np.hypot(xs - AX, ys - AY); ang = np.degrees(np.arctan2(ys - AY, xs - AX))
    am |= (rd < 29) & (rd >= 19) & (ys < AY)
    am &= ~((rd >= 23) & (ang > -62) & (ang < -34))                                    # missing voussoirs
    am &= ~((rd >= 26) & (ang > -70) & (ang < -28))
    am &= ~((xs == 284) & (ys > 80) & (ys < 86)) & ~((xs == 274) & (ys > 96) & (ys < 101))  # chips
    am &= ~((xs == 330) & (ys > 88) & (ys < 92))
    C.put(am, A); rim_toward(C, am, '#7a442c', sx)
    # joints between the arch stones (radial lines, every 15 degrees)
    j = (rd < 28) & (rd >= 20) & (ys < AY - 1) & (np.abs(((ang + 180) % 15) - 7.5) > 6.9) & am
    C.put(j, '#0c070a')
    # ivy hanging from the soffit and the left pillar
    for (x, l) in ((280, 7), (283, 12), (286, 5), (289, 9), (292, 4), (276, 16)):
        top = 0
        while top < VH - 1 and not am[top, x]: top += 1
        while top < VH - 1 and am[top + 1, x]: top += 1
        if x == 276: top = AY + 2
        C.line((x, top), (x, top + l), LEAF[1]); C.px(x - 1, top + l // 2, LEAF[1]); C.px(x + 1, top + l - 2, LEAF[1])
    foliage(C, 279, 42, 8, 5, 70, sx, sy)
    # ravine walls: left (low, under the HUD only below y 64) and right (taller), with trees
    lw = C.mask_poly([(0, 62), (12, 60), (26, 64), (40, 66), (52, 72), (70, 78), (88, 86), (104, 94), (122, 102), (140, 108), (162, 114), (186, 120), (0, 140)])
    lw &= ys < 140
    tR = ridge(xs, 0, [(3, .09, 1)], seed=65, nz=2)
    rw = C.mask_poly([(480, 40), (468, 44), (452, 52), (440, 58), (430, 70), (418, 82), (404, 92), (392, 100), (378, 108), (362, 114), (346, 119), (480, 140)])
    rw &= ys < 140
    for wm in (lw, rw):
        rn = vnoise(VW, VH, 5, 66) * .6 + vnoise(VW, VH, 12, 67) * .4
        # facets: lit where the slope faces the sun, deeper toward the base
        f = np.clip(.75 - (ys - 60) / 120 + (rn - .5) * .6, 0, 1)
        C.ramp(wm, ROCK[:4], f * .9)
        sl = (ys + (xs * .45 if wm is lw else -xs * .45)) % 9
        ledges = clean(wm & (sl < 1.0) & (rn > .42), 6)
        C.put(ledges, ROCK[0])
        C.put(clean(np.roll(ledges, 1, 0) & wm & ~ledges & (rn > .5), 4), ROCK[4])
        # stacked boulders and slabs give the slope a rocky read: each is a noisy blob shaded
        # toward the sun, with a dark crevice underneath
        r = rng(68 if wm is lw else 69)
        ys_w, xs_w = np.nonzero(wm & (ys > 50))
        for _ in range(26):
            i = int(r.integers(0, len(xs_w))); bx, by = xs_w[i], ys_w[i]
            if wm is lw and bx < 4 or wm is rw and bx > 476: continue
            brx, bry = r.uniform(4, 9), r.uniform(2.5, 4.5)
            bn = vnoise(VW, VH, 2, int(r.integers(0, 9999)))
            b = clean(np.hypot((xs - bx) / brx, (ys - by) / bry) + (bn - .5) * .5 < 1, 5) & wm
            if not b.any(): continue
            C.put(clean(np.roll(b, 1, 0) & ~b & wm, 3), ROCK[0])
            f = (xs - bx) / brx * (.5 if bx < sx else -.5) - (ys - by) / bry * .45 + .45
            C.ramp(b, ROCK[1:], np.clip(f, 0, 1))
        rim_toward(C, wm, ROCK_RIM, sx)
    # overgrowth on the walls: moss bands and leaf clumps
    leaves = np.zeros((VH, VW), bool)
    for (cx, cy, rx_, ry_, sd) in ((18, 60, 16, 9, 81), (44, 66, 12, 7, 82), (70, 78, 10, 6, 83), (112, 100, 9, 5, 84),
                                    (470, 38, 14, 10, 85), (446, 52, 12, 8, 86), (420, 78, 8, 6, 87), (394, 104, 7, 5, 88)):
        foliage(C, cx, cy, rx_, ry_, sd, sx, sy, mask_out=leaves)
    # a leaning tree on the right wall, its crown hanging toward the road
    tm = C.mask_poly(limb((458, 52), (424, 26), 5, 3)) | C.mask_poly(limb((440, 38), (446, 18), 2.5, 1.5))
    C.put(tm, '#0f0a0c'); rim_toward(C, tm, '#4a2c24', sx)
    for (cx, cy, rx_, ry_, sd) in ((418, 24, 13, 8, 91), (402, 32, 9, 6, 92), (444, 14, 10, 7, 93)):
        foliage(C, cx, cy, rx_, ry_, sd, sx, sy)
    # ground: earth ramp, brighter toward the horizon glow, darker toward the viewer
    gm = (ys >= HZ) & ~lw & ~rw
    gm |= (ys >= 140)
    gn = vnoise(VW, VH, 18, 71) * .7 + vnoise(VW, VH, 7, 72) * .3
    gidx = 5.4 - (ys - HZ) / 32 + (gn - .5) * 1.1 + np.clip(.9 - np.hypot((xs - sx) / 3.5, ys - HZ) / 60, 0, 1) * 1.4
    gidx = np.where(ys > 232, gidx - (ys - 232) / 18, gidx)
    C.ramp(gm, GROUND, np.clip(gidx, 0, 7) / 7)
    # the road: an old paved way running from under the board to the arch
    cxr = sx + (ys - HZ) * -0.8
    hw = 3 + (ys - HZ) * 4.2
    rm = (ys >= HZ) & (np.abs(xs - cxr) < hw) & (ys < 140)
    rn = vnoise(VW, VH, 6, 73)
    ridx = 4.4 - (ys - HZ) / 7.0 + (rn - .5) * .7 + np.clip(1 - np.abs(xs - sx) / 26, 0, 1) * np.clip(1 - (ys - HZ) / 14, 0, 1) * 1.6
    C.ramp(rm, STONE, np.clip(ridx, 0, 6) / 6)
    # paving courses (perspective rows, wider apart as they come closer)
    yy, step = HZ + 2, 2
    while yy < 140:
        C.put(rm & (ys == yy) & ((xs + yy * 3) % (4 + step * 2) != 0), STONE[1]); yy += step; step += 1
    edge = (np.abs(np.abs(xs - cxr) - hw) < .8) & (ys >= HZ) & (ys < 140)
    C.put(edge, GROUND[2])
    # the board's footprint: the road under our feet, sunk in its own shadow. The ramp index is
    # lowered by distance to the board rect, so the shadow falls off in ordered steps.
    bx0, by0, bx1, by1 = 58, 135, 422, 239
    ex = np.maximum(np.maximum(bx0 - xs, xs - bx1), 0); ey = np.maximum(np.maximum(by0 - ys, ys - by1), 0)
    dd = np.hypot(ex, ey); inside = dd == 0
    fn = vnoise(VW, VH, 26, 74)
    C.ramp(inside, GROUND[:3], np.clip(.5 + (fn - .5) * .7, 0, 1))
    gnow = np.clip(gidx, 0, 7)
    ring = ~inside & (dd < 12) & (ys >= HZ + 4) & ~rm
    C.ramp(ring, GROUND, np.minimum(gnow, 1.6 + dd / 12 * (gnow - 1.6)) / 7)
    # grass at the road verges and wall feet only (dark clumps, 2-3 blades)
    r = rng(75); G = ('#171a12', '#21231a')
    for _ in range(60):
        x = int(r.integers(0, VW)); y = int(r.integers(HZ + 2, 134))
        if not gm[y, x] or rm[y, x] or ring[y, x] or inside[y, x]: continue
        h = 2 + (y - HZ) // 9
        for j in range(int(r.integers(2, 4))):
            lean = int(r.integers(-1, 2))
            C.line((x + j * 2, y), (x + j * 2 + lean, y - h), G[j % 2])
    # a fallen milestone and broken column drums by the road, left and right of the board
    for (x, y, w, h) in ((14, 128, 10, 14), (452, 126, 9, 16)):
        m = C.mask_poly([(x, y + h), (x + 1, y + 2), (x + 3, y), (x + w - 3, y), (x + w - 1, y + 2), (x + w, y + h)])
        C.put(m, '#1d1517'); sil_rim(C, m, '#4a3026', 1 if x < sx else -1, 0); sil_rim(C, m, '#3a2622', 0, -1)
        C.put(m & (ys == y + h - 1), '#120d0f')
    # bottom band: let the earth drop to near-black so the boss bar and fog sit on calm ground
    bb = ys >= 240
    C.ramp(bb, GROUND[:3], np.clip(1 - (ys - 240) / 22, 0, 1) * .6)
    return C


if __name__ == '__main__':
    import os
    C = build(); im = C.img()
    print('road', *save_png(im, os.path.join(ASSETS, 'bg_road.png')))
    preview(im, 'road_2x.png')
