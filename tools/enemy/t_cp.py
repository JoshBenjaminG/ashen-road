import sys
from conscript import frame, ANCHOR
from view import grid
import rig
exec(open('cposes.py').read())
sel=sys.argv[1].split(',') if len(sys.argv)>1 else names
ims=[]
for k in sel:
    rig.WARN.clear();ims.append(frame(**P[k]));print(k,rig.WARN)
print(grid(ims,'/tmp/cp.png',scale=int(sys.argv[2]) if len(sys.argv)>2 else 4,labels=sel,cols=4,ground=ANCHOR[1]))
