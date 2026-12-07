"""Backdrop, tiles, fire frames and light overlays for the 480x270 arena."""
import math, numpy as np
from scipy import ndimage
from PIL import Image
from px import hx, BAYER
VW,VH=480,270
X0,Y0,TW,TH,FACE=60,137,60,33,25

def rng(seed): return np.random.default_rng(seed)
def vnoise(w,h,cell,seed):
    r=rng(seed);g=r.random((h//cell+3,w//cell+3))
    z=ndimage.zoom(g,cell,order=3);return z[:h,:w]
def dith(xs,ys,t): return t>BAYER[ys%4,xs%4]+1/32
class Canvas:
    def __init__(s,w,h,bg=None):
        s.w,s.h=w,h;s.c=np.zeros((h,w,3),np.uint8);s.a=np.zeros((h,w),bool)
        if bg: s.c[:]=hx(bg);s.a[:]=True
    def put(s,mask,col):
        s.c[mask]=hx(col);s.a[mask]=True
    def poly(s,pts,col):
        from px import raster;s.put(raster(pts,s.w,s.h),col)
    def rect(s,x,y,w,h,col):
        m=np.zeros((s.h,s.w),bool);m[max(0,y):max(0,y+h),max(0,x):max(0,x+w)]=True;s.put(m,col)
    def img(s):
        return Image.fromarray(np.dstack([s.c,(s.a*255).astype(np.uint8)]),'RGBA')

def backdrop():
    C=Canvas(VW,VH);ys,xs=np.mgrid[0:VH,0:VW]
    sky=['#07060c','#0c0a14','#120e1d','#1a1426','#241a2e','#30202f','#40262f','#55302b','#6e3e29']
    t=np.clip(ys/128,0,1)*(len(sky)-1);i=np.floor(t).astype(int);f=t-i
    I=np.clip(i+dith(xs,ys,f),0,len(sky)-1)
    for k,c in enumerate(sky): C.put(I==k,c)
    r=rng(3)
    for _ in range(140):
        x,y=r.integers(0,VW),r.integers(0,92);C.rect(int(x),int(y),1,1,'#d8cfc0' if r.random()<.15 else ('#7a7088' if r.random()<.5 else '#4a4258'))
    mx,my,mr=374,54,21;d=np.hypot(xs-mx,ys-my)
    n=vnoise(VW,VH,10,5)
    for yc,th,col in ((48,5,'#241c2c'),(63,4,'#1c1624'),(34,3,'#2a2131')):
        band=(np.abs(ys-yc-np.sin(xs*.03)*3)<th)&(n>.45)&dith(xs,ys,np.clip((n-.45)*3,0,1));C.put(band&(xs>250)&(np.hypot(xs-374,ys-54)>=21),col)
    # moon with halo and drifting cloud bands
    mx,my,mr=374,54,21;d=np.hypot(xs-mx,ys-my)
    C.put((d<36)&(d>=mr)&dith(xs,ys,np.clip((36-d)/15,0,1)*.3),'#251e30')
    C.put((d<25)&(d>=mr)&dith(xs,ys,np.clip((25-d)/4,0,1)*.45),'#3d3446')
    moon=d<mr;C.put(moon,'#e4dccb')
    sh=moon&(((xs-mx)*-.55+(ys-my)*.75)/mr>.38);C.put(sh,'#b9af9c')
    C.put(moon&(((xs-mx)*-.55+(ys-my)*.75)/mr>.7),'#8f8678')
    for cx,cy,cr in ((-7,-6,4),(5,3,5),(9,-9,2.5),(-4,9,3),(-11,3,2)):
        dd=np.hypot(xs-mx-cx,ys-my-cy);C.put(moon&(dd<cr),'#c8bea9');C.put(moon&(dd<cr)&(dd>cr-1.2)&((ys-my-cy)<0),'#a59b88')
    # god rays fanning down-left from the moon
    ang=np.arctan2(ys-my,xs-mx)
    for a0 in (2.25,2.42,2.62):
        ray=(np.abs(ang-a0)<.035)&(ys>my+mr)&(ys<150)&dith(xs,ys,np.clip(.22-(ys-my)/900,0,.25));C.put(ray,'#3a3048')
    # far cliffs
    hgt=104+8*np.sin(xs*.021)+5*np.sin(xs*.067+1)+3*vnoise(VW,1,6,9)[0]*4
    C.put(ys>hgt,'#1a1522');C.put((ys>hgt-1)&(ys<hgt+1)&(xs>200),'#2b2335')
    # cathedral: buttressed nave, twin spires, glowing rose window
    cat='#120e18';rim='#2a2134'
    C.rect(78,74,112,60,cat)
    for x in (70,92,118,150,176,192):C.poly([(x,134),(x+5,134),(x+5,86),(x+2,80),(x,86)],cat)
    for sx,top in ((96,26),(158,38)):
        C.rect(sx,top+26,16,60,cat);C.poly([(sx-1,top+27),(sx+8,top),(sx+17,top+27)],cat)
        C.rect(sx+7,top-6,2,7,cat);C.rect(sx+5,top-4,6,1,cat)
        for k in range(3):C.rect(sx+3+k*4,top+32,1,6,'#5a2414');C.rect(sx+3+k*4,top+33,1,3,'#c2501c')
        C.rect(sx+15,top+26,1,60,rim)
    C.poly([(76,76),(134,52),(192,76)],cat);C.rect(189,74,1,60,rim)
    rx,ry,rr=134,88,10;dd=np.hypot(xs-rx,ys-ry)
    C.put(dd<rr+1.5,'#2a1410');C.put(dd<rr,'#c2501c');C.put(dd<rr-3,'#ff9a3c');C.put(dd<3,'#ffd77a')
    a2=np.arctan2(ys-ry,xs-rx);C.put((dd<rr)&(dd>2)&(np.abs(((a2*8/np.pi)%2)-1)<.22),'#3a1a12')
    C.put((dd<rr)&(np.abs(dd-6.5)<.6),'#3a1a12')
    for x in (86,104,164,180):
        C.rect(x,102,3,12,'#3a1a12');C.rect(x+1,103,1,10,'#ff9a3c' if x in (104,164) else '#c2501c')
    # glow spill below the rose window
    C.put((np.hypot(xs-rx,(ys-ry)*1.4)<26)&(np.hypot(xs-rx,(ys-ry)*1.4)>=rr+2)&dith(xs,ys,.18)&C.a&(ys>ry),'#3a1f22')
    # ruined colonnade on the right
    col='#0f0c14';crim='#262030'
    C.rect(214,112,266,24,col)
    for k,x in enumerate(range(222,480,34)):
        top=78+(k*13)%22
        C.rect(x,top,9,58,col);C.rect(x-2,top,13,3,col);C.rect(x+8,top+3,1,55,crim)
        if k%2==0 and x+43<480:
            ax=x+21;C.put((np.hypot(xs-ax,(ys-top-8)*1.2)<17)&(np.hypot(xs-ax,(ys-top-8)*1.2)>13)&(ys<top+9),col)
        C.poly([(x-1,top),(x+3,top-5),(x+6,top-2),(x+10,top)],col)
    # graves
    for k,x in enumerate(range(16,470,23)):
        if 60<x<200: continue
        h=6+(k*5)%6;y=134-h
        if k%3==0: C.rect(x+2,y-4,2,h+4,'#0c0a10');C.rect(x,y-1,6,2,'#0c0a10')
        else: C.rect(x,y,6,h,'#0c0a10');C.rect(x+1,y-1,4,1,'#0c0a10')
    # dead tree, left foreground
    tree='#08070b'
    def branch(x,y,a,l,w,dpt):
        if dpt==0 or l<3: return
        x2,y2=x+math.cos(a)*l,y+math.sin(a)*l
        from px import limb;C.poly(limb((x,y),(x2,y2),w,max(1,w*.6)),tree)
        r2=rng(int(x*7+y*13))
        for s in (-1,1):branch(x2,y2,a+s*(.35+r2.random()*.45),l*.72,max(1,w*.62),dpt-1)
    branch(14,140,-1.45,34,7,6)
    # floor
    fl=vnoise(VW,VH,5,12)
    C.put(ys>=134,'#110e15');C.put((ys>=134)&(fl>.55),'#16121b');C.put((ys>=134)&(fl>.72),'#1b1621')
    C.put((ys>=134)&((ys-134)%9==0),'#0b090f')
    off=((ys-134)//9)%2*11;C.put((ys>=134)&((xs+off)%22==0),'#0b090f')
    # plinth shadow under the board
    C.rect(X0-6,Y0-4,TW*6+12,TH*3+12,'#0a080d')
    return C.img()

TP={'blue':dict(base=['#1e232e','#283040','#333c4e','#3f4a5e','#4e5a70','#66738a'],lip=['#121520','#191d29','#20252f'],moss=['#1f3a34','#2f5248','#3f6a58'],crack='#121520'),
    'red':dict(base=['#231316','#30191b','#3e2122','#4d2a29','#5e3632','#764840'],lip=['#160b0d','#1e1012','#271517'],moss=['#3a1a12','#5a2414','#8a3416'],crack='#140a0b')}
def tile(side,seed):
    P=TP[side];w,h=TW-2,TH;C=Canvas(w,h);ys,xs=np.mgrid[0:h,0:w];r=rng(seed)
    face=ys<FACE
    n=vnoise(w,h,4,seed)*.6+vnoise(w,h,2,seed+1)*.4
    lvl=2+(n>.55)+(n>.72)-(n<.3)
    # bevel: moonlight from upper right
    lvl=lvl+((ys==0)|(xs==w-1))*2+((ys==1)|(xs==w-2))*1-((xs==0)|(ys==FACE-1))*2-((xs==1)|(ys==FACE-2))*1
    lvl=np.clip(lvl,0,5)
    for k,c in enumerate(P['base']):C.put(face&(lvl==k),c)
    # slab seam (two stones per tile, alternating)
    sx=int(18+r.integers(0,22))
    C.put(face&(xs==sx)&(ys>1)&(ys<FACE-1),P['crack']);C.put(face&(xs==sx+1)&(ys>1)&(ys<FACE-1),P['base'][4])
    # cracks: random walks with a lit lower lip
    cm=np.zeros((h,w),bool)
    for _ in range(2+r.integers(0,2)):
        x,y=r.integers(3,w-3),r.integers(2,8)
        for _ in range(r.integers(6,14)):
            if 0<=y<FACE-1 and 0<=x<w: cm[y,x]=True
            x+=r.integers(-1,2);y+=1 if r.random()<.75 else 0
    C.put(cm,P['crack']);lip=np.roll(cm,1,0)&~cm&face;C.put(lip,P['base'][3])
    # moss (blue side) / embers waiting in the cracks (red side, glow drawn separately)
    gm=ndimage.binary_dilation(cm)&~cm&face&(vnoise(w,h,3,seed+5)>.5)
    edge=face&((ys>=FACE-3)|(xs<=2))&(vnoise(w,h,3,seed+7)>.62)
    if side=='blue':C.put(gm|edge,P['moss'][1]);C.put((gm|edge)&(vnoise(w,h,2,seed+9)>.6),P['moss'][2])
    else:C.put(edge,P['moss'][0])
    # chips on the edge
    for _ in range(4):
        x=int(r.integers(2,w-2));C.put((ys==0)&(xs==x),P['base'][1])
    # front lip
    lipm=ys>=FACE
    C.put(lipm,P['lip'][1]);C.put(lipm&(ys==FACE),P['lip'][2]);C.put(lipm&(ys>=h-2),P['lip'][0])
    for x in range(int(r.integers(4,12)),w,int(r.integers(12,17))):C.put(lipm&(xs==x),P['lip'][0])
    glow=None
    if side=='red':
        g=Canvas(w,h);g.put(cm,'#ec6418');g.put(cm&(vnoise(w,h,2,seed+3)>.55),'#ffa63a');glow=g.img()
    return C.img(),glow

def flames(n=8,w=24,h=40,seed=1):
    """looping flame: three wobbling tongues, quantised white core -> dark red edge"""
    out=[];ys,xs=np.mgrid[0:h,0:w];yn=1-(ys+.5)/h   # 0 at the base, 1 at the top
    tongues=[(0,1.0,1.0,0),(-4.5,.72,.7,2.1),(4.5,.8,.75,4.2)]
    for k in range(n):
        t=k/n*2*math.pi;I=np.zeros((h,w))
        for ox,ht,wd,ph in tongues:
            hh=ht*(.9+.1*math.sin(t*2+ph));v=yn/hh
            cx=w/2+ox*(1-v)+np.sin(ys*.22-t*2+ph)*2.6*v
            half=w*.34*wd*np.clip(1-v,0,1)**.75*(1+.18*np.sin(ys*.5-t*3+ph))
            I=np.maximum(I,np.clip(1-np.abs(xs+.5-cx)/np.maximum(half,.01),0,1)*np.clip(1-v,0,1)**.35*(v<1))
        I=np.where(I>0,I+(BAYER[ys%4,xs%4]-.5)*.12,0)
        C=Canvas(w,h)
        for thr,col in ((.05,'#5a160c'),(.18,'#a8320f'),(.36,'#ec6418'),(.58,'#ffa63a'),(.78,'#ffd77a'),(.92,'#fff6d0')):C.put(I>thr,col)
        r=rng(k+seed)
        for _ in range(3):
            x,y=int(r.integers(4,w-4)),int(r.integers(0,h//3));C.put((xs==x)&(ys==y),'#ec6418')
        out.append(C.img())
    return out

def overlays():
    """warm brazier light pools and a dithered vignette, drawn over the scene"""
    ys,xs=np.mgrid[0:VH,0:VW]
    L=Canvas(VW,VH)
    for bx,by in ((30,160),(450,160)):
        d=np.hypot(xs-bx,(ys-by)*1.35)
        L.put((d<70)&dith(xs,ys,np.clip((70-d)/70,0,1)*.38),'#ff8a3a')
    V=Canvas(VW,VH);d=np.hypot((xs-VW/2)/(VW/2),(ys-VH/2)/(VH/2))
    V.put(dith(xs,ys,np.clip((d-.9)*1.1,0,.6)),'#050408')
    return L.img(),V.img()

def brazier():
    from px import Fig,ell,limb
    f=Fig(22,30)
    f.add([(4,8),(18,8),(16,13),(6,13)],'iron',bevel=2,spec=.9)
    f.add(limb((11,12),(11,26),3,3),'iron',bevel=1.2,spec=.6)
    f.add([(5,25),(17,25),(19,29),(3,29)],'iron',bevel=1.5,spec=.6)
    f.add(limb((7,13),(4,27),1.6,1.6),'iron',bevel=1,spec=.5);f.add(limb((15,13),(18,27),1.6,1.6),'iron',bevel=1,spec=.5)
    f.add(ell(11,8.4,6.5,1.4),'ember',flat=2)
    from px import to_img;return to_img(*f.render())
