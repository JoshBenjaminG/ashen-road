"""Kit's fight sprite, cut from Josh's sheet (tools/sprites/src/kit_sheet.png), not drawn by code.

Source: kit_sheet.png, a screenshot of a sheet of light-grey cells on a dark purple ground. The art is pixel art shown at
2x, so the script brings it back to its own pixels instead of resampling it:
  1. the cells are found as the blocks that aren't the purple ground, numbered in reading order (row by row, left to
     right): 0-8 idle, 9-13 leap, 14-17 land, 18-19 recoil, 20-28 spin kick, 29-35 hops and kneels, 36-42 palm strike,
     43-48 rising strike, 49 guard, 50-59 the spin kick again, 60-65 a held palm
  2. each cell is cut back to 1x (every 2x2 block is one colour; the script finds the block grid and checks it) and its
     grey background is made transparent. The art keeps its own 16 colours.
  3. each cell is cropped tightly on the sheet, so the cells don't share an origin. Every frame is placed with the
     bottom of her body on FOOT and the middle of her skirt (her hips) on AX. Thin trails (the kick arcs run along the
     ground) are ignored when finding the bottom. NUDGE moves a cell where that rule misplaces it.
She is drawn about 48 px tall, a little shorter than Rin and Juno (about 61); the frames are kept at 1x so the pixels
stay as drawn. The frame is wider than theirs (128 px) to fit the kick arcs.

usage: python3 tools/sprites/kit_sheet.py [--preview]
Writes assets/char_kit.png and the 'kit' entry of js/content/char_sprites.js (other characters' entries are kept)."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'tools', 'sprites', 'src', 'kit_sheet.png')
GROUND, PAPER = (56, 41, 66), (224, 224, 224)       # the sheet's purple gutters and the cells' grey
W, H, AX, FOOT, COLS = 128, 88, 44, 82, 8

# engine frame -> (cell, options). breath: the rows above her waist shifted down a pixel. lift: raised n pixels.
F = {}
IDLE = [0, 1, 3, 4, 6, 7]                           # the 9-cell idle loop, thinned to the engine's 6 beats
for k, c in enumerate(IDLE): F['s2_idle%d' % k] = (c, {})
F.update({
    # the step (BN hop): leap, land, rise
    's2_dash': (10, dict(lift=3)), 's2_land': (14, {}), 's2_land2': (16, {}),
    # slash: the spinning kick. The hit lands at 55 ms, on sl_mid (the high kick with its arc)
    'sl_wind': (20, {}), 'sl_hi': (21, {}), 'sl_mid': (22, {}), 'sl_lo': (23, {}), 'sl_follow': (24, {}),
    'sl_hold': (25, {}),
    's2_sl_rec1': (26, {}), 's2_sl_rec2': (27, {}), 's2_sl_rec3': (28, {}), 's2_slash_rec': (26, {}),
    # thrust: the palm strike. The hit lands at 60 ms, on th_ext (the full reach with speed lines)
    'th_wind': (34, {}), 'th_push': (35, {}), 'th_ext': (36, {}), 'th_hold': (37, {}), 'th_hold2': (38, {}),
    's2_th_rec1': (39, {}), 's2_th_rec2': (40, {}), 's2_th_rec3': (42, {}), 's2_thrust_rec': (39, {}),
    # cast: the rising strike. The hit lands at 95 ms, on cs_fw (the arm sweeping up with its arc)
    'cs_gather': (42, {}), 'cs_up': (43, {}), 'cs_peak': (43, dict(breath=True)), 'cs_fw': (44, {}),
    'cs_fw2': (45, {}),
    's2_cs_rec1': (46, {}), 's2_cs_rec2': (47, {}), 's2_cs_rec3': (48, {}), 's2_cast_rec': (46, {}),
    # guard: arms crossed. Deflect: a quick palm out, then back to the guard
    'parry': (49, {}), 's2_parry_in': (49, {}), 'deflect': (62, {}), 's2_deflect_rec': (49, {}),
    's2_whiff': (0, {}),
    # hurt: the recoil with her head down
    'hurt': (18, {}), 's2_hurt_rec': (30, {}),
    # focus: crouched with a hand to the ground. No flask pose yet: she stands.
    'focus': (31, {}), 'focus2': (32, {}),
    'drink1': (0, {}), 'drink2': (0, dict(breath=True)),
})
F.update(swing_hi=F['sl_hi'], swing_lo=F['sl_lo'], follow=F['sl_follow'], thrust=F['th_ext'], thrust2=F['th_hold'],
         cast_up=F['cs_up'], cast_fw=F['cs_fw'])
PENDING = ['drink1', 'drink2']           # frames still standing in for poses that aren't drawn
NUDGE = {31: (-3, 0), 32: (-3, 0)}       # cell -> (dx, dy) after the hip rule: the crouch's skirt sits behind her weight

def cells():
    """every cell as a 1x RGBA image, in reading order"""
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
            out.append(Image.fromarray(np.dstack([px, alpha*255]).astype(np.uint8), 'RGBA'))
    return out

SKIRT = [(159, 54, 75), (105, 35, 60)]   # her skirt's two reds: in every pose, never in a trail

def feet(im):
    """bottom row of her body (ignoring lines thinner than 3 px, the trails) and the middle of her hips (the skirt).
    The hips, not the feet, hold still: a leap or a kick moves her feet, and her body should stay on its panel."""
    a = np.array(im); m = a[..., 3] > 0
    body = ndimage.binary_opening(m, np.ones((3, 3)))
    bot = np.where(body.any(1))[0][-1]
    sk = np.zeros(m.shape, bool)
    for c in SKIRT: sk |= m & np.all(a[..., :3] == c, 2)
    return bot + 1, np.median(np.where(sk)[1]) + .5

def breathe(im):
    b = im.getbbox(); cut = b[1] + int((b[3] - b[1])*.55)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0))
    out.alpha_composite(im.crop((0, cut, im.width, im.height)), (0, cut)); out.alpha_composite(im.crop((0, 0, im.width, cut)), (0, 1))
    return out

def place(im, cell, opt):
    bot, fx = feet(im); nx, ny = NUDGE.get(cell, (0, 0))
    if opt.get('breath'): im = breathe(im)
    x, y = round(AX - fx) + nx, FOOT - bot + ny - opt.get('lift', 0)
    assert x >= 0 and x + im.width <= W and y >= 0, 'cell %d does not fit the %dx%d frame (at %d,%d)' % (cell, W, H, x, y)
    fr = Image.new('RGBA', (W, H), (0, 0, 0, 0)); fr.alpha_composite(im, (x, y))
    return fr

def build():
    cs = cells(); assert len(cs) == 66, 'expected 66 cells, found %d' % len(cs)
    names = list(F); rows = (len(names) + COLS - 1)//COLS
    sheet = Image.new('RGBA', (COLS*W, rows*H), (0, 0, 0, 0))
    for i, n in enumerate(names):
        c, opt = F[n]
        sheet.alpha_composite(place(cs[c], c, opt), ((i % COLS)*W, (i//COLS)*H))
    sheet.save(os.path.join(ROOT, 'assets', 'char_kit.png'), optimize=True)
    mp = os.path.join(ROOT, 'js', 'content', 'char_sprites.js'); t = open(mp).read()
    meta = json.loads(t[t.index('{', t.index('charSprites')):t.rindex('}') + 1])
    meta['kit'] = dict(sheet='assets/char_kit.png', w=W, h=H, ax=AX, foot=FOOT, cols=COLS, stance='2', frames=names)
    open(mp, 'w').write('window.CONTENT=window.CONTENT||{};\n// GENERATED by tools/sprites/render_chars.py (knight), '
                        'tools/sprites/rin_sheet.py (rin), tools/sprites/juno_sheet.py (juno) and '
                        'tools/sprites/kit_sheet.py (kit); do not hand-edit.\n'
                        'CONTENT.charSprites=' + json.dumps(meta) + ';\n')
    print('wrote assets/char_kit.png', sheet.size, len(names), 'frames;', len(PENDING), 'standing in for undrawn poses')
    if '--preview' in sys.argv:
        S = Image.new('RGBA', sheet.size, (46, 42, 56, 255)); S.alpha_composite(sheet)
        S.resize((S.width*2, S.height*2), Image.NEAREST).save('/tmp/kit_preview.png')

if __name__ == '__main__':
    build()
