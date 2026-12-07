import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Mouse-only and gamepad-only runs through every screen. Fights shortened with E.hp=1 (stated). Events forced via one-shot Math.random stub
(no Math.random calls happen while a screen is open, the render loop is idle)."""
import sys, json
sys.path.insert(0, ROOT_+'/tools/review')
from common import *

def stub_event(pg, ev):
    pg.evaluate("""(id)=>{const ids=Object.values(CONTENT.events).map(e=>e.id);const k=ids.indexOf(id);
      const r=Math.random;Math.random=()=>{Math.random=r;return (k+.5)/ids.length}}""", ev)

def step(log, c, what):
    s = f"{what}: screen={c.cur()} focus={c.focused()} inScreen={c.in_screen()}"
    log.append(s); print(s)

with sync_playwright() as p:
    # ---------------- MOUSE ----------------
    c = Ctx(p); pg = c.pg; L = []
    c.click('[data-f=new]'); step(L, c, 'click New Run')
    c.click('[data-f=s1]'); step(L, c, 'click Pyre')
    c.click('[data-f=back]'); step(L, c, 'click Back (step2->1)')
    c.click('[data-f=s1]'); c.click('[data-f=b1]'); step(L, c, 'click bonus 2')
    c.click('[data-f=deck]'); step(L, c, 'click Deck')
    pg.mouse.click(5, 5); pg.wait_for_timeout(300)
    pg.locator('#fig').click(position={'x': 10, 'y': 10}); pg.wait_for_timeout(300); step(L, c, 'click outside modal')
    c.click('[data-f=enter]'); c.wait_fight(); step(L, c, 'click Enter -> fight')
    pg.click('#dhand .pc[data-i="0"]'); pg.click('#dhand .pc[data-i="1"]'); pg.wait_for_timeout(100)
    picked = pg.evaluate("Engine.debug().draft.sel.length"); pg.click('#draftGo'); pg.wait_for_timeout(300)
    L.append(f'draft mouse picks={picked} draftOpen={c.lab()["draft"]} hand={c.lab()["hand"]}')
    pg.evaluate("(()=>{const d=Engine.debug();d.E.c=3;d.E.x=3;d.E.r=d.P.r;d.E.y=d.P.r;d.P.c=2;d.P.x=2;d.E.moveCd=99999})()")
    eh0 = pg.evaluate("Engine.debug().E.hp")
    pg.click('#hand .slot[data-i="1"]'); pg.wait_for_timeout(200); sel = pg.evaluate("document.querySelector('#hand .slot.sel').dataset.i")
    pg.click('#hand .slot[data-i="1"]'); pg.wait_for_timeout(700)
    L.append(f'hand click: first click selects slot {sel}; second click plays -> enemy hp {eh0}->{pg.evaluate("Engine.debug().E.hp")}')
    pg.click('#pauseBtn'); pg.wait_for_timeout(200); pz = pg.evaluate("!document.getElementById('pause').hidden")
    pg.click('#resume'); pg.wait_for_timeout(200); L.append(f'pause button -> paused={pz}; resume -> paused={pg.evaluate("!document.getElementById(\'pause\').hidden")}')
    c.cheat_win(); c.wait_screen('reward'); step(L, c, 'won')
    c.click('[data-f=c1]'); step(L, c, 'click reward card 2')
    stub_event(pg, 'ash_scribe'); c.click('[data-f=enter]'); step(L, c, 'click Enter -> event')
    c.click('[data-f=c0]'); step(L, c, 'click choice 1 (duplicate)')
    c.click('[data-f=k3]'); step(L, c, 'click card 4 in pick')
    c.click('[data-f=go]'); step(L, c, 'click Continue')
    c.click('[data-f=enter]'); c.wait_fight(); pg.click('#draftGo'); pg.wait_for_timeout(200)
    c.cheat_win(); c.wait_screen('summary'); step(L, c, 'boss won')
    c.click('[data-f=done]'); step(L, c, 'click Continue on summary')
    c.click('[data-f=hist]'); c.click('[data-f=r0]'); step(L, c, 'click History, expand row')
    c.click('[data-f=back]'); step(L, c, 'click Back')
    c.click('[data-f=lab]'); step(L, c, 'click Testing Grounds')
    pg.click('#draftGo'); pg.wait_for_timeout(200)
    pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
    L.append('lab pause buttons: ' + pg.evaluate("[...document.querySelectorAll('#pause button')].filter(b=>!b.hidden).map(b=>b.textContent).join(', ')"))
    pg.click('#quit'); pg.wait_for_timeout(400); step(L, c, 'click Main menu')
    mouse_errs = list(c.errs); c.close()

    # ---------------- KEYBOARD: lab exit + pause via keyboard only ----------------
    c = Ctx(p); pg = c.pg
    c.key('ArrowDown', 2, w=150); c.key('Space'); c.wait_fight(); c.key('Enter', w=300)
    c.key('Escape', w=200)
    # try Enter / Space / arrows on pause (no DOM focus handling)
    for k in ['ArrowRight', 'ArrowDown', 'Enter']: c.key(k, w=200)
    L.append(f"KB lab: after Esc + arrows + Enter: paused={pg.evaluate('!document.getElementById(\"pause\").hidden')} screen={c.cur()}")
    # Tab to the button then Space
    for i in range(6):
        pg.keyboard.press('Tab'); pg.wait_for_timeout(80)
        if pg.evaluate("document.activeElement&&document.activeElement.id")=='quit': break
    ae = pg.evaluate("document.activeElement&&(document.activeElement.id||document.activeElement.tagName)")
    pg.keyboard.press('Enter'); pg.wait_for_timeout(300); r1 = c.cur()
    pg.keyboard.press('Space'); pg.wait_for_timeout(300); r2 = c.cur()
    L.append(f"KB lab: Tab reached {ae}; Enter on it -> screen={r1}; Space on it -> screen={r2}")
    c.close()

    # ---------------- GAMEPAD ----------------
    c = Ctx(p, pad=True); pg = c.pg
    c.pad('down', w=200); c.pad('up', w=200); step(L, c, 'pad dpad down/up on menu')
    c.pad('A'); step(L, c, 'pad A New Run'); L.append('oath step: ' + pg.evaluate("document.querySelector('.ui-steps .is-on').textContent"))
    c.pad('right', w=200); c.pad('A'); step(L, c, 'pad right + A (Pyre)'); L.append('oath step: ' + pg.evaluate("document.querySelector('.ui-steps .is-on').textContent"))
    c.pad('B'); step(L, c, 'pad B (back to step 1)'); L.append('oath step: ' + pg.evaluate("document.querySelector('.ui-steps .is-on').textContent"))
    c.pad('A'); c.pad('A'); step(L, c, 'pad A, A (starter, bonus)')
    L.append('dev attr=' + pg.evaluate("document.body.dataset.dev") + ' hints shown: ' + pg.evaluate("[...document.querySelectorAll('.ui-hints p')].filter(p=>getComputedStyle(p).display!=='none').map(p=>p.innerText).join(' | ')"))
    c.shot('1280_pad_map')
    c.pad('down', w=200); step(L, c, 'pad down on map')
    c.pad('right', w=200); step(L, c, 'pad right on map')
    # get to the Deck button
    for _ in range(4):
        if c.focused() == 'deck': break
        c.pad('down', w=150)
    c.pad('A'); L.append(f'pad A on {c.focused()} -> modal={pg.evaluate("!!document.querySelector(\'.ui-modal\')")}')
    c.pad('B'); L.append(f'pad B -> modal={pg.evaluate("!!document.querySelector(\'.ui-modal\')")} focus={c.focused()}')
    c.pad('down', w=150); c.pad('A'); c.wait_fight(); step(L, c, 'pad A Enter -> fight')
    c.pad('A', w=150); c.pad('right', w=150); c.pad('A', w=150)
    L.append(f'draft pad picks={pg.evaluate("Engine.debug().draft.sel.length")}')
    c.pad('Menu', w=300); L.append(f'pad Menu in draft -> draftOpen={c.lab()["draft"]} hand={c.lab()["hand"]}')
    pg.evaluate("(()=>{const d=Engine.debug();d.E.c=3;d.E.x=3;d.E.r=d.P.r;d.E.y=d.P.r;d.P.c=2;d.P.x=2;d.E.moveCd=99999})()")
    eh0 = pg.evaluate("Engine.debug().E.hp"); c.pad('X', w=500); L.append(f'pad X uses card -> enemy hp {eh0}->{pg.evaluate("Engine.debug().E.hp")}')
    c.pad('RB', w=150); L.append(f'pad RB cycles; LT parry -> pst={pg.evaluate("(__padSet(6,true),Engine.debug().P.pst)")}'); pg.wait_for_timeout(80); pg.evaluate("__padSet(6,false)"); pg.wait_for_timeout(400)
    c.pad('left', w=200); L.append(f'pad dpad left -> P.c={pg.evaluate("Engine.debug().P.c")}')
    c.pad('Menu', w=300); pz = pg.evaluate("!document.getElementById('pause').hidden")
    for b in ['down', 'right', 'B']: c.pad(b, w=200)
    L.append(f'pad Menu -> paused={pz}; dpad/B on pause -> paused={pg.evaluate("!document.getElementById(\'pause\').hidden")} (no way to focus Abandon)')
    c.pad('A', w=300); L.append(f'pad A -> paused={pg.evaluate("!document.getElementById(\'pause\').hidden")}')
    # hold A = focus (after bout ready) : wait 8.2 s
    pg.wait_for_timeout(8300); pg.evaluate("__padSet(0,true)"); pg.wait_for_timeout(1400); fo = c.lab()['draft']; pg.evaluate("__padSet(0,false)"); pg.wait_for_timeout(200)
    L.append(f'pad hold A after 8 s -> draft opened={fo}')
    c.pad('Menu', w=300)
    c.cheat_win(); c.wait_screen('reward'); step(L, c, 'won')
    c.pad('B', w=200); step(L, c, 'pad B on reward (focus skip?)'); c.pad('A'); step(L, c, 'pad A on skip')
    stub_event(pg, 'ember_keeper'); c.pad('A'); step(L, c, 'pad A -> event')
    c.pad('A'); step(L, c, 'pad A choice 1 (upgrade x2)')
    c.pad('right', w=150); c.pad('A'); step(L, c, 'pad right + A (first upgrade)')
    c.pad('A'); step(L, c, 'pad A (second upgrade)')
    c.pad('A'); step(L, c, 'pad A continue')
    L.append('deck upgrades: ' + str([e for e in c.run()['deck'] if e.endswith('+')]))
    c.pad('A'); c.wait_fight(); c.pad('Menu', w=200); c.cheat_win(); c.wait_screen('summary'); step(L, c, 'boss won')
    c.pad('down', w=150); c.pad('up', w=150); c.pad('A'); step(L, c, 'pad A on summary')
    c.pad('down', w=150); c.pad('A'); step(L, c, 'pad down + A -> history'); c.pad('A'); c.shot('1280_pad_history'); c.pad('B'); step(L, c, 'pad B back')
    c.pad('down', w=150); c.pad('down', w=150); c.pad('A'); c.wait_fight(); step(L, c, 'pad -> Testing Grounds')
    c.pad('Menu', w=200); c.pad('Menu', w=200)
    for b in ['down', 'right', 'A', 'B', 'View']: c.pad(b, w=200)
    step(L, c, 'pad in Testing Grounds pause: tried dpad/A/B/View')
    pad_errs = list(c.errs); c.close()
    print('\n'.join(L))
    dump('t6_input', L)
    print('ERRS mouse', mouse_errs, 'pad', pad_errs)
