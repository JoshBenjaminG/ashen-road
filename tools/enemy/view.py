"""Preview helpers: crop frames to their union bbox, lay out a grid at scale, label."""
from PIL import Image, ImageDraw
def ubox(ims, pad=2):
    bb = None
    for im in ims:
        b = im.getbbox()
        if b is None: continue
        bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
    return (bb[0]-pad, bb[1]-pad, bb[2]+pad, bb[3]+pad)
def grid(ims, path, scale=4, labels=None, cols=6, bg=(44, 40, 54), box=None, ground=None):
    box = box or ubox(ims); w, h = box[2]-box[0], box[3]-box[1]
    rows = (len(ims)+cols-1)//cols; cc = min(cols, len(ims))
    S = Image.new('RGBA', (cc*(w+2), rows*(h+2)), bg+(255,))
    d0 = ImageDraw.Draw(S)
    for i, im in enumerate(ims):
        x, y = (i % cols)*(w+2), (i//cols)*(h+2)
        if ground is not None: d0.line([(x, y+ground-box[1]), (x+w, y+ground-box[1])], fill=(70, 64, 84, 255))
        S.alpha_composite(im.crop(box), (x, y))
    S = S.resize((S.width*scale, S.height*scale), Image.NEAREST)
    if labels:
        d = ImageDraw.Draw(S)
        for i, l in enumerate(labels): d.text(((i % cols)*(w+2)*scale+4, (i//cols)*(h+2)*scale+3), l, fill=(230, 220, 200, 255))
    S.save(path); return box
