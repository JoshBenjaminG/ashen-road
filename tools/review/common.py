import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Shared helpers for the product-lead review. Server must be running on :8790 (python3 -m http.server 8790 from the repo root)."""
import json, time, os
from playwright.sync_api import sync_playwright

URL = 'http://localhost:8790/index.html'
OUT = ROOT_+'/qa/review'
HERE = os.path.dirname(os.path.abspath(__file__))

PAD_INIT = r"""
(()=>{
 const mk=()=>({pressed:false,touched:false,value:0});
 const pad={id:'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)',index:0,connected:true,mapping:'standard',timestamp:0,
   axes:[0,0,0,0],buttons:Array.from({length:17},mk),vibrationActuator:{playEffect:()=>Promise.resolve('complete')}};
 window.__padOn=false;window.__pad=pad;
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>window.__padOn?[pad,null,null,null]:[null,null,null,null]});
 window.__padSet=(i,v)=>{pad.buttons[i]={pressed:!!v,touched:!!v,value:v?1:0};pad.timestamp++};
 window.__padAxis=(i,v)=>{pad.axes[i]=v;pad.timestamp++};
})();
"""

PAD = {'A': 0, 'B': 1, 'X': 2, 'Y': 3, 'LB': 4, 'RB': 5, 'LT': 6, 'RT': 7, 'View': 8, 'Menu': 9,
       'up': 12, 'down': 13, 'left': 14, 'right': 15}


class Ctx:
    def __init__(self, p, w=1280, h=800, pad=False):
        self.b = p.chromium.launch()
        self.ctx = self.b.new_context(viewport={'width': w, 'height': h})
        self.pg = self.ctx.new_page()
        self.errs = []
        self.warns = []
        self.pg.on('console', self._con)
        self.pg.on('pageerror', lambda e: self.errs.append('pageerror: ' + str(e)))
        self.pg.add_init_script(PAD_INIT)
        self.pg.goto(URL)
        self.pg.wait_for_function("window.UI&&UI.current==='menu'", timeout=8000)
        self.pg.wait_for_timeout(300)
        self.pg.evaluate(open(os.path.join(HERE, 'bot.js')).read())
        if pad:
            self.pg.evaluate("window.__padOn=true")

    def _con(self, m):
        t = m.text
        if m.type == 'error':
            self.errs.append(t)
        elif m.type == 'warning':
            self.warns.append(t)

    # ---- state ----
    def cur(self):
        return self.pg.evaluate("UI.current")

    def run(self):
        return self.pg.evaluate("__run()&&JSON.parse(JSON.stringify(__run()))")

    def lab(self):
        return self.pg.evaluate("__lab()")

    def hist(self):
        return self.pg.evaluate("JSON.parse(localStorage.getItem('gridSlice.history.v1')||'[]')")

    def focused(self):
        return self.pg.evaluate("UI.focused")

    def in_screen(self):
        return self.pg.evaluate("document.body.classList.contains('in-screen')")

    # ---- input ----
    def key(self, k, n=1, w=420):
        for _ in range(n):
            self.pg.keyboard.press(k)
            self.pg.wait_for_timeout(w)

    def pad(self, b, n=1, w=420, hold=70):
        for _ in range(n):
            self.pg.evaluate(f"__padSet({PAD[b]},true)")
            self.pg.wait_for_timeout(hold)
            self.pg.evaluate(f"__padSet({PAD[b]},false)")
            self.pg.wait_for_timeout(w)

    def click(self, sel, w=420):
        self.pg.click(sel)
        self.pg.wait_for_timeout(w)

    def ui(self, action):
        """Send a UI action synchronously (bypasses device)."""
        return self.pg.evaluate(f"UI.input('{action}')")

    def shot(self, name, full=False):
        path = f'{OUT}/{name}.png'
        if full:
            self.pg.screenshot(path=path)
        else:
            self.pg.locator('#fig').screenshot(path=path)
        return path

    def wait_screen(self, name=None, timeout=60000):
        if name:
            self.pg.wait_for_function(f"UI.current==='{name}'", timeout=timeout)
        else:
            self.pg.wait_for_function("document.body.classList.contains('in-screen')", timeout=timeout)
        self.pg.wait_for_timeout(400)

    def wait_fight(self, timeout=8000):
        self.pg.wait_for_function("!document.body.classList.contains('in-screen')", timeout=timeout)
        self.pg.wait_for_timeout(300)

    # ---- macro flows (keyboard) ----
    def start_run(self, starter=0, bonus=0):
        """menu -> oath -> map at floor 1. starter: index 0..2; bonus index 0..2 or None (skip)."""
        assert self.cur() == 'menu', self.cur()
        self.pg.evaluate("UI.input('up');UI.input('up');UI.input('up')")  # to top
        self.key('Space')
        assert self.cur() == 'oath'
        for _ in range(starter):
            self.key('ArrowRight', w=150)
        self.key('Space')
        if bonus is None:
            self.pg.evaluate("document.querySelector('[data-f=skip]').click()")  # detail 0 ignored -> use real click
            self.click('[data-f=skip]')
        else:
            for _ in range(bonus):
                self.key('ArrowRight', w=150)
            self.key('Space')
        assert self.cur() == 'map', self.cur()

    def cheat_win(self, timeout=30):
        """Win the current fight fast: enemy HP 1 and line it up; then play cards. Mutates E.hp (reported)."""
        pg = self.pg
        if pg.evaluate("__lab().draft"):
            pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
        pg.evaluate("(()=>{const d=Engine.debug();d.E.hp=1})()")
        t0 = time.time()
        while time.time() - t0 < timeout:
            if self.in_screen():
                return True
            if pg.evaluate("__lab().draft"):
                pg.keyboard.press('Enter'); pg.wait_for_timeout(150)
            pg.evaluate("(()=>{const d=Engine.debug();d.E.c=3;d.E.x=3;d.E.fx=3;d.E.mt=1;d.E.r=d.P.r;d.E.y=d.P.r;d.E.fy=d.P.r;d.P.c=2;d.P.x=2;d.P.fx=2;"
                        "if(!d.hand.some(x=>x&&!Engine.cardDef(x).unplayable&&Engine.cardDef(x).dmg))d.hand[0]='pommel';})()")
            for k in ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5']:
                pg.keyboard.press(k); pg.wait_for_timeout(60)
            pg.wait_for_timeout(250)
        return False

    def cheat_lose(self, timeout=30):
        pg = self.pg
        if pg.evaluate("__lab().draft"):
            pg.keyboard.press('Enter'); pg.wait_for_timeout(200)
        pg.evaluate("(()=>{const d=Engine.debug();d.P.hp=1})()")
        t0 = time.time()
        while time.time() - t0 < timeout:
            if self.in_screen():
                return True
            pg.wait_for_timeout(300)
        return False

    def close(self):
        self.b.close()


def dump(name, obj):
    with open(f'{OUT}/{name}.json', 'w') as f:
        json.dump(obj, f, indent=1, default=str)
