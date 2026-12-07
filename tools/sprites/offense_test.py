from knight3d import frame
from stances import STANCES
from anim import strip
V=STANCES[0][1]  # Vanguard upper body
UP={k:V[k] for k in ('shR','elR','sword','shL','elL','shieldN')}
legsA=dict(hipR=44,kneeR=62,hipL=-38,kneeL=14,hipW=4.2,kneeOut=1.2,ankleOut=1.0,footYawR=8,footYawL=38)
C={
 'current':dict(V),
 'yaw 24 wide':dict(UP,lean=14,capeA=14,**legsA),
 'yaw 16 wide':dict(UP,lean=14,capeA=14,camYaw=16,**legsA),
 'yaw 10 wide':dict(UP,lean=14,capeA=14,camYaw=10,**legsA),
 'yaw 16 deeper':dict(UP,lean=17,capeA=16,camYaw=16,hipR=50,kneeR=78,hipL=-44,kneeL=10,hipW=4.4,kneeOut=1.6,ankleOut=1.4,footYawR=10,footYawL=45),
}
strip([frame(**v) for v in C.values()],'/tmp/off1.png',scale=4,labels=list(C))
