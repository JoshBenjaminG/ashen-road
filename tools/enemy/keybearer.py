"""The Keybearer (Josh's design): a tall, gaunt man in a long rust-brown coat with the pale head of a horse,
one eye lit, carrying an enormous tarnished key in both hands like a polearm. Same rig as the conscript. Built facing +x, rendered flipped to face left.
Rig: planted-foot leg IK, chest lean/twist, the axe is posed directly (grip point + angles) and both
arms reach it by IK, so the hands never leave the haft."""
import math, numpy as np
from px3d import Model, mat, unit
from px import RAMPS
from rig import rz, ry, rax, ik, weapon_frame, frame as rframe, WARN

mat('c_rust', ['#0f0e14','#1b1a22','#2a2830','#3c3840','#524b4e','#6e6460','#918272'], spec=.5, amb=.14, rimc='#d8ccbc')
mat('c_drust', ['#0c0a0d','#191418','#29201f','#3d2c25','#55392a','#70482e'], spec=.3, amb=.12, rimc='#b89878')
mat('c_edge', ['#3b4257','#7f8ca0','#b4bfca','#e9eff0','#ffffff'], spec=1.2, amb=.35)
mat('c_coat', ['#17110b','#2c2014','#45331c','#614a24','#80632e','#a0803c','#bf9e52'], amb=.2, rimc='#e8d08c')
mat('c_linen', ['#141114','#262022','#3a3133','#514544','#6b5c57','#887670','#a5938a'], amb=.2, rimc='#c4b4a6')
mat('c_tab', ['#1a1208','#33240e','#523a14','#76561c','#9c7524','#c29a3a','#dcbc5c'], amb=.2, rimc='#f2dc98')
mat('c_pants', ['#0d0b0e','#18141a','#251f26','#352c33','#463b40'], amb=.2)
mat('c_lea', ['#120c0d','#21161a','#33221b','#4a3224','#634430','#80593c'], amb=.2)
mat('c_smear', ['#6e5a3a','#b8a47e','#efe2c0'], emit=.5)
mat('c_skin', ['#141214','#2a2528','#433b3c','#5e5452','#7d716a','#9c8f84'], amb=.2, rimc='#c8bcb0')
mat('c_wood', 'wood', amb=.22)
mat('c_void', ['#050407','#0b090e'], emit=0)
mat('c_eye', ['#4a8a7a','#bff2e0','#f4fff8'], emit=1)
mat('c_coat', ['#0e0a0a','#1c1312','#2e1e1a','#432a22','#5a382a','#744834','#8e5a40'], amb=.18, rimc='#d0a88a')
mat('c_hide', ['#16161a','#2c2c30','#48474a','#6c6a6a','#94918c','#bcb8b0','#dedad0'], spec=.15, amb=.22, rimc='#e8f0ea')
mat('c_mane', ['#08080a','#121216','#1e1e24','#2c2c32'], amb=.2)
mat('c_brass', ['#16110a','#2e2414','#4c3c1e','#6c5628','#8e7234','#b09048','#cdb06a'], spec=.9, amb=.25, rimc='#f0dc9a')

W, H = 210, 200          # render canvas (cropped later)
ANCHOR = (98, 186)       # final-image pixel of the point between the feet

REST = dict(px=0., ph=20.2, lean=8, spine=4, twist=0, head=6, breath=0.,
            fR=-4.2, fL=4.6, poleR=25, poleL=35,
            G=(6.5, 16.5, 3.0), wa=-28, wy=0., roll=0., rs=11., ls=3.,
            poleAR=(-.4, -1, .8), poleAL=(-.3, -1, -.6), LH=None,
            tab=0., tabB=0., eye=1.)

TH, SH = 12.4, 11.8      # taller, longer-legged than the conscript
UA, FA = 8.6, 8.2
HAFT = 26.

def weapon(P):
    d, e = weapon_frame(P['wa'], P['wy'], P['roll'])
    G = np.array(P['G'], float); return d, e, G - d*P['rs']
