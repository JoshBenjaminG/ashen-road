"""Rin's poses and animation frames, on her jointed rig (rin3d.py): stance, idle, step, attacks, guard, focus and flask.

Frame names match what the engine asks for (see js/engine.js: the player sprite block and KSEQ), with her stance as '2':
  shared:   sl_* slash, th_* thrust, cs_* cast, parry, deflect, hurt, focus, focus2, drink1, drink2
            (+ the legacy names swing_hi/swing_lo/follow/thrust/thrust2/cast_up/cast_fw as aliases)
  stance:   s2_idle0..5, s2_dash, s2_land, s2_land2 (her step has a third frame), s2_parry_in, s2_whiff,
            s2_deflect_rec, s2_hurt_rec, s2_slash_rec, s2_thrust_rec, s2_cast_rec, s2_{sl,th,cs}_rec1..3
Timings for the action sequences are the engine's KSEQ (shared by every character), so the hits land on the same frame.

Her stance is a relaxed contrapposto, not a fighter's crouch: weight settled on the near (right) leg with that hip up and
the shoulders tipped against it, the front heel lifted, the light blade hanging loose and forward of her thigh, the free
hand idle at chest height with a mote of time light over the palm. Everything moves from there: the step is a light
skip, the slash a one-handed cut from over the shoulder, the thrust a lunge, the cast a touch to her headphones and a
dial of light thrown from the palm."""
from rin3d import REST
from anim import lerp_pose

def P(**kw): return dict(REST, **kw)
def mix(a, b, t, **over):
    d = lerp_pose(dict(REST, **a), dict(REST, **b), t); d.update(over); return d

FR, FL = (-1.6, 2.5), (3.2, -.8)                     # where her feet stand in the stance
# ---- her stance
I = P(px=-.4, pelY=25.0, pelZ=1.0, pelYaw=20, pelPitch=1, pelRoll=-8, twist=5, bend=0, side=12, hYaw=-4, hPitch=3,
      hRoll=7, fR=FR, fL=FL, toeR=25, toeL=-4, heelL=14, hR=(2.3, -6.6, 6.0), eR=(-1, 0, .9), sw=-46, swY=16,
      hL=(4.2, 3.4, -2.2), eL=(-.5, -1, -.8), palm=.6)

F = {}
# ---- idle: 6 frames. The pelvis settles about a pixel and comes back (the drop is quicker than the rise), the chest
#      breathes, the hands drift a pixel or two, and the hair and the jacket hem trail the body by a frame.
B_ = [0, .25, .55, .85, 1, .45]
for k in range(6):
    b = B_[k]; lag = B_[k - 1]
    F['s2_idle%d' % k] = dict(I, pelY=I['pelY'] - b*.7, breath=b*.8, side=I['side'] + b*1.5, hPitch=I['hPitch'] + b*1.5,
                              hR=(2.3, -6.6 + b*.5, 6.0), sw=I['sw'] + b*4, hL=(4.2 + b*.3, 3.4 - b*.9, -2.2),
                              palm=.6 + .15*(k % 3 == 1), hairSw=.35*lag, hemSw=.3*lag, eye=.5 if k == 4 else 1)
# ---- the step (Battle Network timing: dash during the 50 ms wind-up, land / land2 across the arrival): a light skip
#      with the back foot flicked up and the hair streaming, a soft landing on the front foot, then up into the stance
F['s2_dash'] = P(px=1.2, pelY=26.2, pelZ=.4, pelYaw=12, pelPitch=12, pelRoll=-2, twist=0, bend=4, side=4, hYaw=-6,
                 hPitch=6, fR=(-4.4, 2.2), liftR=3.0, heelR=40, toeR=10, fL=(4.0, -1.2), liftL=1.4, heelL=10,
                 hR=(-1.5, -5.4, 6.0), eR=(-1, .3, .8), sw=-125, swY=10, hL=(5.2, 1.0, -2.0), palm=.4,
                 hairSw=-1.5, hemSw=1.3, breath=-.2)
