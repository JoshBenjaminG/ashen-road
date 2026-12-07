"""Arena mock: draws the real tiles (from js/assets.js) and the vignette over an arena background
the way the engine does, plus optional layout guides (3x6 grid of 58x25 tile faces, HUD box,
bottom band). Usage: python3 mock.py road"""
import sys, os, numpy as np
from PIL import Image, ImageDraw
from common import *
from decode_boss import load_asset


def arena_mock(key, tiles=True, guides=True, braziers=False):
    bg = Image.open(os.path.join(ASSETS, f'bg_{key}.png')).convert('RGBA')
    im = bg.copy()
    if tiles:
        T, meta = load_asset('tiles'); FW = meta['w']
        for r in range(3):
            for c in range(6):
                red = c >= 3; v = (c * 7 + r * 3) % 4
                t = T.crop((v * FW, 33 if red else 0, v * FW + FW, (33 if red else 0) + 33))
                im.alpha_composite(t, (X0 + c * TW + 1, Y0 + r * TH))
    if braziers:
        B, _ = load_asset('brazier'); F, fm = load_asset('flame')
        fl = F.crop((0, 0, fm['w'], fm['h'])); fl = fl.resize((round(fm['w'] * .72), round(fm['h'] * .72)), Image.NEAREST)
        for bx in (30, 450):
            im.alpha_composite(B, (bx - 11, 150)); im.alpha_composite(fl, (bx - fl.width // 2, 160 - fl.height))
    V, _ = load_asset('vig'); im.alpha_composite(V)
    if guides:
        d = ImageDraw.Draw(im)
        for r in range(3):
            for c in range(6):
                x = X0 + c * TW + 1; y = Y0 + r * TH
                d.rectangle([x, y, x + 57, y + 24], outline=(200, 242, 230, 255))
        d.rectangle([8, 8, 199, 49], outline=(224, 191, 98, 255))
        d.rectangle([0, 238, 479, 269], outline=(184, 56, 47, 255))
    return im.convert('RGB')


if __name__ == '__main__':
    key = sys.argv[1] if len(sys.argv) > 1 else 'road'
    preview(arena_mock(key, guides=False, braziers=True), f'{key}_mock_2x.png')
    preview(arena_mock(key, tiles=False), f'{key}_guides_2x.png')
