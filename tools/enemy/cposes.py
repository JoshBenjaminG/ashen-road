"""Key poses for the Hollow Conscript."""
P = {}
P['idle'] = dict(G=(5.5, 17.5, 3.0))
P['wind'] = dict(lean=-5, spine=-5, twist=14, head=-4, ph=20.8, px=-1.0, G=(-4.0, 38.5, 5.5), wa=128, wy=8, rs=9, ls=3, tab=-6, tabB=-4,
                 poleAR=(-.1, -.6, 1), poleAL=(.3, -.6, -1))
P['strike1'] = dict(lean=14, spine=6, head=2, ph=19.5, px=.8, G=(8.5, 36, 2.0), wa=58, rs=9, ls=3, tab=8, poleAR=(-.3, -1, .8), poleAL=(-.3, -1, -.8))
P['impact'] = dict(lean=26, spine=8, head=0, ph=16.8, px=2.4, G=(10.5, 15.5, 1.5), wa=-38, rs=9, ls=3, tab=22, tabB=8, poleR=40, poleL=20)
P['swind'] = dict(lean=12, spine=0, twist=42, head=0, ph=17.8, px=-1.2, G=(-2.5, 20.0, 7.0), wa=6, wy=152, roll=80, rs=9, ls=3, tab=-4,
                  poleAR=(-.6, -1, .3), poleAL=(.2, -1, -.4))
P['sstrike'] = dict(lean=20, spine=6, twist=-30, head=6, ph=17.6, px=1.8, G=(8.5, 16.0, -2.0), wa=-14, wy=-38, roll=80, rs=9, ls=3, tab=16,
                    poleAR=(-.2, -1, .6), poleAL=(-.6, -1, -.4))
P['hurt'] = dict(lean=-14, spine=-8, head=-16, ph=19.6, px=-2.2, G=(3.5, 19, 3.5), wa=-6, rs=11, ls=3, tab=-12, tabB=-8, eye=.5)
P['kneel'] = dict(lean=24, spine=10, head=10, ph=14.0, px=-1.0, fR=-9.4, fL=5.5, poleRv=(.3, -1, .1), poleL=20,
                  G=(10.5, 23.0, 2.0), wa=-80, roll=180, rs=4, ls=9, tab=24, tabB=12, eye=.3, poleAR=(-.5, -.6, 1), poleAL=(-.5, -.6, -1))
names = list(P)
