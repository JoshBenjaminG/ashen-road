/* Full-stage pixel transitions between floors. Owner: lead.
   Transitions.run(mid, {style, ms}) covers the stage, calls mid() while it is fully covered, then reveals.
   Style and speed come from the rack (Engine.setting('trans'), Engine.setting('transMs')) unless given. */
window.Transitions=(()=>{
const VW=480,VH=270,CELL=8,GW=Math.ceil(VW/CELL),GH=Math.ceil(VH/CELL),HOLD=110;
const INK='#0b090e',INK2='#16131a',GOLD='#e0bf62',GOLD2='#8a6a2a',EMB=['#fff1c0','#ffb347','#ec6418','#86262a'];
let cv=null,g=null,busy=false;
const B4=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
const hash=(x,y)=>{let h=(x*374761393+y*668265263)^0x5bd1e995;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296};
// smooth-ish value noise on the cell grid, for the ember burn
const vn=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,s=t=>t*t*(3-2*t);
 const a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);return a+(b-a)*s(xf)+(c-a)*s(yf)+(a-b-c+d)*s(xf)*s(yf)};
const EMBN=[];for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)EMBN.push(vn(x/9+3,y/9+7)*.78+vn(x/3.2,y/3.2)*.22);
{const lo=Math.min(...EMBN),hi=Math.max(...EMBN);for(let i=0;i<EMBN.length;i++)EMBN[i]=(EMBN[i]-lo)/(hi-lo)}
/* Each style maps a cell to the moment (0..1) it gets covered. reveal:'continue' uncovers in the same order
   (the wipe keeps travelling), 'reverse' plays the cover backwards (the iris opens back out). edge colours the
   cells just about to flip. */
const cx0=GW/2,cy0=GH/2,maxR=Math.hypot(cx0,cy0*1.0);
const STYLES={
 dissolve:{n:'Pixel dissolve',reveal:'continue',at:(x,y)=>(B4[y&3][x&3]+hash(x>>2,y>>2)*16)/32},
 wipe:{n:'Stepped wipe',reveal:'continue',edge:[GOLD,GOLD2],at:(x,y)=>{const j=((y>>1)%3)*.012;return Math.min(1,(x+(GH-y)*.55)/(GW+GH*.55)+j)}},
 iris:{n:'Iris',reveal:'reverse',edge:[GOLD2],at:(x,y)=>{const d=Math.hypot(x+.5-cx0,(y+.5-cy0)*1.15)/maxR;return 1-Math.min(1,Math.round(d*14)/14)}},
 blinds:{n:'Blinds',reveal:'continue',edge:[GOLD],at:(x,y)=>{const band=(y>>1)%4;return Math.min(1,(x/GW)*.72+band*.07)}},
 ember:{n:'Ember burn',reveal:'continue',edge:EMB,at:(x,y)=>EMBN[y*GW+x]},
 slash:{n:'Blade slash',reveal:'continue',edge:['#ffffff',GOLD],at:(x,y)=>Math.min(1,Math.abs((x-cx0)-(y-cy0)*1.4)/(GW*.62))}   // splits outward from a diagonal through the middle
};
const AT={};for(const k in STYLES){const a=new Float32Array(GW*GH);for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)a[y*GW+x]=STYLES[k].at(x,y);AT[k]=a}

function ensure(){
 if(cv)return;cv=document.createElement('canvas');cv.width=VW;cv.height=VH;cv.className='trans';cv.hidden=true;
 (document.getElementById('fig')||document.body).appendChild(cv);g=cv.getContext('2d');g.imageSmoothingEnabled=false;
}
function draw(style,p,phase){
 const st=STYLES[style],a=AT[style],edge=st.edge,EW=style==='ember'?.05:.07;
 g.clearRect(0,0,VW,VH);
 for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){
  const t=a[y*GW+x];let cov,e=-1;
  if(phase==='cover'){cov=t<=p;if(!cov&&edge&&t-p<EW)e=Math.floor((t-p)/EW*edge.length)}
  else if(st.reveal==='reverse'){cov=t<=p;if(cov&&edge&&p-t<EW)e=Math.floor((p-t)/EW*edge.length)}
  else{cov=t>p;if(cov&&edge&&t-p<EW)e=Math.floor((t-p)/EW*edge.length)}
  if(cov){g.fillStyle=style!=='dissolve'&&((x+y)&1)?INK2:INK;g.fillRect(x*CELL,y*CELL,CELL,CELL)}
  if(e>=0&&edge){g.fillStyle=edge[Math.min(edge.length-1,e)];const inset=style==='ember'?0:2;g.fillRect(x*CELL+inset,y*CELL+inset,CELL-inset*2,CELL-inset*2)}
 }
}
function setting(k,def){try{const v=window.Engine&&Engine.setting&&Engine.setting(k);return v==null?def:v}catch(e){return def}}
function pickStyle(s){s=s||setting('trans','wipe');if(s==='random'){const ks=Object.keys(STYLES);return ks[Math.random()*ks.length|0]}return STYLES[s]?s:s==='off'?'off':'wipe'}
function run(mid,opts){
 opts=opts||{};const style=pickStyle(opts.style),ms=opts.ms||setting('transMs',420);
 if(busy||style==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches&&!opts.style){try{mid&&mid()}catch(e){console.error(e)}return Promise.resolve()}
 ensure();busy=true;cv.hidden=false;
 return new Promise(res=>{
  const t0=performance.now();let done=false;
  const ease=q=>q<.5?2*q*q:1-Math.pow(-2*q+2,2)/2;
  const tick=now=>{
   const t=now-t0;
   if(t<ms){draw(style,ease(t/ms)*1.08,'cover')}
   else if(t<ms+HOLD){if(!done){done=true;draw(style,2,'cover');try{mid&&mid()}catch(e){console.error(e)}}}
   else if(t<ms*2+HOLD){draw(style,ease((t-ms-HOLD)/ms)*1.08-.04,'reveal')}
   else{cv.hidden=true;busy=false;res();return}
   requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
 });
}
return {run,preview:s=>run(null,{style:s}),styles:Object.fromEntries(Object.entries(STYLES).map(([k,v])=>[k,v.n])),get busy(){return busy}};
})();
