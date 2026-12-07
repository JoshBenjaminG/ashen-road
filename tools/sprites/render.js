/* ---------- render: true pixel art, drawn at 384x216 and scaled up without smoothing ---------- */
const VW=384,VH=216,tw=48,th=26,x0=48,y0=118;
let dpr=1;
const tx=c=>x0+(c+.5)*tw, ty=r=>y0+r*th+15;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const scr=mk(VW,VH),X=scr.getContext('2d');
function resize(){const r=fig.getBoundingClientRect();dpr=Math.min(2,devicePixelRatio||1);cv.width=Math.max(1,Math.round(r.width*dpr));cv.height=Math.max(1,Math.round(r.height*dpr))}
const ro=new ResizeObserver(resize);ro.observe(fig);resize();
const RND=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],dith=(x,y,t)=>t*16>BAYER[(y&3)*4+(x&3)]+.5;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));

/* sprites */
function sprite(rows,tint){const w=rows[0].length,h=rows.length,c=mk(w,h),g=c.getContext('2d');for(let y=0;y<h;y++)for(let x=0;x<w;x++){const ch=rows[y][x];if(ch==='.')continue;g.fillStyle=tint||SPR.pal[ch];g.fillRect(x,y,1,1)}return c}
const SP={};
for(const who of ['knight','rev']){SP[who]={ax:SPR[who].ax};for(const k in SPR[who]){if(k==='ax')continue;SP[who][k]=sprite(SPR[who][k]);SP[who][k+'W']=sprite(SPR[who][k],'#fff8e8')}}
SP.ghost=sprite(SPR.knight.idle,'#5f858c');
const SHADOW=(()=>{const c=mk(24,5),g=c.getContext('2d');g.fillStyle='rgba(0,0,0,.5)';for(let y=0;y<5;y++)for(let x=0;x<24;x++){const dx=(x-11.5)/12,dy=(y-2)/2.5;if(dx*dx+dy*dy<=1)g.fillRect(x,y,1,1)}return c})();

/* backdrop: dithered dusk, low moon, two layers of ruined spires, fog */
const BG=mk(VW,VH);{
 const g=BG.getContext('2d'),img=g.createImageData(VW,VH),d=img.data;
 const put=(x,y,c)=>{if(x<0||y<0||x>=VW||y>=VH)return;const i=(y*VW+x)*4;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255};
 const band=['#08070d','#0e0c15','#15111e','#1e1726','#2a1d2b','#3a242d','#4a2b2a','#5a3326'].map(rgb);
 for(let y=0;y<VH;y++){const t=Math.min(1,y/116)*(band.length-1),i=Math.floor(t),f=t-i;for(let x=0;x<VW;x++)put(x,y,band[Math.min(band.length-1,dith(x,y,f)?i+1:i)])}
 const r=RND(7);
 for(let i=0;i<70;i++){const x=r()*VW|0,y=r()*70|0;put(x,y,rgb(r()<.2?'#cfc6b4':'#6e6676'))}
 const mx=306,my=40,mr=13,moon=rgb('#d9d1bf'),mdk=rgb('#a59c8a'),halo=rgb('#2c2534');
 for(let y=-24;y<=24;y++)for(let x=-24;x<=24;x++){const dd=Math.hypot(x,y);if(dd<=mr){const shade=(x*.6+y*.8)/mr>.35;put(mx+x,my+y,shade?mdk:moon)}else if(dd<22&&dith(mx+x,my+y,(22-dd)/9*.5))put(mx+x,my+y,halo)}
 for(const [cx,cy,cr] of [[-4,-3,2],[3,4,3],[5,-5,1],[-6,5,1]])for(let y=-cr;y<=cr;y++)for(let x=-cr;x<=cr;x++)if(x*x+y*y<=cr*cr)put(mx+cx+x,my+cy+y,mdk);
 g.putImageData(img,0,0);
 const far='#1b1622',near='#100d14',win='#6a3420';
 const block=(x,y,w,c)=>{g.fillStyle=c;g.fillRect(x,y,w,120-y)};
 const spire=(cx,base,h,w,c)=>{g.fillStyle=c;for(let i=0;i<h;i++){const hw=Math.max(0,Math.round(w/2*(1-i/h)));g.fillRect(cx-hw,base-i,hw*2+1,1)}};
 for(const [x,y,w] of [[0,94,384],[14,72,30],[44,60,48],[62,40,10],[96,68,30],[134,82,22],[222,78,44],[260,54,16],[296,86,34],[336,66,20],[358,90,26]])block(x,y,w,far);
 spire(67,40,20,10,far);spire(268,54,18,16,far);spire(346,66,14,20,far);spire(29,72,12,30,far);spire(110,68,10,30,far);spire(244,78,8,44,far);
 g.fillStyle=win;for(const [x,y] of [[66,50],[66,58],[266,64],[268,72],[51,72],[80,74],[344,76]])g.fillRect(x,y,1,2);
 g.fillStyle=near;
 g.fillRect(0,40,12,80);g.fillRect(12,52,4,68);for(let i=0;i<12;i++)g.fillRect(i,36+((i*7)%5),1,4);
 g.fillRect(372,46,12,74);g.fillRect(368,58,4,62);for(let i=372;i<384;i++)g.fillRect(i,42+((i*5)%6),1,4);
 for(let x=0;x<VW;x++){const h=4+Math.round(3*Math.sin(x*.07)+2*Math.sin(x*.23+1));g.fillRect(x,112-h,1,h+8)}
 const fogC='#2a2431';g.fillStyle=fogC;for(let y=92;y<114;y++){const t=1-Math.abs(y-104)/12;for(let x=0;x<VW;x++)if(dith(x,y,t*.42))g.fillRect(x,y,1,1)}
 g.fillStyle='#0c0a10';g.fillRect(0,114,VW,VH-114);
}

