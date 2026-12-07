import sys
def patch(p,pairs):
    s=open(p).read()
    for a,b in pairs:
        if s.count(a)!=1: sys.exit(f'{p}: {s.count(a)} x {a[:90]!r}')
        s=s.replace(a,b)
    open(p,'w').write(s)
patch('js/engine.js',[
# knight sprite can be swapped for a character sheet
("const FI={knight:Object.fromEntries(ASSET.knight.frames.map((n,i)=>[n,i]))};",
 """const FI={knight:Object.fromEntries(ASSET.knight.frames.map((n,i)=>[n,i]))};
/* the player's sprite: the original knight (all ten stances) or a character sheet from CONTENT.charSprites */
const CHAR={key:'knight',meta:ASSET.knight,img:null,white:null,ghost:null,stance:null};
const charSheets={};
function setCharSprite(key){
 const cs=(CT().charSprites||{})[key];
 if(!key||key==='knight'||!cs){Object.assign(CHAR,{key:'knight',meta:ASSET.knight,img:null,white:null,ghost:null,stance:null});return}
 let e=charSheets[key];
 if(!e){e=charSheets[key]={meta:Object.assign({},cs,{_fi:Object.fromEntries(cs.frames.map((n,i)=>[n,i]))}),img:null};const im=new Image();im.onload=()=>{e.img=im;e.white=tinted(im,'#fff8e8');e.ghost=tinted(im,'#4f7c82');if(CHAR.key===key)setCharSprite(key)};im.src=cs.sheet}
 Object.assign(CHAR,{key,meta:e.meta,img:e.img,white:e.white,ghost:e.ghost,stance:cs.stance});
}
const kImg=()=>CHAR.img||IMG.knight,kWhite=()=>CHAR.img?CHAR.white:IMG.knightW,kGhost=()=>CHAR.img?CHAR.ghost:IMG.ghost,kStance=()=>CHAR.img&&CHAR.stance!=null?CHAR.stance:S.stance;"""),
(" const K=ASSET.knight,R=ASSET.rev,ents=[];"," const K=CHAR.img?CHAR.meta:ASSET.knight,R=ASSET.rev,ents=[];"),
("frameDraw(IMG.ghost,K,'s'+S.stance+'_idle0',tx(g.x),ty(g.y))","frameDraw(kGhost(),K,'s'+kStance()+'_idle0',tx(g.x),ty(g.y))"),
("  const sp='s'+S.stance+'_';let f=sp+'idle'+((gt/160|0)%6);","  const sp='s'+kStance()+'_';let f=sp+'idle'+((gt/160|0)%6);"),
("  frameDraw(P.inv>720?IMG.knightW:IMG.knight,K,f,px,py,S.squash?P.sx:1,S.squash?P.sy:1);X.globalAlpha=1;",
 "  frameDraw(P.inv>720?kWhite():kImg(),K,f,px,py,S.squash?P.sx:1,S.squash?P.sy:1);X.globalAlpha=1;"),
("frameDraw(IMG.knightW,K,f,px,py,S.squash?P.sx:1,S.squash?P.sy:1);X.globalAlpha=1}","frameDraw(kWhite(),K,f,px,py,S.squash?P.sx:1,S.squash?P.sy:1);X.globalAlpha=1}"),
("get stance(){return S.stance},","get stance(){return kStance()},get charKey(){return CHAR.key},charMeta:k=>(CT().charSprites||{})[k]||null,"),
# character mods merge with relic mods; sprite per fight
("mode=cfg.mode||'run';fightCb=cfg.onEnd||null;M=aggregateMods(cfg.relics);",
 "mode=cfg.mode||'run';fightCb=cfg.onEnd||null;M=aggregateMods(cfg.relics);for(const [k,v] of Object.entries(cfg.mods||{})){if(/Mult$/.test(k))M[k]=(M[k]==null?1:M[k])*v;else M[k]=(M[k]||0)+v}setCharSprite(cfg.sprite||S.char||'knight');"),
("function startLab(){startFight({mode:'lab',","function startLab(){startFight({mode:'lab',sprite:S.char,"),
# guarding posture cost can be scaled by a character perk
("P.blkT=gt;P.pzT=0;P.post+=w.dmg*S.blockPost;","P.blkT=gt;P.pzT=0;P.post+=w.dmg*S.blockPost*multOf('blockPostMult');"),
# rack: preview characters in Testing Grounds
("stance:'0',","stance:'0',char:'knight',"),
(" {k:'stance',t:'sel',l:'Ready stance',"," {k:'char',t:'sel',l:'Character (Testing Grounds)',o:[['knight','Edric, the Oathsworn (Vanguard)'],['pyre','Maren, the Cinder Adept (Pyre)'],['warden','Tobin, the Gatewarden (Warden)']],hint:'Which character sprite to use in Testing Grounds. Runs use the chosen starter\\'s character. Stance below only applies to Edric.'},\n {k:'stance',t:'sel',l:'Ready stance',"),
])
# rack change to char applies immediately in the lab
s=open('js/engine.js').read()
a=" if(c.t==='rng')$('#o-'+k).textContent=fmt(c,S[k]);\n save();"
assert s.count(a)==1
s=s.replace(a," if(c.t==='rng')$('#o-'+k).textContent=fmt(c,S[k]);\n if(k==='char'&&mode==='lab')setCharSprite(S.char);\n save();")
open('js/engine.js','w').write(s)
print('ok')
