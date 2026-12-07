import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Screenshot every UI screen at two stage sizes.  Usage: python3 tools/ui/shoot.py [--real 0|1] [--only name,...]
Serves the repo root on a local port, opens tools/ui/harness.html, writes qa/ui_<screen>_<w>x<h>.png."""
import http.server, threading, functools, sys, os, argparse
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ap = argparse.ArgumentParser(); ap.add_argument('--real', default='1'); ap.add_argument('--only', default=''); ap.add_argument('--dev', default='kb')
ap.add_argument('--sizes', default='960,400')
args = ap.parse_args()

SCREENS = [
    ('menu', 'menu', None), ('history', 'history', "UI.input('use')"), ('historyEmpty', 'history_empty', None),
    ('oath', 'oath', None), ('oath', 'oath2', "UI.input('use')"),
    ('map', 'map', None), ('map', 'map_deck', "document.querySelector('[data-f=deck]').click(); UI.show; (function(){UI.input('left');UI.input('right');})()"),
    ('mapStart', 'map_start', None),
    ('reward', 'reward', None), ('event', 'event', None), ('eventResult', 'eventResult', None),
    ('cardPick', 'cardPick', None), ('cardPickRemove', 'cardPick_remove', None),
    ('summary', 'summary', None), ('summaryLoss', 'summary_loss', None),
]

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT))
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
only = set(x for x in args.only.split(',') if x)
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 1400, 'height': 900}, device_scale_factor=1)
    missing = set()
    pg.on('response', lambda r: missing.add(r.url.split(str(port))[-1]) if r.status >= 400 else None)
    pg.on('console', lambda m: errors.append(f'[{m.type}] {m.text}') if m.type in ('error', 'warning') and 'Failed to load resource' not in m.text else None)
    pg.on('pageerror', lambda e: errors.append(f'[pageerror] {e}'))
    for w in [int(x) for x in args.sizes.split(',')]:
        h = round(w * 9 / 16)
        for show, out, extra in SCREENS:
            if only and out not in only: continue
            pg.goto(f'http://127.0.0.1:{port}/tools/ui/harness.html?s={show}&real={args.real}')
            pg.wait_for_function('window.READY===true')
            pg.evaluate(f"document.body.dataset.dev='{args.dev}'; document.getElementById('fig').style.width='{w}px'")
            pg.evaluate(f"SHOW['{show}']()")
            if extra:
                pg.evaluate(extra if 'click' not in extra else "document.querySelector('[data-f=deck]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:1}))")
            pg.wait_for_timeout(150)
            path = os.path.join(ROOT, 'qa', f'ui_{out}{"_pad" if args.dev == "pad" else ""}_{w}x{h}.png')
            pg.locator('#fig').screenshot(path=path, animations='disabled')
            print('wrote', os.path.relpath(path, ROOT))
    b.close()
srv.shutdown()
print('missing files (404, expected while other agents work):', sorted(missing))
print('console errors/warnings (excluding 404s):', len(errors))
for e in errors: print('  ', e)
