"""The hooded knight: skeleton, forward kinematics, armour model, poses."""
import math, numpy as np
from px3d import Model, mat, render, finish, to_img, unit

mat('k_steel',['#14131f','#25283b','#3b4257','#58627a','#7f8ca0','#a9b4c2'],spec=.45,amb=.15,rimc='#d6dfee')
mat('k_helm',['#0c0b13','#171925','#242838','#353c50','#4f5a70'],spec=.35,amb=.1)
mat('k_gorget',['#0f0f18','#1d1f2e','#2d3244','#434b60'],spec=.2,amb=.12)
mat('k_dsteel','dsteel',spec=.55,amb=.17,rimc='#a8b4c8')
mat('k_blade',['#2d3244','#58627a','#8792a6','#b4bfca','#dfe6e8','#ffffff'],spec=1.2,amb=.3)
mat('k_leather','leather',spec=.1)
mat('k_pants',['#120c0f','#1f1518','#2e2023','#40302f','#55423b'],amb=.2)
mat('k_cloth','cloak',amb=.17,rimc='#6f9a98')
mat('k_capein',['#070d10','#0c181c','#122328'],amb=.3)
mat('k_gold','gold',spec=1.0,amb=.25)
mat('k_wood','wood',amb=.22)
mat('k_void',['#07060b','#0f0e16'],emit=0)
mat('k_glint',['#3a5a5a','#79b8b0','#c8f2e6'],emit=1)
mat('k_draught',['#7a3a10','#c2661c','#f0a030','#ffd277','#fff1c0'],emit=.75,glow=2.4)
mat('k_glass',['#2a3038','#56626e','#9aa8b4','#d8e2ea'],spec=1,amb=.3)

W,H=96,88
ANCHOR=(40,82)          # pixel where the point between the feet lands

def rz(v,deg):
    a=math.radians(deg);c,s=math.cos(a),math.sin(a);x,y=v[0],v[1]
    return np.array([x*c-y*s,x*s+y*c,v[2] if len(v)>2 else 0.])
def spread(v,deg,side):
    """tilt a limb vector outward (toward +z for side=+1, -z for side=-1)"""
    a=math.radians(deg)*side;c,s=math.cos(a),math.sin(a);x,y,z=v
    return np.array([x,y*c-z*s*0,z+abs(y)*s if True else z])

REST=dict(x=0.,y=0.,lean=3,spine=0,head=0,breath=0.,
 shR=18,elR=40,spR=8,shL=24,elL=70,spL=10,
 hipR=20,kneeR=22,hipL=-16,kneeL=8,toeR=0,toeL=0,
 sword=-38,swz=0,shieldN=(0.85,0.,0.5),shieldOff=(1.2,0,0),
 capeA=6,capeB=4,capeC=3,capeSw=0.,air=0.)

