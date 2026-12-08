/* Card info popup: a small looping demo of what a card does. Owner: lead.
   CardInfo.show(entry) opens it (or swaps the card), CardInfo.hide() closes it, CardInfo.open says whether it is up.
   CardInfo.mini(entry, anchorEl, {above}) shows just the demo, small, under (or above) anchorEl; it takes no input and CardInfo.open stays
   false. CardInfo.mini(null) hides it. The card reward screen uses it for the focused card.
   Needs window.Engine (cardDef, iconOf, stance, charKey, anim). Draws the current character from its sheet
   (CONTENT.charSprites), falling back to window.ASSET.knight. */
window.CardInfo=(()=>{
const W=380,H=176,TW=60,TH=33,FW=58,FH=25,X0=10,Y0=70,COLS=6,ROWS=3,LOOP=2100,T_ACT=560;
let el=null,cv=null,g=null,entry=null,raf=0,t0=0,isOpen=false,miniAt=null,miniUp=false;
const sheet=new Image();sheet.src=(window.ASSET&&ASSET.knight&&ASSET.knight.src)||'';
const K=window.ASSET&&ASSET.knight,FI=K?Object.fromEntries(K.frames.map((n,i)=>[n,i])):{};
const SHEETS={};   // character key -> {meta, fi, img}
function sheetFor(){const key=window.Engine&&Engine.charKey,cs=key&&((window.CONTENT||{}).charSprites||{})[key];if(!cs)return null;
 let e=SHEETS[key];if(!e){e=SHEETS[key]={meta:cs,fi:Object.fromEntries(cs.frames.map((n,i)=>[n,i])),img:new Image()};e.img.src=cs.sheet}
 return e.img.complete&&e.img.naturalWidth?e:null}
const tx=c=>X0+(c+.5)*TW,ty=r=>Y0+r*TH+19;
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function build(){
 el=document.createElement('div');el.className='cinfo';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-label','Card info');
 el.innerHTML='<div class="cinfo-head"><img class="cinfo-ico" alt=""><b class="cinfo-name"></b><span class="cinfo-cost"></span></div><canvas class="cinfo-cv" width="'+W+'" height="'+H+'"></canvas><p class="cinfo-txt"></p><p class="cinfo-hint"><span class="kbonly"><kbd>I</kbd> or <kbd>Esc</kbd> close</span><span class="padonly"><i class="xb sh">Y</i> or <i class="xb b">B</i> close</span></p>';
 (document.getElementById('fig')||document.body).appendChild(el);
 cv=el.querySelector('canvas');g=cv.getContext('2d');g.imageSmoothingEnabled=false;
 el.addEventListener('pointerdown',e=>{if(miniAt)return;e.preventDefault();e.stopPropagation();hide()});
}
/* tiles the card covers from a player tile, same rules as the engine */
function tilesFor(d,c,r){
 let t;switch(d.shape){case 'ahead1':t=[[c+1,r]];break;case 'ahead2':t=[[c+1,r],[c+2,r]];break;case 'column':t=[[c+1,0],[c+1,1],[c+1,2]];break;
  case 'row':t=[];for(let k=c+1;k<COLS;k++)t.push([k,r]);break;case 'lob3':t=[[c+3,r]];break;case 'lob2':t=[[c+2,r]];break;case 'self':t=[];break;
  default:t=(d.tiles||[]).map(([dc,dr])=>[c+dc,r+dr])}
 return t.filter(([x,y])=>x>=0&&x<COLS&&y>=0&&y<ROWS);
}
/* pick a knight column and a dummy tile that show the card at its best */
function stage(d){
 const r=1,step=d.step||0;let best=null;
 for(const c0 of [2,1,0]){const c=Math.max(0,Math.min(2,c0+step)),t=tilesFor(d,c,r).filter(([x])=>x>=3);if(t.length){const same=t.filter(([,y])=>y===r);const pool=same.length?same:t;const dm=pool.reduce((a,b)=>b[0]>a[0]?b:a);best={c0,c,tiles:tilesFor(d,c,r),dummy:dm};break}}
 if(!best){const c0=step<0?2:1;best={c0,c:Math.max(0,Math.min(2,c0+step)),tiles:tilesFor(d,Math.max(0,Math.min(2,c0+step)),r),dummy:[4,1]}}
 best.r=r;return best;
}
let D=null,ST=null;
function summary(d){
 const head=[],fx=[];
 if(d.unplayable)head.push('Cannot be played');
 if(d.dmg)head.push(`${d.dmg}${d.hits>1?' ×'+d.hits:''} damage`);
 if(d.area&&d.area!=='self')head.push(d.area);
 if(d.heal)fx.push(`Heal ${d.heal}.`);
 if(d.guard)fx.push(`${Math.round(d.guard*100)}% guard for ${((d.guardMs||1500)/1000).toFixed(1).replace(/\.0$/,'')} s.`);
 if(d.energy&&window.Engine&&Engine.energyOn)fx.push(`+${d.energy} energy.`);
 if(d.calm)fx.push('Clear your posture.');
 if(d.flask)fx.push(`+${d.flask} flask.`);
 if(d.posture)fx.push(`+${d.posture} posture.`);
 if(d.step)fx.push(d.step>0?'Steps forward first.':'Steps back first.');
 if(d.vsBroken&&d.vsBroken!==1)fx.push(`×${d.vsBroken} vs a broken enemy.`);
 if(d.exhaust)fx.push('Exhaust.');
 const rules=d.text?esc(d.text):fx.join(' ');
 const melee=(d.anim==='slash'||d.anim==='thrust')&&d.dmg>0;
 return [head.join(' · '),rules&&`<span class="cinfo-rules">${rules}</span>`,melee&&'<span class="cinfo-rules">Guard + this card in the enemy\'s row: blink strike.</span>'].filter(Boolean).join('<br>');
}
function show(e){
 if(!e)return;if(!el)build();if(miniAt){miniAt=null;el.classList.remove('cinfo-mini');el.style.left=el.style.top=el.style.width=''}
 const d=window.Engine&&Engine.cardDef(e);if(!d)return;
 entry=e;D=d;ST=stage(d);t0=performance.now();
 el.querySelector('.cinfo-ico').src=Engine.iconOf(e);
 el.querySelector('.cinfo-name').textContent=d.n;
 el.querySelector('.cinfo-cost').textContent=d.unplayable?'–':String(d.cost);
 el.querySelector('.cinfo-txt').innerHTML=summary(d);
 el.style.setProperty('--c',d.c||'#e0bf62');
 el.hidden=false;isOpen=true;cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
}
function hide(){if(!el)return;el.hidden=true;isOpen=false;entry=null;cancelAnimationFrame(raf);if(miniAt){miniAt=null;el.classList.remove('cinfo-mini');el.style.left=el.style.top=el.style.width=''}}
function mini(e,anchor,o){
 if(isOpen)return;if(!e||!anchor){if(miniAt)hide();return}if(!el)build();
 const d=window.Engine&&Engine.cardDef(e);if(!d){if(miniAt)hide();return}
 if(entry!==e){entry=e;D=d;ST=stage(d);t0=performance.now()}
 miniAt=anchor;miniUp=!!(o&&o.above);el.classList.add('cinfo-mini');el.style.setProperty('--c',d.c||'#e0bf62');place();el.hidden=false;
 cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
}
/* the mini player sits just under its card; re-placed each frame so it follows the card's own animations */
function place(){
 if(!miniAt)return;if(!miniAt.isConnected){hide();return}
 const f=el.offsetParent||el.parentNode,fr=f.getBoundingClientRect(),r=miniAt.getBoundingClientRect(),w=Math.max(r.width*1.12,96);
 el.style.width=w+'px';el.style.left=(r.left-fr.left+r.width/2)+'px';el.style.top=(miniUp?r.top-fr.top-el.offsetHeight-6:r.bottom-fr.top+6)+'px';
}

/* ---------- drawing ---------- */
const px=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
function knightFrame(name,x,y){
 const e=sheetFor(),A=window.Engine&&Engine.anim;
 if(e){let i=e.fi[name];if(i==null&&A)i=e.fi[A.oldName(name)];if(i==null)i=e.fi['s'+((window.Engine&&Engine.stance)||'2')+'_idle0']||0;const m=e.meta,cc=m.cols||1e9;
  g.drawImage(e.img,(i%cc)*m.w,Math.floor(i/cc)*m.h,m.w,m.h,Math.round(x-m.ax),Math.round(y-m.foot),m.w,m.h);return}
 if(!K||!sheet.complete)return;let i=FI[name];if(i==null&&A)i=FI[A.oldName(name)];if(i==null)i=FI['s0_idle0']||0;const cc=K.cols||1e9;
 g.drawImage(sheet,(i%cc)*K.w,Math.floor(i/cc)*K.h,K.w,K.h,Math.round(x-K.ax),Math.round(y-K.foot),K.w,K.h);
}
function dummy(x,y,flash,shake){
 x+=shake;const wood=flash?'#fff8e8':'#6b4a2c',dark=flash?'#fff':'#3a2718',straw=flash?'#fff8e8':'#c9a24a',sack=flash?'#fff':'#a98a5a';
 px(x-14,y-2,28,3,'rgba(0,0,0,.35)');
 px(x-2,y-40,4,40,wood);px(x-1,y-40,1,40,dark);                // post
 px(x-13,y-30,26,3,wood);px(x-13,y-28,26,1,dark);              // crossbar
 px(x-7,y-32,14,16,straw);px(x-7,y-20,14,2,dark);px(x-5,y-30,1,10,'rgba(0,0,0,.18)');px(x+3,y-29,1,9,'rgba(0,0,0,.18)');
 px(x-6,y-46,12,10,sack);px(x-6,y-37,12,1,dark);px(x-3,y-43,2,2,dark);px(x+2,y-43,2,2,dark);   // head
}
function tile(c,r){
 const x=X0+c*TW+1,y=Y0+r*TH,mine=c<3;
 px(x,y,FW,FH,mine?'#3e4f5c':'#5a3430');px(x,y,FW,1,mine?'#6e8796':'#8a4a3e');px(x,y+FH,FW,4,mine?'#222c34':'#331d1b');
}
function dashed(c,r,col,t){
 const x=X0+c*TW+1,y=Y0+r*TH,per=2*(FW+FH),off=(t/60|0);g.fillStyle=col;
 for(let i=0;i<per;i++){if(((i+off)>>2)%2)continue;let a=i,qx,qy;if(a<FW){qx=x+a;qy=y}else if((a-=FW)<FH){qx=x+FW-1;qy=y+a}else if((a-=FH)<FW){qx=x+FW-1-a;qy=y+FH-1}else{a-=FW;qx=x;qy=y+FH-1-a}g.fillRect(qx,qy,1,1)}
}
function crescent(cx,cy,rx,ry,a0,a1,col){for(let a=a0;a<a1;a+=.035){const x=cx+Math.cos(a)*rx,y=cy+Math.sin(a)*ry;px(x,y,2,2,col);px(x-Math.cos(a)*3,y-Math.sin(a)*3,1,1,'#fff6d8')}}
function flame(c,r,p,big){const x=tx(c),y=ty(r)-4,h=(big?26:18)*(1-p*.6);for(let k=0;k<9;k++){const ox=((k*37)%17)-8,oh=h*(.5+((k*13)%7)/12);px(x+ox,y-oh*(1-p)-2,3,oh*.6,k%3?'#ff8a2a':'#ffd77a')}px(x-12,y-1,24,3,'#ec6418')}
function numText(s,x,y,col){g.font='bold 12px "Pixelify Sans",ui-monospace,monospace';g.textAlign='center';g.fillStyle='#0b090e';g.fillText(s,x+1,y+1);g.fillStyle=col;g.fillText(s,x,y)}
function loop(now){
 if(!isOpen&&!miniAt)return;raf=requestAnimationFrame(loop);place();
 const d=D,st=ST,t=(now-t0)%LOOP,act=t-T_ACT;
 g.clearRect(0,0,W,H);
 for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++)tile(c,r);
 // where the card reaches
 if(t<T_ACT+120)for(const [c,r] of st.tiles)dashed(c,r,'#e6bb55',t);
 if(d.step&&t<T_ACT){const ax=tx(st.c0)+(d.step>0?18:-18),ay=ty(st.r)-50;numText(d.step>0?'→':'←',ax,ay,'#c8f2e6')}
 // knight position (steps right before the action)
 const kc=t<T_ACT-140?st.c0:st.c,stepP=Math.max(0,Math.min(1,(t-(T_ACT-140))/120)),kx=tx(st.c0)+(tx(st.c)-tx(st.c0))*(d.step?stepP:0),ky=ty(st.r);
 const A=window.Engine&&Engine.anim,an=d.anim||'slash',seq=(A&&A.seq[an])||[],sp='s'+((window.Engine&&Engine.stance)||'0')+'_';
 let f=sp+'idle'+((now/160|0)%6),acc=0;const a0=act+((A&&A.strike[an])||0);   // the animation starts early so its strike frame lands on the hit
 if(a0>=0&&!d.unplayable)for(const [n,ms] of seq){if(a0<acc+ms){f=/_rec\d$/.test(n)?sp+n:n;break}acc+=ms}
 // dummy reaction
 const lob=d.fx==='lob'||/^lob/.test(d.shape||''),hitAt=lob?380:0,hits=Math.max(1,d.hits||1);
 let flash=false,shake=0;const hitT=[];for(let h=0;h<hits;h++)hitT.push(hitAt+90*h);
 const hitsDummy=d.dmg>0&&st.tiles.some(([c,r])=>c===st.dummy[0]&&r===st.dummy[1]);
 if(hitsDummy)for(const h of hitT){const k=act-h;if(k>=0&&k<110){flash=k<60;shake=(k<80?((k/20|0)%2?2:-2):0)}}
 const ents=[[ky,()=>{knightFrame(f,kx,ky)}],[ty(st.dummy[1]),()=>dummy(tx(st.dummy[0]),ty(st.dummy[1]),flash,shake)]];
 ents.sort((a,b)=>a[0]-b[0]).forEach(e=>e[1]());
 if(!d.unplayable&&act>=0){
  const col=d.c||'#e0bf62';
  // effects
  if(d.dmg>0){
   for(const h of hitT){const k=act-h+hitAt;if(k<0)continue;
    if(lob){const p=Math.min(1,(act)/380),[lc,lr]=st.tiles[0]||st.dummy,sx=kx+10,sy=ky-40,ex=tx(lc),ey=ty(lr)-6;if(p<1){const x=sx+(ex-sx)*p,y=sy+(ey-sy)*p-Math.sin(p*Math.PI)*40;px(x-2,y-2,5,5,'#2a1a10');px(x-1,y-1,3,3,'#ff8a2a')}
     else{const q=(act-380)/320;if(q<1)for(const [c,r] of st.tiles)flame(c,r,q,true)}break}
    if(d.shape==='row'||d.fx==='beam'){const q=(act-90*hitT.indexOf(h))/180;if(q>=0&&q<1){const y=ky-30,x1=hitsDummy?tx(st.dummy[0]):X0+COLS*TW;g.globalAlpha=1-q;px(kx+18,y-2,x1-kx-18,5,'#c2501c');px(kx+18,y-1,x1-kx-18,3,'#ffb347');px(kx+18,y,x1-kx-18,1,'#fff1c0');g.globalAlpha=1}continue}
    const q=(act-90*hitT.indexOf(h))/200;if(q<0||q>=1)continue;g.globalAlpha=q>.6?(1-q)/.4:1;
    if(d.fx==='burst')for(const [c,r] of st.tiles)flame(c,r,q,false);
    else if(d.fx==='wide'){for(const [c,r] of st.tiles)crescent(tx(c)-10,ty(r)-26,14,20,-1.3,-1.3+2.6*Math.min(1,q*2.5),col)}
    else if(d.fx==='thrust'){const y=ky-30,xa=kx+20,xb=xa+(Math.max(...st.tiles.map(([c])=>tx(c)))-xa+16)*Math.min(1,q*3);px(xa,y-1,xb-xa,4,'#8c5a22');px(xa,y,xb-xa-6,2,'#fff1c0')}
    else for(const [c,r] of st.tiles)crescent(tx(c)-10,ty(r)-26,16,22,-1.4,-1.4+2.8*Math.min(1,q*2.5),col);
    g.globalAlpha=1}
   if(hitsDummy){const last=hitT[hitT.length-1],k=act-last;if(k>=0&&k<900){const dm=tx(st.dummy[0]),dy=ty(st.dummy[1])-58-k*.02;g.globalAlpha=Math.min(1,(900-k)/250);numText(hits>1?`${d.dmg} ×${hits}`:String(d.dmg),dm,dy,'#f3ecdc');g.globalAlpha=1}}
  }
  // self effects
  const k=act;
  if(d.heal&&k<900){g.globalAlpha=Math.min(1,(900-k)/250);for(let i=0;i<8;i++){const a=i*.785,y=ky-20-((k/6+i*9)%40);px(kx-14+((i*11)%28),y,2,2,'#b9e07a')}numText('+'+d.heal,kx,ky-70-k*.02,'#b9e07a');g.globalAlpha=1}
  if(d.guard&&k<1300){const p=Math.min(1,k/300);g.globalAlpha=.9-.5*(k/1300);g.strokeStyle='#9fc6d6';g.lineWidth=2;g.beginPath();g.ellipse(kx,ky-30,10+12*p,20+12*p,0,0,6.283);g.stroke();g.globalAlpha=1;numText(Math.round(d.guard*100)+'% GUARD',kx,ky-74,'#9fc6d6')}
  let yy=ky-(d.heal||d.guard?88:72);
  if(d.energy&&k<900){numText('+'+d.energy+' EN',kx,yy-k*.02,'#ffcf7a');yy-=14}
  if(d.flask&&k<900){numText('+'+d.flask+' FLASK',kx,yy-k*.02,'#e6bb55')}
 }
 if(d.unplayable){g.globalAlpha=.85;numText('UNPLAYABLE',W/2,40,'#b9a3c9');g.globalAlpha=1}
}
return {show,hide,mini,get open(){return isOpen},get mini_(){return !!miniAt},get entry(){return entry}};
})();
