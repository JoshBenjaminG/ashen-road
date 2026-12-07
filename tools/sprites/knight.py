import math
from px import Fig,ell,limb,rot,move,sheet,to_img
W,H=58,60
AX=25  # feet anchor x

def ik(S,T,l1,l2,bend=1):
    dx,dy=T[0]-S[0],T[1]-S[1];d=min(math.hypot(dx,dy),l1+l2-.01);a=math.atan2(dy,dx)
    c=(l1*l1+d*d-l2*l2)/(2*l1*d);c=max(-1,min(1,c));b=math.acos(c)*bend
    return (S[0]+l1*math.cos(a+b),S[1]+l1*math.sin(a+b))

def knight(lean=0,breath=0,ph=0,hand=(35,35),sang=72,shield=None,dash=0,tilt=0,legs=0,flare=0):
    f=Fig(W,H);U=lambda pts:move(pts,lean,breath)   # upper-body transform
    # ---- cape (behind everything), tattered hem that sways
    hem=[]
    xs=[35,32,29.5,27,24,21,18,15,12,10]
    for i,x in enumerate(xs):
        y=(52 if i%2==0 else 48.5)+math.sin(ph*1.57+i*.9)*1.2-flare*(i/len(xs))*6
        hem.append((x-flare*(i/len(xs))*5-dash*1.5,y))
    cape=U([(14,19),(34,19),(36,27)])+[(36,36)]+hem+[(9,42),(10,30)]
    f.add(cape,'cloak',bevel=2.5,fold=(.9,.95,ph),dither=True,amb=.18)
    # ---- far leg
    fl=-legs
    f.add(limb((21.5,37),(20+fl,45.5),6,5),'leather',bevel=2)
    f.add(limb((20+fl,45),(19.5+fl,52),5,4.2),'dsteel',bevel=2,spec=.4)
    f.add(ell(20+fl,45.2,2.8,2.4),'steel',bevel=2,spec=.6)
    f.add([(16+fl,51),(22+fl,50.6),(24.2+fl,54),(23.8+fl,56.6),(15.6+fl,56.6)],'leather',bevel=2.4,lift=-.6)
    f.line((16+fl,56.4),(23.6+fl,56.4),'#170e10');f.line((16+fl,51.2),(21.6+fl,51),'#1d1f2e')
    # ---- near leg
    nl=legs
    f.add(limb((28,37),(29.5+nl,45.5),6.5,5.2),'leather',bevel=2)
    f.add(limb((29.5+nl,45),(30+nl,52),5.2,4.4),'steel',bevel=2,spec=.5)
    f.add(ell(29.6+nl,45.2,3,2.5),'steel',bevel=2,spec=.7)
    f.add([(26.4+nl,51),(32.2+nl,50.6),(35+nl,54),(34.6+nl,56.6),(26+nl,56.6)],'leather',bevel=2.4,lift=-.4)
    f.line((26.4+nl,56.4),(34.4+nl,56.4),'#170e10');f.line((26.4+nl,51.2),(31.8+nl,51),'#2d3244')
    # ---- shield arm (far side) when lowered sits behind the torso
    SL=U([(17.5,22.5)])[0]
    shield_c=shield or U([(12.5,32)])[0]
    if not shield:
        el=ik(SL,(shield_c[0]+2,shield_c[1]-1),6.5,6.5,-1)
        f.add(limb(SL,el,4.6,4),'steel',bevel=2,spec=.5)
        f.add(limb(el,(shield_c[0]+2,shield_c[1]-1),4,3.6),'steel',bevel=2,spec=.5)
    # ---- torso
    f.add(U([(16.5,24),(20,32),(29,32),(32.5,24)]),'dsteel',bevel=2)
    f.add(U([(18,19),(31,19),(33.2,24.5),(32.2,31),(29,34),(20,34),(17,30.5),(16.2,24.5)]),'steel',bevel=4,spec=.7,lift=.2)
    f.add(U([(17.8,32.5),(31.4,32.5),(33.6,38.5),(29.5,39.5),(24.7,38),(20,39.5),(15.8,38.5)]),'dsteel',bevel=2,spec=.4)
    f.add(U([(17.6,31),(31.6,31),(31.8,33.4),(17.4,33.4)]),'leather',flat=3)
    f.add(U([(23,33.2),(26.4,33.2),(27.4,44.5),(24.7,46.5),(22,44.5)]),'cloak',bevel=1.5,fold=(.4,1.2,0))
    for x0 in (20,24.5,29):
        f.line(U([(x0-2,36.5)])[0],U([(x0+1.5,36)])[0],'#1d1f2e')
    f.line(U([(24.2,20)])[0],U([(24.2,29)])[0],'#b4bfca');f.line(U([(25.2,20)])[0],U([(25.2,30)])[0],'#58627a')
    f.line(U([(19,28)])[0],U([(22.5,30.5)])[0],'#3b4257');f.line(U([(30.5,28)])[0],U([(27,30.5)])[0],'#3b4257')
    f.add(ell(*U([(24.7,32.2)])[0],1.7,1.4),'gold',bevel=1,spec=.8)
    f.line(U([(21,24)])[0],U([(28,24)])[0],'#8c5a22');f.line(U([(21.5,23)])[0],U([(27.5,23)])[0],'#e6bb55')
    # ---- mantle and pauldrons
    f.add(U([(13.5,18.5),(35,18.5),(36.3,22.3),(31,24.6),(24.7,26),(18.4,24.6),(12.7,22.3)]),'cloak',bevel=2.2,fold=(.5,1.1,ph*.3),amb=.2)
    f.add(ell(*U([(16.8,21.8)])[0],4.6,3.4,-12),'steel',bevel=2.5,spec=.8)
    f.add(ell(*U([(32.3,21.8)])[0],4.8,3.5,12),'steel',bevel=2.5,spec=.9)
    # ---- head: hood, shadowed opening, steel mask with slit
    hood=U([(17.2,15),(17.6,8.4),(20,4.6),(24,2.8),(28.6,4.2),(31.8,7.8),(33,13),(31.6,18.6),(18.4,18.8)])
    neck=U([(24.7,18)])[0]
    hood=rot(hood,neck,tilt)
    f.add(hood,'cloak',bevel=3,fold=(.35,.8,1),amb=.2,lift=.3)
    opening=rot(U([(27,12.4)]),neck,tilt)[0]
    f.add(ell(opening[0],opening[1],4.4,5.1),'cloak',flat=0)
    mask=rot(U([(27.6,12.6)]),neck,tilt)[0]
    f.add(ell(mask[0],mask[1],3.4,4.0),'dsteel',bevel=2,spec=.7,lift=.4)
    a,b=rot(U([(25.6,12),(30.8,11.6)]),neck,tilt)
    f.line(a,b,'#07060b');f.line((a[0]+1,a[1]+1),(b[0]-1,b[1]+1),'#14131f')
    gl=rot(U([(29.2,11.8)]),neck,tilt)[0];f.px(gl[0],gl[1],'#79b8b0')
    for q in rot(U([(27.6,15),(28.8,15),(30,14.8)]),neck,tilt): f.px(q[0],q[1],'#14131f')
    # ---- shield
    sc=shield_c
    if shield:
        el=ik(SL,(sc[0]-2,sc[1]+2),6.5,6.5,1)
        f.add(limb(SL,el,4.6,4),'steel',bevel=2,spec=.5)
        f.add(limb(el,(sc[0]-2,sc[1]+2),4,3.6),'steel',bevel=2,spec=.5)
    f.add(ell(sc[0],sc[1],6.4,7.6),'steel',bevel=1.6,spec=.6)
    f.add(ell(sc[0]+.2,sc[1],5.1,6.3),'wood',bevel=3,fold=(.25,1.6,0))
    f.add(ell(sc[0]+.3,sc[1],1.9,2.1),'steel',bevel=1.5,spec=1)
    for t in range(8):  # rivets
        a=t*math.pi/4;f.px(sc[0]+.2+math.cos(a)*5.6,sc[1]+math.sin(a)*6.9,'#bf8a31')
    for k2 in range(4):  # four-ray star around the boss
        a=math.pi/4+k2*math.pi/2
        for r in (2.9,3.9,4.7):f.px(sc[0]+.3+math.cos(a)*r*.82,sc[1]+math.sin(a)*r,'#e6bb55' if r<4.5 else '#8c5a22')
    # ---- sword arm (near side)
    SR=U([(32,23)])[0]
    el=ik(SR,hand,7,6.5,1 if hand[1]>SR[1] else -1)
    f.add(limb(SR,el,5,4.4),'steel',bevel=2,spec=.6)
    f.add(ell(el[0],el[1],2.4,2.2),'steel',bevel=1.5,spec=.8)
    f.add(limb(el,hand,4.4,4.2),'steel',bevel=2,spec=.6)
    a=math.radians(sang);ux,uy=math.cos(a),math.sin(a);px_,py_=-uy,ux
    hx_,hy_=hand
    f.add(limb((hx_-ux*3.5,hy_-uy*3.5),(hx_+ux*1.2,hy_+uy*1.2),2.2,2.2),'leather',flat=3)
    f.add(ell(hx_-ux*4,hy_-uy*4,1.4,1.4),'gold',bevel=1,spec=.8)
    f.add(limb((hx_+ux*1.6+px_*3.6,hy_+uy*1.6+py_*3.6),(hx_+ux*1.6-px_*3.6,hy_+uy*1.6-py_*3.6),1.8,1.8),'gold',bevel=1,spec=.9)
    tip=(hx_+ux*22,hy_+uy*22)
    blade=[(hx_+ux*2.4+px_*1.6,hy_+uy*2.4+py_*1.6),(tip[0]+px_*.6,tip[1]+py_*.6),(tip[0]+ux*1.4,tip[1]+uy*1.4),(tip[0]-px_*.6,tip[1]-py_*.6),(hx_+ux*2.4-px_*1.6,hy_+uy*2.4-py_*1.6)]
    f.add(blade,'steel',bevel=1,spec=1.2,lift=.6)
    f.line((hx_+ux*3+px_*.7,hy_+uy*3+py_*.7),(tip[0]+px_*.3-ux*2,tip[1]+py_*.3-uy*2),'#e9eff0')
    f.add(ell(hx_,hy_,2.6,2.4),'dsteel',bevel=1.6,spec=.5)
    return f

POSES={
 'idle0':dict(),
 'idle1':dict(ph=1),
 'idle2':dict(breath=1,ph=2,hand=(35,36)),
 'idle3':dict(breath=1,ph=3,hand=(35,36)),
 'dash':dict(lean=2,hand=(33,35),sang=150,legs=2,flare=1,dash=1),
 'swing':dict(lean=2,hand=(41,24),sang=-8,legs=1),
 'follow':dict(lean=1,hand=(38,33),sang=38,legs=1),
 'cast':dict(lean=-1,hand=(34,13),sang=-82,ph=1),
 'parry':dict(lean=1,shield=(35,18),hand=(29,35),sang=115,legs=1),
 'hurt':dict(lean=-2,tilt=-12,hand=(37,29),sang=18,shield=(10,30),legs=-1,flare=.5),
}
def frames(): return {k:knight(**v).render() for k,v in POSES.items()}
if __name__=='__main__':
    fr=frames();sheet([to_img(*fr[k]) for k in POSES],scale=5,out='/tmp/k.png')
