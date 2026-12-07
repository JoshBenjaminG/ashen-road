"""Knight animation set: named frames, per-frame poses, timing."""
from knight3d import frame
from anim import lerp_pose,strip,preview
exec(open('kposes.py').read().split("names=list(P)")[0])   # loads key poses P
I=P['idle']
from knight3d import REST as _R
def mix(a,b,t,**over):
    d=lerp_pose(dict(_R,**a),dict(_R,**b),t);d.update(over);return d
def idle_k(i):
    b=[0,.35,.7,.7,.35,0][i];return dict(I,breath=b,capeSw=[0,1.6,3.2,3.2,1.6,0][i],shR=I['shR']+b*3,shL=I['shL']+b*3,head=-b*2,elR=I['elR']-b*2)
ANIMS={
 'idle':[('idle%d'%i,idle_k(i),160) for i in range(6)],
 'dash':[('dash',P['dash'],80),('land',dict(I,kneeR=52,kneeL=32,lean=14,capeA=18,capeB=6),70)],
 'slash':[('swing_hi',P['swing_hi'],40),('swing_lo',P['swing_lo'],60),('follow',P['follow'],90),('slash_rec',mix(P['follow'],I,.55),90)],
 'thrust':[('thrust',P['thrust'],60),('thrust2',dict(P['thrust'],x=1.5,shR=95,capeA=36),80),('thrust_rec',mix(P['thrust'],I,.5),100)],
 'cast':[('cast_up',P['cast_up'],80),('cast_fw',P['cast_fw'],90),('cast_rec',mix(P['cast_fw'],I,.5),90)],
 'parry':[('parry_in',mix(I,P['parry'],.55),35),('parry',P['parry'],120)],
 'deflect':[('deflect',P['deflect'],140),('deflect_rec',mix(P['deflect'],I,.5,sword=-58),90)],
 'whiff':[('whiff',mix(P['parry'],I,.45,lean=2,shL=40),200)],
 'hurt':[('hurt',P['hurt'],120),('hurt_rec',mix(P['hurt'],I,.5,sword=-52,shR=0,elR=44),110)],
}
def render_all():
    out={}
    for a,fr in ANIMS.items():
        for name,pose,d in fr:
            if name not in out: out[name]=frame(**pose)
    return out
if __name__=='__main__':
    import sys
    F=render_all()
    for a,fr in ANIMS.items():
        ims=[F[n] for n,_,_ in fr]
        strip(ims,f'/tmp/ka_{a}.png',scale=4,labels=[n for n,_,_ in fr])
        preview(ims,[d for _,_,d in fr],f'/tmp/ka_{a}.gif',scale=5)
    import pickle;pickle.dump({k:(v.tobytes(),v.size) for k,v in F.items()},open('/tmp/kframes.pkl','wb'))
    print(len(F),'frames')