F['s2_land'] = P(px=.6, pelY=23.4, pelZ=.6, pelYaw=16, pelPitch=9, pelRoll=-4, twist=4, bend=5, side=6, hYaw=-4,
                 hPitch=6, fR=(-2.4, 2.5), toeR=25, heelR=12, fL=(4.0, -.9), toeL=-2, hR=(2.6, -5.4, 6.0), sw=-70,
                 swY=14, hL=(5.0, 2.0, -2.2), palm=.5, hairSw=1.3, hemSw=-.6)
F['s2_land2'] = mix(F['s2_land'], I, .72, hairSw=.5, hemSw=-.2)

# ---- slash: blade raised over the near shoulder with the chest wound away, a falling one-handed cut on a step in,
#      the blade carried past centre and held low
SL = {
    'sl_wind':   P(px=-1.0, pelY=25.0, pelZ=.8, pelYaw=10, pelPitch=-2, pelRoll=-6, twist=-16, bend=-4, side=6, hYaw=4,
                   hPitch=2, fR=FR, toeR=30, fL=(3.0, -.8), heelL=24, hR=(-2.2, 12.8, 4.6), eR=(-.3, 1, .9), sw=145,
                   swY=6, hL=(5.4, 4.6, -1.8), palm=.4, hairSw=-.3),
    'sl_hi':     P(px=-.2, pelY=24.6, pelZ=.6, pelYaw=14, pelPitch=4, pelRoll=-4, twist=-6, bend=2, side=4, hYaw=0,
                   hPitch=4, fR=FR, toeR=30, fL=(4.4, -.9), hR=(2.4, 13.0, 4.8), eR=(-.6, .6, 1), sw=82, swY=6,
                   hL=(4.2, 3.0, -2.6), hairSw=-.7),
    'sl_mid':    P(px=1.0, pelY=24.0, pelZ=.4, pelYaw=18, pelPitch=9, pelRoll=-3, twist=10, bend=5, side=3, hYaw=-4,
                   hPitch=6, fR=FR, toeR=30, fL=(5.6, -1.0), hR=(7.0, 6.8, 4.4), eR=(-1, 0, 1), sw=24, swY=6,
                   hL=(2.0, 2.0, -3.6), hairSw=-1.1, hemSw=.6, smear=(82, 24)),
    'sl_lo':     P(px=1.6, pelY=23.6, pelZ=.3, pelYaw=22, pelPitch=13, pelRoll=-2, twist=20, bend=7, side=2, hYaw=-8,
                   hPitch=8, fR=FR, toeR=30, heelR=10, fL=(5.8, -1.0), hR=(7.6, .6, 3.6), eR=(-1, -.3, 1), sw=-34,
                   swY=8, hL=(.4, 1.0, -4.2), hairSw=-1.4, hemSw=.9, smear=(24, -34)),
    'sl_follow': P(px=1.7, pelY=23.5, pelZ=.3, pelYaw=24, pelPitch=13, pelRoll=-2, twist=24, bend=7, side=2, hYaw=-8,
                   hPitch=9, fR=FR, toeR=30, heelR=12, fL=(5.8, -1.0), hR=(5.4, -3.6, 2.6), eR=(-1, -.3, 1), sw=-72,
                   swY=10, hL=(.2, .6, -4.4), hairSw=.3, hemSw=.4, smear=(-34, -72)),
    'sl_hold':   P(px=1.6, pelY=23.6, pelZ=.3, pelYaw=24, pelPitch=12, pelRoll=-2, twist=22, bend=6, side=2, hYaw=-7,
                   hPitch=8, fR=FR, toeR=30, heelR=10, fL=(5.8, -1.0), hR=(5.0, -4.0, 2.8), eR=(-1, -.3, 1), sw=-76,
                   swY=10, hL=(.4, .8, -4.3), hairSw=.8, hemSw=-.2),
}
# ---- thrust: blade drawn back to the hip and level, the free hand sighting down the row, a long lunge, a held reach
TH = {
    'th_wind':  P(px=-1.6, pelY=24.6, pelZ=.8, pelYaw=8, pelPitch=0, pelRoll=-5, twist=-12, bend=0, side=5, hYaw=6,
                  hPitch=4, fR=FR, toeR=34, fL=(3.0, -.8), heelL=16, hR=(-3.4, -.8, 4.8), eR=(-1, .2, .8), sw=2,
                  swY=2, hL=(6.4, 5.0, -1.2), palm=.5, hairSw=-.3),
    'th_push':  P(px=1.6, pelY=23.6, pelZ=.5, pelYaw=14, pelPitch=10, pelRoll=-3, twist=2, bend=4, side=3, hYaw=-2,
                  hPitch=6, fR=(-1.8, 2.5), toeR=34, heelR=14, fL=(7.0, -1.0), hR=(5.0, 1.8, 4.0), eR=(-1, -.5, .9),
                  sw=3, swY=2, hL=(3.0, 3.6, -2.8), hairSw=-1.0, hemSw=.8, streak=8),
    'th_ext':   P(px=3.0, pelY=22.6, pelZ=.4, pelYaw=12, pelPitch=16, pelRoll=-2, twist=6, bend=6, side=2, hYaw=-6,
                  hPitch=10, fR=(-1.8, 2.5), toeR=34, heelR=24, fL=(8.6, -1.0), hR=(11.0, 2.4, 3.0), eR=(-.4, -1, .6),
                  sw=3, swY=1, hL=(-2.4, 1.6, -4.4), eL=(.2, -1, -.6), hairSw=-1.6, hemSw=1.2, streak=14),
    'th_hold':  P(px=3.2, pelY=22.5, pelZ=.4, pelYaw=12, pelPitch=17, pelRoll=-2, twist=6, bend=6, side=2, hYaw=-6,
                  hPitch=10, fR=(-1.8, 2.5), toeR=34, heelR=24, fL=(8.6, -1.0), hR=(11.2, 2.2, 3.0), eR=(-.4, -1, .6),
                  sw=3, swY=1, hL=(-2.6, 1.4, -4.4), eL=(.2, -1, -.6), hairSw=-.9, hemSw=.5, streak=5),
    'th_hold2': P(px=3.0, pelY=22.7, pelZ=.4, pelYaw=12, pelPitch=16, pelRoll=-2, twist=6, bend=5, side=2, hYaw=-5,
                  hPitch=9, fR=(-1.8, 2.5), toeR=34, heelR=22, fL=(8.6, -1.0), hR=(10.8, 2.0, 3.0), eR=(-.4, -1, .6),
                  sw=4, swY=1, hL=(-2.2, 1.6, -4.4), eL=(.2, -1, -.6), breath=.3, hairSw=.4, hemSw=-.3),
}
# ---- cast (time magic): the blade dims to its hilt as her near hand goes to her headphones, the free hand rises and
#      lights, then throws a dial of light forward while the blade comes back on
CS = {
    'cs_gather': P(px=-.6, pelY=25.0, pelZ=.9, pelYaw=18, pelPitch=0, pelRoll=-7, twist=4, bend=-1, side=10, hYaw=-2,
                   hPitch=8, hRoll=8, fR=FR, toeR=25, fL=FL, heelL=14, hR=(.8, 15.2, 5.3), eR=(.2, -1, 1), sw=60,
                   swY=20, blade=0, hL=(4.0, .4, -2.4), palm=.9, eye=.35, hairSw=.3),
    'cs_up':     P(px=-.4, pelY=25.3, pelZ=.8, pelYaw=20, pelPitch=-3, pelRoll=-6, twist=6, bend=-4, side=8, hYaw=-2,
                   hPitch=-4, hRoll=5, fR=FR, toeR=25, fL=FL, heelL=18, hR=(.9, 15.0, 5.3), eR=(.2, -1, 1), sw=60,
                   swY=20, blade=0, hL=(6.4, 10.4, -1.0), eL=(-.6, -1, -.6), palm=1.4, hairSw=-.2),
    'cs_peak':   P(px=-.4, pelY=25.4, pelZ=.8, pelYaw=20, pelPitch=-4, pelRoll=-6, twist=6, bend=-5, side=8, hYaw=-2,
                   hPitch=-7, hRoll=4, fR=FR, toeR=25, fL=FL, heelL=20, hR=(.9, 15.0, 5.3), eR=(.2, -1, 1), sw=60,
                   swY=20, blade=0, hL=(5.0, 17.4, -.6), eL=(-.2, -1, -.8), palm=2.1, breath=.5, hairSw=-.5),
    'cs_fw':     P(px=1.0, pelY=24.2, pelZ=.6, pelYaw=12, pelPitch=8, pelRoll=-4, twist=-2, bend=4, side=4, hYaw=-4,
                   hPitch=4, fR=FR, toeR=28, fL=(4.6, -.9), hR=(1.0, -6.0, 6.0), eR=(-1, 0, .9), sw=-50, swY=14,
                   blade=6, hL=(9.4, 6.0, -.6), eL=(-1, -.8, -.4), palm=1.4, dial=4.4, hairSw=-1.2, hemSw=.7),
    'cs_fw2':    P(px=1.2, pelY=24.2, pelZ=.6, pelYaw=12, pelPitch=8, pelRoll=-4, twist=-2, bend=4, side=4, hYaw=-4,
                   hPitch=4, fR=FR, toeR=28, fL=(4.6, -.9), hR=(1.4, -6.2, 6.0), eR=(-1, 0, .9), sw=-48, swY=14,
                   hL=(9.2, 5.8, -.6), eL=(-1, -.8, -.4), palm=.7, dial=5.8, hairSw=.3, hemSw=-.2),
}
for grp in (SL, TH, CS): F.update(grp)
# ---- guard, deflect, hurt
F['parry']   = P(px=-.2, pelY=24.2, pelZ=.6, pelYaw=16, pelPitch=4, pelRoll=-4, twist=4, bend=3, side=5, hYaw=-6,
                 hPitch=6, fR=FR, toeR=30, fL=(3.6, -.9), heelL=6, hR=(5.2, 4.4, 4.4), eR=(-1, -.6, .9), sw=86, swY=12,
                 hL=(4.6, 2.6, -1.2), eL=(-1, -.6, -.8), palm=.5, hairSw=.2)
