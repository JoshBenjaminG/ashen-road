"""The Hollow Conscript: a gaunt, hollowed foot soldier in a rusted kettle helm and a faded ochre tabard,
carrying a long bearded axe in both hands. Built facing +x, rendered flipped to face left.
Rig: planted-foot leg IK, chest lean/twist, the axe is posed directly (grip point + angles) and both
arms reach it by IK, so the hands never leave the haft."""
import math, numpy as np
from px3d import Model, mat, unit
from px import RAMPS
from rig import rz, ry, rax, ik, weapon_frame, frame as rframe, WARN

mat('c_rust', ['#0f0e14','#1b1a22','#2a2830','#3c3840','#524b4e','#6e6460','#918272'], spec=.5, amb=.14, rimc='#d8ccbc')
mat('c_drust', ['#0c0a0d','#191418','#29201f','#3d2c25','#55392a','#70482e'], spec=.3, amb=.12, rimc='#b89878')
mat('c_edge', ['#3b4257','#7f8ca0','#b4bfca','#e9eff0','#ffffff'], spec=1.2, amb=.35)
mat('c_gamb', ['#17110b','#2c2014','#45331c','#614a24','#80632e','#a0803c','#bf9e52'], amb=.2, rimc='#e8d08c')
mat('c_linen', ['#141114','#262022','#3a3133','#514544','#6b5c57','#887670','#a5938a'], amb=.2, rimc='#c4b4a6')
mat('c_tab', ['#1a1208','#33240e','#523a14','#76561c','#9c7524','#c29a3a','#dcbc5c'], amb=.2, rimc='#f2dc98')
mat('c_pants', ['#0d0b0e','#18141a','#251f26','#352c33','#463b40'], amb=.2)
mat('c_lea', ['#120c0d','#21161a','#33221b','#4a3224','#634430','#80593c'], amb=.2)
mat('c_smear', ['#6e5a3a','#b8a47e','#efe2c0'], emit=.5)
mat('c_skin', ['#141214','#2a2528','#433b3c','#5e5452','#7d716a','#9c8f84'], amb=.2, rimc='#c8bcb0')
mat('c_wood', 'wood', amb=.22)
mat('c_void', ['#050407','#0b090e'], emit=0)
mat('c_eye', ['#7a6a3a','#e8dca8','#fff8e0'], emit=1)

W, H = 150, 120          # render canvas (cropped later)
ANCHOR = (70, 108)       # final-image pixel of the point between the feet

REST = dict(px=0., ph=20.2, lean=8, spine=4, twist=0, head=6, breath=0.,
            fR=-4.2, fL=4.6, poleR=25, poleL=35,
            G=(6.5, 16.5, 3.0), wa=-28, wy=0., roll=0., rs=11., ls=3.,
            poleAR=(-.4, -1, .8), poleAL=(-.3, -1, -.6), LH=None,
            tab=0., tabB=0., eye=1.)

TH, SH = 11.2, 10.6
UA, FA = 8.0, 7.6
HAFT = 27.

def weapon(P):
    d, e = weapon_frame(P['wa'], P['wy'], P['roll'])
    G = np.array(P['G'], float); return d, e, G - d*P['rs']
def head_pt(P):
    d, e, butt = weapon(P); return butt + d*23.0 + e*4.6

