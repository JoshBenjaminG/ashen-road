"""Keyboard / pad / mouse / touch navigation tests for window.UI.  Usage: python3 tools/ui/navtest.py
Drives tools/ui/harness.html through UI.input (what the lead forwards) plus real mouse clicks and touch taps,
asserts that callbacks fire with the right arguments, and checks every focusable is reachable with arrows."""
import http.server, threading, functools, os, json, sys
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(type('Q', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/tools/ui/harness.html'

fails, passes, errors = [], 0, []
def check(name, cond, info=''):
    global passes
    if cond: passes += 1
    else: fails.append(f'{name} {info}')

def run(pg, width):
    def show(s):
        pg.evaluate(f"LOG.length=0; document.getElementById('fig').style.width='{width}px'; SHOW['{s}']()")
    def inp(*acts):
        return [pg.evaluate(f"UI.input('{a}')") for a in acts]
    def log(): return pg.evaluate('LOG.filter(l=>!l.startsWith("input"))')
    def foc(): return pg.evaluate('UI.focused')
    def wait(): pg.wait_for_timeout(380)   # callbacks lock input for 350 ms
    W = f'@{width}'

    # ---- reachability: every focusable reachable with arrows from the initial focus ----
    for scr, pre in [('menu', []), ('history', []), ('oath', []), ('oath', ['use']), ('map', []), ('reward', []), ('event', []),
                     ('eventResult', []), ('cardPick', []), ('cardPickRemove', []), ('summary', [])]:
        show(scr); inp(*pre)
        allk = set(pg.evaluate("[...document.querySelectorAll('#screen [data-f]')].filter(e=>!e.closest('.ui-modal')&&e.getBoundingClientRect().width>0).map(e=>e.dataset.f)"))
        start = foc(); seen = {start: []}; queue = [start]
        while queue:
            k = queue.pop(0)
            for d in ('up', 'down', 'left', 'right'):
                show(scr); inp(*pre); inp(*seen[k]); inp(d)
                n = foc()
                if n not in seen: seen[n] = seen[k] + [d]; queue.append(n)
        check(f'reach {scr}{pre}{W}', set(seen) >= allk, f'unreached={sorted(allk - set(seen))}')
        check(f'no-callback-on-move {scr}{W}', log() == [], str(log()))

    # ---- menu ----
    show('menu'); check('menu first'+W, foc() == 'new')
    inp('use'); check('menu use->onNewRun'+W, log() == ['onNewRun'], str(log()))
    show('menu'); inp('down'); inp('go'); check('menu go->onHistory'+W, log() == ['onHistory'], str(log()))
    show('menu'); inp('down', 'down', 'down'); check('menu stops at last'+W, foc() == 'lab')
    inp('flask'); check('menu flask->onLab'+W, log() == ['onLab'], str(log()))
    show('menu'); r = inp('dodge', 'pause'); check('menu back unhandled'+W, r == [False, False], str(r))
    show('menu'); inp('use', 'use'); check('menu double-press fires once'+W, log() == ['onNewRun'], str(log()))
    wait()

    # ---- history ----
    show('history'); check('history first'+W, foc() == 'r0')
    inp('use'); check('history expand'+W, pg.evaluate("document.querySelector('[data-f=r0]').getAttribute('aria-expanded')") == 'true')
    check('history log rows'+W, pg.evaluate("document.querySelectorAll('.ui-hlog .ui-tl').length") >= 1)
    check('history focus kept'+W, foc() == 'r0')
    inp('down'); check('history down'+W, foc() == 'r1')
    inp('use'); check('history two open'+W, pg.evaluate("document.querySelectorAll('.ui-hlog').length") == 2)
    r = inp('dodge'); check('history dodge->onBack'+W, log() == ['onBack'] and r == [True], str(log()))
    wait(); show('history'); inp('pause'); check('history pause->onBack'+W, log() == ['onBack'], str(log()))
    wait(); show('historyEmpty'); check('history empty focus back'+W, foc() == 'back')
    inp('use'); check('history empty use->onBack'+W, log() == ['onBack'], str(log()))
    wait()

    # ---- oath ----
    show('oath'); st = pg.evaluate('CONTENT.starters.map(s=>s.id)'); bon = pg.evaluate('MOCK.bonusIds')
    check('oath first'+W, foc() == 's0')
    inp('right'); check('oath right'+W, foc() == 's1')
    inp('use'); check('oath step2'+W, pg.evaluate("!!document.querySelector('[data-f=b0]')") and foc() == 'b0')
    inp('dodge'); check('oath back to step1 keeps starter'+W, foc() == 's1' and log() == [], f'{foc()} {log()}')
    inp('right', 'use', 'right'); check('oath b1'+W, foc() == 'b1')
    inp('flask'); check('oath confirm'+W, log() == ['onConfirm ' + json.dumps({'starterId': st[2], 'bonusId': bon[1]}, separators=(',', ':'))], str(log()))
    wait(); show('oath'); inp('use')
    # reach the skip button with arrows
    for _ in range(6):
        if foc() == 'skip': break
        inp('down' if not foc().startswith(('back', 'skip')) else 'right')
    check('oath reach skip'+W, foc() == 'skip', foc())
    inp('go'); check('oath skip->bonus null'+W, log() == ['onConfirm ' + json.dumps({'starterId': st[0], 'bonusId': None}, separators=(',', ':'))], str(log()))
    wait(); show('oath'); r = inp('dodge'); check('oath step1 dodge->onBack'+W, log() == ['onBack'], str(log()))
    wait()

    # ---- map + deck viewer ----
    show('map'); check('map first=current'+W, foc() == 'n2')
    inp('up'); check('map up->locked n3'+W, foc() == 'n3')
    inp('use'); check('map locked no enter'+W, log() == [], str(log()))
    inp('down', 'go'); check('map go->onEnter(2)'+W, log() == ['onEnter 2'], str(log()))
    wait(); show('map')
    r = inp('pause'); check('map pause unhandled'+W, r == [False])
    r = inp('dodge'); check('map dodge unhandled'+W, r == [False])
    # walk to the Deck button
    for _ in range(8):
        if foc() == 'deck': break
        inp('right' if foc().startswith('n') else 'down')
    check('map reach deck'+W, foc() == 'deck', foc())
    inp('use'); check('deck modal open'+W, pg.evaluate("!!document.querySelector('.ui-modal')") and foc() == 'dk0', foc())
    inp('right'); check('deck modal nav'+W, foc() == 'dk1', foc())
    check('deck focus trapped'+W, pg.evaluate("[...document.querySelectorAll('.ui-cur')].every(e=>e.closest('.ui-modal'))"))
    r = inp('pause'); check('deck modal pause closes'+W, r == [True] and not pg.evaluate("!!document.querySelector('.ui-modal')") and foc() == 'deck', foc())
    inp('use'); inp('dodge'); check('deck modal dodge closes'+W, not pg.evaluate("!!document.querySelector('.ui-modal')"))
    check('map no callbacks from deck'+W, log() == [], str(log()))
    # relic tooltip on focus
    show('map'); ok = False
    for _ in range(8):
        if (foc() or '').startswith('rel'): ok = True; break
        inp('right' if foc().startswith('n') else 'up')
    check('map reach relic'+W, ok, foc())
    check('relic tooltip shown'+W, pg.evaluate("!document.querySelector('.ui-tip').hidden && document.querySelector('.ui-tip').textContent.length>3"))
    tb = pg.evaluate("(()=>{const t=document.querySelector('.ui-tip').getBoundingClientRect(),f=document.getElementById('fig').getBoundingClientRect();return t.left>=f.left-1&&t.right<=f.right+1&&t.top>=f.top-1&&t.bottom<=f.bottom+1})()")
    check('relic tooltip inside stage'+W, tb)

    # ---- reward ----
    show('reward'); rc = pg.evaluate('MOCK.rewardCards'); rel = pg.evaluate('MOCK.relic')
    inp('use'); check('reward card'+W, log() == ['onPick ' + json.dumps({'type': 'card', 'id': rc[0]}, separators=(',', ':'))], str(log()))
    wait(); show('reward'); inp('right', 'right', 'right'); check('reward relic focus'+W, foc() == 'relic', foc())
    inp('go'); check('reward relic'+W, log() == ['onPick ' + json.dumps({'type': 'relic', 'id': rel}, separators=(',', ':'))], str(log()))
    wait(); show('reward'); r = inp('dodge'); check('reward dodge->focus skip'+W, foc() == 'skip' and log() == [] and r == [True])
    inp('use'); check('reward skip->null'+W, log() == ['onPick null'], str(log()))
    wait(); show('reward'); r = inp('pause'); check('reward pause unhandled'+W, r == [False])

    # ---- event ----
    show('event')
    dis = pg.evaluate("[...document.querySelectorAll('.ui-choice')].map(e=>e.getAttribute('aria-disabled')==='true')")
    first = dis.index(False)
    check('event first enabled'+W, foc() == f'c{first}', foc())
    check('event shows why'+W, (not any(dis)) or pg.evaluate("!!document.querySelector('.ui-choice.is-off .ui-why')"))
    if any(dis):
        k = dis.index(True); show('event')
        while foc() != f'c{k}': inp('up' if int(foc()[1:]) > k else 'down')
        inp('use'); check('event disabled no choose'+W, log() == [], str(log()))
    show('event'); inp('go'); check('event choose'+W, log() == [f'onChoose {first}'], str(log()))
    wait(); show('event'); r = inp('dodge'); check('event dodge unhandled'+W, r == [False])
    show('event')
    for _ in range(5): inp('up')
    check('event up reaches body'+W, foc() == 'body', foc())
    can = pg.evaluate("(()=>{const b=document.querySelector('.ui-evbody');return b.scrollHeight>b.clientHeight})()")
    if can:
        inp('down'); check('event body scrolls'+W, pg.evaluate("document.querySelector('.ui-evbody').scrollTop") > 0)
    show('eventResult'); check('eventResult focus'+W, foc() == 'go')
    inp('use'); check('eventResult continue'+W, log() == ['onContinue'], str(log()))
    wait()

    # ---- cardPick ----
    show('cardPick')
    okIdx = pg.evaluate("MOCK.run.deck.findIndex(e=>!e.endsWith('+')&&(CONTENT.cards[e]||{}).rarity!=='curse')")
    check('cardPick first ok'+W, foc() == f'k{okIdx}', foc())
    check('cardPick preview before/after'+W, pg.evaluate("document.querySelectorAll('[data-ba] .ui-card').length") == 2)
    check('cardPick after is upgraded'+W, pg.evaluate("!!document.querySelector('[data-ba] .ui-bac:last-child .ui-card.is-up')"))
    check('cardPick filtered not focusable'+W, pg.evaluate("[...document.querySelectorAll('.ui-grid .ui-cbtn.is-off')].every(e=>!e.dataset.f)"))
    inp('right'); k2 = foc(); inp('use'); check('cardPick pick'+W, log() == [f'onPick {int(k2[1:])}'], f'{k2} {log()}')
    wait(); show('cardPick'); r = inp('dodge'); check('cardPick dodge cancels'+W, log() == ['onPick null'] and r == [True], str(log()))
    wait(); show('cardPick'); inp('pause'); check('cardPick pause cancels'+W, log() == ['onPick null'], str(log()))
    wait(); show('cardPickRemove'); r = inp('dodge', 'pause'); check('cardPickRemove not cancellable'+W, log() == [] and r == [False, False], str(log()))
    inp('down', 'right', 'go'); k3 = foc()
    check('cardPickRemove pick'+W, log() == [f'onPick {int(k3[1:])}'], f'{k3} {log()}')
    wait()

    # ---- summary ----
    show('summary'); check('summary focus continue'+W, foc() == 'done')
    inp('up'); check('summary up->panel'+W, foc() in ('side', 'road'), foc())
    inp('left'); check('summary left->road'+W, foc() == 'road', foc())
    canS = pg.evaluate("(()=>{const b=document.querySelector('[data-scroll=road]');return b.scrollHeight>b.clientHeight})()")
    if canS:
        inp('down'); check('summary road scrolls'+W, pg.evaluate("document.querySelector('[data-scroll=road]').scrollTop") > 0)
    show('summary'); inp('go'); check('summary done'+W, log() == ['onDone'], str(log()))
    wait()

    # ---- mouse ----
    show('menu'); pg.locator('#screen [data-f=lab]').click()
    check('mouse click menu'+W, log() == ['onLab'], str(log()))
    wait(); show('reward'); pg.locator('#screen [data-f=c2]').hover()
    check('mouse hover moves focus'+W, foc() == 'c2', foc())
    pg.locator('#screen [data-f=c2]').click(); check('mouse click reward'+W, log()[-1:] == ['onPick ' + json.dumps({'type': 'card', 'id': rc[2]}, separators=(',', ':'))], str(log()))
    wait(); show('map'); pg.locator('#screen [data-f=deck]').click(); check('mouse open deck'+W, pg.evaluate("!!document.querySelector('.ui-modal')"))
    pg.mouse.click(*[v for v in pg.evaluate("(()=>{const r=document.querySelector('.ui-modal').getBoundingClientRect();return [r.left+3,r.top+3]})()")])
    check('mouse backdrop closes deck'+W, not pg.evaluate("!!document.querySelector('.ui-modal')"))
    show('history'); pg.locator('#screen [data-f=r1]').click(); check('mouse expand history'+W, pg.evaluate("document.querySelectorAll('.ui-hlog').length") == 1)
    # keyboard-generated click (Enter on a DOM-focused button) must not double-fire
    show('menu'); pg.evaluate("document.querySelector('[data-f=new]').focus()"); check('dom focus syncs'+W, foc() == 'new')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(50)
    check('enter on focused button fires once'+W, log() == ['onNewRun'], str(log()))
    wait()

with sync_playwright() as p:
    b = p.chromium.launch()
    for touch in (False, True):
        ctx = b.new_context(viewport={'width': 1400, 'height': 900}, has_touch=touch)
        pg = ctx.new_page()
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.goto(URL); pg.wait_for_function('window.READY===true')
        if not touch:
            for w in (960, 400): run(pg, w)
        else:
            def show(s): pg.evaluate(f"LOG.length=0; document.getElementById('fig').style.width='400px'; SHOW['{s}']()")
            show('reward'); pg.locator('#screen [data-f=c1]').tap(); pg.wait_for_timeout(50)
            lg = pg.evaluate('LOG'); check('touch tap reward', any(l.startswith('onPick') for l in lg), str(lg))
            pg.wait_for_timeout(380); show('event'); pg.locator('#screen .ui-choice:not(.is-off)').last.tap(); pg.wait_for_timeout(50)
            lg = pg.evaluate('LOG'); check('touch tap event', any(l.startswith('onChoose') for l in lg), str(lg))
            pg.wait_for_timeout(380); show('map'); pg.locator('#screen [data-f=enter]').tap(); pg.wait_for_timeout(50)
            lg = pg.evaluate('LOG'); check('touch tap map enter', any(l.startswith('onEnter') for l in lg), str(lg))
        ctx.close()
    b.close()
srv.shutdown()
print(f'passed {passes}, failed {len(fails)}')
for f in fails: print('  FAIL', f)
print('console/page errors:', errors or 'none')
sys.exit(1 if fails or errors else 0)