def head_pt(P):
    d, e, butt = weapon(P); return butt + d*(HAFT - .8) + e*3.0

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
    chest = pel + up*10.6 + np.array([0, P['breath']*.6, 0])
    tw = P['twist']
    cup = rz((0, 1, 0), -tl); cfw = rax(rz((1, 0, 0), -tl), cup, -tw); cz = rax(np.array([0, 0, 1.]), cup, -tw)
    # hips, belt
    m.box(pel + up*.4, (3.4, 2.3, 3.8), 'c_pants', axes=[fw, up, (0, 0, 1)], rnd=1.2)
    m.box(pel + up*2.7, (4.3, .7, 4.5), 'c_lea', axes=[fw, up, (0, 0, 1)], rnd=.45)
    # belly + gambeson chest
    m.ellipsoid(pel + up*5.2, (3.8, 3.8, 4.2), 'c_coat', axes=[fw, up, (0, 0, 1)], group='torso', k=1.2)
    m.ellipsoid(chest, (4.5, 5.6, 5.0), 'c_coat', axes=[cfw, cup, cz], group='torso', k=1.2)
    for yy in (-2.6, .2, 3.0):   # coat buttons down the front
        m.sphere(chest + cfw*4.5 + cup*yy + cz*.9, .42, 'c_brass')
    m.box(chest + cup*4.2 + cfw*1.0, (2.6, .9, 4.6), 'c_coat', axes=[cfw, cup, cz], rnd=.6)   # high collar
    # tabard: chest panel + two ragged hanging strips front, one behind
    sway = P['tab']
    # long coat skirts: two front panels, a wide back panel, all to below the knee
    for dz, ln, wd in ((2.0, 14.5, 2.2), (-2.0, 13.5, 2.2)):
        top = pel + fw*3.6 + up*2.4 + np.array([0, 0, dz])
        dd = rz((0, -1, 0), 10 + sway*(1.2 if dz > 0 else .8)); dd = unit(dd)
        nn = rz(dd, 90)
        m.box(top + dd*ln/2, (.4, ln/2, wd), 'c_coat', axes=[nn, dd, (0, 0, 1)], rnd=.3)
    top = pel - fw*3.2 + up*2.4; dd = unit(rz((0, -1, 0), -14 + P['tabB']))
    m.box(top + dd*7.0, (.45, 7.0, 4.2), 'c_coat', axes=[rz(dd, 90), dd, (0, 0, 1)], rnd=.3)
    # shoulders: rusted pauldron on the right (near) side only
    sh = {}
    for side in (1, -1):
        sh[side] = chest + cup*2.6 - cfw*.3 + cz*5.0*side
    m.ellipsoid(sh[1] + cup*.5 + cz*.6, (2.8, 1.8, 2.6), 'c_coat', axes=[rz(cfw, -10), rz(cup, -10), cz])
    m.sphere(sh[-1] + cup*.6, 2.4, 'c_coat')
    # ---------- head: a pale horse's head on a long neck, one eye lit
    hl = tl + P['head']; hfw = rz((1, 0, 0), -hl); hup = rz((0, 1, 0), -hl)
    neck0 = chest + cup*3.8; head = chest + cup*9.4 + cfw*2.2
    snout = unit(hfw*.85 - hup*.55)                                   # the long face angles down and forward
    m.capsule(neck0, head - hup*.8 - hfw*.6, 2.3, 1.9, 'c_hide', group='head', k=1.0)                  # neck
    m.ellipsoid(head, (3.5, 3.2, 2.8), 'c_hide', axes=[hfw, hup, (0, 0, 1)], group='head', k=1.0)      # skull
    m.capsule(head + snout*.9, head + snout*7.6, 2.45, 1.8, 'c_hide', group='head', k=1.0)            # face
    m.ellipsoid(head + snout*7.9, (1.9, 1.7, 1.95), 'c_hide', axes=[snout, rz(snout, 90), (0, 0, 1)], group='head', k=.8)  # muzzle
    m.box(head + snout*7.3 - rz(snout, 90)*1.3, (1.6, .2, 1.4), 'c_void', axes=[snout, rz(snout, 90), (0, 0, 1)])       # mouth line
    m.sphere(head + snout*8.6 + rz(snout, 90)*.4 + np.array([0, 0, .95]), .4, 'c_void')                  # nostril
    for z in (1.0, -1.0):                                             # ears
        m.capsule(head + hup*2.3 - hfw*.9 + np.array([0, 0, z*1.2]), head + hup*5.4 - hfw*1.9 + np.array([0, 0, z*1.4]), .9, .25, 'c_hide')
    m.sphere(head + hfw*1.6 + hup*.6 + np.array([0, 0, 2.5]), .9, 'c_void')                        # eye socket (near side)
    m.sphere(head + hfw*1.8 + hup*.6 + np.array([0, 0, 2.75]), .58*P['eye'] + .18, 'c_eye')         # the lit eye
    for t in (.15, .45, .75):                                         # mane down the back of the neck
        q = neck0 + (head - neck0)*t - cfw*1.7 - hfw*(.4 + t)
        m.ellipsoid(q, (1.0, 1.9, .7), 'c_mane', axes=[cfw, cup, cz])
    # ---------- the axe
    d, e, butt = weapon(P); G = np.array(P['G'], float)
    sm = P.get('smear')
    if sm:
        n = len(sm)
        for i in range(n - 1):
            r0 = .3 + 1.7*(i/(n-1))**1.2; r1 = .3 + 1.7*((i+1)/(n-1))**1.2
            m.capsule(sm[i], sm[i+1], r0, r1, 'c_smear')
    # the key: shaft from the bow (butt end) to the bit
    m.capsule(butt, butt + d*HAFT, .62, .62, 'c_brass')
    n_ = unit(np.cross(e, d))
    bc = butt - d*2.6                                                 # ornate bow: a ring with three lobes
    for k in range(14):
        a = 2*math.pi*k/14; q = bc + (e*math.cos(a) + n_*0*math.sin(a) + d*math.sin(a))*2.4
        m.sphere(q, .62, 'c_brass')
    for a in (-1.1, 0., 1.1):
        q = bc - d*math.cos(a)*3.3 + e*math.sin(a)*3.3
        m.sphere(q, .95, 'c_brass')
    m.capsule(butt + d*.2, butt + d*1.6, 1.0, .85, 'c_brass')        # collar under the bow
    for s_ in (8.0, 16.0):
        m.capsule(butt + d*(s_ - .4), butt + d*(s_ + .4), .85, .85, 'c_drust')   # wraps
    tip = butt + d*HAFT
    m.sphere(tip, .8, 'c_brass')
    for k, (off, ln) in enumerate(((-2.6, 2.6), (-1.0, 3.6), (.6, 2.0))):   # bit: teeth hanging off the shaft
        q = tip + d*off
        m.box(q + e*ln/2, (.55, ln/2, .5), 'c_brass', axes=[d, e, n_], rnd=.2)
    m.box(tip - d*1.0 + e*3.9, (2.0, .45, .5), 'c_brass', axes=[d, e, n_], rnd=.2)
    # ---------- arms reach the haft
    hands = {}
    RH = G
    LH = butt + d*P['ls'] if P['LH'] is None else np.array(P['LH'], float)
    for side, tgt, pole in ((1, RH, P['poleAR']), (-1, LH, P['poleAL'])):
        s0 = sh[side]
        el, hn = ik(s0, tgt, UA, FA, pole, 'arm%d' % side)
        m.capsule(s0, el, 1.95, 1.7, 'c_coat', group='arm%d' % side, k=.7)
        m.capsule(el, hn, 1.6, 1.35, 'c_skin', group='arm%d' % side, k=.5)
        m.capsule(el + (hn - el)*.45, hn - (hn - el)*.08, 1.72, 1.55, 'c_lea')   # bracer wrap
        m.sphere(hn, 1.55, 'c_lea')
        hands[side] = hn
    return m

def frame(**kw):
    return rframe(build(**kw), W, H, ANCHOR, yaw=20, scale=2.3)
