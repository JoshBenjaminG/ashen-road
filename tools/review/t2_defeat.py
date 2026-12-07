import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Defeat at fight 1, at the event ambush, at the boss (after a no-fight event); abandon from pause. Check summary + history.
Losses are forced by setting P.hp=1 and letting the enemy land a hit (stated in report)."""
import sys, json
sys.path.insert(0, ROOT_+'/tools/review')
from common import *

EV_ORDER = None

def force_event(c, ev_id):
    """On the map with the event node current: stub Math.random for exactly one call so rnd(events) picks ev_id."""
    return c.pg.evaluate("""(id)=>{const ids=Object.values(CONTENT.events).map(e=>e.id);const k=ids.indexOf(id);
      const r=Math.random;Math.random=()=>{Math.random=r;return (k+.5)/ids.length};UI.input('go');return ids}""", ev_id)

def to_event(c):
    c.start_run(0, 0)
    c.key('Space'); c.wait_fight(); c.cheat_win(); c.wait_screen('reward')
    c.click('[data-f=skip]')
    assert c.cur() == 'map'

def summary_and_hist(c, tag):
    c.wait_screen('summary')
    c.shot(f'1280_sum_{tag}')
    txt = c.pg.evaluate("document.querySelector('.ui-banner').innerText")
    floors = c.pg.evaluate("[...document.querySelectorAll('.ui-stats div')].map(d=>d.innerText.replace(/\\n/g,': '))")
    c.key('Space')
    cur = c.cur()
    h = c.hist()[0]
    print(f'[{tag}] banner={txt!r} stats={floors[:2]} -> after continue: {cur}')
    print(f'[{tag}] HIST result={h["result"]} floorsCleared={h["floorsCleared"]} killedBy={h["killedBy"]} hp={h["hp"]}')
    for l in h['log']:
        print('LOG', l['floor'], l['type'], l['title'] + ': ' + l['text'], l['hpAfter'])
    return h

with sync_playwright() as p:
    c = Ctx(p)
    # A: defeat at first fight
    c.start_run(1, 1)
    c.key('Space'); c.wait_fight(); en = c.lab()['enemy']
    c.cheat_lose(); summary_and_hist(c, 'loss_fight1')
    # B: defeat in the event ambush
    to_event(c)
    ids = force_event(c, 'sealed_reliquary'); c.pg.wait_for_timeout(500)
    print('event order', ids, 'cur', c.cur(), c.pg.evaluate("document.querySelector('.ui-evpanel h2').textContent"))
    c.key('Space')  # first choice = Break the seal
    print('after choose', c.cur(), c.run()['relics'], c.run().get('pendingFight'))
    c.shot('1280_event_sealed_result')
    c.key('Space'); c.wait_fight(); print('ambush enemy', c.lab()['enemy'])
    c.cheat_lose(); summary_and_hist(c, 'loss_ambush')
    # C: defeat at boss after a no-fight event
    to_event(c)
    force_event(c, 'last_pilgrim'); c.pg.wait_for_timeout(400)
    c.key('ArrowDown', 2, w=150); c.key('Space'); c.key('Space')
    print('map floor', c.run()['floor'], 'floorsCleared', c.run()['floorsCleared'])
    c.key('Space'); c.wait_fight(); print('boss', c.lab()['enemy'])
    c.cheat_lose(); summary_and_hist(c, 'loss_boss')
    # D: abandon from pause in fight 1
    c.start_run(2, None)
    c.key('Space'); c.wait_fight(); c.key('Enter', w=500)
    c.key('Escape', w=300)
    c.pg.click('#quit'); c.pg.wait_for_timeout(500)
    summary_and_hist(c, 'abandon_fight1')
    # E: abandon in ambush, and check Esc in draft
    to_event(c)
    force_event(c, 'sealed_reliquary'); c.pg.wait_for_timeout(400)
    c.key('Space'); c.key('Space'); c.wait_fight()
    print('draft open?', c.lab()['draft']); c.key('Escape', w=300)
    print('after Esc in draft: draft', c.lab()['draft'], 'paused', c.pg.evaluate("!document.getElementById('pause').hidden"))
    c.key('Escape', w=300); c.pg.click('#quit'); c.pg.wait_for_timeout(500)
    summary_and_hist(c, 'abandon_ambush')
    print('HISTORY COUNT', len(c.hist()), [h['result'] for h in c.hist()])
    c.key('ArrowDown'); c.key('Space'); c.shot('1280_history_5runs')
    c.key('Space'); c.shot('1280_history_5runs_open')
    print('ERRS', c.errs, 'WARNS', c.warns)
    c.close()
