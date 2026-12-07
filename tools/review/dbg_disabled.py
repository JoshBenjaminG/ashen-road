import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
import sys;sys.path.insert(0,ROOT_+'/tools/review')
exec(open('t3_events.py').read().split("results = []")[0])
with sync_playwright() as p:
    c=Ctx(p);pg=c.pg
    setup_event(c,'ember_keeper',30)
    print(pg.evaluate("[...document.querySelectorAll('.ui-choice')].map(b=>b.outerHTML.slice(0,200))"))
    print(c.focused())
    c.key('Space',w=200);print(c.cur())
    try:
        pg.click('[data-f=c0]',timeout=3000)
    except Exception as e: print(str(e)[-600:])
    c.close()
