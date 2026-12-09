"""Rin, the student who fights inside the game: her own rig (not the knight's).

A slim, lighter build: dark bob with bangs and side locks, over-ear headphones on a band, a charcoal school blazer over a
white shirt and red tie, a name badge, slim dark trousers and loafers. She fights with a hilt that throws a blade of pale
blue light, and her casts and her focus are time magic: a dial of light at her palm.

Same conventions as knight3d.py (world units are final pixels, +x forward, +y up, +z toward the camera, her right side),
and the same pose keys where they mean the same thing (L() planted feet, lean/spine/head, shR/elR/shL/elL arms, sword
angle, smear/streak/tipGlow, flask), plus her own:
  hairSw   hair swing (+ forward, - back): bob, side locks and bangs follow it
  eye      eye openness 0..1 (0 closed)
  palm     time-dial glow at the left palm (radius; 0 = none)
  dial     a ring of light in front of the left palm (radius; 0 = none)
  blade    blade length (0 = hilt only, the light blade off)
Frames are 96x88 with the feet anchor at (40, 82), like the other character sheets."""
import math, numpy as np
from px3d import Model, mat, render, finish, to_img, unit

mat('r_skin',  ['#3a2226','#7a4c4a','#b8806e','#e2ae98','#f6d4c2','#fff0e4'], amb=.26, rimc='#ffe8dc')
mat('r_hair',  ['#08060c','#110c18','#1a1324','#251c36','#33284e','#4a3c70'], spec=.6, amb=.16, rimc='#a890dc')
mat('r_blazer',['#121218','#1e1e27','#2c2c37','#3c3c49','#52525f','#6c6c7c','#8a8a9a'], amb=.2, rimc='#c4c4dc')
mat('r_pants', ['#0a0b12','#12141e','#1b1e2b','#262a3a','#33384a','#43495e'], amb=.18, rimc='#9aa4c4')
mat('r_shirt', ['#6e6e7c','#a8a8b6','#d2d2dc','#eeeef4','#ffffff'], amb=.32)
mat('r_tie',   ['#2a070c','#561018','#8a1a22','#b82a30','#d8484a'], amb=.22, rimc='#ff9a9a')
mat('r_badge', ['#8a8a96','#c8c8d2','#f0f0f6'], amb=.4)
mat('r_shoe',  ['#08070a','#121016','#1e1a22','#2e2832','#463e48'], spec=.8, amb=.15)
mat('r_phone', ['#25252e','#4e4e5a','#8a8a98','#c4c4d0','#ececf4'], spec=1.0, amb=.22, rimc='#ffffff')
mat('r_band',  ['#0c0c12','#191922','#272733','#383848'], spec=.6, amb=.15)
mat('r_eye',   ['#241640','#4a2e86','#8a68cc','#c8b4f4'], emit=.35)
mat('r_hilt',  ['#121016','#242029','#3a3540','#5e5866','#8e8698'], spec=.9, amb=.2)
mat('r_holo',  ['#1a3a78','#2e62b8','#5a96e8','#9ccaff','#d8f0ff','#ffffff'], emit=.9, glow=2.2)
mat('r_smear', ['#1c3c74','#2c5aa8','#4a84d8','#7ab0f0','#b4d8ff'], emit=.78, amb=.6)
mat('r_smear2',['#0e1c3a','#16305e','#22467e','#30609e'], emit=.7, amb=.6)
mat('r_chrono',['#1a3a78','#3a72d0','#7ab0f0','#c4e4ff','#ffffff'], emit=1.0, glow=2.8)
mat('r_draught',['#3a1a6a','#5a3aa8','#8a68e0','#c4b0ff','#f0e8ff'], emit=.75, glow=2.2)   # her flask: violet
mat('r_glass', ['#2a3038','#56626e','#9aa8b4','#d8e2ea'], spec=1, amb=.3)
mat('r_void',  ['#07060b','#0f0e16'], emit=0)

W, H = 96, 88
ANCHOR = (40, 82)
CAMYAW = 22                  # a little more of her face than the knight's 14
SCALE = 1.36                 # drawn a touch larger than the knight's 1.25, so her face reads
TH, SH = 10.4, 10.0          # thigh, shin: a little shorter than the knight's, she's slighter

def rz(v, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a); x, y = v[0], v[1]
    return np.array([x*c - y*s, x*s + y*c, v[2] if len(v) > 2 else 0.])

REST = dict(x=0., y=0., lean=3, spine=0, head=0, breath=0.,
            shR=20, elR=40, spR=6, shL=20, elL=40, spL=6,
            hipR=16, kneeR=16, hipL=-12, kneeL=8, toeR=0, toeL=0,
            sword=-30, swz=0, air=0., hairSw=0., eye=1., palm=0., dial=0., blade=15.)

