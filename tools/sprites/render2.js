/* ---------- render: 480x270 pixel art, scaled up without smoothing ---------- */
const VW=480,VH=270,tw=60,th=33,x0=60,y0=137,FW=58,FH=25;
let dpr=1;
const tx=c=>x0+(c+.5)*tw, ty=r=>y0+r*th+19;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const scr=mk(VW,VH),X=scr.getContext('2d');X.imageSmoothingEnabled=false;
function resize(){const r=fig.getBoundingClientRect();dpr=Math.min(2,devicePixelRatio||1);cv.width=Math.max(1,Math.round(r.width*dpr));cv.height=Math.max(1,Math.round(r.height*dpr))}
const ro=new ResizeObserver(resize);ro.observe(fig);resize();
const RND=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],dith=(x,y,t)=>t*16>BAYER[(y&3)*4+(x&3)]+.5;

/* load the embedded sheets, then derive white-flash and ghost versions */
const IMG={};let loaded=0;const NEED=Object.keys(ASSET).length;
function tinted(img,col){const c=mk(img.width,img.height),g=c.getContext('2d');g.drawImage(img,0,0);g.globalCompositeOperation='source-in';g.fillStyle=col;g.fillRect(0,0,c.width,c.height);return c}
for(const k in ASSET){const im=new Image();im.onload=()=>{IMG[k]=im;if(k==='knight'){IMG.knightW=tinted(im,'#fff8e8');IMG.ghost=tinted(im,'#4f7c82')}if(k==='rev')IMG.revW=tinted(im,'#fff8e8');loaded++};im.src=ASSET[k].src}
const FI={knight:Object.fromEntries(ASSET.knight.frames.map((n,i)=>[n,i])),rev:Object.fromEntries(ASSET.rev.frames.map((n,i)=>[n,i]))};
function frameDraw(sheet,meta,name,fx,fy,sx=1,sy=1){const i=FI[meta===ASSET.knight?'knight':'rev'][name],w=meta.w,h=meta.h,dw=Math.round(w*sx),dh=Math.round(h*sy);X.drawImage(sheet,i*w,0,w,h,Math.round(fx-meta.ax*sx),Math.round(fy-meta.foot*sy),dw,dh)}

/* overlays built once */
const SHADOW=(()=>{const c=mk(30,6),g=c.getContext('2d');for(let y=0;y<6;y++)for(let x=0;x<30;x++){const dx=(x-14.5)/15,dy=(y-2.5)/3;const d=dx*dx+dy*dy;if(d<=1&&dith(x,y,d<.45?1:.55)){g.fillStyle='rgba(4,3,8,.75)';g.fillRect(x,y,1,1)}}return c})();
const W8=(()=>{const mkw=(fn,col)=>{const c=mk(FW,FH),g=c.getContext('2d');g.fillStyle=col;for(let y=0;y<FH;y++)for(let x=0;x<FW;x++)if(fn(x,y))g.fillRect(x,y,1,1);return c};
 return{a:mkw((x,y)=>(x+y)%2===0,'#ff6a1a'),b:mkw((x,y)=>(x+y)%2===1,'#ff6a1a'),s:mkw((x,y)=>dith(x,y,.85),'#ff7a2a'),edge:mkw((x,y)=>x===0||y===0||x===FW-1||y===FH-1,'#ffd77a')}})();
const FOG=(()=>{const c=mk(960,40),g=c.getContext('2d');g.fillStyle='#2a2433';for(let y=0;y<40;y++)for(let x=0;x<960;x++){const n=.5+.25*Math.sin(x*.021+y*.3)+.25*Math.sin(x*.0057*3.1+1.7);const t=n*(1-Math.abs(y-20)/20)*.55;if(dith(x,y,t))g.fillRect(x,y,1,1)}return c})();

