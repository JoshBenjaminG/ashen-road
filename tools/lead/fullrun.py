import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Drive whole runs through the real UI with the keyboard; cheat only inside fights to keep them short.

  python3 tools/lead/fullrun.py            win run + lose run, in parallel (the pre-PR check)
  python3 tools/lead/fullrun.py --quick    the same, but the win run walks a short road: fight > pedlar > event > campfire > boss
  python3 tools/lead/fullrun.py --win | --lose [--quick] [--port N]   one run only

Speed: screen transitions and the TURN banner are switched off for the test; after each key press the script waits for the
screen or focus to change (not a fixed delay); only the first fight is played for real, later fights use the testing
skip (N). The last line is always `ERRORS [...]`."""
import subprocess,time,sys,json
args=sys.argv[1:]
LOSE='--lose' in args;QUICK='--quick' in args
PORT=int(args[args.index('--port')+1]) if '--port' in args else (8765 if not LOSE else 8766)   # default mode: win on PORT, lose on PORT+1

if '--win' not in args and '--lose' not in args:   # the default: both runs side by side
  t0=time.time();q=['--quick'] if QUICK else []
  ps=[subprocess.Popen([sys.executable,__file__,m,'--port',str(pt)]+q,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True)
      for m,pt in (('--win',PORT),('--lose',PORT+1))]
  outs=[p.communicate()[0] for p in ps];errs=[]
  for name,o in zip(('WIN','LOSE'),outs):
    lines=o.strip().splitlines();last=lines[-1] if lines else 'ERRORS [no output]'
    print(f'---- {name} run');print('\n'.join(lines[:-1][-14:]))
    try:errs+=eval(last[len('ERRORS '):]) if last.startswith('ERRORS ') else [f'{name}: {last}']
    except Exception:errs.append(f'{name}: {last}')
    if not last.startswith('ERRORS '):errs.append(f'{name} run did not finish')
  print(f'both runs: {time.time()-t0:.1f} s')
  print('ERRORS',errs);sys.exit(0)

from playwright.sync_api import sync_playwright
srv=subprocess.Popen(['python3','-m','http.server',str(PORT)],cwd=ROOT_,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
errs=[];T0=time.time()
SIG="JSON.stringify([window.UI&&UI.current,window.UI&&UI.focused,document.body.classList.contains('in-screen'),!!(window.Transitions&&Transitions.busy),!!(window.CardInfo&&CardInfo.open)])"
def cur(pg):idle(pg);return pg.evaluate("UI.current&&(typeof UI.current==='string'?UI.current:JSON.stringify(UI.current))")
def idle(pg):
  for _ in range(120):
    if not pg.evaluate("!!(window.Transitions&&Transitions.busy)"):return
    pg.wait_for_timeout(25)
def key(pg,k,n=1,w=None,until=900):
  """press, then wait until the screen/focus changes (up to `until` ms); w forces a fixed wait instead"""
  for _ in range(n):
    idle(pg);before=pg.evaluate(SIG);pg.keyboard.press(k)
    if w is not None:pg.wait_for_timeout(w);continue
    t=time.time()
    while (time.time()-t)*1000<until:
      pg.wait_for_timeout(25)
      if pg.evaluate(SIG)!=before:break
    pg.wait_for_timeout(40);idle(pg)
for _ in range(40):
  try:
    import urllib.request;urllib.request.urlopen(f'http://localhost:{PORT}/index.html',timeout=.3);break
  except Exception:time.sleep(.05)
with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':1280,'height':800})
  pg.on('console',lambda m: errs.append(m.text) if m.type=='error' and '404' not in m.text else None)
  pg.on('pageerror',lambda e: errs.append(str(e)))
  # test settings: no transitions, no TURN banner (saved settings merge over DEF; movev:2 keeps the movement migration quiet)
  pg.add_init_script("localStorage.setItem('gridFeelLab.v1',JSON.stringify({movev:2,trans:'off',turnBanner:false}))")
  pg.goto(f'http://localhost:{PORT}/index.html')
  pg.wait_for_function("window.UI&&UI.current==='menu'",timeout=8000)
  pg.wait_for_timeout(300);pg.keyboard.press('Space')   # skip the opening (it takes 7 s); the press must not also start a run
  pg.wait_for_function("!document.querySelector('.ui-s.is-intro:not(.is-ready)')",timeout=4000)
  if pg.evaluate("UI.current")!='menu':errs.append('skipping the opening also chose a menu item')
  shot=lambda n:pg.screenshot(path=f'{ROOT_}/qa/run_{n}.png',clip={'x':40,'y':60,'width':860,'height':490})
  print('1',cur(pg));shot('01_menu')
  key(pg,'Space');print('2',cur(pg));shot('02_oath')
  key(pg,'Space');print('3',cur(pg))
  key(pg,'Space');print('4',cur(pg),pg.evaluate("JSON.stringify(__run()&&{deck:__run().deck.length,relics:__run().relics,floor:__run().floor})"))
  for i in range(3):
    if pg.evaluate("__run()&&__run().floor")==1 and cur(pg)!='map':key(pg,'Space')
  shot('04_map');print('5',cur(pg))
  if QUICK and not LOSE:   # a short road that still visits every kind of floor: fight > pedlar > event > campfire > boss
    pg.evaluate("""(()=>{const r=__run(),R=r.map.rows,boss=R[R.length-1][0].id,ty=['fight','shop','event','camp'];
      for(let i=1;i<=4;i++)R[i].forEach(n=>{n.type=ty[i-1];if(i===4)n.next=[boss]})})()""")
  played=[0]
  def fight(label):
    pg.wait_for_function("!document.body.classList.contains('in-screen')",timeout=5000);pg.wait_for_timeout(150)
    if played[0] and not LOSE:   # later fights: the testing skip (N), which ends the fight as a win
      key(pg,'KeyN',w=60)
      pg.wait_for_function("document.body.classList.contains('in-screen')",timeout=8000);idle(pg);return
    played[0]=1
    for k in ['Space','ArrowRight','Space','Enter']:key(pg,k,1,w=80)   # pick cards in the draft, then fight
    pg.wait_for_timeout(300);shot(label)
    if LOSE: pg.evaluate("(()=>{const d=Engine.debug();d.P.hp=1;d.E.atkCd=0})()")
    else: pg.evaluate("Engine.debug().E.hp=1")
    for _ in range(160 if LOSE else 80):
      if LOSE: pg.evaluate("(()=>{const d=Engine.debug();d.P.r=d.E.r;d.P.y=d.E.r;d.P.inv=0;d.P.block=false;if(!d.warns.length)d.E.atkCd=Math.min(d.E.atkCd,0)})()")   # keep it attacking until a hit lands
      else:
        pg.evaluate("(()=>{const d=Engine.debug();d.E.c=3;d.E.x=3;d.E.r=d.P.r;d.E.y=d.P.r;d.P.c=2;d.P.x=2;if(!d.hand.some(x=>x))d.hand[0]='cleave'})()")
        for k in ('Digit1','Space','Digit2','Digit3'):pg.keyboard.press(k);pg.wait_for_timeout(30)
      pg.wait_for_timeout(120)
      if pg.evaluate("document.body.classList.contains('in-screen')"):break
    idle(pg)
  key(pg,'Space');print('6 entered',pg.evaluate("(()=>{const r=__run();const n=r.map.rows.flat().find(x=>x.id===r.node);return n&&n.type})()"))
  if LOSE:
    fight('05_fight');print('7',cur(pg));shot('06_after_fight')
    res=pg.evaluate("(JSON.parse(localStorage.getItem('gridSlice.history.v1')||'[]')[0]||{}).result")
    print('result',res)
    if res!='defeat':print('enemy',pg.evaluate("(()=>{try{const d=Engine.debug();return d.E.def.id+' hp '+d.P.hp+' warns '+d.warns.length}catch(e){return '?'}})()"))
    if res!='defeat':errs.append(f'lose run ended in {res}, not defeat')
    key(pg,'ArrowDown',8,w=60);key(pg,'Space');print('menu?',cur(pg))
  else:
    seen=['map:fight'];fights=0
    fight('05_fight');fights+=1
    for step in range(260):   # the road branches at random: handle whatever screen comes up until the run ends
      c=cur(pg)
      if c=='summary':break
      if c=='map':
        if 'map2' not in seen:shot('07_map2');seen.append('map2')
        seen.append('map:'+pg.evaluate("(()=>{const r=__run();const n=r.map.rows.flat().find(x=>x.id===(UI.focused||'').slice(1));return n?n.type:'?'})()"));key(pg,'Space');continue
      if not pg.evaluate("document.body.classList.contains('in-screen')"):
        fight('11_boss' if seen and seen[-1]=='map:boss' else '10b_fight');fights+=1;continue
      if c not in seen:shot('x_'+c);seen.append(c)
      if c=='shop':key(pg,'Space');key(pg,'KeyL');key(pg,'Space');continue
      if c=='attrs':key(pg,'KeyL');continue
      key(pg,'Space')
    print('road',' > '.join(x[4:] for x in seen if x.startswith('map:')))
    print('screens',sorted(set(x for x in seen if not x.startswith('map'))),'fights',fights)
    res=pg.evaluate("(JSON.parse(localStorage.getItem('gridSlice.history.v1')||'[]')[0]||{}).result")
    print('12',cur(pg),res);shot('12_summary')
    if res!='victory':errs.append(f'win run ended in {res}, not victory')
    key(pg,'ArrowDown',10,w=40);key(pg,'Space');print('13',cur(pg))
    for _ in range(5):                       # down to History (a win unlocks the Ascension item above it)
      if pg.evaluate("UI.focused")=='hist':break
      key(pg,'ArrowDown')
    key(pg,'Space');c=cur(pg);print('14',c);shot('13_history')
    if c!='history':errs.append(f'menu > History opened {c}')
  b.close()
srv.terminate()
print(f'{"lose" if LOSE else "win"} run{" (quick)" if QUICK else ""}: {time.time()-T0:.1f} s')
print('ERRORS',errs)
