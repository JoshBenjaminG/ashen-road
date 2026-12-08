"""Cindermarch Captain: every animation frame (name, pose, ms). Reuses the conscript's two-handed poses."""
import math, numpy as np
from anim import lerp_pose
from captain import REST, head_pt
exec(open('cposes.py').read())
I = dict(REST, **P['idle'])
def mix(a, b, t, **over):
    d = lerp_pose(dict(REST, **a), dict(REST, **b), t); d.update(over); return d
def smear(a, b, t0=0., t1=.9, n=9):
    A = dict(REST, **a); B = dict(REST, **b)
    return [head_pt(lerp_pose(A, B, t0 + (t1 - t0)*i/(n - 1))) for i in range(n)]
def idle_k(i):
    c = math.cos(2*math.pi*i/6); s_ = math.sin(2*math.pi*i/6); b = (1 - c)/2      # 0..1..0 breath
    G = np.array(I['G']) + np.array([.15*s_, .5*b, 0])
    return dict(I, breath=b, ph=I['ph'] - .25*b, head=I['head'] + 2.5*b, lean=I['lean'] + 1.2*b, G=tuple(G),
                wa=I['wa'] - 2.0*b, tab=2.5*s_, tabB=-2*s_, eye=.75 + .25*c)
W2 = P['wind']
WH = dict(W2, wa=W2['wa'] + 6, G=(-4.6, 39.0, 5.6), lean=-7, head=-6, breath=.6, ph=21.0)
S1 = P['strike1']; IM = P['impact']
SW = P['swind']; SWH = dict(SW, twist=46, G=(-3.0, 19.6, 7.3), wy=156, ph=17.5, breath=.5)
SMID = dict(lean=14, spine=2, twist=4, head=2, ph=17.4, px=.6, G=(5.5, 17.5, 5.5), wa=-8, wy=40, roll=80, rs=9, ls=3, tab=6,
            poleAR=(-.6, -1, .3), poleAL=(-.4, -1, -.6))
SS = P['sstrike']
HU = P['hurt']; KN = P['kneel']
MOVE = dict(I, ph=21.0, fLy=2.2, fL=3.6, fR=-3.2, lean=12, tab=-8, tabB=-6, G=(5.0, 18.5, 3.0))
ANIMS = {
 'idle': [('idle%d' % i, idle_k(i), 200) for i in range(6)],
 'wind': [('wind1', mix(I, W2, .5), 100), ('wind2', W2, 120), ('windhold', WH, 120)],
 'strike': [('strike1', dict(S1, smear=smear(W2, S1, .1, .92)), 70), ('strike2', dict(IM, smear=smear(S1, IM, 0, .88)), 110),
            ('strike3', dict(IM, ph=IM['ph'] - .4, head=IM['head'] + 3, breath=.3), 60), ('rec', mix(IM, I, .5), 150)],
 'swind': [('swind1', mix(I, SW, .55, wy=118, wa=0, roll=60, G=(1.0, 19.0, 6.5)), 100), ('swind2', SW, 120), ('swindhold', SWH, 120)],
 'sstrike': [('sstrike1', dict(SMID, smear=smear(SW, SMID, .15, .9)), 70), ('sstrike2', dict(SS, smear=smear(SMID, SS, 0, .9)), 110),
             ('sstrike3', dict(SS, ph=SS['ph'] - .3, head=SS['head'] + 3), 60), ('srec', mix(SS, I, .5), 150)],
 'hurt': [('hurt', HU, 110), ('hurt_rec', mix(HU, I, .5), 120)],
 'broken': [('kneel_in', mix(I, KN, .55, roll=110, wa=-62), 120), ('kneel', KN, 400), ('kneel2', dict(KN, breath=1.0, head=KN['head'] + 4, eye=.15), 400)],
 'move': [('move', MOVE, 130)],
}
ID = 'captain'
CYCLE = [('wind', 'strike', 850), ('swind', 'sstrike', 900)]
