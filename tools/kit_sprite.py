"""Kit's sprite for the HD-2D build: cuts tools/src/kit_sheet.png into assets/kit.png and kit.json.

The source is a screenshot of Josh's sheet: pixel art shown at 2x, in light-grey cells on a dark purple ground.
  1. Cells are the blocks that aren't the purple ground, numbered in reading order (row by row, left to right).
  2. Each cell is brought back to 1x (every 2x2 block is one colour; checked) and its grey is made transparent.
  3. Each cell is packed into one atlas, cropped to its pixels, with an anchor: the middle of her skirt (her hips) and
     the bottom of her body. The engine stands that anchor on the character's spot, so frames of any size line up and
     she doesn't jump between poses. Thin trails (the kick arcs along the ground) are ignored when finding the bottom.
  4. Her look (restyle): the sheet draws her with blue hair and a long tail. The cutter shortens the tail to TAIL_KEEP of
     its length (measured along it from where it leaves her body), tips it and her inner ears in the accent colour,
     and turns the blue hair white (HAIR_TO). Set RESTYLE = False for the sheet as drawn.
kit.json also lists her colours by role, so enemy variants can recolour her, and names her animations by cell.

usage: python3 tools/kit_sprite.py [--preview]"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'tools', 'src', 'kit_sheet.png')
OUT = os.path.join(ROOT, 'assets')
GROUND, PAPER = (56, 41, 66), (224, 224, 224)
SKIRT = [(159, 54, 75), (105, 35, 60)]
NUDGE = {31: (-3, 0), 32: (-3, 0)}          # the crouch: her skirt sits behind her weight
ATLAS_W = 512

# her colours by role (hex), most common first. Variants map roles to new colours.
PALETTE = {
    'cloth': '#27252e', 'outline': '#141217', 'clothLight': '#524845',
    'hair': '#efe9df', 'hairDark': '#bdb2a5', 'hairDeep': '#7f766c', 'hairAccent': '#d0662c',
    'skirt': '#9f364b', 'skirtDark': '#69233c',
    'boots': '#915c3e', 'bootsDark': '#684134',
    'skin': '#f7d7b9', 'skinShade': '#d48885',
    'shirt': '#fdf4eb', 'shirtShade': '#ccc1b5',
    'eye': '#3a83b4', 'glint': '#ffffff',
}

# cell numbers: 0-8 idle, 9-13 leap, 14-17 land, 18-19 recoil, 20-28 spin kick, 29-33 hops and kneels,
# 34-42 palm strike, 43-48 rising strike, 49 guard, 50-59 the spin kick again, 60-65 a held palm
ANIMS = {
    'idle':   {'cells': list(range(0, 9)), 'ms': 120, 'loop': True},
    'step':   {'cells': [10, 14, 16]},                   # leap (lifted), land, rise: timed by the movement rules
    'kick':   {'cells': [20, 21, 22, 23, 24, 25, 26, 27, 28], 'hit': 2},
    'palm':   {'cells': [34, 35, 36, 37, 38, 39, 40, 42], 'hit': 2},
    'rising': {'cells': [42, 43, 43, 44, 45, 46, 47, 48], 'hit': 3},
    'guard':  {'cells': [49]},
    'deflect': {'cells': [62, 49]},
    'hurt':   {'cells': [18, 30]},
    'kneel':  {'cells': [31, 32], 'ms': 220, 'loop': True},
}
LIFT = {10: 3}                               # the leap is drawn grounded; lift it off the road

# her look: white hair with orange tips (her ear tips and the end of her tail), and a tail half as long as drawn
RESTYLE = True
SHEET_HAIR = {'hair': (0x3b, 0x75, 0xcb), 'hairDark': (0x35, 0x4a, 0x8b), 'hairDeep': (0x28, 0x2f, 0x45)}   # as drawn on the sheet
HAIR_TO = ('hair', 'hairDark', 'hairDeep')    # each sheet hair colour becomes this role's colour in PALETTE
TAIL_KEEP, TAIL_TIP, EAR_ROWS = .5, 3, 5      # share of the tail kept; accent pixels at its end; head rows that count as ears

def _rgb(h): return tuple(int(h[k:k + 2], 16) for k in (1, 3, 5))

def _walk(comp, root):
    """steps from root along comp (8-neighbours); -1 where it can't reach"""
    dist = np.full(comp.shape, -1); q = [tuple(p) for p in np.argwhere(root)]
    for y, x in q: dist[y, x] = 0
    i = 0
    while i < len(q):
        y, x = q[i]; i += 1
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                yy, xx = y + dy, x + dx
                if 0 <= yy < comp.shape[0] and 0 <= xx < comp.shape[1] and comp[yy, xx] and dist[yy, xx] < 0:
                    dist[yy, xx] = dist[y, x] + 1; q.append((yy, xx))
    return dist

