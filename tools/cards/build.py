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
icons = ('CONTENT.cardIcons=' + json.dumps({k: uri(v) for k, v in cards.items()}, indent=0) + ';\n'
         'CONTENT.relicIcons=' + json.dumps({k: uri(v) for k, v in relics.items()}, indent=0) + ';\n')
out = src.replace('/*@ICONS@*/', icons)
dst = os.path.join(ROOT, 'js', 'content', 'cards.js')
open(dst, 'w').write(out)
contact(cards, relics, os.path.join(ROOT, 'qa', 'cards_icons.png'), 4)
print('wrote', dst, len(out), 'bytes;', len(cards), 'card icons,', len(relics), 'relic icons')
