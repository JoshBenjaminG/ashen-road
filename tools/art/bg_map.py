"""[map] The act map backdrop: layered ash-dark mountains under a smouldering sky, a far
fortress on the highest peak (the boss's seat, small and low contrast), framing crags with dead
trees at both edges. The centre column (x ~150-330), where the UI draws its 4-node path, is kept
smooth and low contrast: no stars, no trees, no hard edges brighter than a ramp step or two."""
import math, numpy as np
from common import *

ASH = ['#060508', '#09080c', '#0c0a10', '#100d14', '#141118', '#19151c', '#1f1a21', '#262026', '#2e262b', '#382d2f']
SKY = ['#060508', '#08070b', '#0b090f', '#0f0c13', '#140f16', '#1a1219', '#22161a', '#2c1a1b', '#381f1c', '#45241d']
EMBER = ['#3a2224', '#5a2a1e', '#8a3a1c', '#c2501c', '#ff8a2a']


def build():
    C = Canvas(bg=ASH[0]); xs, ys = C.xs, C.ys
    cdist = np.abs(xs - 240) / 240                     # 0 at the centre column, 1 at the edges
    # sky: black at the top, a low smouldering haze toward the ranges
    idx = np.clip((ys - 6) / 124, 0, 1) ** 1.2 * 6.4
    idx = idx + 2.2 * np.clip(1 - np.hypot((xs - 240) / 2.0, ys - 92) / 110, 0, 1) ** 1.4   # smoulder behind the far peak
    idx = idx + 3.0 * np.clip(1 - np.hypot((xs - 240) / 1.3, ys - 40) / 40, 0, 1) ** 1.5      # the fortress's own glow
    C.ramp(ys >= 0, SKY, np.clip(idx, 0, 9) / 9)
    # a few faint stars, only toward the upper corners
    stars(C, 301, 26, (ys < 70) & (cdist > .45), cols=('#4a4258', '#2a2636', '#2a2636'), bright=.3)
    # far range with the fortress peak in the middle
    hF = ridge(xs, 100, [(8, .02, .4), (4, .055, 1.9), (2, .12, .2)], seed=302, nz=2)
    hF = hF - 50 * np.clip(1 - np.abs(xs - 240) / 72, 0, 1) ** 1.6                      # the high peak
    pk = int(hF[0, 240]) + 5
    hF = np.where(np.abs(xs - 240) < 17, np.maximum(hF, pk), hF)                          # a shelf for the fortress
    mF = ys > hF
    fi = 4.0 - (ys - hF) / 70 + np.clip((ys - 118) / 30, 0, 1) * 2.4                       # haze pooling at its foot
    C.ramp(mF, ASH, np.clip(fi, 0, 9) / 9)
    sil_rim(C, mF, ASH[6], 1, -1)
    # the fortress on the peak: small, a shade darker than the peak, two ember windows
    fm = np.zeros((VH, VW), bool)
    fm |= (xs >= 228) & (xs < 253) & (ys >= pk - 8) & (ys < pk + 2)                       # curtain wall
    for x in range(228, 253, 3): fm[pk - 10:pk - 8, x:x + 2] = True                        # crenels
    fm |= (xs >= 236) & (xs < 244) & (ys >= pk - 22) & (ys < pk)                          # keep
    for x in (236, 239, 242): fm[pk - 24:pk - 22, x:x + 2] = True
    fm |= (xs >= 224) & (xs < 230) & (ys >= pk - 13) & (ys < pk + 2)                       # flanking towers
    fm |= (xs >= 251) & (xs < 257) & (ys >= pk - 15) & (ys < pk + 2)
    fm |= C.mask_poly([(223, pk - 13), (227, pk - 19), (231, pk - 13)]) | C.mask_poly([(250, pk - 15), (254, pk - 22), (258, pk - 15)])
    C.put(fm, ASH[1]); sil_rim(C, fm, ASH[4], 0, -1)
    C.rect(239, pk - 17, 2, 3, EMBER[2]); C.rect(239, pk - 16, 2, 1, EMBER[3]); C.rect(226, pk - 9, 1, 2, EMBER[1])
    # mid range: darker, with the haze lifting off its foot
    hM = ridge(xs, 140, [(10, .016, 2.2), (5, .043, .7), (2, .11, 1.3)], seed=303, nz=3) - 22 * cdist ** 1.5
    mM = ys > hM
    mi = 3.0 - (ys - hM) / 50 + np.clip((ys - 166) / 34, 0, 1) * 2.2
    C.ramp(mM, ASH, np.clip(mi, 0, 9) / 9)
    sil_rim(C, mM, ASH[5], 1, -1)
    # two foothill layers in the valley, each darker, each with haze lifting off its foot
    for k, (b0, sd) in enumerate(((184, 307), (214, 308))):
        hV = ridge(xs, b0, [(6, .025, 1 + k), (3, .07, 2 * k), (1.5, .15, .5)], seed=sd, nz=2)
        mV = ys > hV
        vi = 2.4 - k * .5 - (ys - hV) / 40 + np.clip((ys - hV - 18) / 30, 0, 1) * (1.8 - k * .6)
        C.ramp(mV, ASH, np.clip(vi, 0, 9) / 9)
        sil_rim(C, mV, ASH[4 - k], 1, -1)
    C.ramp(ys >= 244, ASH, np.clip(1.6 - (ys - 244) / 14, 0, 9) / 9)
    # near crags rising at both edges (centre stays open); stratified with lit ledges
    hN = 300 - 260 * np.clip((cdist - .42) / .58, 0, 1) ** .85 + (vnoise(VW, 1, 6, 304)[0][xs] - .5) * 10
    mN = ys > hN
    nn = vnoise(VW, VH, 5, 305)
    ni = 1.8 + (nn - .5) * .8 - (ys - hN) / 110
    C.ramp(mN, ASH, np.clip(ni, 0, 9) / 9)
    led = clean(mN & ((ys + (np.where(xs < 240, xs, 480 - xs)) * .6) % 10 < 1) & (nn > .45), 6)
    C.put(led, ASH[0]); C.put(clean(np.roll(led, -1, 0) & mN & ~led & (nn > .5), 4), ASH[4])
    sil_rim(C, mN, ASH[5], 1, 0); sil_rim(C, mN, ASH[4], -1, 0); sil_rim(C, mN, ASH[5], 0, -1)
    # dead trees on the crag tops
    for (x, a) in ((28, -1.35), (64, -1.5), (452, -1.75), (420, -1.6)):
        y = int(np.argmax(mN[:, x])) + 2
        tree(C, x, y, a, 16, 3, 5, ASH[1], seed=x)
    # floor of the valley falls to black; edge vignette as ramp steps, not black dots

    return C


if __name__ == '__main__':
    import os
    C = build(); im = C.img()
    print('map', *save_png(im, os.path.join(ASSETS, 'bg_map.png')))
    preview(im, 'map_2x.png')
