"""Load js/content/cards.js in headless Chromium, fail on any console/page error,
and screenshot a quick card gallery (icons at 1x and 3x) to qa/cards_preview.png.
usage: python3 tools/cards/browser_check.py"""
import os, sys
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
page_path = os.path.join(HERE, 'preview.html')
open(page_path, 'w').write('''<!doctype html><meta charset="utf-8"><title>cards preview</title>
<style>body{background:#0d0b10;color:#ece6d8;font:11px Inter,sans-serif;margin:8px}
.g{display:flex;flex-wrap:wrap;gap:6px}.k{width:118px;background:#16131a;border:2px solid var(--c);padding:4px;position:relative}
.k img{image-rendering:pixelated}.k .big{width:66px;height:66px;display:block;margin:0 auto}
.k b{display:block;color:var(--c);font-size:12px}.cost{position:absolute;left:3px;top:2px;color:#e0bf62;font-weight:bold}
.r{background:#1e1814}small{color:#a39a8c;display:block}h3{margin:6px 0}</style>
<h3>cards</h3><div class="g" id="c"></div><h3>relics</h3><div class="g" id="r"></div><h3>starters</h3><div id="s"></div>
<script src="../../js/content/cards.js"></script>
<script>
const C=CONTENT;
document.getElementById('c').innerHTML=Object.values(C.cards).map(c=>`<div class="k" style="--c:${c.c}"><span class="cost">${c.unplayable?'-':c.cost}</span><img class="big" src="${C.cardIcons[c.id]}"><img src="${C.cardIcons[c.id]}"> <b>${c.n}</b>${c.dmg?c.dmg:''}${c.heal?' +'+c.heal:''} <small>${c.area} · ${c.rarity}</small><small>${c.text}</small></div>`).join('');
document.getElementById('r').innerHTML=Object.values(C.relics).map(r=>`<div class="k r" style="--c:#e6bb55"><img class="big" src="${C.relicIcons[r.id]}"><img src="${C.relicIcons[r.id]}"> <b>${r.n}</b><small>${r.rarity}</small><small>${r.text}</small></div>`).join('');
document.getElementById('s').innerHTML=C.starters.map(s=>`<p style="color:${s.c}"><b>${s.n}</b> (${s.deck.length}, relic ${s.relic}): <span style="color:#a39a8c">${s.blurb}</span><br>${s.deck.map(d=>`<img src="${C.cardIcons[d.replace('+','')]}" title="${d}">`).join('')}</p>`).join('');
window.__ok=true;
</script>''')
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1100, 'height': 900})
    pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://' + page_path)
    pg.wait_for_timeout(300)
    ok = pg.evaluate('window.__ok===true && Object.keys(CONTENT.cards).length')
    pg.screenshot(path=os.path.join(ROOT, 'qa', 'cards_preview.png'), full_page=True)
    b.close()
print('cards loaded:', ok, '| errors:', errs or 'none')
sys.exit(1 if errs or not ok else 0)