/* 3x5 pixel font */
const FONT={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111',
A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',
'!':'010010010000010','+':'000010111010000','-':'000000111000000','.':'000000000000010','/':'001001010100100','(':'010100100100010',')':'010001001001010',':':'000010000010000',',':'000000000010100','?':'111001010000010','%':'101001010100101',"'":'010010000000000',' ':'000000000000000'};
function textW(s,k=1){return s.length*4*k-k}
function text(s,x,y,col,k=1,align='left',outline='#0b090e'){
 s=String(s).toUpperCase();const w=textW(s,k);x=Math.round(align==='center'?x-w/2:align==='right'?x-w:x);y=Math.round(y);
 const glyphs=(ox,oy,c)=>{X.fillStyle=c;for(let i=0;i<s.length;i++){const f=FONT[s[i]]||FONT[' '];for(let p=0;p<15;p++)if(f[p]==='1')X.fillRect(ox+i*4*k+(p%3)*k,oy+((p/3)|0)*k,k,k)}};
 if(outline)for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[1,1],[-1,1],[1,-1],[-1,-1]])glyphs(x+dx,y+dy,outline);
 glyphs(x,y,col);
}
const dot=(x,y,c,s=1)=>{X.fillStyle=c;X.fillRect(Math.round(x),Math.round(y),s,s)};
/* filled crescent smear: bright head, tapering gold tail */
function crescent(cx,cy,r0,r1,a0,head,flip){
 const span=Math.max(.001,head-a0),R=Math.ceil(r1)+1;
 for(let y=-R;y<=R;y++)for(let x=-R;x<=R;x++){const d=Math.hypot(x,y);if(d<r0||d>r1)continue;let a=Math.atan2(y,x);if(flip)a=Math.PI-a;if(a<a0||a>head)continue;
  const t=(head-a)/span,outer=r0+(r1-r0)*(1-t*.85);if(d>outer)continue;X.fillStyle=t<.12?'#ffffff':t<.4?'#fff1c0':t<.75?'#e6bb55':'#8c5a22';X.fillRect(Math.round(cx+x),Math.round(cy+y),1,1)}}
function ring(cx,cy,rx,ry,col){const n=Math.ceil((rx+ry)*2.2);X.fillStyle=col;for(let i=0;i<n;i++){const a=i/n*Math.PI*2;X.fillRect(Math.round(cx+Math.cos(a)*rx),Math.round(cy+Math.sin(a)*ry),1,1)}}
function smoke(cx,base,p,seed){const r=RND(seed);for(let i=0;i<4;i++){const ox=(r()-.5)*16,rise=8+r()*10,sz=2+p*5+r()*2;const x=cx+ox,y=base-rise-p*20;X.globalAlpha=Math.max(0,.55*(1-p));X.fillStyle=i%2?'#2c2630':'#3a3340';X.beginPath();for(let yy=-sz;yy<=sz;yy++)for(let xx=-sz;xx<=sz;xx++)if(xx*xx+yy*yy<=sz*sz&&dith(Math.round(x+xx),Math.round(y+yy),.8))X.fillRect(Math.round(x+xx),Math.round(y+yy),1,1)}X.globalAlpha=1}
function flameAt(cx,base,fi,scale=1){const F=ASSET.flame,w=Math.round(F.w*scale),h=Math.round(F.h*scale);X.drawImage(IMG.flame,(fi%F.n)*F.w,0,F.w,F.h,Math.round(cx-w/2),Math.round(base-h),w,h)}

/* ambient embers */
const AMB=[...Array(44)].map((_,i)=>{const r=RND(100+i);return{x:r()*VW,y:60+r()*200,v:.006+r()*.014,ph:r()*6}});
let lastGt=0,lagP=200,lagE=600;