def build(**kw):
    P=dict(REST);P.update(kw);m=Model()
    up=rz((0,1,0),-P['lean']);fw=rz((1,0,0),-P['lean'])
    # legs relative to pelvis at origin, then snap the lower ankle onto the ground
    TH,SH=11.5,11.
    legs={}
    for side,hip,knee in ((1,P['hipR'],P['kneeR']),(-1,P['hipL'],P['kneeL'])):
        h=np.array([0,-1.2,P.get('hipW',3.3)*side])
        if 'ph' in P:   # planted-feet IK: foot x relative to the pelvis, pelvis height above ground
            fx=P['fR'] if side>0 else P['fL'];tgt=np.array([fx,-P['ph']+2.3,h[2]+P.get('ankleOut',0)*side])
            dv=tgt-h;L=min(np.linalg.norm(dv),TH+SH-.05);u=dv/np.linalg.norm(dv)
            pa=math.radians(P.get('poleR',15) if side>0 else P.get('poleL',60))
            pole=np.array([math.cos(pa),0,math.sin(pa)*side]);w=pole-np.dot(pole,u)*u;w=w/np.linalg.norm(w)
            along=(TH*TH-SH*SH+L*L)/(2*L);ht=math.sqrt(max(0,TH*TH-along*along))
            k=h+u*along+w*ht;a=h+u*L
        else:
            td=rz((0,-1,0),hip);k=h+td*TH;sd=rz(td,-knee);a=k+sd*SH
        if 'ph' not in P: k=k+np.array([0,0,P.get('kneeOut',0)*side]);a=a+np.array([0,0,P.get('ankleOut',0)*side])
        legs[side]=(h,k,a)
    ground=min(legs[1][2][1],legs[-1][2][1])
    pel=np.array([P['x'],-ground+2.3+P['air'],0.])
    for s in legs: legs[s]=tuple(v+pel for v in legs[s])
    chest=pel+rz((0,11,0),-P['lean'])+np.array([0,P['breath'],0])
    cup=rz((0,1,0),-(P['lean']+P['spine']));cfw=rz((1,0,0),-(P['lean']+P['spine']))
    head=chest+cup*6.6+cfw*.6;hfw=rz((1,0,0),-(P['lean']+P['spine']+P['head']));hup=rz((0,1,0),-(P['lean']+P['spine']+P['head']))
    # ---- legs
    for side in (1,-1):
        h,k,a=legs[side];toe=P['toeR'] if side>0 else P['toeL']
        m.capsule(h,k,3.0,2.5,'k_pants',group='leg%d'%side,k=1.2)
        m.capsule(k,a,2.3,1.9,'k_steel',group='leg%d'%side,k=.8)
        m.sphere(k+np.array([.6,0,0]),2.25,'k_steel')
        fd=rz((1,0,0),toe);ya=math.radians(-side*P.get('footYawR' if side>0 else 'footYawL',0))
        fd=unit(np.array([fd[0]*math.cos(ya),fd[1],-fd[0]*math.sin(ya)]));fside=unit(np.cross(fd,[0,1,0]))
        m.box(a+fd*1.4+np.array([0,-1.1,0]),(2.9,1.05,1.45),'k_leather',axes=[fd,(0,1,0),fside],rnd=.5)
        m.capsule(a+np.array([0,.3,0]),a+np.array([0,2.2,0]),2.05,2.05,'k_leather')
    # ---- cape (three hinged panels hanging from the shoulders, behind the body)
    c0=chest+cup*4.2-cfw*3.6
    ang=-90-P['capeA']
    pts=[c0]
    for i,(seg,extra) in enumerate(((9,0),(9,P['capeB']),(9,P['capeC']))):
        ang-=extra;d=rz((1,0,0),ang+P['capeSw']*(i+1)*.5)
        mid=pts[-1]+d*seg/2;n=rz(d,90)
        m.box(mid,(seg/2+.4,.75,6.6-i*.3),'k_cloth',axes=[d,n,(0,0,1)],rnd=.3,group='cape',k=.6)
        pts.append(pts[-1]+d*seg)
    # ---- pelvis, belt, tabard
    m.box(pel+np.array([0,.6,0]),(4.6,2.6,4.6),'k_dsteel',axes=[fw,up,(0,0,1)],rnd=1.1)
    m.box(pel+up*2.8,(4.9,.85,4.9),'k_leather',axes=[fw,up,(0,0,1)],rnd=.4)
    m.box(pel+up*2.8+fw*4.9,(.5,.8,1.0),'k_gold',axes=[fw,up,(0,0,1)],rnd=.2)
    tab=rz(fw,-90+8)
    m.box(pel+fw*4.9+up*-1.6,(.45,4.3,2.2),'k_cloth',axes=[rz(fw,8),rz(up,8),(0,0,1)],rnd=.3)
    # ---- torso
    m.ellipsoid(pel+up*6.5,(4.3,4.2,4.8),'k_dsteel',axes=[fw,up,(0,0,1)])
    m.ellipsoid(chest+cfw*.4,(5.5,6.2,5.9),'k_steel',axes=[cfw,cup,(0,0,1)])
    m.box(chest+cfw*4.95+cup*.5,(.35,3.2,.35),'k_steel',axes=[cfw,cup,(0,0,1)],rnd=.25)    # breastplate ridge
    # ---- head: steel helm under a hood with a forward opening
    m.capsule(chest+cup*3.5,head,2.2,2.2,'k_gorget')
    m.sphere(head,3.9,'k_helm')
    m.box(head+hfw*3.55+hup*.35,(.7,.5,2.2),'k_void',axes=[hfw,hup,(0,0,1)])
    m.sphere(head+hfw*3.6+hup*.4+np.array([0,0,1.2]),.5,'k_glint')
    hood_i=len(m.prims)
    m.sphere(head-hfw*.7+hup*.7,5.6,'k_cloth',group='hood',k=1.0)
    m.cut(hood_i,head+hfw*4.6-hup*.4,4.6)
    m.capsule(head-hfw*2.5+hup*3.0,head-hfw*6.8-hup*1.0,2.6,.9,'k_cloth',group='hood',k=1.0)
    m.ellipsoid(chest+cup*4.6-cfw*.4,(5.8,2.4,7.4),'k_cloth',axes=[cfw,cup,(0,0,1)],group='hood',k=1.4)
    # ---- arms
    hands={};elbows={}
    for side,sh,el,sp in ((1,P['shR'],P['elR'],P['spR']),(-1,P['shL'],P['elL'],P['spL'])):
        s0=chest+cup*2.4-cfw*.4+np.array([0,0,6.0*side])
        ua=rz((0,-1,0),sh-(P['lean']+P['spine']));ua=ua+np.array([0,0,math.sin(math.radians(sp))*side]);ua=unit(ua)
        e=s0+ua*8.3
        fa=rz(ua,el);fa=unit(fa+np.array([0,0,.05*side]));hnd=e+fa*7.2
        m.capsule(s0,e,2.3,2.0,'k_dsteel',group='arm%d'%side,k=.8)
        m.capsule(e,hnd,2.05,1.85,'k_steel',group='arm%d'%side,k=.6)
        m.sphere(e+np.array([0,0,.4*side]),1.75,'k_steel')
        m.ellipsoid(s0+cup*.9+np.array([0,0,.6*side]),(3.5,2.7,3.3),'k_steel',axes=[cfw,cup,(0,0,1)])
        m.sphere(hnd,2.1,'k_dsteel')
        hands[side]=hnd;elbows[side]=e
    # ---- sword in the near (right) hand
    hR=hands[1];sd=unit(rz((1,0,0),P['sword'])+np.array([0,0,P['swz']]));side=unit(np.cross([0,0,1],sd))
    m.capsule(hR-sd*2.6,hR+sd*1.6,.9,.9,'k_leather')
    m.sphere(hR-sd*3.1,1.15,'k_gold')
    m.box(hR+sd*2.0,(.65,3.3,.8),'k_gold',axes=[sd,side,np.cross(sd,side)],rnd=.3)
    m.blade(hR+sd*2.4,sd,side,19.5,1.35,.15,.42,'k_blade')
    # ---- shield on the far (left) hand
    hL=hands[-1];n=unit(P['shieldN']);t=P.get('shieldArm',0.);c=hL*(1-t)+elbows[-1]*t+n*1.4+np.array(P['shieldOff'])
    if P.get('flask'):
        ax_=unit(hL-elbows[-1])
        m.sphere(hL+ax_*2.4,2.05,'k_draught')
        m.capsule(hL+ax_*3.9,hL+ax_*5.6,.75,.65,'k_glass')
        m.sphere(hL+ax_*5.9,.65,'k_gold')
    m.cyl(c-n*.25,n,7.5,.42,'k_steel',rnd=.3)
    m.cyl(c+n*.15,n,6.6,.55,'k_wood',rnd=.35)
    m.sphere(c+n*.6,1.9,'k_steel')
    tt=unit(np.cross(n,[0,1,0])) if abs(n[1])<.9 else np.array([1.,0,0]);bb=np.cross(n,tt)
    for k in range(6):
        a=k*math.pi/3+.5;m.sphere(c+n*.75+(tt*math.cos(a)+bb*math.sin(a))*5.4,.55,'k_gold')
    return m

CAMYAW=14
def frame(**kw):
    R=render(build(**kw),W,H,ANCHOR,yaw=kw.get('camYaw',CAMYAW))
    return to_img(*finish(R))

if __name__=='__main__':
    import sys
    from PIL import Image
    ims=[frame()]
    S=Image.new('RGBA',(W*len(ims),H),(52,48,62,255))
    for i,im in enumerate(ims):S.alpha_composite(im,(i*W,0))
    S.resize((S.width*7,S.height*7),Image.NEAREST).save('/tmp/kn.png')
