import math
from px import Fig,ell,limb,to_img,sheet
S=22
def blade(f,a,b,w=2.6):
    f.add(limb(a,b,w,1.2),'steel',bevel=1,spec=1.2,lift=.6);f.line((a[0],a[1]-.6),(b[0]-1,b[1]),'#e9eff0')
def cleave():
    f=Fig(S,S);blade(f,(6,16),(18,4),3)
    f.add(limb((3.5,13.5),(8.5,18.5),2,2),'gold',bevel=1,spec=.9);f.add(limb((2,20),(5.5,16.5),2,2),'leather',flat=3)
    f.add(ell(1.6,20.4,1.3,1.3),'gold',bevel=1,spec=.8)
    return f
def sweep():
    f=Fig(S,S);pts=[(11+9*math.cos(a),11+9*math.sin(a)) for a in [ -1.9+i*.2 for i in range(20)]]
    inner=[(11+5.8*math.cos(a),11+6.6*math.sin(a)) for a in [-1.9+i*.2 for i in range(20)]][::-1]
    f.add(pts+inner,'gold',bevel=1.4,spec=.9,lift=.4)
    f.add(limb((3,19),(9,13),2.2,1.4),'steel',bevel=1,spec=1,lift=.5);f.add(limb((1.5,17.5),(4.5,20.5),1.6,1.6),'gold',flat=4)
    return f
def lunge():
    f=Fig(S,S);blade(f,(5,11),(21,11),2.8)
    f.add(limb((5,7),(5,15),2,2),'gold',bevel=1,spec=.9);f.add(limb((1,11),(4.5,11),2.2,2.2),'leather',flat=3)
    for y,x0,x1 in ((6,9,15),(16,8,13),(4,13,17)):f.line((x0,y),(x1,y),'#8c5a22')
    return f
def bolt():
    f=Fig(S,S)
    f.add([(2,14),(9,8.5),(13,10),(13,16),(9,17.5)],'ember',bevel=1.5,lift=-.8)
    f.add(ell(14,12.5,5.8,5.8),'ember',bevel=3,lift=.6,amb=.45)
    f.add(ell(15,11.5,2.6,2.6),'ember',flat=5)
    for p in ((4,9),(6,19),(2,17)):f.px(*p,'#ffa63a')
    return f
def pot():
    f=Fig(S,S)
    f.add(ell(11,14,7,6.4),'leather',bevel=3,spec=.3)
    f.add(limb((11,8.5),(11,5),5,4.4),'leather',bevel=1.5)
    f.add(limb((11,5.2),(11,3.6),3.4,3.4),'wood',flat=3)
    f.line((7,15),(15,15),'#2b1a17');f.line((12,3),(15,1.5),'#a07142')
    f.px(16,1,'#fff6d0');f.px(17,1,'#ffa63a');f.px(16,0,'#ec6418');f.px(15,0,'#ffd77a')
    return f
def mend():
    f=Fig(S,S)
    f.line((11,20),(11,7),'#5f3c28');f.line((12,20),(12,8),'#43291f')
    for (cx,cy,a) in ((7,9.5,-35),(16,8.5,35),(7.5,15.5,-30),(15.5,14.5,30),(11.5,3.8,90)):
        f.add(ell(cx,cy,3.2,1.6,a),'herb',bevel=1.3,spec=.4,lift=.4)
    for p in ((4,5),(18,4),(19,13),(3,15)):f.px(*p,'#e6bb55')
    return f
ICONS={'sword':cleave,'wide':sweep,'long':lunge,'cannon':bolt,'bomb':pot,'recover':mend}
if __name__=='__main__':
    sheet([to_img(*fn().render()) for fn in ICONS.values()],scale=8,out='/tmp/ic.png')
