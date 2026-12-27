import functools, http.server, json, os, re, subprocess, sys, threading
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(sys.argv[sys.argv.index('--port') + 1]) if '--port' in sys.argv else 8790
QA = os.path.join(ROOT, 'qa'); os.makedirs(QA, exist_ok=True)

PART_B = '--part-b' in sys.argv
PART_C = '--part-c' in sys.argv
BASE = sys.argv[sys.argv.index('--base') + 1] if '--base' in sys.argv else 'origin/main'
if not (PART_B or PART_C):
    TESTS = [('content', 'validate', 'content check failed (node tools/validate.mjs)'), ('rules', 'test_rules', 'rule tests failed'), ('fairness', 'fairness', 'fairness check failed'),
             ('playtest', 'test_pt', 'playtest card checks failed (node tools/test_pt.mjs)'), ('bosses', 'test_bosses', 'boss checks failed (node tools/test_bosses.mjs)'), ('run rules', 'test_run', 'run rule tests failed'),
             ('minigames', 'test_minigames', 'minigame checks failed (node tools/test_minigames.mjs)')]
    procs = [(label, msg, subprocess.Popen(['node', os.path.join(ROOT, f'tools/{f}.mjs')], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)) for label, f, msg in TESTS]
    fails = []
    for label, msg, pr in procs:
        out, err = pr.communicate()
        print(label + ':', out.strip().splitlines()[-1] if out.strip() else err.strip()[-300:])
        if pr.returncode != 0: fails.append(msg)

    NUMS_ONLY = re.compile(r'^(content/(cards|enemies|relics|acts|encounters|events)\.js|src/tuning\.js)$')
    NO_UI = re.compile(r'(\.md$|^notes/|^qa/|^tools/(balance_[a-z_]+|test_[a-z_]+|fairness|validate)\.mjs$)')
    def git(*a): return subprocess.run(['git', '-C', ROOT, *a], capture_output=True, text=True).stdout
    def numbers_only(f):
        d = [l for l in git('diff', '-U0', BASE, '--', f).splitlines() if l[:1] in '+-' and not l.startswith(('+++', '---'))]
        norm = lambda ls: sorted(re.sub(r'-?\d+(\.\d+)?', '#', l[1:]) for l in ls)
        return norm([l for l in d if l[0] == '-']) == norm([l for l in d if l[0] == '+'])
    def browser_needed():
        if '--full' in sys.argv: return 'asked for (--full)'
        changed = set(git('diff', '--name-only', BASE).split()) | set(git('ls-files', '--others', '--exclude-standard').split())
        if not changed: return f'no changes against {BASE}'
        for f in sorted(changed):
            if NO_UI.search(f): continue
            if NUMS_ONLY.match(f) and numbers_only(f): continue
            return f'{f} changed'
        return None
    why = browser_needed()
    if why is None:
        print('browser: skipped, only numbers, docs, notes or test tools changed (run with --full to force)')
        print('movement:', 'ok (headless only)' if not fails else 'FAILED')
        print('checks:', 'ok' if not fails else fails)
        print('ERRORS []')
        sys.exit(0 if not fails else 1)
    print('browser:', why)
else:
    fails = []


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()

def snap(page, path, sel=None, **kw):
    page.evaluate('__hd.noDraw = false')
    page.evaluate('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))')
    (page.locator(sel) if sel else page).screenshot(path=path, **kw)
    page.evaluate('__hd.noDraw = true')

