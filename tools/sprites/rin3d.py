"""Rin, the student who fights inside the game: her own jointed rig, built for natural anime poses.

The knight's rig only swings limbs in one plane, which is why poses built on it read as a stiff crouch. This one is a
small skeleton with full 3D joints, posed the way an animator thinks:
  * feet are planted where you put them (two-bone IK), so the pelvis height alone decides how much the knees bend;
  * the pelvis turns (yaw), tips (pitch) and tilts (roll), and the chest twists, bends and side-bends against it, so
    weight shifts and contrapposto (hips one way, shoulders the other) come for free;
  * hands go to targets (two-bone IK with an elbow pole), the head turns, nods and tilts on its own.

World units are final pixels (times SCALE). +x forward (screen right), +y up, +z toward the camera, which is her right
side. Angles are degrees.

Pose keys (all optional; REST is a relaxed stand):
  root     px (root shift forward), pelY (pelvis height), pelZ (weight shift toward her right, +), pelYaw (turn toward
           the camera, +), pelPitch (lean forward, +), pelRoll (+ drops her right hip)
  spine    twist (chest turns further toward the camera, +), bend (forward, +), side (+ drops her right shoulder)
  head     hYaw (toward the camera, +), hPitch (chin down, +), hRoll (+ tips toward her right shoulder)
  feet     fR, fL = (x, z) ground positions of the ankles; liftR/liftL (raise the foot); toeR/toeL (toe-out yaw);
           heelR/heelL (heel up, pivoting on the ball of the foot); kneeR/kneeL (knee pole, extra yaw)
  arms     hR, hL = (x, y, z) hand targets relative to the pelvis point; eR, eL = elbow pole directions;
           shrugR/shrugL
  blade    sw (pitch: 0 forward, +up, -down), swY (yaw toward the camera), blade (length, 0 = hilt only)
  extras   breath, hairSw (+ hair swings forward), hemSw (blazer hem swings back, +), eye (0..1), palm, dial, flask,
           smear=(a0, a1) / streak / tipGlow for slash and thrust effects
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
CAMYAW = 22
SCALE = 1.36
TH, SH = 11.8, 11.3          # thigh, shin: long anime legs (hip to ankle is about half her height)
UA, FA = 6.3, 5.7            # upper arm, forearm (shoulder to hand centre)
ANK = 1.25                   # ankle height above the floor

# ---- rotations: + yaw turns forward (+x) toward the camera (+z); + pitch tips up (+y) forward; + roll tips up toward +z
def Ry(v, a):
    a = math.radians(a); c, s = math.cos(a), math.sin(a); return np.array([v[0]*c - v[2]*s, v[1], v[0]*s + v[2]*c])
def Rp(v, a):
    a = math.radians(a); c, s = math.cos(a), math.sin(a); return np.array([v[0]*c + v[1]*s, -v[0]*s + v[1]*c, v[2]])
def Rr(v, a):
    a = math.radians(a); c, s = math.cos(a), math.sin(a); return np.array([v[0], v[1]*c - v[2]*s, v[1]*s + v[2]*c])
def frame3(yaw, pitch, roll):
    """forward, up, right unit vectors of a segment turned by yaw/pitch/roll"""
    f = lambda v: Ry(Rp(Rr(np.array(v, float), roll), pitch), yaw)
    return f((1, 0, 0)), f((0, 1, 0)), f((0, 0, 1))

def ik2(a, t, l1, l2, pole):
    """two-bone IK: root a, target t, bone lengths, pole direction -> (joint, end)"""
    dv = t - a; d = np.linalg.norm(dv); u = dv/d; Ln = min(d, l1 + l2 - .02); Ln = max(Ln, abs(l1 - l2) + .05)
    w = np.asarray(pole, float) - np.dot(pole, u)*u
    w = w/np.linalg.norm(w) if np.linalg.norm(w) > 1e-6 else unit(np.cross(u, (0, 0, 1)))
    along = (l1*l1 - l2*l2 + Ln*Ln)/(2*Ln); ht = math.sqrt(max(0., l1*l1 - along*along))
    return a + u*along + w*ht, a + u*Ln

REST = dict(px=0., pelY=25.0, pelZ=0., pelYaw=20., pelPitch=2., pelRoll=0., twist=6., bend=2., side=0.,
            hYaw=6., hPitch=4., hRoll=0., fR=(-1.5, 2.4), fL=(2.5, -2.2), liftR=0., liftL=0., toeR=10., toeL=-8.,
            heelR=0., heelL=0., kneeR=0., kneeL=0., hR=(1.5, -6.5, 4.6), hL=(.5, -7.0, -4.2),
            eR=(-1, -.2, .6), eL=(-1, -.2, -.6), shrugR=0., shrugL=0., sw=-40., swY=0., blade=14., breath=0.,
            hairSw=0., hemSw=0., eye=1., palm=0., dial=0.)

def build(**kw):
    P = dict(REST); P.update(kw); m = Model()
    pel = np.array([P['px'], P['pelY'], P['pelZ']])
    pf, pu, pr = frame3(P['pelYaw'], P['pelPitch'], P['pelRoll'])
    cf, cu, cr = frame3(P['pelYaw'] + P['twist'], P['pelPitch'] + P['bend'], P['pelRoll'] + P['side'])
    wf, wu, wr = frame3(P['pelYaw'] + P['twist']*.5, P['pelPitch'] + P['bend']*.5, P['pelRoll'] + P['side']*.5)
    hf, hu, hr = frame3(P['pelYaw'] + P['twist'] + P['hYaw'], P['pelPitch'] + P['bend'] + P['hPitch'],
                        P['pelRoll'] + P['side'] + P['hRoll'])
    waist = pel + pu*3.0
    chest = waist + wu*3.9 + np.array([0, P['breath']*.5, 0])
    # ---- legs: planted ankles, knees from IK toward where the toes point
    for side, key in ((1, 'R'), (-1, 'L')):
        hip = pel + pr*1.85*side - pu*1.1
        gx, gz = P['f' + key]; heel = P['heel' + key]
        fd0 = Ry((1, 0, 0), P['toe' + key])
        ank = np.array([gx, ANK + P['lift' + key] + math.sin(math.radians(heel))*2.2, gz])
        pole = Ry((1, .15, 0), P['toe' + key] + P['knee' + key])
        knee, a = ik2(hip, ank, TH, SH, pole)
        m.capsule(hip, knee, 1.72, 1.3, 'r_pants', group='leg%d' % side, k=.9)
        m.capsule(knee, a + np.array([0, .3, 0]), 1.25, 1.08, 'r_pants', group='leg%d' % side, k=.6)
        m.capsule(a + np.array([0, .9, 0]), a + np.array([0, .2, 0]), 1.12, 1.12, 'r_pants', group='leg%d' % side, k=.4)   # hem
        fd = unit(Rp(fd0, 0) * math.cos(math.radians(heel)) + np.array([0, -math.sin(math.radians(heel)), 0]))
        fs = unit(np.cross(fd, (0, 1, 0))); fu = unit(np.cross(fs, fd))
        m.box(a + fd*1.05 - fu*.75, (1.95, .62, .92), 'r_shoe', axes=[fd, fu, fs], rnd=.42)
    # ---- hips, waist, chest
    m.ellipsoid(pel + pu*.2, (2.3, 2.1, 3.0), 'r_pants', axes=[pf, pu, pr], k=.8, group='hips')
    hem = pel + pu*1.5 - pf*(.35 + P['hemSw']*.5)
    m.ellipsoid(hem, (2.75, 2.0, 3.35), 'r_blazer', axes=[Rp(pf, -P['hemSw']*6), Rp(pu, -P['hemSw']*6), pr], group='coat', k=.7)
    m.ellipsoid(waist + wu*.4, (1.95, 2.3, 2.3), 'r_blazer', axes=[wf, wu, wr], group='coat', k=.9)
    m.ellipsoid(chest + cu*.3, (2.4, 2.9, 3.2), 'r_blazer', axes=[cf, cu, cr], group='coat', k=.9)
    # shirt V, collar, tie, lapels, badge (on the chest front)
    fr = chest + cf*2.25
    m.box(fr + cu*1.5, (.3, 1.6, .95), 'r_shirt', axes=[cf, cu, cr], rnd=.2)
    for zz in (1, -1):
        m.box(fr + cu*3.0 + cr*zz*.85 - cf*.3, (.3, .5, .65), 'r_shirt', axes=[cf, Rr(cu, 18*zz), cr], rnd=.12)
        m.box(fr + cu*.9 + cr*zz*1.25 + cf*.12, (.26, 2.1, .4), 'r_blazer', axes=[cf, Rr(cu, -12*zz), cr], rnd=.12)
    m.sphere(fr + cu*2.55 + cf*.2, .46, 'r_tie')
    m.box(fr + cu*.4 + cf*.25, (.26, 1.9, .42), 'r_tie', axes=[cf, cu, cr], rnd=.18)
    m.box(fr + cu*.1 + cr*2.0 - cf*.25, (.22, .4, .7), 'r_badge', axes=[cf, cu, cr], rnd=.1)
    # ---- neck and head
    neck = chest + cu*3.1
    head = neck + hu*4.1 + hf*.5
    HR = 3.85
    m.capsule(neck - cu*.5, head - hu*2.6, .9, .85, 'r_skin')
    m.sphere(head, HR, 'r_skin')
    m.ellipsoid(head + hf*2.2 - hu*1.85, (1.75, 1.55, 2.35), 'r_skin', axes=[hf, hu, hr], k=.6)   # jaw and chin
    eo = max(0., min(1., P['eye']))
    for zz, sc in ((1.35, 1.0), (-1.2, .82)):                                 # big eyes, the far one foreshortened
        e0 = head + hf*(HR - .3) + hu*.05 + hr*zz
        if eo > .15:
            m.box(e0, (.3, .78*eo*sc + .12, .58*sc), 'r_eye', axes=[hf, hu, hr], rnd=.05)
            m.box(e0 + hu*(.82*eo*sc + .12), (.3, .17, .7*sc), 'r_hair', axes=[hf, hu, hr], rnd=.02)
        else:
            m.box(e0, (.3, .13, .6*sc), 'r_hair', axes=[hf, hu, hr], rnd=.02)
    m.box(head + hf*(HR - .05) - hu*1.85 + hr*.35, (.2, .11, .42), 'r_tie', axes=[hf, hu, hr], rnd=.02)
    # hair: a rounded bob. A crown over the skull with the face cut out low (so the bangs fall to the brows), full sides
    # that drop to the jaw, a fuller back; it all lags the head (hairSw)
    sw = P['hairSw']; lag = -hf*sw*.45 - hu*abs(sw)*.12
    hi = len(m.prims)
    m.sphere(head + hu*.55 - hf*.45, HR + .6, 'r_hair', group='hair', k=.7)
    m.cut(hi, head + hf*(HR + 1.25) - hu*1.75, HR + .25)
    m.ellipsoid(head - hf*1.7 - hu*1.0 + lag, (2.7, 3.6, HR + .3), 'r_hair', axes=[hf, hu, hr], group='hair', k=.9)
    for zz in (1, -1):                                                         # the sides of the bob, to the jaw
        m.ellipsoid(head + hr*zz*(HR - .2) - hu*1.55 + hf*.25 + lag*1.3, (2.25, 2.85, 1.2), 'r_hair',
                    axes=[Rr(hf, 0), Rr(hu, -8*zz), hr], group='hair', k=.8)
    m.ellipsoid(head + hf*(HR - 1.0) + hu*(HR - 1.45) + hf*max(0, sw)*.2, (.9, 1.3, HR - .3), 'r_hair',
                axes=[Rp(hf, 30), Rp(hu, 30), hr], group='hair', k=.9)         # bangs, swept down over the brow
    # headphones
    pts = [head + hu*(2.1 + 3.25*math.sin(a)) + hr*((HR + .75)*math.cos(a)) - hf*1.25 for a in np.linspace(0, math.pi, 7)]
    for a_, b_ in zip(pts, pts[1:]): m.capsule(a_, b_, .52, .52, 'r_band')
    for zz in (1, -1):
        cc = head - hf*1.25 + hu*.1 + hr*zz*(HR + .42)
        m.cyl(cc, hr, 1.75, .66, 'r_phone', rnd=.33)
        m.cyl(cc + hr*zz*.72, hr, 1.05, .2, 'r_band', rnd=.15)
    # ---- arms: hands to their targets, elbows toward their poles
    hands = {}; elbows = {}
    for side, key in ((1, 'R'), (-1, 'L')):
        s0 = chest + cu*(2.1 + P['shrug' + key]*.5) + cr*3.25*side - cf*.25
        t = pel + np.array(P['h' + key], float) + np.array([0, P['breath']*.4, 0])
        e, hn = ik2(s0, t, UA, FA, P['e' + key])
        fa = unit(hn - e)
        m.ellipsoid(s0 + cu*.35, (1.9, 1.55, 1.7), 'r_blazer', axes=[cf, cu, cr], group='coat', k=.8)
        m.capsule(s0, e, 1.38, 1.18, 'r_blazer', group='arm%d' % side, k=.6)
        m.capsule(e, hn - fa*.85, 1.18, 1.05, 'r_blazer', group='arm%d' % side, k=.5)
        m.capsule(hn - fa*1.2, hn - fa*.65, .9, .9, 'r_shirt')
        m.sphere(hn, .92, 'r_skin')
        hands[side] = hn; elbows[side] = e
    # ---- the light blade in her right hand
    hR = hands[1]; sd = unit(Ry(Rp((1, 0, 0), -P['sw']), P['swY'])); bs = unit(np.cross((0, 0, 1), sd)) if abs(sd[2]) < .95 else unit(np.cross((0, 1, 0), sd))
    m.capsule(hR - sd*1.8, hR + sd*1.3, .62, .62, 'r_hilt')
    m.cyl(hR + sd*1.55, sd, .9, .22, 'r_hilt', rnd=.1)
    m.sphere(hR - sd*2.05, .55, 'r_holo')
    if P['blade'] > .5:
        m.blade(hR + sd*1.8, sd, bs, P['blade'], .7, .22, .28, 'r_holo')
    if P.get('smear'):
        a0, a1 = P['smear']; n = max(3, int(abs(a1 - a0)/4))
        for j in range(n + 1):
            t = j/n; ang = a0 + (a1 - a0)*t
            gd = unit(Ry(Rp((1, 0, 0), -ang), P['swY'])); gs = unit(np.cross((0, 0, 1), gd))
            ln = P['blade']*(.18 + .32*t)
            m.blade(hR + gd*(1.8 + P['blade'] - ln) - np.array([0, 0, .8 + .1*j]), gd, gs, ln, .3 + .3*t, .2 + .24*t, .2,
                    'r_smear' if t > .5 else 'r_smear2')
    if P.get('streak'):
        L_ = P['streak']
        for off, ln in ((0, 1.0), (1.7, .7), (-1.7, .6)):
            o = bs*off - np.array([0, 0, .8])
            m.capsule(hR - sd*(2.3 + L_*ln) + o, hR - sd*2.3 + o, .28, .42, 'r_smear')
        m.capsule(hR + sd*(P['blade'] + 1.8) + np.array([0, 0, .4]), hR + sd*(P['blade'] + 1.8 + L_*.35) + np.array([0, 0, .4]), .48, .2, 'r_smear')
    if P.get('tipGlow'):
        m.sphere(hR + sd*(P['blade'] + 2.0), P['tipGlow'], 'r_chrono')
    # ---- left hand: the time dial, or the flask
    hL = hands[-1]; ax_ = unit(hL - elbows[-1])
    if P['palm'] > 0:
        m.sphere(hL + ax_*.5 + np.array([0, .9 + P['palm']*.6, 0]), P['palm'], 'r_chrono')   # a mote of light over the palm
    if P['dial'] > 0:
        c = hL + ax_*2.4 + np.array([1.1, 0, 0]); r = P['dial']; side_ = unit(np.array([-.55, 0, 1.]))
        for i in range(18):
            a0 = i/18*2*math.pi; a1 = (i + .62)/18*2*math.pi
            p0 = c + np.array([0, math.sin(a0)*r, 0]) + side_*math.cos(a0)*r; p1 = c + np.array([0, math.sin(a1)*r, 0]) + side_*math.cos(a1)*r
            m.capsule(p0, p1, .3, .3, 'r_chrono')
        m.capsule(c, c + np.array([0, r*.7, 0]), .26, .26, 'r_chrono'); m.capsule(c, c + side_*r*.45, .26, .26, 'r_chrono')
        m.sphere(c, .5, 'r_chrono')
    if P.get('flask'):
        m.sphere(hL + ax_*1.9, 1.45, 'r_draught')
        m.capsule(hL + ax_*3.0, hL + ax_*4.3, .52, .48, 'r_glass')
    return m

def frame(**kw):
    R = render(build(**kw), W, H, ANCHOR, yaw=kw.get('camYaw', CAMYAW), scale=SCALE)
    return to_img(*finish(R, inner=1.7))        # a lower depth step than the knight's, so the sleeves part from the jacket

if __name__ == '__main__':
    from anim import strip
    strip([frame()], '/tmp/rin.png', scale=6)
    print('ok')
