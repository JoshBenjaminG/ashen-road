import os as _os; ROOT_=_os.path.abspath(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),"..", ".."))  # repo root
"""Load enemies.js in headless Chromium, validate data + sheets, draw every frame at its foot point."""
from playwright.sync_api import sync_playwright
html = """<!doctype html><html><body><canvas id=c width=480 height=270></canvas>
<script src="../../js/content/enemies.js"></script><script>
window.RES={errors:[]};
const X=document.getElementById('c').getContext('2d');
const ids=CONTENT.encounters.normal;let left=ids.length;
for(const id of ids){const e=CONTENT.enemies[id];const im=new Image();im.onload=()=>{
  const rows=Math.ceil(e.frames.length/e.cols);
  if(im.width!==e.cols*e.w||im.height!==rows*e.h)RES.errors.push(id+' sheet size '+im.width+'x'+im.height);
  const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const g=cv.getContext('2d');g.drawImage(im,0,0);
  const empty=[];e.frames.forEach((n,i)=>{const d=g.getImageData((i%e.cols)*e.w,Math.floor(i/e.cols)*e.h,e.w,e.h).data;let a=0;for(let k=3;k<d.length;k+=4)a+=d[k]>0;if(a<200)empty.push(n)});
  if(empty.length)RES.errors.push(id+' empty '+empty);
  RES[id]={frames:e.frames.length,attacks:e.attacks.map(a=>a.id),hp:e.hp};
  if(--left===0)RES.done=true};im.onerror=()=>{RES.errors.push('load '+e.sheet);if(--left===0)RES.done=true};im.src='../../'+e.sheet}
</script></body></html>"""
open(ROOT_+'/tools/enemy/test.html', 'w').write(html)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--allow-file-access-from-files']); pg = b.new_page(); errs = []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto('file://'+ROOT_+'/tools/enemy/test.html'); pg.wait_for_function('window.RES&&RES.done', timeout=10000)
    print(pg.evaluate('RES'), errs); b.close()
