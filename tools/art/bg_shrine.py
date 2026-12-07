"""[shrine] Event scene: the drowned chapel. A veiled saint in a pointed niche on the left,
banked with candles, under a lancet window that lets a cold shaft of moonlight in; the nave
floods toward the right, where the event's text panel sits (right ~55% kept dark and calm).
Two lights only: warm candles low at the shrine, cool moonlight from the window above it."""
import math, numpy as np
from common import *

COOL = ['#08080b', '#0d0d12', '#131319', '#1a1b22', '#22252c', '#2c3137', '#373f44', '#465357', '#5a6d6e', '#7a9a9a']
WARM = ['#08080b', '#110c0e', '#1a1112', '#251714', '#331e16', '#452817', '#5c3519', '#7a4720', '#a0622a', '#c98538']
WCOOL = ['#050608', '#080b0e', '#0c1114', '#111a1d', '#182427', '#223236', '#33484b', '#55706f']
WWARM = ['#050608', '#0b0a0b', '#140f0d', '#1f150f', '#2e1d11', '#462913', '#6a3d18', '#9a5a22', '#d08a38']
WL = 204                    # waterline
SH = (96, 186)              # candle cluster centre (the shrine's foot)
WIN = (96, 14, 112, 62)     # lancet window x0, y0, x1, y1


