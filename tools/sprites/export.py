import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
import json, frames as k, eframes as e
from pal import PAL
from frames import grid,tostr
kg=grid(k.IDLE,34); H=len(kg)
k2=[['.']*34 for _ in range(H)]
for y in range(H):
    for x in range(34):
        src=y-1 if y<=18 else y
        if y<=18:
            if y>=1: k2[y][x]=kg[y-1][x] if kg[y-1][x]!='.' else '.'
        else: k2[y][x]=kg[y][x]
# keep row 18 from idle where shifted row empty (belt continuity)
K2=tostr(k2)
data={'pal':PAL,
 'knight':{'ax':11,'idle':k.IDLE,'idle2':K2,'attack':k.ATTACK,'parry':k.PARRY,'hurt':k.HURT},
 'rev':{'ax':18,'idle':e.IDLE,'idle2':e.IDLE2,'windup':e.WINDUP,'strike':e.STRIKE,'hurt':e.HURT,'broken':e.BROKEN}}
open(ROOT_+'/tools/sprites/sprites.js','w').write('const SPR='+json.dumps(data,separators=(',',':'))+';')
from render import render
render([k.IDLE,K2,e.STRIKE,e.BROKEN],out='/tmp/e3.png',scale=5)
print(len(open(ROOT_+'/tools/sprites/sprites.js').read()))
