"""3D signed-distance models rendered down to pixel art.

World units are final pixels. Character faces +x, up is +y, its right side is +z (toward camera).
The camera is orthographic, turned so the character's front angles toward the viewer (3/4 view)
and tilted down a little, like a Battle Network arena.  Each final pixel is supersampled SxS;
material is chosen by majority, light is averaged then quantised onto that material's ramp.
Outlines: selective outer outline + inner lines wherever a nearer surface overlaps a farther one."""
import math, numpy as np
from px import RAMPS, hx

def norm(v): return np.linalg.norm(v, axis=-1)
def unit(v): v=np.asarray(v,float); return v/np.linalg.norm(v)
def smin(a,b,k):
    if k<=0: return np.minimum(a,b)
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)

class Model:
    def __init__(s): s.prims=[]
    def _add(s,kind,mat,group,k,**kw): s.prims.append(dict(kind=kind,mat=mat,group=group,k=k,**kw))
    def sphere(s,c,r,mat,group=None,k=0): s._add('sphere',mat,group,k,c=np.array(c,float),r=r)
    def capsule(s,a,b,ra,rb,mat,group=None,k=0): s._add('capsule',mat,group,k,a=np.array(a,float),b=np.array(b,float),ra=ra,rb=rb)
    def ellipsoid(s,c,rad,mat,axes=None,group=None,k=0):
        s._add('ell',mat,group,k,c=np.array(c,float),rad=np.array(rad,float),R=np.eye(3) if axes is None else np.array(axes,float).T)
    def box(s,c,half,mat,axes=None,rnd=0,group=None,k=0):
        s._add('box',mat,group,k,c=np.array(c,float),half=np.array(half,float),R=np.eye(3) if axes is None else np.array(axes,float).T,rnd=rnd)
    def cyl(s,c,axis,r,h,mat,rnd=.3,group=None,k=0):
        y=unit(axis);t=unit(np.cross(y,[0.3,0.2,0.9]));x=np.cross(y,t)
        s._add('cyl',mat,group,k,c=np.array(c,float),R=np.array([x,y,t]).T,r=r,h=h,rnd=rnd)
    def blade(s,a,d,side,L,w0,w1,th,mat,group=None,k=0):
        d=unit(d);side=unit(np.array(side)-np.dot(side,d)*d);n=np.cross(d,side)
        s._add('blade',mat,group,k,a=np.array(a,float),d=d,side=side,n=n,L=L,w0=w0,w1=w1,th=th)
    def cut(s,prim_index,c,r):
        """carve a sphere out of an earlier primitive (hood opening etc.)"""
        s.prims[prim_index].setdefault('cuts',[]).append((np.array(c,float),r))

    def eval_prim(s,q,p):
        k=q['kind']
        if k=='sphere': d=norm(p-q['c'])-q['r']
        elif k=='capsule':
            a,b=q['a'],q['b'];pa=p-a;ba=b-a;h=np.clip((pa@ba)/max(1e-9,ba@ba),0,1)
            d=norm(pa-np.outer(h,ba))-(q['ra']+(q['rb']-q['ra'])*h)
        elif k=='ell':
            l=(p-q['c'])@q['R'];k0=norm(l/q['rad']);k1=norm(l/q['rad']**2);d=k0*(k0-1)/np.maximum(k1,1e-6)
        elif k=='box':
            l=np.abs((p-q['c'])@q['R'])-q['half'];d=norm(np.maximum(l,0))+np.minimum(l.max(-1),0)-q['rnd']
        elif k=='cyl':
            l=(p-q['c'])@q['R'];dx=np.hypot(l[:,0],l[:,2])-q['r'];dy=np.abs(l[:,1])-q['h']
            d=np.minimum(np.maximum(dx,dy),0)+np.hypot(np.maximum(dx,0),np.maximum(dy,0))-q['rnd']
        elif k=='blade':
            v=p-q['a'];u=v@q['d'];sd=v@q['side'];t=v@q['n']
            hw=q['w0']+(q['w1']-q['w0'])*np.clip(u/q['L'],0,1)
            l=np.stack([np.maximum(-u,u-q['L']),np.abs(sd)-hw,np.abs(t)-q['th']],-1)
            d=norm(np.maximum(l,0))+np.minimum(l.max(-1),0)
        for c,r in q.get('cuts',()):
            d=np.maximum(d,-(norm(p-c)-r))
        return d

    def eval(s,p):
        D=np.full(len(p),1e9);M=np.zeros(len(p),int);best=np.full(len(p),1e9)
        groups={}
        for i,q in enumerate(s.prims):
            d=s.eval_prim(q,p)
            g=q['group']
            if g is not None and g in groups:
                gd=groups[g];groups[g]=smin(gd,d,q['k'])
            elif g is not None: groups[g]=d
            sel=d<best;best=np.where(sel,d,best);M=np.where(sel,i,M)
            D=np.minimum(D,d)
        for g,gd in groups.items(): D=np.minimum(D,gd)
        return D,M