F['deflect'] = P(px=-1.0, pelY=24.6, pelZ=.6, pelYaw=14, pelPitch=-4, pelRoll=-4, twist=-2, bend=-4, side=4, hYaw=0,
                 hPitch=0, fR=FR, toeR=30, fL=(3.4, -.9), heelL=10, hR=(3.4, 8.4, 4.4), eR=(-1, -.4, .9), sw=124,
                 swY=10, hL=(4.4, 3.4, -1.4), palm=1.1, hairSw=-1.2, hemSw=.6)
F['hurt']    = P(px=-1.4, pelY=24.8, pelZ=.6, pelYaw=24, pelPitch=-9, pelRoll=-3, twist=8, bend=-8, side=4, hYaw=8,
                 hPitch=-14, hRoll=-6, fR=(-2.0, 2.5), toeR=30, fL=(2.6, -.9), heelL=22, hR=(-.8, -4.4, 6.4),
                 eR=(-1, .4, .8), sw=-80, swY=20, hL=(-.6, -2.0, -4.6), eL=(-1, .4, -.6), hairSw=1.6, hemSw=-1.0, eye=.2)
# ---- focus (charging the time stop): both hands to the headphones, head bowed, eyes closed, the blade down to its hilt
F['focus']   = P(px=-.4, pelY=24.9, pelZ=.7, pelYaw=18, pelPitch=2, pelRoll=-5, twist=6, bend=2, side=6, hYaw=-2,
                 hPitch=10, hRoll=3, fR=FR, toeR=25, fL=(2.8, -.9), hR=(.8, 15.0, 5.3), eR=(.2, -1, 1), sw=60, swY=20,
                 blade=0, hL=(1.0, 15.0, -4.6), eL=(.4, -1, -1), eye=0, hairSw=.2)
