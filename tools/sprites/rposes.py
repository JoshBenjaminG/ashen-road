from rev3d import frame,REST
from anim import strip
P={}
P['idle']=dict()
P['windup']=dict(lean=-4,spine=-8,head=-10,shR=172,elR=36,mace=138,shL=150,elL=50,hipR=22,kneeR=24,hipL=-20,kneeL=14,capeA=-2,eye=1)
P['slam_mid']=dict(lean=12,spine=2,shR=118,elR=8,mace=48,shL=96,elL=24,hipR=30,kneeR=34,hipL=-24,kneeL=14,capeA=10,eye=1)
P['slam_hit']=dict(lean=30,spine=10,head=8,shR=72,elR=0,mace=-28,shL=58,elL=14,hipR=46,kneeR=62,hipL=-32,kneeL=26,capeA=34,capeB=10,eye=1)
P['hurt']=dict(lean=-6,spine=-10,head=-18,shR=6,elR=30,mace=-104,shL=-24,elL=36,hipR=12,kneeR=30,hipL=-20,kneeL=18,capeA=-6,eye=.4)
P['kneel']=dict(lean=20,spine=10,head=30,hipR=72,kneeR=78,hipL=-6,kneeL=104,shR=58,elR=40,mace=-84,below=3,shL=58,elL=38,spL=-14,capeA=36,capeB=12,eye=.1)
names=list(P)
if __name__=='__main__':
    strip([frame(**P[k]) for k in names],'/tmp/rposes.png',scale=3,labels=names)
