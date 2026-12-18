from PIL import Image, ImageDraw, ImageFilter, ImageFont
from math import *
import json, os, zipfile
from pathlib import Path
out=Path('outputs');out.mkdir(exist_ok=True); root=Path('work/panel-knight'); root.mkdir(exist_ok=True,parents=True)
(root/'assets').mkdir(exist_ok=True)
pal=dict(zip('oksmbhwgyurRpftc', ['#110f26','#251e43','#353766','#516494','#889ed0','#c2dcf5','#fffbe5','#ab572b','#f7af3e','#ffe990','#681331','#bd1837','#fa393c','#ff8662','#55cdec','#a2ffff']))
def add(a,b):return a[0]+b[0],a[1]+b[1]
def rot(p,a):
 x,y=p; a=radians(a);return (x*cos(a)-y*sin(a),x*sin(a)+y*cos(a))
def polar(l,a):return rot((l,0),a)
def at(p):
 return round(p[0])+80,round(p[1])+76
def local(origin,a=0,shade=False):
 def fn(c,*pts,line=0):
  ps=[at(add(origin,rot((x,y),a))) for x,y in zip(pts[::2],pts[1::2])]
  col=pal[{'w':'h','h':'b','b':'m','m':'s','s':'k','y':'g','u':'y'}.get(c,c) if shade else c]
  if line:d.line(ps,col,line)
  else:d.polygon(ps,col)
 return fn
def link(a,b,w,col='k'):
 d.line([at(a),at(b)],pal[col],w)
 for q in a,b:
  x,y=at(q);r=(w-1)//2;d.ellipse((x-r,y-r,x+r,y+r),pal[col])
def bone(a,b,far=False):
 link(a,b,7,'k');link(a,b,4,'s' if not far else 'k')
def axis(a,b):return degrees(atan2(b[1]-a[1],b[0]-a[0]))
def leg(hip,knee,ank,far=False,angle=0):
 bone(hip,knee,far);bone(knee,ank,far)
 f=local(ank,axis(ank,knee)+90,far)
 f('s',-4,-9,3,-9,2,0,-4,1);f('m',-4,-9,1,-9,-2,0,-4,0)
 f('b',-4,-7,-2,-7,-4,-1);f('h',-4,-7,-4,-4,-3,-7)
 f=local(knee,angle,far)
 f('s',-4,0,-1,-3,3,-2,3,1,-2,3);f('b',-4,0,-1,-3,2,-2,-2,1);f('h',-4,0,-1,-3,-2,0)
 f=local(ank,angle,far)
 f('k',-8,3,-4,0,2,-1,4,3,4,4,-8,4)
 f('m',-8,3,-3,0,2,0,3,2,0,3)
 f('b',-8,3,-4,0,-1,0,-4,2);f('h',-7,2,-4,0,-5,2)
 f('g',-4,-1,2,-2,3,0,-3,1);f('y',-4,-1,1,-2,-2,0)
def head(o,a,wave,down=False):
 f=local(o,0 if down else a)
 b=wave
 if not down:
  f('r',0,-6,3,-11,8,-12,16,-8+b,21,-9+b,17,-5+b,22,-3+b,15,-3+b,10,-6,6,-7,3,-5)
  f('R',1,-7,4,-11,8,-12,15,-8+b,20,-9+b,16,-6+b,8,-9,4,-8)
  f('p',2,-8,5,-11,8,-11,15,-8+b,8,-10,5,-10)
  f('f',4,-10,7,-11,5,-10)
  f('p',11,-7,17,-5+b,20,-4+b,16,-4+b)
 else:
  f('R',0,-4,5,-9,12,-9,18,-4,23,-6,19,-1,13,-1,6,-5)
 if down: f('p',3,-7,9,-9,15,-6,9,-7);f=local(o,a)
 f('g',-1,-5,0,-8,3,-7,3,-4);f('u',0,-7,1,-7,1,-6)
 f('s',-8,-1,-4,-6,1,-6,6,-2,6,3,2,6,-4,6)
 f('m',-8,-1,-4,-6,0,-6,4,-3,1,0)
 f('b',-9,0,-4,-6,0,-6,2,-4,-3,-2)
 f('h',-9,0,-4,-6,-1,-6,-4,-4,-6,-1)
 f('w',-6,-4,-4,-6,-3,-6,line=1)
 f('o',-9,0,-2,-1,2,-2,1,2,-6,4,-7,1)
 f('R',-7,1,-2,0,-4,2,-6,2);f('y',-6,1,-3,1,line=1);f('w',-4,1,-4,1,line=1)
 f('m',-7,3,-1,1,0,4,-4,7);f('b',-7,3,-2,2,-5,6);f('h',-7,3,-6,3,-5,5)
 f('k',-3,3,-3,4,line=1);f('g',1,-1,3,-2,4,0,2,1);f('u',2,-1,3,-1,2,0)
