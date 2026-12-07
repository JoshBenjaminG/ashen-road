from scene import *
from PIL import Image
bg=backdrop()
comp=bg.copy()
tiles=[tile('blue',11+i) for i in range(4)]+[tile('red',31+i) for i in range(4)]
for r in range(3):
    for c in range(6):
        t,gl=tiles[(c//3)*4+(c*7+r*3)%4]
        comp.alpha_composite(t,(X0+c*TW+1,Y0+r*TH))
        if gl: comp.alpha_composite(gl,(X0+c*TW+1,Y0+r*TH))
L,V=overlays()
br=brazier();fl=flames()
for bx in (30,450):
    comp.alpha_composite(br,(bx-11,150));comp.alpha_composite(fl[0].resize((16,26),Image.NEAREST),(bx-8,134))
import knight,revenant
from px import to_img
k=to_img(*knight.frames()['idle0']);rv=to_img(*revenant.frames()['idle0'])
comp.alpha_composite(k,(X0+1*TW+30-25,Y0+1*TH+19-57))
comp.alpha_composite(rv,(X0+4*TW+30-45,Y0+1*TH+19-84))
comp.alpha_composite(V)
comp.resize((VW*3,VH*3),Image.NEAREST).save('/tmp/scene.png')
f=flames();from px import sheet;sheet(f,scale=5,out='/tmp/fl.png')
