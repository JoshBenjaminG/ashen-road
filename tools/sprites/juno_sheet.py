"""Juno's fight sprite and portrait, cut from Josh's drawn art (tools/sprites/src/), not drawn by code.

Source: juno_sheet.jpg, a 1024x1024 sheet of labelled rows (idle, run, jump, attack 1, attack 2, roll, hurt, death) in
framed cells on a checkerboard. The checkerboard is painted into the JPEG rather than being real transparency, so:
  1. the cell frames are found from their light border lines
  2. the checkerboard is removed by flood-filling the neutral greys in from each cell's edges (her own greys inside
     the outline are not reached), and the frame number in each cell's corner and stray border slivers are dropped
  3. each cell is shrunk to SCALE (her drawn height is about 96 px; the game's figures are about 60 px) with a box
     filter, then snapped to one 64-colour palette shared by every frame, with hard-edged alpha
  4. each frame is placed in the game's 96x88 frame with the idle's feet on the anchor (x 40, y 82); every cell keeps
     the same offset, so a lunge still travels the way it was drawn
The sheet's frames don't all match (some give her a ponytail or a drawn sword), so FRAMES picks matching cells.
The portrait (juno_portrait.jpg, an illustration on white) gets its background keyed out and is shrunk smoothly.

usage: python3 tools/sprites/juno_sheet.py [--preview]
Writes assets/char_juno.png, assets/portrait_juno.png and the 'juno' entry of js/content/char_sprites.js."""
import json, os, sys
from collections import deque
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'tools', 'sprites', 'src')
SCALE = .65
W, H, AX, FOOT, COLS = 96, 88, 40, 82, 8
ROWS = ['idle', 'run', 'jump', 'att1', 'att2', 'roll', 'hurt', 'death']

# engine frame -> (cell, options). Cells are row name + index, as on the sheet (idle0 = the first idle cell).
# breath: the rows above her waist shifted down a pixel, for the idle and focus loops.
F = {}
IDLE = ['idle0', 'idle0', 'idle5', 'idle5', 'idle0', 'idle0']               # idle0/idle5 match; idle1-4 change her hair
for k, c in enumerate(IDLE): F['s2_idle%d' % k] = (c, dict(breath=k in (2, 3)))
F.update({
    # the step (BN hop): push off, land, settle
    's2_dash': ('run1', {}), 's2_land': ('run6', {}), 's2_land2': ('idle0', {}),
    # slash (attack 1): raise, cut with the arc, carry through with the second arc, then sheathe
    'sl_wind': ('att10', {}), 'sl_hi': ('att11', {}), 'sl_mid': ('att12', {}), 'sl_lo': ('att13', {}),
    'sl_follow': ('att14', {}), 'sl_hold': ('att15', {}),
    's2_sl_rec1': ('att15', {}), 's2_sl_rec2': ('idle5', {}), 's2_sl_rec3': ('idle0', {}), 's2_slash_rec': ('att15', {}),
    # thrust (attack 2): set, lunge, full reach, hold, draw back
    'th_wind': ('att20', {}), 'th_push': ('att21', {}), 'th_ext': ('att24', {}), 'th_hold': ('att22', {}),
    'th_hold2': ('att23', {}),
    's2_th_rec1': ('att25', {}), 's2_th_rec2': ('att26', {}), 's2_th_rec3': ('idle0', {}), 's2_thrust_rec': ('att25', {}),
    # cast: she has no casting poses, so it's a leap and a landing strike from the jump row
    'cs_gather': ('jump0', {}), 'cs_up': ('jump1', {}), 'cs_peak': ('jump3', {}), 'cs_fw': ('jump5', {}),
    'cs_fw2': ('jump5', {}),
    's2_cs_rec1': ('att26', {}), 's2_cs_rec2': ('idle5', {}), 's2_cs_rec3': ('idle0', {}), 's2_cast_rec': ('att26', {}),
    # guard and deflect: the blade raised in front of her
    'parry': ('att10', {}), 's2_parry_in': ('att10', {}), 'deflect': ('att11', {}), 's2_deflect_rec': ('att10', {}),
    's2_whiff': ('idle0', {}),
    # hurt: the stagger without a painted burst (the engine draws its own hit flash)
    'hurt': ('hurt1', {}), 's2_hurt_rec': ('hurt4', {}),
    # focus: kneeling with the sword (the last attack-1 cell). No flask pose yet: she stands.
    'focus': ('att16', {}), 'focus2': ('att16', dict(breath=True)),
    'drink1': ('idle0', {}), 'drink2': ('idle5', dict(breath=True)),
})
F.update(swing_hi=F['sl_hi'], swing_lo=F['sl_lo'], follow=F['sl_follow'], thrust=F['th_ext'], thrust2=F['th_hold'],
         cast_up=F['cs_up'], cast_fw=F['cs_fw'])
