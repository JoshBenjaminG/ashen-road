import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Rewards, relic mods, upgrades, curses. Relics are injected into __run().relics on the map (stated in report) so each mod can be measured.
Positions are lined up by writing E.c/E.r/P.c when measuring card damage (stated)."""
import sys, json, time
sys.path.insert(0, ROOT_+'/tools/review')
from common import *

def enter_fight(c, relics=None, deck=None, hp=None, floor=None):
    pg = c.pg
    js = []
    if relics is not None: js.append(f"r.relics={json.dumps(relics)};")
    if deck is not None: js.append(f"r.deck={json.dumps(deck)};")
    if hp is not None: js.append(f"r.hp={hp};")
    if floor is not None: js.append(f"r.floor={floor};")
    pg.evaluate("(()=>{const r=__run();" + ''.join(js) + "})()")
    pg.evaluate("UI.input('go')"); c.wait_fight()

def abandon(c):
    if c.lab()['draft']: c.key('Enter', w=200)
    c.key('Escape', w=200); c.pg.click('#quit'); c.pg.wait_for_timeout(400); c.key('Space')

def line_up(pg):
    pg.evaluate("(()=>{const d=Engine.debug();d.E.c=3;d.E.x=3;d.E.fx=3;d.E.mt=1;d.E.r=d.P.r;d.E.y=d.P.r;d.E.fy=d.P.r;d.P.c=2;d.P.x=2;d.P.fx=2;d.E.moveCd=99999;d.E.atkCd=99999})()")

def wait_parry(c, timeout=25):
    """Run bot as a parry dummy until the readout shows one parry; return snapshots just before/after."""
    pg = c.pg
    pg.evaluate("""window.__pw=null;(()=>{let last=null;const iv=setInterval(()=>{const d=Engine.debug();const n=+document.getElementById('s-par').textContent.split('/')[0];
      if(last&&n>last.n){window.__pw={before:last,after:{n,hp:d.P.hp,post:d.E.post,energy:d.energy,broken:d.E.broken,brokenMax:d.E.brokenMax}};clearInterval(iv)}
      last={n,hp:d.P.hp,post:d.E.post,energy:d.energy}},5)})()""")
    pg.evaluate("__bot.start({attack:false,dodgeMove:false})")
    t0 = time.time()
    while time.time() - t0 < timeout:
        r = pg.evaluate("window.__pw")
        if r: pg.evaluate("__bot.stop()"); return r
        pg.wait_for_timeout(100)
    pg.evaluate("__bot.stop()")
    return None

out = {}
with sync_playwright() as p:
    c = Ctx(p); pg = c.pg
    # ---------- 1. real reward pick (card) changes the next fight ----------
    c.start_run(0, None)
    c.key('Space'); c.wait_fight(); c.cheat_win(); c.wait_screen('reward')
    offered = pg.evaluate("[...document.querySelectorAll('[data-f^=c]')].map(b=>b.dataset.entry)")
    c.click('[data-f=c0]')
    r = c.run(); took = offered[0]
    print('reward offered', offered, 'took', took, 'deck has it', took in r['deck'], 'len', len(r['deck']))
    enter_fight(c, floor=3)  # boss
    dl = pg.evaluate("document.getElementById('decklist').innerText")
    info = pg.evaluate("document.getElementById('draftInfo').textContent")
    drafted = pg.evaluate("Engine.debug().draft.hand")
    name = pg.evaluate(f"Engine.cardDef('{took}').n")
    print('next fight decklist mentions', name, name in dl, '| draftInfo', info, '| dealt', drafted)
    out['rewardCard'] = {'offered': offered, 'took': took, 'inEngineDeck': name in dl, 'draftInfo': info}
    abandon(c)
    # relic via real reward
    c.start_run(0, None)
    c.key('Space'); c.wait_fight(); c.cheat_win(); c.wait_screen('reward')
    rel = pg.evaluate("(()=>{const b=document.querySelector('[data-f=relic]');return b&&b.getAttribute('aria-label')})()")
    c.click('[data-f=relic]')
    print('relic picked via reward', rel, c.run()['relics'])
    out['rewardRelic'] = {'label': rel, 'relics': c.run()['relics']}
    abandon_needed = True
    enter_fight(c, floor=3); abandon(c)

    # ---------- 2. relic mods ----------
    # A: energyStart, dealt, flaskHeal, energyMax+maxHp, regenMult
    c.start_run(0, None)
    pg.evaluate("(()=>{})()")
    enter_fight(c, relics=['ember_locket', 'seers_lens', 'cracked_gourd', 'emberheart'], hp=100)
    L = c.lab(); d = pg.evaluate("({dealt:Engine.debug().draft.hand.length,pips:document.querySelectorAll('#en .pip').length})")
    print('A start energy', L['energy'], 'dealt', d['dealt'], 'pips', d['pips'], 'flasks', L['flasks'], 'hp', L['hp'])
    c.key('Enter', w=50)
    pg.evaluate("(()=>{const d=Engine.debug();d.E.atkCd=99999;d.E.moveCd=99999})()")
    e0 = pg.evaluate("Engine.debug().energy"); t0 = pg.evaluate("performance.now()")
    pg.wait_for_timeout(1500)
    e1 = pg.evaluate("Engine.debug().energy"); t1 = pg.evaluate("performance.now()")
    regen_rate = (e1 - e0) / ((t1 - t0) / 1000)
    hp0 = c.lab()['hp']; c.key('KeyF', w=1300); hp1 = c.lab()['hp']
    print('A regen energy/s', round(regen_rate, 3), '(base 0.667, expected 0.784)', 'flask heal', hp1 - hp0, '(expected 80)')
    out['relicA'] = {'energyStart': L['energy'], 'dealt': d['dealt'], 'regenPerSec': regen_rate, 'flaskHeal': hp1 - hp0}
    abandon(c)
    # energyMax + maxHp (boss relic, not obtainable in the slice)
    c.start_run(0, None)
    pg.evaluate("(()=>{})()")
    # gainRelic is the only path that applies maxHp; injecting won't apply it, so check engine side only
    enter_fight(c, relics=['revenant_cinder'])
    print('cinder pips', pg.evaluate("document.querySelectorAll('#en .pip').length"))
    out['cinderPips'] = pg.evaluate("document.querySelectorAll('#en .pip').length")
    abandon(c)
    # B: parry mods on the gravepicker / conscript
    for relics in [[], ['oath_ring', 'warden_seal', 'black_censer']]:
        c.start_run(1 if relics else 0, None)  # Pyre (ember locket) vs Vanguard (oath ring) starter relics get overwritten by injection below
        enter_fight(c, relics=relics, hp=150)
        c.key('Enter', w=100)
        enemy = c.lab()['enemy']
        pw = wait_parry(c)
        print('B relics', relics, 'enemy', enemy, 'parry', pw)
        out[f"parry_{'+'.join(relics) or 'none'}"] = {'enemy': enemy, 'pw': pw}
        abandon(c)
    # C: breakMs and winHeal
    c.start_run(2, None)
    enter_fight(c, relics=['headsmans_hood', 'gravedigger_coin'], hp=100)
    c.key('Enter', w=100); enemy = c.lab()['enemy']
    pg.evaluate("Engine.debug().E.post=99")  # stated: one parry away from a break
    pw = wait_parry(c)
    bdef = pg.evaluate(f"Engine.enemyDef('{enemy}').breakMs||2000")
    print('C', enemy, 'brokenMax', pw and pw['after'].get('brokenMax'), 'def breakMs', bdef, '(+800 expected)')
    out['breakMs'] = {'enemy': enemy, 'brokenMax': pw and pw['after'].get('brokenMax'), 'def': bdef}
    hpb = c.lab()['hp']
    c.cheat_win(); c.wait_screen('reward')
    print('C winHeal: fight hp', hpb, '-> run hp', c.run()['hp'], c.run()['log'][-1]['text'])
    out['winHeal'] = {'before': hpb, 'after': c.run()['hp']}
    c.click('[data-f=skip]')
    enter_fight(c, floor=3); abandon(c)

    # ---------- 3. upgraded cards ----------
    c.start_run(0, None)
    enter_fight(c, deck=['cleave+'] * 3 + ['cleave'] * 3 + ['lunge+'] * 2 + ['lunge'] * 2)
    names = pg.evaluate("[...document.querySelectorAll('#dhand .card b')].map(b=>b.textContent+' '+(b.nextElementSibling?b.nextElementSibling.textContent:''))")
    print('draft shows', names)
    c.key('Enter', w=100)
    res = {}
    for card in ['cleave+', 'cleave', 'lunge+', 'lunge']:
        pg.evaluate(f"(()=>{{const d=Engine.debug();d.hand[0]='{card}';d.energy=5}})()"); line_up(pg)
        pg.wait_for_timeout(250)
        h0 = pg.evaluate("Engine.debug().E.hp"); en0 = pg.evaluate("Engine.debug().energy")
        c.key('Digit1', w=400)
        h1 = pg.evaluate("Engine.debug().E.hp"); en1 = pg.evaluate("Engine.debug().energy")
        res[card] = {'dmg': h0 - h1, 'cost': round(en0 - en1, 2)}
    print('upgrade numbers', res)
    out['upgrades'] = res
    hand_html = pg.evaluate("(()=>{Engine.debug().hand[2]='cleave+';return 1})()"); pg.wait_for_timeout(100)
    abandon(c)

    # ---------- 4. curses ----------
    c.start_run(0, None)
    enter_fight(c, deck=['dread', 'rust', 'dread', 'cleave', 'cleave', 'cleave', 'cleave', 'cleave'])
    dr = pg.evaluate("Engine.debug().draft.hand")
    c.shot('1280_draft_curses')
    # pick everything into the hand, including curses
    for k in ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5']: c.key(k, w=80)
    c.key('Enter', w=300)
    hand = pg.evaluate("Engine.debug().hand")
    curse_slots = [i for i, x in enumerate(hand) if x in ('dread', 'rust')]
    en0 = pg.evaluate("Engine.debug().energy")
    for i in curse_slots: c.key(f'Digit{i+1}', w=250)
    hand2 = pg.evaluate("Engine.debug().hand"); en1 = pg.evaluate("Engine.debug().energy")
    c.shot('1280_fight_curses_in_hand')
    print('curses: draft', dr, 'hand', hand, 'after pressing curse slots', hand2, 'energy', en0, '->', en1)
    out['curses'] = {'draft': dr, 'hand': hand, 'after': hand2}
    # play all non-curse, wait for focus ready, refocus: do curses ever leave?
    pg.evaluate("(()=>{const d=Engine.debug();d.E.atkCd=99999;d.energy=5})()")
    for i, x in enumerate(hand2):
        if x and x not in ('dread', 'rust'): c.key(f'Digit{i+1}', w=250)
    pg.wait_for_timeout(8500)
    pg.keyboard.down('KeyF'); pg.wait_for_timeout(1400); pg.keyboard.up('KeyF'); pg.wait_for_timeout(200)
    dr2 = pg.evaluate("({open:__lab().draft,draft:Engine.debug().draft.hand,hand:Engine.debug().hand})")
    print('second draft', dr2)
    out['curses2'] = dr2
    c.key('Enter', w=200)
    abandon(c)
    dump('t4_rewards', out)
    print('ERRS', c.errs, 'WARNS', c.warns)
    c.close()
