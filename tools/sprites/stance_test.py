from knight3d import frame
from anim import strip
base=dict(lean=11,hipR=30,kneeR=38,hipL=-24,kneeL=20,capeA=10)
C={
 'A chest-high':dict(base,shR=62,elR=38,sword=6,shL=52,elL=58,shieldN=(.92,0,.4)),
 'B mid, tip up':dict(base,shR=50,elR=48,sword=14,shL=46,elL=60,shieldN=(.92,0,.4)),
 'C low guard':dict(base,shR=40,elR=40,sword=-8,shL=50,elL=56,shieldN=(.92,0,.4)),
 'D shield high':dict(base,shR=55,elR=42,sword=4,shL=66,elL=56,shieldN=(.95,.05,.3),shieldOff=(1.5,.6,0)),
}
strip([frame(**v) for v in C.values()],'/tmp/stance.png',scale=4,labels=list(C))
