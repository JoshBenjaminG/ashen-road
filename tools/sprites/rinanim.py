"""Rin's poses and animation frames: her own stance, idle, step, attacks, guard, focus and flask (not the knight's).

Frame names match what the engine asks for (see js/engine.js: the player sprite block and KSEQ), with her stance as '2':
  shared:   sl_* slash, th_* thrust, cs_* cast, parry, deflect, hurt, focus, focus2, drink1, drink2
            (+ the legacy names swing_hi/swing_lo/follow/thrust/thrust2/cast_up/cast_fw as aliases)
  stance:   s2_idle0..5, s2_dash, s2_land, s2_land2 (her step has a third frame), s2_parry_in, s2_whiff,
            s2_deflect_rec, s2_hurt_rec, s2_slash_rec, s2_thrust_rec, s2_cast_rec, s2_{sl,th,cs}_rec1..3
Timings for the action sequences are the engine's KSEQ (shared by every character), so the hits land on the same frame.

Her style: lighter on her feet than the knight. A low, narrow ready stance with the light blade held low and forward and
her free hand up, open, ready to stop time. Slashes are fast and wide with the hair flung after them; the thrust is a long
lunge; casts start with a touch to her headphones and end with a dial of light at her palm. Focus (charging the time stop)
is both hands to the headphones, eyes closed."""
from rin3d import REST
from anim import lerp_pose

FEET = dict(hipW=2.0, ankleOut=1.2, footYawR=8, footYawL=48, poleR=20, poleL=72)
def L(ph, fR, fL, **kw): return dict(FEET, ph=ph, fR=fR, fL=fL, **kw)
def mix(a, b, t, **over):
    d = lerp_pose(dict(REST, **a), dict(REST, **b), t); d.update(over); return d

# ---- her ready stance
I = dict(L(18.5, 8, -7), lean=7, head=-2, shR=26, elR=58, sword=-22, shL=52, elL=70, spL=10, hairSw=0)

F = {}
# ---- idle: a slow breath, the blade tip bobbing, the hair settling (6 frames at 160 ms)
for k in range(6):
    b = [0, .35, .7, .7, .35, 0][k]
    F['s2_idle%d' % k] = dict(I, ph=I['ph'] - b*.5, breath=b*.9, shR=I['shR'] + b*3, shL=I['shL'] + b*4, elL=I['elL'] - b*3,
                              sword=I['sword'] + b*4, head=I['head'] - b*1.5, hairSw=[0, .3, .6, .5, .2, 0][k], eye=1 if k != 3 else .55)
# ---- the step (Battle Network timing: dash during the 50 ms wind-up, land / land2 across the arrival): a low quick
#      skip with the back foot kicked up and the hair streaming, a soft crouch on arrival, then up again
F['s2_dash'] = dict(lean=17, head=-6, spine=2, hipR=40, kneeR=34, hipL=-34, kneeL=78, air=1.6, shR=-6, elR=40, sword=-40,
                    shL=70, elL=50, spL=14, hairSw=-1.6, breath=-.2)
F['s2_land'] = dict(L(16.9, 9, -8), lean=13, head=-4, shR=20, elR=64, sword=-30, shL=60, elL=62, spL=12, hairSw=1.3)
F['s2_land2'] = dict(L(18.0, 8, -7), lean=9, head=-3, shR=24, elR=60, sword=-24, shL=55, elL=68, spL=10, hairSw=.6)

