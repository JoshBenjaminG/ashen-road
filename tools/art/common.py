import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Shared helpers for the 480x270 slice backgrounds.
Same toolkit as tools/sprites/scene.py: numpy canvases, value noise, Bayer 4x4 ordered
dithering and raster polygons from px.py. Everything is drawn with hard pixels from a fixed set
of hex colours, then saved as an exact-palette PNG."""
import math, os, numpy as np
from scipy import ndimage
from PIL import Image
from px import hx, BAYER, raster, limb, ell

VW, VH = 480, 270
X0, Y0, TW, TH, FACE = 60, 137, 60, 33, 25
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
ASSETS = os.path.join(ROOT, 'assets')
QA = os.path.join(ROOT, 'qa')
PREV = os.path.join(HERE, 'preview')

YS, XS = np.mgrid[0:VH, 0:VW]


def rng(seed): return np.random.default_rng(seed)


def vnoise(w, h, cell, seed):
    """smooth value noise in [0,1] (cubic-zoomed random lattice), as in scene.py"""
    r = rng(seed); g = r.random((h // cell + 3, w // cell + 3))
    z = ndimage.zoom(g, cell, order=3); return np.clip(z[:h, :w], 0, 1)


def fbm(w, h, cells, seed, weights=None):
    weights = weights or [1 / (i + 1) for i in range(len(cells))]
    out = sum(vnoise(w, h, c, seed + i * 17) * wt for i, (c, wt) in enumerate(zip(cells, weights)))
    return out / sum(weights)


def dith(xs, ys, t):
    """ordered-dither threshold: True where t beats the Bayer cell (t in 0..1)"""
    return t > BAYER[ys % 4, xs % 4] + 1 / 32


def clean(mask, min_size=4, holes=True):
    """drop connected blobs smaller than min_size pixels (and fill holes that small) so
    thresholded noise never leaves lone pixels or pinholes"""
    st = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]])
    lab, n = ndimage.label(mask, st)
    if n:
        sz = ndimage.sum(mask, lab, range(1, n + 1))
        keep = np.zeros(n + 1, bool); keep[1:] = sz >= min_size
        mask = keep[lab]
    if holes:
        inv = ~mask; lab, n = ndimage.label(inv, st)
        if n:
            sz = ndimage.sum(inv, lab, range(1, n + 1))
            small = np.zeros(n + 1, bool); small[1:] = sz < min_size
            mask = mask | small[lab]
    return mask


class Canvas:
    def __init__(s, w=VW, h=VH, bg='#0d0b10'):
        s.w, s.h = w, h
        s.c = np.zeros((h, w, 3), np.uint8); s.c[:] = hx(bg)
        s.ys, s.xs = np.mgrid[0:h, 0:w]

    def put(s, mask, col): s.c[mask] = hx(col)

    def mask_poly(s, pts): return raster(pts, s.w, s.h)

    def poly(s, pts, col): s.put(raster(pts, s.w, s.h), col)

    def rect(s, x, y, w, h, col):
        x, y, w, h = int(x), int(y), int(w), int(h)
        s.c[max(0, y):max(0, y + h), max(0, x):max(0, x + w)] = hx(col)

    def px(s, x, y, col):
        x, y = int(x), int(y)
        if 0 <= x < s.w and 0 <= y < s.h: s.c[y, x] = hx(col)

    def line(s, a, b, col):
        (x0, y0), (x1, y1) = [(int(round(p[0])), int(round(p[1]))) for p in (a, b)]
        dx, dy = abs(x1 - x0), -abs(y1 - y0); sx = 1 if x0 < x1 else -1; sy = 1 if y0 < y1 else -1; e = dx + dy
        while True:
            s.px(x0, y0, col)
            if x0 == x1 and y0 == y1: break
            e2 = 2 * e
            if e2 >= dy: e += dy; x0 += sx
            if e2 <= dx: e += dx; y0 += sy

    def ramp(s, mask, cols, t):
        """dithered gradient over mask: t (0..1 array) picks a colour from cols with Bayer
        dithering between neighbouring steps"""
        n = len(cols); tt = np.clip(t, 0, 1) * (n - 1); i = np.floor(tt).astype(int); f = tt - i
        I = np.clip(i + dith(s.xs, s.ys, f), 0, n - 1)
        for k, c in enumerate(cols): s.put(mask & (I == k), c)

    def glow(s, mask, col, t, cap=1.0):
        """dithered overlay of a single colour with density t"""
        s.put(mask & dith(s.xs, s.ys, np.clip(t, 0, cap)), col)

    def img(s): return Image.fromarray(s.c, 'RGB')


def ridge(xs, base, terms, seed=0, nz=0, cell=8):
    """skyline height per column: base + sum of sines + optional noise"""
    h = np.full(xs.shape, float(base))
    for amp, freq, ph in terms: h = h + amp * np.sin(xs * freq + ph)
    if nz: h = h + (vnoise(VW, 1, cell, seed)[0][xs] - .5) * 2 * nz
    return h


def sil_rim(C, mask, col, dx=1, dy=-1):
    """1px rim light on the edge of a silhouette facing (dx,dy) (pixels whose neighbour in that
    direction is outside the mask)"""
    sh = np.zeros_like(mask)
    sy, sx = slice(max(0, -dy), C.h - max(0, dy)), slice(max(0, -dx), C.w - max(0, dx))
    ty, tx = slice(max(0, dy), C.h - max(0, -dy)), slice(max(0, dx), C.w - max(0, -dx))
    sh[sy, sx] = mask[ty, tx]
    C.put(mask & ~sh, col)


def tree(C, x, y, a, l, w, depth, col, seed=0, spread=(.35, .45), shrink=.72, mask=None):
    """recursive dead tree from scene.py"""
    if depth == 0 or l < 3: return
    x2, y2 = x + math.cos(a) * l, y + math.sin(a) * l
    m = raster(limb((x, y), (x2, y2), w, max(1, w * .6)), C.w, C.h)
    C.put(m, col)
    if mask is not None: mask |= m
    r2 = rng(int(abs(x * 7 + y * 13 + seed)))
    for sg in (-1, 1): tree(C, x2, y2, a + sg * (spread[0] + r2.random() * spread[1]), l * shrink, max(1, w * .62), depth - 1, col, seed, spread, shrink, mask)


def moon(C, mx, my, mr, cols=('#e4dccb', '#b9af9c', '#8f8678', '#c8bea9', '#a59b88'), halo=('#251e30', '#3d3446'), halo_r=(36, 25), behind=None):
    """the scene.py moon: dithered halo, terminator shading and craters. `behind` = mask of
    pixels that occlude it (drawn later anyway, used to keep the halo off silhouettes)"""
    xs, ys = C.xs, C.ys; d = np.hypot(xs - mx, ys - my)
    C.put((d < halo_r[0]) & (d >= mr) & dith(xs, ys, np.clip((halo_r[0] - d) / 15, 0, 1) * .3), halo[0])
    C.put((d < halo_r[1]) & (d >= mr) & dith(xs, ys, np.clip((halo_r[1] - d) / 4, 0, 1) * .45), halo[1])
    m = d < mr; C.put(m, cols[0])
    k = ((xs - mx) * -.55 + (ys - my) * .75) / mr
    C.put(m & (k > .38), cols[1]); C.put(m & (k > .7), cols[2])
    s = mr / 21
    for cx, cy, cr in ((-7, -6, 4), (5, 3, 5), (9, -9, 2.5), (-4, 9, 3), (-11, 3, 2)):
        dd = np.hypot(xs - mx - cx * s, ys - my - cy * s); cm = m & (dd < cr * s)
        C.put(cm, cols[3]); C.put(cm & (dd > cr * s - 1.2) & ((ys - my - cy * s) < 0), cols[4])
    return m


def stars(C, seed, n, region, cols=('#d8cfc0', '#7a7088', '#4a4258'), bright=.12):
    """single-pixel stars, only inside region, never touching each other"""
    r = rng(seed); placed = np.zeros((C.h, C.w), bool)
    for _ in range(n * 3):
        if n <= 0: break
        x, y = int(r.integers(0, C.w)), int(r.integers(0, C.h))
        if not region[y, x] or placed[max(0, y - 2):y + 3, max(0, x - 2):x + 3].any(): continue
        u = r.random(); col = cols[0] if u < bright else (cols[1] if u < .5 else cols[2])
        C.px(x, y, col); placed[y, x] = True; n -= 1
        if col == cols[0] and r.random() < .35:          # a few brighter stars get a 1px cross
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): C.px(x + dx, y + dy, cols[2])
    return placed


def save_png(img, path):
    """exact-palette PNG (no colour drift), optimize=True"""
    a = np.asarray(img.convert('RGB'))
    flat = a.reshape(-1, 3); key = (flat[:, 0].astype(np.int64) << 16) | (flat[:, 1].astype(np.int64) << 8) | flat[:, 2]
    uniq, inv = np.unique(key, return_inverse=True)
    if len(uniq) > 256: raise ValueError(f'{path}: {len(uniq)} colours (>256)')
    pal = np.stack([(uniq >> 16) & 255, (uniq >> 8) & 255, uniq & 255], 1).astype(np.uint8)
    p = Image.fromarray(inv.reshape(a.shape[:2]).astype(np.uint8), 'P')
    p.putpalette(pal.flatten().tolist())
    os.makedirs(os.path.dirname(path), exist_ok=True)
    p.save(path, optimize=True)
    return os.path.getsize(path), len(uniq)


def strays(img):
    """pixels that differ from all 8 neighbours while those neighbours share one colour:
    the lone dots a cleanup should catch (stars are expected to show up here)"""
    a = np.asarray(img.convert('RGB')).astype(np.int32); k = (a[..., 0] << 16) | (a[..., 1] << 8) | a[..., 2]
    p = np.pad(k, 1, mode='edge'); c = p[1:-1, 1:-1]
    nb = [p[1 + dy:p.shape[0] - 1 + dy, 1 + dx:p.shape[1] - 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1) if dy or dx]
    same = np.ones_like(c, bool)
    for q in nb[1:]: same &= q == nb[0]
    return same & (nb[0] != c)


def preview(img, name, scale=2):
    os.makedirs(PREV, exist_ok=True)
    p = os.path.join(PREV, name)
    img.resize((img.width * scale, img.height * scale), Image.NEAREST).save(p)
    return p


def crop_preview(img, box, name, scale=4):
    os.makedirs(PREV, exist_ok=True)
    c = img.crop(box); p = os.path.join(PREV, name)
    c.resize((c.width * scale, c.height * scale), Image.NEAREST).save(p); return p


def flame_sprite(frame=0, scale=1.0):
    """one static frame of the scene.py brazier flame (RGBA)"""
    import scene
    f = scene.flames(n=8)[frame]
    a = np.asarray(f).copy(); m = clean(a[..., 3] > 127, 3, holes=False); a[~m, 3] = 0   # drop the loose ember pixels
    f = Image.fromarray(a, 'RGBA')
    if scale != 1.0: f = f.resize((max(1, round(f.width * scale)), max(1, round(f.height * scale))), Image.NEAREST)
    return f


def paste(C, sprite, x, y):
    """alpha-test paste of an RGBA sprite onto the canvas (hard edges)"""
    a = np.asarray(sprite); h, w = a.shape[:2]
    x, y = int(x), int(y)
    x0, y0, x1, y1 = max(0, x), max(0, y), min(C.w, x + w), min(C.h, y + h)
    if x1 <= x0 or y1 <= y0: return
    sub = a[y0 - y:y1 - y, x0 - x:x1 - x]; m = sub[..., 3] > 127
    C.c[y0:y1, x0:x1][m] = sub[..., :3][m]


def shade(mask, light, amb=.25, bevel=3.0, spec=0.0):
    """px.py-style bevel shading for a flat mask with an arbitrary light vector (x right, y down,
    z toward the viewer). Returns 0..1 per pixel (0 outside the mask)."""
    L = np.array(light, float); L /= np.linalg.norm(L)
    d = ndimage.distance_transform_edt(mask); R = max(.6, bevel)
    t = np.clip(d / R, 0, 1); h = np.sqrt(1 - (1 - t) ** 2) * R
    gy, gx = np.gradient(h)
    N = np.dstack([-gx, -gy, np.ones_like(h)]); N /= np.linalg.norm(N, axis=2, keepdims=True)
    v = amb + (1 - amb) * np.clip(N @ L, 0, 1)
    if spec:
        Hv = L + np.array([0, 0, 1.]); Hv /= np.linalg.norm(Hv); v = v + spec * np.clip(N @ Hv, 0, 1) ** 18
    return np.where(mask, np.clip(v, 0, 1), 0)