MATS={}  # name -> dict(ramp=..., spec=..., emit=None|level, rim=bool)
def mat(name,ramp,spec=0.,emit=None,amb=.18,rimc=None,warm=None,glow=0.):
    MATS[name]=dict(ramp=ramp,spec=spec,emit=emit,amb=amb,rimc=rimc,warm=warm,glow=glow)

def camera(yaw=24,pitch=13):
    a=math.radians(yaw);b=math.radians(pitch)
    Ry=np.array([[math.cos(-a),0,math.sin(-a)],[0,1,0],[-math.sin(-a),0,math.cos(-a)]])
    Rx=np.array([[1,0,0],[0,math.cos(b),-math.sin(b)],[0,math.sin(b),math.cos(b)]])
    return Rx@Ry   # world -> camera

SCALE=1.25
def render(model,W,H,anchor,S=3,yaw=24,pitch=13,light=(0.55,0.62,0.56),mirror=False,steps=72,scale=None):
    scale=SCALE if scale is None else scale
    """anchor = (ax, ay) pixel where world origin (between the feet) lands."""
    C=camera(yaw,pitch);Ci=C.T
    L=np.array(light,float);L=L/np.linalg.norm(L)
    if mirror: L[0]=-L[0]
    Lw=Ci@L;V=Ci@np.array([0,0,1.])
    ax,ay=anchor
    us=((np.arange(W*S)+.5)/S-ax)/scale;vs=(ay-(np.arange(H*S)+.5)/S)/scale
    U,Vv=np.meshgrid(us,vs);n=U.size
    oc=np.stack([U.ravel(),Vv.ravel(),np.full(n,120.)],-1);o=oc@C   # = Ci @ oc per row
    d=Ci@np.array([0,0,-1.])
    t=np.zeros(n);hit=np.zeros(n,bool);alive=np.ones(n,bool);mid=np.zeros(n,int)
    for _ in range(steps):
        idx=np.nonzero(alive)[0]
        if len(idx)==0: break
        p=o[idx]+np.outer(t[idx],d);D,M=model.eval(p)
        h=D<0.04;hit[idx[h]]=True;mid[idx[h]]=M[h];alive[idx[h]]=False
        t[idx]+=np.maximum(D*.9,0.02)
        far=t[idx]>260;alive[idx[far]]=False
    # normals + shading at hits
    hi=np.nonzero(hit)[0];P=o[hi]+np.outer(t[hi],d);e=.12
    Nn=np.zeros((len(hi),3))
    for k in range(3):
        dv=np.zeros(3);dv[k]=e
        Nn[:,k]=model.eval(P+dv)[0]-model.eval(P-dv)[0]
    Nn/=np.maximum(norm(Nn)[:,None],1e-6)
    val=np.zeros(n);matid=np.full(n,-1)
    pm=[model.prims[i]['mat'] for i in mid[hi]]
    names=sorted(MATS);nameidx={k:i for i,k in enumerate(names)}
    dif=np.clip(Nn@Lw,0,1);H_=unit(Lw+V);spec=np.clip(Nn@H_,0,1)**24
    fres=(1-np.clip(Nn@V,0,1))**2.2
    rimdir=Ci@np.array([1. if not mirror else -1.,.55,0]);rimdir/=np.linalg.norm(rimdir)
    rim=fres*np.clip(Nn@rimdir,0,1)
    emitters=[q for q in model.prims if MATS[q['mat']]['emit'] is not None and MATS[q['mat']]['glow']>0]
    gl=np.zeros(len(hi))
    for q in emitters:
        dd=model.eval_prim(q,P);gl=np.maximum(gl,np.clip(1-dd/MATS[q['mat']]['glow'],0,1))
    warmv=np.zeros(n);rimv=np.zeros(n);warmv[hi]=gl;rimv[hi]=rim
    for j,i in enumerate(hi):
        m=MATS[pm[j]];matid[i]=nameidx[pm[j]]
        if m['emit'] is not None: val[i]=m['emit'];continue
        v=m['amb']+(1-m['amb'])*dif[j]*.92+m['spec']*spec[j]+rim[j]*.55
        val[i]=v
    depth=np.full(n,1e9);depth[hi]=t[hi]
    # downsample
    val=val.reshape(H,S,W,S).transpose(0,2,1,3).reshape(H,W,S*S)
    mt=matid.reshape(H,S,W,S).transpose(0,2,1,3).reshape(H,W,S*S)
    dp=depth.reshape(H,S,W,S).transpose(0,2,1,3).reshape(H,W,S*S)
    wv=warmv.reshape(H,S,W,S).transpose(0,2,1,3).reshape(H,W,S*S)
    rv=rimv.reshape(H,S,W,S).transpose(0,2,1,3).reshape(H,W,S*S)
    out=np.zeros((H,W,3),np.uint8);alpha=np.zeros((H,W),bool);MI=np.full((H,W),-1);RI=np.zeros((H,W),int);DP=np.full((H,W),1e9)
    need=(S*S)//2
    for y in range(H):
        for x in range(W):
            m=mt[y,x];hm=m[m>=0]
            if len(hm)<need: continue
            vals,cnt=np.unique(hm,return_counts=True);mm=vals[cnt.argmax()];sel=m==mm
            mname=names[mm];M_=MATS[mname];ramp=RAMPS[M_['ramp']] if isinstance(M_['ramp'],str) else M_['ramp']
            v=val[y,x][sel].mean();i=int(np.clip(round(v*(len(ramp)-1)),0,len(ramp)-1))
            c=ramp[i]
            if M_['warm'] is not None and wv[y,x][sel].mean()>.18:
                wr=M_['warm'];c=wr[int(np.clip(round((v*.7+wv[y,x][sel].mean()*.5)*(len(wr)-1)),0,len(wr)-1))]
            elif M_['rimc'] and (rv[y,x][sel]>.3).mean()>=.5 and M_['emit'] is None: c=M_['rimc']
            out[y,x]=hx(c);alpha[y,x]=True;MI[y,x]=mm;RI[y,x]=i;DP[y,x]=dp[y,x][sel].mean()
    return dict(col=out,a=alpha,mi=MI,ri=RI,dp=DP,names=names)

