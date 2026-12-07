"""Flask icon for the top bar: a round-bellied flask of ember draught, wide enough for a charge count
to sit inside it. Writes assets/flask_icon.png (26x34, ordered-dithered, hard pixels) and qa/flask_icon_8x.png."""
import os, math
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
W, H = 26, 34
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32
hexrgb = lambda h: (*[int(h[i:i + 2], 16) for i in (1, 3, 5)], 255)
OUT, GLASS, CORK, CORK2 = '#1c1014', '#5f858c', '#8a6a44', '#5e4428'
LIQ = ['#ffb04a', '#ff8a2a', '#ec6418', '#c2501c', '#8a3514']   # bright to deep
img = np.zeros((H, W, 4), np.uint8)
cx, cy, R = (W - 1) / 2, 21.5, 11.6
for y in range(H):
    for x in range(W):
        d = math.hypot(x - cx, (y - cy) * 1.02)
        neck = abs(x - cx) <= 3.6 and 5 <= y <= 12
        if d <= R or neck:
            img[y, x] = hexrgb(OUT)
        if d <= R - 1.2 or (abs(x - cx) <= 2.4 and 6 <= y <= 12):
            img[y, x] = hexrgb(GLASS) if y < 12 else hexrgb(GLASS)
        if d <= R - 1.6 and y >= 13:                         # the draught fills the belly
            t = B4[y % 4, x % 4]
            g = (y - 13) / (R * 2 - 3) * .8 + (x - cx) / R * .35 + .1
            k = int(max(0, min(len(LIQ) - 1, g * len(LIQ) + (t - .5) * 1.1)))
            img[y, x] = hexrgb(LIQ[k])
        if 12 < y < 14 and d <= R - 1.6:
            img[y, x] = hexrgb('#ffd27a')                     # the meniscus catches light
# cork
for y in range(1, 6):
    for x in range(int(cx - 3), int(cx + 5)):
        img[y, x] = hexrgb(OUT if y == 1 or x in (int(cx - 3), int(cx + 4)) else (CORK if (x + y) % 3 else CORK2))
# glass glint, upper left of the belly
for x, y in [(7, 14), (6, 15), (6, 16), (5, 17), (5, 18)]:
    img[y, x] = hexrgb('#f3e3c0')
im = Image.fromarray(img, 'RGBA')
out = os.path.join(ROOT, 'assets', 'flask_icon.png'); im.save(out, optimize=True)
os.makedirs(os.path.join(ROOT, 'qa'), exist_ok=True)
im.resize((W * 8, H * 8), Image.NEAREST).save(os.path.join(ROOT, 'qa', 'flask_icon_8x.png'))
print('wrote', out, os.path.getsize(out), 'bytes')
