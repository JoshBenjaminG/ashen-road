/* Full-stage pixel transitions between floors. Owner: lead.
   Transitions.run(mid, {style, ms}) is one pass: it freezes a snapshot of the stage as it is, calls mid() at once
   (so the new floor is already live underneath), then wipes the snapshot away cell by cell in the style's order.
   Style and speed come from the rack (Engine.setting('trans'), Engine.setting('transMs')) unless given. */
window.Transitions=(()=>{
const VW=480,VH=270,CELL=8,GW=Math.ceil(VW/CELL),GH=Math.ceil(VH/CELL);
const INK='#0b090e',INK2='#16131a',GOLD='#e0bf62',GOLD2='#8a6a2a',EMB=['#fff1c0','#ffb347','#ec6418','#86262a'];
let cv=null,g=null,busy=false;
const B4=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
const hash=(x,y)=>{let h=(x*374761393+y*668265263)^0x5bd1e995;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296};
// smooth-ish value noise on the cell grid, for the ember burn
const vn=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,s=t=>t*t*(3-2*t);
 const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);return a+(b-a)*s(xf)+(c-a)*s(yf)+(a-b-c+d)*s(xf)*s(yf)};
const EMBN=[];for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)EMBN.push(vn(x/9+3,y/9+7)*.78+vn(x/3.2,y/3.2)*.22);
{const lo=Math.min(...EMBN),hi=Math.max(...EMBN);for(let i=0;i<EMBN.length;i++)EMBN[i]=(EMBN[i]-lo)/(hi-lo)}
/* Each style maps a cell to the moment (0..1) the new floor shows through there. edge colours the cells just
   about to flip. */
const cx0=GW/2,cy0=GH/2,maxR=Math.hypot(cx0,cy0*1.0);
const STYLES={
 dissolve:{n:'Pixel dissolve',at:(x,y)=>(B4[y&3][x&3]+hash(x>>2,y>>2)*16)/32},
 wipe:{n:'Stepped wipe',edge:[GOLD,GOLD2],at:(x,y)=>{const j=((y>>1)%3)*.012;return Math.min(1,(x+(GH-y)*.55)/(GW+GH*.55)+j)}},
 iris:{n:'Iris',edge:[GOLD2],at:(x,y)=>{const d=Math.hypot(x+.5-cx0,(y+.5-cy0)*1.15)/maxR;return Math.min(1,Math.round(d*14)/14)}},
 blinds:{n:'Blinds',edge:[GOLD],at:(x,y)=>{const band=(y>>1)%4;return Math.min(1,(x/GW)*.72+band*.07)}},
 ember:{n:'Ember burn',edge:EMB,at:(x,y)=>EMBN[y*GW+x]},
 slash:{n:'Blade slash',edge:['#ffffff',GOLD],at:(x,y)=>Math.min(1,Math.abs((x-cx0)-(y-cy0)*1.4)/(GW*.62))}   // splits outward from a diagonal through the middle
};
const AT={};for(const k in STYLES){const a=new Float32Array(GW*GH);for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)a[y*GW+x]=STYLES[k].at(x,y);AT[k]=a}

function ensure(){
 if(cv)return;cv=document.createElement('canvas');cv.width=VW;cv.height=VH;cv.className='trans';cv.hidden=true;
 (document.getElementById('fig')||document.body).appendChild(cv);g=cv.getContext('2d');g.imageSmoothingEnabled=false;
}
function setting(k,def){try{const v=window.Engine&&Engine.setting&&Engine.setting(k);return v==null?def:v}catch(e){return def}}
function pickStyle(s){s=s||setting('trans','wipe');if(s==='random'){const ks=Object.keys(STYLES);return ks[Math.random()*ks.length|0]}return STYLES[s]?s:s==='off'?'off':'wipe'}
/* The snapshot: a frozen copy of everything on the stage, laid over it and clipped to the cells the wipe hasn't
   reached. DOM is cloned (ids and classes kept so the same CSS applies), canvas pixels copied, running animations
   frozen at their current values, scroll positions kept. */