# ---- slash: blade wound back over the shoulder, a wide falling cut with a smear, a low held follow-through
SL = {
    'sl_wind':   dict(L(18.9, 7, -9), x=-1.2, lean=2, spine=-8, head=4, shR=150, elR=50, sword=132, shL=70, elL=60, spL=16, hairSw=-.4),
    'sl_hi':     dict(L(18.4, 10, -9), x=-.2, lean=8, spine=-3, head=2, shR=138, elR=14, sword=66, shL=46, elL=58, hairSw=-.8),
    'sl_mid':    dict(L(17.8, 12, -8), x=.7, lean=14, head=-2, shR=104, elR=4, sword=18, shL=18, elL=50, hairSw=-1.2, smear=(70, 22)),
    'sl_lo':     dict(L(17.4, 13, -8), x=1.2, lean=17, head=-4, shR=70, elR=6, sword=-38, shL=0, elL=42, hairSw=-1.4, smear=(22, -34)),
    'sl_follow': dict(L(17.3, 13, -8), x=1.3, lean=16, head=-4, shR=40, elR=16, sword=-70, shL=-10, elL=36, hairSw=.2, smear=(-36, -66)),
    'sl_hold':   dict(L(17.4, 13, -8), x=1.2, lean=14, head=-3, shR=32, elR=22, sword=-78, shL=-6, elL=40, hairSw=.8),
}
# ---- thrust: blade drawn back to the hip, free hand aimed down the row, a long lunge, a held extension
TH = {
    'th_wind':  dict(L(18.8, 7, -10), x=-2.0, lean=3, spine=-4, head=1, shR=-34, elR=108, sword=2, shL=84, elL=10, spL=12, hairSw=-.3),
    'th_push':  dict(L(17.4, 13, -10), x=.4, lean=15, head=-4, shR=34, elR=52, sword=3, shL=50, elL=30, hairSw=-1.0, streak=8),
    'th_ext':   dict(L(16.6, 16, -10), x=1.6, lean=21, head=-8, shR=92, elR=0, sword=4, shL=-14, elL=34, hairSw=-1.6, streak=14),
    'th_hold':  dict(L(16.5, 16, -10), x=2.0, lean=22, head=-8, shR=96, elR=0, sword=4, shL=-18, elL=34, hairSw=-.9, streak=5),
    'th_hold2': dict(L(16.6, 16, -10), x=1.8, lean=21, head=-7, shR=94, elR=2, sword=5, shL=-14, elL=36, breath=.3, hairSw=.4),
}
# ---- cast (time magic): a touch to the headphones, the palm raised and lit, then a dial of light thrown forward.
#      The blade stays low in the other hand.
CS = {
    'cs_gather': dict(L(18.8, 8, -8), x=-.6, lean=4, head=6, shR=10, elR=50, sword=-46, shL=160, elL=150, spL=4, eye=.4, palm=.7, hairSw=.3),
    'cs_up':     dict(L(19.1, 8, -8), lean=-2, head=9, shR=14, elR=46, sword=-50, shL=150, elL=30, eye=1, palm=1.5, hairSw=-.2),
    'cs_peak':   dict(L(19.2, 8, -8), lean=-4, head=11, shR=16, elR=44, sword=-52, shL=156, elL=18, breath=.5, palm=2.3, hairSw=-.5),
    'cs_fw':     dict(L(18.0, 11, -8), x=.6, lean=12, head=-1, shR=12, elR=52, sword=-44, shL=86, elL=2, palm=1.4, dial=4.4, hairSw=-1.2),
    'cs_fw2':    dict(L(17.9, 11, -8), x=.9, lean=13, head=-2, shR=14, elR=54, sword=-42, shL=82, elL=6, palm=.7, dial=5.8, hairSw=.3),
}
for grp in (SL, TH, CS): F.update(grp)
# ---- guard, deflect, hurt
F['parry']   = dict(L(18.1, 8, -9), lean=4, head=-3, shR=64, elR=74, sword=84, swz=.15, shL=58, elL=86, spL=8, hairSw=.2)
F['deflect'] = dict(L(18.7, 6, -11), x=-.8, lean=-4, head=4, shR=112, elR=30, sword=120, shL=30, elL=50, hairSw=-1.2, palm=1.0)
F['hurt']    = dict(L(19.4, 6, -11), x=-1.2, lean=-10, head=-16, spine=-6, shR=-10, elR=30, sword=-60, shL=-20, elL=24, hairSw=1.6, eye=.2)
# ---- focus (charging the time stop): both hands to the headphones, eyes closed, the blade put away (hilt only)
F['focus']   = dict(L(18.9, 6, -6), lean=2, head=8, shR=150, elR=148, sword=60, blade=0, shL=150, elL=148, spR=-2, spL=-2, eye=0, hairSw=.2)
F['focus2']  = dict(F['focus'], breath=.6, head=10, ph=18.7, palm=.6, hairSw=.4)
# ---- the flask: a small vial of violet light
F['drink1']  = dict(L(18.9, 7, -7), lean=5, head=-4, shR=22, elR=40, sword=-44, shL=112, elL=96, spL=-12, flask=1)
F['drink2']  = dict(F['drink1'], lean=-2, head=-18, shL=106, elL=104)
# ---- legacy names (older engine fallbacks point at these)
F.update(swing_hi=F['sl_hi'], swing_lo=F['sl_lo'], follow=F['sl_follow'], thrust=F['th_ext'], thrust2=F['th_hold'],
         cast_up=F['cs_up'], cast_fw=F['cs_fw'])

# ---- transitions back into the stance
F['s2_parry_in']    = mix(I, F['parry'], .55)
F['s2_whiff']       = mix(F['parry'], I, .45, lean=1, shL=40)
F['s2_deflect_rec'] = mix(F['deflect'], I, .5)
F['s2_hurt_rec']    = mix(F['hurt'], I, .5, eye=.7)
F['s2_slash_rec']   = mix(SL['sl_hold'], I, .55)
F['s2_thrust_rec']  = mix(TH['th_hold2'], I, .5)
F['s2_cast_rec']    = mix(CS['cs_fw2'], I, .5, dial=0)
for key, last in (('sl', 'sl_hold'), ('th', 'th_hold2'), ('cs', 'cs_fw2')):
    end = F[last]
    F[f's2_{key}_rec1'] = mix(end, I, .38, hairSw=-.6)
    F[f's2_{key}_rec2'] = mix(end, I, .74, hairSw=.6)
    F[f's2_{key}_rec3'] = mix(end, I, 1.06, hairSw=.2, breath=.25)          # settles slightly past the stance
for n in list(F):
    if '_rec' in n or n in ('s2_parry_in', 's2_whiff'):
        for k in ('smear', 'streak', 'tipGlow', 'dial'): F[n].pop(k, None)

FRAMES = F

if __name__ == '__main__':
    import sys
    import rin3d
    from anim import strip, preview
    SEQ = {'slash': ['s2_idle0', 'sl_wind', 'sl_hi', 'sl_mid', 'sl_lo', 'sl_follow', 'sl_hold', 's2_sl_rec1', 's2_sl_rec2', 's2_sl_rec3'],
           'thrust': ['s2_idle0', 'th_wind', 'th_push', 'th_ext', 'th_hold', 'th_hold2', 's2_th_rec1', 's2_th_rec2', 's2_th_rec3'],
           'cast': ['s2_idle0', 'cs_gather', 'cs_up', 'cs_peak', 'cs_fw', 'cs_fw2', 's2_cs_rec1', 's2_cs_rec2', 's2_cs_rec3'],
           'move': ['s2_idle0', 's2_dash', 's2_land', 's2_land2', 's2_idle0'],
           'idle': ['s2_idle%d' % k for k in range(6)],
           'other': ['parry', 'deflect', 'hurt', 'focus', 'focus2', 'drink1', 'drink2']}
    want = sys.argv[1:] or list(SEQ)
    for k in want:
        strip([rin3d.frame(**F[n]) for n in SEQ[k]], f'/tmp/rin_{k}.png', scale=3, labels=SEQ[k])
    print('ok')
