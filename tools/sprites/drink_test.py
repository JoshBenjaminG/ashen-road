from knight3d import frame
from anim import strip
base=dict(lean=6,hipR=22,kneeR=28,hipL=-18,kneeL=16,capeA=6,shR=24,elR=34,sword=-44,flask=1)
V={
 'a':dict(base,head=-4,shL=96,elL=96,spL=-10,shieldArm=1.0,shieldN=(1,0,.05),shieldOff=(-1.5,-1,0)),
 'b':dict(base,head=-4,shL=110,elL=90,spL=-14,shieldArm=1.1,shieldN=(.95,.2,.1),shieldOff=(-2,-2,0)),
 'c (drink2)':dict(base,lean=-2,head=-20,shL=124,elL=112,spL=-12,shieldArm=1.0,shieldN=(1,.15,.05),shieldOff=(-1.5,-1.5,0)),
 'd':dict(base,lean=0,head=-14,shL=100,elL=120,spL=-16,shieldArm=1.0,shieldN=(1,0,.05),shieldOff=(-2,-1,0)),
}
strip([frame(**v) for v in V.values()],'/tmp/drink.png',scale=4,labels=list(V))
