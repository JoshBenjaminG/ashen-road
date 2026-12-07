from knight3d import frame
from anim import strip
UP=dict(shR=60,elR=44,sword=6,shL=42,elL=52,shieldN=(.9,0,.45))
L=dict(hipW=4.5,ankleOut=2.2,footYawR=10,footYawL=60,camYaw=14)
C={
 'H1 ph21 9/9 pole 15/70':dict(UP,**L,lean=7,capeA=9,ph=21,fR=9,fL=-9,poleR=15,poleL=70),
 'H2 ph20.5 10/10 pole 20/80':dict(UP,**L,lean=8,capeA=10,ph=20.5,fR=10,fL=-10,poleR=20,poleL=80),
 'H3 ph20 11/10 pole 20/85':dict(UP,**L,lean=9,capeA=10,ph=20,fR=11,fL=-10,poleR=20,poleL=85),
 'H4 H2 yaw 20':dict(UP,**dict(L,camYaw=20),lean=8,capeA=10,ph=20.5,fR=10,fL=-10,poleR=20,poleL=80),
}
strip([frame(**v) for v in C.values()],'/tmp/off5.png',scale=4,labels=list(C))
