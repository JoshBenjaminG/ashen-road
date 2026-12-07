import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Leftovers: pad LT parry, font loading, lab screenshot, history (abandoned row) at 800, full-page combat."""
import sys, json
sys.path.insert(0, ROOT_+'/tools/review')
from common import *

with sync_playwright() as p:
    c = Ctx(p, pad=True); pg = c.pg
    print('fonts', pg.evaluate("[...document.fonts].map(f=>f.family+':'+f.status).slice(0,6)"), pg.evaluate("document.fonts.check('16px \"Pixelify Sans\"')"))
    print('card b font', pg.evaluate("getComputedStyle(document.querySelector('.card b')||document.body).fontFamily"))
    c.start_run(0, 0); c.key('Space'); c.wait_fight(); c.key('Enter', w=300)
    pg.evaluate("__padSet(6,true)"); pg.wait_for_timeout(50); pst = pg.evaluate("Engine.debug().P.pst"); pg.evaluate("__padSet(6,false)")
    print('pad LT -> P.pst', pst)
    pg.wait_for_timeout(600)
    c.shot('1280_combat_fullpage', full=True)
    c.key('Escape', w=200); pg.click('#quit'); pg.wait_for_timeout(400); c.key('Space')
    c.click('[data-f=lab]'); pg.click('#draftGo'); pg.wait_for_timeout(1200); c.shot('1280_lab')
    print('ERRS', c.errs, c.warns); c.close()
    c = Ctx(p, 800, 900); pg = c.pg
    c.start_run(0, 0); c.key('Space'); c.wait_fight(); c.key('Enter', w=200); c.key('Escape', w=200); pg.click('#quit'); pg.wait_for_timeout(400)
    c.shot('800_sum_abandon'); c.key('Space'); c.key('ArrowDown'); c.key('Space'); c.shot('800_history_abandoned')
    print('ERRS', c.errs, c.warns); c.close()