F['focus2']  = dict(F['focus'], breath=.6, hPitch=12, pelY=24.8, palm=.6, hairSw=.4)
# ---- the flask: a small vial of violet light, tipped back
F['drink1']  = P(px=-.4, pelY=24.9, pelZ=.8, pelYaw=20, pelPitch=1, pelRoll=-6, twist=6, bend=0, side=8, hYaw=-4,
                 hPitch=4, fR=FR, toeR=25, fL=FL, heelL=12, hR=(1.6, -6.6, 6.0), sw=-60, swY=16,
                 hL=(4.4, 9.4, -1.2), eL=(-.6, -1, -.8), flask=1)
F['drink2']  = dict(F['drink1'], pelPitch=-3, bend=-4, hPitch=-16, hL=(3.6, 14.0, -.8))
# ---- legacy names (older engine fallbacks point at these)
F.update(swing_hi=F['sl_hi'], swing_lo=F['sl_lo'], follow=F['sl_follow'], thrust=F['th_ext'], thrust2=F['th_hold'],
         cast_up=F['cs_up'], cast_fw=F['cs_fw'])

# ---- transitions back into the stance
F['s2_parry_in']    = mix(I, F['parry'], .55)
F['s2_whiff']       = mix(F['parry'], I, .45, pelPitch=0)
F['s2_deflect_rec'] = mix(F['deflect'], I, .5)
F['s2_hurt_rec']    = mix(F['hurt'], I, .5, eye=.7)
F['s2_slash_rec']   = mix(SL['sl_hold'], I, .55)
F['s2_thrust_rec']  = mix(TH['th_hold2'], I, .5)
F['s2_cast_rec']    = mix(CS['cs_fw2'], I, .5, dial=0)
for key, last in (('sl', 'sl_hold'), ('th', 'th_hold2'), ('cs', 'cs_fw2')):
    end = F[last]
    F[f's2_{key}_rec1'] = mix(end, I, .38, hairSw=-.6, hemSw=.4)
    F[f's2_{key}_rec2'] = mix(end, I, .74, hairSw=.6, hemSw=-.3)
    F[f's2_{key}_rec3'] = mix(end, I, 1.06, hairSw=.2, breath=.25)          # settles slightly past the stance
