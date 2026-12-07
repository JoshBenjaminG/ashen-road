from knight3d import frame
from anim import strip
UP=dict(shR=60,elR=44,sword=6,shL=42,elL=52,shieldN=(.9,0,.45))
L=dict(hipW=4.5,kneeOutR=1.0,kneeOutL=2.4,ankleOut=1.8,footYawR=8,footYawL=55,camYaw=14)
C={
 'G1 ph22 split 8/8':dict(UP,**L,lean=6,capeA=8,ph=22,fR=8,fL=-8),
 'G2 ph21.3 split 9/9':dict(UP,**L,lean=7,capeA=9,ph=21.3,fR=9,fL=-9),
 'G3 ph20.6 split 10/9':dict(UP,**L,lean=8,capeA=10,ph=20.6,fR=10,fL=-9),
 'G4 G2 + weight fwd':dict(UP,**L,lean=9,capeA=10,x=1.2,ph=21.3,fR=10,fL=-8),
}
strip([frame(**v) for v in C.values()],'/tmp/off4.png',scale=4,labels=list(C))
