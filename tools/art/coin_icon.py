"""Coin icon for the top bar and shop prices: a worn, tarnished gold coin stamped with an ember mark.
Writes assets/coin_icon.png (14x14, hard pixels) and qa/coin_icon_8x.png."""
import os, math
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
W = H = 14
hexrgb = lambda h: (*[int(h[i:i + 2], 16) for i in (1, 3, 5)], 255)
OUT, G = '#2a1a0a', ['#6e4a1c', '#9a6a24', '#c9963a', '#e0bf62', '#f3dc8e']
img = np.zeros((H, W, 4), np.uint8)
c = (W - 1) / 2
for y in range(H):
    for x in range(W):
        d = math.hypot(x - c, y - c)
        if d > 6.6: continue
        if d > 5.7: img[y, x] = hexrgb(OUT); continue
        lit = ((c - x) + (c - y)) / 8                       # light from the upper left
        if d > 4.6: k = 3 if lit > .2 else 1 if lit < -.3 else 2        # raised rim
        else: k = 2 if lit > .3 else 1 if lit < -.4 else 2
        img[y, x] = hexrgb(G[k])
# stamped mark: a small flame
for (x, y) in [(7, 4), (6, 5), (7, 5), (6, 6), (7, 6), (8, 6), (5, 7), (6, 7), (8, 7), (6, 8), (7, 8), (8, 8)]:
    img[y, x] = hexrgb(G[0])
for (x, y) in [(7, 7)]:
    img[y, x] = hexrgb(G[3])
img[3, 4] = hexrgb(G[4]); img[4, 3] = hexrgb(G[4])           # glint on the rim
im = Image.fromarray(img, 'RGBA')
out = os.path.join(ROOT, 'assets', 'coin_icon.png'); im.save(out, optimize=True)
os.makedirs(os.path.join(ROOT, 'qa'), exist_ok=True)
im.resize((W * 8, H * 8), Image.NEAREST).save(os.path.join(ROOT, 'qa', 'coin_icon_8x.png'))
print('wrote', out, os.path.getsize(out), 'bytes')
