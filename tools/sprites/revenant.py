import math
from px import Fig,ell,limb,rot,move,sheet,to_img
from knight import ik
W,H=82,86
OX=8;OY=8; AX=37+8

def mace(f,G,ang,below,above):
    a=math.radians(ang);ux,uy=math.cos(a),math.sin(a);px_,py_=-uy,ux
    b=(G[0]-ux*below,G[1]-uy*below);h=(G[0]+ux*above,G[1]+uy*above)
    f.add(limb(b,h,2.6,2.6),'wood',bevel=1.2,fold=(.3,2.2,0))
    f.add(ell(b[0],b[1],1.8,1.8),'iron',bevel=1,spec=.5)
    for t in (.35,.7):  # iron bands on the haft
        q=(G[0]+ux*above*t,G[1]+uy*above*t);f.add(limb((q[0]-ux*.9,q[1]-uy*.9),(q[0]+ux*.9,q[1]+uy*.9),3.4,3.4),'iron',bevel=1,spec=.6)
    c=(h[0]+ux*4,h[1]+uy*4)
    for k in range(4):  # flanges
        aa=a+k*math.pi/2+math.pi/4;fx,fy=math.cos(aa),math.sin(aa)
        f.add(limb((c[0],c[1]),(c[0]+fx*8.4,c[1]+fy*8.4),6,1.6),'iron',bevel=1.6,spec=.9,lift=-.3)
    f.add(ell(c[0],c[1],5.4,5.4),'iron',bevel=2.8,spec=1.0)
    for k in range(3):  # ember runes in the head
        aa=a+k*2.1+.5;f.px(c[0]+math.cos(aa)*2.2,c[1]+math.sin(aa)*2.2,'#ffa63a')
    f.px(c[0],c[1],'#ffd77a')
    return c

