"""22x22 icons for the slice's new cards and relics.
Same pipeline and style as icons.py (px.Fig: polygons/ellipses + material ramps, bevel/spec shading,
moonlight from the upper right, selective outline). Run build.py to regenerate cards.js."""
import math
from px import Fig, ell, limb, rot

S = 22


def ring(cx, cy, r0, r1, a0=0, a1=2 * math.pi, n=24, ry=None):
    """annulus segment as a polygon"""
    ry0 = r0 if ry is None else r0 * ry
    ry1 = r1 if ry is None else r1 * ry
    out = [(cx + r1 * math.cos(a0 + (a1 - a0) * i / n), cy + ry1 * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    inn = [(cx + r0 * math.cos(a0 + (a1 - a0) * i / n), cy + ry0 * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n + 1)]
    return out + inn[::-1]


def blade(f, a, b, w=2.6, mat='steel', hi='#e9eff0'):
    f.add(limb(a, b, w, 1.2), mat, bevel=1, spec=1.2, lift=.6)
    f.line((a[0], a[1] - .6), (b[0] - 1, b[1]), hi)


def flame(f, cx, base, h, w, mat='ember', lean=0):
    pts = [(cx - w, base), (cx - w * .9, base - h * .45), (cx - w * .3 + lean * .5, base - h * .75), (cx + lean, base - h),
           (cx + w * .45 + lean * .5, base - h * .6), (cx + w, base - h * .3), (cx + w * .8, base)]
    f.add(pts, mat, bevel=2, lift=.5, amb=.5)
    f.add(ell(cx + lean * .2, base - h * .3, w * .45, h * .25), mat, flat=len_ramp(mat) - 1)


def len_ramp(mat):
    from px import RAMPS
    return len(RAMPS[mat])


def star(f, cx, cy, r, col='#fff6d0', col2='#ffd77a'):
    f.line((cx - r, cy), (cx + r, cy), col2)
    f.line((cx, cy - r), (cx, cy + r), col2)
    f.px(cx, cy, col)


# ---------------------------------------------------------------- cards
def closing_step():
    """two forward chevrons: advance"""
    f = Fig(S, S)
    for x0, mat, l in ((3, 'gold', -.3), (10, 'gold', .4)):
        f.add([(x0, 4), (x0 + 4, 4), (x0 + 10, 11), (x0 + 4, 18), (x0, 18), (x0 + 6, 11)], mat, bevel=1.5, spec=.9, lift=l)
    f.line((1, 8), (3, 8), '#8c5a22'); f.line((0, 14), (2, 14), '#8c5a22')
    return f


def cinder_step():
    """backward chevron trailing embers"""
    f = Fig(S, S)
    f.add([(13, 3), (18, 3), (11, 11), (18, 19), (13, 19), (5, 11)], 'ember', bevel=1.6, lift=.2, amb=.4)
    f.add(ell(14.5, 11, 2.4, 2.4), 'ember', flat=5)
    for p, c in (((19, 9), '#ffa63a'), ((20, 13), '#ec6418'), ((17, 15), '#ffd77a'), ((20, 6), '#ec6418'), ((3, 5), '#a8320f')):
        f.px(*p, c)
    return f


def ember_scatter():
    """three fire motes stacked in a column (coverage at range)"""
    f = Fig(S, S)
    for cx, cy, r in ((13, 4, 2.9), (13, 11, 2.9), (13, 18, 2.9)):
        f.add(limb((cx - 9, cy), (cx - 1, cy), .4, r * 1.3), 'ember', bevel=1, lift=-1.2, amb=.4)
        f.add(ell(cx, cy, r, r), 'ember', bevel=1.8, lift=.7, amb=.45)
        f.px(cx + .6, cy - .6, '#fff6d0')
    f.line((18, 1), (18, 21), '#a8320f')
    return f


def brace():
    """kite shield, teal steel with a gold rim stripe"""
    f = Fig(S, S)
    body = [(4, 3), (18, 3), (18, 10), (15, 16), (11, 20), (7, 16), (4, 10)]
    f.add(body, 'teal', bevel=2.4, spec=.7)
    f.add(limb((11, 4.5), (11, 17), 2.2, 1.2), 'gold', bevel=1, spec=.9)
    f.add(limb((5.5, 8), (16.5, 8), 2, 2), 'gold', bevel=1, spec=.9)
    return f


def riposte():
    """blade deflecting: sword with a clang spark at its edge"""
    f = Fig(S, S)
    blade(f, (5, 18), (17, 6), 2.8, 'steel')
    f.add(limb((2.5, 15), (8, 20.5), 2, 2), 'teal', bevel=1, spec=.9)
    f.add(limb((1.5, 21), (4.2, 18.3), 1.8, 1.8), 'leather', flat=3)
    # spark
    for (dx, dy) in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        f.line((15, 5), (15 + dx * 3, 5 + dy * 3), '#c8f2e6')
    f.line((15, 5), (17, 3), '#ffffff'); f.line((15, 5), (13, 3), '#8fb5b6'); f.line((15, 5), (17, 7), '#8fb5b6')
    f.px(15, 5, '#ffffff')
    return f


def shield_bash():
    """round shield with a boss, impact lines on the right"""
    f = Fig(S, S)
    f.add(ell(9.5, 11, 7.5, 8), 'wood', bevel=2.2)
    f.add(ring(9.5, 11, 6.3, 7.6, ry=1.06, n=28), 'gold', bevel=1, spec=.8)
    f.add(ell(10, 10.5, 2.8, 2.8), 'steel', bevel=1.5, spec=1.2, lift=.3)
    for y, x0, x1 in ((5, 18, 21), (11, 19, 21), (17, 18, 21)):
        f.line((x0, y), (x1, y), '#e6bb55')
    return f


def pommel():
    """a hilt seen pommel-first: big round pommel, grip, guard; blade stub"""
    f = Fig(S, S)
    f.add(limb((15, 7), (20, 2), 2.6, 1.6), 'steel', bevel=1, spec=1.1, lift=.6)
    f.add(limb((11.5, 6.5), (16, 11), 2.3, 2.3), 'gold', bevel=1, spec=.9)
    f.add(limb((13.5, 9), (8.5, 14), 2.2, 2.2), 'leather', flat=3)
    f.add(ell(6.8, 15.7, 3.4, 3.4), 'gold', bevel=1.6, spec=1)
    for p in ((2, 18), (3, 20), (1, 15)):
        f.px(*p, '#fbe7a0')
    f.line((0, 21), (2, 19), '#e6bb55')
    return f


def steady_breath():
    """a mint wisp of breath curling back on itself"""
    f = Fig(S, S)
    f.add(ring(11, 11, 4.8, 7.4, a0=-.4, a1=4.6, n=26), 'glow', bevel=1.2, lift=.3, amb=.5)
    f.add(ring(12, 11.5, 1.6, 3.2, a0=1.6, a1=6.6, n=20), 'glow', bevel=1, lift=.6, amb=.5)
    f.add(limb((17.8, 9.2), (21, 13), 2.4, 1), 'glow', bevel=1, amb=.5)
    f.px(3, 3, '#c8f2e6'); f.px(19, 19, '#79b8b0')
    return f


def far_reap():
    """scythe: long shaft, curved blade reaching forward"""
    f = Fig(S, S)
    f.add(limb((3, 21), (10, 3), 2, 1.8), 'wood', bevel=1, spec=.2)
    blade_pts = [(9, 2), (13, 1.5), (18, 3), (21, 7), (21, 9.5), (18, 6), (14, 4.2), (10, 4.5)]
    f.add(blade_pts, 'steel', bevel=1.2, spec=1.2, lift=.5)
    f.line((12, 2), (18, 3.6), '#e9eff0')
    f.add(limb((8.2, 6), (11.4, 5.2), 2, 2), 'gold', flat=4)
    return f


def brimstone():
    """clay jar of brimstone, sulfur fire boiling out of the neck"""
    f = Fig(S, S)
    f.add(ell(10, 15, 6.4, 5.8), 'rust', bevel=3, spec=.25)
    f.add(limb((10, 10.5), (10, 7.4), 4.4, 3.6), 'rust', bevel=1.4)
    f.add([(4, 15.6), (16, 15.6), (15.3, 18), (10, 20.4), (4.7, 18)], 'sulfur', bevel=1.2, lift=.2, amb=.45)
    flame(f, 11, 8, 8, 3.4, 'sulfur', lean=2)
    f.px(17, 3, '#f2e27a'); f.px(19, 6, '#d9b83a'); f.px(4, 4, '#a3821c')
    return f


def executioner():
    """headsman's axe: broad bearded head, blood on the edge"""
    f = Fig(S, S)
    f.add(limb((2, 21), (12, 2), 2.2, 2), 'wood', bevel=1)
    head = [(9, 4), (13, 2.5), (16.5, 1), (20.5, 3), (21, 10), (19, 15.5), (16, 12), (11.5, 9.5)]
    f.add(head, 'steel', bevel=1.6, spec=1.1, lift=.2)
    f.add([(20.5, 3), (21.2, 10), (19, 15.5), (18, 13.5), (19.4, 9.5), (19, 4.2)], 'blood', bevel=.8, lift=1.4, amb=.5)
    f.line((14, 4), (17, 3), '#e9eff0')
    f.add(limb((9.5, 5), (12.5, 8.5), 2, 2), 'gold', flat=3)
    f.px(19, 18, '#ad4034'); f.px(18, 20, '#8a2a2a')
    return f


def mercy_stroke():
    """misericorde: thin dagger pointing down, a drop of blood at the point"""
    f = Fig(S, S)
    f.add(limb((11, 5), (11, 16.5), 3.2, .8), 'steel', bevel=1, spec=1.3, lift=.6)
    f.line((11.6, 6), (11.6, 14), '#e9eff0')
    f.add(limb((6.5, 4.6), (15.5, 4.6), 2, 2), 'gold', bevel=1, spec=.9)
    f.add(limb((11, 3.6), (11, 1.2), 2.2, 2.2), 'leather', flat=3)
    f.add(ell(11, 0.9, 1.4, 1.1), 'gold', flat=4)
    f.add([(11, 17.2), (13.4, 20), (11, 21.8), (8.6, 20)], 'blood', bevel=1, spec=.6, lift=.9)
    return f


def second_wind():
    """three energy gems climbing"""
    f = Fig(S, S)
    for cx, cy, r in ((5, 16.5, 3), (11, 11, 3), (17, 5.5, 3)):
        f.add([(cx, cy - r - 1), (cx + r, cy), (cx, cy + r + 1), (cx - r, cy)], 'glow', bevel=1.6, spec=.8, amb=.4)
        f.px(cx + .5, cy - 1.5, '#ffffff')
    return f


def ashen_draught():
    """round flask with ember liquid and a cork"""
    f = Fig(S, S)
    f.add(ell(11, 14, 6.6, 6.4), 'gravel', bevel=2, spec=.6)
    f.add([(5, 15), (17, 15), (16, 18.4), (11, 20.3), (6, 18.4)], 'ember', bevel=1.6, lift=.3, amb=.5)
    f.add(limb((11, 8.5), (11, 4.2), 3.6, 3.2), 'gravel', bevel=1, spec=.5)
    f.add(limb((11, 4.6), (11, 1.6), 3, 3), 'wood', flat=3)
    f.line((14, 10), (15, 12), '#e9eff0')
    return f


def vigil():
    """candle: bone wax, warm flame"""
    f = Fig(S, S)
    f.add([(7, 9), (15, 9), (15, 19), (7, 19)], 'bone', bevel=2, spec=.3)
    f.add([(6, 9.5), (8.5, 8.5), (11, 10.5), (13.5, 8.5), (16, 9.5), (15.5, 12), (14.5, 11), (13.5, 13), (8, 11.5), (6.5, 12)], 'bone', bevel=1, lift=.5)
    f.add(limb((4, 20), (18, 20), 2.2, 2.2), 'iron', bevel=1, spec=.6)
    f.line((11, 9), (11, 7), '#2a1f1a')
    flame(f, 11, 7.5, 6.5, 2.4, 'ember')
    f.add(ell(11, 4.7, 1.0, 1.4), 'ember', flat=5)
    return f


def oathbreaker():
    """greatsword, point up, a crack through the blade"""
    f = Fig(S, S)
    f.add([(9, 14), (13, 14), (13, 4), (11, 1), (9, 4)], 'steel', bevel=1.4, spec=1.3, lift=.4)
    f.line((12, 4), (12, 13), '#e9eff0')
    f.line((10, 6), (12, 8), '#14131f'); f.line((12, 8), (10, 10), '#14131f')
    f.add(limb((4, 15), (18, 15), 2.6, 2.6), 'gold', bevel=1, spec=1)
    f.add(limb((11, 16), (11, 19.6), 2.4, 2.4), 'leather', flat=3)
    f.add(ell(11, 20.4, 1.7, 1.4), 'gold', bevel=1, spec=.9)
    return f


def funeral_pyre():
    """crossed logs, tall fire"""
    f = Fig(S, S)
    f.add(limb((3, 20), (19, 16), 3, 3), 'wood', bevel=1.2)
    f.add(limb((3, 16), (19, 20), 3, 3), 'wood', bevel=1.2)
    flame(f, 11, 17, 15, 5.5, 'ember', lean=1)
    f.add(ell(11, 12, 2.5, 3), 'ember', flat=5)
    f.px(4, 6, '#ffa63a'); f.px(18, 3, '#ffd77a'); f.px(17, 9, '#ec6418')
    return f


def ashfall():
    """three meteors falling at an angle"""
    f = Fig(S, S)
    for (x, y, r) in ((7, 8, 2.6), (16, 11, 2.8), (9, 17.5, 2.6)):
        f.add(limb((x - 5, y - 6), (x, y), .6, r * 1.7), 'ember', bevel=1, lift=-1.1, amb=.4)
        f.add(ell(x, y, r, r), 'ember', bevel=1.5, lift=.6, amb=.45)
        f.px(x + .5, y - .5, '#fff6d0')
    return f


def dread():
    """curse: hollow-eyed skull, cold violet"""
    f = Fig(S, S)
    f.add(ell(11, 9.5, 7, 7), 'bone', bevel=2.2, spec=.2, lift=-.6)
    f.add([(6.5, 13), (15.5, 13), (14.5, 19), (7.5, 19)], 'bone', bevel=1.3, lift=-.7)
    f.add(ell(8, 10.5, 2, 2.4), 'void', flat=0)
    f.add(ell(14, 10.5, 2, 2.4), 'void', flat=0)
    f.add([(11, 13), (12, 15), (10, 15)], 'void', flat=0)
    for x in (9, 11, 13):
        f.line((x, 17), (x, 19), '#2a1f1a')
    f.px(8, 10, '#57407a'); f.px(14, 10, '#57407a')
    return f


def rust():
    """curse: a broken sword eaten by rust"""
    f = Fig(S, S)
    f.add([(5, 15.5), (14, 6.5), (15, 8.5), (17, 7), (16, 10), (18.5, 9.5), (8, 18.5)], 'dsteel', bevel=1.2, spec=.6, lift=.4)
    f.add(limb((2, 13.5), (8.5, 20), 2.2, 2.2), 'rust', bevel=1)
    f.add(limb((1, 21), (4, 18), 2, 2), 'leather', flat=2)
    for x, y, c in ((8, 15, '#a35a2b'), (9, 15, '#7c4020'), (10, 13, '#c98447'), (11, 12, '#a35a2b'), (12, 12, '#7c4020'),
                    (13, 10, '#a35a2b'), (14, 9, '#c98447'), (7, 16, '#552c17'), (15, 9, '#7c4020'), (10, 14, '#552c17')):
        f.px(x, y, c)
    f.px(19, 5, '#a35a2b'); f.px(20, 3, '#7c4020'); f.px(17, 3, '#552c17')
    return f



# ---------- fusions ----------
def ember_blade():
    """a sword wreathed in fire"""
    f = Fig(S, S)
    blade(f, (5, 17), (17, 5), 3, 'steel')
    flame(f, 13, 11, 9, 3.2, 'ember', lean=2)
    f.add(limb((2.5, 14.5), (7.5, 19.5), 2, 2), 'gold', bevel=1, spec=.9)
    f.add(limb((1.5, 20.5), (4, 18), 1.8, 1.8), 'leather', flat=3)
    f.px(18, 3, '#ffd77a'); f.px(19, 7, '#ec6418'); f.px(11, 4, '#ffa63a')
    return f


def twin_cleave():
    """two crossed swords"""
    f = Fig(S, S)
    blade(f, (4, 18), (17, 5), 2.6, 'steel')
    blade(f, (18, 18), (5, 5), 2.6, 'steel')
    f.add(limb((2, 15), (7, 20), 1.8, 1.8), 'gold', bevel=1, spec=.9)
    f.add(limb((15, 20), (20, 15), 1.8, 1.8), 'gold', bevel=1, spec=.9)
    return f


def breaker():
    """round shield split by a blade"""
    f = Fig(S, S)
    f.add(ell(10, 12, 7, 7.5), 'wood', bevel=2.2)
    f.add(ring(10, 12, 5.8, 7.1, ry=1.06, n=28), 'gold', bevel=1, spec=.8)
    blade(f, (4, 20), (19, 3), 2.4, 'steel')
    f.line((7, 9), (10, 12), '#14131f'); f.line((10, 12), (8, 15), '#14131f')
    return f


def wildfire_arc():
    """a sweeping arc of flame"""
    f = Fig(S, S)
    f.add(ring(7, 11, 7, 10.5, a0=-1.25, a1=1.25, n=20), 'ember', bevel=1.6, lift=.6, amb=.45)
    flame(f, 16, 8, 6, 2.4, 'ember', lean=1); flame(f, 17, 17, 6, 2.4, 'ember', lean=1)
    f.px(20, 11, '#fff6d0'); f.px(12, 2, '#ffd77a'); f.px(12, 20, '#ec6418')
    return f


def searing_lance():
    """a spear trailing a fire streak"""
    f = Fig(S, S)
    f.add(limb((1, 13), (12, 11), .8, 3.4), 'ember', bevel=1, lift=-1, amb=.45)
    f.add(limb((3, 12.5), (16, 10.5), 1.6, 1.6), 'wood', bevel=1)
    f.add([(15, 8), (21, 10.2), (15, 13)], 'steel', bevel=1.2, spec=1.3, lift=.4)
    f.px(20, 10, '#e9eff0'); f.px(6, 9, '#ffd77a'); f.px(9, 15, '#ffa63a')
    return f


def ember_torrent():
    """three parallel ember bolts"""
    f = Fig(S, S)
    for y in (5, 11, 17):
        f.add(limb((2, y), (14, y), .5, 1.8), 'ember', bevel=1, lift=-1, amb=.4)
        f.add(ell(16, y, 2.6, 2.4), 'ember', bevel=1.6, lift=.6, amb=.45)
        f.px(16.6, y - .6, '#fff6d0')
    return f


def firestorm():
    """three fire pots falling in a column"""
    f = Fig(S, S)
    for (x, y) in ((8, 5), (14, 11), (8, 17)):
        f.add(ell(x, y, 3, 3), 'gravel', bevel=1.4, lift=.3)
        flame(f, x + .5, y - 1.5, 4.5, 2, 'ember', lean=.5)
    f.px(18, 4, '#ffd77a'); f.px(4, 12, '#ec6418')
    return f


def iron_answer():
    """kite shield with a blade raised behind it"""
    f = Fig(S, S)
    blade(f, (6, 19), (18, 3), 2.4, 'steel')
    body = [(3, 6), (14, 6), (14, 12), (11.5, 17), (8.5, 20), (5.5, 17), (3, 12)]
    f.add(body, 'teal', bevel=2.2, spec=.7)
    f.add(limb((8.5, 7.5), (8.5, 17), 2, 1.1), 'gold', bevel=1, spec=.9)
    return f


CARD_ICONS = {
    'closing_step': closing_step, 'cinder_step': cinder_step, 'ember_scatter': ember_scatter, 'brace': brace,
    'riposte': riposte, 'shield_bash': shield_bash, 'pommel': pommel, 'steady_breath': steady_breath,
    'far_reap': far_reap, 'brimstone': brimstone, 'executioner': executioner, 'mercy_stroke': mercy_stroke,
    'second_wind': second_wind, 'ashen_draught': ashen_draught, 'vigil': vigil,
    'oathbreaker': oathbreaker, 'funeral_pyre': funeral_pyre, 'ashfall': ashfall,
    'dread': dread, 'rust': rust,
    'ember_blade': ember_blade, 'twin_cleave': twin_cleave, 'breaker': breaker, 'wildfire_arc': wildfire_arc,
    'searing_lance': searing_lance, 'ember_torrent': ember_torrent, 'firestorm': firestorm, 'iron_answer': iron_answer,
}


# ---------------------------------------------------------------- relics
def ember_locket():
    f = Fig(S, S)
    f.line((7, 1), (11, 5), '#bf8a31'); f.line((15, 1), (11, 5), '#bf8a31')
    f.add(ell(11, 13, 6.4, 7.4), 'gold', bevel=2, spec=1)
    f.add(ell(11, 13.2, 3.4, 4.2), 'ember', bevel=1.6, lift=.4, amb=.5)
    f.add(ell(11.8, 12, 1.2, 1.4), 'ember', flat=5)
    return f


def oath_ring():
    f = Fig(S, S)
    f.add(ring(11, 13.5, 4.6, 7.4, ry=.92, n=28), 'gold', bevel=1.6, spec=1.1)
    f.add([(11, 1.6), (15, 5.6), (11, 9.2), (7, 5.6)], 'blood', bevel=1.4, spec=1, lift=.8)
    f.px(12, 4, '#fbe7a0')
    return f


def warden_seal():
    f = Fig(S, S)
    f.add(ell(11, 11, 8.6, 8.4), 'teal', bevel=2, spec=.6)
    f.add([(7, 6), (15, 6), (15, 11), (11, 16), (7, 11)], 'gold', bevel=1.3, spec=.9)
    f.add(limb((11, 7), (11, 13.5), 1.4, 1), 'teal', flat=1)
    f.px(3, 6, '#5f858c'); f.px(19, 16, '#345157')
    return f


def cracked_gourd():
    f = Fig(S, S)
    f.add(ell(11, 15, 7, 6), 'leather', bevel=2.5, spec=.5, lift=.4)
    f.add(ell(11, 7.5, 3.8, 3.4), 'leather', bevel=2, spec=.5, lift=.4)
    f.add(limb((11, 4.5), (11, 1.2), 2.8, 2.8), 'wood', flat=4)
    f.add(limb((5, 11.6), (17, 11.6), 1.6, 1.6), 'gold', flat=3)
    f.line((8, 13), (10, 15), '#170e10'); f.line((10, 15), (8, 18), '#170e10')
    f.px(7, 19, '#b4d26a'); f.px(7, 21, '#77a043')
    return f


def gravedigger_coin():
    f = Fig(S, S)
    f.add(ell(11, 11, 8.4, 8.4), 'gold', bevel=2, spec=1)
    f.add(ring(11, 11, 6.2, 7.1, n=28), 'gold', flat=2)
    f.add(limb((11, 5.5), (11, 16.5), 2, 2), 'gold', flat=0)
    f.add(limb((7.5, 9), (14.5, 9), 2, 2), 'gold', flat=0)
    return f


def headsmans_hood():
    f = Fig(S, S)
    f.add([(11, 1), (17, 6), (19, 15), (18, 21), (4, 21), (3, 15), (5, 6)], 'blood', bevel=2.6, spec=.2, fold=(.6, .9, 0))
    f.add(ell(8, 11, 1.8, 1.2, -12), 'void', flat=0)
    f.add(ell(14, 11, 1.8, 1.2, 12), 'void', flat=0)
    f.px(8, 11, '#ffa63a'); f.px(14, 11, '#ffa63a')
    return f


def seers_lens():
    f = Fig(S, S)
    f.add(ell(10, 10, 5.4, 5.4), 'glow', bevel=2.4, spec=.9, amb=.4)
    f.add(ring(10, 10, 5.4, 7.3, n=28), 'gold', bevel=1.2, spec=1)
    f.add(limb((15, 15), (20.5, 20.5), 2.6, 2.6), 'wood', bevel=1)
    f.line((7, 8), (9, 6), '#ffffff')
    return f


def emberheart():
    f = Fig(S, S)
    pts = []
    for i in range(40):
        t = i / 40 * 2 * math.pi
        x = 16 * math.sin(t) ** 3
        y = -(13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))
        pts.append((11 + x * .52, 10.6 + y * .52))
    f.add(pts, 'ember', bevel=3, lift=.2, amb=.45)
    f.add(ell(13.5, 8, 1.8, 1.6), 'ember', flat=5)
    f.line((8, 9), (10, 12), '#5a160c'); f.line((10, 12), (9, 15), '#5a160c')
    return f


def black_censer():
    """hanging iron censer, ember slits, a puff of smoke"""
    f = Fig(S, S)
    f.line((9, 0), (9, 5), '#8f8092')
    f.add([(3, 10), (15, 10), (14, 16.5), (9, 20.5), (4, 16.5)], 'iron', bevel=2, spec=.9, lift=.3)
    f.add(limb((2.5, 10), (15.5, 10), 2.4, 2.4), 'iron', bevel=1, spec=1, lift=.6)
    f.add([(5.5, 10), (9, 4.5), (12.5, 10)], 'iron', bevel=1.2, spec=.9, lift=.3)
    for x in (6.5, 9, 11.5):
        f.add(limb((x, 12.5), (x, 15.5), 1.2, 1.2), 'ember', flat=4)
    f.add(ell(16.5, 7, 2.6, 2.2), 'gravel', bevel=1.5, lift=.8, amb=.6)
    f.add(ell(18.5, 3.5, 2, 1.8), 'gravel', bevel=1.2, lift=1, amb=.6)
    return f


def revenant_cinder():
    f = Fig(S, S)
    f.add([(4, 13), (7, 5), (13, 3), (18, 7), (19, 14), (14, 19), (7, 19)], 'iron', bevel=2.6, spec=.4, lift=-.3)
    for a, b in (((7, 7), (11, 11)), ((11, 11), (9, 16)), ((11, 11), (16, 9)), ((16, 9), (17, 13)), ((13, 5), (16, 9))):
        f.line(a, b, '#ec6418')
    f.px(11, 11, '#fff6d0'); f.px(16, 9, '#ffd77a')
    flame(f, 13, 4, 4, 1.6, 'ember', lean=1)
    return f


RELIC_ICONS = {
    'ember_locket': ember_locket, 'oath_ring': oath_ring, 'warden_seal': warden_seal, 'cracked_gourd': cracked_gourd,
    'gravedigger_coin': gravedigger_coin, 'headsmans_hood': headsmans_hood, 'seers_lens': seers_lens,
    'emberheart': emberheart, 'black_censer': black_censer, 'revenant_cinder': revenant_cinder,
}
