import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Build repo root /js/content/cards.js from cards.src.js + rendered icons,
and write the QA contact sheet to repo root /qa/cards_icons.png.
usage: python3 tools/cards/build.py"""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from sheet import render_all, uri, contact
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))

cards, relics = render_all()
src = open(os.path.join(HERE, 'cards.src.js')).read()
from PIL import Image, ImageFilter
def mini(im):
    """highly simplified 12x12 version of a 22x22 icon: box-downscale, 4 flat colours, hard alpha, dark 1px outline -> 14x14"""
    bb = im.getbbox() or (0, 0, 22, 22)
    c = im.crop(bb); side = max(c.width, c.height)
    sq = Image.new('RGBA', (side, side), (0, 0, 0, 0)); sq.alpha_composite(c, ((side - c.width)//2, (side - c.height)//2))
    sm = sq.resize((12, 12), Image.BOX)
    a = sm.getchannel('A').point(lambda v: 255 if v > 110 else 0)
    from PIL import ImageEnhance
    pop = ImageEnhance.Brightness(ImageEnhance.Contrast(ImageEnhance.Color(sm.convert('RGB')).enhance(1.4)).enhance(1.25)).enhance(1.15)
    rgb = pop.quantize(colors=4, method=Image.Quantize.MEDIANCUT).convert('RGB')
    flat = Image.new('RGBA', (12, 12)); flat.paste(rgb); flat.putalpha(a)
    out = Image.new('RGBA', (14, 14), (0, 0, 0, 0))
    ring = a.filter(ImageFilter.MaxFilter(3))
    o = Image.new('RGBA', (12, 12), (11, 9, 14, 255)); o.putalpha(ring)
    out.alpha_composite(o, (1, 1)); out.alpha_composite(flat, (1, 1))
    return out
minis = {k: mini(v) for k, v in cards.items()}
icons = ('CONTENT.cardMinis=' + json.dumps({k: uri(v) for k, v in minis.items()}, indent=0) + ';\n' +
         'CONTENT.cardIcons=' + json.dumps({k: uri(v) for k, v in cards.items()}, indent=0) + ';\n'
         'CONTENT.relicIcons=' + json.dumps({k: uri(v) for k, v in relics.items()}, indent=0) + ';\n')
out = src.replace('/*@ICONS@*/', icons)
dst = os.path.join(ROOT, 'js', 'content', 'cards.js')
open(dst, 'w').write(out)
contact(cards, relics, os.path.join(ROOT, 'qa', 'cards_icons.png'), 4)
contact(minis, {}, os.path.join(ROOT, 'qa', 'cards_minis.png'), 6)
print('wrote', dst, len(out), 'bytes;', len(cards), 'card icons,', len(relics), 'relic icons')
