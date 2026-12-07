import sys
def patch(p,pairs):
    s=open(p).read()
    for a,b in pairs:
        if s.count(a)!=1: sys.exit(f'{p}: {s.count(a)} x {a[:90]!r}')
        s=s.replace(a,b)
    open(p,'w').write(s)
patch('js/engine.js',[
# entries may carry a fusion tag '#n'
(" if(!entry)return null;entry=String(entry);const up=entry.endsWith('+'),id=up?entry.slice(0,-1):entry;",
 " if(!entry)return null;entry=String(entry);const raw=entry.replace(/#\\d+$/,''),up=raw.endsWith('+'),id=up?raw.slice(0,-1):raw;"),
("const iconOf=entry=>{const id=String(entry||'').replace(/\\+$/,'');","const iconOf=entry=>{const id=String(entry||'').replace(/#\\d+$/,'').replace(/\\+$/,'');"),
# fusion state + recipe lookup
("const LAB_DECK=","""/* fusions: combine two cards in the draft into one. The fused entry is '<result>[+]#n'; its parts go back to the discard when it is played. */
const fuse={src:-1,parts:new Map(),n:0,msg:''};
const baseOf=e=>String(e||'').replace(/#\\d+$/,'').replace(/\\+$/,'');
function fusionOf(a,b){const A=baseOf(a),B=baseOf(b);for(const [x,y,r] of (CT().fusions||[]))if((x===A&&y===B)||(x===B&&y===A))return r;return null}
const LAB_DECK="""),
# reset per fight
("draw=shuffle([...deckList]);discard=[];exhausted=[];for(let i=0;i<5;i++){hand[i]=null;slotT[i]=0}","draw=shuffle([...deckList]);discard=[];exhausted=[];fuse.src=-1;fuse.parts.clear();fuse.msg='';for(let i=0;i<5;i++){hand[i]=null;slotT[i]=0}"),
# played fused card returns its parts
("hand[i]=null;slotT[i]=S.drawMs;(c.exhaust?exhausted:discard).push(id);","hand[i]=null;slotT[i]=S.drawMs;(c.exhaust?exhausted:discard).push(...(fuse.parts.get(id)||[id]));fuse.parts.delete(id);"),
# draft input
(" else if(a==='dodge'){if(draft.sel.length){draft.sel.pop();SFX.select()}}"," else if(a==='combine'){draftCombine();return}\n else if(a==='dodge'){if(fuse.src>=0){fuse.src=-1;fuse.msg='';SFX.select()}else if(draft.sel.length){draft.sel.pop();SFX.select()}}"),
("function draftInput(a){","""function draftCombine(i){
 if(i==null)i=draft.cur;const n=draft.hand.length;fuse.msg='';
 if(i>=n||!draft.hand[i]){SFX.fail();renderDraft();return}
 if(fuse.src<0){fuse.src=i;SFX.raise();renderDraft();return}
 if(fuse.src===i){fuse.src=-1;SFX.select();renderDraft();return}
 const a=draft.hand[fuse.src],b=draft.hand[i],r=fusionOf(a,b);
 if(!r){SFX.fail();fuse.msg=`${cardDef(a).n} and ${cardDef(b).n} don't combine`;renderDraft();const el=dhand.querySelector(`.pc[data-i="${i}"]`);if(el){el.classList.add('nope');setTimeout(()=>el.classList.remove('nope'),220)}return}
 const up=/\\+$/.test(String(a).replace(/#\\d+$/,''))||/\\+$/.test(String(b).replace(/#\\d+$/,''));
 const id=r+(up?'+':'')+'#'+(++fuse.n);fuse.parts.set(id,[...(fuse.parts.get(a)||[a]),...(fuse.parts.get(b)||[b])]);fuse.parts.delete(a);fuse.parts.delete(b);
 const at=fuse.src;draft.hand[at]=id;draft.hand[i]=null;draft.sel=draft.sel.filter(k=>k!==at&&k!==i);draft.cur=at;fuse.src=-1;fuse.flash=at;fuse.flashT=performance.now();
 SFX.clang();rumble(.3,.6,90);renderDraft();setTimeout(()=>{fuse.flash=-1;renderDraft()},420);
}
function draftInput(a){"""),
# mouse: in combine mode a click combines; shift/alt-click starts combining
("dhand.addEventListener('pointerdown',e=>{const c=e.target.closest('.pc');if(!c||c.dataset.i==null)return;e.preventDefault();ac();draft.cur=+c.dataset.i;togglePick(+c.dataset.i)});",
 "dhand.addEventListener('pointerdown',e=>{const c=e.target.closest('.pc');if(!c||c.dataset.i==null||e.button===2)return;e.preventDefault();ac();draft.cur=+c.dataset.i;if(fuse.src>=0||e.shiftKey||e.altKey)draftCombine(+c.dataset.i);else togglePick(+c.dataset.i)});\n$('#draftFuse').addEventListener('click',()=>{ac();draftCombine()});"),
# pad: in the draft LB and RB don't move; pressed together they combine
(" for(const k in st){if(st[k]&&!padPrev[k])press(k);if(!st[k]&&padPrev[k])release(k)}",
 " if(draft.open&&!paused){st.combine=st.prev&&st.next;st.prev=st.next=false}\n for(const k in st){if(st[k]&&!padPrev[k])press(k);if(!st[k]&&padPrev[k])release(k)}"),
("KeyI:'info',","KeyI:'info',KeyC:'combine',"),
])
# renderDraft: classes and the info line
s=open('js/engine.js').read()
a=" draftInfo.textContent=`Picked ${draft.sel.length} of ${room()} open slots · Draw ${draw.length} · Discard ${discard.length}`;"
assert s.count(a)==1
s=s.replace(a," const fsrc=fuse.src>=0&&draft.hand[fuse.src];\n draftInfo.textContent=fuse.msg?fuse.msg:fsrc?`Combining ${cardDef(fsrc).n}: choose a card to combine it with`:`Picked ${draft.sel.length} of ${room()} open slots · Draw ${draw.length} · Discard ${discard.length}`;\n draftInfo.classList.toggle('fusing',!!fsrc||!!fuse.msg);")
a="  return `<div class=\"pc${k>=0?' picked':''}${draft.cur===i?' cur':''}\" data-i=\"${i}\"><div class=\"card${c.upgraded?' upg':''}${c.unplayable?' curse':''}\""
assert s.count(a)==1
s=s.replace(a,"  const fz=fsrc?(i===fuse.src?' fuse-src':fusionOf(fsrc,id)?' fuse-ok':' fuse-no'):'';\n  return `<div class=\"pc${k>=0?' picked':''}${draft.cur===i?' cur':''}${fz}${fuse.flash===i?' fuse-new':''}\" data-i=\"${i}\"><div class=\"card${c.upgraded?' upg':''}${c.unplayable?' curse':''}${c.rarity==='fusion'?' fused':''}\"")
# hand slot fused styling
a="el.innerHTML=`<div class=\"card${c.upgraded?' upg':''}${c.unplayable?' curse':''}\""
assert s.count(a)==1
s=s.replace(a,"el.innerHTML=`<div class=\"card${c.upgraded?' upg':''}${c.unplayable?' curse':''}${c.rarity==='fusion'?' fused':''}\"")
s=s.replace("window.__lab=()=>({","window.__lab=()=>({dhand:[...draft.hand],fsrc:fuse.src,dcur:draft.cur,")
open('js/engine.js','w').write(s)
patch('index.html',[
('<button class="btn on" id="draftGo">Fight</button>','<button class="btn" id="draftFuse" title="Combine the highlighted card (C / LB+RB)">Combine</button><button class="btn on" id="draftGo">Fight</button>'),
("&middot; <kbd>I</kbd> info &middot; click a card to pick it</p>","&middot; <kbd>C</kbd> combine &middot; <kbd>I</kbd> info &middot; click a card to pick it, shift-click to combine</p>"),
("&middot; <i class=\"xb y\">Y</i> info &middot;","&middot; <i class=\"xb sh\">LB</i>+<i class=\"xb sh\">RB</i> combine &middot; <i class=\"xb y\">Y</i> info &middot;"),
('.cinfo[hidden]{display:none}','''.cinfo[hidden]{display:none}
.pc.fuse-src .card{outline:2px dashed #ff8a2a;outline-offset:2px}
.pc.fuse-ok .card{box-shadow:0 0 0 2px #ff8a2a,0 0 14px rgba(255,138,42,.45)}
.pc.fuse-no{opacity:.38}
.pc.fuse-new .card{animation:fusenew .42s ease-out}
@keyframes fusenew{0%{filter:brightness(3) saturate(0);transform:scale(1.08)}100%{filter:none;transform:none}}
.card.fused{border-color:#ff8a2a;background:linear-gradient(170deg,#2a1a12,#150f10 70%)}
.card.fused::after{content:"✦";position:absolute;right:6px;bottom:4px;font-size:11px;color:#ffb347}
#draftInfo.fusing{color:#ffb347}
.dfoot #draftFuse{margin-right:6px}'''),
])
patch('js/run.js',[("const p=Object.values(C.cards||{}).filter(c=>c.rarity&&c.rarity!=='starter'&&c.rarity!=='curse').map(c=>c.id);","const p=Object.values(C.cards||{}).filter(c=>c.rarity&&c.rarity!=='starter'&&c.rarity!=='curse'&&c.rarity!=='fusion').map(c=>c.id);")])
print('ok')
