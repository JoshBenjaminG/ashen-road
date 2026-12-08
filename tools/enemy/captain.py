"""The Cindermarch Captain (elite): the Ash Lancer's rig in bone-white scale and a crimson cloak, with a horned crest."""
import lancer
lancer.ELITE = True
from px3d import mat
mat('c_scale', ['#16120f','#2a241e','#463d33','#665a4c','#8a7c6a','#ac9e88','#cec2aa'], spec=.7, amb=.2, rimc='#fff2d8')
mat('c_coat', ['#120606','#240a0a','#3a1010','#561816','#74201c','#922c22','#ac3a2a'], amb=.2, rimc='#f0a080')
mat('c_horn', ['#1a1410','#3a2e22','#5e4c38','#86705a','#ae987c','#d4c2a4'], amb=.22, rimc='#fff0d8')
mat('c_plume', ['#2a0808','#4a0e0c','#721612','#9a2218','#c03424'], amb=.25, rimc='#ff9a7a')
from lancer import REST, head_pt, W, H, ANCHOR
def frame(**kw): return lancer.frame(**kw)
