"""The Cinder Sapper: a squat, broad siege-digger in a soot-black hood and a scorched leather apron, face hidden behind
a riveted iron mask with ember-lit slits, swinging a long sledge whose cracked iron head glows from the inside.
Same rig as the conscript (planted-foot IK, posed weapon, arms by IK). Built facing +x, rendered flipped to face left.
Rig: planted-foot leg IK, chest lean/twist, the axe is posed directly (grip point + angles) and both
arms reach it by IK, so the hands never leave the haft."""
import math, numpy as np
from px3d import Model, mat, unit
from px import RAMPS
from rig import rz, ry, rax, ik, weapon_frame, frame as rframe, WARN

mat('c_rust', ['#0f0e14','#1b1a22','#2a2830','#3c3840','#524b4e','#6e6460','#918272'], spec=.5, amb=.14, rimc='#d8ccbc')
mat('c_drust', ['#0c0a0d','#191418','#29201f','#3d2c25','#55392a','#70482e'], spec=.3, amb=.12, rimc='#b89878')
mat('c_edge', ['#3b4257','#7f8ca0','#b4bfca','#e9eff0','#ffffff'], spec=1.2, amb=.35)
mat('c_gamb', ['#141012','#221b1d','#30272a','#433836','#5a4b46','#76625a','#927a6e'], amb=.2, rimc='#d8b090')
mat('c_apron', ['#1a0e09','#2e1810','#4a2616','#6a361c','#8c4a26','#b06434','#c8804a'], amb=.22, rimc='#f0b880')
mat('c_glow', ['#5a1a08','#a0360e','#e06a1c','#ffb048','#fff0b0'], emit=.85)
mat('c_iron', ['#0e0d12','#1a1920','#28262e','#3a3640','#524c58','#6e6672','#8c8490'], spec=.8, amb=.16, rimc='#e8d8c8')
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

