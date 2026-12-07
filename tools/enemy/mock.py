import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""1x in-arena mock: boss backdrop + tiles + knight (col 1,row 1) + each enemy at col 4,row 1 (and a second copy at col 5,row 0)."""
import json
from PIL import Image, ImageDraw
BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
def shadow():
    c = Image.new('RGBA', (30, 6))
    for y in range(6):
        for x in range(30):
            dx, dy = (x-14.5)/15, (y-2.5)/3; d = dx*dx+dy*dy
            t = 1 if d < .45 else .55
            if d <= 1 and t*16 > BAYER[(y & 3)*4+(x & 3)]+.5: c.putpixel((x, y), (4, 3, 8, 191))
    return c
SH = shadow()
tx = lambda c: 60+(c+.5)*60
ty = lambda r: 137+r*33+19
def arena(enemy_id):
    bg = Image.open('ref/bg.png').convert('RGBA'); T = Image.open('ref/tiles.png')
    for c in range(6):
        for r in range(3):
            v = (c*3+r*5) % 4; row = 0 if c < 3 else 1
            bg.alpha_composite(T.crop((v*58, row*33, v*58+58, row*33+33)), (60+c*60+1, 137+r*33))
    K = Image.open('ref/knight.png'); s = open(ROOT_+'/js/assets.js').read()
    d = json.loads(s[s.index('{'):s.rindex('}')+1]); km = d['knight']; i = km['frames'].index('s0_idle0')
    kf = K.crop(((i % 16)*96, (i//16)*88, (i % 16)*96+96, (i//16)*88+88))
    meta = json.load(open('%s_meta.json' % enemy_id)); E = Image.open(ROOT_+'/assets/enemy_%s.png' % enemy_id)
    def ef(name):
        j = meta['frames'].index(name); w, h, cols = meta['w'], meta['h'], meta['cols']
        return E.crop(((j % cols)*w, (j//cols)*h, (j % cols)*w+w, (j//cols)*h+h))
    ents = [(1, 1, kf, km['ax'], km['foot']), (4, 1, ef('idle0'), meta['ax'], meta['foot']), (5, 0, ef(meta['frames'][7]), meta['ax'], meta['foot'])]
    for c, r, im, ax, ft in sorted(ents, key=lambda e: e[1]):
        x, y = round(tx(c)), round(ty(r))
        bg.alpha_composite(SH, (x-15, y-3)); bg.alpha_composite(im, (x-ax, y-ft))
    return bg
ims = [arena('conscript'), arena('gravepicker')]
out = Image.new('RGBA', (480, 540)); out.paste(ims[0], (0, 0)); out.paste(ims[1], (0, 270))
out.save(ROOT_+'/qa/enemy_mock.png')
out.crop((0, 0, 480, 540)).resize((960, 1080), Image.NEAREST).save('/tmp/mock2x.png')
for k, im in zip(('conscript', 'gravepicker'), ims): im.crop((180, 70, 480, 250)).resize((900, 540), Image.NEAREST).save('/tmp/mock_%s.png' % k)