def finish(R,inner=2.6,outline=True,mirror=False):
    col,a,MI,RI,DP,names=R['col'].copy(),R['a'].copy(),R['mi'],R['ri'],R['dp'],R['names']
    H,W=a.shape
    def ramp_of(mi):
        r=MATS[names[mi]]['ramp'];return RAMPS[r] if isinstance(r,str) else r
    # inner lines: a pixel whose neighbour is much nearer gets darkened (it sits behind an edge)
    for y in range(H):
        for x in range(W):
            if not a[y,x] or MATS[names[MI[y,x]]]['emit'] is not None: continue
            for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                xx,yy=x+dx,y+dy
                if 0<=xx<W and 0<=yy<H and a[yy,xx] and DP[y,x]-DP[yy,xx]>inner:
                    r=ramp_of(MI[y,x]);col[y,x]=hx(r[max(0,min(RI[y,x],len(r)-1)-2)] if RI[y,x]>1 else r[0]);break
    if outline:
        ring=np.zeros_like(a)
        for y in range(H):
            for x in range(W):
                if a[y,x]: continue
                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    xx,yy=x+dx,y+dy
                    if 0<=xx<W and 0<=yy<H and a[yy,xx]: ring[y,x]=True;break
        for y,x in zip(*np.nonzero(ring)):
            # lit side (toward the moon: up / screen-right) takes the neighbour's dark ramp colour
            lx=-1 if not mirror else 1
            lit=None
            for dx,dy in ((lx,0),(0,1),(lx,1)):
                xx,yy=x+dx,y+dy
                if 0<=xx<W and 0<=yy<H and a[yy,xx]: lit=MI[yy,xx];break
            if lit is not None and MATS[names[lit]]['emit'] is None: col[y,x]=hx(ramp_of(lit)[1])
            else: col[y,x]=hx('#07060b')
            a[y,x]=True
    return col,a

def to_img(col,a,flip=False):
    from PIL import Image
    im=Image.fromarray(np.dstack([col,(a*255).astype(np.uint8)]),'RGBA')
    return im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
