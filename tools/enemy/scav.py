"""The Gravepicker: a hunched scavenger under a tattered plum cowl and a cracked bone mask, carrying a long
hooked gaff-spear in both hands. Low, wide, twitchy. Built facing +x, rendered flipped to face left.
Rig as the conscript: planted-foot leg IK, chest lean/twist, spear posed directly, both arms reach it by IK."""
import math, numpy as np
from px3d import Model, mat, unit
from rig import rz, ry, rax, ik, weapon_frame, frame as rframe, WARN

mat('s_cloak', ['#120a12','#22121f','#341a2e','#4a2440','#623055','#7d406a','#9a5682'], amb=.2, rimc='#d09ac0')
mat('s_cloakin', ['#09050a','#120a12','#1c0f1a','#26141f'], amb=.25)
mat('s_bone', ['#2a1f1a','#4f3d30','#7a6450','#a8927a','#d3c2a2','#f1e6cc'], spec=.25, amb=.22, rimc='#fff6e0')
mat('s_skin', ['#121216','#22222a','#34343e','#4a4a54','#62626a','#7e7c82'], amb=.2, rimc='#b4b4c0')
mat('s_rag', ['#121012','#1f1b1c','#2e2828','#403836','#554a45','#6c5e56'], amb=.2, rimc='#a89a8c')
mat('s_wood', ['#140d0b','#251812','#382419','#4d3221','#66432b'], amb=.22)
mat('s_iron', ['#0f0e14','#1b1a22','#2a2830','#3c3840','#524b4e','#6e6460','#918272'], spec=.5, amb=.15, rimc='#d8ccbc')
mat('s_edge', ['#3b4257','#7f8ca0','#b4bfca','#e9eff0','#ffffff'], spec=1.2, amb=.35)
mat('s_void', ['#050407','#0b090e'], emit=0)
mat('s_eye', ['#5a2e7a','#c592ff','#f2e2ff'], emit=1)
mat('s_smear', ['#4e4060','#a898bc','#e6dcf2'], emit=.5)

W, H = 160, 110
ANCHOR = (78, 100)

REST = dict(px=0., ph=15.4, lean=34, spine=14, twist=0, head=-26, breath=0.,
            fR=-5.6, fL=6.2, fRy=0., fLy=0., poleR=10, poleL=40, poleRv=None, poleLv=None,
            G=(-1.0, 15.6, 4.2), wa=10, wy=-4, roll=0., rs=5., ls=15.,
            poleAR=(-.6, -1, .5), poleAL=(-.2, -1, -.5), LH=None,
            cape=0., capeB=0., capeSw=0., eye=1., mask=0.)

TH, SH = 11.0, 11.0
UA, FA = 8.6, 8.4
HAFT = 31.

def weapon(P):
    d, e = weapon_frame(P['wa'], P['wy'], P['roll'])
    G = np.array(P['G'], float); return d, e, G - d*P['rs']
def tip_pt(P):
    d, e, butt = weapon(P); return butt + d*(HAFT + 5.0)
def hook_pt(P):
    d, e, butt = weapon(P); return butt + d*(HAFT - 1.2) + e*2.6