errs = []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    if PART_B:
        ip = b.new_page(viewport={'width': 1280, 'height': 900})
        ip.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); ip.on('pageerror', lambda e: errs.append(str(e)))
        ip.add_init_script("localStorage.clear()")
        ip.goto(f'http://127.0.0.1:{PORT}/index.html')
        ip.wait_for_function('window.__hd && window.__hd.intro && __hd.intro.active', timeout=60000, polling=100)
        iev = lambda js: ip.evaluate(js)
        iev('__hd.noDraw = true')
        cls = lambda: iev("document.querySelector('.scr .menu').className")
        if iev('__hd.night.lit') != 0 or 'ph-title' in cls(): fails.append(f"the opening should start dark: {iev('__hd.night.lit')} lit, {cls()}")
        ip.wait_for_function('__hd.night.lit >= 1', timeout=30000, polling=100)
        if 'ph-title' in cls(): fails.append('the title should wait for the sconces')
        ip.wait_for_function('__hd.night.lit >= 3', timeout=30000, polling=100)
        if iev('__hd.music.want'): fails.append("the menu's song should wait for the title's snap")
        ip.wait_for_function("document.querySelector('.scr .menu').classList.contains('ph-title')", timeout=30000, polling=100)
        if 'ph-lock' in cls() or iev('__hd.fire.lvl') != 0: fails.append('the title should show blurred before it catches fire')
        ip.wait_for_function("document.querySelector('.scr .menu').classList.contains('ph-lock')", timeout=30000, polling=100)
        if iev('__hd.fire.lvl') != 1: fails.append('the title should catch fire when it snaps sharp')
        if iev('__hd.music.want') != 'menu': fails.append("the menu's song should start on the snap")
        if 'ph-ready' not in cls() or iev("getComputedStyle(document.querySelector('.scr .menu nav')).opacity") != '1': fails.append(f'the menu items should snap in with the title: {cls()}')
        ip.wait_for_function('!__hd.intro.active', timeout=30000, polling=100)
        if 'ph-ready' not in cls() or iev("getComputedStyle(document.querySelector('.scr .menu nav')).opacity") != '1': fails.append(f'the menu items should show after the opening: {cls()}')
        snap(ip, f'{QA}/menu_opening.png', 'main')
        ip.reload()
        ip.wait_for_function('window.__hd && window.__hd.intro && __hd.intro.active', timeout=60000, polling=100); iev('__hd.noDraw = true'); ip.wait_for_timeout(400)
        ip.keyboard.press('ArrowDown'); ip.wait_for_timeout(200)
        if iev('__hd.intro.active') or iev('__hd.night.lit') != 3 or 'ph-ready' not in cls(): fails.append(f"a key should skip the opening: {cls()}, {iev('__hd.night.lit')} lit")
        if iev("document.querySelector('.scr .is-focus')?.dataset.a") != 'play': fails.append('the key that skips the opening should not move the menu')
        ip.keyboard.press('Enter'); ip.wait_for_timeout(150); ip.keyboard.press('Enter'); ip.wait_for_timeout(700)
        ip.keyboard.press('Escape'); ip.wait_for_timeout(700)
        if iev('__hd.screens.current') != 'menu' or iev('__hd.intro.active') or iev('__hd.fire.lvl') != 1: fails.append('back on the menu it should show finished, burning')
        iev("(() => { __hd.T.musicLead = 2000; __hd.T.musicFrom = 3; [...document.querySelectorAll('.rkbtn')].find(b => /Replay the opening/.test(b.textContent)).click(); })()"); ip.wait_for_timeout(300)
        if not iev('__hd.intro.active') or iev('__hd.music.want'): fails.append('Replay the opening should start it again, silent')
        ip.wait_for_function('__hd.music.want === "menu"', timeout=40000, polling=50)
        at = iev('__hd.intro.lockAt - __hd.intro.time')
        if not (1500 <= at <= 2100): fails.append(f'with a 2 s lead the song should start about 2 s before the snap: {at:.0f} ms before')
        ip.wait_for_function("document.querySelector('.scr .menu').classList.contains('ph-lock')", timeout=30000, polling=50)
        lvl = iev('__hd.music.level')
        if lvl < .9: fails.append(f'the song should have faded in to full by the snap: {lvl:.2f}')
        ip.close()
        pp = b.new_page(viewport={'width': 1280, 'height': 900})
        pp.on('pageerror', lambda e: errs.append('playtest: ' + str(e)))
        pp.on('console', lambda m: errs.append('playtest: ' + m.text) if m.type == 'error' else None)
        pp.add_init_script("localStorage.clear(); localStorage.setItem('ashenHD.tuning.v1', JSON.stringify({endHoldMs:300, miniEndMs:300, pt02:1, enemyAtk:0, enemyMove:0, turnBanner:0, wipeMs:40, introOn:0, music:0, scenesOn:0, impactOn:0, clashOn:0, renderScale:1}))")
        pp.goto(f'http://127.0.0.1:{PORT}/index.html')
        pp.wait_for_function('window.__hd && __hd.runner && __hd.screens.current === "menu"', timeout=30000)
        pev = pp.evaluate
        pev('__hd.noDraw = true')
        def ptfail(m): fails.append('playtest run: ' + m)
        pev("document.querySelector('.scr [data-a=play]').click(); document.querySelector('.scr [data-a=new]').click()")
        pp.wait_for_function("__hd.screens.current === 'oath'", timeout=10000); pp.wait_for_timeout(300)
        pev("document.querySelector('.scr [data-a=swear]').click()")
        pp.wait_for_function("__hd.screens.current === 'map'", timeout=10000); pp.wait_for_timeout(300)
        deck = pev('__hd.runner.run.deck.map(c => c.id)')
        if len(deck) != 10 or not all(i.startswith('pt_') for i in deck) or pev('__hd.runner.run.relics.length'): ptfail(f'a run should start with the ten playtest cards and no relic: {deck}, {pev("__hd.runner.run.relics")}')
        pev("__hd.runner.devVisit('fight')"); pp.wait_for_function('__hd.fight && __hd.fight.draft.open', timeout=10000); pp.wait_for_timeout(400)
        pev("(() => { const f = __hd.fight; f.draft.hand[0] = { uid: 99901, id: 'pt_curse_dead_letter', code: '*' }; f.draft.cur = 0; })()")
        pev("__hd.fight.press('pick')"); pp.wait_for_timeout(150)
        if 'curse' not in (pev('__hd.fight.draft.msg') or ''): ptfail(f"a curse in the draft should refuse to be readied: {pev('__hd.fight.draft.msg')}")
        pev("__hd.fight.devEnd(true)"); pp.wait_for_function("__hd.screens.current === 'reward'", timeout=10000); pp.wait_for_timeout(300)
        pev("document.querySelector('.scr .pick').click()"); pp.wait_for_timeout(400)
        shown = pev("(__hd.runner.ptLog().filter(r => r.kind === 'reward').at(-1) || {}).shown || []")
        if len(shown) != 3 or not all(i.startswith('pt_') and not i.startswith('pt_curse') for i in shown): ptfail(f'a reward should offer three playtest cards: {shown}')
        if pev('__hd.runner.run.deck.length') != 11: ptfail(f"picking a reward should add it to the deck: {pev('__hd.runner.run.deck.length')} cards")
        pev("__hd.runner.run.gold = 999; __hd.runner.devVisit('shop')"); pp.wait_for_function("__hd.screens.current === 'shop'", timeout=10000); pp.wait_for_timeout(300)
        items = pev("__hd.runner.run.stock.items.map(it => it.kind === 'card' ? it.card.id : it.kind === 'relic' ? it.id : it.kind)")
        if not any(i.startswith('pt_relic_') for i in items) or not all(i.startswith('pt_relic_') or i == 'remove' or (i.startswith('pt_') and not i.startswith('pt_curse')) for i in items): ptfail(f'the pedlar should sell playtest cards and a playtest relic: {items}')
        pev("__hd.runner.devVisit('camp')"); pp.wait_for_function("__hd.screens.current === 'event'", timeout=10000); pp.wait_for_timeout(300)
        pev("document.querySelectorAll('.scr .choice')[1].click()"); pp.wait_for_function("__hd.screens.current === 'cardPick'", timeout=5000); pp.wait_for_timeout(300)
        pp.keyboard.press('ArrowRight'); pp.wait_for_timeout(150); pp.keyboard.press('ArrowLeft'); pp.wait_for_timeout(200)
        if not pev("(document.querySelector('.scr .pvd') || {}).textContent"): ptfail('the Smith should show what the upgrade changes')
        pev("document.querySelector('.scr .pick:not(.off)').click()"); pp.wait_for_timeout(400)
        if pev('__hd.runner.run.deck.filter(c => c.up).length') != 1: ptfail(f"the Smith should upgrade one card: {pev('__hd.runner.run.deck.filter(c => c.up).map(c => c.id)')}")
        pev("(() => { const r = __hd.runner.run; r.relics.push('pt_relic_brass_buckle'); r.deck.push({ uid: 99902, id: 'pt_curse_blood_debt', code: '*' }); })()")
        pev("__hd.runner.devVisit('fight')"); pp.wait_for_function('__hd.fight && __hd.fight.draft.open', timeout=10000); pp.wait_for_timeout(400)
        pev("__hd.fight.press('go')"); pp.wait_for_timeout(500)
        if pev('__hd.fight.P.blk') < 15: ptfail(f"Brass Buckle should give 15 Block when the opening draft closes: {pev('__hd.fight.P.blk')}")
        snap(pp, 'qa/playtest_fight.png')
        pp.close()
        b.close(); srv.shutdown()
        print('PARTB ' + json.dumps({'fails': fails, 'errs': errs}))
        sys.exit(0)
    if not PART_C:
        other = subprocess.Popen([sys.executable, os.path.abspath(__file__), '--part-b', '--port', str(PORT + 1)], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        third = subprocess.Popen([sys.executable, os.path.abspath(__file__), '--part-c', '--port', str(PORT + 2)], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    pg = b.new_page(viewport={'width': 1280, 'height': 980})
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script("localStorage.clear(); localStorage.setItem('ashenHD.tuning.v1', JSON.stringify({endHoldMs:300, miniEndMs:300, pt02:0, enemyAtk:0, enemyMove:0, turnBanner:0, wipeMs:40, introOn:0, music:0, scenesOn:0, impactOn:0, clashOn:0, dodgeOn:1, renderScale:1}))")
    pg.goto(f'http://127.0.0.1:{PORT}/index.html')
    pg.wait_for_function('window.__hd && window.__hd.runner', timeout=20000)
    pg.evaluate('__hd.noDraw = true')
    pg.wait_for_timeout(1200)
    ev = lambda js: pg.evaluate(js)
    def until(js, ms):
        try: pg.wait_for_function(js, timeout=ms, polling=50); return True
        except Exception: return False
    shot = lambda n: snap(pg, f'{QA}/{n}.png', 'main')
    if not PART_C:
        if pg.evaluate('__hd.screens.current') != 'menu': fails.append('the game should open on the main menu')
        snap(pg, f'{QA}/menu.png', 'main')
        if ev('__hd.music.current') != 'menu': fails.append(f"the menu should play its song: {ev('__hd.music.current')}")
        ev("__hd.T.wipeMs = 300; document.querySelector('.scr [data-a=play]').click(); document.querySelector('.scr [data-a=new]').click()")
        if not until("__hd.wipe.active && __hd.screens.current === 'menu'", 2000): fails.append('New Run should start the wipe with the menu still up')
        try: pg.wait_for_function("__hd.screens.current === 'oath' && !__hd.wipe.active", timeout=6000)
        except Exception: pass
        if ev('__hd.screens.current') != 'oath': fails.append(f"after the wipe the Oath should show, got {ev('__hd.screens.current')}")
        if ev('__hd.music.want') is not None: fails.append(f"the menu's song should fade out once you leave the menu: {ev('__hd.music.want')}")
        ev('__hd.T.wipeMs = 40'); pg.keyboard.press('Escape')
        try: pg.wait_for_function("__hd.screens.current === 'menu' && !__hd.wipe.active", timeout=6000)
        except Exception: pass
        if ev('__hd.screens.current') != 'menu': fails.append('Esc on the Oath should go back to the menu')
        items = lambda: ev("[...document.querySelectorAll('.scr .menu nav button')].map(b => b.textContent)")
        if items() != ['Start New Run', 'Future Events', 'Back']: fails.append(f'coming back from the Oath should land on the New Run page: {items()}')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(100)
        if items() != ['New Run', 'Options']: fails.append(f'the main menu should only offer New Run and Options: {items()}')
        ev("document.querySelector('.scr [data-a=options]').click()"); pg.wait_for_timeout(100)
        if items() != ['History', 'Achievements', 'Future Events', 'Testing Grounds', 'Settings', 'Back']: fails.append(f'the Options page has the wrong items: {items()}')
        ev("document.querySelector('.scr [data-a=minigames]').click()"); until("__hd.screens.current === 'minigames'", 3000); pg.wait_for_timeout(200); pg.keyboard.press('Escape'); until("__hd.screens.current === 'menu'", 3000)
        if len(items()) != 6 or ev("document.querySelector('.scr .is-focus')?.dataset.a") != 'minigames': fails.append(f'leaving Future Events should go back to the page it was opened from: {items()}')
        ev("document.querySelector('.scr [data-a=settings]').click()"); pg.wait_for_timeout(300)
        if ev('__hd.screens.overlay') != 'settings': fails.append('Settings should open over the menu')
        ev("document.querySelector('.ovl [data-act=dodge][data-kind=keys][data-slot=\"0\"]').click()"); pg.wait_for_timeout(100)
        pg.keyboard.press('KeyH'); pg.wait_for_timeout(150)
        if ev('__hd.input.controls.binds.dodge.keys[0]') != 'KeyH': fails.append(f"rebinding Dodge to H failed: {ev('__hd.input.controls.binds.dodge.keys')}")
        snap(pg, f'{QA}/settings.png', 'main')
        ev("document.querySelector('.ovl [data-act=guard][data-kind=keys][data-slot=\"1\"]').click()"); pg.wait_for_timeout(100)
        pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
        if ev('__hd.screens.overlay') != 'settings' or ev('__hd.input.controls.binds.guard.keys[1]') != 'ShiftLeft': fails.append('Esc while waiting for a key should cancel, not clear')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        if ev('__hd.screens.overlay'): fails.append('Esc should close Settings')
        if 'KeyH' not in ev("document.querySelector('.legend').textContent") and 'H' not in ev("document.querySelector('.legend').textContent"): fails.append('the legend should show the new binding')
    if PART_C:
        ev("__hd.input.controls.set('dodge', 'keys', 0, 'KeyH')")
        ev("__hd.hero.pick('dummy')"); pg.wait_for_timeout(100)
        h = ev("[__hd.hero.id, __hd.kitSprite.sheet.meta.source, __hd.kitSprite.tex.image.width, document.getElementById('heroSel').value, localStorage.getItem('ashenHD.hero')]")
        if h != ['dummy', 'tools/dummy_sprite.py', 1024, 'dummy', 'dummy']: fails.append(f'picking the Dummy should swap the sprite and be remembered: {h}')
        ev("__hd.lab(); __hd.clash.skip()")
        ev("(() => { const f = __hd.fight, C = __hd.kitSprite.sheet.meta.anims.cannon.cells, seen = window.__seen = new Set(); let x = 0; const x0 = __hd.kitSprite.root.position.x; f.draft.open = false; let t = 0; const id = setInterval(() => { f.P.act = { k: 'shoot', t0: f.gt - t, card: { fx: 'shot' } }; const i = C.indexOf(__hd.kitSprite.frame); if (i >= 0) seen.add(i); x = Math.min(x, __hd.kitSprite.root.position.x - x0); window.__back = x; if ((t += 4) > 400) clearInterval(id); }, 30); })()")
        if not until("window.__seen.size >= 8 && window.__back < -.03", 9000): fails.append(f"a shot card should play the arm cannon and push the Dummy back: {ev('[[...window.__seen], window.__back]')}")
        ev("__hd.hero.pick('kit')")
        if ev('__hd.kitSprite.sheet.meta.anims.cannon'): fails.append('picking Kit again should bring her own sheet back')
        pg.evaluate("__hd.T.clashOn = 1; __hd.T.clashLab = 1; __hd.lab()"); pg.wait_for_timeout(150)
        if not pg.evaluate('__hd.clash.active'): fails.append('a fight in the Testing Grounds should open with the clash')
        sx = pg.evaluate("[__hd.kitSprite.root.position.x, __hd.foeSprite.root.position.x]")
        if not (sx[0] < -1 and sx[1] > 1): fails.append(f'during the clash Kit and the enemy should stand on their starting tiles, not {sx}')
        cg0 = pg.evaluate('__hd.fight.gt'); pg.wait_for_timeout(400)
        if pg.evaluate('__hd.fight.gt') != cg0: fails.append('the fight should hold still while the clash plays')
        try: pg.wait_for_function('!__hd.clash.active', timeout=6000)
        except Exception: fails.append(f"the clash should end on its own: {pg.evaluate('JSON.stringify(__hd.clash.state())')}")
        if pg.evaluate("document.querySelector('.stage').classList.contains('in-clash')"): fails.append('the HUD should come back after the clash')
        pg.evaluate("__hd.T.clashOn = 0")
        foe0 = pg.evaluate("document.getElementById('foeSel').value")
        if foe0 != 'conscript': fails.append(f'the Testing Grounds should start against a regular enemy (the Hollow Conscript), not {foe0}')
        pg.evaluate("__hd.lab(); __hd.setFoe('conscript')"); pg.wait_for_timeout(600)
        if not ev('__hd.fight.draft.open'): fails.append('the fight should open on the draft')
        shot('draft')
        ev("(() => { const f = __hd.fight, d = f.draft, i = d.hand.findIndex(c => c && !f.def(c).spell); if (i >= 0) d.cur = i; })()")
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
        late = ev("""new Promise(res => { const t0 = performance.now(); (function poll() {
            if (__hd.fight.mover.busy()) { for (const k of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(k, { code: 'ArrowUp' })); res(false); }
            else if (performance.now() - t0 > 3000) res(true); else setTimeout(poll, 1); })(); })""")
        if late: fails.append('the step never started, so the test could not tap during it')
        pg.wait_for_timeout(500)
        if pos() != [1, 1]: fails.append(f'a tap during a step was buffered: {pos()}, want [1,1]')
        pg.keyboard.down('ArrowLeft'); pg.wait_for_timeout(330); pg.keyboard.up('ArrowLeft'); pg.wait_for_timeout(400)
        if pos() != [0, 1]: fails.append(f'held left -> {pos()}, want [0,1]')
        pg.keyboard.down('ArrowDown')
        try: pg.wait_for_function('__hd.fight.mover.r === 2 && !__hd.fight.mover.busy()', timeout=4000, polling=20)
        except Exception: pass
        pg.wait_for_timeout(300); pg.keyboard.up('ArrowDown'); pg.wait_for_timeout(300)
        if pos() != [0, 2]: fails.append(f'held down -> {pos()}, want [0,2] (stops at the edge)')
        ev("""(() => { const f = __hd.fight; f.mover.place(2, 1); Object.assign(f.E, { c: 3, x: 3, r: 1, y: 1, mt: 1 });
          f.hand[0] = { uid: 9001, id: 'cleave', up: false, code: 'a' }; })()""")
        hp0 = ev('__hd.fight.E.hp'); pg.keyboard.press('Digit1'); pg.wait_for_timeout(500)
        hp1 = ev('__hd.fight.E.hp')
        if not hp1 < hp0: fails.append(f'a Cleave in front of the enemy should hit: {hp0} -> {hp1}')
        pg.wait_for_timeout(300); k0 = ev('__hd.fight.stats.kicks'); pg.keyboard.press('KeyU')
        try: pg.wait_for_function(f'__hd.fight.stats.kicks > {k0}', timeout=1500)
        except Exception: fails.append('U should do a basic kick')
        shot('fight')
        ev("(() => { const f = __hd.fight; __hd.T.enemyAtk = 1; f.E.atkCd = 0; })()")
        try: pg.wait_for_function('__hd.fight.warns.length > 0', timeout=6000)
        except Exception:
            fails.append('no telegraph: ' + json.dumps(ev("(() => { const f = __hd.fight; return { atk: __hd.T.enemyAtk, atkCd: f.E.atkCd, gt: f.gt, over: f.over, draft: f.draft.open, intro: f.intro, stop: f.stop, swing: f.E.swing, charge: f.E.charge, hp: f.E.hp }; })()")))
        pg.wait_for_timeout(250); shot('telegraph')
        pg.wait_for_timeout(900); ev('__hd.T.enemyAtk = 0')
        ev('__hd.T.enemyAtk = 0; __hd.T.boutMs = 1000')
        setup = lambda js: ev("(() => { const f = __hd.fight; " + js + " })()")
        give = lambda slot, cid: setup(f"f.hand[{slot}] = {{ uid: {9100 + slot}, id: '{cid}', up: false, code: 'a' }};")
        pg.keyboard.press('KeyL'); pg.wait_for_timeout(60)
        if ev('__hd.fight.dodging'): fails.append('L should no longer dodge once Dodge is rebound to H')
        pg.keyboard.press('KeyH'); pg.wait_for_timeout(60)
        if not ev('__hd.fight.dodging'): fails.append('H (rebound) should start a dodge')
        pg.wait_for_timeout(700)
        ev('__hd.T.dodgeOn = 0'); pg.keyboard.press('KeyH'); pg.wait_for_timeout(60)
        if ev('__hd.fight.dodging'): fails.append('with dodgeOn off, the dodge button should do nothing')
        ev('__hd.T.dodgeOn = 1'); pg.wait_for_timeout(700); ev('__hd.input.controls.reset()')
        gt0 = ev('__hd.fight.gt'); pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        if ev('__hd.screens.overlay') != 'choices': fails.append(f"Esc in a fight should pause, got {ev('__hd.screens.overlay')}")
        gt1 = ev('__hd.fight.gt'); pg.wait_for_timeout(300)
        if ev('__hd.fight.gt') != gt1: fails.append('the fight should not run while paused')
        shot('pause')
        labels = ev("[...document.querySelectorAll('.ovl .choice')].map(b => b.textContent.trim())")
        if any(l.startswith('Deck') or l.startswith('Card info') for l in labels): fails.append(f'the pause menu should have no Deck or Card info items: {labels}')
        pg.keyboard.press('Tab'); pg.wait_for_timeout(300)
        if ev('__hd.screens.overlay') != 'deck': fails.append(f"Tab should open the deck viewer, got {ev('__hd.screens.overlay')}")
        pg.keyboard.press('Enter'); pg.wait_for_timeout(900)
        if ev('__hd.screens.overlay') != 'cardInfo': fails.append(f"choosing a card in the deck viewer should open card info, got {ev('__hd.screens.overlay')}")
        shot('cardinfo')
        for _ in range(3): pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        if ev('__hd.screens.overlay'): fails.append(f"three Escs should close card info, the deck and the pause menu: {ev('__hd.screens.overlay')}")
        pg.wait_for_timeout(200)
        if not ev('__hd.fight.gt') > gt1: fails.append('the fight should run again after resuming')
        setup('f.P.hp = 100;'); pg.keyboard.press('KeyF'); pg.wait_for_timeout(1300)
        if not ev('__hd.fight.P.hp') > 100: fails.append(f"a flask should heal: hp {ev('__hd.fight.P.hp')}")
        if ev('__hd.fight.FL.n') != 2: fails.append(f"a flask charge should be used: {ev('__hd.fight.FL.n')} left")
        setup("f.mover.place(0, 1); Object.assign(f.E, { c: 5, x: 5, r: 1, y: 1 });"); give(0, 'ember_bolt')
        hp0 = ev('__hd.fight.E.hp'); pg.keyboard.press('Digit1'); pg.wait_for_timeout(500)
        if not ev('__hd.fight.E.hp') < hp0: fails.append('Ember Bolt should hit along the row')
        setup("f.mover.place(1, 0); Object.assign(f.E, { c: 4, x: 4, r: 0, y: 0 });"); give(0, 'fire_pot')
        hp0 = ev('__hd.fight.E.hp'); pg.keyboard.press('Digit1'); pg.wait_for_timeout(250); shot('lob')
        pg.wait_for_timeout(600)
        if not ev('__hd.fight.E.hp') < hp0: fails.append('Fire Pot should land on the enemy 3 tiles ahead')
        setup("f.mover.place(0, 2); Object.assign(f.E, { c: 4, x: 4, r: 2, y: 2 });"); give(0, 'cleave'); pg.wait_for_timeout(300)
        pg.keyboard.down('KeyK'); pg.wait_for_timeout(60); pg.keyboard.press('Digit1'); pg.wait_for_timeout(120)
        at = ev('__hd.fight.mover.c'); pg.keyboard.up('KeyK'); pg.wait_for_timeout(500)
        if at != 3: fails.append(f'blink strike should put Kit in front of the enemy (column 3), she was at {at}')
        if ev('__hd.fight.mover.c') != 0: fails.append('after a blink strike Kit should blink home')
        pg.wait_for_timeout(1100); pg.keyboard.down('KeyG'); pg.wait_for_timeout(700)
        ts = ev('__hd.fight.timeScale'); shot('focus')
        if not (ts is not None and 0 < ts < .9): fails.append(f'charging Focus should slow the fight: timeScale {ts}')
        pg.wait_for_timeout(900); pg.keyboard.up('KeyG'); pg.wait_for_timeout(100)
        if not ev('__hd.fight.draft.open'): fails.append('holding G after the bout timer should slow time to a stop and open the draft')
        setup("f.draft.hand[0] = { uid: 9201, id: 'cleave', up: false, code: 'a' }; f.draft.hand[1] = { uid: 9202, id: 'cleave', up: true, code: 'a' }; f.draft.sel = []; f.draft.cur = 0;")
        pg.keyboard.press('KeyC'); pg.keyboard.press('ArrowRight'); pg.keyboard.press('KeyC'); pg.wait_for_timeout(100)
        fused = ev('__hd.fight.draft.hand[0] && __hd.fight.draft.hand[0].id + (__hd.fight.draft.hand[0].up ? "+" : "")')
        if fused != 'twin_cleave+': fails.append(f'Cleave + Cleave+ should fuse into Twin Cleave+: got {fused}')
        shot('fused')
        pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
        setup("f.mover.place(2, 1); Object.assign(f.E, { c: 3, x: 3, r: 1, y: 1, post: 90, hp: f.E.max });"); give(0, 'shield_bash'); pg.wait_for_timeout(100)
        pg.keyboard.press('Digit1'); pg.wait_for_timeout(400)
        if not ev('__hd.fight.E.broken > 0'): fails.append(f"Shield Bash at 90 posture should break the enemy (posture {ev('__hd.fight.E.post')})")
        shot('broken')
        ev('__hd.T.impactOn = 1; __hd.T.impactMs = 500; __hd.fight.events.push({ k: "break" })'); pg.wait_for_timeout(120)
        if 'grayscale' not in (ev('document.getElementById("stage").style.filter') or '') or ev('document.querySelector(".impact").hidden') or not ev('__hd.impact.scale < 1'):
            fails.append(f"a posture break should show an impact frame and slow the world: filter {ev('document.getElementById(\"stage\").style.filter')}, scale {ev('__hd.impact.scale')}")
        shot('impact')
        until('!document.getElementById("stage").style.filter && document.querySelector(".impact").hidden && __hd.impact.scale === 1', 4000)
        if ev('document.getElementById("stage").style.filter') or not ev('document.querySelector(".impact").hidden') or ev('__hd.impact.scale') != 1:
            fails.append(f"the impact frame and its slow-down should end: filter {ev('document.getElementById(\"stage\").style.filter')}, scale {ev('__hd.impact.scale')}")
        ev('__hd.T.impactOn = 0; __hd.T.impactMs = 110')
        setup("f.E.broken = Math.max(f.E.broken, 3000);")
        give(0, 'cleave'); hp0 = ev('__hd.fight.E.hp'); pg.keyboard.press('Digit1'); pg.wait_for_timeout(400)
        dealt = hp0 - ev('__hd.fight.E.hp')
        if dealt < 150: fails.append(f'a Cleave on a broken enemy should deal double (about 186), dealt {dealt}')
        ev('__hd.fight.devEnd(true)'); pg.wait_for_timeout(400)
        if not (ev('__hd.fight.over') or {}).get('won'): fails.append('N / devEnd should win the fight')
        old = ev('__hd.fight.E.def.name'); until('!__hd.fight.over && __hd.fight.draft.open', 5000)
        if ev('__hd.fight.over') or not ev('__hd.fight.draft.open'): fails.append('after a win the sandbox should restart on a new draft')
        ev("__hd.setFoe('conscript')"); pg.wait_for_timeout(300)
        ev("(() => { const f = __hd.fight, d = f.draft, i = d.hand.findIndex(c => c && !f.def(c).spell); if (i >= 0) d.cur = i; })()")
        pg.keyboard.press('Space'); pg.wait_for_timeout(60); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
        pg.click('#labBtn'); pg.wait_for_timeout(200)
        if ev('__hd.fight.ai'): fails.append('with the Attack Lab open the enemy should stop picking its own attacks')
        pg.click('[data-a="reset"]'); pg.click('.al-cell[data-c="1"][data-r="1"]'); pg.click('.al-cell[data-c="0"][data-r="2"]')
        pg.fill('input[data-k="hits"]', '2'); pg.dispatch_event('input[data-k="hits"]', 'change'); pg.wait_for_timeout(80)
        ev("__hd.fight.P.hp = __hd.fight.P.max = 9999"); pg.click('[data-a="fire"]'); pg.wait_for_timeout(250)
        lt = ev("JSON.stringify(__hd.fight.warns.map(w => w.tiles))")
        if lt != '[[[0,2]]]': fails.append(f'the Attack Lab attack should telegraph the drawn tile [0,2]: {lt}')
        pg.click('[data-a="reset"]'); pg.click('#labBtn'); pg.wait_for_timeout(150)
        if not ev('__hd.fight.ai'): fails.append('closing the Attack Lab should give the enemy its own attacks back')
        ev('__hd.T.boutMs = 8000')
        for fid in ['conscript', 'gravepicker', 'keybearer', 'sapper', 'lancer', 'captain', 'revenant']:
            ev(f"__hd.setFoe('{fid}')"); pg.wait_for_timeout(300)
            ev("(() => { const f = __hd.fight, d = f.draft, i = d.hand.findIndex(c => c && !f.def(c).spell); if (i >= 0) d.cur = i; })()")
            pg.keyboard.press('Space'); pg.wait_for_timeout(60); pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
            ev("(() => { const f = __hd.fight; __hd.T.enemyAtk = 1; __hd.T.enemyMove = 1; f.P.hp = f.P.max = 9999; f.E.atkCd = 0; })()")
            seen = until('__hd.fight.warns.length > 0', 3000)
            if fid in ('captain', 'revenant'): shot(fid)
            if not seen: fails.append(f'{fid} never telegraphed an attack')
            if ev('__hd.fight.E.def.id') != fid: fails.append(f'the picker did not switch to {fid}')
        ev('__hd.T.enemyAtk = 0; __hd.T.enemyMove = 0'); ev("window.__old = __hd.fight; __hd.setFoe('conscript')")
        until("__hd.fight && __hd.fight !== window.__old && __hd.fight.E.def.id === 'conscript'", 4000)
        hs = ev('''(() => { const f = __hd.fight; if (!f) return null; f.crack(0, 0); const cracked = f.panAt(0, 0)?.k; f.crack(0, 0); const r = { cracked, hole: f.isHole(0, 0), old: ['crackHits', 'holeHits', 'kitHits'].some(id => document.getElementById(id)) }; f.PAN[0][0] = null; return r; })()''')
        if not hs or hs['cracked'] != 'crack' or not hs['hole'] or hs['old']:
            fails.append(f"in the Testing Grounds a crack should crack a panel and a second should break it, with no hit-count controls left: {hs}")
        ev('__hd.lab()'); pg.wait_for_timeout(300)

        ev('__hd.T.boutMs = 8000; __hd.T.turnBanner = 0')
        pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
        ev("[...document.querySelectorAll('.ovl .choice')].find(b => /Leave/.test(b.textContent)).click()"); pg.wait_for_timeout(600)
        if ev('__hd.screens.current') != 'menu': fails.append(f"Leave the Testing Grounds should return to the menu, got {ev('__hd.screens.current')}")
        pg.close(); b.close(); srv.shutdown()
        print('PARTC ' + json.dumps({'fails': fails, 'errs': errs}))
        sys.exit(0)
    ev('__hd.T.boutMs = 8000; __hd.T.turnBanner = 0; __hd.T.clashLab = 1; __hd.input.controls.reset()')
    click = lambda sel: ev(f"(() => {{ const e = document.querySelector('.scr {sel}'); if (!e) return false; e.click(); return true; }})()")
    def play(lose=False):
        ev("__hd.achShown = []; if (!__hd.achToast._show) { __hd.achToast._show = __hd.achToast.show; __hd.achToast.show = a => { __hd.achShown.push(a.name); return __hd.achToast._show(a); }; } 0")
        click('.menu [data-a=back]'); click('[data-a=play]'); click('[data-a=new]'); pg.wait_for_timeout(300)
        if lose:
            if ev('__hd.screens.current') != 'ascension': return f"with a tier unlocked, New Run should ask which Ascension, got {ev('__hd.screens.current')}"
            shot('ascension'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
            if ev('__hd.runner.run.asc') != 1: return f"Enter on the Ascension screen should take the tier it's on (1), got {ev('__hd.runner.run.asc')}"
        if ev('__hd.screens.current') != 'oath': return f"New Run should open the Oath, got {ev('__hd.screens.current')}"
        if not lose: shot('oath')
        pg.keyboard.press('Enter'); pg.wait_for_timeout(250)
        pg.keyboard.press('Enter'); pg.wait_for_timeout(250)
        if ev('__hd.screens.current') != 'map': return f"after the Oath the map should show, got {ev('__hd.screens.current')}"
        if ev('__hd.runner.run.deck.length') != 11: return f"the Brawler deck plus a gift should be 11 cards, got {ev('__hd.runner.run.deck.length')}"
        if not lose:
            try: pg.wait_for_function('__hd.rig.topAmount > .99 && __hd.gridmap.active && !__hd.gridmap.busy', timeout=5000)
            except Exception: return f"on the grid map the camera should rise overhead: {ev('__hd.rig.topAmount')}"
            n = ev("document.querySelectorAll('.scr .gnode').length")
            if n != 19: return f'the grid map should have 18 tiles and the boss, got {n}'
            if ev("document.querySelectorAll('.scr .gnode[data-f]').length") != 3: return 'from the start, the 3 tiles of column 1 should be open'
            shot('map_grid')
            if not ev("!!document.querySelector('.scr .gmenu [data-a=menu]')"): return 'the grid map should have a Main menu button'
            click('.gmenu [data-a=menu]')
            try: pg.wait_for_function("__hd.screens.current === 'menu' && !!document.querySelector('.scr [data-a=play]')", timeout=5000)
            except Exception: return f"Main menu on the grid map should go to the menu with Continue, got {ev('__hd.screens.current')}"
            click('[data-a=play]')
            if ev("document.querySelector('.scr .is-focus')?.dataset.a") != 'continue': return 'with a run saved, New Run should open on Continue'
            click('[data-a=continue]')
            try: pg.wait_for_function("__hd.screens.current === 'map' && __hd.gridmap.active && __hd.runner.run.floor === 0", timeout=5000)
            except Exception: return f"Continue should come back to the grid map, got {ev('__hd.screens.current')}"
            ev('__hd.runner.shortRoad()')
        seen, stages = [], []
        for _ in range(140):
            cur = ev('__hd.screens.current')
            if cur is None:
                pg.wait_for_timeout(200); seen.append('fight')
                ev("(() => { const f = __hd.fight, d = f && f.draft; if (!d) return; const i = d.hand.findIndex(c => c && !f.def(c).spell); if (i >= 0) d.cur = i; })()"); pg.keyboard.press('Space'); pg.wait_for_timeout(60); pg.keyboard.press('Enter'); pg.wait_for_timeout(150)
                if lose:
                    ev('__hd.fight.devEnd(false)')
                    if 'died' not in seen:
                        seen.append('died'); until('__hd.died.active', 4000); pg.wait_for_timeout(150)
                        if not ev('__hd.died.active'): return 'when Kit falls, YOU DIED should come up'
                        if ev("document.querySelector('.hud .banner').classList.contains('on')"): return 'with YOU DIED up, the small Fallen banner should not show: ' + ev("document.querySelector('.hud .banner').textContent")
                        shot('you_died')
                        try: pg.wait_for_function('__hd.rewind.active', timeout=5000)
                        except Exception: return 'after YOU DIED the fight should rewind'
                        pg.wait_for_timeout(100)
                        if 'vhs-split' not in ev("document.getElementById('stage').style.filter"): return 'the rewind should split the colours'
                        if ev('__hd.T.sound') and not ev('__hd.rewind.taped'): return 'the rewind should play the tape sound (assets/sfx/rewind.mp3)'
                        shot('rewind')
                else:
                    if 'peek' not in seen:
                        seen.append('peek'); pg.keyboard.press('KeyM'); pg.wait_for_timeout(250)
                        if ev("document.querySelector('.gpeek').hidden") or ev('__hd.screens.overlay'): return f"M in a fight should show the map peek without pausing (overlay {ev('__hd.screens.overlay')})"
                        if not ev("!!document.querySelector('.gpeek .ghead')"): return "the map peek should show Kit's head on her tile"
                        shot('map_peek'); pg.keyboard.press('KeyM'); pg.wait_for_timeout(200)
                        if not ev("document.querySelector('.gpeek').hidden"): return 'M again should close the map peek'
                    pg.keyboard.press('KeyN')
                pg.wait_for_function('__hd.screens.current !== null', timeout=8000); continue
            seen.append(cur)
            if cur == 'summary':
                won = ev("document.querySelector('.scr .summary').classList.contains('victory')")
                if not lose:
                    if stages != ['neon', 'japan', 'castle']: return f'a win should cross the three acts\' stages in order, saw {stages}'
                    rec = ev('__hd.runner.history()[0]')
                    if rec['floors'] != 24 or rec['floorsCleared'] != 24: return f"a three-act win on the grid should clear 24 of 24 floors, got {rec['floorsCleared']} of {rec['floors']}"
                    if not any(l['type'] == 'act' for l in rec['log']): return 'the log should mark each new act'
                    shown = ev('__hd.achShown')
                    if not {'First Blood', 'Lights Out', 'End of the Road'} <= set(shown): return f'a won run should pop up First Blood, Lights Out and End of the Road, saw {shown}'
                    if len(shown) != len(set(shown)): return f'each achievement should pop up only once: {shown}'
                shot('summary_' + ('lose' if lose else 'win')); click('[data-a=done]'); pg.wait_for_timeout(300)
                return None if won != lose else f"the run should end in {'defeat' if lose else 'victory'}: {seen}"
            if cur == 'map':
                grid = ev("__hd.screens.current === 'map' ? !!document.querySelector('.scr .gridmap') : null")
                if grid is None: seen.pop(); continue
                if grid != (not lose): return f"the {'road' if lose else 'grid'} map should show (Map: {'Road' if lose else 'Grid'} in the Testing Grounds)"
                env = ev('__hd.stage.env')
                if not stages or stages[-1] != env: stages.append(env)
                if len([x for x in seen if x == 'map']) == 2: shot('map')
                if len([x for x in seen if x == 'map']) == 1 and not lose:
                    ev("document.querySelector('.scr [data-bar=deck]').click()"); pg.wait_for_timeout(200)
                    if ev('__hd.screens.overlay') != 'deck': return 'the deck button should open the deck viewer'
                    pg.keyboard.press('Escape'); pg.wait_for_timeout(150); pg.keyboard.press('KeyM'); pg.wait_for_timeout(200)
                    if ev('__hd.screens.overlay') != 'mapView': return 'M should open the map viewer'
                    pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
                    ev("document.querySelector('.scr [data-bar=level]').click()"); pg.wait_for_timeout(200)
                    if ev('__hd.screens.overlay') != 'attune': return 'the level badge should show the attributes'
                    pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
                pg.keyboard.press('Enter')
            elif cur == 'reward':
                if 'reward' not in seen[:-1] and not lose: shot('reward')
                click('[data-a=skip]')
            elif cur == 'shop':
                if 'shop' not in seen[:-1]: shot('shop')
                click('[data-a=leave]')
            elif cur == 'event':
                if 'event' not in seen[:-1]: shot('event')
                if not lose and ev("!!document.querySelector('.scr [data-a=aside]')") and 'attune' not in seen:
                    seen.append('attune'); click('[data-a=aside]'); pg.wait_for_timeout(250)
                    if ev('__hd.screens.overlay') != 'attune': return 'Attune should open at the campfire'
                    hp0, pts = ev('__hd.runner.run.maxHp'), ev('__hd.runner.run.points')
                    ev("document.querySelector('.ovl [data-a=plus][data-id=vig]').click()"); pg.wait_for_timeout(100); shot('attune')
                    ev("document.querySelector('.ovl [data-a=ok]').click()"); pg.wait_for_timeout(250)
                    if ev('__hd.runner.run.maxHp') != hp0 + 10 or ev('__hd.runner.run.points') != pts - 1: return f"a point of Vigor should give +10 max HP: {hp0} -> {ev('__hd.runner.run.maxHp')}"
                    continue
                click('.choice:not(.off)')
            elif cur == 'eventResult': click('[data-a=go]')
            elif cur == 'cardPick': click('.pick:not(.off)')
            else: return f'stuck on {cur}'
            ov = ev('__hd.screens.overlay')
            until(f"__hd.screens.current !== {json.dumps(cur)} || __hd.screens.overlay !== {json.dumps(ov)}", 1500)
        return f'the run never ended: {seen}'
    for lose in (False, True):
        if lose: ev("localStorage.removeItem('ashenHD.bloodstain.v1'); __hd.setMapStyle('road')")
        problem = play(lose)
        if problem: fails.append(('lose run: ' if lose else 'win run: ') + problem)
        if lose: ev("__hd.setMapStyle('grid')")
        if not lose and ev('__hd.runner.ascState().max') != 1: fails.append(f"a win at Ascension 0 should unlock tier 1: {ev('__hd.runner.ascState()')}")
    try: pg.wait_for_function("__hd.screens.current === 'menu' && !!document.querySelector('.scr .menu')", timeout=5000)
    except Exception: fails.append(f"after the summary the menu should show, got {ev('__hd.screens.current')} / overlay {ev('__hd.screens.overlay')}")
    stain = ev("JSON.parse(localStorage.getItem('ashenHD.bloodstain.v1') || 'null')")
    if not stain or stain.get('gold', 0) <= 0: fails.append(f'dying with gold should leave a bloodstain: {stain}')
    menu_txt = ev("(document.querySelector('.scr .menu') || {}).textContent || ''")
    if 'bloodstain' in menu_txt: fails.append('the menu should not mention the bloodstain: no subtitle under New Run')
    if 'Ascension' in menu_txt or ev("!!document.querySelector('.scr .menu small')"): fails.append('the main menu should have no Ascension item and no subtitles')
    until('__hd.menuFire.level > 1.05', 4000)
    if not ev('__hd.menuFire.level > 1.05'): fails.append(f"on the menu the fires should crackle, at the second sconce's level: {ev('__hd.menuFire.level')}")
    if ev("document.querySelectorAll('details[open]').length"): fails.append('every Tuning group should start closed')
    pg.click('#cardsBtn'); pg.wait_for_timeout(300)
    nb, nc = ev("document.querySelectorAll('.cbase .pick').length"), ev('Object.keys(__hd.content ? __hd.content.CARDS : {}).length') or None
    if ev('__hd.screens.overlay') != 'cardbase' or (nc and nb != nc) or nb < 40: fails.append(f'the Cards button should open the Cardbase with every card: {ev("__hd.screens.overlay")}, {nb} shown of {nc}')
    pg.click('.cbase .pick >> nth=0'); pg.wait_for_timeout(300)
    if ev('__hd.screens.overlay') != 'cardInfo': fails.append('a card in the Cardbase should open its card info')
    pg.click('#cardsBtn'); pg.wait_for_timeout(300)
    if ev('__hd.screens.overlay'): fails.append(f'the Cards button again should close the Cardbase and its card info: {ev("__hd.screens.overlay")}')
    ev('__hd.noDraw = false; __hd.T.renderScale = 2; __hd.T.showFps = 1'); pg.wait_for_timeout(600)
    if '2×' not in (ev("(document.querySelector('.fps') || {}).textContent") or ''): fails.append('at renderScale 2 the frame readout should show 2×')
    ev('__hd.T.renderScale = 1; __hd.T.showFps = 0; __hd.noDraw = true'); pg.wait_for_timeout(300)
    ev("[...document.querySelectorAll('#rack .rkbtn')].find(b => /Show the banner/.test(b.title)).click()"); pg.wait_for_timeout(200)
    if not ev('__hd.died.active'): fails.append("Tuning's YOU DIED Try it should show the banner")
    try: pg.wait_for_function('!__hd.died.active', timeout=8000)
    except Exception: fails.append('YOU DIED tried on the main menu should go by itself, not stay on screen')
    if not ev("[...document.querySelectorAll('#rack button')].some(b => b.textContent === 'Restart the game')"): fails.append('Tuning should have a Restart the game button')
    tio = ev('''(async () => { const m = await import('./src/tuning.js'); const keep = m.tuningText();
      m.setT('clashFreeze', 999); const copied = m.tuningText();
      const bad = m.applyTuning('nope'), n = m.applyTuning('{"clashFreeze":500,"bogus":1,"impactMs":"x"}');
      const r = { copied: JSON.parse(copied).clashFreeze, bad, n, cf: m.T.clashFreeze, atk: m.T.enemyAtk, defAtk: m.DEF.enemyAtk };
      document.getElementById('rackBtn').click(); await new Promise(f => setTimeout(f, 100));
      [...document.querySelectorAll('#rack .rk-io button')].find(b => b.textContent === 'Paste').click(); await new Promise(f => setTimeout(f, 300));
      const box = document.querySelector('#rack .rk-box'); r.box = !!box && !box.hidden;
      if (r.box) { box.value = '{"clashFreeze":700}'; box.dispatchEvent(new Event('input')); }
      r.pasted = m.T.clashFreeze; r.closed = !document.querySelector('#rack .rk-box') || document.querySelector('#rack .rk-box').hidden;
      m.applyTuning(keep); document.getElementById('rackBtn').click(); r.back = m.tuningText() === keep; return r; })()''')
    if tio['copied'] != 999 or tio['bad'] != -1 or tio['n'] != 1 or tio['cf'] != 500 or tio['atk'] != tio['defAtk']:
        fails.append(f'Tuning Copy/Paste: copy carries a changed value, paste takes known numbers and resets the rest: {tio}')
    if not tio['box'] or tio['pasted'] != 700 or not tio['closed'] or not tio['back']:
        fails.append(f'Tuning Paste with the clipboard blocked: the box opens and takes pasted settings: {tio}')
    hist = ev("JSON.parse(localStorage.getItem('ashenHD.history.v1') || '[]').map(r => r.result)")
    if hist[:2] != ['defeat', 'victory']: fails.append(f'history should hold the two runs, newest first: {hist}')
    def scenes_check():
        ev('__hd.T.scenesOn = 1'); pg.wait_for_timeout(100)
        busy = lambda: ev('__hd.scenes.cues.busy')
        def through(limit=40):
            for _ in range(limit):
                if not busy(): return True
                pg.keyboard.press('Enter'); pg.wait_for_timeout(120)
            return not busy()
        pg.click('#sceneBtn'); pg.wait_for_timeout(300)
        if ev("document.getElementById('director').hidden"): return 'the Scenes button should open the Director'
        n = ev("document.querySelectorAll('#director [data-k=pick] option').length")
        if n < 3: return f'the Director should list the scenes, got {n}'
        pg.select_option('#director [data-k=pick]', '1'); pg.click('#director [data-act=play]')
        try: pg.wait_for_function("__hd.scenes.player.active && document.querySelector('.cut .bub') && document.querySelectorAll('.cut .co').length >= 1", timeout=5000)
        except Exception: return f"Play should start the scene with a cutout and a bubble: {ev('JSON.stringify(__hd.scenes.player.state())')}"
        pg.wait_for_timeout(1200); shot('scene')
        if not through(): return 'confirm should play a scene to its end'
        if ev('__hd.screens.current') != 'menu': return 'a scene over the menu should leave the menu as it was'
        if ev("localStorage.getItem('ashenHD.scenes.seen.v1')"): return 'a preview should not count as played'
        pg.click('#sceneBtn'); pg.wait_for_timeout(200)
        click('.menu [data-a=back]'); click('[data-a=play]'); click('[data-a=new]'); pg.wait_for_timeout(300)
        if ev('__hd.screens.current') == 'ascension': pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
        pg.keyboard.press('Enter'); pg.wait_for_timeout(250); pg.keyboard.press('Enter')
        try: pg.wait_for_function("__hd.scenes.player.active && __hd.screens.current === 'map'", timeout=5000)
        except Exception: return f"swearing the Oath should play the oath_sworn scene over the map: {ev('JSON.stringify(__hd.scenes.player.state())')}"
        pg.keyboard.press('Escape'); pg.wait_for_function('!__hd.scenes.cues.busy', timeout=5000); pg.wait_for_timeout(200)
        if ev('__hd.screens.current') != 'map' or ev('__hd.runner.run.floor') != 0: return 'skipping a scene should leave the map where it was'
        if not ev("JSON.parse(localStorage.getItem('ashenHD.scenes.seen.v1')).once.example_setting_out"): return 'a once scene should be marked as played'
        ev("""(() => { const c = __hd.scenes.cues, b = c.book, sc = JSON.parse(JSON.stringify(b.scenes));
          const line = (who, text) => ({ k: 'line', who, text });
          sc.push({ id: 't_start', title: '', on: 'fight_start', arg: '', when: [], notes: '', beats: [line('kit', 'Start.')] });
          sc.push({ id: 't_low', title: '', on: 'low_hp', arg: '90', when: [{ k: 'oncePerRun' }], notes: '', beats: [{ k: 'narrate', text: 'Low.' }] });
          sc.push({ id: 't_won', title: '', on: 'fight_won', arg: 'any', when: [], notes: '', beats: [line('kit', 'Won.'), { k: 'do', cmd: 'flag', args: ['beat_one'] }] });
          c.setBook(b.cast, sc); })()""")
        ev('__hd.runner.shortRoad()'); pg.keyboard.press('Enter')
        try: pg.wait_for_function("__hd.screens.current === null && __hd.scenes.player.active", timeout=6000)
        except Exception: return f"a fight_start scene should play as the fight begins: {ev('JSON.stringify(__hd.scenes.player.state())')}"
        if not through(): return 'the fight_start scene should end'
        if ev('!!(__hd.fight.draft && __hd.fight.draft.open)'): ev("(() => { const f = __hd.fight, d = f && f.draft; if (!d) return; const i = d.hand.findIndex(c => c && !f.def(c).spell); if (i >= 0) d.cur = i; })()"); pg.keyboard.press('Space'); pg.wait_for_timeout(80); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
        ev('__hd.fight.P.hp = Math.round(__hd.fight.P.max * .8)')
        try: pg.wait_for_function("__hd.scenes.player.active && __hd.scenes.player.scene.id === 't_low'", timeout=4000)
        except Exception: return f"a low_hp scene should play when Kit's HP drops below it: {ev('JSON.stringify(__hd.scenes.player.state())')}"
        g0 = ev('__hd.fight.gt'); pg.wait_for_timeout(500); g1 = ev('__hd.fight.gt')
        if g1 != g0: return f'the fight should hold still under a scene: gt {g0} -> {g1}'
        pg.keyboard.press('Escape'); pg.wait_for_function('!__hd.scenes.cues.busy', timeout=5000); pg.wait_for_timeout(400)
        if ev('__hd.fight.gt') == g1: return 'the fight should go on after the scene'
        pg.keyboard.press('KeyN')
        try: pg.wait_for_function("__hd.scenes.player.active && __hd.scenes.player.scene.id === 't_won'", timeout=6000)
        except Exception: return f"a fight_won scene should play after the win: {ev('JSON.stringify(__hd.scenes.player.state())')} on {ev('__hd.screens.current')}"
        if not through(): return 'the fight_won scene should end'
        try: pg.wait_for_function("__hd.screens.current === 'reward'", timeout=5000)
        except Exception: return f"after the fight_won scene the spoils should show, got {ev('__hd.screens.current')}"
        if not ev("JSON.parse(localStorage.getItem('ashenHD.scenes.seen.v1')).flags.beat_one"): return '>> flag should set a flag'
        ev('__hd.runner.abandon()'); pg.wait_for_timeout(400); click('[data-a=done]'); pg.wait_for_timeout(400)
        pg.click('#sceneBtn'); pg.wait_for_timeout(300)
        pg.select_option('#director [data-k=pick]', '0'); pg.wait_for_timeout(150)
        pg.locator('#director [data-i="0"] textarea[data-b=text]').fill('Edited in the Director.'); pg.wait_for_timeout(500)
        if 'Edited in the Director.' not in (ev("(JSON.parse(localStorage.getItem('ashenHD.scenes.draft.v1')) || {}).script || ''")): return 'an edit in the Director should save a draft'
        if 'Draft' not in ev("document.querySelector('.dr-status').textContent"): return 'the Director should say there is a draft'
        pg.click('#director [data-tab=script]'); pg.wait_for_timeout(200)
        txt = ev("document.querySelector('#director [data-k=script]').value")
        pg.locator('#director [data-k=script]').fill(txt.replace('Edited in the Director.', 'Edited as text.')); pg.click('#director [data-act=apply]'); pg.wait_for_timeout(400)
        if ev("__hd.scenes.cues.book.scenes[0].beats[0].text") != 'Edited as text.': return 'Apply in the Script tab should change the scene'
        pg.click('#director [data-tab=save]'); pg.wait_for_timeout(200); shot('director')
        pg.click('#director [data-act=discard]'); pg.click('#director [data-act=discard]'); pg.wait_for_timeout(300)
        if ev("localStorage.getItem('ashenHD.scenes.draft.v1')") or ev("__hd.scenes.cues.book.draft"): return 'Discard should drop the draft'
        pg.click('#sceneBtn'); ev('__hd.scenes.cues.resetSeen(); __hd.T.scenesOn = 0'); pg.wait_for_timeout(200)
        return None
    problem = scenes_check()
    if problem: fails.append('cutscenes: ' + problem)
    try: pg.wait_for_function("__hd.screens.current === 'menu'", timeout=5000)
    except Exception: fails.append(f"after the cutscene checks the menu should show, got {ev('__hd.screens.current')}")
    pg.set_viewport_size({'width': 720, 'height': 1000}); pg.wait_for_timeout(900)
    snap(pg, f'{QA}/narrow.png', full_page=True)
    pg.close()
    out, err = other.communicate()
    got = [l for l in out.splitlines() if l.startswith('PARTB ')]
    if got: r = json.loads(got[-1][6:]); fails += r['fails']; errs += r['errs']
    else: fails.append('the input and playtest checks crashed: ' + (err.strip()[-400:] or out.strip()[-400:]))
    out, err = third.communicate()
    got = [l for l in out.splitlines() if l.startswith('PARTC ')]
    if got: r = json.loads(got[-1][6:]); fails += r['fails']; errs += r['errs']
    else: fails.append('the Testing Grounds checks crashed: ' + (err.strip()[-400:] or out.strip()[-400:]))
    b.close()
srv.shutdown()
print('movement:', 'ok' if not [f for f in fails if 'tap' in f or 'held' in f or 'tile' in f or 'bump' in f] else 'FAILED')
print('checks:', 'ok' if not fails else fails)
print('ERRORS', errs)
sys.exit(1 if errs or fails else 0)
