"""Key poses for the Gravepicker."""
P = {}
P['idle'] = dict()
P['jwind'] = dict(lean=18, spine=6, head=-10, ph=15.6, px=-2.6, twist=18, G=(-10.0, 18.4, 5.4), wa=15, wy=-2, rs=5, ls=13,
                  cape=-12, capeB=-3, capeSw=3, poleAR=(-.9, -.4, .5), poleAL=(-.3, -1, -.5))
P['jab'] = dict(lean=44, spine=12, head=-34, ph=15.0, px=2.8, twist=-12, G=(10.0, 16.8, 3.4), wa=10, wy=-4, rs=5, ls=15,
                cape=14, capeSw=-4, poleAR=(-.4, -1, .6), poleAL=(-.4, -1, -.5))
P['rwind'] = dict(lean=14, spine=4, head=-12, ph=17.0, px=-1.2, twist=8, G=(-2.5, 26.0, 4.5), wa=52, wy=-6, rs=5, ls=14,
                  cape=-10, capeB=-2, poleAR=(-.6, -.8, .8), poleAL=(-.4, -.8, -.8))
P['rake'] = dict(lean=44, spine=14, head=-30, ph=13.6, px=1.0, twist=-6, G=(-3.5, 14.5, 4.6), wa=-14, wy=-6, rs=5, ls=14,
                 cape=16, capeB=4, poleAR=(-.8, -.5, .6))
P['hurt'] = dict(lean=12, spine=0, head=-48, ph=16.0, px=-2.4, twist=10, G=(-3.5, 19.0, 4.6), wa=24, rs=5, ls=14,
                 cape=-18, capeB=-4, eye=.4)
P['kneel'] = dict(lean=40, spine=18, head=-8, ph=11.0, px=-.5, fR=-8.5, fL=6.5, poleRv=(.3, -1, .1), poleL=30,
                  G=(7.5, 12.5, 3.2), wa=72, rs=12, ls=19, cape=-6, capeB=2, eye=.2, poleAR=(-.4, -1, .6), poleAL=(-.4, -.6, -.8))
P['move'] = dict(ph=17.6, fRy=1.2, fLy=2.6, fL=5.2, fR=-4.6, lean=30, cape=-24, capeB=-4, capeSw=4, G=(-1.0, 17.5, 4.2), wa=12)
names = list(P)