function render(){
 ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;
 if(loaded<NEED){ctx.fillStyle='#08070d';ctx.fillRect(0,0,cv.width,cv.height);return}
 const dg=Math.min(50,Math.max(0,gt-lastGt));lastGt=gt;
 X.globalAlpha=1;X.globalCompositeOperation='source-over';X.drawImage(IMG.bg,0,0);
 const fo=(gt*.004)%480;X.globalAlpha=.8;X.drawImage(FOG,-fo,100);X.drawImage(FOG,480-fo,100);X.globalAlpha=1;
 for(const a of AMB){a.y-=a.v*dg;a.x+=Math.sin(gt/900+a.ph)*.02*dg;if(a.y<30){a.y=265;a.x=Math.random()*VW}if((gt/120+a.ph*10|0)%7)dot(a.x,a.y,a.y>140?'#ff9a3c':'#c2501c')}
 // braziers and their light
 const fl=(gt/90|0);
 for(const [bx,o] of [[30,0],[450,3]]){X.drawImage(IMG.brazier,bx-11,150);flameAt(bx,160,fl+o,.72)}
 const sh=S.shake*trauma*trauma*7;X.save();X.translate(Math.round((Math.random()*2-1)*sh),Math.round((Math.random()*2-1)*sh));
 // board
 for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const red=c>=3,x=x0+c*tw+1,y=y0+r*th,v=(c*7+r*3)%4;X.drawImage(IMG.tiles,v*FW,red?33:0,FW,33,x,y,FW,33);
  if(red){X.globalAlpha=.45+.4*Math.sin(gt/520+c*1.7+r*2.3);X.drawImage(IMG.tiles,v*FW,66,FW,33,x,y,FW,33);X.globalAlpha=1}
  if(!red&&c===P.c&&r===P.r){X.globalAlpha=.13;X.fillStyle='#d8e4ff';X.fillRect(x,y,FW,FH);X.globalAlpha=1;X.fillStyle='#9fb3d0';X.fillRect(x+1,y,FW-2,1)}
  if(tileFlash[c][r]>0){X.globalAlpha=tileFlash[c][r]*.5;X.fillStyle='#fff';X.fillRect(x,y,FW,FH);X.globalAlpha=1}}
 for(const w of warns){const p=w.t/w.dur,late=p>.82,on=Math.sin(w.t/(70-50*p))>0;for(const [c,r] of w.tiles){const x=x0+c*tw+1,y=y0+r*th;X.globalAlpha=late?.75:.5;X.drawImage(late?W8.s:on?W8.a:W8.b,x,y);X.globalAlpha=1;if(late)X.drawImage(W8.edge,x,y)}}
 const sid=hand[sel];
 if(S.preview&&sid&&CARDS[sid].heal!==1){const off=(gt/60|0),per=2*(FW+FH);X.fillStyle='#e6bb55';for(const [c,r] of cardTiles(sid,P.c,P.r)){const x=x0+c*tw+1,y=y0+r*th;for(let i=0;i<per;i++){if(((i+off)>>2)%2)continue;let px,py;if(i<FW){px=x+i;py=y}else if(i<FW+FH){px=x+FW-1;py=y+i-FW}else if(i<2*FW+FH){px=x+FW-1-(i-FW-FH);py=y+FH-1}else{px=x;py=y+FH-1-(i-2*FW-FH)}X.fillRect(px,py,1,1)}X.globalAlpha=.1;X.fillRect(x,y,FW,FH);X.globalAlpha=1}}
 // actors
 const K=ASSET.knight,R=ASSET.rev,ents=[];
 for(const g of ghosts){X.globalAlpha=g.a*.45;frameDraw(IMG.ghost,K,'idle0',tx(g.x),ty(g.y));X.globalAlpha=1}
 ents.push({y:P.y,d:()=>{
  const bb=Math.sin(P.bonk*Math.PI)*P.bonk,px=Math.round(tx(P.x)+P.bdx*bb*5+P.lunge*4),py=Math.round(ty(P.y)+P.bdy*bb*3);
  X.drawImage(SHADOW,px-15,py-3);
  const since=gt-(P.actT||-9e9);let f='idle'+((gt/230|0)%4);
  if(P.inv>650)f='hurt';else if(P.pst===1)f='parry';else if(since<230)f=P.actK==='blade'?(since<75?'swing':'follow'):'cast';else if(P.moving)f='dash';
  if(P.inv>0&&P.inv<=650&&(P.inv/70|0)%2)return;
  frameDraw(P.inv>720?IMG.knightW:IMG.knight,K,f,px,py,S.squash?P.sx:1,S.squash?P.sy:1);
  if(P.pst===1){X.globalAlpha=Math.max(.3,P.pt/S.parryWin);ring(px+10,py-39,11,12,'#c8f2e6');X.globalAlpha=1}
  else if(P.pst===2){X.fillStyle='#6b6478';for(let i=0;i<3;i++)X.fillRect(px-4+i*4,py-62,2,1)}
 }});
 ents.push({y:E.y,d:()=>{
  const ex=Math.round(tx(E.x)+E.kb*5),ey=Math.round(ty(E.y));
  let f='idle'+((gt/270|0)%4);if(E.dead>0||E.broken>0)f='broken';else if(E.kb>.4)f='hurt';else if(E.swing>0)f='strike';else if(E.charge>0)f='windup';
  if(E.dead>0)X.globalAlpha=Math.max(0,E.dead/1000);
  X.drawImage(SHADOW,ex-15,ey-3);frameDraw(E.flash>.3?IMG.revW:IMG.rev,R,f,ex,ey);X.globalAlpha=1;
  if(E.dead>0)return;
  if(S.posture&&(E.post>0||E.broken>0)){const bw=44,f2=E.post/100,brk=E.broken>0,by=ey-(brk?66:80);X.fillStyle='#0b090e';X.fillRect(ex-bw/2-1,by-1,bw+2,5);X.fillStyle='#231d26';X.fillRect(ex-bw/2,by,bw,3);
   X.fillStyle=brk?((gt/90|0)%2?'#e0402c':'#e6bb55'):(f2>.7?'#ec6418':'#d9a843');const fw=Math.round(bw*f2);X.fillRect(Math.round(ex-fw/2),by,fw,3);X.fillStyle='#fff3d0';X.fillRect(ex,by-1,1,5)}
  if(E.broken>0)for(let k=0;k<3;k++){const a=gt/260+k*2.09;dot(ex-6+Math.cos(a)*11,ey-58+Math.sin(a)*3,'#e6bb55',2)}
 }});
 ents.sort((a,b)=>a.y-b.y).forEach(e=>e.d());
 // effects
 for(const f of fx){const p=f.t/f.dur;
  if(f.k==='slash'){X.globalAlpha=p>.6?Math.max(0,(1-p)/.4):1;
   if(f.id==='wide'){const c=f.tiles[0][0];crescent(tx(c)-18,ty(1)-24,40,52,-1.2,-1.2+2.4*Math.min(1,p*2.2))}
   else if(f.id==='long'){const c0=f.tiles[0][0],c1=f.tiles[f.tiles.length-1][0],r=f.tiles[0][1],y=ty(r)-31,xa=tx(c0)-34,xb=xa+(tx(c1)+24-xa)*Math.min(1,p*3);X.fillStyle='#8c5a22';X.fillRect(xa,y-2,xb-xa,5);X.fillStyle='#e6bb55';X.fillRect(xa+6,y-2,xb-xa-6,4);X.fillStyle='#fff1c0';X.fillRect(xa+14,y-1,xb-xa-14,2);X.fillStyle='#ffffff';X.fillRect(xb-6,y-1,7,2);X.fillRect(xb,y,2,1)}
   else for(const [c,r] of f.tiles)crescent(tx(c)-16,ty(r)-24,16,24,-1.35,-1.35+2.7*Math.min(1,p*2.4));
   X.globalAlpha=1}
  if(f.k==='beam'){const y=ty(f.r)-34,xa=tx(f.c0)+12,xb=f.c1>=COLS?VW+10:tx(f.c1),x=xa+(xb-xa)*Math.min(1,p*1.6),q=Math.min(1,p*1.6);
   const r=RND((gt/40|0));for(let i=0;i<18;i++){const tx2=x-r()*Math.min(60,(x-xa));dot(tx2,y+(r()*8-4)*(1-(x-tx2)/60),i%3?'#ec6418':'#ffa63a')}
   if(q<1){X.fillStyle='#a8320f';X.fillRect(x-6,y-4,10,8);X.fillStyle='#ec6418';X.fillRect(x-5,y-3,9,6);X.fillStyle='#ffd77a';X.fillRect(x-3,y-2,6,4);X.fillStyle='#fff6d0';X.fillRect(x-1,y-1,3,2)}
   else{const pp=(p-.625)/.375;ring(xb,y,4+pp*12,3+pp*8,'#ffa63a');ring(xb,y,2+pp*8,2+pp*5,'#fff1c0')}}
  if(f.k==='bomb'){const x=tx(f.c0+(f.c1-f.c0)*p)+8*(1-p),y=ty(f.r0)-40*(1-p)-Math.sin(p*Math.PI)*46+(-8)*p,sp=(gt/70|0)%4;
   X.fillStyle='#0b090e';X.fillRect(x-4,y-4,9,10);X.fillStyle='#5f3c28';X.fillRect(x-3,y-3,7,8);X.fillStyle='#7e5434';X.fillRect(x-3,y-3,3,3);X.fillStyle='#2b1a17';X.fillRect(x-1,y-5,3,2);
   dot(x+(sp%2?1:2),y-7,sp<2?'#ffd77a':'#ec6418',2);dot(x+2-sp,y-6+sp,'#ffa63a')}
  if(f.k==='flame'){const base=ty(f.r)+4,cx=tx(f.c),fi=Math.floor(p*12);smoke(cx,base-18,p,f.seed||1);if(p<.85){X.globalAlpha=p>.6?(.85-p)/.25:1;flameAt(cx-7,base,fi,f.big?1.1:.85);flameAt(cx+6,base,fi+3,f.big?1.25:.95);X.globalAlpha=1}}
  if(f.k==='ring')ring(f.x,f.y,24*p+3,12*p+2,`rgb(${f.col})`);
  if(f.k==='parry'){X.globalAlpha=1-p*.8;for(let k=0;k<8;k++){const a=k*.785+.39,r1=4+8*p,r2=r1+(k%2?8:14)*(1-p*.5);for(let t=r1;t<r2;t++)dot(f.x+Math.cos(a)*t,f.y+Math.sin(a)*t,k%2?'#e6bb55':'#ffffff')}ring(f.x,f.y,6+20*p,6+20*p,'#c8f2e6');dot(f.x-2,f.y-2,'#ffffff',5);X.globalAlpha=1}
 }
 for(const p of parts){X.fillStyle=`rgba(${p.col},${Math.max(0,p.life/p.max)})`;const s=p.sz>1.6?2:1;X.fillRect(Math.round(p.x),Math.round(p.y),s,s)}
 for(const n of nums){const p=n.t/700;X.globalAlpha=Math.min(1,(1-p)*2);const big=/!$/.test(n.txt);text(n.txt,n.x,n.y-p*16-Math.max(0,4-n.t/30),n.col,big?3:2,'center');X.globalAlpha=1}
 X.restore();
 // warm brazier light, flickering
 X.globalCompositeOperation='lighter';
 for(const [bx,o] of [[30,0],[450,2.1]]){const a=.16+.05*Math.sin(gt/70+o)+.03*Math.sin(gt/23+o*3);const g=X.createRadialGradient(bx,150,2,bx,165,95);g.addColorStop(0,`rgba(255,140,50,${a})`);g.addColorStop(.5,`rgba(200,70,20,${a*.4})`);g.addColorStop(1,'rgba(0,0,0,0)');X.fillStyle=g;X.fillRect(bx-100,60,200,210)}
 X.globalCompositeOperation='source-over';
 X.globalAlpha=.6;X.drawImage(FOG,-((gt*.009)%480),238);X.drawImage(FOG,480-((gt*.009)%480),238);X.globalAlpha=1;
 X.drawImage(IMG.vig,0,0);
 // HUD, souls style: your bar top-left, the revenant's along the bottom
 lagP=lagP>P.hp?Math.max(P.hp,lagP-Math.max(.25,(lagP-P.hp)*.03)):P.hp;lagE=lagE>E.hp?Math.max(E.hp,lagE-Math.max(.4,(lagE-E.hp)*.03)):E.hp;
 const bar=(x,y,w,h,v,lag,max)=>{X.fillStyle='#0b090e';X.fillRect(x-2,y-2,w+4,h+4);X.fillStyle='#3a3028';X.fillRect(x-1,y-1,w+2,h+2);X.fillStyle='#1d171f';X.fillRect(x,y,w,h);X.fillStyle='#d9a843';X.fillRect(x,y,Math.round(w*lag/max),h);X.fillStyle='#7a1d22';X.fillRect(x,y,Math.round(w*v/max),h);X.fillStyle='#b8382f';X.fillRect(x,y,Math.round(w*v/max),Math.max(1,h-2))};
 bar(12,12,120,5,Math.max(0,P.hp),lagP,P.max);text(Math.max(0,P.hp),140,12,P.inv>0?'#ff8a7a':'#d8cfbf');
 if(P.rec>0||buf.length)text(buf.length?'BUFFERED '+buf.length:'RECOVERING',12,22,'#d9a843');
 text('ASHEN REVENANT',90,244,'#d8cfbf');bar(90,252,300,4,Math.max(0,E.hp),lagE,E.max);text(Math.max(0,E.hp),396,251,'#a39a8c');
 if(bannerMsg){const b=bannerMsg,p=b.t/1100;X.globalAlpha=Math.min(1,(1-p)*3);X.fillStyle='rgba(8,7,12,.62)';X.fillRect(0,40,VW,27);X.fillStyle='rgba(230,187,85,.4)';X.fillRect(0,40,VW,1);X.fillRect(0,66,VW,1);text(b.txt,VW/2,46,'#e6bb55',3,'center');X.globalAlpha=1}
 ctx.drawImage(scr,0,0,cv.width,cv.height);
}