def build(**kw):
    P = dict(REST); P.update(kw); m = Model()
    lean = P['lean']; tl = lean + P['spine']
    up = rz((0, 1, 0), -lean); fw = rz((1, 0, 0), -lean)
    pel = np.array([P['px'], P['ph'], 0.])
    # ---------- legs (planted IK)
    for side, fx, pa in ((1, P['fR'], P['poleR']), (-1, P['fL'], P['poleL'])):
        h = pel + np.array([0, -1.3, 3.2*side])
        tgt = np.array([fx, 2.3 + P.get('fRy' if side > 0 else 'fLy', 0.), 3.7*side])
        par = math.radians(pa); pole = np.array([math.cos(par), 0, math.sin(par)*side])
        pv = P.get('poleRv' if side > 0 else 'poleLv')
        if pv is not None: pole = np.array(pv, float)
        k, a = ik(h, tgt, TH, SH, pole, 'leg%d' % side)
        m.capsule(h, k, 2.2, 1.8, 'c_pants', group='leg%d' % side, k=1.0)
        m.capsule(k, a, 2.0, 1.6, 'c_lea', group='leg%d' % side, k=.6)
        for t in (.3, .6): q = k + (a - k)*t; m.capsule(q - (a-k)*.05, q + (a-k)*.05, 2.15 - t*.5, 2.15 - t*.5, 'c_pants')  # wrap bands
        m.sphere(k + np.array([.5, 0, 0]), 1.9, 'c_drust')   # rusty knee cop
        m.box(a + np.array([1.5, -1.25, 0]), (2.8, 1.05, 1.45), 'c_lea', rnd=.5)
        m.capsule(a + np.array([0, .2, 0]), a + np.array([0, 1.8, 0]), 1.75, 1.75, 'c_lea')
    # ---------- torso frame
    chest = pel + up*9.6 + np.array([0, P['breath']*.6, 0])
    tw = P['twist']
    cup = rz((0, 1, 0), -tl); cfw = rax(rz((1, 0, 0), -tl), cup, -tw); cz = rax(np.array([0, 0, 1.]), cup, -tw)
    # hips, belt
    m.box(pel + up*.4, (3.4, 2.3, 3.8), 'c_pants', axes=[fw, up, (0, 0, 1)], rnd=1.2)
    m.box(pel + up*2.7, (4.3, .7, 4.5), 'c_lea', axes=[fw, up, (0, 0, 1)], rnd=.45)
    # belly + gambeson chest
    m.ellipsoid(pel + up*5.2, (3.8, 3.8, 4.2), 'c_gamb', axes=[fw, up, (0, 0, 1)], group='torso', k=1.2)
    m.ellipsoid(chest, (4.5, 5.6, 5.0), 'c_gamb', axes=[cfw, cup, cz], group='torso', k=1.2)
    for yy in (-2.2, .4, 3.0):   # quilting seams
        m.box(chest + cfw*4.35 + cup*yy, (.3, .18, 3.6), 'c_void', axes=[cfw, cup, cz])
    # tabard: chest panel + two ragged hanging strips front, one behind
    sway = P['tab']
    for dz, ln, wd in ((1.7, 8.6, 1.6), (-1.7, 6.8, 1.5)):
        top = pel + fw*4.4 + up*2.2 + np.array([0, 0, dz])
        dd = rz((0, -1, 0), 8 + sway*(1.2 if dz > 0 else .8)); dd = unit(dd)
        nn = rz(dd, 90)
        m.box(top + dd*ln/2, (.32, ln/2, wd), 'c_linen', axes=[nn, dd, (0, 0, 1)], rnd=.25)
    top = pel - fw*4.0 + up*2.0; dd = unit(rz((0, -1, 0), -10 + P['tabB']))
    m.box(top + dd*3.6, (.32, 3.6, 3.2), 'c_linen', axes=[rz(dd, 90), dd, (0, 0, 1)], rnd=.25)
    # shoulders: rusted pauldron on the right (near) side only
    sh = {}
    for side in (1, -1):
        sh[side] = chest + cup*2.6 - cfw*.3 + cz*5.0*side
    m.ellipsoid(sh[1] + cup*.6 + cz*.9, (3.0, 1.7, 2.7), 'c_drust', axes=[rz(cfw, -10), rz(cup, -10), cz])
    m.ellipsoid(sh[1] - cup*.9 + cz*1.5, (2.5, 1.3, 2.1), 'c_drust', axes=[rz(cfw, -18), rz(cup, -18), cz])
    m.sphere(sh[-1] + cup*.6, 2.4, 'c_gamb')
    # ---------- head: gaunt grey face under a wide rusted kettle helm
    hl = tl + P['head']; hfw = rz((1, 0, 0), -hl); hup = rz((0, 1, 0), -hl)
    neck0 = chest + cup*4.2; head = chest + cup*7.0 + cfw*2.6
    m.capsule(neck0, head - hup*1.2, 1.55, 1.4, 'c_skin')
    m.ellipsoid(head - hup*.2, (2.9, 3.3, 2.7), 'c_skin', axes=[hfw, hup, (0, 0, 1)])
    m.ellipsoid(head + hfw*1.3 - hup*2.0, (1.8, 1.2, 1.9), 'c_skin', axes=[hfw, hup, (0, 0, 1)])   # jaw
    for z in (1.15, -1.15):
        m.sphere(head + hfw*2.35 + hup*.0 + np.array([0, 0, z]), .85, 'c_void')
        m.sphere(head + hfw*2.95 - hup*.1 + np.array([0, 0, z*1.1]), .5*P['eye'] + .2, 'c_eye')
    m.box(head + hfw*2.6 - hup*1.9, (.5, .22, 1.0), 'c_void', axes=[hfw, hup, (0, 0, 1)])
    m.ellipsoid(head + hup*1.8 - hfw*.2, (3.6, 2.6, 3.6), 'c_rust', axes=[hfw, hup, (0, 0, 1)])
    m.cyl(head + hup*1.25 - hfw*.3, hup, 5.6, .28, 'c_rust', rnd=.28)
    m.box(head + hup*4.1 - hfw*.2, (2.4, .5, .4), 'c_drust', axes=[hfw, hup, (0, 0, 1)], rnd=.3)   # comb
    # ---------- the axe
    d, e, butt = weapon(P); G = np.array(P['G'], float)
    sm = P.get('smear')
    if sm:
        n = len(sm)
        for i in range(n - 1):
            r0 = .3 + 1.7*(i/(n-1))**1.2; r1 = .3 + 1.7*((i+1)/(n-1))**1.2
            m.capsule(sm[i], sm[i+1], r0, r1, 'c_smear')
    m.capsule(butt, butt + d*HAFT, .72, .72, 'c_wood')
    m.sphere(butt, .95, 'c_drust')
    for s in (6.5, 15.):
        m.capsule(butt + d*(s - .5), butt + d*(s + .5), .9, .9, 'c_lea')
    hc = butt + d*23.2
    m.capsule(hc - d*2.4, hc + d*2.2, 1.15, 1.05, 'c_drust')          # socket
    side_ = d; n_ = np.cross(e, d)
    m.blade(hc - d*.4 + e*.6, e, side_, 5.6, 2.0, 3.9, .42, 'c_rust')   # main blade fans toward the edge
    m.blade(hc - d*1.6 + e*1.2, unit(e - d*.9), unit(d + e*.9), 4.8, 1.0, 1.7, .4, 'c_rust')   # beard
    m.blade(hc - d*.4 + e*5.85, e, side_, .55, 3.95, 4.0, .46, 'c_edge')    # honed edge
    m.capsule(hc - e*.8, hc - e*2.8 + d*.4, .8, .3, 'c_drust')       # back lug
    m.sphere(butt + d*(HAFT + .2), .9, 'c_drust')
    # ---------- arms reach the haft
    hands = {}
    RH = G
    LH = butt + d*P['ls'] if P['LH'] is None else np.array(P['LH'], float)
    for side, tgt, pole in ((1, RH, P['poleAR']), (-1, LH, P['poleAL'])):
        s0 = sh[side]
        el, hn = ik(s0, tgt, UA, FA, pole, 'arm%d' % side)
        m.capsule(s0, el, 1.95, 1.7, 'c_gamb', group='arm%d' % side, k=.7)
        m.capsule(el, hn, 1.6, 1.35, 'c_skin', group='arm%d' % side, k=.5)
        m.capsule(el + (hn - el)*.45, hn - (hn - el)*.08, 1.72, 1.55, 'c_lea')   # bracer wrap
        m.sphere(hn, 1.55, 'c_lea')
        hands[side] = hn
    return m

def frame(**kw):
    return rframe(build(**kw), W, H, ANCHOR, yaw=20, scale=1.35)