def build(**kw):
    P = dict(REST); P.update(kw); m = Model()
    up = rz((0, 1, 0), -P['lean']); fw = rz((1, 0, 0), -P['lean']); Z = np.array([0, 0, 1.])
    # ---- legs (planted-feet IK when 'ph' is given, like the knight)
    legs = {}
    for side, hip, knee in ((1, P['hipR'], P['kneeR']), (-1, P['hipL'], P['kneeL'])):
        h = np.array([0, -1.0, P.get('hipW', 2.0)*side])
        if 'ph' in P:
            fx = P['fR'] if side > 0 else P['fL']; tgt = np.array([fx, -P['ph'] + 2.0, h[2] + P.get('ankleOut', 0)*side])
            dv = tgt - h; Ln = min(np.linalg.norm(dv), TH + SH - .05); u = dv/np.linalg.norm(dv)
            pa = math.radians(P.get('poleR', 15) if side > 0 else P.get('poleL', 55))
            pole = np.array([math.cos(pa), 0, math.sin(pa)*side]); w = pole - np.dot(pole, u)*u; w = w/np.linalg.norm(w)
            along = (TH*TH - SH*SH + Ln*Ln)/(2*Ln); ht = math.sqrt(max(0, TH*TH - along*along))
            k = h + u*along + w*ht; a = h + u*Ln
        else:
            td = rz((0, -1, 0), hip); k = h + td*TH; sd = rz(td, -knee); a = k + sd*SH
        legs[side] = (h, k, a)
    ground = min(legs[1][2][1], legs[-1][2][1])
    pel = np.array([P['x'], -ground + 2.0 + P['air'], 0.])
    for s in legs: legs[s] = tuple(v + pel for v in legs[s])
    chest = pel + rz((0, 9.4, 0), -P['lean']) + np.array([0, P['breath'], 0])
    tl = P['lean'] + P['spine']; cup = rz((0, 1, 0), -tl); cfw = rz((1, 0, 0), -tl)
    hl = tl + P['head']; hfw = rz((1, 0, 0), -hl); hup = rz((0, 1, 0), -hl)
    head = chest + cup*7.4 + cfw*1.0
    HR = 4.1                                                                  # head radius: anime proportions read better this small
    for side in (1, -1):                                                      # trousers and loafers
        h, k, a = legs[side]; toe = P['toeR'] if side > 0 else P['toeL']
        m.capsule(h, k, 1.85, 1.45, 'r_pants', group='leg%d' % side, k=1.0)
        m.capsule(k, a + np.array([0, .4, 0]), 1.4, 1.15, 'r_pants', group='leg%d' % side, k=.7)
        fd = rz((1, 0, 0), toe); ya = math.radians(-side*P.get('footYawR' if side > 0 else 'footYawL', 0))
        fd = unit(np.array([fd[0]*math.cos(ya), fd[1], -fd[0]*math.sin(ya)])); fs = unit(np.cross(fd, [0, 1, 0]))
        m.box(a + fd*1.2 + np.array([0, -.95, 0]), (2.2, .8, 1.0), 'r_shoe', axes=[fd, (0, 1, 0), fs], rnd=.45)
    # ---- hips and blazer: the jacket's hem sits over the top of the hips and flares a little
    m.box(pel + np.array([0, .6, 0]), (2.9, 1.9, 3.0), 'r_pants', axes=[fw, up, Z], rnd=.9)
    m.ellipsoid(pel + up*2.6 - fw*.2, (3.4, 2.4, 3.6), 'r_blazer', axes=[fw, up, Z], group='coat', k=.8)
    m.ellipsoid(pel + up*5.4, (3.0, 3.1, 3.4), 'r_blazer', axes=[fw, up, Z], group='coat', k=.8)
    m.ellipsoid(chest + cfw*.2, (3.6, 4.7, 4.1), 'r_blazer', axes=[cfw, cup, Z], group='coat', k=.8)
    # shirt V, collar, tie, lapels, badge
    m.box(chest + cfw*3.55 + cup*2.2, (.35, 1.9, 1.15), 'r_shirt', axes=[cfw, cup, Z], rnd=.2)
    for zz in (1, -1):
        m.box(chest + cfw*3.2 + cup*3.9 + Z*zz*1.05, (.35, .6, .8), 'r_shirt', axes=[rz(cfw, 0), rz(cup, 18*zz), Z], rnd=.15)
        m.box(chest + cfw*3.75 + cup*1.4 + Z*zz*1.5, (.3, 2.4, .45), 'r_blazer', axes=[cfw, rz(cup, -10*zz), Z], rnd=.15)
    m.sphere(chest + cfw*3.9 + cup*3.25, .55, 'r_tie')
    m.box(chest + cfw*3.95 + cup*1.0, (.3, 2.1, .5), 'r_tie', axes=[cfw, cup, Z], rnd=.2)
    m.box(chest + cfw*3.35 + cup*.6 + Z*2.6, (.25, .45, .85), 'r_badge', axes=[cfw, cup, Z], rnd=.1)
    # ---- neck and head
    m.capsule(chest + cup*3.6, head - hup*2.9, 1.05, 1.0, 'r_skin')
    m.sphere(head + hfw*.3 - hup*.2, HR, 'r_skin')                            # face and skull
    m.ellipsoid(head + hfw*2.5 - hup*2.0, (1.9, 1.7, 2.6), 'r_skin', axes=[hfw, hup, Z], k=.6)   # jaw / chin
    eo = max(0., min(1., P['eye']))
    for zz, sc in ((1.45, 1.0), (-1.3, .8)):                                  # big anime eyes (the far one smaller)
        e0 = head + hfw*(HR - .25) + hup*.1 + Z*zz
        if eo > .15:
            m.box(e0, (.3, .8*eo*sc + .12, .6*sc), 'r_eye', axes=[hfw, hup, Z], rnd=.05)
            m.box(e0 + hup*(.85*eo*sc + .12), (.3, .18, .72*sc), 'r_hair', axes=[hfw, hup, Z], rnd=.02)   # lash line
        else:
            m.box(e0, (.3, .14, .62*sc), 'r_hair', axes=[hfw, hup, Z], rnd=.02)
    m.box(head + hfw*(HR + .05) - hup*1.9 + Z*.4, (.2, .12, .45), 'r_tie', axes=[hfw, hup, Z], rnd=.02)   # mouth
    # hair: a full bob over the skull with the face cut out, bangs, two side locks to the jaw
    sw = P['hairSw']; back = -hfw*(1.0 + max(0, -sw)*.5) + hfw*max(0, sw)*.4
    hi = len(m.prims)
    m.sphere(head + hup*.9 - hfw*.9, HR + .7, 'r_hair', group='hair', k=.7)
    m.cut(hi, head + hfw*(HR + 1.6) - hup*1.3, HR + .2)
    m.ellipsoid(head - hfw*2.0 - hup*1.6 + back*.6, (3.0, 3.4, HR + .4), 'r_hair', axes=[hfw, hup, Z], group='hair', k=.9)
    m.box(head + hfw*(HR - .9) + hup*(HR - 1.4) + hfw*max(0, sw)*.25, (.9, .8, HR - .6), 'r_hair', axes=[rz(hfw, -22), rz(hup, -22), Z], rnd=.6, group='hair', k=.5)
    for zz in (1, -1):                                                        # side locks framing the face, to the jaw
        top = head + hfw*1.4 + hup*1.2 + Z*zz*(HR - .7)
        bot = head + hfw*(1.9 + .9*sw) - hup*(HR - .3 - .3*abs(sw)) + Z*zz*(HR - 1.0)
        m.capsule(top, bot, 1.0, .65, 'r_hair', group='hair', k=.6)
    # headphones: a band over the crown and a cup on each ear
    pts = [head + hup*(2.2 + 3.4*math.sin(a)) + Z*((HR + .8)*math.cos(a)) - hfw*1.3 for a in np.linspace(0, math.pi, 7)]
    for a_, b_ in zip(pts, pts[1:]): m.capsule(a_, b_, .55, .55, 'r_band')
    for zz in (1, -1):
        cc = head - hfw*1.3 + hup*.1 + Z*zz*(HR + .45)
        m.cyl(cc, Z, 1.85, .7, 'r_phone', rnd=.35)
        m.cyl(cc + Z*zz*.75, Z, 1.1, .2, 'r_band', rnd=.15)
    # ---- arms: blazer sleeves, white cuffs, hands
    hands = {}; elbows = {}
    for side, sh, el, sp in ((1, P['shR'], P['elR'], P['spR']), (-1, P['shL'], P['elL'], P['spL'])):
        s0 = chest + cup*2.4 - cfw*.4 + Z*4.3*side
        ua = rz((0, -1, 0), sh - tl); ua = unit(ua + Z*math.sin(math.radians(sp))*side)
        e = s0 + ua*7.4
        fa = rz(ua, el); fa = unit(fa + Z*.05*side); hn = e + fa*6.4
        m.capsule(s0, e, 1.6, 1.4, 'r_blazer', group='arm%d' % side, k=.6)
        m.capsule(e, hn - fa*.9, 1.4, 1.25, 'r_blazer', group='arm%d' % side, k=.5)
        m.capsule(hn - fa*1.3, hn - fa*.7, 1.05, 1.05, 'r_shirt')
        m.sphere(hn, 1.0, 'r_skin')
        m.ellipsoid(s0 + cup*.6, (2.2, 1.8, 2.0), 'r_blazer', axes=[cfw, cup, Z], group='coat', k=.8)
        hands[side] = hn; elbows[side] = e
    # ---- the light blade in her right hand
    hR = hands[1]; sd = unit(rz((1, 0, 0), P['sword']) + Z*P['swz']); bs = unit(np.cross(Z, sd))
    m.capsule(hR - sd*2.0, hR + sd*1.4, .7, .7, 'r_hilt')
    m.cyl(hR + sd*1.7, sd, 1.0, .25, 'r_hilt', rnd=.1)
    m.sphere(hR - sd*2.3, .6, 'r_holo')
    if P['blade'] > .5:
        m.blade(hR + sd*2.0, sd, bs, P['blade'], .75, .25, .3, 'r_holo')
    if P.get('smear'):
        # a crescent of light along the arc the blade just swept: only the outer part of the blade's sweep, thin, brighter
        # toward the blade (t -> 1)
        a0, a1 = P['smear']; n = max(3, int(abs(a1 - a0)/4))
        for j in range(n + 1):
            t = j/n; ang = a0 + (a1 - a0)*t
            gd = unit(rz((1, 0, 0), ang) + Z*P['swz']); gs = unit(np.cross(Z, gd))
            ln = P['blade']*(.18 + .32*t)
            m.blade(hR + gd*(2.0 + P['blade'] - ln) - Z*(.8 + .1*j), gd, gs, ln, .32 + .3*t, .2 + .25*t, .2, 'r_smear' if t > .5 else 'r_smear2')
    if P.get('streak'):
        L_ = P['streak']
        for off, ln in ((0, 1.0), (1.8, .7), (-1.8, .6)):
            o = bs*off - Z*.8
            m.capsule(hR - sd*(2.5 + L_*ln) + o, hR - sd*2.5 + o, .3, .45, 'r_smear')
        m.capsule(hR + sd*(P['blade'] + 2) + Z*.4, hR + sd*(P['blade'] + 2 + L_*.35) + Z*.4, .5, .2, 'r_smear')
    if P.get('tipGlow'):
        m.sphere(hR + sd*(P['blade'] + 2.2), P['tipGlow'], 'r_chrono')
    # ---- left hand: time dial at the palm, or the flask
    hL = hands[-1]; ax_ = unit(hL - elbows[-1])
    if P['palm'] > 0:
        m.sphere(hL + ax_*1.4, P['palm'], 'r_chrono')
    if P['dial'] > 0:                                                         # a ring of light facing forward, ticks on it
        c = hL + ax_*2.6 + np.array([1.2, 0, 0]); r = P['dial']
        side_ = unit(np.array([-.55, 0, 1.]))               # turned toward the camera so the dial reads as a ring, not a line
        for i in range(18):
            a0 = i/18*2*math.pi; a1 = (i + .62)/18*2*math.pi
            p0 = c + np.array([0, math.sin(a0)*r, 0]) + side_*math.cos(a0)*r; p1 = c + np.array([0, math.sin(a1)*r, 0]) + side_*math.cos(a1)*r
            m.capsule(p0, p1, .32, .32, 'r_chrono')
        m.capsule(c, c + np.array([0, r*.7, 0]), .28, .28, 'r_chrono'); m.capsule(c, c + side_*r*.45, .28, .28, 'r_chrono')
        m.sphere(c, .55, 'r_chrono')
    if P.get('flask'):
        m.sphere(hL + ax_*2.0, 1.55, 'r_draught')
        m.capsule(hL + ax_*3.2, hL + ax_*4.6, .55, .5, 'r_glass')
    return m

def frame(**kw):
    R = render(build(**kw), W, H, ANCHOR, yaw=kw.get('camYaw', CAMYAW), scale=SCALE)
    return to_img(*finish(R))

if __name__ == '__main__':
    from PIL import Image
    ims = [frame(**dict(ph=18.6, fR=9, fL=-8, hipW=2.4, ankleOut=1.4, footYawR=8, footYawL=50, poleR=20, poleL=70,
                        lean=8, shR=30, elR=60, sword=-20, shL=40, elL=50))]
    S = Image.new('RGBA', (W*len(ims), H), (52, 48, 62, 255))
    for i, im in enumerate(ims): S.alpha_composite(im, (i*W, 0))
    S.resize((S.width*6, S.height*6), Image.NEAREST).save('/tmp/rin.png')
    print('ok')
