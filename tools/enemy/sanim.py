"""Gravepicker: every animation frame (name, pose, ms)."""
import math, numpy as np
from anim import lerp_pose
from scav import REST, tip_pt, hook_pt
exec(open('sposes.py').read())
I = dict(REST, **P['idle'])
def mix(a, b, t, **over):
    d = lerp_pose(dict(REST, **a), dict(REST, **b), t); d.update(over); return d
def smear(fn, a, b, t0=0., t1=.9, n=9):
    A = dict(REST, **a); B = dict(REST, **b)
    return [fn(lerp_pose(A, B, t0 + (t1 - t0)*i/(n - 1))) for i in range(n)]
def idle_k(i):
    c = math.cos(2*math.pi*i/6); s_ = math.sin(2*math.pi*i/6); b = (1 - c)/2
    G = np.array(I['G']) + np.array([.2*s_, .35*b, 0])
    return dict(I, breath=b, ph=I['ph'] - .35*b, head=I['head'] - 4*s_, lean=I['lean'] + 1.5*b, G=tuple(G),
                wa=I['wa'] + 1.5*s_, capeSw=2.5*s_, cape=1.5*b, eye=.7 + .3*c)
JW = P['jwind']; JWH = dict(JW, G=(-10.6, 18.9, 5.5), wa=JW['wa'] + 2, lean=JW['lean'] - 2, head=JW['head'] - 4, breath=.6, capeSw=5)
JB = P['jab']
RW = P['rwind']; RWH = dict(RW, wa=RW['wa'] + 5, G=(-3.0, 26.8, 4.5), ph=17.3, head=RW['head'] - 4, breath=.6)
RMID = dict(lean=30, spine=10, head=-22, ph=15.4, px=.4, twist=0, G=(0.0, 22.0, 4.6), wa=14, wy=-6, rs=5, ls=14, cape=4)
RK = P['rake']; HU = P['hurt']; KN = P['kneel']
ANIMS = {
 'idle': [('idle%d' % i, idle_k(i), 180) for i in range(6)],
 'wind': [('wind1', mix(I, JW, .5), 100), ('wind2', JW, 120), ('windhold', JWH, 120)],
 'strike': [('jab1', mix(JW, JB, .72, wa=8), 50), ('jab2', JB, 110),
            ('jab3', dict(JB, px=JB['px'] - .3, lean=JB['lean'] - 2, breath=.4), 60), ('jrec', mix(JB, I, .5), 140)],
 'rwind': [('rwind1', mix(I, RW, .5), 100), ('rwind2', RW, 120), ('rwindhold', RWH, 120)],
 'rstrike': [('rake1', dict(RMID, smear=smear(hook_pt, RW, RMID, .1, .9)), 70), ('rake2', dict(RK, smear=smear(hook_pt, RMID, RK, 0, .9)), 110),
             ('rake3', dict(RK, ph=RK['ph'] - .3, head=RK['head'] + 3, capeSw=-3), 60), ('rrec', mix(RK, I, .5), 150)],
 'hurt': [('hurt', HU, 110), ('hurt_rec', mix(HU, I, .5), 120)],
 'broken': [('kneel_in', mix(I, KN, .5), 120), ('kneel', KN, 400), ('kneel2', dict(KN, breath=1.0, head=KN['head'] + 5, eye=.1, capeSw=2), 400)],
 'move': [('move', P['move'], 120)],
}
ID = 'gravepicker'
CYCLE = [('wind', 'strike', 620), ('rwind', 'rstrike', 780)]
