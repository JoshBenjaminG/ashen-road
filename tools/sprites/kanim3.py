"""Detailed card animations for the knight rig (all three characters share them).

Every card action now plays as a short, fully keyed sequence instead of 3 poses:
  anticipation -> strike (with smear / speed-line frames) -> held follow-through -> 3 recovery frames easing back
  into the character's ready stance (with a small settle). Hits still land at the strike, so the game stays snappy;
  the extra frames live mostly in the follow-through and recovery, where the player is free to act again.

Shared frames (any stance):   sl_*  slash,  th_*  thrust,  cs_*  cast
Per-stance frames:            s<i>_sl_rec1..3, s<i>_th_rec1..3, s<i>_cs_rec1..3
Timings for the engine live in js/engine.js (KSEQ) and js/cardinfo.js; keep them in step with SEQ below."""
from knight3d import REST
from stances import L
from anim import lerp_pose


def mix(a, b, t, **over):
    d = lerp_pose(dict(REST, **a), dict(REST, **b), t); d.update(over); return d


# ---------------- slash: a rising wind-up over the shoulder, a smeared diagonal cut, a long low follow-through
SL = {
    'sl_wind':   dict(L(20.6, 10, -12), x=-1.6, lean=1, spine=-6, head=5, shR=152, elR=44, sword=128, shL=64, elL=48,
                      shieldN=(.97, 0, .25), capeA=5, capeB=2),
    'sl_hi':     dict(L(20.0, 12, -11), x=-.4, lean=8, spine=-2, head=2, shR=140, elR=10, sword=62, shL=40, elL=44,
                      capeA=10, capeB=4),
    'sl_mid':    dict(L(19.4, 14, -10), x=.6, lean=14, head=-2, shR=108, elR=4, sword=16, shL=18, elL=40, capeA=16, capeB=6,
                      smear=(64, 22)),
    'sl_lo':     dict(L(19.0, 15, -10), x=1.0, lean=17, head=-4, shR=74, elR=4, sword=-36, shL=6, elL=36, capeA=22, capeB=9,
                      smear=(20, -30)),
    'sl_follow': dict(L(18.9, 15, -10), x=1.1, lean=15, head=-4, shR=46, elR=14, sword=-66, shL=-4, elL=30,
                      shieldN=(.5, 0, .85), capeA=22, capeB=10, capeSw=-2, smear=(-34, -62)),
    'sl_hold':   dict(L(19.0, 15, -10), x=1.0, lean=14, head=-2, shR=36, elR=22, sword=-74, shL=0, elL=32,
                      shieldN=(.55, 0, .8), capeA=18, capeB=8, capeSw=-3),
}
# ---------------- thrust: shield forward and sword drawn back to the hip, a long lunge, a held extension
TH = {
    'th_wind':  dict(L(20.4, 10, -13), x=-2.2, lean=3, spine=-4, head=2, shR=-26, elR=104, sword=2, shL=74, elL=38,
                     shieldN=(.99, 0, .15), shieldOff=(1.8, .4, 0), capeA=6, capeB=2),
    'th_push':  dict(L(19.2, 15, -12), x=.4, lean=14, head=-4, shR=38, elR=48, sword=3, shL=40, elL=46,
                     shieldN=(.8, 0, .6), capeA=20, capeB=8, streak=8),
    'th_ext':   dict(L(18.5, 17, -12), x=1.6, lean=20, head=-8, shR=92, elR=0, sword=4, shL=-8, elL=30,
                     shieldN=(.45, 0, .9), capeA=30, capeB=10, capeC=4, streak=14),
    'th_hold':  dict(L(18.4, 17, -12), x=2.0, lean=21, head=-8, shR=96, elR=0, sword=4, shL=-10, elL=30,
                     shieldN=(.45, 0, .9), capeA=34, capeB=12, capeC=6, streak=5),
    'th_hold2': dict(L(18.5, 17, -12), x=1.8, lean=20, head=-7, shR=94, elR=2, sword=5, shL=-8, elL=31, breath=.3,
                     shieldN=(.45, 0, .9), capeA=28, capeB=12, capeC=6, capeSw=1.5),
}
# ---------------- cast: gather low, raise the blade with an ember at its point, release forward
CS = {
    'cs_gather': dict(L(20.2, 11, -11), x=-.8, lean=6, head=-6, shR=-14, elR=64, sword=-62, shL=30, elL=46,
                      capeA=8, capeB=3, tipGlow=1.2),
    'cs_up':     dict(L(20.6, 10, -10), lean=-3, head=8, shR=132, elR=10, sword=50, shL=22, elL=40, capeA=4, tipGlow=2.0),
    'cs_peak':   dict(L(20.8, 10, -10), lean=-6, head=11, shR=140, elR=4, sword=58, shL=18, elL=38, capeA=2, breath=.5,
                      tipGlow=3.2),
    'cs_fw':     dict(L(19.6, 13, -10), x=.6, lean=12, head=-2, shR=98, elR=4, sword=8, shL=10, elL=40, capeA=16, capeB=6,
                      tipGlow=2.4, smear=(66, 14)),
    'cs_fw2':    dict(L(19.4, 13, -10), x=.9, lean=14, head=-3, shR=92, elR=6, sword=2, shL=8, elL=40, capeA=20, capeB=8,
                      capeSw=-2, tipGlow=1.0),
}
SHARED = {}
for grp in (SL, TH, CS): SHARED.update(grp)