def build():
    C = Canvas(bg=COOL[0]); xs, ys = C.xs, C.ys
    # ---- light fields (in ramp steps) -------------------------------------------------------
    dw = np.hypot((xs - SH[0]) / 1.25, (ys - SH[1]) * np.where(ys < SH[1], 1.35, 1.0))
    Lw = 5.6 * np.clip(1 - dw / 118, 0, 1) ** 1.6
    # moon shaft: from the window, falling down-right at a steep angle
    ux, uy = .42, 1.0; L = math.hypot(ux, uy); ux, uy = ux / L, uy / L
    wx, wy = (WIN[0] + WIN[2]) / 2, WIN[3]
    along = (xs - wx) * ux + (ys - wy) * uy; across = (xs - wx) * uy - (ys - wy) * ux
    half = 8 + along * .12
    Lc = np.where((along > 0) & (np.abs(across) < half), 2.6 * np.clip(1 - along / 190, 0, 1) ** .8, 0)
    Lc = Lc + 3.4 * np.clip(1 - np.hypot(xs - wx, (ys - (WIN[1] + WIN[3]) / 2) * .7) / 42, 0, 1) ** 1.6
    # ---- wall: ashlar courses with per-block variation, darkening to the right and up -------
    bn = vnoise(VW, VH, 30, 101)
    course = ys // 10; off = (course % 2) * 10
    bid = course * 97 + (xs + off) // 20
    bv = (rng(102).random(bid.max() + 1)[bid] - .5) * .55
    base = 2.2 + bv + (bn - .5) * .8 - np.clip((xs - 170) / 230, 0, 1) * 1.3 - np.clip((60 - ys) / 60, 0, 1) * .8
    mortar = ((ys % 10) == 9) | (((xs + off) % 20) == 19)
    base = base - mortar * .7
    # niche: pointed arch recess (darker back, lit moulding)
    NX0, NX1, NY0, NY1 = 54, 138, 84, 196
    ncx = (NX0 + NX1) / 2; nr = (NX1 - NX0) * .75
    pointed = (np.hypot(xs - (NX0 + nr), ys - (NY0 + 34)) < nr) & (np.hypot(xs - (NX1 - nr), ys - (NY0 + 34)) < nr) & (ys < NY0 + 34)
    niche = ((xs >= NX0) & (xs < NX1) & (ys >= NY0 + 34) & (ys < NY1)) | pointed
    moulding = ndimage.binary_dilation(niche, iterations=3) & ~niche
    base = np.where(niche, 1.2 + (bn - .5) * .5 - mortar * .4, base)
    base = np.where(moulding, 2.6 + bv * .3, base)
    # tide mark: the stain the flood left on the walls, just above the water
    tide = (ys >= WL - 14) & (ys < WL) & ~niche
    base = np.where(tide, base - .6 - ((ys == WL - 14) | (ys == WL - 9)) * .5, base)
    # columns on the right (round piers, dark, lit only by the faint shaft)
    piers = []
    for (px0, pw, dk) in ((236, 22, 1.0), (352, 18, 1.6), (446, 16, 2.0)):
        m = (xs >= px0) & (xs < px0 + pw) & (ys < WL)
        cyl = np.sqrt(np.clip(1 - ((xs - px0 - pw / 2) / (pw / 2)) ** 2, 0, 1))
        base = np.where(m, 1.6 - dk + cyl * 1.2 - (xs > px0 + pw * .6) * .6, base)
        piers.append(m)
    # vault ribs at the top: a dark band with two arches springing from the piers
    rib = np.zeros((VH, VW), bool)
    for (cx, r) in ((300, 70), (408, 52)):
        d = np.hypot(xs - cx, (ys - 70) * 1.25); rib |= (np.abs(d - r) < 2.2) & (ys < 70)
    base = np.where(rib, base + .8, base)
    base = np.where(ys < 10, base - (10 - ys) / 10 * 1.2, base)
    # resolve: whichever light dominates picks the ramp
    wallm = ys < WL
    warm = ((Lw - Lc * 1.6) / 3.2 + (BAYER[ys % 4, xs % 4] - .47) > 0) & (Lw > .9)     # dithered hand-over between the two lights
    tot = base + Lw + Lc
    I_w = np.clip(tot, 0, len(WARM) - 1); I_c = np.clip(tot, 0, len(COOL) - 1)
    C.ramp(wallm & warm, WARM, I_w / (len(WARM) - 1))
    C.ramp(wallm & ~warm, COOL, I_c / (len(COOL) - 1))
    # ---- window: lancet with a mullion and a quatrefoil, moonlit glass --------------------
    x0, y0, x1, y1 = WIN; wcx = (x0 + x1) / 2; wr = (x1 - x0) * .8
    win = ((xs >= x0) & (xs < x1) & (ys >= y0 + 12) & (ys < y1)) | (
        (np.hypot(xs - (x0 + wr), ys - (y0 + 12)) < wr) & (np.hypot(xs - (x1 - wr), ys - (y0 + 12)) < wr) & (ys < y0 + 12) & (ys >= y0 - 6))
    frame = ndimage.binary_dilation(win, iterations=2) & ~win
    C.ramp(frame, COOL, np.full((VH, VW), 6 / 9))
    sil_rim(C, frame, COOL[8], 0, 1)
    gl = np.clip((ys - y0 + 6) / (y1 - y0 + 6), 0, 1)
    C.ramp(win, ['#9ec4c0', '#7aa3a4', '#5f858c', '#4a6a72', '#3a525a'], gl)
    C.put(win & ((xs == int(wcx)) | (xs == int(wcx) - 1)) & (ys > y0 - 2), COOL[2])          # mullion: two lights
    for k in range(4):                                                                        # lead cames, a few panes
        C.put(win & (ys == y0 + 12 + k * 10) & (xs != int(wcx)) & (xs != int(wcx) - 1), '#3a525a')
    # ---- statue: a veiled saint, hands folded, lit warm from below, cool rim from above ----
    STW = ['#120d0e', '#1d1513', '#2b1f1a', '#3e2c22', '#56402e', '#735840', '#957556', '#b89670']
    head = raster(ell(96, 107, 6, 7), VW, VH)
    neck = raster([(90, 108), (102, 108), (103, 115), (107, 119), (112, 122), (114, 127), (78, 127), (80, 122), (85, 119), (89, 115)], VW, VH)
    robe = raster([(78, 124), (114, 124), (116, 140), (115, 152), (118, 177), (74, 177), (77, 152), (76, 140)], VW, VH)
    sm = head | neck | robe
    C.ramp(sm, STW, shade(sm, (0.2, 0.7, 0.68), amb=.2, bevel=6) * .88)
    # face under the veil: brow in shadow, cheeks and chin lit from the candles below
    face = raster(ell(96, 110, 3, 4), VW, VH)
    C.put(face, STW[5]); C.put(face & (ys >= 112), STW[6]); C.put(face & (ys <= 107), STW[3])
    # veil edge line where it falls onto the shoulders
    C.put(ndimage.binary_dilation(head | neck) & ~(head | neck) & robe & (ys < 132), STW[2])
    # sleeves bending in to hands folded in prayer
    sl = raster(limb((81, 128), (93, 143), 7, 5), VW, VH) | raster(limb((111, 128), (99, 143), 7, 5), VW, VH)
    C.ramp(sl, STW, shade(sl, (0.15, .75, .65), amb=.22, bevel=2.5) * .9)
    C.put(ndimage.binary_dilation(sl) & ~sl & robe & (ys > 132), STW[2])
    hands = raster(ell(96, 140, 2.5, 4.5), VW, VH)
    C.ramp(hands, STW, .5 + shade(hands, (0, .8, .6), amb=.3, bevel=1.5) * .45)
    # folds of the robe (dark grooves with a lit lip)
    for (xa, xb) in ((86, 81), (96, 96), (106, 111)):
        g = raster(limb((xa, 152), (xb, 176), 1.2, 1.6), VW, VH) & sm
        C.put(g, STW[1]); C.put(np.roll(g, 1, 1) & sm & ~g, STW[4])
    # cool moonlight only on the near-flat tops (head crown, shoulders)
    top = sm & ~np.roll(sm, 1, 0)
    top = top & (np.roll(top, 1, 1) | np.roll(top, -1, 1))
    C.put(top, '#56696c'); C.put(np.roll(top, 1, 0) & sm & (ys < 104), '#3f4a4e')
    # pedestal: two steps
    for (a, b, c, d) in ((70, 176, 122, 184), (62, 184, 130, 194), (56, 194, 136, WL)):
        m = (xs >= a) & (xs < b) & (ys >= c) & (ys < d) if False else (xs >= a) & (xs < c) & (ys >= b) & (ys < d)
        C.ramp(m, WARM, np.clip((3.4 + Lw * .8 - (ys - b) * .25) / 9, 0, 1))
        C.put(m & (ys == b), WARM[7]); C.put(m & (ys == d - 1), WARM[1])
    # ---- candles: clusters on the steps and the sill, wax lit from its own flame ----------
    r = rng(110); CND = []
    for (xa, xb, y, n) in ((72, 120, 176, 7), (64, 128, 184, 9), (58, 134, 194, 10), (140, 170, 204, 5), (26, 52, 204, 4)):
        xsl = sorted(r.choice(np.arange(xa, xb, 3), size=n, replace=False))
        for x in xsl: CND.append((int(x), y, int(r.integers(3, 9)), int(r.integers(1, 3))))
    for (x, y, h, w) in CND:
        top = y - h
        C.rect(x, top, w, h, '#c8b89a'); C.rect(x + w - 1, top + 1, 1, h - 1, '#8a7258') if w > 1 else C.rect(x, top + h // 2, 1, h - h // 2, '#a08868')
        C.rect(x, top, w, 1, '#efe3c4')
        C.px(x + w // 2, top - 1, '#ffd77a'); C.px(x + w // 2, top - 2, '#ff8a2a')
        if h > 5: C.px(x + w // 2, top - 3, '#c2501c')
    # ---- water: reflection of everything above, rippled, mapped onto water ramps ----------
    wm = ys >= WL
    src_y = np.clip(2 * WL - 1 - ys, 0, VH - 1)
    rip = np.where(((ys - WL) // 2) % 3 == 1, 1, np.where(((ys - WL) // 2) % 3 == 2, -1, 0)) * np.clip((ys - WL) // 12 + 1, 1, 3)
    src_x = np.clip(xs + rip, 0, VW - 1)
    refl = C.c[src_y, src_x].astype(int)
    lum = (refl[..., 0] * .3 + refl[..., 1] * .5 + refl[..., 2] * .2) / 255
    warmpx = refl[..., 0] > refl[..., 2] + 6
    depth = np.clip((ys - WL) / 66, 0, 1)
    v = np.clip(lum * 1.7 - depth * .3, 0, 1)
    wn = vnoise(VW, VH, 9, 111)
    v = v * (.8 + .4 * wn)
    v = np.where(((ys - WL) % 4 == 3) & (vnoise(VW, VH, 5, 112) > .5), v * .4, v)   # ripple slots
    nW, nC = len(WWARM) - 1, len(WCOOL) - 1
    base_c = 2.2 - depth * 1.6 + (wn - .5) * .6
    lw_ = np.where(warmpx, np.round(v * 1.15 * nW), 0)
    lc_ = np.round(np.clip(np.maximum(v * 1.1 * nC, base_c), 0, nC))
    lw_ = ndimage.median_filter(lw_, size=(1, 3)); lc_ = ndimage.median_filter(lc_, size=(1, 3))
    C.ramp(wm, WCOOL[:4], np.clip(.62 - depth * .55, 0, 1))
    lc_ = ndimage.median_filter(np.round(np.clip(v * 1.1 * nC, 0, nC)), size=(1, 3))
    usew = wm & (lw_ >= 2)
    for k in range(nW + 1): C.put(usew & (lw_ == k), WWARM[k])
    for k in range(3, nC + 1): C.put(wm & ~usew & (lc_ == k), WCOOL[k])
    # where the moon shaft meets the water: a few pale ripple dashes
    hitx = wx + ux / uy * (WL - wy)
    for k, (dx, dy, w) in enumerate(((-6, 2, 9), (2, 5, 7), (-10, 8, 5), (6, 9, 4), (-2, 13, 6), (-14, 4, 3))):
        C.rect(int(hitx + dx), WL + dy, w, 1, WCOOL[6 if k < 2 else 5])
    C.put(wm & (ys == WL), WCOOL[4])                          # the surface line catching light
    C.put(wm & (ys == WL) & (Lw > 2.5), WWARM[6])
    # floating candle stubs and lily-dark debris near the shrine
    for (x, y) in ((150, 214), (176, 222), (122, 230)):
        C.rect(x, y, 2, 2, '#a08868'); C.px(x, y - 1, '#ffd77a'); C.px(x, y - 2, '#ff8a2a')
        C.rect(x - 1, y + 3, 4, 1, WWARM[5])
    return C


if __name__ == '__main__':
    import os
    C = build(); im = C.img()
    print('shrine', *save_png(im, os.path.join(ASSETS, 'bg_shrine.png')))
    preview(im, 'shrine_2x.png')
