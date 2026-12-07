import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""regenMult and parryEnergy measured without writing energy (debug().energy is a copy). Energy is drained by playing a 3-cost card
(written into a hand slot, stated) shortly before a telegraph lands."""
import sys, json, time
sys.path.insert(0, ROOT_+'/tools/review')
from common import *
from t4_rewards_lib import enter_fight, abandon, line_up

with sync_playwright() as p:
    c = Ctx(p); pg = c.pg
    for relics in [[], ['emberheart']]:
        c.start_run(0, None); enter_fight(c, relics=relics); pg.evaluate("(()=>{const d=Engine.debug();d.E.atkCd=99999;d.E.moveCd=99999})()")
        c.key('Enter', w=20)
        e0, t0 = pg.evaluate("[Engine.debug().energy,performance.now()]"); pg.wait_for_timeout(2000)
        e1, t1 = pg.evaluate("[Engine.debug().energy,performance.now()]")
        print('regen', relics, round((e1 - e0) / ((t1 - t0) / 1000), 3), 'energy/s', 'from', round(e0, 2), 'to', round(e1, 2))
        abandon(c)
    for relics in [[], ['black_censer']]:
        c.start_run(0, None); enter_fight(c, relics=relics, hp=150); c.key('Enter', w=100)
        pg.evaluate("""window.__pw=null;window.__drained=0;(()=>{let last=null;const iv=setInterval(()=>{const d=Engine.debug();
          const w=d.warns.find(w=>w.tiles.some(([c,r])=>c===d.P.c&&r===d.P.r));
          if(w&&w.dur-w.t<450&&w.dur-w.t>250&&d.energy>=3&&d.P.rec<=0&&!window.__drained){d.hand[0]='oathbreaker';window.dispatchEvent(new KeyboardEvent('keydown',{code:'Digit1'}));window.dispatchEvent(new KeyboardEvent('keyup',{code:'Digit1'}));window.__drained=1}
          if(last&&d.P.deflT!==last.defl){window.__pw={before:last,after:{energy:d.energy,hp:d.P.hp,post:d.E.post}};clearInterval(iv)}
          if(!w)window.__drained=0;
          last={defl:d.P.deflT,energy:d.energy,hp:d.P.hp,post:d.E.post}},1)})()""")
        pg.evaluate("__bot.start({attack:false,dodgeMove:false})")
        for _ in range(300):
            r = pg.evaluate("window.__pw")
            if r: break
            pg.wait_for_timeout(100)
        pg.evaluate("__bot.stop()")
        print('parry', relics, r)
        abandon(c)
    c.start_run(0, None); enter_fight(c, deck=['mend'] * 5 + ['mend+'] * 5, hp=60); c.key('Enter', w=100)
    pg.evaluate("(()=>{const d=Engine.debug();d.E.atkCd=99999})()")
    for card in ['mend', 'mend+']:
        pg.wait_for_timeout(1600)
        pg.evaluate(f"Engine.debug().hand[0]='{card}'")
        h0 = pg.evaluate("Engine.debug().P.hp"); c.key('Digit1', w=100); h1 = pg.evaluate("Engine.debug().P.hp")
        print(card, 'heal', h1 - h0)
    abandon(c)
    print('ERRS', c.errs)
    c.close()
