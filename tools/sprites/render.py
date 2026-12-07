import sys
from PIL import Image
from pal import PAL
def hexrgb(h): h=h.lstrip('#');return tuple(int(h[i:i+2],16) for i in (0,2,4))+(255,)
def render(frames,scale=8,out='prev.png',gap=4):
    W=sum(len(f[0]) for f in frames)+gap*(len(frames)-1);H=max(len(f) for f in frames)
    img=Image.new('RGBA',(W,H),(60,64,80,255));x=0
    for f in frames:
        for i,row in enumerate(f):
            assert len(row)==len(f[0]),(i,len(row),row)
        oy=H-len(f)
        for y,row in enumerate(f):
            for xx,ch in enumerate(row):
                if ch!='.' : img.putpixel((x+xx,oy+y),hexrgb(PAL[ch]))
        x+=len(f[0])+gap
    img.resize((W*scale,H*scale),Image.NEAREST).save(out)
