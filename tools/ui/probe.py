"""Ad-hoc probe: python3 tools/ui/probe.py <screen> <width> <js-expression>"""
import http.server, threading, functools, sys, os, json
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(type('Q',(http.server.SimpleHTTPRequestHandler,),{'log_message':lambda *a:None}), directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
port = srv.server_address[1]
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width':1400,'height':900})
    pg.on('pageerror', lambda e: print('PAGEERROR', e))
    pg.goto(f'http://127.0.0.1:{port}/tools/ui/harness.html?s={sys.argv[1]}'); pg.wait_for_function('window.READY===true')
    pg.evaluate(f"document.getElementById('fig').style.width='{sys.argv[2]}px'; SHOW['{sys.argv[1]}']()")
    pg.wait_for_timeout(100)
    print(json.dumps(pg.evaluate(sys.argv[3]), indent=1))
    b.close()
srv.shutdown()
