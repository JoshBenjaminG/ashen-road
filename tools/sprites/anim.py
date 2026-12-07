"""Keyframe animation helpers: ease between pose dicts, render frames, write GIF + strip previews."""
import numpy as np
from PIL import Image

def lerp_pose(a,b,t):
    out={}
    for k in set(a)|set(b):
        va,vb=a.get(k),b.get(k)
        if va is None: out[k]=vb;continue
        if vb is None: out[k]=va;continue
        if isinstance(va,(tuple,list,np.ndarray)):
            out[k]=tuple(np.array(va,float)*(1-t)+np.array(vb,float)*t)
        else: out[k]=va*(1-t)+vb*t
    return out
def ease(t,kind='io'):
    if kind=='lin': return t
    if kind=='out': return 1-(1-t)**2
    if kind=='in': return t*t
    return t*t*(3-2*t)

def preview(frames,durs,path,scale=6,bg=(44,40,54)):
    """frames: list of RGBA images (same size); durs: ms per frame"""
    w,h=frames[0].size
    big=[]
    for f in frames:
        c=Image.new('RGBA',(w,h),bg+(255,));c.alpha_composite(f)
        # ground line under the feet for reference
        big.append(c.resize((w*scale,h*scale),Image.NEAREST).convert('P',palette=Image.ADAPTIVE,colors=255))
    big[0].save(path,save_all=True,append_images=big[1:],duration=durs,loop=0,disposal=2)

def strip(frames,path,scale=5,bg=(44,40,54),labels=None):
    w,h=frames[0].size;S=Image.new('RGBA',(w*len(frames)+2*(len(frames)-1),h),bg+(255,))
    for i,f in enumerate(frames):S.alpha_composite(f,(i*(w+2),0))
    S=S.resize((S.width*scale,S.height*scale),Image.NEAREST)
    if labels:
        from PIL import ImageDraw
        d=ImageDraw.Draw(S)
        for i,l in enumerate(labels): d.text((i*(w+2)*scale+6,4),l,fill=(230,220,200,255))
    S.save(path)