def restyle(a):
    """one 1x cell (RGBA): shorten the tail, add the accents, whiten the hair"""
    a = a.copy(); rgb, on = a[..., :3], a[..., 3] > 0
    hair = np.zeros(on.shape, bool)
    for c in SHEET_HAIR.values(): hair |= on & np.all(rgb == c, 2)
    lab, n = ndimage.label(hair, structure=np.ones((3, 3))); tail = np.zeros_like(hair)
    if n:
        # the head is the biggest patch of hair; the tail is any other patch below its middle, not touching it
        sizes = ndimage.sum(hair, lab, range(1, n + 1)); head = lab == int(np.argmax(sizes)) + 1
        mid = np.argwhere(head)[:, 0].mean(); near = ndimage.binary_dilation(head, np.ones((3, 3)), iterations=2)
        for i in range(1, n + 1):
            comp = lab == i
            if not (comp & near).any() and np.argwhere(comp)[:, 0].mean() > mid + 4: tail |= comp
    body = on & ~hair; accent = np.zeros_like(hair)
    tl, tn = ndimage.label(tail, structure=np.ones((3, 3)))
    for i in range(1, tn + 1):
        comp = tl == i; root = comp & ndimage.binary_dilation(body, np.ones((3, 3)))
        if not root.any(): continue
        dist = _walk(comp, root); cut = comp & (dist > dist.max() * TAIL_KEEP)
        a[cut] = 0; kept = comp & ~cut & (dist >= 0)
        accent |= kept & (dist >= dist[kept].max() - (TAIL_TIP - 1))
    top = np.argwhere(hair & ~tail)[:, 0].min() if (hair & ~tail).any() else 0
    ears = np.zeros_like(hair); ears[top:top + EAR_ROWS] = True
    dark = np.all(rgb == SHEET_HAIR['hairDark'], 2) | np.all(rgb == SHEET_HAIR['hairDeep'], 2)
    accent |= hair & ~tail & ears & dark & on
    for (role, c), to in zip(SHEET_HAIR.items(), HAIR_TO): a[np.all(a[..., :3] == c, 2) & (a[..., 3] > 0), :3] = _rgb(PALETTE[to])
    a[accent & (a[..., 3] > 0), :3] = _rgb(PALETTE['hairAccent'])
    return a