def build(**kw):
    P = dict(REST); P.update(kw); m = Model()
    lean = P['lean']; tl = lean + P['spine']
    up = rz((0, 1, 0), -lean); fw = rz((1, 0, 0), -lean)
    pel = np.array([P['px'], P['ph'], 0.])
    # ---------- legs: long, wrapped, deeply bent
    for side, fx, fy, pa in ((1, P['fR'], P['fRy'], P['poleR']), (-1, P['fL'], P['fLy'], P['poleL'])):
        h = pel + np.array([0, -1.0, 3.0*side])
        tgt = np.array([fx, 2.0 + fy, 4.4*side])
        par = math.radians(pa); pole = np.array([math.cos(par), .15, math.sin(par)*side])
        pv = P['poleRv'] if side > 0 else P['poleLv']
        if pv is not None: pole = np.array(pv, float)
        k, a = ik(h, tgt, TH, SH, pole, 'leg%d' % side)
        m.capsule(h, k, 1.8, 1.35, 's_rag', group='leg%d' % side, k=.8)
        m.capsule(k, a, 1.25, .95, 's_skin', group='leg%d' % side, k=.5)
        for t in (.35, .62, .85): q = k + (a - k)*t; m.capsule(q - (a-k)*.05, q + (a-k)*.05, 1.38 - t*.4, 1.38 - t*.4, 's_rag')
        m.sphere(k + np.array([.4, .2, 0]), 1.35, 's_rag')
        m.box(a + np.array([1.4, -1.05, 0]), (2.2, .8, 1.05), 's_rag', axes=[rz((1, 0, 0), -4), rz((0, 1, 0), -4), (0, 0, 1)], rnd=.5)
        for dz in (-.7, .7): m.capsule(a + np.array([3.3, -1.3, dz]), a + np.array([4.4, -1.8, dz*1.2]), .42, .22, 's_bone')   # toe claws
    # ---------- torso
    chest = pel + up*9.0 + np.array([0, P['breath']*.5, 0])
    tw = P['twist']
    cup = rz((0, 1, 0), -tl); cfw = rax(rz((1, 0, 0), -tl), cup, -tw); cz = rax(np.array([0, 0, 1.]), cup, -tw)
    m.box(pel + up*.4, (3.2, 2.2, 3.6), 's_rag', axes=[fw, up, (0, 0, 1)], rnd=1.1)
    m.box(pel + up*2.4, (3.6, .6, 3.9), 's_wood', axes=[fw, up, (0, 0, 1)], rnd=.35)     # cord belt
    m.ellipsoid(pel + up*4.8, (3.2, 3.6, 3.6), 's_skin', axes=[fw, up, (0, 0, 1)], group='torso', k=1.0)
    m.ellipsoid(chest, (4.0, 5.0, 4.4), 's_skin', axes=[cfw, cup, cz], group='torso', k=1.0)
    for yy in (-1.6, .2, 2.0):  # ribs
        m.box(chest + cfw*3.75 + cup*yy, (.22, .16, 2.6), 's_void', axes=[rz(cfw, 10), rz(cup, 10), cz])
    # loincloth rags
    for dz, ln in ((1.2, 6.0), (-1.4, 4.8)):
        top = pel + fw*3.4 + up*1.8 + np.array([0, 0, dz]); dd = unit(rz((0, -1, 0), 10 + P['cape']*.4)); nn = rz(dd, 90)
        m.box(top + dd*ln/2, (.3, ln/2, 1.3), 's_rag', axes=[nn, dd, (0, 0, 1)], rnd=.25)
    sh = {s: chest + cup*2.4 - cfw*.6 + cz*4.4*s for s in (1, -1)}
    # ---------- cowl, mantle and tattered cape (accent)
    hl = tl + P['head']; hfw = rz((1, 0, 0), -hl); hup = rz((0, 1, 0), -hl)
    head = chest + cup*6.0 + cfw*4.2
    m.ellipsoid(chest + cup*3.6 - cfw*1.0, (4.6, 2.6, 5.8), 's_cloak', axes=[cfw, cup, cz], group='hood', k=1.2)   # mantle
    hood_i = len(m.prims)
    m.sphere(head - hfw*.9 + hup*.6, 4.6, 's_cloak', group='hood', k=1.2)
    m.cut(hood_i, head + hfw*4.2 - hup*.6, 3.8)
    m.capsule(head - hfw*2.2 + hup*3.0, head - hfw*5.8 + hup*4.6, 2.2, .7, 's_cloak', group='hood', k=1.0)   # drooping cowl tip
    m.sphere(head - hfw*.2, 3.3, 's_cloakin')
    # bone mask with eye holes and violet glints
    mk = head + hfw*3.0 - hup*.3
    m.ellipsoid(mk, (2.4, 2.4, 2.1), 's_bone', axes=[hfw, hup, (0, 0, 1)], group='mask', k=.8)
    m.capsule(mk + hfw*1.2 - hup*.2, mk + hfw*4.4 - hup*1.6, 1.45, .85, 's_bone', group='mask', k=.8)     # long skull snout
    m.capsule(mk + hfw*2.0 - hup*2.0, mk + hfw*3.8 - hup*2.5, .55, .4, 's_bone')                          # lower jaw
    m.box(mk + hfw*3.0 - hup*1.95, (1.4, .18, 1.0), 's_void', axes=[rz(hfw, -22), rz(hup, -22), (0, 0, 1)])  # mouth slit
    for z in (1.1, -1.1):
        m.sphere(mk + hfw*1.3 + hup*.75 + np.array([0, 0, z*1.05]), .78, 's_void')
        m.sphere(mk + hfw*1.55 + hup*.75 + np.array([0, 0, z*1.25]), .34*P['eye'] + .12, 's_eye')
    m.box(mk + hfw*.6 + hup*1.7 + np.array([0, 0, .5]), (.9, .14, .14), 's_void', axes=[rz(hfw, -40), rz(hup, -40), (0, 0, 1)])   # crack
    # cape: hangs from the upper back in three tattered strips
    c0 = chest + cup*4.0 - cfw*3.2
    for j, (dz, lens, wd) in enumerate(((3.4, (6.0, 6.5, 5.0), 1.7), (0., (6.0, 7.0, 7.0), 1.9), (-3.4, (6.0, 6.0, 4.0), 1.7))):
        ang = -90 - 22 - P['cape']; pts = [c0 + np.array([0, 0, dz])]
        for i, ln in enumerate(lens):
            ang -= (6 + P['capeB'])*(i > 0); d = rz((1, 0, 0), ang + P['capeSw']*(i + 1)*.6*(1 + .3*j)); n = rz(d, 90)
            m.box(pts[-1] + d*ln/2, (ln/2 + .3, .55, wd - .25*i), 's_cloak', axes=[d, n, (0, 0, 1)], rnd=.3, group='cape%d' % j, k=.5)
            pts.append(pts[-1] + d*ln)
    # ---------- the hooked spear
    d, e, butt = weapon(P); G = np.array(P['G'], float)
    sm = P.get('smear')
    if sm:
        n = len(sm)
        for i in range(n - 1):
            r0 = .25 + 1.5*(i/(n-1))**1.2; r1 = .25 + 1.5*((i+1)/(n-1))**1.2
            m.capsule(sm[i], sm[i+1], r0, r1, 's_smear')
    side_ = e
    m.capsule(butt, butt + d*HAFT, .62, .58, 's_wood')
    m.sphere(butt, .8, 's_iron')
    for s in (10.,): m.capsule(butt + d*(s - .6), butt + d*(s + .6), .8, .8, 's_rag')
    m.capsule(butt + d*(HAFT - 2.6), butt + d*(HAFT + .4), .95, .8, 's_iron')            # socket
    b0 = butt + d*(HAFT + .2)
    m.blade(b0, d, side_, 2.2, .45, 1.45, .32, 's_iron')                                  # leaf: widening
    m.blade(b0 + d*2.2, d, side_, 4.4, 1.45, .08, .32, 's_iron')                          # leaf: taper to the point
    m.blade(b0 + d*1.0, d, side_, 5.6, .2, .05, .4, 's_edge')                             # bright midrib/edge glint
    hb = butt + d*(HAFT - 1.4)
    p1 = hb + e*1.8 + d*.2; p2 = p1 + e*1.3 - d*1.2; p3 = p2 - d*1.4 - e*.2
    m.capsule(hb, p1, .7, .6, 's_iron'); m.capsule(p1, p2, .6, .45, 's_iron'); m.capsule(p2, p3, .45, .12, 's_edge')   # the hook
    # ---------- arms reach the haft (right = rear hand near the butt)
    LH = butt + d*P['ls'] if P['LH'] is None else np.array(P['LH'], float)
    for side, tgt, pole in ((1, G, P['poleAR']), (-1, LH, P['poleAL'])):
        s0 = sh[side]
        el, hn = ik(s0, tgt, UA, FA, pole, 'arm%d' % side)
        m.capsule(s0, el, 1.55, 1.3, 's_skin', group='arm%d' % side, k=.6)
        m.capsule(el, hn, 1.3, 1.05, 's_skin', group='arm%d' % side, k=.5)
        m.capsule(el + (hn - el)*.35, hn - (hn - el)*.1, 1.42, 1.2, 's_rag')
        m.sphere(hn, 1.3, 's_skin')
    m.ellipsoid(sh[1] + cup*.9 + cz*.4, (2.8, 1.8, 2.6), 's_cloak', axes=[cfw, cup, cz])     # mantle over near shoulder
    return m

def frame(**kw):
    return rframe(build(**kw), W, H, ANCHOR, yaw=20, scale=1.5)
