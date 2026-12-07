from knight3d import frame
from anim import strip
UP=dict(shR=60,elR=44,sword=6,shL=42,elL=52,shieldN=(.9,0,.45))
C={
 'F1 ph19 split 9/9':dict(UP,lean=6,capeA=8,camYaw=14,ph=19,fR=9,fL=-9,hipW=4.4,kneeOutR=1.0,kneeOutL=2.6,ankleOut=1.6,footYawR=6,footYawL=55),
 'F2 ph18 split 10/11':dict(UP,lean=7,capeA=10,camYaw=14,ph=18,fR=10,fL=-11,hipW=4.6,kneeOutR=1.2,kneeOutL=3.0,ankleOut=2.0,footYawR=8,footYawL=60),
 'F3 ph18.5 fwd weight':dict(UP,lean=9,capeA=10,camYaw=14,x=1.0,ph=18.5,fR=11,fL=-8,hipW=4.6,kneeOutR=1.4,kneeOutL=2.6,ankleOut=1.8,footYawR=8,footYawL=55),
 'F4 F2 yaw 20':dict(UP,lean=7,capeA=10,camYaw=20,ph=18,fR=10,fL=-11,hipW=4.6,kneeOutR=1.2,kneeOutL=3.0,ankleOut=2.0,footYawR=8,footYawL=60),
}
strip([frame(**v) for v in C.values()],'/tmp/off3.png',scale=4,labels=list(C))
