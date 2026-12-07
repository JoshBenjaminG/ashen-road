from knight3d import frame,REST
from anim import strip
P={}
P['idle']=dict(lean=11,hipR=30,kneeR=38,hipL=-24,kneeL=20,capeA=10,shR=62,elR=38,sword=7,shL=52,elL=58,shieldN=(.92,0,.4))
UPPER={k:P['idle'][k] for k in ('shR','elR','sword','shL','elL','shieldN')}
P['dash']=dict(UPPER,lean=17,head=-4,hipR=42,kneeR=56,hipL=-36,kneeL=30,capeA=32,capeB=14,capeC=8,air=1.2)
P['swing_hi']=dict(lean=10,hipR=32,kneeR=34,hipL=-24,kneeL=8,shR=135,elR=8,sword=55,shL=10,elL=40,capeA=14)
P['swing_lo']=dict(lean=16,hipR=36,kneeR=40,hipL=-26,kneeL=8,shR=78,elR=4,sword=-32,shL=6,elL=36,capeA=20,capeB=8)
P['follow']=dict(lean=13,hipR=34,kneeR=38,hipL=-24,kneeL=8,shR=34,elR=14,sword=-78,shL=-4,elL=30,shieldN=(.5,0,.85),capeA=16)
P['thrust']=dict(lean=20,head=-8,hipR=48,kneeR=60,hipL=-40,kneeL=4,shR=92,elR=0,sword=4,shL=-10,elL=30,capeA=30,capeB=10)
P['cast_up']=dict(lean=-4,head=8,shR=168,elR=6,sword=86,shL=20,elL=40)
P['cast_fw']=dict(lean=12,hipR=30,kneeR=30,hipL=-22,kneeL=8,shR=98,elR=4,sword=8,shL=10,elL=40,capeA=16)
P['parry']=dict(lean=-5,hipR=26,kneeR=36,hipL=-22,kneeL=20,shL=62,elL=58,spL=-4,shieldN=(1,.05,.3),shieldOff=(2.2,1.2,0),shR=-10,elR=60,sword=-110)
P['deflect']=dict(lean=-12,head=8,hipR=22,kneeR=38,hipL=-26,kneeL=24,shL=74,elL=66,spL=-4,shieldN=(.88,.4,.25),shieldOff=(.8,2.2,0),shR=-18,elR=56,sword=-124,capeA=-6)
P['hurt']=dict(lean=-17,head=16,hipR=8,kneeR=34,hipL=-30,kneeL=26,shR=-36,elR=22,sword=-150,shL=30,elL=24,spL=8,shieldN=(.75,.35,.55),capeA=-10,capeB=-6)
names=list(P)
strip([frame(**P[k]) for k in names],'/tmp/kposes.png',scale=4,labels=names)

import sys
from PIL import Image
im=Image.open('/tmp/kposes.png');w=(76+2)*4
groups=[names[0:4],names[4:8],names[8:11]]
for gi,g in enumerate(groups):
    i0=names.index(g[0])
    im.crop((i0*w,0,(i0+len(g))*w,im.height)).resize((len(g)*w*2//1,im.height*2),Image.NEAREST).save(f'/tmp/kp{gi}.png')
