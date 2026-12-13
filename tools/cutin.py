import sys
import numpy as np
from PIL import Image
from collections import deque

src = sys.argv[1] if len(sys.argv) > 1 else 'tools/src/cutin/kit_cutin_source.png'
out = sys.argv[2] if len(sys.argv) > 2 else 'assets/kit_cutin.png'
W, H = 160, 128
pal_hex = '#141217,#27252e,#524845,#656681,#6d718e,#9295af,#bdb8bc,#d0d4e4,#fffcf1,#fdf4eb,#ffffff,#f7d7b9,#d48885,#d0483e,#a13547,#69283c,#684134,#915c3e,#9e754c,#ffdf91,#3a83b4'.split(',')
im = Image.open(src).convert('RGBA')
a = np.array(im).astype(int)
h, w = a.shape[:2]
rgb = a[..., :3]
white = (rgb.min(2) >= 238) & (a[..., 3] > 0)
bg = np.zeros((h, w), bool)
q = deque()
for x in range(w):
    for y in (0, h - 1):
        if white[y, x] and rgb[y, x].min() >= 250:
            bg[y, x] = True; q.append((y, x))
for y in range(h):
    for x in (0, w - 1):
        if white[y, x] and rgb[y, x].min() >= 250 and not bg[y, x]:
            bg[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        ny, nx = y + dy, x + dx
        if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx] and white[ny, nx]:
            bg[ny, nx] = True; q.append((ny, nx))
bg |= a[..., 3] < 128
pal = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in pal_hex])
def lab(c):
    c = c / 255.0
    c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
    M = np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]])
    xyz = c @ M.T / np.array([.9505, 1, 1.089])
    f = np.where(xyz > .008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
pl = lab(pal.astype(float))
il = lab(rgb.astype(float).reshape(-1, 3))
idx = np.argmin(((il[:, None, :] - pl[None]) ** 2).sum(2), 1).reshape(h, w)
idx[bg] = -1
o = np.zeros((H, W, 4), np.uint8)
sx, sy = w / W, h / H
for j in range(H):
    for i in range(W):
        x0, x1 = int(i * sx + sx * .2), max(int(i * sx + sx * .2) + 1, int((i + 1) * sx - sx * .2))
        y0, y1 = int(j * sy + sy * .2), max(int(j * sy + sy * .2) + 1, int((j + 1) * sy - sy * .2))
        cell = idx[y0:y1, x0:x1].ravel()
        v, n = np.unique(cell, return_counts=True)
        k = v[np.argmax(n)]
        if k >= 0:
            o[j, i, :3] = pal[k]; o[j, i, 3] = 255
key = (o[..., 0].astype(int) << 16) | (o[..., 1].astype(int) << 8) | o[..., 2].astype(int)
key[o[..., 3] == 0] = -1
for _ in range(2):
    k2 = key.copy()
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            nb = [key[y - 1, x], key[y + 1, x], key[y, x - 1], key[y, x + 1]]
            v, c = np.unique(nb, return_counts=True)
            if key[y, x] != -1 and key[y, x] not in nb and c.max() >= 3 and v[c.argmax()] != -1:
                k2[y, x] = v[c.argmax()]
    key = k2
m = key >= 0
o = np.zeros((H, W, 4), np.uint8)
o[..., 0] = (key >> 16) & 255
o[..., 1] = (key >> 8) & 255
o[..., 2] = key & 255
o[..., 3] = np.where(m, 255, 0)
o[~m, :3] = 0
Image.fromarray(o, 'RGBA').save(out)
