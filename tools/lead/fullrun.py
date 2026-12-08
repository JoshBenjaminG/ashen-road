import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Drive a whole run through the real UI with the keyboard; cheat only inside fights (enemy HP) to keep it short."""
import subprocess,time,sys,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8765'],cwd=ROOT_+'',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.8)
errs=[];LOSE='--lose' in sys.argv
def cur(pg):idle(pg);return pg.evaluate("UI.current&&(typeof UI.current==='string'?UI.current:JSON.stringify(UI.current))")
def idle(pg):
  for _ in range(80):
    if not pg.evaluate("!!(window.Transitions&&Transitions.busy)"):return
    pg.wait_for_timeout(50)
def key(pg,k,n=1,w=420):
  for _ in range(n):idle(pg);pg.keyboard.press(k);pg.wait_for_timeout(w)
with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':800})
  pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and '404' not in m.text else None)
  pg.on('pageerror',lambda e: errs.append(str(e)))
  pg.goto('http://localhost:8765/index.html');pg.wait_for_timeout(1500)
  shot=lambda n:pg.screenshot(path=f'{ROOT_}/qa/run_{n}.png',clip={'x':40,'y':60,'width':860,'height':490})
  print('1',cur(pg));shot('01_menu')
  key(pg,'Space');print('2',cur(pg));shot('02_oath')
  key(pg,'Space');print('3',cur(pg));shot('03_oath2')
  key(pg,'Space');print('4',cur(pg),pg.evaluate("JSON.stringify(__run()&&{deck:__run().deck,relics:__run().relics,floor:__run().floor})"))
  for i in range(3):
    if pg.evaluate("__run()&&__run().floor")==1 and cur(pg)!='map':key(pg,'Space')
  shot('04_map');print('5',cur(pg))
  key(pg,'Space');print('6 mode',pg.evaluate("JSON.stringify(window.__lab())")[:160])
  def fight(label):
    for k in ['Space','ArrowRight','Space','ArrowRight','Space','Enter']:key(pg,k,1,120)
    pg.wait_for_timeout(1200);shot(label)
    if LOSE: pg.evaluate("Engine.debug().P.hp=1")
    else: pg.evaluate("Engine.debug().E.hp=1")
    for _ in range(40):
      if LOSE: pg.evaluate("(()=>{const d=Engine.debug();d.P.r=d.E.r;d.P.y=d.E.r})()")
      else:
        pg.evaluate("(()=>{const d=Engine.debug();d.E.c=3;d.E.x=3;d.E.r=d.P.r;d.E.y=d.P.r;d.P.c=2;d.P.x=2})()")
        pg.evaluate("(()=>{const d=Engine.debug();if(!d.hand.some(x=>x)){d.hand[0]='cleave';}})()")
        key(pg,'Digit1',1,50);key(pg,'Space',1,50);key(pg,'Digit2',1,50);key(pg,'Digit3',1,50)
      pg.wait_for_timeout(300)
      if pg.evaluate("document.body.classList.contains('in-screen')"):break
  fight('05_fight');print('7',cur(pg));shot('06_after_fight')
  if LOSE:
    print(pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('gridSlice.history.v1'))[0].log)"))
    key(pg,'ArrowDown',8,100);key(pg,'Space');print('menu?',cur(pg))
  else:
    key(pg,'Space');print('8 reward picked',cur(pg),pg.evaluate("JSON.stringify(__run().log.slice(-1))"))
    shot('07_map2');key(pg,'Space');print('9',cur(pg));shot('08_event')
    key(pg,'Space');print('10',cur(pg));shot('09_event_next')
    for i in range(6):
      c=cur(pg)
      if c in('map',):break
      if c=='cardPick':key(pg,'Space');continue
      if c=='eventResult':shot('10_eventResult');key(pg,'Space');continue
      if c=='reward':key(pg,'Space');continue
      if not pg.evaluate("document.body.classList.contains('in-screen')"):fight('10b_eventfight');continue
      key(pg,'Space')
    print('11',cur(pg),pg.evaluate("JSON.stringify(__run()&&{floor:__run().floor,hp:__run().hp,deck:__run().deck.length,log:__run().log.map(l=>l.title+': '+l.text)})"))
    key(pg,'Space');print('11s shop',cur(pg),pg.evaluate("__run().gold"));shot('11s_shop')
    key(pg,'Space');print('11s bought',cur(pg),pg.evaluate("JSON.stringify({gold:__run().gold,deck:__run().deck.length})"))
    key(pg,'KeyL');key(pg,'Space');print('11c map',cur(pg))
    key(pg,'Space');print('11c camp',cur(pg));shot('11c_camp')
    key(pg,'Space');print('11c rested',cur(pg));key(pg,'Space');print('11c after',cur(pg));key(pg,'ArrowDown');key(pg,'Space');print('11c map',cur(pg),pg.evaluate("JSON.stringify(__run().log.slice(-2).map(l=>l.title+': '+l.text))"))
    key(pg,'Space');print('11b',cur(pg),pg.evaluate('document.body.classList.contains("in-screen")'));fight('11_boss');print('12',cur(pg),pg.evaluate("JSON.stringify(JSON.parse(localStorage.getItem('gridSlice.history.v1')||'[]').map(r=>r.result))"));pg.wait_for_timeout(500);shot('12_summary')
    key(pg,'ArrowDown',10,80);key(pg,'Space');print('13',cur(pg))
    key(pg,'ArrowDown');key(pg,'Space');print('14',cur(pg));shot('13_history')
  b.close()
srv.terminate()
print('ERRORS',errs)