/* stone slabs: cold slate on your side, scorched stone on theirs */
const TPAL={blue:{base:'#3a4352',lt:'#56627a',dk:'#262c38',lipT:'#1f2430',lip:'#161a22',crack:'#1a1e27',acc:'#3f5a52'},
            red:{base:'#4a2b2c',lt:'#6a3d38',dk:'#311c1d',lipT:'#261415',lip:'#1a0e0f',crack:'#1d1011',acc:'#9a3d1e'}};
function makeTile(side,seed){
 const P=TPAL[side],c=mk(46,26),g=c.getContext('2d'),r=RND(seed);
 const px=(x,y,col)=>{g.fillStyle=col;g.fillRect(x,y,1,1)};
 g.fillStyle=P.base;g.fillRect(0,0,46,20);
 for(let i=0;i<70;i++)px(1+r()*44|0,1+r()*18|0,r()<.5?P.lt:P.dk);
 g.fillStyle=P.lt;g.fillRect(0,0,46,1);g.fillRect(0,0,1,20);
 g.fillStyle=P.dk;g.fillRect(0,19,46,1);g.fillRect(45,0,1,20);
 let cx=6+r()*34|0,cy=2+r()*6|0;for(let i=0;i<9;i++){px(cx,cy,P.crack);cx+=r()<.5?1:(r()<.5?0:-1);cy+=1;if(cy>17)break}
 for(let i=0;i<4;i++)px(2+r()*42|0,2+r()*16|0,P.acc);
 g.fillStyle=P.lipT;g.fillRect(0,20,46,1);g.fillStyle=P.lip;g.fillRect(0,21,46,5);
 g.fillStyle=P.crack;for(let x=8+(r()*6|0);x<44;x+=11+(r()*4|0))g.fillRect(x,21,1,5);
 return c;
}
const TILES={blue:[0,1,2,3].map(i=>makeTile('blue',11+i)),red:[0,1,2,3].map(i=>makeTile('red',31+i))};
const warnImg=(()=>{const mkw=(fn,col)=>{const c=mk(46,20),g=c.getContext('2d');g.fillStyle=col;for(let y=0;y<20;y++)for(let x=0;x<46;x++)if(fn(x,y))g.fillRect(x,y,1,1);return c};
 return{a:mkw((x,y)=>(x+y)%2===0,'#ff6a1a'),b:mkw((x,y)=>(x+y)%2===1,'#ff6a1a'),s:mkw(()=>true,'#ff7a2a'),edge:mkw((x,y)=>x===0||y===0||x===45||y===19,'#ffd27a')}})();

/* 3x5 pixel font */
const FONT={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111',
A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',
'!':'010010010000010','+':'000010111010000','-':'000000111000000','.':'000000000000010','/':'001001010100100','×':'000101010101000',' ':'000000000000000'};
function textW(s,k=1){return s.length*4*k-k}
function text(s,x,y,col,k=1,align='left',outline='#0b090e'){
 s=String(s).toUpperCase();const w=textW(s,k);x=Math.round(align==='center'?x-w/2:align==='right'?x-w:x);y=Math.round(y);
 const glyphs=(ox,oy,c)=>{X.fillStyle=c;for(let i=0;i<s.length;i++){const f=FONT[s[i]]||FONT[' '];for(let p=0;p<15;p++)if(f[p]==='1')X.fillRect(ox+i*4*k+(p%3)*k,oy+((p/3)|0)*k,k,k)}};
 if(outline)for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1],[1,1]])glyphs(x+dx,y+dy,outline);
 glyphs(x,y,col);
}

