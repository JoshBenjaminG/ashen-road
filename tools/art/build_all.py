import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Rebuild every slice background, the manifest and the QA contact sheet.
    cd repo root /tools/art && python3 build_all.py
Writes assets/bg_{menu,map,road,shrine,oath,summary,boss,camp,shop}.png, assets/backgrounds.json,
qa/art_contact.png (all backgrounds at 1x + the road arena mock with the 3x6 board grid) and
2x previews in tools/art/preview/."""
import os, json
from PIL import Image, ImageDraw
from common import *
import bg_keep, bg_map, bg_road, bg_shrine, bg_oath, bg_camp, bg_shop, decode_boss, mock

ORDER = ['menu', 'map', 'road', 'shrine', 'oath', 'summary', 'boss', 'camp', 'shop']


def build():
    out = {}
    for tod, key in (('night', 'menu'), ('dawn', 'summary')):
        out[key] = bg_keep.build(tod).img()
    out['map'] = bg_map.build().img()
    out['road'] = bg_road.build().img()
    out['shrine'] = bg_shrine.build().img()
    out['oath'] = bg_oath.build().img()
    out['camp'] = bg_camp.build().img()
    out['shop'] = bg_shop.build().img()
    out['boss'] = decode_boss.load_asset('bg')[0].convert('RGB')
    man = {}
    for k in ORDER:
        p = os.path.join(ASSETS, f'bg_{k}.png')
        sz, nc = save_png(out[k], p)
        preview(out[k], f'{k}_2x.png')
        man[k] = f'assets/bg_{k}.png'
        print(f'{k:8s} {sz:6d} B  {nc:3d} colours')
    with open(os.path.join(ASSETS, 'backgrounds.json'), 'w') as f:
        json.dump(man, f, indent=2); f.write('\n')
    return man


def contact():
    """1x thumbnails in a 4-column grid with labels, then the road arena mock (tiles + vignette)
    and the road layout guides (3x6 grid of 58x25 faces at the board coordinates, HUD box,
    bottom band) at 1x."""
    pad, lab = 8, 12
    tiles = [(k, Image.open(os.path.join(ASSETS, f'bg_{k}.png')).convert('RGB')) for k in ORDER]
    tiles.append(('road: arena mock', mock.arena_mock('road', tiles=True, guides=False, braziers=True)))
    tiles.append(('road: layout guides', mock.arena_mock('road', tiles=False, guides=True)))
    cols = 3; rows = (len(tiles) + cols - 1) // cols
    W = cols * VW + (cols + 1) * pad; H = rows * (VH + lab) + (rows + 1) * pad
    sheet = Image.new('RGB', (W, H), (22, 19, 26)); d = ImageDraw.Draw(sheet)
    for i, (name, im) in enumerate(tiles):
        x = pad + (i % cols) * (VW + pad); y = pad + (i // cols) * (VH + lab + pad)
        d.text((x, y), name, fill=(236, 230, 216))
        sheet.paste(im, (x, y + lab))
    os.makedirs(QA, exist_ok=True)
    p = os.path.join(QA, 'art_contact.png'); sheet.save(p, optimize=True)
    print('contact sheet', p, sheet.size)


if __name__ == '__main__':
    print(json.dumps(build()))
    contact()
