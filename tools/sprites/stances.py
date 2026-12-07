"""Ten ready stances (upper body + legs) and the focus / drink poses."""
B=dict(lean=11,hipR=30,kneeR=38,hipL=-24,kneeL=20,capeA=10)
FEET=dict(hipW=4.5,ankleOut=2.2,footYawR=10,footYawL=60,poleR=22,poleL=85)
def L(ph,fR,fL,**kw): return dict(FEET,ph=ph,fR=fR,fL=fL,**kw)
STANCES=[
 ('Vanguard',  dict(L(19.8,12,-11),lean=9,capeA=10,shR=60,elR=44,sword=6,shL=42,elL=52,shieldN=(.9,0,.45))),
 ('Ox Guard',  dict(L(20.4,11,-10),lean=8,capeA=9,shR=118,elR=74,sword=-14,shL=36,elL=52,shieldN=(.9,0,.45))),
 ('Plow',      dict(L(19.8,12,-10),lean=10,capeA=10,shR=26,elR=72,sword=28,shL=48,elL=58,shieldN=(.92,0,.4))),
 ('Roof',      dict(L(20.6,10,-10),lean=6,capeA=8,shR=150,elR=46,sword=104,shL=54,elL=60,shieldN=(.92,0,.4))),
 ("Fool's Guard",dict(L(21.8,8,-7),lean=4,capeA=6,shR=18,elR=22,sword=-42,shL=26,elL=40,shieldN=(.8,0,.6))),
 ('Tail Guard',dict(L(19.6,12,-10),lean=11,capeA=12,shR=-34,elR=20,sword=-152,shL=70,elL=62,shieldN=(.95,.05,.3),shieldOff=(1.2,.8,0))),
 ('Shield Wall',dict(L(18.9,11,-10),lean=12,capeA=12,shR=96,elR=34,sword=2,shL=72,elL=66,shieldN=(.97,.04,.25),shieldOff=(1.6,1.0,0))),
 ('Duelist',   dict(L(20.2,13,-9),lean=14,capeA=16,shR=78,elR=8,sword=0,shL=-12,elL=40,shieldN=(.3,0,.95))),
 ('Berserker', dict(L(19.2,12,-12),lean=12,head=-6,capeA=14,shR=160,elR=52,sword=148,shL=44,elL=20,shieldN=(.9,0,.45))),
 ('Hanging Guard',dict(L(20.6,10,-10),lean=8,capeA=9,shR=150,elR=12,sword=-56,shL=48,elL=58,shieldN=(.92,0,.4))),
]
FOCUS=dict(lean=4,head=10,hipR=22,kneeR=26,hipL=-18,kneeL=16,capeA=4,shR=64,elR=104,sword=92,shL=24,elL=44,shieldN=(.8,0,.6))
DRINK1=dict(lean=6,hipR=22,kneeR=28,hipL=-18,kneeL=16,capeA=6,shR=24,elR=34,sword=-44,flask=1,head=-4,shL=110,elL=90,spL=-14,shieldArm=1.1,shieldN=(.95,.2,.1),shieldOff=(-2,-2,0))
DRINK2=dict(DRINK1,lean=-2,head=-18,shL=104,elL=100)
FOCUS2=dict(FOCUS,breath=.6,head=12)
if __name__=='__main__':
    from knight3d import frame
    from anim import strip
    strip([frame(**v) for _,v in STANCES[:5]],'/tmp/st1.png',scale=3,labels=[n for n,_ in STANCES[:5]])
    strip([frame(**v) for _,v in STANCES[5:]],'/tmp/st2.png',scale=3,labels=[n for n,_ in STANCES[5:]])
    strip([frame(**FOCUS),frame(**DRINK1),frame(**DRINK2)],'/tmp/st3.png',scale=4,labels=['focus','drink1','drink2'])
