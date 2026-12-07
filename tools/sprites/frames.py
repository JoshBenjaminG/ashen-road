from player import IDLE as RAW
def grid(rows,w=None):
    w=w or max(len(r) for r in rows);return [list(r.ljust(w,'.')) for r in rows]
def tostr(g): return [''.join(r) for r in g]
def clear(g,x0,y0,x1,y1):
    for y in range(y0,y1+1):
        for x in range(x0,x1+1): g[y][x]='.'
def paste(g,rows,ox,oy):
    for y,r in enumerate(rows):
        for x,ch in enumerate(r):
            if ch!='.': g[oy+y][ox+x]=ch
W=34
base=grid(RAW[:18]+[
".kwwwk21122112k..k3k..",
"..kcck12222221k..k3k..",
"..kcck1kk22kk1k..k34k.",
"..kc.k12k.k21k....k34k",
"..k..k12k.k21k.....k3k",
".....k123k.k321k...kk.",
"......k12k.k21k.......",
"......k12k.k21k.......",
".....kllLk.kLllk......",
".....klLLLkkLLLLk.....",
"....kkLLLLkkLLLLLk....",
"....kkkkkkk.kkkkkk....",
],W)
IDLE=tostr(base)
# attack: remove low sword, thrust arm forward
a=grid(IDLE,W); clear(a,15,11,29,25)
paste(a,[
"kk22k.........",
"k2332kkk......",
"k233222kk.....",
".k2k1kkGk.....",
],13,11)
# re-add torso right edge pixels lost
paste(a,[
"k"],14,12)
paste(a,[
"kGk",
"GGG.kkkkkkkkk",
"kGk4444444443k",
"..k3333333333kk",
"...kkkkkkkkkk",
],19,11)
ATTACK=tostr(a)
# parry: shield raised in front of body, sword lowered back
p=grid(IDLE,W); clear(p,0,12,5,18)
paste(p,[
"kcck",
"kcck",
"kcck",
"kcck",
"kcck",
"kcck",
"kcck",
],1,12)
paste(p,[
"..kkkkk..",
".kwWWWwk.",
"kwWyyyWwk",
"kWyGGGyWk",
"kWyGEGyWk",
"kWyGGGyWk",
"kwWyyyWwk",
".kwWWWwk.",
"..kkkkk..",
],13,6)
PARRY=tostr(p)
# hurt: upper body knocked back 1px left, helm tilted (shift rows 0-10 left by 2)
h=grid(IDLE,W)
for y in range(0,18):
    s=1 if y>10 else 2
    h[y]=h[y][s:]+['.']*s
HURT=tostr(h)
