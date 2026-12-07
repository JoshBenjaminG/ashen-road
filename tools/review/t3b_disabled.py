import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Every event x every choice. Forces the event with a one-shot Math.random stub; jumps to the event floor by setting run.floor=2 on the map;
sets run.hp=150 before the event so heals/losses are visible. Picks on cardPick: first selectable card (keyboard Space).
For chance ops, Math.random is stubbed to .1 (then) / .9 (else) during the click."""
import sys, json
sys.path.insert(0, ROOT_+'/tools/review')
from common import *
from collections import Counter

def setup_event(c, ev, hp=150, deck_len=None):
    c.start_run(0, 0)  # vanguard + first bonus -> 17 cards
    c.pg.evaluate(f"(()=>{{const r=__run();r.floor=2;r.hp={hp};{'r.deck.length=%d;' % deck_len if deck_len else ''}}})()")
    c.pg.evaluate("""(id)=>{const ids=Object.values(CONTENT.events).map(e=>e.id);const k=ids.indexOf(id);
      const r=Math.random;Math.random=()=>{Math.random=r;return (k+.5)/ids.length};UI.input('go')}""", ev)
    c.pg.wait_for_timeout(400)
    assert c.cur() == 'event', c.cur()

def state(c):
    r = c.run()
    return {'hp': r['hp'], 'maxHp': r['maxHp'], 'deck': list(r['deck']), 'relics': list(r['relics']), 'flasks': r['flasks'], 'pending': r.get('pendingFight')}

def diff(a, b):
    out = {}
    for k in ['hp', 'maxHp', 'flasks']:
        if a[k] != b[k]: out[k] = f'{a[k]}->{b[k]}'
    da, db = Counter(a['deck']), Counter(b['deck'])
    plus, minus = db - da, da - db
    if plus: out['deck+'] = dict(plus)
    if minus: out['deck-'] = dict(minus)
    if len(a['deck']) != len(b['deck']): out['deckLen'] = f"{len(a['deck'])}->{len(b['deck'])}"
    if a['relics'] != b['relics']: out['relics+'] = [x for x in b['relics'] if x not in a['relics']]
    if b['pending']: out['pendingFight'] = b['pending']
    return out

results = []
with sync_playwright() as p:
    c = Ctx(p)
    pg = c.pg
    evs = pg.evaluate("Object.values(CONTENT.events).map(e=>({id:e.id,choices:e.choices.map(ch=>({label:ch.label,hint:ch.hint,req:ch.req||null,chance:(ch.ops||[]).some(o=>o.op==='chance')}))}))")
    shots = set()
    for ev in []:
        for i, ch in enumerate(ev['choices']):
            branches = ['then', 'else'] if ch['chance'] else [None]
            for br in branches:
                setup_event(c, ev['id'])
                before = state(c)
                if f"ev_{ev['id']}" not in shots:
                    c.shot(f"1280_ev_{ev['id']}"); shots.add(f"ev_{ev['id']}")
                if br:
                    pg.evaluate(f"window.__mr=Math.random;Math.random=()=>{0.1 if br=='then' else 0.9}")
                c.click(f'[data-f=c{i}]')
                if br:
                    pg.evaluate("Math.random=window.__mr")
                picks = []
                for _ in range(4):
                    if c.cur() != 'cardPick': break
                    info = pg.evaluate("({title:document.querySelector('.ui-h').textContent,sel:[...document.querySelectorAll('.ui-grid button.ui-cbtn')].length,off:document.querySelectorAll('.ui-grid .is-off').length,focus:UI.focused,"
                                       "prev:document.querySelector('[data-ba]')?document.querySelector('[data-ba]').innerText.replace(/\\n+/g,' | '):null})")
                    key = 'pick_' + info['title'].split()[0].lower()
                    if key not in shots:
                        c.shot(f'1280_{key}'); shots.add(key)
                    # Esc should not cancel (cancellable:false)
                    c.key('Escape', w=200)
                    still = c.cur()
                    c.key('Space')
                    info['escKeptScreen'] = still == 'cardPick'
                    picks.append(info)
                assert c.cur() == 'eventResult', c.cur()
                restext = pg.evaluate("document.querySelector('.ui-evres').innerText")
                after = state(c)
                c.key('Space')
                nxt = c.cur() or ('fight:' + c.lab()['enemy'])
                row = {'event': ev['id'], 'choice': i, 'label': ch['label'], 'hint': ch['hint'], 'branch': br, 'diff': diff(before, after), 'picks': picks, 'result': restext, 'next': nxt}
                # follow-through: fight -> win -> reward -> map
                if not c.in_screen():
                    c.cheat_win(); c.wait_screen(); row['afterFight'] = c.cur(); c.click('[data-f=skip]'); row['afterReward'] = c.cur()
                fin = c.run()
                row['floorAfter'] = fin and fin['floor']
                row['mapFlasks'] = pg.evaluate("document.querySelectorAll('.ui-flasks i').length")
                # check flasks in the next (boss) fight for flask-changing choices
                if 'flasks' in row['diff']:
                    c.key('Space'); c.wait_fight(); row['bossFightFlasks'] = c.lab()['flasks']
                    c.key('Enter', w=200); c.key('Escape', w=200); pg.click('#quit'); pg.wait_for_timeout(400)
                else:
                    # abandon from the map is impossible; enter boss and abandon there
                    c.key('Space'); c.wait_fight(); c.key('Enter', w=200); c.key('Escape', w=200); pg.click('#quit'); pg.wait_for_timeout(400)
                c.key('Space')  # summary -> menu
                assert c.cur() == 'menu', c.cur()
                results.append(row)
                print(json.dumps(row))
    # ---- disabled choices ----
    print('--- disabled checks')
    for ev, hp, dl in [('ember_keeper', 30, None), ('ember_keeper', 31, None), ('drowned_bells', 35, 9), ('ash_scribe', 25, 11), ('ash_scribe', 26, 12)]:
        setup_event(c, ev, hp, dl)
        info = pg.evaluate("[...document.querySelectorAll('.ui-choice')].map(b=>({f:b.dataset.f,off:b.classList.contains('is-off'),aria:b.getAttribute('aria-disabled'),why:(b.querySelector('.ui-why')||{}).textContent||null}))")
        first = c.focused()
        # try to activate each disabled one with keyboard and mouse
        tried = []
        for x in info:
            if x['off']:
                pg.hover(f"[data-f={x['f']}]"); pg.wait_for_timeout(100); hov = c.focused()
                c.key('Space', w=200); a = c.cur()
                pg.click(f"[data-f={x['f']}]", force=True); pg.wait_for_timeout(200); b = c.cur()
                tried.append((x['f'], 'hoverFocus=' + str(hov), a, b))
                continue
                tried.append((x['f'], a, b))
        print(json.dumps({'event': ev, 'hp': hp, 'deckLen': dl, 'choices': info, 'firstFocus': first, 'activateDisabled': tried}))
        if ev == 'ash_scribe' and hp == 25: c.shot('1280_ev_disabled')
        c.click('[data-f=c2]'); c.key('Space')
        c.key('Space'); c.wait_fight(); c.key('Enter', w=200); c.key('Escape', w=200); pg.click('#quit'); pg.wait_for_timeout(400); c.key('Space')
    dump('t3b_disabled', results)
    print('ERRS', c.errs, 'WARNS', c.warns)
    c.close()
