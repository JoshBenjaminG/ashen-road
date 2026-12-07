from rev3d import frame
from anim import lerp_pose,strip,preview
exec(open('rposes.py').read().split("names=list(P)")[0])
I=P['idle']
from rev3d import REST as _R
def mix(a,b,t,**over):
    d=lerp_pose(dict(_R,**a),dict(_R,**b),t);d.update(over);return d
def idle_k(i):
    b=[0,.5,1,1.2,.7,.2][i];return dict(I,breath=b,capeSw=[0,1.5,3,3,1.5,0][i],shR=28+b*2,shL=12+b*2,head=-b*2,mace=-68+b*1.5,eye=[.9,.8,.6,.7,.9,1][i])
ANIMS={
 'idle':[('ridle%d'%i,idle_k(i),200) for i in range(6)],
 'windup':[('wind1',mix(I,P['windup'],.45,eye=1),100),('wind2',P['windup'],120),('windhold',dict(P['windup'],lean=-6,head=-13,breath=.8,shR=176),120)],
 'slam':[('slam_mid',P['slam_mid'],70),('slam_hit',P['slam_hit'],110),('slam_hold',dict(P['slam_hit'],breath=.8,lean=31,head=10),60),('slam_rec',mix(P['slam_hit'],I,.5,mace=-50),150)],
 'hurt':[('rhurt',P['hurt'],110),('rhurt_rec',mix(P['hurt'],I,.5),120)],
 'broken':[('kneel_in',mix(I,P['kneel'],.5),120),('kneel',P['kneel'],400),('kneel2',dict(P['kneel'],breath=1.2,head=34),400)],
}
def render_all():
    out={}
    for a,fr in ANIMS.items():
        for name,pose,d in fr:
            if name not in out: out[name]=frame(**pose)
    return out
if __name__=='__main__':
    F=render_all()
    for a,fr in ANIMS.items():
        ims=[F[n] for n,_,_ in fr];strip(ims,f'/tmp/ra_{a}.png',scale=3,labels=[n for n,_,_ in fr]);preview(ims,[d for _,_,d in fr],f'/tmp/ra_{a}.gif',scale=4)
    import pickle;pickle.dump({k:(v.tobytes(),v.size) for k,v in F.items()},open('/tmp/rframes.pkl','wb'))
    print(len(F),'frames')