def armor(hip,a,wave,down):
 f=local(hip,a)
 f('k',-6,-15,4,-16,8,-11,3,0,-5,0,-8,-9)
 f('s',-7,-12,4,-14,5,-7,0,-3,-5,-4)
 f('m',-7,-12,3,-12,4,-9,-4,-5)
 f('b',-7,-12,-3,-10,2,-12,-4,-7)
 f('h',-7,-12,-5,-11,-4,-8)
 f('g',-7,-14,-3,-12,4,-15,4,-13,-3,-10,-7,-12)
 f('u',-6,-13,-3,-11,2,-13,line=1)
 f('s',-6,-3,4,-3,9,3,5,5,-1,3,-9,3)
 f('b',2,-2,5,-2,8,2,4,2);f('h',3,-2,5,-1,6,1)
 f('m',-6,-2,-3,-2,-6,2,-9,2)
 f('y',4,4,8,3,line=1);f('y',-9,3,-6,3,line=1)
 f('g',-4,-2,2,-2,0,7,-2,9,-5,6);f('s',-4,0,1,0,-1,6,-2,7,-4,5)
 f('b',-4,0,-2,1,-2,6);f('y',-4,-3,0,-3,-2,0);f('u',-4,-3,-2,-3,-3,-2)
 head(add(hip,rot((-2,-21),a)),a,wave,down)
def sword(p,a,knife=False):
 f=local(p,a)
 if knife:
  f('g',-3,0,5,0,line=2);f('y',2,-2,2,2,line=1);f('h',3,-1,10,0,3,1);f('t',3,1,9,0,line=1);return
 f('k',-6,0,6,0,line=3);f('y',-6,-1,-5,0,-6,1,-7,0)
 f('s',4,-2,20,-2,26,0,20,2,4,2)
 f('b',5,-1,20,-1,26,0,5,1);f('h',5,0,25,0,20,2,5,2)
 f('w',6,2,20,2,26,0,line=1);f('w',6,-2,19,-2,line=1)
 f('g',2,-5,4,-6,5,-2,5,2,4,6,2,5,3,0);f('y',3,-5,4,-5,4,5,3,4)
 f('u',4,0,3,-2,6,0,3,2);f('R',4,0,4,0,line=1)
