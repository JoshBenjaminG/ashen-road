import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Rewards, relic mods, upgrades, curses. Relics are injected into __run().relics on the map (stated in report) so each mod can be measured.
Positions are lined up by writing E.c/E.r/P.c when measuring card damage (stated)."""
import sys, json, time
sys.path.insert(0, ROOT_+'/tools/review')
from common import *

def enter_fight(c, relics=None, deck=None, hp=None, floor=None):
    pg = c.pg
    js = []
    if relics is not None: js.append(f"r.relics={json.dumps(relics)};")
    if deck is not None: js.append(f"r.deck={json.dumps(deck)};")
    if hp is not None: js.append(f"r.hp={hp};")
    if floor is not None: js.append(f"r.floor={floor};")
    pg.evaluate("(()=>{const r=__run();" + ''.join(js) + "})()")
    pg.evaluate("UI.input('go')"); c.wait_fight()

def abandon(c):
    if c.lab()['draft']: c.key('Enter', w=200)
    c.key('Escape', w=200); c.pg.click('#quit'); c.pg.wait_for_timeout(400); c.key('Space')

def line_up(pg):
    pg.evaluate("(()=>{const d=Engine.debug();d.E.c=3;d.E.x=3;d.E.fx=3;d.E.mt=1;d.E.r=d.P.r;d.E.y=d.P.r;d.E.fy=d.P.r;d.P.c=2;d.P.x=2;d.P.fx=2;d.E.moveCd=99999;d.E.atkCd=99999})()")

def wait_parry(c, timeout=25):
    """Run bot as a parry dummy until the readout shows one parry; return snapshots just before/after."""
    pg = c.pg
    pg.evaluate("""window.__pw=null;(()=>{let last=null;const iv=setInterval(()=>{const d=Engine.debug();const n=+document.getElementById('s-par').textContent.split('/')[0];
      if(last&&n>last.n){window.__pw={before:last,after:{n,hp:d.P.hp,post:d.E.post,energy:d.energy,broken:d.E.broken,brokenMax:d.E.brokenMax}};clearInterval(iv)}
      last={n,hp:d.P.hp,post:d.E.post,energy:d.energy}},5)})()""")
    pg.evaluate("__bot.start({attack:false,dodgeMove:false})")
    t0 = time.time()
    while time.time() - t0 < timeout:
        r = pg.evaluate("window.__pw")
        if r: pg.evaluate("__bot.stop()"); return r
        pg.wait_for_timeout(100)
    pg.evaluate("__bot.stop()")
    return None

