import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Pack an enemy's rendered frames into assets/enemy_<id>.png, write meta json + QA previews.
usage: python3 build_sheet.py conscript"""
import sys, json, pickle, importlib
from PIL import Image
from anim import preview
from view import grid
EN = sys.argv[1]
MOD = {'conscript': ('conscript', 'canim'), 'scav': ('scav', 'sanim'), 'keybearer': ('keybearer', 'kbanim'), 'sapper': ('sapper', 'spanim'), 'lancer': ('lancer', 'lanim'), 'captain': ('captain', 'capanim')}[EN]
base = importlib.import_module(MOD[0]); A = importlib.import_module(MOD[1])
ANIMS = A.ANIMS; WINDUPS = getattr(A, 'WINDUPS', {})
F = pickle.load(open('/tmp/%s_frames.pkl' % EN, 'rb'))
ims = {k: Image.frombytes('RGBA', v[1], v[0]) for k, v in F.items()}
order = []
for a, fr in ANIMS.items():
    for n, _, _ in fr:
        if n not in order: order.append(n)
missing = [n for n in order if n not in ims]; assert not missing, missing
bb = None
for n in order:
    b = ims[n].getbbox()
    bb = b if bb is None else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
    if b[0] <= 0 or b[1] <= 0 or b[2] >= base.W or b[3] >= base.H: print('CLIPPED at canvas edge:', n, b)
pad = 1
box = (bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad)
w, h = box[2] - box[0], box[3] - box[1]
ax, foot = base.ANCHOR[0] - box[0], base.ANCHOR[1] - box[1]
cols = 8; rows = (len(order) + cols - 1)//cols
sheet = Image.new('RGBA', (cols*w, rows*h), (0, 0, 0, 0))
for i, n in enumerate(order):
    sheet.alpha_composite(ims[n].crop(box), ((i % cols)*w, (i//cols)*h))
out = ROOT_+'/assets/enemy_%s.png' % A.ID
sheet.save(out, optimize=True)
import os
meta = dict(w=w, h=h, ax=ax, foot=foot, cols=cols, frames=order)
json.dump(meta, open(ROOT_+'/tools/enemy/%s_meta.json' % A.ID, 'w'))
print(out, sheet.size, os.path.getsize(out), 'bytes', 'w,h,ax,foot', w, h, ax, foot)
# ---- previews
cr = {n: ims[n].crop(box) for n in order}
qa = ROOT_+'/qa/'
def wind_seq(fr, ms):
    """engine rule: frame0 100 ms, frame1 until 220 ms, then alternate 1 and 2 every 120 ms"""
    out = [(fr[0], 100), (fr[1], 120)]; t = 220; k = 0
    while t < ms:
        d = min(120, ms - t); out.append((fr[2] if k % 2 == 0 else fr[1], d)); t += d; k += 1
    return out
seq = []
idle = [(n, d) for n, _, d in ANIMS['idle']]
seq += idle*2
for wname, sname, ms in A.CYCLE:
    seq += wind_seq([n for n, _, _ in ANIMS[wname]], ms)
    seq += [(n, d) for n, _, d in ANIMS[sname]]
    seq += idle
seq += [(n, d) for n, _, d in ANIMS['hurt']] + idle[:3]
if ANIMS.get('move'): seq += [(ANIMS['move'][0][0], 160)] + idle[:3]
br = ANIMS['broken']; seq += [(br[0][0], 120)] + [(br[1][0], 400), (br[2][0], 400)]*2 + idle
preview([cr[n] for n, _ in seq], [d for _, d in seq], qa + 'enemy_%s_preview.gif' % A.ID, scale=3)
for a, fr in ANIMS.items():
    grid([ims[n] for n, _, _ in fr], '/tmp/%s_%s.png' % (EN, a), scale=3, labels=[n for n, _, _ in fr], cols=6, box=box, ground=base.ANCHOR[1])
    preview([cr[n] for n, _, _ in fr], [d for _, _, d in fr], '/tmp/%s_%s.gif' % (EN, a), scale=3)
grid([ims[n] for n in order], qa + 'enemy_%s_frames.png' % A.ID, scale=2, labels=order, cols=8, box=box, ground=base.ANCHOR[1])
