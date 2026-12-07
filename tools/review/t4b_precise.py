import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Precise re-measure: regenMult, parryEnergy (energy forced to 0 first), lunge vs lunge+ (enemy HP reset each time). Mutations stated."""
import sys, json, time
sys.path.insert(0, ROOT_+'/tools/review')
from common import *
from t4_rewards_lib import enter_fight, abandon, line_up

with sync_playwright() as p:
    c = Ctx(p); pg = c.pg
    for relics in [[], ['emberheart']]:
        c.start_run(0, None); enter_fight(c, relics=relics); c.key('Enter', w=100)
        pg.evaluate("(()=>{const d=Engine.debug();d.E.atkCd=99999;d.E.moveCd=99999})()")
        pg.evaluate("Engine.debug().energy=0")
        t0 = pg.evaluate("performance.now()"); pg.wait_for_timeout(3000)
        e1, t1 = pg.evaluate("[Engine.debug().energy,performance.now()]")
        print('regen', relics, round(e1 / ((t1 - t0) / 1000), 3), 'energy/s')
        abandon(c)
    for relics in [[], ['black_censer']]:
        c.start_run(0, None); enter_fight(c, relics=relics, hp=150); c.key('Enter', w=100)
        pg.evaluate("""window.__pw=null;(()=>{let last=null;const iv=setInterval(()=>{const d=Engine.debug();
          if(last&&d.P.deflT!==last.defl){window.__pw={before:last,after:{energy:d.energy,hp:d.P.hp,post:d.E.post}};clearInterval(iv)}
          if(!d.warns.length||d.warns.every(w=>w.dur-w.t>200))d.energy=0; last={defl:d.P.deflT,energy:d.energy,hp:d.P.hp,post:d.E.post}},1)})()""")
        pg.evaluate("__bot.start({attack:false,dodgeMove:false})")
        for _ in range(250):
            r = pg.evaluate("window.__pw")
            if r: break
            pg.wait_for_timeout(100)
        pg.evaluate("__bot.stop()")
        print('parry', relics, r)
        abandon(c)
    c.start_run(0, None); enter_fight(c, deck=['lunge'] * 5 + ['lunge+'] * 5); c.key('Enter', w=100)
    for card in ['lunge', 'lunge+', 'cleave+', 'mend+']:
        pg.evaluate(f"(()=>{{const d=Engine.debug();d.hand[0]='{card}';d.energy=5;d.E.hp=d.E.max;d.P.hp=100}})()"); line_up(pg)
        pg.wait_for_timeout(300)
        h0, en0, ph0 = pg.evaluate("[Engine.debug().E.hp,Engine.debug().energy,Engine.debug().P.hp]")
        c.key('Digit1', w=60)
        h1, en1, ph1 = pg.evaluate("[Engine.debug().E.hp,Engine.debug().energy,Engine.debug().P.hp]")
        print(card, 'dmg', h0 - h1, 'energy spent', round(en0 - en1, 2), 'heal', ph1 - ph0)
        pg.wait_for_timeout(400)
    abandon(c)
    print('ERRS', c.errs)
    c.close()
