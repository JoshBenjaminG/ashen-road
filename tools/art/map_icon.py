"""Map icon for the top bar: a folded parchment map with a dotted road climbing to a dark keep.
Writes assets/map_icon.png (28x34, ordered-dithered, hard pixels) and an 8x preview to qa/map_icon_8x.png."""
import os
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
W, H = 28, 34
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32
hexrgb = lambda h: (*[int(h[i:i + 2], 16) for i in (1, 3, 5)], 255)
OUT, PAPER, SHADE, DEEP, INK, EMBER, GOLD = '#4a3018', '#dcc08e', '#c3a271', '#a5845a', '#3a2413', '#c2501c', '#e0bf62'
img = np.zeros((H, W, 4), np.uint8)
panels = [(0, 9), (9, 18), (18, 28)]           # three folded panels, the middle one in shade
for y in range(H):
    for x in range(W):
        p = 0 if x < 9 else 1 if x < 18 else 2
        # each panel skews up or down a pixel at the top/bottom to read as a fold
        top, bot = (1, H - 1) if p != 1 else (0, H - 2)
        if y < top or y > bot: continue
        edge = y in (top, bot) or x in (0, W - 1)
        if edge: img[y, x] = hexrgb(OUT); continue
        t = B4[y % 4, x % 4]
        g = (y / H) * .35 + (.45 if p == 1 else 0) + (.25 if x in (8, 9, 17, 18) else 0)
        img[y, x] = hexrgb(PAPER if g < .25 + t * .3 else SHADE if g < .6 + t * .3 else DEEP)
# the road: a dotted line winding from the bottom left up to the keep
road = [(4, 30), (6, 28), (8, 27), (10, 26), (12, 24), (14, 23), (16, 22), (18, 20), (19, 18), (18, 16), (16, 15), (14, 14), (12, 13), (11, 11), (12, 9), (14, 8)]
pts = []
for (x0, y0), (x1, y1) in zip(road, road[1:]):
    n = max(abs(x1 - x0), abs(y1 - y0))
    for k in range(n):
        q = (round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n))
        if not pts or pts[-1] != q: pts.append(q)
for i, (x, y) in enumerate(pts):
    if i % 3 != 2: img[y, x] = hexrgb(EMBER)      # dashed road: two on, one off
# a few nodes on the road
for x, y in [(4, 30), (12, 24), (19, 18), (12, 13)]:
    for dx, dy in [(0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)]:
        img[y + dy, x + dx] = hexrgb(INK)
    img[y, x] = hexrgb(GOLD)
# the keep at the end of the road
keep = ["#.#.#",
        "#####",
        "##.##",
        "#####",
        "#####"]
for j, row in enumerate(keep):
    for i, c in enumerate(row):
        if c == '#': img[3 + j, 15 + i] = hexrgb(INK)
img[5, 17] = hexrgb(EMBER)                       # a lit window
im = Image.fromarray(img, 'RGBA')
out = os.path.join(ROOT, 'assets', 'map_icon.png'); im.save(out, optimize=True)
os.makedirs(os.path.join(ROOT, 'qa'), exist_ok=True)
im.resize((W * 8, H * 8), Image.NEAREST).save(os.path.join(ROOT, 'qa', 'map_icon_8x.png'))
print('wrote', out, os.path.getsize(out), 'bytes')
