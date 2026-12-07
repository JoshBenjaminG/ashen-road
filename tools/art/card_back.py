"""Card back: light-brown card with a dark-brown swirl, like a black hole eating most of the back.
Writes assets/card_back.png (24x34, ordered-dithered, hard pixels) and a 4x preview to qa/card_back_4x.png."""
import os, math
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
W, H = 24, 34
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32
LIGHT = ['#e3c89a', '#cfae7c', '#b8925f', '#9a7548']           # card stock, light to shade
DARK = ['#6e4a2a', '#53361d', '#3a2413', '#24150a', '#120a05']  # swirl, outer to the core
hexrgb = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
img = np.zeros((H, W, 4), np.uint8)
cx, cy = (W - 1) / 2, (H - 1) / 2 + .5
for y in range(H):
    for x in range(W):
        if (x in (0, W - 1) and y in (0, H - 1)):
            continue                                            # clipped corners
        edge = min(x, y, W - 1 - x, H - 1 - y)
        if edge == 0:
            img[y, x] = (*hexrgb('#4a3018'), 255); continue      # dark outline
        if edge == 1:
            img[y, x] = (*hexrgb(LIGHT[0] if (x + y) % 2 else LIGHT[1]), 255); continue   # bright rim
        dx, dy = (x - cx) / (W * .5), (y - cy) / (H * .5) * 1.1
        r = math.hypot(dx, dy) + 1e-6
        a = math.atan2(dy, dx)
        arm = math.sin(2 * a + 7.5 * math.log(r * 1.6 + .05))    # two logarithmic spiral arms
        pull = max(0, 1.05 - r)                                   # stronger toward the middle
        v = pull * 1.35 + arm * .22 * min(1, r * 3)               # 0 = card stock, 1+ = the hole
        t = B4[y % 4, x % 4]
        if v < .18 + t * .14:
            shade = min(3, int((1 - min(1, max(0, (1.1 - r)))) * 0 + (edge < 3) * 1 + (r > .95) * 1))
            img[y, x] = (*hexrgb(LIGHT[1 + shade if shade < 3 else 3] if v > .05 else LIGHT[1]), 255)
        else:
            k = (v - .18) / 1.15 * len(DARK) + (t - .5) * .9
            img[y, x] = (*hexrgb(DARK[int(max(0, min(len(DARK) - 1, k)))]), 255)
# a pinprick of light at the very centre: the last thing the hole hasn't taken
img[int(cy), int(cx)] = (*hexrgb('#c9a24a'), 255)
im = Image.fromarray(img, 'RGBA')
out = os.path.join(ROOT, 'assets', 'card_back.png'); im.save(out, optimize=True)
os.makedirs(os.path.join(ROOT, 'qa'), exist_ok=True)
im.resize((W * 8, H * 8), Image.NEAREST).save(os.path.join(ROOT, 'qa', 'card_back_4x.png'))
print('wrote', out, os.path.getsize(out), 'bytes')
