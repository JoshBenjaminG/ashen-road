import glob, json, os
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools/src/dummy')
AX, AY, ATLAS = 30, 60, 1024
BODY = [(9, 4, 15), (33, 23, 38), (101, 99, 114), (176, 179, 190), (195, 198, 206), (216, 219, 226), (253, 253, 254)]

ANIMS = {
    'idle': dict(ms=120, loop=True, use='idle_0 idle_1 idle_2 idle_3 idle_4 idle_5 idle_6 idle_7'),
    'step': dict(use='step_0 step_1 cannon_0'),
    'stepBack': dict(use='stepBack_0 stepBack_1 cannon_0'),
    'kick': dict(hit=2, use='kick_0 kick_1 kick_1 kick_2 kick_2 kick_3 kick_4 kick_5 idle_0'),
    'palm': dict(hit=2, use='palm_0 palm_1 palm_2 palm_2 palm_3 palm_4 palm_5 idle_0'),
    'sideKick': dict(hit=1, use='sideKick_1 sideKick_2 sideKick_3 sideKick_3 sideKick_4 sideKick_0 idle_0'),
    'rising': dict(hit=3, use='rising_0 rising_1 rising_2 rising_3 rising_4 rising_5 cannon_0 idle_0'),
    'throw': dict(hit=3, use='throw_0 throw_1 throw_2 throw_3 throw_4 throw_5 throw_6 idle_0'),
    'shoot': dict(hit=3, use='cannon_0 cannon_2 cannon_3 cannon_5 cannon_7 cannon_8 cannon_9 cannon_0'),
    'cannon': dict(hit=5, seq=[20, 15, 15, 20, 25, 35, 40, 55, 60, 60, 50],
                   use='cannon_0 cannon_1 cannon_2 cannon_3 cannon_4 cannon_5 cannon_6 cannon_7 cannon_8 cannon_9 cannon_0'),
    'backflip': dict(ms=50, use='backflip_0 backflip_1 backflip_2 backflip_3 backflip_4 backflip_5 backflip_6 cannon_0'),
    'guard': dict(ms=160, loop=True, use='guard_0 guard_1'),
    'deflect': dict(use='deflect_0 deflect_1'),
    'hurt': dict(use='hurt_0 hurt_1'),
    'kneel': dict(ms=220, loop=True, use='kneel_0 kneel_1'),
    'dash': dict(ms=50, use='dash_0 dash_1 dash_2'),
}


def load(name):
    a = np.array(Image.open(os.path.join(SRC, name + '.png')).convert('RGBA'))
    a[a[..., 3] < 128] = 0
    a[a[..., 3] > 0, 3] = 255
    if not name.startswith('cannon_') or name in ('cannon_0', 'cannon_1'):
        m = a[..., 3] > 0
        px, pal = a[m][:, :3].astype(int), np.array(BODY)
        a[m, :3] = pal[((px[:, None] - pal[None]) ** 2).sum(2).argmin(1)]
    return a


def build():
    order = []
    for d in ANIMS.values():
        for n in d['use'].split():
            if n not in order:
                order.append(n)
    unused = {os.path.basename(p)[:-4] for p in glob.glob(SRC + '/*.png')} - set(order)
    if unused:
        raise SystemExit(f'not used by any animation: {sorted(unused)}')
    sheet, frames, x, y, row = np.zeros((ATLAS, ATLAS, 4), np.uint8), [], 1, 1, 0
    for n in order:
        a = load(n)
        ys, xs = np.nonzero(a[..., 3])
        l, r, t, b = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        w, h = int(r - l), int(b - t)
        if x + w + 1 > ATLAS:
            x, y, row = 1, y + row + 1, 0
        sheet[y:y + h, x:x + w] = a[t:b, l:r]
        frames.append(dict(x=x, y=y, w=w, h=h, ax=float(AX - l), ay=float(AY - t)))
        x, row = x + w + 1, max(row, h)
    cut = Image.fromarray(load('cannon_3')).crop((20, 13, 74, 55))
    card = Image.new('RGBA', (160, 128))
    card.paste(cut.resize((162, 126), Image.NEAREST).crop((0, 0, 160, 126)), (0, 0))
    card.save(os.path.join(ROOT, 'assets/dummy_cutin.png'))
    side = 512 if y + row < 512 else ATLAS
    out = sheet[:side]
    anims = {k: {**{q: v for q, v in d.items() if q != 'use'}, 'cells': [order.index(n) for n in d['use'].split()]} for k, d in ANIMS.items()}
    palette = dict(outline='#211726', hair='#fdfdfe', hairDark='#d8dbe2', hairDeep='#b0b3be', skin='#fdfdfe', skinShade='#d8dbe2')
    Image.fromarray(out).save(os.path.join(ROOT, 'assets/dummy.png'))
    meta = dict(source='tools/dummy_sprite.py', atlas=dict(w=ATLAS, h=side), frames=frames, palette=palette, faceless=True, anims=anims, faces='right', height=46)
    json.dump(meta, open(os.path.join(ROOT, 'assets/dummy.json'), 'w'))
    print(len(order), 'frames,', ATLAS, 'x', side, 'last row ends at', y + row)


build()
