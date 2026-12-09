"""Load the HD-2D build in headless Chromium: report console errors, test Battle Network movement and a few fight
rules through the real page, and save screenshots to qa/ (git-ignored). The pure rules have their own test:
node tools/hd2d/test_rules.mjs (this script runs it first).

usage: python3 tools/hd2d/check.py [--port 8790]
Exit code 1 on any console error or failed check."""
import functools, http.server, json, os, subprocess, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PORT = int(sys.argv[sys.argv.index('--port') + 1]) if '--port' in sys.argv else 8790
QA = os.path.join(ROOT, 'qa'); os.makedirs(QA, exist_ok=True)

rules = subprocess.run(['node', os.path.join(ROOT, 'tools/hd2d/test_rules.mjs')], capture_output=True, text=True)
print('rules:', rules.stdout.strip().splitlines()[-1] if rules.stdout.strip() else rules.stderr.strip()[-300:])
fair = subprocess.run(['node', os.path.join(ROOT, 'tools/hd2d/fairness.mjs')], capture_output=True, text=True)
print('fairness:', fair.stdout.strip().splitlines()[-1] if fair.stdout.strip() else fair.stderr.strip()[-300:])
fails = ([] if rules.returncode == 0 else ['rule tests failed']) + ([] if fair.returncode == 0 else ['fairness check failed'])

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()

