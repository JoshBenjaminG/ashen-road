"""Full knight frame set: shared action frames + per-stance idle/move/recovery frames."""
import pickle,sys
from multiprocessing import Pool
from anim import lerp_pose
from knight3d import REST
from stances import STANCES,FOCUS,FOCUS2,DRINK1,DRINK2
exec(open('kposes.py').read().split("names=list(P)")[0])
def mix(a,b,t,**over):
    d=lerp_pose(dict(REST,**a),dict(REST,**b),t);d.update(over);return d
from stances import L as _L
for _k,_v in (('parry',_L(19.6,11,-11)),('deflect',_L(20.2,10,-12)),('swing_hi',_L(19.6,13,-10)),('swing_lo',_L(19.2,14,-10)),
              ('follow',_L(19.2,14,-10)),('thrust',_L(18.6,16,-11)),('cast_up',_L(20.6,10,-10)),('cast_fw',_L(19.6,12,-10)),('hurt',_L(21.2,9,-12))):
    P[_k].update(_v)
FOCUS=dict(FOCUS,**_L(21.0,9,-9));DRINK1=dict(DRINK1,**_L(20.8,9,-9));DRINK2=dict(DRINK2,**_L(20.8,9,-9))
SHARED={k:P[k] for k in ('swing_hi','swing_lo','follow','thrust','cast_up','cast_fw','parry','deflect','hurt')}
SHARED['thrust2']=dict(P['thrust'],x=1.5,shR=95,capeA=36)
SHARED.update(focus=FOCUS,focus2=dict(FOCUS,breath=.6,head=12,ph=20.6),drink1=DRINK1,drink2=DRINK2)
UP=('shR','elR','sword','shL','elL','shieldN','shieldOff','spR','spL')
def stance_frames(i,I):
    f={}
    for k in range(6):
        b=[0,.35,.7,.7,.35,0][k]
        f['s%d_idle%d'%(i,k)]=dict(I,ph=I['ph']-b*.6,breath=b,capeSw=[0,1.6,3.2,3.2,1.6,0][k],shR=I['shR']+b*3,shL=I['shL']+b*3,head=I.get('head',0)-b*2,elR=I['elR']-b*2)
    upper={k:I[k] for k in UP if k in I}
    f['s%d_dash'%i]=dict(upper,lean=I['lean']+7,head=I.get('head',0)-4,hipR=42,kneeR=56,hipL=-36,kneeL=30,capeA=32,capeB=14,capeC=8,air=1.2)
    f['s%d_land'%i]=dict(I,ph=I['ph']-1.6,lean=I['lean']+3,capeA=18,capeB=6)
    f['s%d_parry_in'%i]=mix(I,P['parry'],.55)
    f['s%d_slash_rec'%i]=mix(P['follow'],I,.55)
    f['s%d_thrust_rec'%i]=mix(P['thrust'],I,.5)
    f['s%d_cast_rec'%i]=mix(P['cast_fw'],I,.5)
    f['s%d_whiff'%i]=mix(P['parry'],I,.45,lean=2,shL=40)
    f['s%d_deflect_rec'%i]=mix(P['deflect'],I,.5)
    f['s%d_hurt_rec'%i]=mix(P['hurt'],I,.5)
    return f
ALL=dict(SHARED)
for i,(_,I) in enumerate(STANCES): ALL.update(stance_frames(i,I))
def job(item):
    from knight3d import frame
    n,pose=item;im=frame(**pose);return n,(im.tobytes(),im.size)
if __name__=='__main__':
    with Pool(4) as pool: res=dict(pool.map(job,list(ALL.items()),chunksize=4))
    pickle.dump(res,open('/tmp/kframes2.pkl','wb'));print(len(res),'frames')