function freeze(o,c){
 if(o.nodeType!==1)return;
 if(o.tagName==='CANVAS'){try{const g2=c.getContext('2d');g2.imageSmoothingEnabled=false;g2.drawImage(o,0,0)}catch(e){}}
 if(o.getAnimations&&o.getAnimations().length){const cs=getComputedStyle(o);c.style.opacity=cs.opacity;c.style.transform=cs.transform;c.style.filter=cs.filter;c.style.clipPath=cs.clipPath}
 const oc=o.children,cc=c.children;for(let i=0;i<oc.length&&i<cc.length;i++)freeze(oc[i],cc[i]);
}
function keepScroll(o,c){if(o.nodeType!==1)return;if(o.scrollTop||o.scrollLeft){c.scrollTop=o.scrollTop;c.scrollLeft=o.scrollLeft}
 const oc=o.children,cc=c.children;for(let i=0;i<oc.length&&i<cc.length;i++)keepScroll(oc[i],cc[i])}
function snapshot(){
 const fig=document.getElementById('fig');if(!fig)return null;
 const wrap=document.createElement('div');wrap.className='trans-snap';wrap.setAttribute('aria-hidden','true');wrap.inert=true;
 const pairs=[];
 for(const o of [...fig.children]){
  if(o===cv||o.classList.contains('trans-snap')||o.hidden||getComputedStyle(o).display==='none')continue;
  const c=o.cloneNode(true);freeze(o,c);wrap.appendChild(c);pairs.push([o,c]);
 }
 fig.insertBefore(wrap,cv);
 pairs.forEach(([o,c])=>keepScroll(o,c));
 return wrap;
}
function clip(wrap,style,p){
 const a=AT[style],r=wrap.getBoundingClientRect(),sx=r.width/VW,sy=r.height/VH;let d='';
 for(let y=0;y<GH;y++){let x=0;
  while(x<GW){if(a[y*GW+x]<=p){x++;continue}let x2=x;while(x2<GW&&a[y*GW+x2]>p)x2++;
   const X=Math.floor(x*CELL*sx),Y=Math.floor(y*CELL*sy),W=Math.ceil(x2*CELL*sx)-X,H=Math.ceil((y+1)*CELL*sy)-Y;
   d+=`M${X} ${Y}h${W}v${H}h${-W}z`;x=x2}}
 wrap.style.clipPath=d?`path('${d}')`:'inset(50%)';
}
function edges(style,p){
 const st=STYLES[style],a=AT[style],edge=st.edge,EW=style==='ember'?.05:.07;g.clearRect(0,0,VW,VH);if(!edge)return;
 for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const t=a[y*GW+x];if(t>p&&t-p<EW){
  g.fillStyle=edge[Math.min(edge.length-1,Math.floor((t-p)/EW*edge.length))];const inset=style==='ember'?0:2;g.fillRect(x*CELL+inset,y*CELL+inset,CELL-inset*2,CELL-inset*2)}}
}
function run(mid,opts){
 opts=opts||{};const style=pickStyle(opts.style),ms=opts.ms||setting('transMs',420);
 const now=()=>{try{mid&&mid()}catch(e){console.error(e)}};
 if(busy||style==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches&&!opts.style){now();return Promise.resolve()}
 ensure();let wrap=null;try{wrap=snapshot()}catch(e){console.error(e)}
 now();if(!wrap)return Promise.resolve();
 busy=true;cv.hidden=false;cv.style.pointerEvents='auto';
 return new Promise(res=>{
  const t0=performance.now(),ease=q=>q<.5?2*q*q:1-Math.pow(-2*q+2,2)/2;
  const tick=t=>{
   const q=Math.min(1,(t-t0)/ms),p=ease(q)*1.08-.02;
   if(q<1){clip(wrap,style,p);edges(style,p);requestAnimationFrame(tick);return}
   wrap.remove();g.clearRect(0,0,VW,VH);cv.hidden=true;busy=false;res();
  };
  clip(wrap,style,-1);requestAnimationFrame(tick);
 });
}
return {run,preview:s=>run(null,{style:s}),styles:Object.fromEntries(Object.entries(STYLES).map(([k,v])=>[k,v.n])),get busy(){return busy}};
})();
