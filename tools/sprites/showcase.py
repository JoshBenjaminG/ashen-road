import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
import pickle
from PIL import Image
K=pickle.load(open('/tmp/kframes.pkl','rb'));R=pickle.load(open('/tmp/rframes.pkl','rb'))
K={k:Image.frombytes('RGBA',s,b) for k,(b,s) in K.items()};R={k:Image.frombytes('RGBA',s,b) for k,(b,s) in R.items()}
from kanim import ANIMS as KA
from ranim import ANIMS as RA
def seq(A,order):
    out=[]
    for a in order: out+= [(n,d) for n,_,d in A[a]]
    return out
ks=seq(KA,['idle','idle','dash','idle','slash','idle','thrust','idle','cast','parry','parry','deflect','idle','hurt','idle'])
rs=seq(RA,['idle','idle','windup','windup','slam','idle','hurt','idle','broken','broken','idle'])
def at(s,t):
    tot=sum(d for _,d in s);t%=tot
    for n,d in s:
        if t<d: return n
        t-=d
STEP=40;T=max(sum(d for _,d in ks),sum(d for _,d in rs))
W,H=300,136;SC=3;frames=[]
bg=(18,15,24)
for t in range(0,T,STEP):
    c=Image.new('RGBA',(W,H),bg+(255,))
    for x in range(W):
        for y in (124,125):c.putpixel((x,y),(38,34,48,255))
    k=K[at(ks,t)];r=R[at(rs,t)]
    c.alpha_composite(k,(75-40,125-82));c.alpha_composite(r,(220-66,125-118))
    frames.append(c.resize((W*SC,H*SC),Image.NEAREST).convert('P',palette=Image.ADAPTIVE,colors=128))
frames[0].save(ROOT_+'/tools/sprites/sprite_preview.gif',save_all=True,append_images=frames[1:],duration=STEP,loop=0)
print(len(frames),'frames')
