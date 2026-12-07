import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Honest fights: the in-page bot (bot.js) plays with keyboard events only. No HP/position writes.
The first enemy is chosen with a one-shot Math.random stub on entering the fight floor. Starter: argv[2] index (default 0 Vanguard)."""
import sys, json, time
sys.path.insert(0, ROOT_+'/tools/review')
from common import *

enemy_idx = int(sys.argv[1]) if len(sys.argv) > 1 else 0
starter = int(sys.argv[2]) if len(sys.argv) > 2 else 0
opts = json.loads(sys.argv[3]) if len(sys.argv) > 3 else {}
tag = f"e{enemy_idx}s{starter}" + ('_' + '_'.join(f'{k}{v}' for k, v in opts.items()) if opts else '')

def honest_fight(c, label, limit=300):
    pg = c.pg
    hp0 = c.run()['hp']; t0 = time.time()
    pg.evaluate(f"__bot.start({json.dumps(opts)})")
    shots = 0; p2shot = False; maxlen = 0
    while time.time() - t0 < limit:
        if c.in_screen(): break
        L = pg.evaluate("({w:Engine.debug().warns.length,p2:!!Engine.debug().E.p2,ehp:Engine.debug().E.hp})")
        if L['w'] and shots < 1 and time.time() - t0 > 4:
            c.shot(f'1280_combat_{label}_{tag}_telegraph'); shots += 1
        if L['p2'] and L['w'] and not p2shot:
            c.shot(f'1280_combat_{label}_{tag}_phase2'); p2shot = True
        pg.wait_for_timeout(250)
    dur = time.time() - t0
    st = pg.evaluate("__bot.stats")
    pg.evaluate("__bot.stop()")
    c.pg.wait_for_timeout(500)
    r = c.run()
    hp1 = r['hp'] if r else None
    logline = (r['log'] if r else c.hist()[0]['log'])
    fl = [l for l in logline if l['type'] in ('fight', 'boss')][-1]
    atk = {}
    for a in st['attacks']:
        k = f"{a['id']}{'(rep%d)' % a['rep'] if a['rep'] else ''}{' p2' if a['p2'] else ''}"
        atk[k] = atk.get(k, 0) + 1
    res = {'label': label, 'secs': round(dur, 1), 'hpBefore': hp0, 'hpAfter': hp1 if hp1 is not None else 0, 'log': fl['text'],
           'attacks': atk, 'botParryTries': st['parryTries'], 'moves': st['moves'], 'cards': st['cards'], 'flasks': st['flasks'], 'focus': st['focus'], 'drafts': st['drafts']}
    print(json.dumps(res))
    return res

with sync_playwright() as p:
    c = Ctx(p); pg = c.pg
    c.start_run(starter, None)
    pg.evaluate(f"(()=>{{const r=Math.random;Math.random=()=>{{Math.random=r;return {enemy_idx}*.5+.25}};UI.input('go')}})()")
    c.wait_fight()
    out = [honest_fight(c, 'fight1')]
    if c.cur() == 'reward':
        c.click('[data-f=c0]')
        pg.evaluate("""(()=>{const ids=Object.values(CONTENT.events).map(e=>e.id);const k=ids.indexOf('drowned_bells');
          const r=Math.random;Math.random=()=>{Math.random=r;return (k+.5)/ids.length};UI.input('go')})()""")
        c.pg.wait_for_timeout(400); c.click('[data-f=c2]'); c.key('Space')
        c.key('Space'); c.wait_fight()
        out.append(honest_fight(c, 'boss', limit=240))
    c.pg.wait_for_timeout(800)
    print('final screen', c.cur())
    dump(f't5_{tag}', out)
    print('ERRS', c.errs, 'WARNS', c.warns)
    c.close()