/* pixel primitives */
const dot=(x,y,c,s=1)=>{X.fillStyle=c;X.fillRect(Math.round(x),Math.round(y),s,s)};
function arcPx(cx,cy,r,a0,a1,col,s=2){const n=Math.max(4,Math.ceil(Math.abs(a1-a0)*r/1.5));for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;dot(cx+Math.cos(a)*r-s/2,cy+Math.sin(a)*r-s/2,col,s)}}
function ellPx(cx,cy,rx,ry,col){const n=Math.ceil((rx+ry)*2);for(let i=0;i<n;i++){const a=i/n*Math.PI*2;dot(cx+Math.cos(a)*rx,cy+Math.sin(a)*ry,col)}}
function flame(cx,base,h,p,seed){const r=RND(seed);for(let i=-9;i<=9;i++){const hh=Math.max(0,h*(1-Math.abs(i)/10)*(.6+r()*.5)*(1-p*.8));for(let j=0;j<hh;j++){const t=j/Math.max(1,hh);const col=t<.25?'#fff1b8':t<.5?'#ffb040':t<.8?'#e0521c':'#6a1c14';dot(cx+i,base-j,col)}}}

/* ambient embers */
const AMB=[...Array(36)].map((_,i)=>{const r=RND(100+i);return{x:r()*VW,y:60+r()*150,v:.006+r()*.012,ph:r()*6}});
let lastGt=0,lagP=200,lagE=600;

