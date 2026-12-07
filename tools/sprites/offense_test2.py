from knight3d import frame
from anim import strip
UP=dict(shR=60,elR=44,sword=6,shL=42,elL=52,shieldN=(.9,0,.45))
horse=dict(hipR=40,kneeR=64,hipL=-34,kneeL=40,hipW=4.6,kneeOut=2.2,ankleOut=2.4,footYawR=6,footYawL=55)
C={
 'E1 upright yaw14':dict(UP,lean=5,capeA=8,camYaw=14,**horse),
 'E2 upright yaw20':dict(UP,lean=5,capeA=8,camYaw=20,**horse),
 'E3 wider split':dict(UP,lean=7,capeA=10,camYaw=14,hipR=46,kneeR=70,hipL=-42,kneeL=36,hipW=4.8,kneeOut=2.4,ankleOut=2.8,footYawR=6,footYawL=60),
 'E4 shield low':dict(UP,lean=6,capeA=8,camYaw=14,shL=26,elL=40,shieldN=(.75,0,.66),**horse),
}
strip([frame(**v) for v in C.values()],'/tmp/off2.png',scale=4,labels=list(C))