def revenant(lean=0,breath=0,ph=0,grip=(20,44),ang=-95,below=27,above=18,tilt=0,eyes=2,kneel=0,farhand=(52,48)):
    f=Fig(W,H,off=(OX,OY));U=lambda pts:move(pts,lean,breath+kneel)
    # cape
    hem=[]
    for i,x in enumerate([24,27.5,31,34.5,38,41.5,45,48.5,52,55.5,58]):
        y=(70 if i%2 else 66.5)+math.sin(ph*1.57+i*.8)*1.3-kneel*.4
        hem.append((x+math.sin(ph*1.57+i)*.6,y))
    f.add(U([(23,25),(51,25),(57,33)])+[(60,48)]+hem[::-1][:1]+hem[::-1]+[(22,64),(21,40)],'blood',bevel=2.6,fold=(1.0,.8,ph),dither=True,amb=.18)
    # legs
    if kneel:
        f.add(limb((43,56),(48,64),9,7.5),'iron',bevel=3,spec=.5,lift=-.5)
        f.add(limb((48,64),(47,73),7.5,6.5),'iron',bevel=3,spec=.5,lift=-.5)
        f.add([(41,71),(52,71),(55,75),(54,78),(40,78)],'iron',bevel=2,spec=.4,lift=-.4)
        f.add(limb((31,57),(22,62),9.5,8),'iron',bevel=3,spec=.6,lift=-.4)
        f.add(limb((22,62),(28,72),8,7),'iron',bevel=3,spec=.6,lift=-.4)
        f.add(ell(22,62,4.2,3.8),'iron',bevel=2,spec=.9)
        f.add([(26,71),(38,71),(39,75),(38,78),(25,78)],'iron',bevel=2,spec=.4,lift=-.4)
    else:
        f.add(limb((43,48),(45,60),9.5,8),'iron',bevel=3,spec=.5,lift=-.5)
        f.add(limb((45,59),(46,70),8,7),'iron',bevel=3,spec=.5,lift=-.5)
        f.add(ell(45,59.5,4.4,3.8),'iron',bevel=2,spec=.8)
        f.add([(40,69),(51,69),(53,73),(52.5,76),(39,76)],'iron',bevel=2,spec=.4,lift=-.4)
        f.add(limb((31,48),(29,60),10,8.5),'iron',bevel=3,spec=.6,lift=-.4)
        f.add(limb((29,59),(28,70),8.5,7.5),'iron',bevel=3,spec=.6,lift=-.4)
        f.add(ell(29,59.5,4.6,4),'iron',bevel=2,spec=.9)
        f.add([(20,69.5),(32,69),(33.5,73),(33,76),(18,76),(18.5,72)],'iron',bevel=2,spec=.5,lift=-.3)
    # far arm, behind torso
    SF=U([(50,31)])[0];el=ik(SF,farhand,9,9,1)
    f.add(limb(SF,el,8,7),'iron',bevel=3,spec=.5,lift=-.5);f.add(limb(el,farhand,7,6.5),'iron',bevel=3,spec=.5,lift=-.5)
    f.add(ell(farhand[0],farhand[1],3.8,3.6),'iron',bevel=2,spec=.6,lift=-.3)
    # torso
    f.add(U([(29,40),(45,40),(46,51),(28,51)]),'blood',bevel=1.5,flat=1)
    f.add(U([(22.5,26),(51.5,26),(55.5,33),(50.5,43.5),(44.5,46.5),(29.5,46.5),(23.5,43.5),(18.5,33)]),'iron',bevel=5,spec=.8,amb=.22,lift=.25)
    f.line(U([(27,42)])[0],U([(47,42)])[0],'#0d0a10');f.line(U([(27,43)])[0],U([(47,43)])[0],'#4c3d55')
    for pts in ([(29.5,30),(32.5,33.5),(30.5,37),(33,40)],[(44.5,29.5),(42,33),(44.5,36.5)]):
        for i in range(len(pts)-1): f.line(U([pts[i]])[0],U([pts[i+1]])[0],'#a8320f')
        for q in pts[1:-1]: f.px(*U([q])[0],'#ffa63a')
    f.add(U([(29.5,48.5),(43.5,48.5),(45,57),(42.5,63),(39.5,60),(36.5,64.5),(33.5,60),(30.5,63),(28,57)]),'blood',bevel=1.8,fold=(.5,1.3,0))
    f.add(U([(23.5,47),(50.5,47),(50.5,50.5),(23.5,50.5)]),'leather',flat=2)
    sk=U([(36.5,49)])[0];f.add(ell(sk[0],sk[1],2.6,2.4),'bone',bevel=1.4,spec=.4)
    f.px(sk[0]-1,sk[1]-.4,'#14070b');f.px(sk[0]+1,sk[1]-.4,'#14070b')
    # pauldrons with spikes
    for (cx,cy,rx,ry,dg,sp) in ((24,28.5,9,6.6,-14,[(17,21),(22.5,19.5)]),(50,28.5,7.8,6,14,[(50,20.5),(55.5,22.5)])):
        c=U([(cx,cy)])[0]
        for (sx,sy) in sp:
            s2=U([(sx,sy)])[0];f.add([(s2[0]-2,s2[1]+5.5),(s2[0],s2[1]-1.5),(s2[0]+2,s2[1]+5.5)],'bone',bevel=1.2,spec=.3)
        f.add(ell(c[0],c[1],rx,ry,dg),'iron',bevel=3.4,spec=1.0,lift=.3)
        f.line((c[0]-rx*.6,c[1]+ry*.45),(c[0]+rx*.6,c[1]+ry*.55),'#251c2b')
    # head: horns, bucket helm, ember eyes
    nk=U([(36,25)])[0]
    for horn in ([(30.5,14),(27,13),(23.5,8.5),(21.5,3),(21.8,-1.5),(23.6,2.5),(26.2,7.4),(30.5,10.6)],
                 [(42,14),(45.5,13),(49,8.5),(51,3),(50.7,-1.5),(48.9,2.5),(46.3,7.4),(42,10.6)]):
        f.add(rot(U(horn),nk,tilt),'bone',bevel=1.6,spec=.4,lift=.2)
    f.add(rot(U([(28.5,10),(43.5,10),(45,20),(43,26),(30,26),(27.5,20)]),nk,tilt),'iron',bevel=3.6,spec=1.0,lift=.4)
    a,b=rot(U([(28.6,17),(40.5,17)]),nk,tilt);f.line(a,b,'#07060b');f.line((a[0],a[1]+1),(b[0]-1,b[1]+1),'#0d0a10')
    a,b=rot(U([(34.2,18),(34.2,24.5)]),nk,tilt);f.line(a,b,'#07060b');f.line((a[0]+1,a[1]+1),(b[0]+1,b[1]),'#251c2b')
    ec=['#5a160c','#ec6418','#ffd77a'][eyes]
    for e in rot(U([(31,17),(34.5,17)]),nk,tilt):
        f.px(e[0],e[1],ec)
        if eyes==2: f.px(e[0]-1,e[1],'#ec6418')
    # near arm + mace
    SN=U([(25,32)])[0];el=ik(SN,grip,9.5,9,-1 if grip[1]>SN[1] else 1)
    f.add(limb(SN,el,8.5,7.5),'iron',bevel=3,spec=.7,lift=-.3);f.add(ell(el[0],el[1],3.6,3.4),'iron',bevel=2,spec=.9)
    f.add(limb(el,grip,7.5,6.5),'iron',bevel=3,spec=.7,lift=-.3)
    mace(f,grip,ang,below,above)
    f.add(ell(grip[0],grip[1],4,3.8),'iron',bevel=2,spec=.6,lift=-.2)
    return f

POSES={
 'idle0':dict(),
 'idle1':dict(ph=1,eyes=1),
 'idle2':dict(breath=1,ph=2,grip=(20,45)),
 'idle3':dict(breath=1,ph=3,grip=(20,45),eyes=1),
 'windup':dict(lean=3,grip=(38,12),ang=-55,below=8,above=18,farhand=(44,16),eyes=2),
 'strike':dict(lean=-3,breath=2,grip=(15,50),ang=158,below=7,above=11,farhand=(24,50),eyes=2),
 'hurt':dict(lean=3,tilt=10,grip=(24,44),ang=-80,farhand=(56,42),eyes=1),
 'broken':dict(kneel=9,tilt=16,grip=(18,52),ang=-92,below=20,above=17,farhand=(50,58),eyes=0),
}
def frames(): return {k:revenant(**v).render() for k,v in POSES.items()}
if __name__=='__main__':
    fr=frames();sheet([to_img(*fr[k]) for k in POSES],scale=4,out='/tmp/r.png')
