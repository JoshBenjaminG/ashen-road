import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Write js/content/enemies.js from the sheet metadata produced by build_sheet.py."""
import json
M = {k: json.load(open('%s_meta.json' % k)) for k in ('conscript', 'gravepicker', 'keybearer', 'sapper', 'lancer', 'captain')}
def sheet(k):
    m = M[k]; return dict(sheet='assets/enemy_%s.png' % k, w=m['w'], h=m['h'], ax=m['ax'], foot=m['foot'], cols=m['cols'], frames=m['frames'])
E = {}
# Tuning (Battle Network-style pressure): short gaps, row attacks that line up with you first, shockwaves that run down the
# row, follow-ups that re-aim at the panel you moved to, panel hazards, and some enemies that punish a raised flask.
# A step takes 218 ms and the hitbox switches 50 ms in, so a one-step escape needs about 300 ms after you react:
# tools/enemy/fairness.js checks every attack against that. See CONTRACT.md "Enemy attacks".
E['conscript'] = dict(id='conscript', name='Hollow Conscript', hp=340, tier='normal', **sheet('conscript'),
  anim=dict(idle=dict(frames=['idle%d' % i for i in range(6)], ms=200), wind=['wind1', 'wind2', 'windhold'],
            strike=[['strike1', 70], ['strike2', 110], ['strike3', 60], ['rec', 150]],
            hurt=['hurt', 'hurt_rec'], broken=['kneel_in', 'kneel', 'kneel2'], move='move'),
  move=dict(every=[1600, 2800], ms=170), gap=[1500, 2300], postureMult=1.15, breakMs=2200, punish=650,
  attacks=[
    dict(id='chop', name='Overhead Chop', w=3, pattern='target', windup=640, dmg=26, parryable=True, kind='physical', range='melee', fx='slash'),
    dict(id='quake', name='Quaking Cleave', w=3, pattern='wave', seek=True, travel=230, windup=660, dmg=22, parryable=True, kind='physical',
         range='melee', fx='slash',
         anim=dict(wind=['swind1', 'swind2', 'swindhold'], strike=[['sstrike1', 70], ['sstrike2', 110], ['sstrike3', 60], ['srec', 150]])),
  ],
  phase2=dict(at=.5, gapMult=.85, banner='The conscript remembers its drill', attacks=[
    dict(id='twin_chop', name='Twin Chop', w=2, pattern='target', windup=600, dmg=18, parryable=True, kind='physical', range='melee', fx='slash',
         repeat=dict(n=2, gap=240)),
    dict(id='drill', name='Drill and Cleave', w=2, pattern='target', windup=620, dmg=20, parryable=True, kind='physical', range='melee', fx='slash',
         then=dict(id='drill_wave', name='Drill and Cleave', pattern='wave', row='player', travel=210, windup=560, dmg=20, parryable=True,
                   kind='physical', range='melee', fx='slash', gap=200,
                   anim=dict(wind=['swind1', 'swind2', 'swindhold'], strike=[['sstrike1', 70], ['sstrike2', 110], ['sstrike3', 60], ['srec', 150]])))]))
E['gravepicker'] = dict(id='gravepicker', name='Gravepicker', hp=290, tier='normal', **sheet('gravepicker'),
  anim=dict(idle=dict(frames=['idle%d' % i for i in range(6)], ms=180), wind=['wind1', 'wind2', 'windhold'],
            strike=[['jab1', 50], ['jab2', 110], ['jab3', 60], ['jrec', 140]],
            hurt=['hurt', 'hurt_rec'], broken=['kneel_in', 'kneel', 'kneel2'], move='move'),
  move=dict(every=[700, 1400], ms=120), gap=[1300, 2100], postureMult=1, breakMs=1900, punish=450,
  attacks=[
    dict(id='gaff_jab', name='Gaff Jab', w=3, pattern='target', windup=540, dmg=15, parryable=True, kind='physical', range='melee', fx='thrust',
         repeat=dict(n=1, gap=240)),
    dict(id='hook_rake', name='Hook and Pin', w=2, pattern='playerRow', windup=620, dmg=20, parryable=True, kind='physical', range='melee', fx='slash',
         anim=dict(wind=['rwind1', 'rwind2', 'rwindhold'], strike=[['rake1', 70], ['rake2', 110], ['rake3', 60], ['rrec', 150]]),
         then=dict(id='pin', name='Hook and Pin', pattern='playerCol', windup=520, dmg=16, parryable=True, kind='physical', range='melee', fx='thrust', gap=180)),
    dict(id='gaff_lunge', name='Grave Lunge', w=2, pattern='blink', windup=640, dmg=24, parryable=True, kind='physical', range='melee', fx='thrust',
         recovery=620, anim=dict(strike=[['jab1', 60], ['jab2', 120], ['jab3', 90], ['jrec', 350]])),
    dict(id='grave_dig', name='Open Graves', w=2, pattern='random3', windup=720, dmg=14, parryable=True, kind='physical', range='ranged', fx='thrust',
         leave=dict(k='hole', ms=5000)),
  ],
  phase2=dict(at=.5, gapMult=.85, banner='The gravepicker grows frantic', attacks=[
    dict(id='frantic_jabs', name='Frantic Jabs', w=2, pattern='target', windup=520, dmg=11, parryable=True, kind='physical', range='melee', fx='thrust',
         repeat=dict(n=3, gap=220))]))
E['keybearer'] = dict(id='keybearer', name='The Keybearer', hp=350, tier='normal', **sheet('keybearer'),
  anim=dict(idle=dict(frames=['idle%d' % i for i in range(6)], ms=220), wind=['wind1', 'wind2', 'windhold'],
            strike=[['strike1', 70], ['strike2', 110], ['strike3', 60], ['rec', 150]],
            hurt=['hurt', 'hurt_rec'], broken=['kneel_in', 'kneel', 'kneel2'], move='move'),
  move=dict(every=[1500, 2600], ms=160), gap=[1500, 2300], postureMult=1.0, breakMs=2100,
  attacks=[
    dict(id='key_slam', name='Key Slam', w=3, pattern='target', windup=620, dmg=26, parryable=True, kind='physical', range='melee', fx='slash',
         leave=dict(k='crack')),
    dict(id='key_sweep', name='Turning Sweep', w=2, pattern='enemyRow', seek=True, windup=640, dmg=22, parryable=True, kind='physical', range='melee', fx='slash',
         anim=dict(wind=['swind1', 'swind2', 'swindhold'], strike=[['sstrike1', 70], ['sstrike2', 110], ['sstrike3', 60], ['srec', 150]])),
    dict(id='through_door', name='Through the Door', w=2, pattern='blink', windup=660, dmg=26, parryable=True, kind='physical', range='melee', fx='slash',
         recovery=660),
    dict(id='lockfall', name='Lockfall', w=2, pattern='random4', windup=760, dmg=18, parryable=True, kind='physical', range='ranged', fx='shock',
         leave=dict(k='crack')),
  ],
  phase2=dict(at=.5, gapMult=.85, banner='Somewhere, a lock turns', attacks=[
    dict(id='turn_the_lock', name='Turn the Lock', w=2, pattern='cross', windup=760, dmg=22, parryable=True, kind='physical', range='ranged', fx='shock',
         then=dict(id='door_slam', name='Turn the Lock', pattern='target', windup=520, dmg=20, parryable=True, kind='physical', range='melee', fx='slash', gap=160))]))

# --- the conscript rig, re-dressed: the Cinder Sapper and the Ash Lancer (normals), the Cindermarch Captain (elite)
STD = lambda ms: dict(idle=dict(frames=['idle%d' % i for i in range(6)], ms=ms), wind=['wind1', 'wind2', 'windhold'],
            strike=[['strike1', 70], ['strike2', 110], ['strike3', 60], ['rec', 150]],
            hurt=['hurt', 'hurt_rec'], broken=['kneel_in', 'kneel', 'kneel2'], move='move')
SWEEP = dict(wind=['swind1', 'swind2', 'swindhold'], strike=[['sstrike1', 70], ['sstrike2', 110], ['sstrike3', 60], ['srec', 150]])
E['sapper'] = dict(id='sapper', name='Cinder Sapper', hp=320, tier='normal', **sheet('sapper'), anim=STD(210),
  move=dict(every=[1800, 3000], ms=180), gap=[1500, 2300], postureMult=1.1, breakMs=2200, punish=600,
  attacks=[
    dict(id='hammer_drop', name='Hammer Drop', w=3, pattern='target', windup=620, dmg=26, parryable=True, kind='physical', range='melee', fx='slash',
         leave=dict(k='crack')),
    dict(id='cinder_quake', name='Cinder Quake', w=3, pattern='wave', seek=True, travel=220, windup=640, dmg=22, parryable=True, kind='fire',
         range='melee', fx='flame', leave=dict(k='fire', ms=1600), anim=SWEEP),
    dict(id='charge_toss', name='Blasting Charges', w=2, pattern='random3', windup=760, dmg=16, parryable=False, kind='fire', range='ranged',
         fx='flame', leave=dict(k='fire', ms=2000)),
  ],
  phase2=dict(at=.5, gapMult=.85, banner='The sapper lights the long fuse', attacks=[
    dict(id='double_quake', name='Double Quake', w=2, pattern='wave', seek=True, travel=200, windup=620, dmg=18, parryable=True, kind='fire',
         range='melee', fx='flame', anim=SWEEP,
         then=dict(id='double_quake2', name='Double Quake', pattern='wave', row='player', travel=200, windup=520, dmg=18, parryable=True,
                   kind='fire', range='melee', fx='flame', gap=160, anim=SWEEP))]))
E['lancer'] = dict(id='lancer', name='Ash Lancer', hp=300, tier='normal', **sheet('lancer'), anim=STD(200),
  move=dict(every=[1100, 2000], ms=140), gap=[1400, 2200], postureMult=1.0, breakMs=2000,
  attacks=[
    dict(id='thrust_line', name='Long Thrust', w=3, pattern='playerRow', windup=600, dmg=22, parryable=True, kind='physical', range='melee', fx='thrust'),
    dict(id='lance_throw', name='Lance Throw', w=3, aligned=True, pattern='enemyRow', windup=500, dmg=20, parryable=True, kind='physical',
         range='ranged', fx='thrust'),
    dict(id='wall_of_points', name='Wall of Points', w=2, pattern='col2', windup=640, dmg=18, parryable=True, kind='physical', range='melee', fx='thrust',
         anim=SWEEP, then=dict(id='wall2', name='Wall of Points', pattern='col1', windup=480, dmg=18, parryable=True, kind='physical', range='melee',
         fx='thrust', gap=60, anim=SWEEP, then=dict(id='wall3', name='Wall of Points', pattern='col0', windup=480, dmg=18, parryable=True,
         kind='physical', range='melee', fx='thrust', gap=60, anim=SWEEP))),
    dict(id='lancer_lunge', name='Couched Lunge', w=2, pattern='blink', windup=640, dmg=24, parryable=True, kind='physical', range='melee', fx='thrust',
         recovery=600),
  ],
  phase2=dict(at=.5, gapMult=.85, banner='The lancer sets his feet', attacks=[
    dict(id='skewer', name='Skewer', w=2, pattern='playerRow', windup=560, dmg=18, parryable=True, kind='physical', range='melee', fx='thrust',
         then=dict(id='skewer2', name='Skewer', pattern='playerCol', windup=500, dmg=18, parryable=True, kind='physical', range='melee', fx='thrust', gap=120))]))
E['captain'] = dict(id='captain', name='Cindermarch Captain', hp=560, tier='elite', **sheet('captain'), anim=STD(220),
  move=dict(every=[1000, 1800], ms=140), gap=[1200, 2000], postureMult=.8, breakMs=1800, punish=450,
  attacks=[
    dict(id='brand_thrust', name='Branding Thrust', w=3, pattern='playerRow', windup=580, dmg=26, parryable=True, kind='physical', range='melee', fx='thrust',
         then=dict(id='brand2', name='Branding Thrust', pattern='target', windup=480, dmg=22, parryable=True, kind='physical', range='melee', fx='thrust', gap=120)),
    dict(id='cinder_march', name='Cinder March', w=2, pattern='col2', windup=620, dmg=20, parryable=True, kind='fire', range='melee', fx='flame',
         anim=SWEEP, leave=dict(k='fire', ms=1200),
         then=dict(id='march2', name='Cinder March', pattern='col1', windup=480, dmg=20, parryable=True, kind='fire', range='melee', fx='flame', gap=60,
         anim=SWEEP, then=dict(id='march3', name='Cinder March', pattern='col0', windup=480, dmg=20, parryable=True, kind='fire', range='melee', fx='flame',
         gap=60, anim=SWEEP))),
    dict(id='banner_wave', name='Banner of Ash', w=2, pattern='wave', seek=True, travel=190, windup=600, dmg=24, parryable=False, guard=False,
         kind='fire', range='ranged', fx='flame', leave=dict(k='fire', ms=1800)),
    dict(id='captain_lunge', name='Captain\'s Lunge', w=2, pattern='blink', windup=620, dmg=30, parryable=True, kind='physical', range='melee',
         fx='thrust', recovery=560),
    dict(id='captain_throw', name='Hurled Lance', w=2, aligned=True, pattern='enemyRow', windup=480, dmg=24, parryable=True, kind='physical',
         range='ranged', fx='thrust'),
  ],
  phase2=dict(at=.5, gapMult=.8, banner='The captain calls the march', attacks=[
    dict(id='judgement', name='Judgement', w=2, pattern='around', windup=820, dmg=30, parryable=True, kind='physical', range='melee', fx='slash',
         anim=SWEEP, then=dict(id='judgement2', name='Judgement', pattern='cross', windup=560, dmg=22, parryable=True, kind='fire', range='ranged',
         fx='flame', gap=160, leave=dict(k='crack')))]))
for e in E.values():
    names = set(e['frames']); a = e['anim']
    used = list(a['idle']['frames']) + a['wind'] + [f for f, _ in a['strike']] + a['hurt'] + a['broken'] + [a['move']]
    ats = list(e['attacks'] + e['phase2']['attacks'])
    i = 0
    while i < len(ats):
        if 'then' in ats[i]: ats.append(ats[i]['then'])
        i += 1
    for at in ats:
        if 'anim' in at: used += at['anim'].get('wind', []) + [f for f, _ in at['anim'].get('strike', [])]
        assert 480 <= at['windup'] <= 900 and 10 <= at['dmg'] <= 34, at
    miss = [f for f in used if f not in names]; assert not miss, miss
    unused = names - set(used); assert not unused, unused
js = ['window.CONTENT=window.CONTENT||{};',
      '// Normal and elite enemies. Generated by tools/enemy/gen_js.py from the sheet metadata; rerun it after re-rendering.',
      'CONTENT.enemies=Object.assign(CONTENT.enemies||{},{']
for k, e in E.items():
    frames = e.pop('frames'); body = json.dumps(e, separators=(',', ':'))
    body = body[:-1] + ',"frames":' + json.dumps(frames, separators=(',', ':')) + '}'
    js.append('  %s:%s,' % (k, body))
js[-1] = js[-1].rstrip(',')
js += ['});', "CONTENT.encounters={normal:['conscript','gravepicker','keybearer','sapper','lancer'],elite:['captain'],boss:['revenant']};", '']
open(ROOT_+'/js/content/enemies.js', 'w').write('\n'.join(js))
print(open(ROOT_+'/js/content/enemies.js').read()[:600])
