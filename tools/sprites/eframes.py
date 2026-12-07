import enemy
from frames import grid,tostr,clear,paste
src=[r.replace('c','r').replace('C','R').replace('D','R') for r in enemy.IDLE]
W=32
base=grid(src,W)
H=len(base)
def weapon_layer(g):
    return [[g[y][x] if x<=6 else '.' for x in range(W)] for y in range(H)]
def body_layer(g):
    return [[g[y][x] if (x>7 if 5<=y<=12 else x>6) else '.' for x in range(W)] for y in range(H)]
def combine(*ls):
    out=[['.']*W for _ in range(H)]
    for l in ls:
        for y in range(H):
            for x in range(W):
                if l[y][x]!='.': out[y][x]=l[y][x]
    return out
def shift(l,dx,dy):
    out=[['.']*W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            ch=l[y][x]
            if ch!='.' and 0<=y+dy<H and 0<=x+dx<W: out[y+dy][x+dx]=ch
    return out
IDLE=tostr(base)
# breathing: upper body (rows<24) down 1
b2=body_layer(base);b2u=[[b2[y][x] if y<24 else '.' for x in range(W)] for y in range(H)];b2l=[[b2[y][x] if y>=24 else '.' for x in range(W)] for y in range(H)]
IDLE2=tostr(combine(weapon_layer(base),shift(b2l,0,0),shift(b2u,0,1)))
# windup: weapon raised 5, eyes bright
wu=combine(shift(weapon_layer(base),1,-5),body_layer(base))
for y in range(H):
    for x in range(W):
        if wu[y][x]=='e': wu[y][x]='E'
WINDUP=tostr(wu)
# strike: mace swung forward low
st=body_layer(base)
head=[r[0:8] for r in src[5:12]]
paste(st,["kkkkk","kWWWWk","kyWWWk","kkkkk"],4,18)
paste(st,head,0,15)
STRIKE=tostr(st)
# hurt: knocked back right
HURT=tostr(combine(shift(weapon_layer(base),2,0),shift(body_layer(base),2,0)))
# broken: kneel, eyes dim, weapon planted
bl=body_layer(base)
up=[[bl[y][x] if y<27 else '.' for x in range(W)] for y in range(H)]
feet=[[bl[y][x] if y>=34 else '.' for x in range(W)] for y in range(H)]
kn=combine(shift(weapon_layer(base),0,0),feet,shift(up,1,6))
for y in range(H):
    for x in range(W):
        if kn[y][x]=='e': kn[y][x]='R'
BROKEN=tostr(kn)
