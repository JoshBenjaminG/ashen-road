"""The Ashen Revenant: hulking rig, built facing +x, rendered with mirrored light then flipped to face left."""
import math, numpy as np
from px3d import Model, mat, render, finish, to_img, unit
from knight3d import rz

mat('r_iron',['#0e0b13','#1a1522','#272032','#372d45','#4a3e5a','#625574','#82748f','#a89ab0'],spec=.7,amb=.13,rimc='#c8c2dc',warm=['#160a0b','#2a120f','#441c14','#662a17','#8e3c1a','#b8561f','#e07a2c','#ffaa52'])
mat('r_diron',['#09070c','#130f18','#1d1724','#2a2133','#392e45','#4c3f5a'],spec=.35,amb=.12,rimc='#8f86a6',warm=['#160a0b','#2a120f','#441c14','#662a17','#8e3c1a','#b8561f','#e07a2c','#ffaa52'])
mat('r_bone','bone',spec=.25,amb=.2,rimc='#f6efdc')
mat('r_cape',['#120509','#230a10','#3a0f17','#56171e','#742326','#963630'],amb=.14,rimc='#c25a46')
mat('r_cloth',['#16070b','#2a0c13','#45121b','#661c22','#8a2a2a'],amb=.2)
mat('r_wood','wood',amb=.2)
mat('r_leather','leather',amb=.2)
mat('r_void',['#050307','#0c070d'],emit=0)
mat('r_eye',['#a8320f','#ec6418','#ffa63a','#ffd77a','#fff6d0'],emit=.9,glow=3.2)
mat('r_ember',['#5a160c','#a8320f','#ec6418','#ffa63a','#ffd77a'],emit=.72,glow=2.6)
mat('r_seam',['#07050a','#0f0b13'],emit=0)

W,H=136,126
ANCHOR=(66,118)

REST=dict(x=0.,lean=12,spine=4,head=0,breath=0.,
 shR=28,elR=24,spR=10,shL=12,elL=26,spL=12,
 hipR=16,kneeR=22,hipL=-14,kneeL=12,
 mace=-68,macez=0.,below=6.,capeA=8,capeB=5,capeC=4,capeSw=0.,eye=.9,kneel=0)

