"""[menu] and [summary]: the lone ruined keep on its crag, a broken bridge reaching toward the
viewer over a misty chasm, and a pilgrim on the near ledge. Night (menu) and pre-dawn (summary)
share one geometry with two palettes. Light comes from the moon/sky behind the keep (upper right
at night, low left at dawn) and every rim follows it."""
import math, numpy as np
from common import *

TOD = {
 'night': dict(
    sky=['#07060c', '#0a0812', '#0d0a16', '#120e1c', '#171223', '#1d1629', '#241b2f', '#2c2134', '#352838'],
    sky_end=205, sky_x=['#3a3047', '#463b54', '#52465f'],
    far='#1f1929', far_rim='#30273d', mid='#141019', mid_rim='#221b2b',
    vramp=['#0b090f', '#0f0c14', '#141019', '#18131f', '#1d1726', '#221c2d', '#282135', '#2e263c', '#352c44'],
    rock='#0d0b11', rock_rim='#262031', rock_dark='#0a080d', strata='#110e16',
    keep='#0b090f', keep_rim='#2c2336', win=('#5a2414', '#c2501c', '#ff9a3c'),
    ledge='#08070b', ledge_rim='#2f2839', fig='#060509',
    moon=(382, 60, 27), sun=None, rim_dir=(1, -1), cloud=('#221b2b', '#1a1522'),
 ),
 'dawn': dict(
    sky=['#0a0910', '#0d0b14', '#120e19', '#18121e', '#1f1622', '#281b26', '#331f28', '#40262a', '#4f2e2c', '#5f382f'],
    sky_end=200, sky_x=['#6e3e2f', '#80482f', '#965636', '#ad673c'],
    far='#231b25', far_rim='#3a2a2e', mid='#18131b', mid_rim='#2a1f26',
    vramp=['#0c0a0f', '#120e14', '#18131b', '#1d1720', '#231c25', '#2a212a', '#312730', '#392d35', '#42343b'],
    rock='#0e0b10', rock_rim='#2b2126', rock_dark='#0a080c', strata='#120e14',
    keep='#0c0a0f', keep_rim='#3a2a2c', win=None,
    ledge='#09070b', ledge_rim='#221b22', fig='#060509',
    moon=None, sun=(96, 184), rim_dir=(-1, -1), cloud=('#2a1e26', '#1f1820'),
 ),
}


def crag_pts():
    r = rng(41); pts = [(262, 270)]
    # left face: steep, stepped, rising from the chasm floor to the plateau
    pts = [(318, 270)]
    for y, x in ((250, 321), (236, 324), (222, 327), (208, 326), (196, 330), (184, 333), (172, 332), (162, 336), (154, 339)):
        pts.append((x + r.integers(-1, 2), y))
    top = [(342, 150), (356, 148), (384, 147), (404, 145), (426, 142), (446, 141), (462, 139), (480, 138)]
    pts += top + [(480, 270)]
    return pts


