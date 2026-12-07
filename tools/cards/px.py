"""Tiny vector -> pixel-art renderer.
Parts are polygons/ellipses with a material. Each is rasterised at 1x, shaded from a bevel
height field (distance to edge) lit by moonlight from the upper right, quantised onto a
hue-shifted ramp, then the whole figure gets occlusion lines and selective outlines."""
import math, numpy as np
from scipy import ndimage

def hx(h): h=h.lstrip('#'); return tuple(int(h[i:i+2],16) for i in (0,2,4))
RAMPS={
 'steel':  ['#14131f','#25283b','#3b4257','#58627a','#7f8ca0','#b4bfca','#e9eff0'],
 'dsteel': ['#100f19','#1d1f2e','#2d3244','#434b60','#5d6880','#8792a6'],
 'cloak':  ['#0a1418','#11222a','#193239','#23454b','#30595b','#457370'],
 'leather':['#170e10','#2b1a17','#43291f','#5f3c28','#7e5434','#a07142'],
 'gold':   ['#2c1810','#5a3518','#8c5a22','#bf8a31','#e6bb55','#fbe7a0'],
 'wood':   ['#1c110d','#331f15','#4d301c','#6b4526','#8c5e34'],
 'iron':   ['#0d0a10','#18121c','#251c2b','#362a3e','#4c3d55','#6a5a72','#8f8092'],
 'bone':   ['#2a1f1a','#4f3d30','#7a6450','#a8927a','#d3c2a2','#f1e6cc'],
 'blood':  ['#14070b','#2a0c13','#45121b','#661c22','#8a2a2a','#ad4034'],
 'ember':  ['#5a160c','#a8320f','#ec6418','#ffa63a','#ffd77a','#fff6d0'],
 'skin':   ['#1d1112','#3a2420','#5c3a2e','#82543c'],
 'glow':   ['#3a5a5a','#79b8b0','#c8f2e6'],
 'herb':   ['#16220f','#2a4220','#46682e','#77a043','#b4d26a','#e6f0a0'],
 # added for the card/relic set (tools/cards)
 'teal':   ['#0b1416','#152529','#22383d','#345157','#5f858c','#8fb5b6','#c8f2e6'],
 'rust':   ['#170b07','#341a0f','#552c17','#7c4020','#a35a2b','#c98447'],
 'gravel': ['#120f14','#221c24','#342b36','#4a3f4c','#655868'],
 'sulfur': ['#3a2a08','#6b5011','#a3821c','#d9b83a','#f2e27a','#fffbd0'],
 'void':   ['#0a0710','#160f22','#251937','#3a2852','#57407a'],
 'flesh':  ['#1c0a0c','#3b1216','#661c22','#97302e','#c4513f','#e88a6a'],
}
OUT_DARK=hx('#07060b')
LIGHT=np.array([0.55,-0.62,0.56]); LIGHT/=np.linalg.norm(LIGHT)
BAYER=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16.0

def rot(pts,piv,deg):
    a=math.radians(deg);c,s=math.cos(a),math.sin(a);px,py=piv
    return [(px+(x-px)*c-(y-py)*s, py+(x-px)*s+(y-py)*c) for x,y in pts]
def move(pts,dx,dy): return [(x+dx,y+dy) for x,y in pts]
def ell(cx,cy,rx,ry,deg=0,n=28):
    p=[(cx+rx*math.cos(t*2*math.pi/n), cy+ry*math.sin(t*2*math.pi/n)) for t in range(n)]
    return rot(p,(cx,cy),deg) if deg else p
def limb(a,b,wa,wb):
    """tapered quad from point a (width wa) to b (width wb)"""
    (x1,y1),(x2,y2)=a,b;dx,dy=x2-x1,y2-y1;L=math.hypot(dx,dy) or 1;nx,ny=-dy/L,dx/L
    return [(x1+nx*wa/2,y1+ny*wa/2),(x2+nx*wb/2,y2+ny*wb/2),(x2-nx*wb/2,y2-ny*wb/2),(x1-nx*wa/2,y1-ny*wa/2)]

def raster(pts,W,H):
    ys,xs=np.mgrid[0:H,0:W];X=xs+.5;Y=ys+.5;inside=np.zeros((H,W),bool)
    n=len(pts)
    for i in range(n):
        x1,y1=pts[i];x2,y2=pts[(i+1)%n]
        if y1==y2: continue
        cond=((y1>Y)!=(y2>Y))
        xint=(x2-x1)*(Y-y1)/(y2-y1)+x1
        inside^=cond&(X<xint)
    return inside