def load_cells():
    a = np.array(Image.open(SRC).convert('RGB')).astype(int)
    lab, _ = ndimage.label(~np.all(a == GROUND, 2))
    boxes = [(s[0].start, s[1].start, s[0].stop, s[1].stop) for s in ndimage.find_objects(lab)
             if s[0].stop - s[0].start > 40 and s[1].stop - s[1].start > 40]
    rows = []
    for b in sorted(boxes):
        for row in rows:
            if abs(row[0][0] - b[0]) < 40: row.append(b); break
        else: rows.append([b])
    out = []
    for row in sorted(rows, key=lambda r: r[0][0]):
        for y0, x0, y1, x1 in sorted(row, key=lambda b: b[1]):
            sub = a[y0:y1, x0:x1]; best = None
            for oy in (0, 1):
                for ox in (0, 1):
                    s = sub[oy:, ox:]; h, w = s.shape[0]//2*2, s.shape[1]//2*2
                    blk = s[:h, :w].reshape(h//2, 2, w//2, 2, 3)
                    err = (blk.max((1, 3)) - blk.min((1, 3))).sum()
                    if best is None or err < best[0]: best = (err, blk[:, 0, :, 0])
            assert best[0] == 0, 'cell at %d,%d is not clean 2x pixel art' % (x0, y0)
            px = best[1].astype(np.uint8); alpha = ~np.all(px == PAPER, 2)
            out.append(np.dstack([px, alpha*255]).astype(np.uint8))
    assert len(out) == 66, 'expected 66 cells, found %d' % len(out)
    return out

def anchor(a, i):
    m = a[..., 3] > 0
    body = ndimage.binary_opening(m, np.ones((3, 3)))
    bot = np.where(body.any(1))[0][-1] + 1
    sk = np.zeros(m.shape, bool)
    for c in SKIRT: sk |= m & np.all(a[..., :3] == c, 2)
    hx = np.median(np.where(sk)[1]) + .5
    nx, ny = NUDGE.get(i, (0, 0))
    return float(hx - nx), float(bot - ny + LIFT.get(i, 0))

def build():
    cells = load_cells()
    if RESTYLE: cells = [restyle(a) for a in cells]
    # every colour she uses must be in the palette, so variants recolour all of her
    used = {tuple(c) for a in cells for c in a[a[..., 3] > 0][:, :3].tolist()}
    known = {tuple(int(h[k:k+2], 16) for k in (1, 3, 5)) for h in PALETTE.values()}
    assert used <= known, 'colours missing from PALETTE: %s' % sorted(used - known)
    frames, x, y, rowh = [], 1, 1, 0
    placed = []
    for i, a in enumerate(cells):
        ys, xs = np.where(a[..., 3] > 0); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        crop = a[y0:y1, x0:x1]; h, w = crop.shape[:2]
        ax, ay = anchor(a, i)
        if x + w + 1 > ATLAS_W: x, y, rowh = 1, y + rowh + 1, 0
        placed.append((crop, x, y)); frames.append(dict(x=int(x), y=int(y), w=int(w), h=int(h), ax=ax - x0, ay=ay - y0))
        x += w + 1; rowh = max(rowh, h)
    H = 1
    while H < y + rowh + 1: H *= 2
    atlas = np.zeros((H, ATLAS_W, 4), np.uint8)
    for crop, x, y in placed: atlas[y:y + crop.shape[0], x:x + crop.shape[1]] = crop
    os.makedirs(OUT, exist_ok=True)
    Image.fromarray(atlas, 'RGBA').save(os.path.join(OUT, 'kit.png'), optimize=True)
    meta = dict(source='tools/src/kit_sheet.png (cut by tools/kit_sprite.py; do not hand-edit)',
                atlas=dict(w=ATLAS_W, h=H), frames=frames, palette=PALETTE, anims=ANIMS,
                height=int(max(f['ay'] for f in (frames[c] for c in ANIMS['idle']['cells']))))
    with open(os.path.join(OUT, 'kit.json'), 'w') as f: json.dump(meta, f, separators=(',', ':'))
    print('wrote assets/kit.png', (ATLAS_W, H), len(frames), 'frames; idle height', meta['height'], 'px')
    if '--preview' in sys.argv:
        bg = np.zeros_like(atlas); bg[...] = (46, 42, 56, 255)
        p = Image.fromarray(bg, 'RGBA'); p.alpha_composite(Image.fromarray(atlas, 'RGBA'))
        p.resize((p.width*2, p.height*2), Image.NEAREST).save('/tmp/kit_atlas.png')

if __name__ == '__main__':
    build()