PENDING = ['drink1', 'drink2']           # frames still standing in for poses that aren't drawn

_src = None
def src():
    global _src
    if _src is None: _src = np.array(Image.open(os.path.join(SRC, 'juno_sheet.jpg')).convert('RGB')).astype(int)
    return _src

def grid():
    """cell rectangles (x0, y0, x1, y1) per row, from the sheet's light, slightly blue border lines"""
    a = src(); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    border = (b >= r + 6) & (g >= r + 4) & (b > 140) & (b < 200)
    rows = [i for i, f in enumerate(border[:, 140:].mean(1)) if f > .25]
    bands = []; grp = []
    for y in rows:
        if grp and y - grp[-1] > 3: bands.append(grp); grp = []
        grp.append(y)
    bands.append(grp)
    lines = [(bd[0], bd[-1]) for bd in bands]
    out = []
    for (t0, t1), (b0, b1) in zip(lines[:-1], lines[1:]):
        if b0 - t1 < 60: continue                          # the gap between two rows, not a row
        y0, y1 = t1 + 3, b0 - 2
        col = border[y0 + 5:y1 - 5, :].mean(0)
        xs = [x for x, f in enumerate(col) if f > .4]; g2 = []
        for x in xs:
            if g2 and x - g2[-1][-1] <= 2: g2[-1].append(x)
            else: g2.append([x])
        edges = [(v[0], v[-1]) for v in g2]
        row = []; i = 0
        while i + 1 < len(edges):
            l, rr = edges[i], edges[i + 1]
            if 90 <= rr[0] - l[1] <= 130: row.append((l[1] + 3, y0, rr[0] - 2, y1)); i += 2
            else: i += 1
        out.append(row)
    return out

