"""Rin's fight sprite, cut from Josh's drawn sheets (tools/sprites/src/), not drawn by code.

The art is used exactly as drawn: each engine frame names a 64x64 cell of a source sheet, and the cell is placed in the
game's 96x88 frame with her feet on the engine's anchor (x 40, y 82). The only changes this script makes are
mechanical ones that don't redraw her:
  * breath: the rows above her waist shifted down a pixel (idle and focus loops)
  * effects drawn on top in code (the time dial at a pointing fingertip, a mote of light), never over her body
Frames whose pose isn't drawn yet fall back to the idle cell; PENDING lists them.

usage: python3 tools/sprites/rin_sheet.py [--preview]
Writes assets/char_rin.png and the 'rin' entry of js/content/char_sprites.js (other characters' entries are kept)."""
import json, math, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'tools', 'sprites', 'src')
SHEETS = {'everyday': 'rin_everyday.png', 'sword': 'rin_sheet2.png'}     # 4x4 grids of 64x64 cells
CELL = 64
W, H, AX, FOOT, COLS = 96, 88, 40, 82, 8

# cells by what they show (sheet, index): the sword sheet is the everyday sheet with her sheathed sword at the hip
C = dict(stand=('sword', 0), walk_r=('sword', 5), run_r=('sword', 6), headphones=('sword', 8), point_r=('sword', 9),
         # stand-in fight idle until a ready stance is drawn: the hand-on-hip pose, which is drawn facing right
         hip_r=('sword', 2))
IDLE = 'hip_r'

# engine frame -> (cell, options). breath: shift the upper body down a pixel. fx: effect drawn on top.
F = {}
for k in range(6):
    F['s2_idle%d' % k] = (IDLE, dict(breath=k in (2, 3, 4)))
F['s2_dash'] = ('run_r', {}); F['s2_land'] = ('walk_r', {}); F['s2_land2'] = (IDLE, {})
F['focus'] = ('headphones', {}); F['focus2'] = ('headphones', dict(breath=True))
F['cs_gather'] = ('headphones', {}); F['cs_up'] = ('headphones', dict(breath=True)); F['cs_peak'] = ('headphones', {})
F['cs_fw'] = ('point_r', dict(fx=('dial', 3))); F['cs_fw2'] = ('point_r', dict(fx=('dial', 5)))
# not drawn yet: these show the idle pose until combat poses exist
PENDING = ['sl_wind', 'sl_hi', 'sl_mid', 'sl_lo', 'sl_follow', 'sl_hold', 'th_wind', 'th_push', 'th_ext', 'th_hold',
           'th_hold2', 'parry', 'deflect', 'hurt', 'drink1', 'drink2', 's2_parry_in', 's2_whiff', 's2_deflect_rec',
           's2_hurt_rec', 's2_slash_rec', 's2_thrust_rec', 's2_cast_rec'] + \
          [f's2_{a}_rec{i}' for a in ('sl', 'th', 'cs') for i in (1, 2, 3)] + \
          ['swing_hi', 'swing_lo', 'follow', 'thrust', 'thrust2', 'cast_up', 'cast_fw']
for n in PENDING:
    F.setdefault(n, ('point_r', dict(fx=('dial', 4))) if n in ('cast_up', 'cast_fw') else (IDLE, {}))

# small pixel fixes to a cell, as (x, y, colour) in the cell: the run frame's open mouth closed to the calm one
# her idle has (skin over the open mouth, the idle's two-pixel mouth line), so her expression holds while she moves
SKIN, LIP = (242, 210, 196, 255), (165, 110, 113, 255)
PATCH = {('sword', 6): [(38, 24, SKIN), (39, 24, LIP), (40, 24, LIP), (41, 24, SKIN), (38, 25, SKIN), (39, 25, SKIN),
                        (40, 25, SKIN)]}

