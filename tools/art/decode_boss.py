"""Decode window.ASSET.bg (the boss arena backdrop) from js/assets.js and write assets/bg_boss.png.
Also exposes load_asset(name) for previews/mocks (tiles, vignette, etc)."""
import json,base64,io,os
from PIL import Image
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))
def _assets():
    s=open(os.path.join(ROOT,'js/assets.js')).read()
    s=s[s.index('{'):s.rindex('}')+1]
    return json.loads(s)
def load_asset(name):
    A=_assets()[name];return Image.open(io.BytesIO(base64.b64decode(A['src'].split(',',1)[1]))),A
if __name__=='__main__':
    im,_=load_asset('bg');print('bg',im.size,im.mode)
    from common import save_png
    save_png(im.convert('RGB'),os.path.join(ROOT,'assets/bg_boss.png'))