class Fig:
    def __init__(s,W,H,off=(0,0)): s.W,s.H=W,H; s.shapes=[]; s.decals=[]; s.off=off
    def add(s,pts,mat,bevel=3,spec=0.0,fold=None,dither=False,flat=None,z=None,amb=.22,lift=0):
        pts=move(pts,*s.off)
        s.shapes.append(dict(pts=pts,mat=mat,bevel=bevel,spec=spec,fold=fold,dither=dither,flat=flat,z=len(s.shapes) if z is None else z,amb=amb,lift=lift))
    def px(s,x,y,col): s.decals.append(('p',int(round(x+s.off[0])),int(round(y+s.off[1])),col))
    def line(s,a,b,col):
        (x0,y0),(x1,y1)=[(int(round(p[0]+s.off[0])),int(round(p[1]+s.off[1]))) for p in (a,b)]
        dx,dy=abs(x1-x0),-abs(y1-y0);sx=1 if x0<x1 else -1;sy=1 if y0<y1 else -1;e=dx+dy
        while True:
            s.decals.append(('p',x0,y0,col))
            if x0==x1 and y0==y1: break
            e2=2*e
            if e2>=dy: e+=dy;x0+=sx
            if e2<=dx: e+=dx;y0+=sy
    def render(s,outline=True):
        W,H=s.W,s.H
        col=np.zeros((H,W,3),np.uint8);alpha=np.zeros((H,W),bool)
        sid=np.full((H,W),-1);mat=np.full((H,W),'',object);idx=np.zeros((H,W),int)
        for k,sh in enumerate(sorted(s.shapes,key=lambda q:q['z'])):
            M=raster(sh['pts'],W,H)
            if not M.any(): continue
            ramp=RAMPS[sh['mat']];n=len(ramp)
            if sh['flat'] is not None:
                I=np.full((H,W),sh['flat'])
            else:
                d=ndimage.distance_transform_edt(M)
                R=max(.6,sh['bevel']);t=np.clip(d/R,0,1);h=np.sqrt(1-(1-t)**2)*R
                if sh['fold']:
                    amp,freq,ph=sh['fold'];ys,xs=np.mgrid[0:H,0:W]
                    h=h+amp*np.sin(xs*freq+ph+ys*.08)
                gy,gx=np.gradient(h)
                N=np.dstack([-gx,-gy,np.ones_like(h)]);N/=np.linalg.norm(N,axis=2,keepdims=True)
                dif=np.clip(N@LIGHT,0,1)
                v=sh['amb']+(1-sh['amb'])*dif
                if sh['spec']:
                    Hv=LIGHT+np.array([0,0,1.]);Hv/=np.linalg.norm(Hv)
                    v=v+sh['spec']*np.clip(N@Hv,0,1)**18
                f=np.clip(v,0,1)*(n-1)+sh['lift']
                if sh['dither']:
                    ys,xs=np.mgrid[0:H,0:W];I=np.floor(f+BAYER[ys%4,xs%4]-.5+.5).astype(int)
                else: I=np.round(f).astype(int)
                I=np.clip(I,0,n-1)
            # contact shadow: darken pixels of earlier shapes right next to this new one, on its shadow side
            if outline:
                edge=ndimage.binary_dilation(M,structure=np.ones((3,3)))&~M&(sid>=0)
                for (y,x) in zip(*np.nonzero(edge)):
                    r=RAMPS[mat[y,x]];idx[y,x]=max(0,idx[y,x]-2);col[y,x]=hx(r[idx[y,x]])
            ys,xs=np.nonzero(M)
            for y,x in zip(ys,xs):
                i=int(I[y,x]);col[y,x]=hx(ramp[i]);idx[y,x]=i;mat[y,x]=sh['mat'];sid[y,x]=k
            alpha|=M
        for d in s.decals:
            _,x,y,c=d
            if 0<=x<W and 0<=y<H: col[y,x]=hx(c);alpha[y,x]=True
        if outline:
            ring=ndimage.binary_dilation(alpha)&~alpha
            for y,x in zip(*np.nonzero(ring)):
                # selective outline: the side facing the moon takes the neighbour's darkest ramp colour
                lit=None
                for dx,dy in ((-1,0),(0,1),(-1,1)):
                    xx,yy=x+dx,y+dy
                    if 0<=xx<W and 0<=yy<H and alpha[yy,xx] and mat[yy,xx]: lit=mat[yy,xx];break
                col[y,x]=hx(RAMPS[lit][1]) if lit else OUT_DARK;alpha[y,x]=True
        return col,alpha

def to_img(col,alpha):
    from PIL import Image
    a=np.dstack([col,(alpha*255).astype(np.uint8)]);return Image.fromarray(a,'RGBA')
def sheet(frames,scale=6,bg=(52,48,62),gap=4,out='/tmp/sheet.png'):
    from PIL import Image
    W=sum(f.width for f in frames)+gap*(len(frames)+1);H=max(f.height for f in frames)+gap*2
    im=Image.new('RGBA',(W,H),bg+(255,));x=gap
    for f in frames: im.alpha_composite(f,(x,gap+H-2*gap-f.height));x+=f.width+gap
    im.resize((W*scale,H*scale),Image.NEAREST).save(out)
