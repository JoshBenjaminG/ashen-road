from knight3d import frame
from stances import STANCES
from anim import strip
UP=dict(shR=60,elR=44,sword=6,shL=42,elL=52,shieldN=(.9,0,.45))
NEW=dict(UP,lean=9,capeA=10,camYaw=14,ph=19.8,fR=12,fL=-11,hipW=4.5,ankleOut=2.2,footYawR=10,footYawL=60,poleR=22,poleL=85)
strip([frame(**STANCES[0][1]),frame(**NEW)],'/tmp/off_cmp.png',scale=6,labels=['before','after'])
