"""[shop] The ash pedlar: a covered cart pulled off the road at dusk, hood patched, wares hung from the ribs,
a lantern on a crooked pole. A hooded pedlar sits on a crate beside the wheel. Shown dimmed behind the shop's
wares, so the middle band stays quiet; the interest sits in the lantern light and the cart's silhouette."""
import math, numpy as np
from common import *
from px import raster, ell, limb

SKY = ['#0b0910', '#120d17', '#1a121d', '#241721', '#311c24', '#432326', '#572b27', '#6e3626']
COOL = ['#08080b', '#0d0d12', '#131319', '#1a1b22', '#22252c', '#2c3137', '#373f44']
WARM = ['#08080b', '#110c0e', '#1a1112', '#251714', '#331e16', '#452817', '#5c3519', '#7a4720', '#a0622a', '#c98538', '#eab25a']
CANVAS = ['#120f10', '#1c1716', '#2a211d', '#3a2e26', '#4d3d30', '#66513d', '#806a50']
LX, LY = 318, 110           # lantern
GL = 176                    # horizon / road edge


def build():
    C = Canvas(bg=SKY[0]); xs, ys = C.xs, C.ys
    dl = np.hypot(xs - LX, (ys - LY) * 1.1)
    Ll = 7.6 * np.clip(1 - dl / 200, 0, 1) ** 1.7
    # ---- sky: dusk, ember low on the horizon, a few early stars ---------------------------
    C.ramp(ys < GL, SKY, np.clip((ys - 10) / (GL - 10), 0, 1) ** 1.6)
    stars(C, 501, 26, ys < 70)
    hills = ridge(xs, GL - 14, ((6, .013, 1), (4, .041, 2.2)), seed=502, nz=3)
    hm = (ys >= hills) & (ys < GL); C.ramp(hm, COOL, np.full((VH, VW), 1 / 6))
    sil_rim(C, hm, '#3a2226', 0, -1)
    # ---- ground: the road's verge, rutted, lantern-lit near the cart ---------------------
    gm = ys >= GL
    gn = fbm(VW, VH, (14, 5, 2), 503)
    ruts = (np.abs(ys - (GL + 30 + (xs - 240) * .05)) < 2) | (np.abs(ys - (GL + 58 + (xs - 240) * .09)) < 3)
    gb = .5 + (gn - .5) * 1.2 + np.clip((ys - GL) / 94, 0, 1) * .6 - ruts * .5
    warm = gm & (Ll > .5) & ((Ll - .5) / 3 + (BAYER[ys % 4, xs % 4] - .5) > 0)
    C.ramp(gm & ~warm, COOL, np.clip((gb + 1.2) / 6, 0, 1) * .75)
    C.ramp(warm, WARM, np.clip((gb + Ll) * .85 / 10, 0, 1))
    r = rng(504)
    for _ in range(160):
        x, y = int(r.integers(0, VW)), int(r.integers(GL + 2, VH)); l = Ll[y, x]
        C.px(x, y, WARM[max(1, min(7, int(l + 1)))] if l > 1 else COOL[int(r.integers(2, 5))])
    # ---- the cart -------------------------------------------------------------------------
    CX0, CX1, CY0, CY1 = 196, 330, 150, 196            # box body
    body = (xs >= CX0) & (xs < CX1) & (ys >= CY0) & (ys < CY1)
    planks = ((ys - CY0) % 8 == 7) | (((xs - CX0) % 34 == 0) & body)
    bv = 1.2 + (vnoise(VW, VH, 4, 505) - .5) * .8 - planks * .8 + np.clip((xs - CX0) / (CX1 - CX0), 0, 1) * 1.2
    C.ramp(body, WARM, np.clip((bv + Ll * .7) / 10, 0, 1))
    C.put(body & (ys == CY0), WARM[6])
    # hood: arched canvas over ribs, patched, lit from the lantern on its right
    hood = raster([(CX0 - 4, CY0)] + [(CX0 - 4 + (CX1 - CX0 + 8) * t, CY0 - 66 * math.sin(math.pi * t) ** .55) for t in np.linspace(0, 1, 24)] + [(CX1 + 4, CY0)], VW, VH)
    hv = shade(hood, (1.2, -.6, .7), amb=.2, bevel=10)
    hn = vnoise(VW, VH, 5, 506)
    C.ramp(hood, CANVAS, np.clip(hv * .5 + Ll * .04 + (hn - .5) * .12, 0, 1))
    for k in range(1, 5):                                  # ribs show as seams in the canvas
        rx = CX0 + (CX1 - CX0) * k / 5
        C.put(hood & (np.abs(xs - rx - (ys - CY0) * .02) < 1), CANVAS[1])
    for (px0, py0, w, h) in ((222, 112, 16, 12), (284, 104, 14, 16), (250, 132, 18, 9)):   # patches
        pm = hood & (xs >= px0) & (xs < px0 + w) & (ys >= py0) & (ys < py0 + h)
        C.ramp(pm, CANVAS, np.clip(hv * .38 + .06, 0, 1)); C.put(pm & ((xs == px0) | (ys == py0)), CANVAS[1])
    # open back of the hood: dark interior with wares
    mouth = raster(ell(CX1 - 2, CY0 - 22, 10, 26), VW, VH) & hood & (ys < CY0)
    C.put(mouth, '#0e0a0a')
    # hung wares on the hood's edge: pots, a bundle of herbs, a bell
    for (x, l, kind) in ((206, 14, 'pot'), (232, 9, 'herb'), (262, 18, 'pot'), (300, 12, 'bell')):
        top = CY0 - 6 + (2 if kind == 'herb' else 0)
        C.line((x, top), (x, top + l), '#2a201a')
        y = top + l
        if kind == 'pot':
            m = raster(ell(x, y + 5, 5, 4.5), VW, VH); C.ramp(m, WARM, np.clip((2 + shade(m, (1, -.5, .6), amb=.25, bevel=2) * 3 + Ll * .5) / 10, 0, 1))
        elif kind == 'bell':
            m = raster([(x - 4, y + 8), (x - 3, y + 2), (x, y), (x + 3, y + 2), (x + 4, y + 8)], VW, VH); C.ramp(m, WARM, np.clip((3 + shade(m, (1, -.4, .6), amb=.3, bevel=2) * 4 + Ll * .4) / 10, 0, 1))
        else:
            for k in range(5): C.line((x, y), (x - 3 + k * 1.5, y + 7), '#3f4a2e' if k % 2 else '#56603a')
    # wheel (front) with spokes; shafts resting on the ground
    WX, WY, WR = 236, 198, 20
    dw = np.hypot(xs - WX, ys - WY)
    rim = (dw < WR) & (dw >= WR - 3); hub = dw < 4
    ang = np.arctan2(ys - WY, xs - WX)
    spokes = (dw < WR - 2) & (np.abs(((ang + .3) % (math.pi / 4)) - math.pi / 8) * dw < 1.2)
    wm = rim | hub | spokes
    C.ramp(wm, WARM, np.clip((1.5 + (Ll * .9) + rim * .6 - (xs < WX) * .8) / 10, 0, 1))
    C.put(rim & (dw >= WR - 1) & (ys < WY), WARM[5])
    for a, b in (((CX0 + 2, CY1 - 6), (150, 228)), ((CX0 + 2, CY1 - 2), (156, 234))):
        m = raster(limb(a, b, 1.8, 1.6), VW, VH); C.ramp(m, WARM, np.clip((1.6 + Ll * .6) / 10, 0, 1))
    # ---- lantern on a crooked pole ------------------------------------------------------
    pole = raster(limb((352, 234), (346, 92), 2.2, 1.8), VW, VH) | raster(limb((346, 94), (322, 96), 1.6, 1.4), VW, VH)
    C.ramp(pole, WARM, np.clip((1.6 + shade(pole, (-1, 0, .6), amb=.3, bevel=1) * 2.5 + Ll * .35) / 10, 0, 1))
    C.line((LX + 4, 96), (LX + 4, LY - 9), '#2a201a')
    cage = raster([(LX - 1, LY - 9), (LX + 9, LY - 9), (LX + 11, LY + 6), (LX - 3, LY + 6)], VW, VH)
    C.put(cage, '#ffd77a'); C.put(raster(ell(LX + 4, LY - 1, 3, 5), VW, VH), '#fff6d0')
    C.put(cage & (((xs - LX) % 5 == 1) | (ys == LY - 9) | (ys == LY + 5)), '#3a2414')
    C.rect(LX - 2, LY - 12, 14, 3, '#3a2414'); C.rect(LX - 3, LY + 6, 16, 2, '#3a2414')
    halo = (dl < 24) & ~cage
    C.glow(halo & ~pole & ~hood, '#5a3a22', np.clip(1 - dl / 24, 0, 1) * .5)
    # ---- the pedlar: hooded, sitting on a crate by the wheel, face lost in the hood ------
    crate = (xs >= 266) & (xs < 290) & (ys >= 206) & (ys < 224)
    C.ramp(crate, WARM, np.clip((2.2 + Ll * .7 - (((ys - 206) % 6) == 5) * 1.2 - (xs > 286) * 1) / 10, 0, 1))
    cloak = raster([(266, 208), (269, 184), (274, 172), (282, 168), (290, 172), (295, 184), (298, 208), (300, 222), (264, 222)], VW, VH)
    hoodp = raster(ell(282, 168, 9, 10), VW, VH)
    fig = cloak | hoodp
    fv = shade(fig, (1.1, -.5, .6), amb=.15, bevel=5)
    C.ramp(fig, WARM, np.clip((fv * 4.2 + Ll * .45) / 10, 0, 1))
    face = raster(ell(285, 170, 5, 6), VW, VH); C.put(face, '#0c0808')
    C.px(286, 169, '#c98538'); C.px(289, 169, '#c98538')          # two points of reflected light where eyes are
    hand = raster(ell(298, 196, 3, 2.5), VW, VH); C.ramp(hand, WARM, np.full((VH, VW), .55))
    # a little stack of coin on the crate
    for k in range(4): C.rect(272 + (k % 2), 204 - k * 2, 6, 2, '#c98538' if k % 2 else '#eab25a')
    # ---- vignette: keep the edges dark --------------------------------------------------
    v = np.clip((np.hypot((xs - 260) / 300, (ys - 150) / 190) - .62) * 1.6, 0, 1) * np.clip(1 - Ll / 2, 0, 1) * (ys >= GL)
    C.put(dith(xs, ys, v * .6), COOL[0])
    return C


if __name__ == '__main__':
    import os
    C = build(); im = C.img()
    print('shop', *save_png(im, os.path.join(ASSETS, 'bg_shop.png')))
    preview(im, 'shop_2x.png')