def build(**kw):
    P=dict(REST);P.update(kw);m=Model()
    up=rz((0,1,0),-P['lean']*.35);fw=rz((1,0,0),-P['lean']*.35)
    TH,SH=15.,14.5
    legs={}
    for side,hip,knee in ((1,P['hipR'],P['kneeR']),(-1,P['hipL'],P['kneeL'])):
        h=np.array([0,-1.6,4.6*side]);td=rz((0,-1,0),hip);k=h+td*TH;sd=rz(td,-knee);a=k+sd*SH
        legs[side]=(h,k,a)
    low=min(min(legs[s][2][1]-2.8 for s in legs),min(legs[s][1][1]-3.6 for s in legs))
    pel=np.array([P['x'],-low,0.])
    for s in legs: legs[s]=tuple(v+pel for v in legs[s])
    tl=P['lean']+P['spine']
    chest=pel+rz((0,14,0),-P['lean'])+np.array([0,P['breath'],0])
    cup=rz((0,1,0),-tl);cfw=rz((1,0,0),-tl)
    head=chest+cup*11.6+cfw*5.2;hl=tl+P['head'];hfw=rz((1,0,0),-hl);hup=rz((0,1,0),-hl)
    # legs
    for side in (1,-1):
        h,k,a=legs[side]
        m.capsule(h,k,4.2,3.5,'r_diron',group='leg%d'%side,k=1.4)
        m.capsule(k,a,3.5,2.9,'r_iron',group='leg%d'%side,k=1.0)
        m.ellipsoid(k+np.array([1.1,.4,0]),(2.7,3.2,3.0),'r_iron')
        m.capsule(k+np.array([2.6,.6,0]),k+np.array([4.6,2.6,0]),1.0,.2,'r_bone')
        m.box(a+np.array([2.2,-1.5,0]),(4.2,1.4,2.4),'r_iron',rnd=.8)
    # cape
    c0=chest+cup*6.5-cfw*5.5;ang=-90-P['capeA'];pts=[c0]
    for i,(seg,extra) in enumerate(((11,0),(11,P['capeB']),(11,P['capeC']))):
        ang-=extra;d=rz((1,0,0),ang+P['capeSw']*(i+1)*.5);mid=pts[-1]+d*seg/2;n=rz(d,90)
        m.box(mid,(seg/2+.5,.9,9.4-i*.2),'r_cape',axes=[d,n,(0,0,1)],rnd=.4,group='cape',k=.8)
        pts.append(pts[-1]+d*seg)
    # hips, belt, skull buckle, tabard
    m.box(pel+np.array([0,1,0]),(5.6,3.2,6.0),'r_diron',axes=[fw,up,(0,0,1)],rnd=1.6)
    for zz,ww in ((0,3.2),(5.2,2.2),(-5.2,2.2)):
        m.box(pel+fw*(5.4 if zz==0 else 2.2)+up*-5.6+np.array([0,0,zz]),(.7,7.4,ww),'r_cloth',axes=[rz(fw,5),rz(up,5),(0,0,1)],rnd=.5)
    m.box(pel+up*4.0,(6.2,1.2,6.6),'r_leather',axes=[fw,up,(0,0,1)],rnd=.5)
    m.sphere(pel+up*4.0+fw*6.4,1.9,'r_bone')
    for z in (-.75,.75): m.sphere(pel+up*4.3+fw*8.0+np.array([0,0,z]),.45,'r_void')
    # torso: huge hunched chest with glowing fissures
    m.ellipsoid(pel+up*8.0,(5.2,5.2,6.0),'r_diron',axes=[fw,up,(0,0,1)])
    m.ellipsoid(chest+cup*1.6,(7.6,8.2,8.8),'r_iron',axes=[cfw,cup,(0,0,1)])
    m.ellipsoid(chest+cup*5.2-cfw*4.2,(6.4,6.0,8.4),'r_diron',axes=[cfw,cup,(0,0,1)])
    m.ellipsoid(chest+cup*8.4+cfw*.8,(6.8,2.8,10.2),'r_cape',axes=[cfw,cup,(0,0,1)])
    for pts_ in (((7.4,5.0,3.0),(7.7,2.4,1.2),(7.6,-.2,2.8),(7.0,-3.0,1.4)),((7.2,4.4,-2.6),(7.5,1.6,-1.2),(7.0,-1.4,-3.0))):
        q=[chest+cfw*a+cup*b+np.array([0,0,c]) for a,b,c in pts_]
        for i in range(len(q)-1): m.capsule(q[i],q[i+1],.85,.85,'r_ember')
    for yy in (-3.8,-6.6):
        m.box(chest+cfw*6.9+cup*yy,(.5,.32,6.4),'r_seam',axes=[cfw,cup,(0,0,1)])
    # pauldrons with bone spikes
    sh={}
    for side in (1,-1):
        s0=chest+cup*4.4-cfw*.4+np.array([0,0,9.0*side]);sh[side]=s0
        m.ellipsoid(s0+cup*2.0+np.array([0,0,1.2*side]),(6.4,4.6,5.8),'r_iron',axes=[cfw,cup,(0,0,1)])
        m.ellipsoid(s0+cup*.2+np.array([0,0,2.2*side]),(5.2,3.2,4.0),'r_diron',axes=[cfw,cup,(0,0,1)])
        for dz,dx,ln in ((.8,-2.0,7.0),(2.8,1.8,5.2)):
            b0=s0+cup*5.4+cfw*dx+np.array([0,0,dz*side]);m.capsule(b0,b0+cup*ln+np.array([0,0,1.4*side])-cfw*1.4,1.5,.2,'r_bone')
    # helm: flat-topped bucket, T visor, ember eyes, curved horns
    m.capsule(chest+cup*6,head-hup*2,3.0,3.0,'r_diron')
    m.cyl(head,hup,4.4,5.4,'r_iron',rnd=1.0)
    m.box(head+hup*5.8,(4.6,.9,.55),'r_iron',axes=[hfw,hup,(0,0,1)],rnd=.4)
    m.box(head+hfw*5.3+hup*.9,(.7,.75,3.4),'r_void',axes=[hfw,hup,(0,0,1)])
    m.box(head+hfw*5.3-hup*1.7,(.7,2.3,.6),'r_void',axes=[hfw,hup,(0,0,1)])
    for z in (1.6,-1.6): m.sphere(head+hfw*5.55+hup*.9+np.array([0,0,z]),.62+P['eye']*.3,'r_eye')
    for side in (1,-1):
        b=head+hup*3.6+np.array([0,0,3.6*side]);p1=b+np.array([0,0,3.0*side])+hup*.6-hfw*.4
        p2=p1+np.array([0,0,1.6*side])+hup*4.0+hfw*.4;p3=p2+hup*3.6+hfw*2.2-np.array([0,0,.6*side])
        m.capsule(b,p1,1.9,1.5,'r_bone');m.capsule(p1,p2,1.5,1.0,'r_bone');m.capsule(p2,p3,1.0,.25,'r_bone')
    # arms
    hands={}
    for side,sh_,el,sp in ((1,P['shR'],P['elR'],P['spR']),(-1,P['shL'],P['elL'],P['spL'])):
        s0=sh[side];ua=unit(rz((0,-1,0),sh_-tl)+np.array([0,0,math.sin(math.radians(sp))*side]))
        e=s0+ua*10.5;fa=unit(rz(ua,el));hnd=e+fa*9.5
        m.capsule(s0,e,3.6,3.1,'r_diron',group='arm%d'%side,k=1.0)
        m.capsule(e,hnd,3.2,3.4,'r_iron',group='arm%d'%side,k=.8)
        m.sphere(e,2.6,'r_iron')
        m.capsule(e+fa*4.6,e+fa*5.3,3.55,3.65,'r_diron')
        m.sphere(hnd,3.3,'r_diron')
        hands[side]=hnd
    # great mace in the near hand
    hR=hands[1];md=unit(rz((1,0,0),P['mace'])+np.array([0,0,P['macez']]))
    top=hR+md*20;bot=hR-md*P['below']
    m.capsule(bot,top,1.15,1.15,'r_wood')
    for t in (.3,.62): q=hR+md*20*t;m.capsule(q-md*.8,q+md*.8,1.6,1.6,'r_iron')
    m.sphere(bot,1.5,'r_iron')
    c=top+md*3.2
    m.sphere(c,3.6,'r_iron')
    side=unit(np.cross(md,[0,0,1])) if abs(md[2])<.9 else np.array([1.,0,0]);nn=np.cross(md,side)
    for k in range(6):
        a=k*math.pi/3;v=side*math.cos(a)+nn*math.sin(a)
        m.box(c+v*3.6,(3.4,1.6,.55),'r_iron',axes=[md,v,np.cross(md,v)],rnd=.35)
    for k in range(3):
        a=k*2.1+.4;m.sphere(c+(side*math.cos(a)+nn*math.sin(a))*3.5+md*.4,.55,'r_ember')
    m.sphere(top+md*7.2,1.2,'r_iron')
    return m

def frame(**kw):
    R=render(build(**kw),W,H,(W-ANCHOR[0],ANCHOR[1]),mirror=True)
    return to_img(*finish(R,mirror=True,inner=3.2),flip=True)

if __name__=='__main__':
    from anim import strip
    strip([frame()],'/tmp/rv.png',scale=6)