def arm(s,p,far=False,elbow=1,opened=False):
 mid=((s[0]+p[0])/2,(s[1]+p[1])/2)
 dist=hypot(p[0]-s[0],p[1]-s[1])
 e=add(mid,polar(elbow*sqrt(max(0,9**2-(dist/2)**2)),axis(s,p)-90))
 bone(s,e,far);bone(e,p,far)
 f=local(e,axis(e,p),far)
 f('m',0,-3,6,-4,7,3,1,2);f('b',0,-2,5,-4,6,-1,1,0);f('h',2,-3,5,-4,5,-3)
 f=local(s,0,far)
 f('s',-5,0,-2,-5,3,-5,7,0,5,4,0,3,-3,5)
 f('m',-5,0,-2,-5,3,-5,6,-1,-3,3)
 f('b',-5,0,-2,-5,2,-5,5,-2,1,-2,-4,2)
 f('h',-4,-1,-2,-5,1,-5,3,-3,-1,-4)
 f('w',-4,-1,-2,-4,line=1)
 f('y',-4,3,-3,4,0,2,5,3,line=1)
 f=local(p,0,far)
 f('k',-3,-2,0,-3,3,-2,3,2,1,3,-3,2)
 f('b',-3,-2,0,-3,2,-2,-3,0);f('h',-3,-2,0,-3,line=1)
 f('m',-3,1,1,-1,2,1,-1,2);f('s',-1,0,-1,2,line=1)
 if opened:
  for j in [-2,0,2]:f('b',-2,j,-6+abs(j)//2,j*1.5,line=1)

def render(name,i):
 global d
 im=Image.new('RGBA',(160,96));d=ImageDraw.Draw(im)
 j=i%8; wave=[0,1,2,1,0,-1,-2,-1][j];bob=[0,0,1,1,1,0,0,-1][j]
 hip=(0,-19+bob);a=-5;hand=(-17,-24+bob);angle=242+wave;near=(14,-19+bob)
 front=(-12,-5);back=(12,-5);k=(-10,-14);l=(6,-14);fa=ba=0;down=False;knife=None;opened=False;trail=None
 if name in ('slash','thrust','throw','guard','deflect','hurt','kneel','fall','death','step','rise'):
  hip=(0,-19);hand=(-17,-24);angle=242;near=(14,-19)
 if name=='slash':
  x,y,a,hx,hy,angle,nx,ny=[
   (1,-18,4,-13,-29,260,13,-23),(3,-18,10,-9,-37,281,13,-25),(4,-18,13,-6,-42,328,12,-26),(4,-19,13,-7,-44,350,14,-26),
   (-5,-17,-21,-27,-28,185,12,-23),(-6,-16,-25,-27,-23,158,13,-24),(-5,-16,-22,-25,-21,147,13,-23),(-4,-16,-18,-24,-20,150,13,-22),(-2,-17,-12,-21,-21,176,14,-20),(0,-18,-7,-18,-23,217,14,-19)][i]
  hip=(x,y);hand=(hx,hy);near=(nx,ny);k=(-10+x,-14);l=(7+x,-13)
  if i in [4,5,6]:trail=[(342,175),(265,150),(195,145)][i-4]
 elif name=='thrust':
  x,y,a,hx,hy,angle=[(0,-19,0,-15,-25,225),(3,-18,12,-9,-25,193),(4,-18,13,-7,-26,180),(-6,-17,-19,-29,-27,180),(-7,-17,-21,-30,-27,180),(-6,-17,-19,-29,-27,180),(-4,-17,-14,-24,-26,182),(-2,-18,-8,-18,-25,198),(0,-19,-5,-17,-24,225)][i]
  hip=(x,y);hand=(hx,hy);near=(13,-20+x);k=(-11+x,-14);l=(6+x,-14)
 elif name=='throw':
  x,y,a,nx,ny,hx,hy,angle=[(0,-19,1,14,-25,-17,-24,230),(2,-18,7,19,-34,-16,-22,210),(3,-19,12,21,-42,-13,-21,198),(3,-19,9,8,-53,-13,-20,184),(-4,-18,-16,-23,-30,-14,-18,160),(-5,-17,-19,-24,-27,-13,-18,160),(-4,-17,-16,-19,-26,-14,-18,163),(-2,-18,-10,-9,-23,-16,-20,190),(0,-19,-5,8,-21,-17,-22,221)][i]
  hip=(x,y);near=(nx,ny);hand=(hx,hy);k=(-11+x,-14)
  if i<4:knife=(near,[255,285,310,238][i])
  if i>=4 and i<=6:opened=True;knife=([(-35,-31),(-51,-33),(-67,-35)][i-4],187)
 elif name in ('guard','deflect'):
  q=bob if name=='guard' else [2,0,-1,0][i]
  hip=(-2,-16+q);a=-12;k=(-14,-12);l=(5,-11);hand=(-16,-19+q);angle=277
  near=(-13,-25+q)
  if name=='deflect':
   hand=[(-14,-18),(-20,-23),(-23,-29),(-18,-26)][i];angle=[279,243,217,235][i];near=[(-11,-23),(-15,-25),(-10,-23),(-6,-22)][i]
 elif name=='hurt':
  x,a=[(3,15),(5,23),(4,16),(2,5)][i];hip=(x,-18);hand=(-13+x,-21);angle=210-i*10;near=(17+x,-24+i);l=(10,-13)
 elif name=='kneel':
  hip=(0,-11+i);a=-19;front=(-14,-5);back=(13,-5);k=(-13,-12);l=(3,-4);near=(-6,-9+i);hand=(-21,-16+i);angle=271;ba=-12
 elif name in ('fall','death','rise'):
  t=min(i,7) if name!='rise' else 7-i
  hip,a,hand,angle,near,front,k,back,l=[
   ((2,-19),12,(-13,-26),233,(19,-23),(-12,-5),(-10,-14),(12,-5),(7,-14)),
   ((4,-18),27,(-9,-28),228,(22,-22),(-13,-8),(-7,-16),(12,-5),(8,-14)),
   ((5,-16),43,(-3,-31),217,(25,-18),(-14,-12),(-6,-17),(11,-5),(6,-13)),
   ((6,-12),57,(5,-29),205,(28,-12),(-15,-14),(-5,-14),(5,-5),(0,-14)),
   ((7,-7),74,(10,-22),188,(29,-6),(-13,-16),(-4,-11),(-6,-6),(1,-12)),
   ((7,-6),90,(7,-10),180,(26,-5),(-14,-9),(-4,-8),(-11,-5),(0,-8)),
   ((7,-7),82,(6,-13),186,(24,-6),(-14,-6),(-4,-9),(-10,-5),(0,-9)),
   ((7,-6),90,(4,-6),180,(23,-5),(-14,-5),(-4,-6),(-11,-5),(-2,-6))][t]
  fa=ba=min(90,t*15);down=t>=4
 elif name=='step':
  if i==0:
   hip=(0,-16);a=-12;hand=(-19,-21);angle=222;near=(14,-18)
   front=(-11,-5);back=(10,-5);k=(-13,-12);l=(4,-12);wave=2
  else:
   hip=(0,-20);a=-8;hand=(-18,-25);angle=232;near=(13,-20)
   front=(-12,-5);back=(6,-9);k=(-10,-15);l=(2,-16);wave=-2
 o=add(hip,rot((-5,-12),a));s=add(hip,rot((5,-12),a))
 leg(add(hip,(-3,0)),k,front,True,fa);leg(add(hip,(3,0)),l,back,False,ba)
 arm(o,hand,True)
 armor(hip,a,wave,down)
 sword(hand,angle)
 f=local(hand);f('s',-3,-1,0,-3,2,-2,2,2,-2,2);f('b',-3,-1,0,-3,2,-2,-3,0);f('h',-2,-1,0,-2,line=1)
 if knife and i<4:sword(*knife,True)
 arm(s,near,False,-1 if near[0]>s[0] else 1,opened)
 if knife and i>=4:sword(*knife,True)
 if name in ('fall','rise','death'):
  d.rectangle((0,76,159,95),fill=(0,0,0,0))
 mask=im.getchannel('A').filter(ImageFilter.MaxFilter(3));base=Image.new('RGBA',im.size,pal['o']);base.putalpha(mask);base.alpha_composite(im);im=base;d=ImageDraw.Draw(im)
 if trail:
  start,end=trail
  for r,c,w in [(42,'m',7),(44,'t',5),(45,'c',3),(46,'w',1)]:
   for j in range(165):
    u=j/164;ang=start+(end-start)*u
    p=add((-7,-24),polar(r,ang))
    d.line([at(p),at(add((-7,-24),polar(r-w*sin(u*pi*.84),ang)))],pal[c],2 if w>1 else 1)
 if name=='deflect' and i in [1,2] or name=='thrust' and i==3:
  x,y=(-28,-37) if name=='deflect' else (-54,-27)
  for ang in range(0,360,45):
   d.line([at(add((x,y),polar(1,ang))),at(add((x,y),polar(8 if ang%90==0 else 4,ang)))],pal['u'])
  link((x,y),(x,y),3,'w')
 if name=='death' and i>=8:
  u=(i-7)/8
  for x in range(46,120):
   for y in range(50,77):
    if im.getpixel((x,y))[3]:
     z=((x*37+y*23+x*y*7)%97)/97
     if z<u:im.putpixel((x,y),(0,0,0,0))
     elif z<u+.16:d.point((x,y),pal['p'])
  if i<15:
   for n in range(42):
    d.point((60+n*31%55,72-int((n*7%31)*u)-n%6),pal['yRp'[n%3]])
 return im
counts=dict(idle=8,slash=10,throw=9,thrust=9,guard=8,deflect=4,step=2,hurt=4,kneel=2,fall=8,rise=8,death=16)
clips={n:[render(n,i) for i in range(c)] for n,c in counts.items()}
check=Image.new('RGB',(1100,80*len(clips)),'#75758a')
for row,(n,seq) in enumerate(clips.items()):
 for i,im in enumerate(seq[:10]):check.paste(im.crop((14,5,124,85)),(110*i,80*row),im.crop((14,5,124,85)))
check.save('work/check.png')


ms=dict(idle=100,guard=100,step=90,deflect=60,hurt=70,kneel=220,fall=80,rise=80,death=50,slash=60,thrust=60,throw=60)
frames=[];anims={};sprites=[];atlas=Image.new('RGBA',(512,1024));x=y=1;row=0
for n,seq in clips.items():
 ids=[]
 for im in seq:
  box=im.getbbox()
  if box:
   a,b,c,e=box;assert a>0 and b>0 and c<160 and e<96,(n,box)
  else:a,b,c,e=80,75,81,76
  w=c-a;h=e-b
  if x+w>=512:x=1;y+=row+2;row=0
  assert y+h<1024
  ids.append(len(frames));frames.append(dict(x=x,y=y,w=w,h=h,ax=80-a,ay=77-b))
  atlas.paste(im.crop((a,b,c,e)),(x,y));row=max(row,h);x+=w+2;sprites.append(im)
 anims[n]=dict(cells=ids,ms=ms[n])
 if n in ('idle','guard','kneel'):anims[n]['loop']=True
 if n in ('slash','thrust','throw'):anims[n]['hit']={'slash':4,'thrust':3,'throw':4}[n]
for key,n,indices,hit in [('kick','slash',[3,4,5,6,7,8,9],1),('palm','thrust',[0,2,3,4,5,6,7,8],2),('rising','throw',[0,2,3,4,5,6,7,8],3)]:
 anims[key]=dict(cells=[anims[n]['cells'][i] for i in indices],hit=hit)
meta=dict(source='build.py',atlas=dict(w=512,h=1024),palette={},faces='left',height=max(f['ay'] for f in frames[:8]),frames=frames,anims=anims)
atlas.save(root/'assets/crimson.png');(root/'assets/crimson.json').write_text(json.dumps(meta,separators=(',',':')))
for f,im in zip(frames,sprites):
 x,y,w,h=[f[k] for k in ('x','y','w','h')]
 restored=Image.new('RGBA',im.size);restored.paste(atlas.crop((x,y,x+w,y+h)),(80-f['ax'],77-f['ay']))
 assert im.convert("RGBa").tobytes()==restored.convert("RGBa").tobytes()
print(len(frames),meta['height'],y+h)
def gif(path,seq,times):
 seq[0].save(path,save_all=True,append_images=seq[1:],duration=times,loop=0,disposal=2,optimize=False)
def card(n,i,dx=0,grid=False):
 im=Image.new('RGB',(144,92),'#222a40');g=ImageDraw.Draw(im)
 g.rectangle((0,77,143,91),'#303953');g.line((0,77,143,77),'#505974')
 if grid:
  for b in (0,72):
   g.rectangle((b,69,b+71,91),'#13182a')
   g.rectangle((b+1,70,b+70,89),'#425679',outline='#7995bf')
   g.line((b+2,89,b+69,89),'#a6d9ef')
 if not(n=='death' and i==15):g.ellipse((60+dx,74,104+dx,80),'#13182a')
 p=clips[n][i];im.paste(p,(4+dx,0),p);return im.resize((432,276),0)
(root/'clips').mkdir(exist_ok=True)
def travel(t):
 side=1 if t<24 else -1
 u=t%24
 if u<18:return card('idle',u//3,36*side-12,True)
 v=u-18
 return card('step',v//3,round(side*(36-72*(1-(1-(v+.5)/6)**3)))-12,True)
demo=[travel(t) for t in range(48)]
gif(out/'Panel-Step-Eased.gif',demo,30)
for n,seq in clips.items():
 if n=='step':
  gif(root/'clips/step.gif',demo,30)
  continue
 times=[ms[n]]*len(seq)
 if not anims[n].get('loop'):times[-1]+=380
 gif(root/('clips/'+n+'.gif'),[card(n,i) for i in range(len(seq))],times)
def track(*parts):
 a=[]
 for part in parts:
  if isinstance(part,tuple):n,j,t=part;a.extend([(n,j)]*t)
  else:a.extend([(part,i) for i in range(len(clips[part]))])
 return a
idle=('idle',0,3)
tracks=[
 ('Sword slash',track(idle,'slash',idle)),
 ('Dagger throw',track(idle,'throw',idle)),
 ('Thrust',track(idle,'thrust',idle)),
 ('Panel step',track(idle)),
 ('Guard / deflect',track('guard','deflect','guard','hurt',idle)),
 ('Break / fall',track('hurt',('kneel',0,4),('kneel',1,4),'fall',('fall',7,4),'rise'))]
try: font=ImageFont.truetype('C:/Windows/Fonts/consolab.ttf',16)
except OSError: font=ImageFont.load_default()
def panel(t):
 im=Image.new('RGB',(888,464),'#101525');g=ImageDraw.Draw(im)
 for j,(title,seq) in enumerate(tracks):
  n,i=seq[t%len(seq)];x=8+(j%3)*294;y=8+(j//3)*228
  dx=0
  cell=(travel((t%16)*3) if j==3 else card(n,i,dx)).resize((288,184),0)
  im.paste(cell,(x,y+32));g.rectangle((x,y,x+287,y+31),'#2d3751')
  g.text((x+10,y+7),'0'+str(j+1),font=font,fill='#ffbd61');g.text((x+44,y+7),title.upper(),font=font,fill='#e2eeff')
 return im
for _,seq in tracks:
 seq.extend([('idle',0)]*((16-len(seq)) if len(seq)<=16 else (32-len(seq))))
print([len(s) for _,s in tracks])
panel(7).save('work/panel.png')
gif(out/'Crimson-Panel.gif',[panel(i) for i in range(32)],90)



import shutil
shutil.copyfile(__file__,root/'build.py')
(root/'README.md').write_text("""# Crimson Sentinel | Ashen Road

Original left-facing knight. 55 px maximum idle height including the crest. The 512 x 1024 RGBA atlas uses trimmed cells with a stable floor pivot. Keep nearest-neighbor filtering. The GIFs are enlarged viewing copies. Use the PNG and JSON in the game.

## Try it with the Hollow Sentry

Copy assets/crimson.png and assets/crimson.json into the game's assets directory. In content/variants.js change only the sentry entry to

    sentry: { name: 'Hollow Sentry', scale: 1, sheet: 'crimson' },

Reload and choose Hollow Sentry in Testing Grounds. This leaves the other enemies and the original sheet intact. Restore sheet 'sentry' to revert. No changes to the game repository are included or required to inspect the clips.

## Combat mapping

src/render/fightview.js selects three slots by attack effect. The aliases below hold a readable wind-up and start the 390 ms swing at contact or release. Indexes are zero-based within each alias.

| Effect | Slot | Held | Start | Art |
|---|---|---|---|---|
| slash | kick | 0 | 1 | Overhead cut |
| thrust | palm | 1 | 2 | Lunge |
| other | rising | 1 | 3 | Dagger throw |

The existing Sentry uses slash for both its attacks. Try thrust or arrow in Attack Lab to see the other two. The fallback shows a dagger for all other effects, including spells. The blade trail and first few positions of the thrown knife are visual effects in the frames. Damage, travel, targeting and timing remain in the game. If spawning your own projectile, remove the line beginning with 'if knife and i>=4' in build.py and regenerate.

One two-frame step covers every direction. E.mt selects the first pose below 0.5 and the second until arrival. At 180 ms each pose lasts 90 ms. The step GIF previews this with six cubic ease-out 30 ms position samples per crossing. Idle, hurt, kneel and death correspond to rest, knockback, posture break and defeat. Death ends on a transparent frame. Guard, deflect, fall, and rise are available to custom playback. They need additional state selection to play automatically. The full attack clips include anticipation. Use those for standalone playback and the aliases above for the current foe renderer.

## Editing

Run python build.py with Python 3.10+ and Pillow installed from an empty working directory containing the script. It writes work/panel-knight and outputs. Frame geometry lives in render(). The separate clips use illustrative playback speeds. The game moves the fighter across tiles, so the atlas has in-place movement. The comparison GIF adds horizontal travel.

## Clip index

| Clip | Frames | ms per frame |
|---|---|---|
"""+''.join('| '+n+' | '+str(len(seq))+' | '+str(ms[n])+' |\n' for n,seq in clips.items()),encoding='utf8')
with zipfile.ZipFile(out/'Crimson-Panel-Eased.zip','w',zipfile.ZIP_DEFLATED) as z:
 for file in root.rglob('*'):
  if file.is_file():z.write(file,file.relative_to(root))
with zipfile.ZipFile(out/'Crimson-Panel-Eased.zip') as z: assert z.testzip()==None
for p in [*root.glob('clips/*.gif'),out/'Crimson-Panel.gif']:
 with Image.open(p) as gifim:
  assert gifim.n_frames>=2
  for i in range(gifim.n_frames):gifim.seek(i);gifim.load()
print('verified')

