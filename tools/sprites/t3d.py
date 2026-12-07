import time,numpy as np
from px3d import *
mat('steel','steel',spec=.9);mat('cloth','cloak');mat('ember','ember',emit=.8)
m=Model()
m.capsule((0,6,3),(0,20,3),3,2.5,'steel')        # near leg (+z toward camera)
m.capsule((0,6,-3),(0,20,-3),3,2.5,'cloth')      # far leg
m.ellipsoid((0,28,0),(5,8,6),'steel')
m.sphere((6,28,0),2,'ember')                     # on the FRONT (+x)
m.box((0,0,0),(5,1,5),'cloth')
t=time.time();R=render(m,40,44,(20,40));print('render',round(time.time()-t,2),'s')
col,a=finish(R);im=to_img(col,a)
from PIL import Image
big=Image.new('RGBA',(40,44),(52,48,62,255));big.alpha_composite(im);big.resize((320,352),Image.NEAREST).save('/tmp/t3d.png')
