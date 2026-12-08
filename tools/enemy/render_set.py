"""Render every frame of an enemy's ANIMS with 2 processes; save pickle + previews.
usage: python3 render_set.py conscript [anim,anim]"""
import sys, pickle, importlib
from multiprocessing import Pool
from PIL import Image
EN = sys.argv[1]
MOD = {'conscript': ('conscript', 'canim'), 'scav': ('scav', 'sanim'), 'keybearer': ('keybearer', 'kbanim'), 'sapper': ('sapper', 'spanim'), 'lancer': ('lancer', 'lanim'), 'captain': ('captain', 'capanim')}[EN]
def job(item):
    import rig
    mod = importlib.import_module(MOD[0]); n, pose = item; rig.WARN.clear()
    im = mod.frame(**pose); return n, (im.tobytes(), im.size), list(rig.WARN)
if __name__ == '__main__':
    A = importlib.import_module(MOD[1]).ANIMS; base = importlib.import_module(MOD[0])
    only = sys.argv[2].split(',') if len(sys.argv) > 2 else list(A)
    items = {}
    for a in only:
        for n, p, d in A[a]: items[n] = p
    pk = '/tmp/%s_frames.pkl' % EN
    try: F = pickle.load(open(pk, 'rb'))
    except Exception: F = {}
    with Pool(2) as pool: res = pool.map(job, list(items.items()), chunksize=1)
    for n, b, w in res:
        F[n] = b
        if w: print('WARN', n, w)
    pickle.dump(F, open(pk, 'wb'))
    from view import grid, ubox
    from anim import preview
    ims = {k: Image.frombytes('RGBA', v[1], v[0]) for k, v in F.items()}
    box = ubox(list(ims.values()), pad=3)
    for a in only:
        fr = A[a]
        grid([ims[n] for n, _, _ in fr], '/tmp/%s_%s.png' % (EN, a), scale=3, labels=[n for n, _, _ in fr], cols=6, box=box, ground=base.ANCHOR[1])
    print('box', box, len(F), 'frames')
