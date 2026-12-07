"""Render every card and relic icon into a labelled contact sheet.
usage: python3 sheet.py [out.png] [scale]"""
import sys, io, json, base64, os
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from px import to_img
from card_icons import CARD_ICONS, RELIC_ICONS

BASE_MAP = {'cleave': 'sword', 'sweep': 'wide', 'lunge': 'long', 'ember_bolt': 'cannon', 'fire_pot': 'bomb', 'mend': 'recover'}


def base_icons():
    d = json.load(open(os.path.join(HERE, 'base_icons.json')))
    return {k: Image.open(io.BytesIO(base64.b64decode(d[v].split(',')[1]))).convert('RGBA') for k, v in BASE_MAP.items()}


def render_all():
    cards = base_icons()
    for k, fn in CARD_ICONS.items():
        cards[k] = to_img(*fn().render())
    relics = {k: to_img(*fn().render()) for k, fn in RELIC_ICONS.items()}
    return cards, relics


def uri(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()


def contact(cards, relics, out, scale=4):
    items = [('card', k, v) for k, v in cards.items()] + [('relic', k, v) for k, v in relics.items()]
    cols = 8; cw = 22 * scale + 16; ch = 22 * scale + 30 + 22 + 8
    rows = (len(items) + cols - 1) // cols
    im = Image.new('RGBA', (cols * cw + 8, rows * ch + 8), (13, 11, 16, 255))
    dr = ImageDraw.Draw(im)
    for i, (kind, k, ic) in enumerate(items):
        x = 8 + (i % cols) * cw; y = 8 + (i // cols) * ch
        bg = (22, 19, 26, 255) if kind == 'card' else (30, 24, 20, 255)
        dr.rectangle([x - 2, y - 2, x + 22 * scale + 2, y + 22 * scale + 2], fill=bg)
        im.alpha_composite(ic.resize((22 * scale, 22 * scale), Image.NEAREST), (x, y))
        # 1x preview next to the label (actual in-game size)
        im.alpha_composite(ic, (x, y + 22 * scale + 4))
        dr.text((x + 26, y + 22 * scale + 10), k[:13], fill=(236, 230, 216, 255))
    im.save(out)


if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/cards_icons.png'
    c, r = render_all(); contact(c, r, out, int(sys.argv[2]) if len(sys.argv) > 2 else 4)
    print(out, len(c), 'cards', len(r), 'relics')
