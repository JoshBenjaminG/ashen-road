import sys,pickle
from PIL import Image
from view import grid, ubox
EN=sys.argv[1]; names=sys.argv[2].split(','); sc=int(sys.argv[3]) if len(sys.argv)>3 else 6
F=pickle.load(open('/tmp/%s_frames.pkl'%EN,'rb'))
ims={k:Image.frombytes('RGBA',v[1],v[0]) for k,v in F.items()}
grid([ims[n] for n in names],'/tmp/zoom.png',scale=sc,labels=names,cols=len(names),box=ubox([ims[n] for n in names]))