# frame name -> ms. '_rec' entries are per stance (prefix s<i>_ in the engine).
SEQ = {
    'slash':  [('sl_wind', 30), ('sl_hi', 25), ('sl_mid', 30), ('sl_lo', 40), ('sl_follow', 60), ('sl_hold', 70),
               ('sl_rec1', 55), ('sl_rec2', 55), ('sl_rec3', 60)],
    'thrust': [('th_wind', 35), ('th_push', 25), ('th_ext', 50), ('th_hold', 70), ('th_hold2', 70),
               ('th_rec1', 55), ('th_rec2', 55), ('th_rec3', 60)],
    'cast':   [('cs_gather', 30), ('cs_up', 30), ('cs_peak', 35), ('cs_fw', 50), ('cs_fw2', 70),
               ('cs_rec1', 55), ('cs_rec2', 55), ('cs_rec3', 60)],
}
LAST = {'sl': 'sl_hold', 'th': 'th_hold2', 'cs': 'cs_fw2'}


def recoveries(i, I):
    """three frames from the end of each action back into stance I, with a little overshoot on the last"""
    f = {}
    for k, last in LAST.items():
        end = SHARED[last]
        f[f's{i}_{k}_rec1'] = mix(end, I, .38, capeSw=-1.5)
        f[f's{i}_{k}_rec2'] = mix(end, I, .74, capeSw=1.5)
        f[f's{i}_{k}_rec3'] = mix(end, I, 1.06, capeSw=.5, breath=.25)     # settles slightly past the stance
    for fr in f.values():
        for key in ('smear', 'streak', 'tipGlow'): fr.pop(key, None)
    return f


if __name__ == '__main__':
    import sys
    import knight3d
    from stances import STANCES
    from anim import strip, preview
    v = sys.argv[1] if len(sys.argv) > 1 else 'knight'
    knight3d.set_variant(v)
    I = STANCES[2][1]; R = recoveries(2, I); allf = dict(SHARED, **R)
    for act, seq in SEQ.items():
        names = ['s2_idle'] + [n if not n.endswith(('rec1', 'rec2', 'rec3')) else 's2_' + n for n, _ in seq]
        frames = [knight3d.frame(**(I if n == 's2_idle' else allf[n])) for n in names]
        strip(frames, f'/tmp/k3_{v}_{act}.png', scale=3, labels=names)
        preview(frames, [160] + [d for _, d in seq], f'/tmp/k3_{v}_{act}.gif', scale=4)
    print('ok')