for n in list(F):
    if '_rec' in n or n in ('s2_parry_in', 's2_whiff'):
        for k in ('smear', 'streak', 'tipGlow', 'dial'): F[n].pop(k, None)

FRAMES = F

if __name__ == '__main__':
    import sys
    sys.path.insert(0, '/tmp')
    import rin3d
    from rv import view
    SEQ = {'slash': ['s2_idle0', 'sl_wind', 'sl_hi', 'sl_mid', 'sl_lo', 'sl_follow', 'sl_hold', 's2_sl_rec1', 's2_sl_rec2', 's2_sl_rec3'],
           'thrust': ['s2_idle0', 'th_wind', 'th_push', 'th_ext', 'th_hold', 'th_hold2', 's2_th_rec1', 's2_th_rec2', 's2_th_rec3'],
           'cast': ['s2_idle0', 'cs_gather', 'cs_up', 'cs_peak', 'cs_fw', 'cs_fw2', 's2_cs_rec1', 's2_cs_rec2', 's2_cs_rec3'],
           'move': ['s2_idle0', 's2_dash', 's2_land', 's2_land2', 's2_idle0'],
           'idle': ['s2_idle%d' % k for k in range(6)],
           'other': ['parry', 'deflect', 'hurt', 'focus', 'focus2', 'drink1', 'drink2']}
    want = sys.argv[1:] or list(SEQ)
    for k in want:
        view([rin3d.frame(**F[n]) for n in SEQ[k]], f'/tmp/rin_{k}.png', SEQ[k], scale=3)
    print('ok')