def key(c):
    """one cell with the checkerboard flood-filled away from its edges, the frame number and slivers dropped"""
    x0, y0, x1, y1 = c; a = src()[y0:y1, x0:x1]; h, w, _ = a.shape
    mx, mn, lum = a.max(2), a.min(2), a.mean(2)
    bg = (mx - mn <= 10) & (lum >= 78) & (lum <= 140)
    seen = np.zeros((h, w), bool); q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if bg[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if bg[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < h and 0 <= xx < w and not seen[yy, xx] and bg[yy, xx]: seen[yy, xx] = True; q.append((yy, xx))
    fg = ~seen; lab = np.zeros((h, w), int); keep = np.zeros((h, w), bool); n = 0
    for y in range(h):
        for x in range(w):
            if fg[y, x] and not lab[y, x]:
                n += 1; q = deque([(y, x)]); lab[y, x] = n; pts = []
                while q:
                    yy, xx = q.popleft(); pts.append((yy, xx))
                    for dy in (-1, 0, 1):
                        for dx in (-1, 0, 1):
                            a2, b2 = yy + dy, xx + dx
                            if 0 <= a2 < h and 0 <= b2 < w and fg[a2, b2] and not lab[a2, b2]: lab[a2, b2] = n; q.append((a2, b2))
                ys = [p[0] for p in pts]; xs = [p[1] for p in pts]
                if max(ys) < 30 and max(xs) < 40: continue                    # the frame number
                if len(pts) < 6: continue                                     # specks
                if max(xs) - min(xs) <= 3 and max(ys) - min(ys) > 15: continue   # a sliver of the cell border
                for p in pts: keep[p] = True
    out = np.zeros((h, w, 4), np.uint8); out[..., :3] = a; out[..., 3] = keep*255
    return Image.fromarray(out, 'RGBA')

def shrink(im, pal):
    a = np.array(im).astype(float); al = a[..., 3:4]/255; rgb = a[..., :3]*al
    w, h = im.size; nw, nh = round(w*SCALE), round(h*SCALE)
    R = Image.fromarray(np.concatenate([rgb, al*255], 2).clip(0, 255).astype(np.uint8), 'RGBA').resize((nw, nh), Image.BOX)
    b = np.array(R).astype(float); al2 = b[..., 3]/255
    rgb2 = np.where(al2[..., None] > 0, b[..., :3]/np.maximum(al2[..., None], 1e-6), 0)
    q = Image.fromarray(rgb2.clip(0, 255).astype(np.uint8), 'RGB').quantize(palette=pal, dither=Image.Dither.NONE).convert('RGB')
    out = np.zeros((nh, nw, 4), np.uint8); out[..., :3] = np.array(q); A = al2 > .3
    P = np.pad(A, 1); nb = sum(np.roll(np.roll(P, dy, 0), dx, 1) for dy in (-1, 0, 1) for dx in (-1, 0, 1))[1:-1, 1:-1] - A
    out[..., 3] = (A & (nb > 1))*255                                           # no lone specks
    return Image.fromarray(out, 'RGBA')

def breathe(im):
    b = im.getbbox(); cut = b[1] + int((b[3] - b[1])*.55)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.alpha_composite(im.crop((0, cut, im.width, im.height)), (0, cut)); out.alpha_composite(im.crop((0, 0, im.width, cut)), (0, 1))
    return out

def feet(im):
    px = im.load(); b = im.getbbox(); xs = []
    for y in range(b[3] - 4, b[3]): xs += [x for x in range(im.width) if px[x, y][3] > 0]
    return b[3], sum(xs)/len(xs)

def cells():
    g = grid(); named = {}
    for r, row in enumerate(g):
        for i, c in enumerate(row): named['%s%d' % (ROWS[r], i)] = c
    raw = {n: key(c) for n, c in named.items() if n in {v[0] for v in F.values()}}
    px = np.concatenate([np.array(im)[np.array(im)[..., 3] > 128][:, :3] for im in raw.values()])
    pal = Image.fromarray(px.reshape(1, -1, 3).astype(np.uint8), 'RGB').quantize(colors=64, method=Image.Quantize.FASTOCTREE,
                                                                               dither=Image.Dither.NONE)
    return {n: shrink(im, pal) for n, im in raw.items()}

def portrait():
    """the illustration with its white background keyed out (soft edges un-mixed from the white), shrunk to 600 px tall"""
    a = np.array(Image.open(os.path.join(SRC, 'juno_portrait.jpg')).convert('RGB')).astype(float); h, w, _ = a.shape
    white = a.min(2) > 232; seen = np.zeros((h, w), bool); q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if white[y, x]: seen[y, x] = True; q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if white[y, x] and not seen[y, x]: seen[y, x] = True; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            yy, xx = y + dy, x + dx
            if 0 <= yy < h and 0 <= xx < w and not seen[yy, xx] and white[yy, xx]: seen[yy, xx] = True; q.append((yy, xx))
    # white pockets the outer fill can't reach (between an arm and the hilt) are background too, when large
    lab = np.zeros((h, w), int); n = 0; pure = a.min(2) > 246
    for y0 in range(h):
        for x0 in range(w):
            if pure[y0, x0] and not seen[y0, x0] and not lab[y0, x0]:
                n += 1; q = deque([(y0, x0)]); lab[y0, x0] = n; pts = []
                while q:
                    y, x = q.popleft(); pts.append((y, x))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        yy, xx = y + dy, x + dx
                        if 0 <= yy < h and 0 <= xx < w and pure[yy, xx] and not seen[yy, xx] and not lab[yy, xx]:
                            lab[yy, xx] = n; q.append((yy, xx))
                # a pocket of background is ringed by her dark line art; a glint (the spark on the blade) is ringed
                # by its own glow, so it stays
                ring = []
                for y, x in pts[::3]:
                    for dy, dx in ((2, 0), (-2, 0), (0, 2), (0, -2)):
                        yy, xx = y + dy, x + dx
                        if 0 <= yy < h and 0 <= xx < w and not pure[yy, xx]: ring.append(a[yy, xx].min())
                if len(pts) > 60 and ring and np.mean(ring) < 150:
                    for p_ in pts: seen[p_] = True
    alpha = np.where(seen, 0., 1.)
    # the band next to the background: its colour is part white, so take the white back out
    P = np.pad(seen, 2); near = np.zeros((h, w), bool)
    for dy in range(-2, 3):
        for dx in range(-2, 3): near |= np.roll(np.roll(P, dy, 0), dx, 1)[2:-2, 2:-2]
    band = near & ~seen
    al = np.clip((255 - a.min(2))/90, 0, 1)
    alpha[band] = al[band]
    rgb = a.copy()
    m = band & (alpha > .02)
    rgb[m] = np.clip((a[m] - (1 - alpha[m, None])*255)/alpha[m, None], 0, 255)
    out = Image.fromarray(np.dstack([rgb, alpha*255]).astype(np.uint8), 'RGBA')
    out = out.crop(out.getbbox())
    s = 600/out.height
    return out.resize((round(out.width*s), 600), Image.LANCZOS)

def build():
    cs = cells()
    bot, fx = feet(cs['idle0']); dx, dy = round(AX - fx), FOOT - bot
    names = list(F); rows = (len(names) + COLS - 1)//COLS
    sheet = Image.new('RGBA', (COLS*W, rows*H), (0, 0, 0, 0))
    for i, n in enumerate(names):
        c, opt = F[n]; im = cs[c]
        if opt.get('breath'): im = breathe(im)
        fr = Image.new('RGBA', (W, H), (0, 0, 0, 0)); fr.alpha_composite(im, (dx, dy))
        sheet.alpha_composite(fr, ((i % COLS)*W, (i//COLS)*H))
    sheet.save(os.path.join(ROOT, 'assets', 'char_juno.png'), optimize=True)
    portrait().save(os.path.join(ROOT, 'assets', 'portrait_juno.png'), optimize=True)
    mp = os.path.join(ROOT, 'js', 'content', 'char_sprites.js'); t = open(mp).read()
    meta = json.loads(t[t.index('{', t.index('charSprites')):t.rindex('}') + 1])
    meta['juno'] = dict(sheet='assets/char_juno.png', w=W, h=H, ax=AX, foot=FOOT, cols=COLS, stance='2', frames=names)
    open(mp, 'w').write('window.CONTENT=window.CONTENT||{};\n// GENERATED by tools/sprites/render_chars.py (knight), '
                        'tools/sprites/rin_sheet.py (rin), tools/sprites/juno_sheet.py (juno) and tools/sprites/kit_sheet.py (kit); '
                        'do not hand-edit.\n'
                        'CONTENT.charSprites=' + json.dumps(meta) + ';\n')
    print('wrote assets/char_juno.png', sheet.size, len(names), 'frames;', len(PENDING), 'standing in for undrawn poses')
    if '--preview' in sys.argv:
        S = Image.new('RGBA', (COLS*W, rows*H), (46, 42, 56, 255)); S.alpha_composite(sheet)
        S.resize((S.width*2, S.height*2), Image.NEAREST).save('/tmp/juno_preview.png')

if __name__ == '__main__':
    build()