TH, SH = 9.8, 9.2        # shorter in the leg, broader in the body
UA, FA = 8.0, 7.6
HAFT = 28.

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
    m.ellipsoid(pel + up*5.0, (4.6, 4.2, 5.0), 'c_gamb', axes=[fw, up, (0, 0, 1)], group='torso', k=1.2)
    m.ellipsoid(chest, (5.3, 5.6, 6.0), 'c_gamb', axes=[cfw, cup, cz], group='torso', k=1.2)
    m.box(chest + cfw*4.9 - cup*1.5, (.45, 4.8, 3.6), 'c_apron', axes=[cfw, cup, cz], rnd=.4)   # apron bib
    for yy in (-2.2, .4, 3.0):   # quilting seams
        m.sphere(chest + cfw*5.3 + cup*yy + cz*2.6, .38, 'c_iron')   # apron rivets
    # tabard: chest panel + two ragged hanging strips front, one behind
    sway = P['tab']
    for dz, ln, wd in ((1.7, 8.6, 1.6), (-1.7, 6.8, 1.5)):
        top = pel + fw*4.4 + up*2.2 + np.array([0, 0, dz])
        dd = rz((0, -1, 0), 8 + sway*(1.2 if dz > 0 else .8)); dd = unit(dd)
        nn = rz(dd, 90)
        m.box(top + dd*ln/2, (.4, ln/2, wd + .9), 'c_apron', axes=[nn, dd, (0, 0, 1)], rnd=.3)
    top = pel - fw*4.4 + up*2.0; dd = unit(rz((0, -1, 0), -10 + P['tabB']))
    m.box(top + dd*2.6, (.32, 2.6, 3.0), 'c_linen', axes=[rz(dd, 90), dd, (0, 0, 1)], rnd=.25)
    m.sphere(pel + up*1.2 + fw*3.8 + np.array([0, -1.6, 3.4]), 1.05, 'c_glow')          # a lamp hung at the belt
    m.capsule(pel + up*2.6 + fw*3.6 + np.array([0, 0, 3.4]), pel + up*1.2 + fw*3.8 + np.array([0, -.6, 3.4]), .25, .25, 'c_iron')
    for k_ in range(3):                                   # a satchel of blasting charges at the hip
        m.cyl(pel + up*1.6 - fw*1.2 + np.array([0, -.4 - k_*.2, -4.6 - k_*.9]), up, .75, 1.6, 'c_apron', rnd=.3)
    # shoulders: rusted pauldron on the right (near) side only
    sh = {}
    for side in (1, -1):
        sh[side] = chest + cup*2.6 - cfw*.3 + cz*5.0*side
    for side in (1, -1): sh[side] = sh[side] + cz*.9*side
    m.ellipsoid(sh[1] + cup*.6 + cz*.9, (3.2, 1.9, 2.9), 'c_iron', axes=[rz(cfw, -10), rz(cup, -10), cz])
    m.sphere(sh[-1] + cup*.6, 2.6, 'c_gamb')
    # ---------- head: gaunt grey face under a wide rusted kettle helm
    hl = tl + P['head']; hfw = rz((1, 0, 0), -hl); hup = rz((0, 1, 0), -hl)
    neck0 = chest + cup*4.0
    head = chest + cup*6.2 + cfw*2.4
    m.ellipsoid(head + hup*.4 - hfw*.6, (4.0, 4.0, 3.8), 'c_gamb', axes=[hfw, hup, (0, 0, 1)])          # hood
    m.capsule(head + hup*3.2 - hfw*1.8, head + hup*4.6 - hfw*4.6, 1.6, .4, 'c_gamb')                    # hood peak, falling back
    m.ellipsoid(head + hfw*2.0 - hup*.3, (1.8, 3.0, 2.8), 'c_iron', axes=[hfw, hup, (0, 0, 1)])          # iron mask
    for y_ in (.7, -.4):                                                                                 # ember-lit slits
        m.box(head + hfw*3.75 + hup*y_, (.35, .36*P['eye'] + .12, 2.0), 'c_glow', axes=[hfw, hup, (0, 0, 1)])
    for z in (1.6, -1.6): m.sphere(head + hfw*3.4 - hup*1.6 + np.array([0, 0, z]), .32, 'c_drust')       # rivets
    m.capsule(neck0, head - hup*1.6, 2.4, 2.2, 'c_gamb')                                                 # muffler
    # ---------- the axe
    d, e, butt = weapon(P); G = np.array(P['G'], float)
    sm = P.get('smear')
    if sm:
        n = len(sm)
        for i in range(n - 1):
            r0 = .3 + 1.7*(i/(n-1))**1.2; r1 = .3 + 1.7*((i+1)/(n-1))**1.2
            m.capsule(sm[i], sm[i+1], r0, r1, 'c_smear')
    m.capsule(butt, butt + d*HAFT, .75, .75, 'c_wood')
    m.sphere(butt, 1.0, 'c_iron')
    for s_ in (6.0, 14.0):
        m.capsule(butt + d*(s_ - .5), butt + d*(s_ + .5), .92, .92, 'c_lea')
    hc = butt + d*(HAFT + .6); n_ = unit(np.cross(e, d))
    m.box(hc, (2.0, 4.2, 2.2), 'c_iron', axes=[d, e, n_], rnd=.7)                     # the sledge head, faces along the edge
    m.box(hc + e*4.25, (2.2, .35, 2.4), 'c_iron', axes=[d, e, n_], rnd=.3)          # striking face
    m.box(hc - e*4.25, (2.2, .35, 2.4), 'c_iron', axes=[d, e, n_], rnd=.3)
    for t_, w_ in ((1.8, .7), (-.6, .6), (3.0, .45), (-2.6, .5)):                    # cracks glowing from inside
        m.box(hc + e*t_ + n_*2.2 + d*(.35*t_), (w_ + 1.1, .3, .2), 'c_glow', axes=[unit(d + e*.5), unit(e - d*.5), n_])
    m.sphere(hc + n_*2.0, 1.1, 'c_glow')
    m.capsule(hc - d*2.0, hc + d*2.0, 1.1, 1.1, 'c_iron')
    # ---------- arms reach the haft
    hands = {}
    RH = G
    LH = butt + d*P['ls'] if P['LH'] is None else np.array(P['LH'], float)
    for side, tgt, pole in ((1, RH, P['poleAR']), (-1, LH, P['poleAL'])):
        s0 = sh[side]
        el, hn = ik(s0, tgt, UA, FA, pole, 'arm%d' % side)
        m.capsule(s0, el, 2.25, 1.95, 'c_gamb', group='arm%d' % side, k=.7)
        m.capsule(el, hn, 1.85, 1.6, 'c_apron', group='arm%d' % side, k=.5)
        m.capsule(el + (hn - el)*.45, hn - (hn - el)*.08, 1.72, 1.55, 'c_lea')   # bracer wrap
        m.sphere(hn, 1.75, 'c_lea')
        hands[side] = hn
    return m

def frame(**kw):
    return rframe(build(**kw), W, H, ANCHOR, yaw=20, scale=1.45)
