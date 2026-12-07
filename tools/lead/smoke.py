import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
import sys,time,subprocess,json
from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server','8765'],cwd=ROOT_+'',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(.8)
stub="""window.__shown=[];if(!window.UI)window.UI={init(){},show(n,p){window.__shown.push(n);window.__props=p},hide(){},input(){return true},card(){return ''}};"""
errs=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':800})
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('pageerror',lambda e: errs.append(str(e)))
    if '--stub' in sys.argv: pg.add_init_script(stub)
    pg.goto('http://localhost:8765/index.html');pg.wait_for_timeout(1500)
    print('shown',pg.evaluate('window.__shown'))
    # lab
    pg.evaluate("window.__props.onLab()");pg.wait_for_timeout(500)
    print('lab',pg.evaluate("JSON.stringify(window.__lab())")[:300])
    for k in ['Space','ArrowRight','Space','ArrowRight','Space','ArrowRight','Space','Enter']:pg.keyboard.press(k);pg.wait_for_timeout(120)
    print('hand',pg.evaluate("JSON.stringify(window.__lab().hand)"))
    for k in ['Space','KeyD','Space','Digit3','Digit4']:pg.keyboard.press(k);pg.wait_for_timeout(350)
    pg.wait_for_timeout(1500)
    pg.screenshot(path=ROOT_+'/qa/lead_lab.png')
    # run fight: win path
    res=pg.evaluate('''new Promise(r=>{Engine.startFight({mode:'run',enemy:'revenant',deck:['cleave+','cleave','lunge','mend'],relics:[],hp:150,maxHp:200,bg:'boss',onEnd:r});const d=Engine.debug();d.E.hp=5;setTimeout(()=>{document.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}))},10)})''') if False else None
    pg.evaluate('''window.__end=null;Engine.startFight({mode:'run',enemy:'revenant',deck:['cleave+','cleave+','cleave+','cleave+','cleave+','cleave+'],relics:[],hp:150,maxHp:200,bg:'road',braziers:false,onEnd:o=>window.__end=o})''')
    pg.wait_for_timeout(300)
    for k in ['Space','ArrowRight','Space','ArrowRight','Space','Enter']:pg.keyboard.press(k);pg.wait_for_timeout(120)
    pg.evaluate("const d=Engine.debug();d.E.hp=50;d.E.c=2+0;d.E.c=3;d.E.x=3;d.E.r=1;d.E.y=1;d.E.mt=1;d.P.r=1;d.P.c=2;d.P.x=2;d.P.y=1")
    pg.keyboard.press('Space');pg.wait_for_timeout(2600)
    print('end',pg.evaluate("JSON.stringify(window.__end)"))
    # death path
    pg.evaluate('''window.__end=null;Engine.startFight({mode:'run',enemy:'revenant',deck:['cleave'],relics:[],hp:5,maxHp:200,bg:'boss',onEnd:o=>window.__end=o})''')
    pg.wait_for_timeout(200);pg.keyboard.press('Enter');pg.wait_for_timeout(5500)
    print('end2',pg.evaluate("JSON.stringify(window.__end)"))
    print('lab2',pg.evaluate("JSON.stringify(window.__lab())")[:300])
    pg.screenshot(path=ROOT_+'/qa/lead_lab.png')
    b.close()
finally:
  srv.terminate()
print('ERRORS',errs[:10])
