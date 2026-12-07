import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Full victory run with the keyboard. Fights are shortened by setting enemy HP to 1 (stated in report).
Usage: python3 t1_flow.py [W H tag]"""
import sys, json
sys.path.insert(0, ROOT_+'/tools/review')
from common import *

W, H, TAG = (int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]) if len(sys.argv) > 3 else (1280, 800, '1280')
seq = []
with sync_playwright() as p:
    c = Ctx(p, W, H)
    pg = c.pg
    c.shot(f'{TAG}_01_menu'); c.shot(f'{TAG}_01_menu_page', full=True)
    seq.append(c.cur())
    # history (empty)
    c.key('ArrowDown'); c.key('Space'); seq.append(c.cur()); c.shot(f'{TAG}_02_history_empty')
    c.key('Escape'); seq.append(c.cur())
    c.start_run.__func__  # noqa
    c.key('ArrowUp'); c.key('Space'); seq.append(c.cur()); c.shot(f'{TAG}_03_oath1')
    c.key('Space'); c.shot(f'{TAG}_04_oath2')
    c.key('Space'); seq.append(c.cur())
    r = c.run(); print('after oath', r['starter'], len(r['deck']), r['relics'], r['log'])
    c.shot(f'{TAG}_05_map1')
    # deck modal
    focus_before = c.focused()
    pg.click('[data-f=deck]'); pg.wait_for_timeout(400); c.shot(f'{TAG}_06_deckmodal')
    c.key('Escape'); print('modal closed, cur', c.cur(), 'focus', c.focused())
    # enter fight via keyboard: focus should be on current node
    c.key('ArrowDown'); print('focus', c.focused())
    c.key('Enter'); c.wait_fight()
    print('enemy', c.lab()['enemy'], 'draft', c.lab()['draft'])
    c.shot(f'{TAG}_07_draft')
    c.key('Digit1', w=80); c.key('Digit2', w=80); c.key('Digit3', w=80); c.key('Enter', w=900)
    c.shot(f'{TAG}_08_fight')
    pg.wait_for_function("Engine.debug().warns.length>0", timeout=8000); pg.wait_for_timeout(250)
    c.shot(f'{TAG}_09_fight_telegraph')
    c.key('Escape', w=300); c.shot(f'{TAG}_10_pause'); print('paused', pg.evaluate("!document.getElementById('pause').hidden"), pg.evaluate("document.getElementById('quit').textContent"))
    c.key('Escape', w=300)
    ok = c.cheat_win(); print('won', ok); c.wait_screen('reward')
    seq.append(c.cur()); c.shot(f'{TAG}_11_reward')
    # take relic if any
    props_relic = pg.evaluate("!!document.querySelector('[data-f=relic]')")
    if props_relic:
        for _ in range(3): c.key('ArrowRight', w=120)
        print('reward focus', c.focused())
    c.key('Space')
    r = c.run(); print('reward log', r['log'][-1], 'relics', r['relics']); seq.append(c.cur())
    c.shot(f'{TAG}_12_map2')
    c.key('Space'); seq.append(c.cur())
    ev = pg.evaluate("document.querySelector('.ui-evpanel h2')&&document.querySelector('.ui-evpanel h2').textContent")
    print('event', ev); c.shot(f'{TAG}_13_event')
    # choose last option (usually no effect) to keep it simple; pick-screens handled
    c.key('ArrowDown', 3, w=150); c.key('Space')
    for _ in range(8):
        cu = c.cur()
        if cu == 'cardPick': c.shot(f'{TAG}_14_cardpick'); c.key('Space'); continue
        if cu in ('event','eventResult'): c.shot(f'{TAG}_15_eventresult'); c.key('Space'); continue
        if cu == 'reward': c.key('Space'); continue
        if cu == 'map': break
        if not c.in_screen(): c.cheat_win(); c.wait_screen(); continue
    seq.append(c.cur()); c.shot(f'{TAG}_16_map3')
    c.key('Space'); c.wait_fight(); c.key('Enter', w=900); c.shot(f'{TAG}_17_boss')
    c.cheat_win(); c.wait_screen('summary'); seq.append(c.cur())
    c.shot(f'{TAG}_18_summary_victory')
    c.key('Space'); seq.append(c.cur())
    c.shot(f'{TAG}_19_menu_after')
    c.key('ArrowDown'); c.key('Space'); c.shot(f'{TAG}_20_history'); c.key('Space'); c.shot(f'{TAG}_21_history_open')
    h = c.hist(); dump(f'{TAG}_t1_history', h)
    print('SEQ', seq)
    print('HIST', json.dumps({k: h[0][k] for k in ['result', 'starter', 'floorsCleared', 'killedBy', 'hp', 'maxHp', 'relics']}), [l['floor'] for l in h[0]['log']], [l['title'] + ': ' + l['text'] for l in h[0]['log']])
    print('ERRS', c.errs, 'WARNS', c.warns)
    c.close()
