import io,base64,json
from PIL import Image
import knight,revenant,scene
from px import to_img
def uri(im):
    b=io.BytesIO();im.save(b,'PNG',optimize=True);return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
def strip(imgs):
    w,h=imgs[0].size;S=Image.new('RGBA',(w*len(imgs),h),(0,0,0,0))
    for i,im in enumerate(imgs):S.paste(im,(i*w,0))
    return S
out={}
kf=knight.frames();kn=list(knight.POSES)
out['knight']=dict(src=uri(strip([to_img(*kf[k]) for k in kn])),w=knight.W,h=knight.H,ax=knight.AX,foot=57,frames=kn)
rf=revenant.frames();rn=list(revenant.POSES)
out['rev']=dict(src=uri(strip([to_img(*rf[k]) for k in rn])),w=revenant.W,h=revenant.H,ax=revenant.AX,foot=84,frames=rn)
out['bg']=dict(src=uri(scene.backdrop()))
L,V=scene.overlays();out['vig']=dict(src=uri(V))
tl=[scene.tile('blue',11+i) for i in range(4)]+[scene.tile('red',31+i) for i in range(4)]
T=Image.new('RGBA',(58*4,33*3),(0,0,0,0))
for i,(t,g) in enumerate(tl):
    T.paste(t,((i%4)*58,(i//4)*33))
    if g: T.paste(g,((i%4)*58,66))
out['tiles']=dict(src=uri(T),w=58,h=33)
fl=scene.flames();out['flame']=dict(src=uri(strip(fl)),w=24,h=40,n=len(fl))
out['brazier']=dict(src=uri(scene.brazier()),w=22,h=30)
js='const ASSET='+json.dumps(out,separators=(',',':'))+';'
open('assets.js','w').write(js)
print({k:len(v['src'])//1024 for k,v in out.items()}, 'KB total',len(js)//1024)
