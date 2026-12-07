/* Honest in-page combat bot for the review. It only READS state (Engine.debug(), __lab()) and acts by dispatching
   keyboard events, the same path a player uses. It never writes HP or positions. */
(()=>{
if(window.__bot)return;
const K=(code,type)=>window.dispatchEvent(new KeyboardEvent(type,{code,key:code,bubbles:true}));
const tap=code=>{K(code,'keydown');K(code,'keyup')};
const COLS=6;
function tilesFor(d,c,r){
  let t;switch(d.shape){case 'ahead1':t=[[c+1,r]];break;case 'ahead2':t=[[c+1,r],[c+2,r]];break;case 'column':t=[[c+1,0],[c+1,1],[c+1,2]];break;
  case 'row':t=[];for(let k=c+1;k<COLS;k++)t.push([k,r]);break;case 'lob3':t=[[c+3,r]];break;case 'lob2':t=[[c+2,r]];break;case 'self':t=[];break;
  default:t=(d.tiles||[]).map(([a,b])=>[c+a,r+b])}
  return t.filter(([x,y])=>x>=0&&x<COLS&&y>=0&&y<3);
}
function hits(d,c,r,E){const cc=Math.max(0,Math.min(2,c+(d.step||0)));return tilesFor(d,cc,r).some(([x,y])=>x===E.c&&y===E.r)}
const B={on:false,log:[],seen:new WeakSet(),stats:{parryTries:0,attacks:[],moves:0,cards:0,flasks:0,focus:0,drafts:0},t0:0,
  holdF:-1,lastAct:0,lastMove:0,draftDone:null,opts:{parry:true,dodgeMove:true,attack:true}};
function tick(){
  if(!B.on)return;
  const L=__lab(),now=performance.now();
  if(L.screenOpen||L.fightOver>0){return}
  const d=Engine.debug(),P=d.P,E=d.E;
  // record new telegraphs
  for(const w of d.warns){if(!B.seen.has(w)){B.seen.add(w);B.stats.attacks.push({t:Math.round(now-B.t0),id:w.atk&&w.atk.id,rep:w.rep,p2:!!E.p2,tiles:w.tiles.map(x=>x.join(',')).join(' '),onMe:w.tiles.some(([c,r])=>c===P.c&&r===P.r),dur:w.dur})}}
  if(L.draft){
    if(B.holdF>=0){K('KeyF','keyup');B.holdF=-1}
    if(B.draftDone!==d.draft){ // pick up to the open slots, best damage first, skip curses
      const room=d.hand.filter(x=>!x).length;
      const idx=d.draft.hand.map((id,i)=>({id,i})).filter(o=>o.id&&o.i<5&&!Engine.cardDef(o.id).unplayable)
        .sort((a,b)=>(Engine.cardDef(b.id).dmg||0)-(Engine.cardDef(a.id).dmg||0)).slice(0,room);
      for(const o of idx)tap('Digit'+(o.i+1));
      B.draftDone=d.draft;B.stats.drafts++;
      setTimeout(()=>tap('Enter'),60);
    }
    return;
  }
  B.draftDone=null;
  if(B.holdF>=0&&now-B.holdF>2600){K('KeyF','keyup');B.holdF=-1}
  // threats on my tile
  const threats=d.warns.filter(w=>w.tiles.some(([c,r])=>c===P.c&&r===P.r)).map(w=>({w,rem:w.dur-w.t})).sort((a,b)=>a.rem-b.rem);
  const th=threats[0];
  if(th){
    if(B.opts.dodgeMove&&th.rem>260&&P.rec<=0&&!P.moving&&L.drink<0){
      // step to an adjacent tile not covered by any warning
      const bad=new Set(d.warns.flatMap(w=>w.tiles.map(t=>t.join(','))));
      const opts=[['ArrowUp',0,-1],['ArrowDown',0,1],['ArrowLeft',-1,0],['ArrowRight',1,0]].filter(([k,dc,dr])=>{const c=P.c+dc,r=P.r+dr;return c>=0&&c<=2&&r>=0&&r<=2&&!bad.has(c+','+r)});
      if(opts.length&&now-B.lastMove>120){const o=opts.sort((a,b)=>Math.abs(P.r+a[2]-E.r)-Math.abs(P.r+b[2]-E.r))[0];tap(o[0]);B.lastMove=now;B.stats.moves++;return}
    }
    if(B.holdF>=0)return;
    if(B.opts.parry&&th.w.parryable&&th.rem<=110&&P.pst===0){tap('KeyK');B.stats.parryTries++;return}
    if(th.rem<350)return; // don't commit
  }
  if(B.holdF>=0)return;
  if(B.opts.attack===false)return;
  // flask
  if(P.hp<P.max*.4&&L.flasks>0&&L.drink<0&&!threats.length&&now-B.lastAct>200){tap('KeyF');B.stats.flasks++;B.lastAct=now;return}
  if(L.drink>=0)return;
  // cards
  const en=d.energy;let best=null;
  d.hand.forEach((id,i)=>{if(!id)return;const c=Engine.cardDef(id);if(!c||c.unplayable||c.cost>en)return;
    let v=0;if(c.dmg&&hits(c,P.c,P.r,E))v=c.dmg*(c.hits||1);if(c.heal&&P.max-P.hp>=c.heal)v=Math.max(v,c.heal);if(c.energy&&en<2)v=Math.max(v,30);
    if(c.guard&&threats.length)v=Math.max(v,60);if(v>0&&(!best||v>best.v))best={i,v}});
  if(best&&P.rec<=0&&now-B.lastAct>90){tap('Digit'+(best.i+1));B.stats.cards++;B.lastAct=now;return}
  // focus when the hand is empty of anything usable
  const usable=d.hand.filter(x=>x&&!Engine.cardDef(x).unplayable);
  const soon=threats.length&&threats[0].rem<700;
  if((usable.length===0||(usable.length<=1&&d.hand.filter(x=>!x).length>=3))&&L.boutT>=8000&&!soon){K('KeyF','keydown');B.holdF=now;B.stats.focus++;return}
  // reposition towards a tile where the best affordable card connects
  if(P.rec>0||P.moving||now-B.lastMove<140)return;
  let tgt=null,score=-1;
  for(let c=0;c<3;c++)for(let r=0;r<3;r++){
    if(d.warns.some(w=>w.tiles.some(([a,b])=>a===c&&b===r)))continue;
    let s=0;for(const id of d.hand){if(!id)continue;const k=Engine.cardDef(id);if(!k||k.unplayable||!k.dmg)continue;if(hits(k,c,r,E))s+=k.dmg*(k.cost<=en?1:.5)}
    s-= (Math.abs(c-P.c)+Math.abs(r-P.r))*5;
    if(s>score){score=s;tgt=[c,r]}
  }
  if(tgt&&(tgt[0]!==P.c||tgt[1]!==P.r)){const [c,r]=tgt;const k=r<P.r?'ArrowUp':r>P.r?'ArrowDown':c<P.c?'ArrowLeft':'ArrowRight';tap(k);B.lastMove=now;B.stats.moves++}
}
B.start=(o)=>{B.opts={parry:true,dodgeMove:true,attack:true};Object.assign(B.opts,o||{});B.on=true;B.t0=performance.now();B.stats={parryTries:0,attacks:[],moves:0,cards:0,flasks:0,focus:0,drafts:0};if(!B.iv)B.iv=setInterval(tick,16)};
B.stop=()=>{B.on=false;if(B.holdF>=0){K('KeyF','keyup');B.holdF=-1}};
window.__bot=B;
})();