function render(){
 const dg=Math.min(50,Math.max(0,gt-lastGt));lastGt=gt;
 X.globalAlpha=1;X.drawImage(BG,0,0);
 for(const a of AMB){a.y-=a.v*dg;a.x+=Math.sin(gt/900+a.ph)*.02*dg;if(a.y<20){a.y=210;a.x=Math.random()*VW}if((gt/120+a.ph*10|0)%7)dot(a.x,a.y,a.y>110?'#ff9a3c':'#c25a24')}
 const sh=S.shake*trauma*trauma*6;X.save();X.translate(Math.round((Math.random()*2-1)*sh),Math.round((Math.random()*2-1)*sh));
 // board
 for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const blue=c<3,x=x0+c*tw+1,y=y0+r*th;X.drawImage(TILES[blue?'blue':'red'][(c*7+r*3)%4],x,y);
  if(blue&&c===P.c&&r===P.r){X.globalAlpha=.16;X.fillStyle='#c8d6f0';X.fillRect(x,y,46,20);X.globalAlpha=1;X.fillStyle='#8fa6c8';X.fillRect(x+1,y+1,44,1)}
  if(tileFlash[c][r]>0){X.globalAlpha=tileFlash[c][r]*.5;X.fillStyle='#fff';X.fillRect(x,y,46,20);X.globalAlpha=1}}
 for(const w of warns){const p=w.t/w.dur,late=p>.82,on=Math.sin(w.t/(70-50*p))>0;for(const [c,r] of w.tiles){const x=x0+c*tw+1,y=y0+r*th;X.globalAlpha=late?.7:.55;X.drawImage(late?warnImg.s:on?warnImg.a:warnImg.b,x,y);X.globalAlpha=1;if(late)X.drawImage(warnImg.edge,x,y)}}
 const sid=hand[sel];
 if(S.preview&&sid&&CARDS[sid].heal!==1){const off=(gt/60|0);X.fillStyle='#e0bf62';for(const [c,r] of cardTiles(sid,P.c,P.r)){const x=x0+c*tw+1,y=y0+r*th;for(let i=0;i<132;i++){if(((i+off)>>2)%2)continue;let px,py;if(i<46){px=x+i;py=y}else if(i<66){px=x+45;py=y+i-46}else if(i<112){px=x+45-(i-66);py=y+19}else{px=x;py=y+19-(i-112)}X.fillRect(px,py,1,1)}X.globalAlpha=.12;X.fillRect(x,y,46,20);X.globalAlpha=1}}
 // actors
 const ents=[];
 for(const g of ghosts){X.globalAlpha=g.a*.5;const gi=SP.ghost;X.drawImage(gi,Math.round(tx(g.x)-SP.knight.ax),Math.round(ty(g.y)-gi.height+2));X.globalAlpha=1}
 ents.push({y:P.y,d:()=>{
  const bb=Math.sin(P.bonk*Math.PI)*P.bonk,px=Math.round(tx(P.x)+P.bdx*bb*4+P.lunge*5),py=Math.round(ty(P.y)+P.bdy*bb*3);
  X.drawImage(SHADOW,px-12,py-2);
  let f='idle';if(P.inv>650)f='hurt';else if(P.pst===1)f='parry';else if(P.lunge>.3)f='attack';else if((gt/480|0)%2)f='idle2';
  if(P.inv>0&&P.inv<=650&&(P.inv/70|0)%2)return;
  const img=SP.knight[P.inv>720?f+'W':f],sx=S.squash?P.sx:1,sy=S.squash?P.sy:1,w=Math.round(img.width*sx),h=Math.round(img.height*sy);
  X.drawImage(img,Math.round(px-SP.knight.ax*sx),py-h+2,w,h);
  if(P.pst===1){const a=Math.max(.3,P.pt/S.parryWin);X.globalAlpha=a;arcPx(px+8,py-22,12,-1.2,1.2,'#bfeaff',1);X.globalAlpha=1}
  else if(P.pst===2){X.fillStyle='#6b6478';for(let i=0;i<3;i++)X.fillRect(px-3+i*3,py-34,1,1)}
 }});
 if(!E.dead||E.dead>0){ents.push({y:E.y,d:()=>{
  const ex=Math.round(tx(E.x)+E.kb*4),ey=Math.round(ty(E.y));
  let f='idle';if(E.dead>0||E.broken>0)f='broken';else if(E.kb>.4)f='hurt';else if(E.swing>0)f='strike';else if(E.charge>0)f='windup';else if((gt/560|0)%2)f='idle2';
  const img=SP.rev[E.flash>.3?f+'W':f];
  if(E.dead>0)X.globalAlpha=Math.max(0,E.dead/1000);
  X.drawImage(SHADOW,ex-12,ey-2);X.drawImage(img,ex-SP.rev.ax,ey-img.height+2);X.globalAlpha=1;
  if(E.dead>0)return;
  if(E.charge>0&&(gt/60|0)%2){dot(ex-8,ey-27,'#ffe08a');dot(ex-5,ey-27,'#ffe08a')}
  if(S.posture&&(E.post>0||E.broken>0)){const bw=36,f2=E.post/100,brk=E.broken>0,by=ey-img.height-4;X.fillStyle='#0b090e';X.fillRect(ex-bw/2-1,by-1,bw+2,5);X.fillStyle='#231d26';X.fillRect(ex-bw/2,by,bw,3);
   X.fillStyle=brk?((gt/90|0)%2?'#e0402c':'#e0bf62'):(f2>.7?'#e0702a':'#d9b45a');const fw=Math.round(bw*f2);X.fillRect(Math.round(ex-fw/2),by,fw,3);X.fillStyle='#fff3d0';X.fillRect(ex,by-1,1,5)}
  if(E.broken>0)for(let k=0;k<3;k++){const a=gt/260+k*2.09;dot(ex-2+Math.cos(a)*9,ey-30+Math.sin(a)*2,'#e0bf62',2)}
 }})}
 ents.sort((a,b)=>a.y-b.y).forEach(e=>e.d());
 // effects
 for(const f of fx){const p=f.t/f.dur;X.globalAlpha=Math.max(0,1-p*.9);
  if(f.k==='slash'){
   if(f.id==='wide'){const c=f.tiles[0][0],cx=tx(c)-8,cy=ty(1)-14,a1=-1.15+2.3*Math.min(1,p*2.4);arcPx(cx,cy,34,Math.max(-1.15,a1-1.3),a1,'#e0bf62',2);arcPx(cx,cy,32,Math.max(-1.15,a1-.8),a1,'#fff8e0',2)}
   else if(f.id==='long'){const c0=f.tiles[0][0],c1=f.tiles[f.tiles.length-1][0],r=f.tiles[0][1],y=ty(r)-16,xa=tx(c0)-26,xb=xa+(tx(c1)+20-xa)*Math.min(1,p*3);X.fillStyle='#e0bf62';X.fillRect(xa,y-2,xb-xa,5);X.fillStyle='#fff8e0';X.fillRect(xa,y-1,xb-xa,3);X.fillRect(xb,y,3,1)}
   else for(const [c,r] of f.tiles){const cx=tx(c)-10,cy=ty(r)-15,a1=-1.4+2.8*Math.min(1,p*2.5);arcPx(cx,cy,15,Math.max(-1.4,a1-1.5),a1,'#e0bf62',2);arcPx(cx,cy,13,Math.max(-1.4,a1-.9),a1,'#fff8e0',2)}}
  if(f.k==='beam'){const y=ty(f.r)-17,xa=tx(f.c0)+10,xb=f.c1>=COLS?VW:tx(f.c1);X.fillStyle='#c2401c';X.fillRect(xa,y-3,xb-xa,7);X.fillStyle='#ff9a3c';X.fillRect(xa,y-2,xb-xa,5);X.fillStyle='#fff1b8';X.fillRect(xa,y-1,xb-xa,2);const r=RND(f.t|0);for(let i=0;i<14;i++)dot(xa+r()*(xb-xa),y+(r()*12-6),'#ffb040')}
  if(f.k==='bomb'){X.globalAlpha=1;const x=tx(f.c0+(f.c1-f.c0)*p),y=ty(f.r0)-16-Math.sin(p*Math.PI)*38;X.fillStyle='#0b090e';X.fillRect(x-3,y-3,7,7);X.fillStyle='#6a4030';X.fillRect(x-2,y-2,5,5);X.fillStyle='#8f5a40';X.fillRect(x-2,y-2,2,2);dot(x+1,y-5,(gt/50|0)%2?'#ffe08a':'#ff8a2a',2)}
  if(f.k==='flame'){X.globalAlpha=1;flame(tx(f.c),ty(f.r)+1,f.big?30:22,p,f.seed||1)}
  if(f.k==='ring')ellPx(f.x,f.y,22*p+3,11*p+2,`rgb(${f.col})`);
  if(f.k==='parry'){X.globalAlpha=1-p;for(let k=0;k<8;k++){const a=k*.785+.39,r1=3+6*p,r2=r1+10*(1-p*.5);for(let t=r1;t<r2;t++)dot(f.x+Math.cos(a)*t,f.y+Math.sin(a)*t,k%2?'#e0bf62':'#fffbe8')}dot(f.x-2,f.y-2,'#ffffff',4)}
  X.globalAlpha=1}
 for(const p of parts){X.fillStyle=`rgba(${p.col},${Math.max(0,p.life/p.max)})`;const s=p.sz>1.4?2:1;X.fillRect(Math.round(p.x),Math.round(p.y),s,s)}
 for(const n of nums){const p=n.t/700;X.globalAlpha=Math.min(1,(1-p)*2);const big=/!$/.test(n.txt);text(n.txt,n.x,n.y-p*14,n.col,big?2:1,'center');X.globalAlpha=1}
 X.restore();
 // HUD: your health top-left, the revenant's bar along the bottom, souls style
 lagP=lagP>P.hp?Math.max(P.hp,lagP-Math.max(.25,(lagP-P.hp)*.03)):P.hp;lagE=lagE>E.hp?Math.max(E.hp,lagE-Math.max(.4,(lagE-E.hp)*.03)):E.hp;
 const bar=(x,y,w,h,v,lag,max)=>{X.fillStyle='#0b090e';X.fillRect(x-1,y-1,w+2,h+2);X.fillStyle='#1d171f';X.fillRect(x,y,w,h);X.fillStyle='#d9b45a';X.fillRect(x,y,Math.round(w*lag/max),h);X.fillStyle='#8a2226';X.fillRect(x,y,Math.round(w*v/max),h);X.fillStyle='#c4443a';X.fillRect(x,y,Math.round(w*v/max),1)};
 bar(8,8,100,4,Math.max(0,P.hp),lagP,P.max);text(Math.max(0,P.hp),112,8,P.inv>0?'#ff8a7a':'#d8cfbf');
 if(P.rec>0||buf.length)text(buf.length?'BUFFERED '+buf.length:'RECOVERING',8,16,'#d9b45a');
 if(!E.dead||E.dead>0){text('ASHEN REVENANT',72,196,'#d8cfbf');bar(72,203,240,3,Math.max(0,E.hp),lagE,E.max);text(Math.max(0,E.hp),316,201,'#a39a8c',1,'left')}
 if(bannerMsg){const b=bannerMsg,p=b.t/1100;X.globalAlpha=Math.min(1,(1-p)*3);X.fillStyle='rgba(8,7,12,.6)';X.fillRect(0,32,VW,20);X.fillStyle='rgba(224,191,98,.35)';X.fillRect(0,32,VW,1);X.fillRect(0,51,VW,1);text(b.txt,VW/2,37,'#e0bf62',2,'center');X.globalAlpha=1}
 // blit, nearest-neighbour
 ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;ctx.drawImage(scr,0,0,cv.width,cv.height);
}