errs = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1280, 'height': 980})
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    # movement tests run with the enemy holding still and no TURN banner
    pg.add_init_script("localStorage.setItem('ashenHD.tuning.v1', JSON.stringify({enemyAtk:0, enemyMove:0, turnBanner:0}))")
    pg.goto(f'http://127.0.0.1:{PORT}/hd2d/index.html')
    pg.wait_for_function('window.__hd && window.__hd.fight', timeout=20000)
    pg.wait_for_timeout(1500)
    shot = lambda n: pg.locator('main').screenshot(path=f'{QA}/hd2d_{n}.png')
    ev = lambda js: pg.evaluate(js)
    if not ev('__hd.fight.draft.open'): fails.append('the fight should open on the draft')
    shot('draft')
    pg.keyboard.press('Space'); pg.wait_for_timeout(100); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    if ev('__hd.fight.draft.open'): fails.append('the draft did not close')
    if ev('__hd.fight.hand.filter(Boolean).length') != 1: fails.append('picking one card should put it in the hand')
    pos = lambda: ev('[__hd.fight.mover.c, __hd.fight.mover.r]')
    if pos() != [1, 1]: fails.append(f'start tile {pos()}')
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(400)
    if pos() != [2, 1]: fails.append(f'tap right -> {pos()}, want [2,1]')
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(400)
    if pos() != [2, 1]: fails.append(f'bump at the edge of her side -> {pos()}')
    pg.keyboard.down('ArrowLeft'); pg.wait_for_timeout(20); pg.keyboard.up('ArrowLeft')
    pg.wait_for_timeout(40); pg.keyboard.press('ArrowUp'); pg.wait_for_timeout(500)
    if pos() != [1, 1]: fails.append(f'a tap during a step was buffered: {pos()}, want [1,1]')
    pg.keyboard.down('ArrowLeft'); pg.wait_for_timeout(330); pg.keyboard.up('ArrowLeft'); pg.wait_for_timeout(400)
    if pos() != [0, 1]: fails.append(f'held left -> {pos()}, want [0,1]')
    pg.keyboard.down('ArrowDown'); pg.wait_for_timeout(500); pg.keyboard.up('ArrowDown'); pg.wait_for_timeout(300)
    if pos() != [0, 2]: fails.append(f'held down -> {pos()}, want [0,2] (stops at the edge)')
    # a card hit: Kit in front of the enemy with a Cleave in slot 1
    ev("""(() => { const f = __hd.fight; f.mover.place(2, 1); Object.assign(f.E, { c: 3, x: 3, r: 1, y: 1, mt: 1 });
      f.hand[0] = { uid: 9001, id: 'cleave', up: false, rank: 7, suit: 's', wild: false }; })()""")
    hp0 = ev('__hd.fight.E.hp'); pg.keyboard.press('Digit1'); pg.wait_for_timeout(500)
    hp1 = ev('__hd.fight.E.hp')
    if not hp1 < hp0: fails.append(f'a Cleave in front of the enemy should hit: {hp0} -> {hp1}')
    shot('fight')
    # a telegraph: let the enemy attack once and catch the warning on the panels
    ev("(() => { const f = __hd.fight; __hd.T.enemyAtk = 1; f.E.atkCd = 0; })()")
    try: pg.wait_for_function('__hd.fight.warns.length > 0', timeout=6000)
    except Exception:
        fails.append('no telegraph: ' + json.dumps(ev("(() => { const f = __hd.fight; return { atk: __hd.T.enemyAtk, atkCd: f.E.atkCd, gt: f.gt, over: f.over, draft: f.draft.open, intro: f.intro, stop: f.stop, swing: f.E.swing, charge: f.E.charge, hp: f.E.hp }; })()")))
    pg.wait_for_timeout(250); shot('telegraph')
    pg.wait_for_timeout(900); ev('__hd.T.enemyAtk = 0')
    # every other system once, through the page
    ev('__hd.T.enemyAtk = 0; __hd.T.boutMs = 1000')
    setup = lambda js: ev("(() => { const f = __hd.fight; " + js + " })()")
    give = lambda slot, cid: setup(f"f.hand[{slot}] = {{ uid: {9100 + slot}, id: '{cid}', up: false, rank: 5, suit: 'h', wild: false }};")
    # dodge: invulnerable for a moment
    pg.keyboard.press('KeyL'); pg.wait_for_timeout(60)
    if not ev('__hd.fight.dodging'): fails.append('L should start a dodge')
    pg.wait_for_timeout(700)
    # flask: a tap drinks and heals
    setup('f.P.hp = 100;'); pg.keyboard.press('KeyF'); pg.wait_for_timeout(1300)
    if not ev('__hd.fight.P.hp') > 100: fails.append(f"a flask should heal: hp {ev('__hd.fight.P.hp')}")
    if ev('__hd.fight.FL.n') != 2: fails.append(f"a flask charge should be used: {ev('__hd.fight.FL.n')} left")
    # beam: Ember Bolt along the row hits wherever the enemy stands in it
    setup("f.mover.place(0, 1); Object.assign(f.E, { c: 5, x: 5, r: 1, y: 1 });"); give(0, 'ember_bolt')
    hp0 = ev('__hd.fight.E.hp'); pg.keyboard.press('Digit1'); pg.wait_for_timeout(500)
    if not ev('__hd.fight.E.hp') < hp0: fails.append('Ember Bolt should hit along the row')
    # lob: Fire Pot lands 3 ahead after a delay
    setup("f.mover.place(1, 0); Object.assign(f.E, { c: 4, x: 4, r: 0, y: 0 });"); give(0, 'fire_pot')
    hp0 = ev('__hd.fight.E.hp'); pg.keyboard.press('Digit1'); pg.wait_for_timeout(250); shot('lob')
    pg.wait_for_timeout(600)
    if not ev('__hd.fight.E.hp') < hp0: fails.append('Fire Pot should land on the enemy 3 tiles ahead')
    # blink strike: guard + a kick card in the enemy's row teleports Kit in front of it
    setup("f.mover.place(0, 2); Object.assign(f.E, { c: 4, x: 4, r: 2, y: 2 });"); give(0, 'cleave'); pg.wait_for_timeout(300)
    pg.keyboard.down('KeyK'); pg.wait_for_timeout(60); pg.keyboard.press('Digit1'); pg.wait_for_timeout(120)
    at = ev('__hd.fight.mover.c'); pg.keyboard.up('KeyK'); pg.wait_for_timeout(500)
    if at != 3: fails.append(f'blink strike should put Kit in front of the enemy (column 3), she was at {at}')
    if ev('__hd.fight.mover.c') != 0: fails.append('after a blink strike Kit should blink home')
    # Focus: hold the flask button once the bout is old enough, and the draft opens
    pg.wait_for_timeout(1100); pg.keyboard.down('KeyF'); pg.wait_for_timeout(1400); pg.keyboard.up('KeyF'); pg.wait_for_timeout(100)
    if not ev('__hd.fight.draft.open'): fails.append('holding F after the bout timer should open the draft')
    # fusion: two Cleaves combine into Twin Cleave
    setup("f.draft.hand[0] = { uid: 9201, id: 'cleave', up: false, rank: 4, suit: 's' }; f.draft.hand[1] = { uid: 9202, id: 'cleave', up: true, rank: 9, suit: 'd' }; f.draft.sel = []; f.draft.cur = 0;")
    pg.keyboard.press('KeyC'); pg.keyboard.press('ArrowRight'); pg.keyboard.press('KeyC'); pg.wait_for_timeout(100)
    fused = ev('__hd.fight.draft.hand[0] && __hd.fight.draft.hand[0].id + (__hd.fight.draft.hand[0].up ? "+" : "")')
    if fused != 'twin_cleave+': fails.append(f'Cleave + Cleave+ should fuse into Twin Cleave+: got {fused}')
    shot('fused')
    pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    # posture break: a Shield Bash (+30 posture) on an enemy at 90 posture breaks it; broken foes take double
    setup("f.mover.place(2, 1); Object.assign(f.E, { c: 3, x: 3, r: 1, y: 1, post: 90, hp: f.E.max });"); give(0, 'shield_bash'); pg.wait_for_timeout(100)
    pg.keyboard.press('Digit1'); pg.wait_for_timeout(400)
    if not ev('__hd.fight.E.broken > 0'): fails.append(f"Shield Bash at 90 posture should break the enemy (posture {ev('__hd.fight.E.post')})")
    shot('broken')
    give(0, 'cleave'); hp0 = ev('__hd.fight.E.hp'); pg.keyboard.press('Digit1'); pg.wait_for_timeout(400)
    dealt = hp0 - ev('__hd.fight.E.hp')
    if dealt < 150: fails.append(f'a Cleave on a broken enemy should deal double (about 186), dealt {dealt}')
    # KO and restart
    ev('__hd.fight.devEnd(true)'); pg.wait_for_timeout(400)
    if not (ev('__hd.fight.over') or {}).get('won'): fails.append('N / devEnd should win the fight')
    old = ev('__hd.fight.E.def.name'); pg.wait_for_timeout(3000)
    if ev('__hd.fight.over') or not ev('__hd.fight.draft.open'): fails.append('after a win the sandbox should restart on a new draft')
    # every enemy: a few seconds of its attacks with Kit standing still, no errors, and it should telegraph
    ev('__hd.T.boutMs = 8000')
    for fid in ['conscript', 'gravepicker', 'keybearer', 'sapper', 'lancer', 'captain', 'revenant']:
        ev(f"__hd.setFoe('{fid}')"); pg.wait_for_timeout(300)
        pg.keyboard.press('Space'); pg.wait_for_timeout(60); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
        ev("(() => { const f = __hd.fight; __hd.T.enemyAtk = 1; __hd.T.enemyMove = 1; f.P.hp = f.P.max = 9999; f.E.atkCd = 0; })()")
        seen = 0
        for _ in range(12):
            pg.wait_for_timeout(250); seen = max(seen, ev('__hd.fight.warns.length'))
        if fid in ('captain', 'revenant'): shot(fid)
        if not seen: fails.append(f'{fid} never telegraphed an attack')
        if ev('__hd.fight.E.def.id') != fid: fails.append(f'the picker did not switch to {fid}')
    ev('__hd.T.enemyAtk = 0; __hd.T.enemyMove = 0'); ev("__hd.setFoe('conscript')")
    pg.set_viewport_size({'width': 720, 'height': 1000}); pg.wait_for_timeout(900)
    pg.screenshot(path=f'{QA}/hd2d_narrow.png', full_page=True)
    b.close()
srv.shutdown()
print('movement:', 'ok' if not [f for f in fails if 'tap' in f or 'held' in f or 'tile' in f or 'bump' in f] else 'FAILED')
print('checks:', 'ok' if not fails else fails)
print('ERRORS', errs)
sys.exit(1 if errs or fails else 0)
