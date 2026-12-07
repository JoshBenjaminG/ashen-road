/* Poker suits and values on cards. Owner: lead.
   Every copy of a card carries its own suit and value, written into the deck entry after the id and any '+':
     'cleave@7s'   Cleave, 7 of spades        'cleave+@12h'  upgraded Cleave, queen of hearts
     'second_wind@W'  a wild card (cards with wild:true in their definition)
   A fused card in the draft keeps the tag of its first part ('ember_blade@7s#3').
   In the combat draft the cards picked together must make a poker hand (one card alone is always allowed),
   and a stronger hand gives that bout a small damage bonus (Engine rack: Poker hands). */
window.Poker=(()=>{
const SUITS=['s','h','d','c'],GLYPH={s:'♠',h:'♥',d:'♦',c:'♣'},RED={h:1,d:1};
const RANK={11:'J',12:'Q',13:'K',14:'A'},rankLabel=r=>RANK[r]||String(r);
const RE=/^([a-z0-9_]+)(\+?)(?:@(W|\d{1,2}[shdc]))?(#\d+)?$/;
function parse(e){
 const m=RE.exec(String(e==null?'':e));
 if(!m)return {id:String(e||''),up:false,tag:null,fuse:'',rank:0,suit:'',wild:false};
 const tag=m[3]||null,wild=tag==='W';
 return {id:m[1],up:m[2]==='+',tag,fuse:m[4]||'',wild,rank:tag&&!wild?+tag.slice(0,-1):0,suit:tag&&!wild?tag.slice(-1):''};
}
const build=p=>p.id+(p.up?'+':'')+(p.tag?'@'+p.tag:'')+(p.fuse||'');
const strip=e=>{const p=parse(e);return p.id+(p.up?'+':'')};            // id plus '+', no tag, no fusion counter
const baseId=e=>parse(e).id;
const isUp=e=>parse(e).up;
const upgrade=e=>{const p=parse(e);p.up=true;return build(p)};
const withTag=(e,tag)=>{const p=parse(e);p.tag=tag;return build(p)};
const isWildCard=id=>{const c=((window.CONTENT||{}).cards||{})[id];return !!(c&&c.wild)};
function rollTag(id){return isWildCard(id)?'W':(2+(Math.random()*13|0))+SUITS[Math.random()*4|0]}
/* give an entry a suit and value if it has none yet (new copies get their own) */
function ensure(e){const p=parse(e);if(p.tag||!p.id)return e;p.tag=rollTag(p.id);return build(p)}
function label(e){const p=parse(e);if(p.wild)return {txt:'★',cls:'wild',title:'Wild'};if(!p.tag)return null;return {txt:rankLabel(p.rank)+GLYPH[p.suit],cls:RED[p.suit]?'red':'black',title:rankLabel(p.rank)+' of '+{s:'spades',h:'hearts',d:'diamonds',c:'clubs'}[p.suit]}}

/* hands, best first. mult is the base damage bonus before the rack's scale */
const HANDS={
 five:{n:'Five of a kind',b:.60},sflush:{n:'Straight flush',b:.50},quads:{n:'Four of a kind',b:.40},full:{n:'Full house',b:.30},
 flush:{n:'Flush',b:.22},straight:{n:'Straight',b:.20},trips:{n:'Three of a kind',b:.15},twopair:{n:'Two pair',b:.10},pair:{n:'Pair',b:.05},high:{n:'High card',b:0}
};
const ORDER=['five','sflush','quads','full','flush','straight','trips','twopair','pair','high'];
function counts(rs){const m=new Map();rs.forEach(r=>m.set(r,(m.get(r)||0)+1));return [...m.values()].sort((a,b)=>b-a)}
function straightOk(rs){                                  // non-wild ranks fit in 5 in a row (ace high or low), no repeats
 if(new Set(rs).size!==rs.length)return false;if(!rs.length)return true;
 const fit=a=>Math.max(...a)-Math.min(...a)<=4;
 return fit(rs)||(rs.includes(14)&&fit(rs.map(r=>r===14?1:r)));
}
/* classify the exact set picked (no kickers): returns the best hand key or null if it isn't a hand */
function classify(entries){
 const ps=entries.map(parse),n=ps.length;if(!n)return null;
 if(ps.some(p=>!p.tag&&!p.wild))return n===1?'high':null;     // untagged cards only ever play alone
 const real=ps.filter(p=>!p.wild),w=n-real.length,rs=real.map(p=>p.rank),cs=counts(rs),top=cs[0]||0;
 const kind=k=>n===k&&cs.length<=1;                           // every real card the same rank, wilds fill the rest
 if(n===1)return 'high';
 if(n===2)return kind(2)?'pair':null;
 if(n===3)return kind(3)?'trips':null;
 if(n===4){if(kind(4))return 'quads';if(cs.length<=2&&top<=2)return 'twopair';return null}
 if(n===5){
  if(kind(5))return 'five';
  const fl=new Set(real.map(p=>p.suit)).size<=1,st=straightOk(rs);
  if(fl&&st)return 'sflush';
  if(cs.length<=2&&top<=3)return 'full';
  if(fl)return 'flush';if(st)return 'straight';
  return null;
 }
 return null;
}
/* could `picked` (hand indices) still grow into a hand using other cards in `pool`, within `max` cards? */
function feasible(picked,pool,max){
 const sel=picked.map(i=>pool[i]);if(classify(sel))return true;
 const rest=pool.map((e,i)=>i).filter(i=>pool[i]&&!picked.includes(i));
 const room=Math.min(max,5)-picked.length;if(room<=0)return false;
 const R=rest.length;
 for(let mask=1;mask<(1<<R);mask++){
  let bits=0;for(let k=0;k<R;k++)if(mask&(1<<k))bits++;if(bits>room)continue;
  const add=[];for(let k=0;k<R;k++)if(mask&(1<<k))add.push(pool[rest[k]]);
  if(classify([...sel,...add]))return true;
 }
 return false;
}
const hand=key=>key?{key,...HANDS[key]}:null;
return {parse,build,strip,baseId,isUp,upgrade,withTag,ensure,label,classify,feasible,hand,HANDS,ORDER,isWildCard,SUITS,GLYPH};
})();
