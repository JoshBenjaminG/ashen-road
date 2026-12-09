"""Load the HD-2D build in headless Chromium, report console errors, test Battle Network movement, and save
screenshots to qa/ (git-ignored).

usage: python3 tools/hd2d/check.py [--port 8790]
Exit code 1 on any console error or a failed movement check."""
import functools, http.server, os, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PORT = int(sys.argv[sys.argv.index('--port') + 1]) if '--port' in sys.argv else 8790
QA = os.path.join(ROOT, 'qa'); os.makedirs(QA, exist_ok=True)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()

errs, fails = [], []
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    pg = b.new_page(viewport={'width': 1280, 'height': 860})
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.add_init_script("localStorage.removeItem('ashenHD.tuning.v1')")
    pg.goto(f'http://127.0.0.1:{PORT}/hd2d/index.html')
    pg.wait_for_function('window.__hd', timeout=20000)
    pg.wait_for_timeout(1500)
    stage = pg.locator('.stage')
    stage.screenshot(path=f'{QA}/hd2d_stage.png')
    pos = lambda: pg.evaluate('[__hd.kit.mover.c, __hd.kit.mover.r]')
    if pos() != [1, 1]: fails.append(f'start tile {pos()}')
    # one tap: one step (hitbox moves after moveOut, the whole step takes about 218 ms)
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(400)
    if pos() != [2, 1]: fails.append(f'tap right -> {pos()}, want [2,1]')
    # walking into the seam is a bump, not a step onto the enemy's side
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(400)
    if pos() != [2, 1]: fails.append(f'bump at the seam -> {pos()}')
    # a tap during a step is dropped, not buffered
    pg.keyboard.down('ArrowLeft'); pg.wait_for_timeout(20); pg.keyboard.up('ArrowLeft')
    pg.wait_for_timeout(40); pg.keyboard.press('ArrowUp'); pg.wait_for_timeout(500)
    if pos() != [1, 1]: fails.append(f'tap during a step was buffered: {pos()}, want [1,1]')
    # holding a direction keeps stepping, one panel every ~218 ms
    pg.keyboard.down('ArrowLeft'); pg.wait_for_timeout(330); pg.keyboard.up('ArrowLeft'); pg.wait_for_timeout(400)
    if pos() != [0, 1]: fails.append(f'held left -> {pos()}, want [0,1]')
    pg.keyboard.down('ArrowDown'); pg.wait_for_timeout(500); pg.keyboard.up('ArrowDown'); pg.wait_for_timeout(300)
    if pos() != [0, 2]: fails.append(f'held down -> {pos()}, want [0,2] (stops at the edge)')
    pg.wait_for_timeout(300); stage.screenshot(path=f'{QA}/hd2d_moved.png')
    # mid-step frame, for a look at the leap
    pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(25); stage.screenshot(path=f'{QA}/hd2d_leap.png')
    pg.wait_for_timeout(400)
    pg.keyboard.press('KeyP'); pg.wait_for_timeout(260); stage.screenshot(path=f'{QA}/hd2d_push.png')
    pg.set_viewport_size({'width': 720, 'height': 900}); pg.wait_for_timeout(900)
    pg.screenshot(path=f'{QA}/hd2d_narrow.png')
    b.close()
srv.shutdown()
print('movement:', 'ok' if not fails else fails)
print('ERRORS', errs)
sys.exit(1 if errs or fails else 0)