_sheets = {}
def cell(name):
    sh, i, *flip = C[name]
    if sh not in _sheets: _sheets[sh] = Image.open(os.path.join(SRC, SHEETS[sh])).convert('RGBA')
    im = _sheets[sh]
    im = im.crop(((i % 4)*CELL, (i//4)*CELL, (i % 4)*CELL + CELL, (i//4)*CELL + CELL))
    for x, y, c in PATCH.get((sh, i), []): im.putpixel((x, y), c)
    return im.transpose(Image.FLIP_LEFT_RIGHT) if flip and flip[0] else im

def feet(im):
    """bottom row of the figure and the centre of her feet (mean x of the lowest 4 rows)"""
    px = im.load(); b = im.getbbox(); xs = []
    for y in range(b[3] - 4, b[3]):
        xs += [x for x in range(im.width) if px[x, y][3] > 0]
    return b[3], sum(xs)/len(xs)

STAND_FEET = None
def place(name, opt):
    global STAND_FEET
    im = cell(name)
    if opt.get('breath'):                      # upper body (above the skirt hem) down one pixel
        b = im.getbbox(); cut = b[1] + int((b[3] - b[1])*.62)
        top = im.crop((0, 0, CELL, cut)); out = Image.new('RGBA', im.size, (0, 0, 0, 0))
        out.alpha_composite(im.crop((0, cut, CELL, CELL)), (0, cut)); out.alpha_composite(top, (0, 1)); im = out
    bot, fx = feet(cell(IDLE)) if STAND_FEET is None else STAND_FEET
    STAND_FEET = (bot, fx)
    mbot, mfx = feet(im)
    fr = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    # her feet on the anchor. A pose whose feet move (a stride) keeps the standing cell's offset so she doesn't jump
    dx = round(AX - fx); dy = FOOT - mbot
    fr.alpha_composite(im, (dx, dy))
    if opt.get('fx'):
        kind, r = opt['fx']
        if kind == 'dial':
            dial(fr, tip(fr), r)
    return fr

def tip(fr):
    """the fingertip of a pointing pose: the rightmost opaque pixel above her waist"""
    px = fr.load(); b = fr.getbbox(); best = None
    for y in range(b[1], b[1] + int((b[3] - b[1])*.6)):
        for x in range(W - 1, -1, -1):
            if px[x, y][3] > 0:
                if best is None or x > best[0]: best = (x, y)
                break
    return best

GLOW = [(42, 90, 168), (90, 154, 232), (168, 212, 255), (232, 246, 255)]
def dial(fr, at, r):
    """a clock dial of light in front of her fingertip: a ring, ticks, two hands"""
    if not at: return
    cx, cy = at[0] + r + 2, at[1]; px = fr.load()
    def put(x, y, c):
        if 0 <= x < W and 0 <= y < H: px[x, y] = c + (255,)
    for a in range(0, 360, 4):
        t = math.radians(a); put(round(cx + math.sin(t)*r*.7), round(cy - math.cos(t)*r), GLOW[2])
    for a in range(0, 360, 30):
        t = math.radians(a); put(round(cx + math.sin(t)*r*.7), round(cy - math.cos(t)*r), GLOW[3])
    for k in range(int(r*.8)): put(cx, cy - k, GLOW[3])
    for k in range(int(r*.5)): put(cx + k, cy, GLOW[1])
    put(cx, cy, GLOW[3])

def build():
    names = list(F)
    rows = (len(names) + COLS - 1)//COLS
    sheet = Image.new('RGBA', (COLS*W, rows*H), (0, 0, 0, 0))
    for i, n in enumerate(names):
        c, opt = F[n]
        sheet.alpha_composite(place(c, opt), ((i % COLS)*W, (i//COLS)*H))
    out = os.path.join(ROOT, 'assets', 'char_rin.png'); sheet.save(out, optimize=True)
    mp = os.path.join(ROOT, 'js', 'content', 'char_sprites.js'); t = open(mp).read()
    meta = json.loads(t[t.index('{', t.index('charSprites')):t.rindex('}') + 1])
    meta = {k: v for k, v in meta.items() if k in ('knight', 'rin')}   # the characters in render_chars.CHARS, plus her
    meta['rin'] = dict(sheet='assets/char_rin.png', w=W, h=H, ax=AX, foot=FOOT, cols=COLS, stance='2', frames=names)
    open(mp, 'w').write('window.CONTENT=window.CONTENT||{};\n// GENERATED by tools/sprites/render_chars.py (knight) and '
                        'tools/sprites/rin_sheet.py (rin); do not hand-edit.\nCONTENT.charSprites=' + json.dumps(meta) + ';\n')
    print('wrote', out, sheet.size, len(names), 'frames;', len(PENDING), 'still standing in for undrawn poses')
    if '--preview' in sys.argv:
        pick = ['s2_idle0', 's2_idle3', 's2_dash', 's2_land', 'focus', 'cs_fw', 'cs_fw2']
        S = Image.new('RGBA', (W*len(pick), H), (46, 42, 56, 255))
        for i, n in enumerate(pick): S.alpha_composite(place(*F[n]), (i*W, 0))
        S.resize((S.width*4, S.height*4), Image.NEAREST).save('/tmp/rin_sheet_preview.png')

if __name__ == '__main__':
    build()