def build(tod='night'):
    P = TOD[tod]; C = Canvas(bg=P['sky'][0]); xs, ys = C.xs, C.ys
    # sky gradient; the moon halo / dawn glow is a lift of the same ramp index, so it never
    # speckles on top of the sky, it just brightens it in ordered steps
    sky = P['sky'] + P['sky_x']; n0 = len(P['sky']) - 1
    idx = np.clip(ys / P['sky_end'], 0, 1) * n0
    if P['moon']:
        mx, my, mr = P['moon']; d = np.hypot(xs - mx, ys - my)
        idx = idx + 3.2 * np.clip((62 - d) / (62 - mr), 0, 1) ** 2.2
    if P['sun']:
        sx, sy = P['sun']; d = np.hypot((xs - sx) / 2.2, ys - sy)
        idx = idx + 4.2 * np.clip((60 - d) / 60, 0, 1) ** 1.6
    C.ramp(ys >= 0, sky, idx / (len(sky) - 1))
    # stars (night only), sparse, kept out of the title zone's middle
    if tod == 'night':
        reg = (ys < 120) & ~((xs > 40) & (xs < 250) & (ys > 30) & (ys < 110))
        stars(C, 7, 90, reg)
        stars(C, 8, 12, (ys < 110) & (xs > 40) & (xs < 250), cols=('#7a7088', '#4a4258', '#4a4258'), bright=0)
    else:
        stars(C, 9, 14, (ys < 60) & (xs > 250), cols=('#7a7088', '#4a4258', '#3a3346'), bright=.2)
    # moon behind the keep
    if P['moon']:
        mx, my, mr = P['moon']
        moon(C, mx, my, mr, halo_r=(0, 0))
        # thin cloud bands drifting across the moon (noise-masked, cleaned)
        n = vnoise(VW, VH, 9, 5)
        for yc, th, col, x0 in ((58, 3, P['cloud'][0], 280), (80, 2, P['cloud'][1], 300), (40, 2, P['cloud'][1], 300)):
            band = (np.abs(ys - yc - np.sin(xs * .035) * 2) < th) & (xs > x0) & (xs < 470) & (np.hypot(xs - mx, ys - my) >= mr)
            C.glow(band, col, (n - .4) * 3, 1)
            C.put(clean(band & (n > .62), 6), col)
    # far mountains (two layers, rim lit toward the light)
    rd = P['rim_dir']
    hA = ridge(xs, 160, [(9, .018, 1.2), (5, .051, .3), (2, .13, 2)], seed=11, nz=3)
    if P['sun']:                                      # the sun's first sliver over the far range
        sx = P['sun'][0]; sy = int(hA[0, sx - 8:sx + 9].min()) + 4; d = np.hypot(xs - sx + .5, ys - sy + .5)
        C.put(d < 8.5, '#d9a843'); C.put(d < 7, '#ecc47a'); C.put(d < 4.5, '#f6dca0')
    mA = ys > hA; C.put(mA, P['far']); sil_rim(C, mA, P['far_rim'], rd[0], rd[1])
    hB = ridge(xs, 180, [(7, .024, 2.6), (4, .07, 1.1), (1.5, .17, .4)], seed=12, nz=2)
    mB = ys > hB; C.put(mB, P['mid']); sil_rim(C, mB, P['mid_rim'], rd[0], rd[1])
    # the keep group (bridge, crag, keep) sits S px right of its design coordinates, clear of the
    # menu column the UI lays over the left
    S = 16; xk = xs - S
    MP = lambda pts: C.mask_poly([(x + S, y) for x, y in pts])
    # bridge: from the gatehouse (x 322) out over the chasm, broken off at x ~214
    keepc = P['keep']; bm = np.zeros((VH, VW), bool)
    DY = 146                                          # deck top
    bm |= MP([(213, DY + 3), (216, DY + 1), (220, DY), (326, DY), (326, DY + 22), (226, DY + 22), (222, DY + 14), (218, DY + 10), (214, DY + 7)])
    piers = (236, 268, 300)
    for p in piers:                                  # piers into the mist, slightly flared
        bm |= MP([(p, DY + 20), (p + 8, DY + 20), (p + 10, 270), (p - 2, 270)])
    inpier = np.zeros((VH, VW), bool)
    for p in piers: inpier |= (xk >= p) & (xk < p + 8)
    for cx in (256, 288, 315):                        # round arches between piers
        r_ = 11.5 if cx != 315 else 6.5
        bm &= ~(((np.hypot(xk - cx + .5, ys - DY - 22) < r_) & (ys > DY + 7)) & ~inpier & (xk < 322))
        bm &= ~((np.abs(xk - cx + .5) < r_) & (ys >= DY + 22) & ~inpier)
    bm &= ~((np.hypot(xk - 224, ys - DY - 22) < 11) & (ys > DY + 9) & (xk < 236))     # broken half-arch
    for k, x in enumerate(range(222, 322, 6)):        # parapet, some stones missing
        if k in (1, 6, 7, 12): continue
        bm[DY - 3 + (k % 2):DY, x + S:x + S + 4] = True
    C.put(bm, keepc); sil_rim(C, bm, P['keep_rim'], rd[0], rd[1])
    # mist pooled in the chasm: one density field, mapped onto a ramp of close steps so the
    # ordered dither only ever mixes neighbouring tones. Piers sit 2 steps darker in the same ramp.
    nz = ndimage.zoom(vnoise(VW // 6 + 4, VH, 7, 23), (1, 6), order=1)[:, :VW] * .6 + vnoise(VW, VH, 16, 24) * .4
    m = np.clip((ys - 166) / 64, 0, 1) ** .9 * (.55 + .75 * nz)
    vr = P['vramp']
    val = (ys > hB) & ~bm
    C.ramp(val, vr, (2 + m * 6) / (len(vr) - 1))
    pm = bm & (ys > DY + 24)
    C.ramp(pm, vr, (np.clip(m * 6 - 1.0, 0, 8)) / (len(vr) - 1))
    # crag
    cm = MP(crag_pts())
    C.put(cm, P['rock'])
    sn = vnoise(VW, VH, 7, 33)
    strata = cm & (np.abs(((ys + xk * .55) % 13) - 6) < .6) & (sn > .5) & (ys > 158)
    C.put(clean(strata, 5), P['strata'])
    C.glow(cm & (ys > 200), P['rock_dark'], (ys - 200) / 60, .9)
    sil_rim(C, cm, P['rock_rim'], rd[0], rd[1])
    # the keep: broken main tower, gatehouse, curtain wall, small tower
    km = np.zeros((VH, VW), bool)
    km |= MP([(346, 150), (346, 46), (349, 42), (352, 44), (355, 37), (358, 40), (360, 36), (363, 46), (366, 44), (369, 52), (372, 50), (375, 58), (378, 57), (378, 150)])
    km |= MP([(340, 150), (346, 120), (346, 150)]) | MP([(378, 120), (384, 150), (378, 150)])
    km |= MP([(320, 166), (320, 122), (346, 122), (346, 166)])
    for k, x in enumerate(range(320, 346, 6)):
        if k != 3: km[118:122, x + S:x + S + 4] = True
    km &= ~((np.hypot(xk - 333.5, ys - 134) < 4) & (ys < 134)) & ~((xk >= 330) & (xk <= 336) & (ys >= 134) & (ys < 146))
    km &= ~((np.hypot(xk - 361.5, ys - 66) < 3) & (ys < 66)) & ~((xk >= 359) & (xk <= 363) & (ys >= 66) & (ys < 74))   # empty window: moon shows through
    km |= MP([(380, 150), (380, 104), (402, 104), (404, 112), (407, 120), (411, 116), (414, 106), (436, 106), (436, 150)])
    for k, x in enumerate(range(381, 436, 7)):
        if 400 <= x <= 412 or k == 6: continue
        km[100:104, x + S:x + S + 4] = True
    km |= MP([(436, 146), (436, 92), (441, 88), (444, 91), (447, 84), (451, 90), (456, 89), (456, 146)])
    km |= MP([(433, 146), (436, 128), (436, 146)])
    C.put(km, keepc); sil_rim(C, km, P['keep_rim'], rd[0], rd[1])
    # the one lit window (night) / dark slits
    if P['win']:
        a, b, c = P['win']
        C.rect(354 + S, 96, 3, 6, a); C.rect(355 + S, 97, 1, 4, b); C.rect(355 + S, 98, 1, 2, c)
    for (x, y) in ((368, 104), (360, 124), (444, 104)): C.rect(x + S, y, 1, 4, P['rock_dark'] if not P['win'] else '#06050a')
    # near ledge (foreground, left) with grass tufts and the pilgrim
    lp = [(0, 270), (0, 220), (10, 218), (22, 222), (40, 226), (62, 229), (86, 231), (112, 232), (140, 233), (168, 234), (186, 235), (200, 236), (209, 238), (214, 242), (217, 249), (219, 258), (220, 270)]
    lm = C.mask_poly(lp); C.put(lm, P['ledge']); sil_rim(C, lm, P['ledge_rim'], rd[0], rd[1])
    r = rng(77)
    x = 3
    while x < 186:                                    # irregular grass clumps along the lip
        top = int(np.argmax(lm[:, x]))
        for j in range(int(r.integers(1, 4))):
            h = int(r.integers(2, 5)); lean = int(r.integers(-1, 2)) if h >= 3 else 0
            C.line((x + j, top - 1), (x + j + lean, top - h), P['ledge'])
        x += int(r.integers(5, 14))
    PIL = ["........s.",
           "........spp",
           "...hh...sp.",
           "..hhhh..s..",
           "..hhhh..s..",
           "...hhh..s..",
           "..cccc..s..",
           ".cccccc.s..",
           ".ccccccas..",
           ".cccccc.s..",
           ".ccccc..s..",
           "ccccccc.s..",
           "ccccccc.s..",
           "cccccc..s..",
           ".cc.cc..s..",
           ".c...c..s.."]
    fx, fy = 194, int(np.argmax(lm[:, 198]))
    fm = np.zeros((VH, VW), bool)
    for j, row in enumerate(PIL):
        for i, ch in enumerate(row):
            if ch != '.': fm[fy - len(PIL) + j, fx + i] = True
    C.put(fm, P['fig']); sil_rim(C, fm, P['ledge_rim'], rd[0], rd[1])
    return C


if __name__ == '__main__':
    import sys, os
    for tod, key in (('night', 'menu'), ('dawn', 'summary')):
        C = build(tod); im = C.img()
        sz, nc = save_png(im, os.path.join(ASSETS, f'bg_{key}.png'))
        print(key, sz, 'bytes', nc, 'colours', 'strays', int(strays(im).sum()))
        preview(im, f'{key}_2x.png')
