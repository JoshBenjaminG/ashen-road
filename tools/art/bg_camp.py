"""[camp] Campfire site: a clearing in a burnt pine wood at night. The fire sits low on the left inside a ring
of stones, a spade stands in a fresh mound of ash beside it (dig), a fallen log to sit on (rest). The light is
the fire alone: warm, short-reaching, dying into cool blue-black toward the right, where the site's text panel
sits (right ~55% kept dark and calm)."""
import math, numpy as np
from common import *
from px import raster, ell, limb

COOL = ['#07070a', '#0b0b10', '#101117', '#16181f', '#1d2129', '#262b33', '#313840', '#3e4850']
WARM = ['#07070a', '#100b0c', '#1a1110', '#261712', '#341f14', '#462816', '#5e3518', '#7c461c', '#a35e24', '#cf7e2e', '#f0a446']
SKY = ['#060509', '#09080e', '#0c0b13', '#100e18', '#14111d', '#1a1522']
FX, FY = 104, 204           # the fire's foot
GL = 150                    # where the ground starts (back edge of the clearing)


def build():
    C = Canvas(bg=SKY[0]); xs, ys = C.xs, C.ys
    df = np.hypot((xs - FX) / 1.15, (ys - FY) * np.where(ys < FY, 1.05, 1.6))
    Lw = 7.6 * np.clip(1 - df / 170, 0, 1) ** 2.1                       # firelight, in ramp steps
    # ---- sky: near-black, a few cold stars, a faint glow of smoke above the fire ----------
    C.ramp(ys < GL, SKY, np.clip(ys / GL, 0, 1) * .9)
    stars(C, 401, 70, ys < 96)
    smoke = (np.abs(xs - FX - (FY - ys) * .18 - np.sin(ys * .07) * 6) < 6 + (FY - ys) * .1) & (ys < FY - 40) & (ys > 20)
    C.glow(smoke, '#141219', np.clip((ys - 20) / 160, 0, .35) * vnoise(VW, VH, 9, 402))
    # ---- far wood: two ranks of pine tops, cool, the near rank catching a little warmth ----
    def pines(base, amp, step, seed):
        r = rng(seed); h = np.full(VW, float(base))
        x = -step
        while x < VW + step:
            tx = x + r.integers(-step // 3, step // 3 + 1); th = amp * (.6 + .6 * r.random()); w = step * (.55 + .3 * r.random())
            col = np.arange(VW); h = np.minimum(h, np.where(np.abs(col - tx) < w, base - th * (1 - np.abs(col - tx) / w), base))
            x += step
        nz = (vnoise(VW, 1, 3, seed + 1)[0] - .5) * 3
        return h + nz
    far = pines(GL - 18, 34, 13, 403); near = pines(GL - 4, 52, 19, 404)
    farm = ys >= far[xs]; nearm = ys >= near[xs]
    C.ramp(farm & (ys < GL), COOL, np.full((VH, VW), 1.5 / 7))
    C.ramp(nearm & (ys < GL), COOL, np.clip(.4 / 7 + Lw * .02, 0, 1))
    C.glow(nearm & (ys < GL) & (Lw > 1.2), WARM[2], np.clip((Lw - 1.2) / 6, 0, .5))
    # ---- ground: trodden earth and ash, lit by the fire ---------------------------------
    gm = ys >= GL
    gn = fbm(VW, VH, (16, 6, 3), 405)
    gdepth = np.clip((ys - GL) / (VH - GL), 0, 1)
    gbase = .3 + gdepth * .5 + (gn - .5) * 1.2
    tot = gbase + Lw
    warm = gm & (Lw > .5) & ((Lw - .5) / 3.2 + (BAYER[ys % 4, xs % 4] - .5) > 0)
    C.ramp(gm & ~warm, COOL, np.clip((gbase + 1.2) / 7, 0, 1) * .7)
    C.ramp(warm, WARM, np.clip(tot * .9 / 10, 0, 1))
    # pebbles and pine needles scattered (dark specks, lit tops near the fire)
    r = rng(406)
    for _ in range(260):
        x, y = int(r.integers(0, VW)), int(r.integers(GL + 2, VH))
        l = Lw[y, x]
        C.px(x, y, WARM[max(1, min(8, int(l * .9 + 1)))] if l > 1.2 else COOL[int(r.integers(3, 6))])
        if r.random() < .3: C.px(x + 1, y, COOL[1] if l < 1.2 else WARM[2])
    # ---- trees: two tall burnt pines framing the clearing, rim-lit on the fire side -------
    for (tx0, w, top, seed) in ((14, 16, -10, 407), (214, 12, 8, 408), (300, 10, 18, 409), (420, 14, 0, 410)):
        bark = (xs >= tx0) & (xs < tx0 + w) & (ys >= top) & (ys < GL + 10 + (tx0 % 7))
        bark = bark | raster([(tx0 - 3, GL + 14), (tx0 + w + 3, GL + 14), (tx0 + w, GL + 4), (tx0, GL + 4)], VW, VH)   # root flare
        cyl = np.sqrt(np.clip(1 - ((xs - tx0 - w / 2) / (w / 2 + .01)) ** 2, 0, 1))
        side = np.sign(FX - (tx0 + w / 2))
        lit = np.clip(Lw * (.35 + .65 * np.clip((xs - tx0 - w / 2) * side / (w / 2), 0, 1)), 0, 9)
        bn = vnoise(VW, VH, 3, seed)
        grooves = ((xs - tx0 + (bn * 3).astype(int)) % 4 == 0)
        v = .4 + cyl * .9 - grooves * .6 + lit * .85
        C.ramp(bark & (lit > .8), WARM, np.clip(v / 10, 0, 1))
        C.ramp(bark & (lit <= .8), COOL, np.clip((.3 + cyl * 1.4 - grooves * .5) / 7, 0, 1))
        # a few dead branches
        rb = rng(seed)
        for k in range(4):
            by = top + 20 + k * 22 + int(rb.integers(0, 10)); bl = int(rb.integers(10, 22)); d = 1 if k % 2 else -1
            for i in range(bl):
                x = tx0 + (w if d > 0 else 0) + d * i; y = by - i // 3
                C.px(x, y, COOL[3] if Lw[min(VH - 1, max(0, y)), min(VW - 1, max(0, x))] < 1.5 else WARM[4])
    # ---- fallen log to sit on, left of the fire ------------------------------------------
    logm = raster(limb((14, 230), (66, 220), 9, 8), VW, VH)
    lv = shade(logm, (0.8, -0.2, 0.55), amb=.18, bevel=4)
    C.ramp(logm, WARM, np.clip((lv * 3.4 + Lw[..., ] * .55) / 10, 0, 1))
    endm = raster(ell(66, 220, 4, 8), VW, VH)
    C.ramp(endm, WARM, np.clip((3.6 + Lw * .55 - (np.hypot(xs - 66, (ys - 220) / 2) < 1.6) * 1.5) / 10, 0, 1))
    for k in range(3): C.put(raster(ell(66, 220, 3.2 - k, 7 - k * 2.2), VW, VH) & ~raster(ell(66, 220, 2.6 - k, 6 - k * 2.2), VW, VH), WARM[5])   # rings
    for x in range(18, 62, 4): C.px(x, 222 + (62 - x) // 5, WARM[2])      # bark seams
    # ---- the fire: stone ring, crossed logs, flame -------------------------------------
    ring = []
    for k in range(13):
        a = k / 13 * 2 * math.pi; sx = FX + math.cos(a) * 25; sy = FY + math.sin(a) * 7
        ring.append((sx, sy, 4 + (k * 7) % 3, 3 + (k * 5) % 2))
    ring.sort(key=lambda s: s[1])
    for (sx, sy, rx, ry) in ring:
        m = raster(ell(sx, sy, rx, ry), VW, VH)
        sv = shade(m, (FX - sx, -6, 6), amb=.25, bevel=2)
        front = sy > FY
        C.ramp(m, WARM, np.clip((2.2 + sv * (5.4 if not front else 2.4)) / 10, 0, 1))
    for (a, b) in (((FX - 16, FY + 3), (FX + 12, FY - 5)), ((FX - 12, FY - 5), (FX + 16, FY + 3)), ((FX - 3, FY + 4), (FX + 4, FY - 7))):
        m = raster(limb(a, b, 3.2, 2.6), VW, VH)
        C.ramp(m, WARM, np.clip((1.5 + shade(m, (0, -1, .6), amb=.2, bevel=1.5) * 3) / 10, 0, 1))
        C.put(m & (vnoise(VW, VH, 2, 411) > .72), '#c2501c')       # glowing cracks in the char
    coals = raster(ell(FX, FY - 1, 13, 4), VW, VH) & ~raster(ell(FX, FY - 3, 9, 2), VW, VH)
    C.put(coals & (vnoise(VW, VH, 2, 412) > .45), '#ec6418'); C.put(coals & (vnoise(VW, VH, 2, 413) > .7), '#ffd77a')
    for (fr, sc, ox, oy) in ((0, 1.7, -2, -2), (3, 1.15, -12, 2), (5, 1.1, 8, 2)):
        f = flame_sprite(fr, sc); paste(C, f, FX + ox - f.width // 2, FY + oy - f.height + 2)
    # sparks drifting up and to the right
    r = rng(414)
    for _ in range(34):
        t = r.random(); x = FX + (r.random() - .4) * 30 + t * 40; y = FY - 60 - t * 110 + r.normal(0, 6)
        if 0 <= int(y) < VH and 0 <= int(x) < VW:
            C.px(x, y, '#ffd77a' if t < .3 else '#ec6418' if t < .7 else '#86262a')
    # ---- the dig: a fresh mound of ash and earth with a spade standing in it -------------
    MX, MY = 168, 218
    mound = raster([(MX - 32, MY + 7), (MX - 22, MY - 4), (MX - 8, MY - 12), (MX + 8, MY - 11), (MX + 22, MY - 3), (MX + 34, MY + 7)], VW, VH)
    mv = shade(mound, (FX - MX, -8, 10), amb=.22, bevel=5)
    C.ramp(mound, WARM, np.clip((1.2 + mv * 3.6 + Lw * .35 + (vnoise(VW, VH, 3, 415) - .5) * 1.2) / 10, 0, 1))
    C.put(mound & (vnoise(VW, VH, 2, 416) > .8) & (Lw > 1.5), '#6a5c52')          # pale ash flecks
    hole = raster(ell(MX - 44, MY + 6, 10, 3), VW, VH); C.put(hole, '#0b0807'); C.put(hole & (ys <= MY + 6), '#1a1110')
    handle = raster(limb((MX + 4, MY - 8), (MX + 18, MY - 60), 2.0, 1.7), VW, VH)
    C.ramp(handle, WARM, np.clip((2.4 + shade(handle, (-1, 0, .6), amb=.3, bevel=1) * 3.5) / 10, 0, 1))
    grip = raster(limb((MX + 12, MY - 63), (MX + 24, MY - 59), 1.7, 1.7), VW, VH); C.put(grip, WARM[4]); C.put(grip & (xs < MX + 17), WARM[6])
    blade = raster([(MX - 3, MY - 8), (MX + 9, MY - 12), (MX + 12, MY - 1), (MX, MY + 3)], VW, VH)
    C.ramp(blade, COOL, np.clip((2.5 + shade(blade, (-1, -.3, .5), amb=.3, bevel=1.5) * 3) / 7, 0, 1))
    C.put(blade & ~np.roll(blade, 1, 1), WARM[7])                    # firelit edge of the blade
    # ---- the dark: pull the right side down so the panel sits on calm ground -------------
    fade = (np.clip((xs - 220) / 220, 0, 1) * .85 + np.clip((ys - 250) / 20, 0, 1) * .3) * np.clip(1 - Lw / 2.5, 0, 1)
    C.put(dith(xs, ys, fade * .55), COOL[0])
    return C


if __name__ == '__main__':
    import os
    C = build(); im = C.img()
    print('camp', *save_png(im, os.path.join(ASSETS, 'bg_camp.png')))
    preview(im, 'camp_2x.png')
