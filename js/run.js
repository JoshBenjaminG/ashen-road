/* Run flow: menu → oath → map → fight → reward → event → pedlar → campfire → boss → summary, plus history. Owner: lead. */
(()=>{
const C=window.CONTENT=window.CONTENT||{};
const HKEY='gridSlice.history.v1';
const root=document.getElementById('screen');
let BGS={menu:'assets/bg_menu.png',map:'assets/bg_map.png',road:'assets/bg_road.png',shrine:'assets/bg_shrine.png',oath:'assets/bg_oath.png',summary:'assets/bg_summary.png',boss:'assets/bg_boss.png',camp:'assets/bg_camp.png',shop:'assets/bg_shop.png'};
const FLOORS=[{type:'oath',label:'Oath'},{type:'fight',label:'Fight'},{type:'event',label:'?'},{type:'shop',label:'Pedlar'},{type:'camp',label:'Campfire'},{type:'boss',label:'Ashen Revenant'}];
const set=k=>{const v=Engine.setting(k);return v==null?0:+v};
const rnd=a=>a[Math.random()*a.length|0];
const shuffled=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const baseId=e=>Poker.baseId(e);
const cname=e=>{const d=Engine.cardDef(e);return d?d.n:e};
const rname=id=>(C.relics&&C.relics[id]||{}).n||id;
let run=null;

/* ---------- history ---------- */
function loadHistory(){try{return JSON.parse(localStorage.getItem(HKEY)||'[]')}catch(e){return []}}
function saveHistory(rec){const h=loadHistory();h.unshift(rec);try{localStorage.setItem(HKEY,JSON.stringify(h.slice(0,40)))}catch(e){}}

/* ---------- screens ---------- */
const T=fn=>window.Transitions?Transitions.run(fn):fn();
function screenInput(a){
 if(window.Transitions&&Transitions.busy)return;
 if(window.CardInfo&&CardInfo.open){if(['info','dodge','pause','use','flask','go'].includes(a))CardInfo.hide();return}
 if(a==='info'&&['map','reward','shop','event','eventResult'].includes(UI.current)&&window.DeckView&&DeckView.focusBar())return;
 if(a==='info'){const k=UI.focused,el=k&&root.querySelector(`[data-f="${CSS.escape(k)}"]`),e=el&&el.dataset.entry;if(e&&window.CardInfo)CardInfo.show(e);return}
 UI.input(a);
}
root.addEventListener('contextmenu',e=>{const c=e.target.closest('[data-entry]');if(!c||!window.CardInfo)return;e.preventDefault();CardInfo.show(c.dataset.entry)});
const floorView=()=>FLOORS.map((f,i)=>({...f,state:i<run.floor?'done':i===run.floor?'current':'locked'}));
const tagDeck=()=>{if(run&&run.deck)run.deck=run.deck.map(Poker.ensure)};
/* flasks: run.flasks is the run's bonus on top of the base 3 (characters, events); run.flaskNow is what's left in them.
   With flaskCarry on, drinking in one fight stays drunk until a campfire rest refills them. */
const flaskMax=()=>Math.max(0,set('flasks')+run.flasks+run.relics.reduce((s,id)=>s+((C.relics&&C.relics[id]&&C.relics[id].mods||{}).flasks||0),0));
const carry=()=>!!Engine.setting('flaskCarry');
const flaskNow=()=>carry()?Math.min(flaskMax(),run.flaskNow==null?flaskMax():run.flaskNow):flaskMax();
const barState=()=>({deck:(tagDeck(),run.deck),relics:run.relics,floors:floorView(),hp:run.hp,maxHp:run.maxHp,flasks:flaskNow(),flaskMax:flaskMax(),flaskCarry:carry(),gold:run.gold,level:run.level,points:run.points,attrs:run.attrs});
function show(name,props){if(window.DeckView)DeckView.set(run?barState():null);root.hidden=false;if(window.CardInfo)CardInfo.hide();Engine.setScreen(true,screenInput);UI.show(name,props)}
function hideScreens(){UI.hide();root.hidden=true;Engine.setScreen(false)}
const runView=()=>run&&{hp:run.hp,maxHp:run.maxHp,deck:[...run.deck],relics:[...run.relics],floor:run.floor,flasks:flaskNow(),gold:run.gold,starter:run.starter};

function menu(){
 run=null;
 show('menu',{hasHistory:loadHistory().length>0,onNewRun:()=>T(newRun),onHistory:()=>show('history',{runs:loadHistory(),totalFloors:FLOORS.length,onBack:menu}),onLab:()=>T(()=>{hideScreens();Engine.startLab()})});
}

/* ---------- run state ---------- */
function newRun(){
 run={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),startedAt:Date.now(),hp:200,maxHp:200,deck:[],relics:[],floor:0,flasks:0,gold:set('goldStart'),starter:null,level:1,points:0,attrs:null,
  log:[],killedBy:null,floorsCleared:0,stats:{parries:0,damageDealt:0,damageTaken:0,flasksUsed:0,cardsPlayed:0,timeMs:0},pendingFight:null};
 oath();
}
function log(type,title,text){run.log.push({floor:run.floor+1,type,title,text,hpAfter:run.hp})}
function gainRelic(id){
 if(!id||run.relics.includes(id))return '';run.relics.push(id);
 const m=(C.relics&&C.relics[id]&&C.relics[id].mods)||{};
 if(m.maxHp){run.maxHp+=m.maxHp;run.hp=Math.max(1,Math.min(run.maxHp,run.hp+Math.max(0,m.maxHp)))}
 return rname(id);
}
function oath(){
 const starters=C.starters||[];
 const pool=shuffled((C.bonusPool||Object.keys(C.cards||{})).filter(id=>C.cards&&C.cards[id]));
 show('oath',{starters,bonusIds:pool.slice(0,3).map(Poker.ensure),onBack:menu,onConfirm:({starterId,bonusId})=>{
  const st=starters.find(s=>s.id===starterId)||starters[0];
  run.starter=st?st.id:'none';run.deck=st?[...st.deck]:[...Engine.LAB_DECK];
  const ch=st&&(C.characters||{})[st.id];run.char=ch||null;
  if(ch){run.maxHp=ch.maxHp||200;run.hp=run.maxHp;run.flasks=(ch.flasks||3)-3}
  run.attrs={vig:10,res:10,mig:10,kin:10,gra:10,dev:10,...((ch&&ch.attrs)||{})};
  run.flaskNow=null;   // full
  let txt=ch?`${ch.n} swore the ${st.n} oath.`:`Swore the ${st?st.n:'Lab'} oath.`;
  if(st&&st.relic){gainRelic(st.relic);txt+=` Carries ${rname(st.relic)}.`}
  if(bonusId){run.deck.push(bonusId);txt+=` Took ${cname(bonusId)}.`}else txt+=' Took no bonus card.';
  log('oath','Oath',txt);run.floorsCleared=1;run.floor=1;T(map);
 }});
}
function map(levelUp){
 const floors=FLOORS.map((f,i)=>({...f,state:i<run.floor?'done':i===run.floor?'current':'locked'}));
 show('map',{floors,run:runView(),levelUp:levelUp||null,onEnter:()=>T(enterFloor)});
 if(levelUp)Engine.sfx('level');
}
function enterFloor(){
 const f=FLOORS[run.floor];
 if(f.type==='fight')fight(rnd((C.encounters&&C.encounters.normal&&C.encounters.normal.length)?C.encounters.normal:['revenant']),'road',false,'fight');
 else if(f.type==='boss')fight('revenant','boss',true,'boss');
 else if(f.type==='event')event();
 else if(f.type==='shop')shop();
 else if(f.type==='camp')camp();
 else oath();
}

/* ---------- fights ---------- */
function fight(enemy,bg,braziers,kind){
 hideScreens();if(window.DeckView)DeckView.set(barState());
 Engine.startFight({mode:'run',enemy,deck:run.deck,relics:run.relics,hp:run.hp,maxHp:run.maxHp,flaskBonus:run.flasks,flasksNow:carry()?flaskNow():null,sprite:run.char?run.char.sprite:'knight',stance:run.char&&run.char.stance!=null?run.char.stance:null,mods:fightMods(),bg,braziers,onEnd:out=>T(()=>afterFight(out,kind))});
}
const theName=n=>/^the /i.test(n||'')?n:`the ${n}`;
function afterFight(out,kind){
 run.hp=out.hp;if(out.flasks!=null)run.flaskNow=out.flasks;for(const k in out.stats)run.stats[k]=(run.stats[k]||0)+out.stats[k];
 const st=out.stats,detail=out.skipped?'(Skipped for testing.)':`${st.damageDealt} dealt, ${st.damageTaken} taken, ${st.parries} parr${st.parries===1?'y':'ies'}, ${st.flasksUsed} flask${st.flasksUsed===1?'':'s'}.`;
 const title=kind==='boss'?'Boss':kind==='event'?'Ambush':'Fight';
 if(!out.won){run.killedBy=out.enemyName;log(kind==='boss'?'boss':'fight',title,`Fell to ${theName(out.enemyName)}. ${detail}`);return finish('defeat')}
 let heal=0;const wh=run.relics.reduce((s,id)=>s+((C.relics&&C.relics[id]&&C.relics[id].mods||{}).winHeal||0),0);
 if(wh){heal=Math.min(wh,run.maxHp-run.hp);run.hp+=heal}
 const gold=kind==='boss'?0:Math.max(0,set('goldFight')+Math.round((Math.random()-.5)*10));run.gold+=gold;
 log(kind==='boss'?'boss':'fight',title,`Defeated ${theName(out.enemyName)}. ${detail}${heal?` Healed ${heal}.`:''}${gold?` Found ${gold} gold.`:''}`);
 run.floorsCleared=run.floor+1;
 if(kind==='boss')return finish('victory');
 reward();
}
function cardsOf(r){return Object.values(C.cards||{}).filter(c=>c.rarity===r).map(c=>c.id||Object.keys(C.cards).find(k=>C.cards[k]===c))}
function rollCard(exclude){
 const roll=Math.random(),r=roll<.1?'rare':roll<.4?'uncommon':'common';
 let p=cardsOf(r).filter(id=>!exclude.includes(id));if(!p.length)p=['common','uncommon','rare'].flatMap(cardsOf).filter(id=>!exclude.includes(id));
 return p.length?rnd(p):null;
}
function rollRelic(pool){
 const all=Object.values(C.relics||{}).filter(r=>r.rarity!=='boss'&&!run.relics.includes(r.id));
 const p=pool?all.filter(r=>r.rarity===pool):all;return (p.length?rnd(p):all.length?rnd(all):null)?.id||null;
}
function threeCards(){const cards=[];for(let i=0;i<3;i++){const c=rollCard(cards);if(c)cards.push(c)}return cards.map(Poker.ensure)}
function reward(){
 const cards=threeCards();
 const relic=rollRelic();
 show('reward',{cards,relic,run:runView(),onPick:pick=>{
  let t='Took nothing.';
  if(pick&&pick.type==='card'){run.deck.push(pick.id);t=`Took ${cname(pick.id)}.`}
  else if(pick&&pick.type==='relic'){gainRelic(pick.id);t=`Took the relic ${rname(pick.id)}.`}
  log('reward','Spoils',t);T(next);
 }});
}
/* levelling: every floor you finish is a level and an attribute point (rack: pointsPerLevel); spend them at a campfire */
function fightMods(){
 const out={},add=m=>{for(const [k,v] of Object.entries(m||{})){if(/Mult$/.test(k))out[k]=(out[k]==null?1:out[k])*v;else out[k]=(out[k]||0)+v}};
 add(run.char&&run.char.perk&&run.char.perk.mods);if(run.attrs&&C.attrMods)add(C.attrMods(run.attrs));return out;
}
function next(){
 run.floor++;if(run.floor>=FLOORS.length)return finish('victory');
 const from=run.level,pts=set('pointsPerLevel');run.level++;run.points+=pts;
 map({from,to:run.level,pts});
}

/* ---------- events ---------- */
function reqCheck(ch){
 const q=ch.req||{},why=[];
 if(q.minHp&&run.hp<q.minHp)why.push(`more than ${q.minHp-1} HP`);
 if(q.hasCard&&!run.deck.some(e=>baseId(e)===q.hasCard))why.push(`${cname(q.hasCard)} in your deck`);
 if(q.minDeck&&run.deck.length<q.minDeck)why.push(`a deck of ${q.minDeck}+ cards`);
 return why.length?{ok:false,why:'Needs '+why.join(' and ')}:{ok:true};
}
function event(){
 const evs=Object.values(C.events||{});
 if(!evs.length){log('event','?','The road was quiet.');run.floorsCleared=run.floor+1;return next()}
 const ev=rnd(evs);run.floorsCleared=Math.max(run.floorsCleared,run.floor);
 show('event',{event:ev,run:runView(),canChoose:reqCheck,onChoose:i=>{
  const ch=ev.choices[i];if(!ch||!reqCheck(ch).ok)return;
  const notes=[];notes.changes=[];
  execOps(ch.ops||[],notes,()=>{
   const text=[ch.result,...notes.filter(n=>n.prose)].map(n=>typeof n==='string'?n:n.prose).filter(Boolean).join(' ');
   const mech=notes.filter(n=>!n.prose).join(' ');
   log('event',ev.title,`${ch.label}. ${mech||'Nothing changed.'}`);
   if(!run.pendingFight)run.floorsCleared=run.floor+1;
   show('eventResult',{event:ev,run:runView(),changes:notes.changes,text:text+(mech?`\n\n${mech}`:''),onContinue:()=>{
    if(run.pendingFight){const e=run.pendingFight;run.pendingFight=null;T(()=>fight(e,'road',false,'event'))}else T(next);
   }});
  });
 }});
}
const canUp=e=>{const d=Engine.cardDef(e);return !Poker.isUp(e)&&d&&d.up&&!d.unplayable&&d.rarity!=='curse'};
function pickCard(title,prompt,filter,preview,cb,cancellable,bg){
 const idx=run.deck.map((e,i)=>i).filter(i=>!filter||filter(run.deck[i]));
 if(!idx.length)return cb(null);
 show('cardPick',{title,prompt,bg,mode:/^Remove/.test(title)?'remove':/^Upgrade/.test(title)?'upgrade':/^Transform/.test(title)?'transform':/^Duplicate/.test(title)?'duplicate':'pick',deck:[...run.deck],filter,preview,cancellable:!!cancellable,onPick:i=>cb(i==null?null:i)});
}
function addFromPool(pool){const ids=cardsOf(pool);return ids.length?rnd(ids):null}
const chg=(notes,t,e)=>{if(notes.changes)notes.changes.push({t,e})};
function execOps(ops,notes,done){
 let i=0;
 const step=()=>{
  if(i>=ops.length)return done();
  const o=ops[i++];
  switch(o.op){
   case 'hp':{const b=run.hp;run.hp=o.n>0?Math.min(run.maxHp,run.hp+o.n):Math.max(1,run.hp+o.n);notes.push(o.n>0?`Healed ${run.hp-b}.`:`Lost ${b-run.hp} HP.`);return step()}
   case 'maxHp':{run.maxHp=Math.max(1,run.maxHp+o.n);if(o.n>0)run.hp+=o.n;run.hp=Math.min(run.hp,run.maxHp);notes.push(`Max HP ${o.n>0?'+':''}${o.n}.`);return step()}
   case 'addCard':{const id=o.id||addFromPool(o.pool||'common');if(id){run.deck.push(id);notes.push(`${cname(id)} added to your deck.`);chg(notes,'add',id)}return step()}
   case 'removeCard':{
    if(o.random){const k=Math.random()*run.deck.length|0;const e=run.deck.splice(k,1)[0];if(e){notes.push(`${cname(e)} removed.`);chg(notes,'remove',e)}return step()}
    return pickCard('Remove a card','',null,null,k=>{if(k!=null){notes.push(`${cname(run.deck[k])} removed.`);chg(notes,'remove',run.deck[k]);run.deck.splice(k,1)}step()});
   }
   case 'upgrade':{
    if(o.all){let n=0;run.deck=run.deck.map(e=>{if(baseId(e)===o.all&&canUp(e)){n++;return Poker.upgrade(e)}return e});if(n){notes.push(`${n}× ${cname(o.all)} upgraded.`);chg(notes,'upgrade',o.all+'+')}return step()}
    if(o.random){const c=run.deck.map((e,k)=>k).filter(k=>canUp(run.deck[k]));if(c.length){const k=rnd(c);notes.push(`${cname(run.deck[k])} upgraded.`);run.deck[k]=Poker.upgrade(run.deck[k]);chg(notes,'upgrade',run.deck[k])}return step()}
    return pickCard('Upgrade a card','',canUp,e=>Poker.upgrade(e),k=>{if(k!=null){notes.push(`${cname(run.deck[k])} upgraded.`);run.deck[k]=Poker.upgrade(run.deck[k]);chg(notes,'upgrade',run.deck[k])}step()});
   }
   case 'transform':{
    const into=()=>{const p=Object.values(C.cards||{}).filter(c=>c.rarity&&c.rarity!=='starter'&&c.rarity!=='curse'&&c.rarity!=='fusion').map(c=>c.id);return p.length?rnd(p):'cleave'};
    const tf=k=>{const n=into();notes.push(`${cname(run.deck[k])} became ${cname(n)}.`);chg(notes,'remove',run.deck[k]);chg(notes,'add',n);run.deck[k]=n};
    if(o.random){if(run.deck.length)tf(Math.random()*run.deck.length|0);return step()}
    return pickCard('Transform a card','',null,null,k=>{if(k!=null)tf(k);step()});
   }
   case 'duplicate':return pickCard('Duplicate a card','',null,null,k=>{if(k!=null){run.deck.push(run.deck[k]);notes.push(`${cname(run.deck[k])} copied.`);chg(notes,'add',run.deck[k])}step()});
   case 'relic':{const id=o.id||rollRelic(o.pool);if(id){gainRelic(id);notes.push(`Gained the relic ${rname(id)}.`);(notes.changes||[]).push({t:'relic',id})}return step()}
   case 'flasks':{const now=flaskNow();run.flasks=Math.max(-3,run.flasks+o.n);run.flaskNow=Math.max(0,Math.min(flaskMax(),now+o.n));notes.push(`${o.n>0?'+':''}${o.n} flask charge${Math.abs(o.n)===1?'':'s'}.`);return step()}
   case 'chance':{const win=Math.random()<(o.p??.5);const t=win?o.thenText:o.elseText;if(t)notes.push({prose:t});return execOps((win?o.then:o.else)||[],notes,step)}
   case 'fight':{run.pendingFight=(C.enemies&&C.enemies[o.enemy])?o.enemy:rnd((C.encounters&&C.encounters.normal)||['revenant']);notes.push('Something stirs.');return step()}
   default:console.warn('unknown op',o);return step();
  }
 };
 step();
}

/* ---------- the pedlar ---------- */
const priceOf=it=>it.kind==='relic'?set('priceRelic'):it.kind==='remove'?set('priceRemove'):
 set({rare:'priceRare',uncommon:'priceUncommon'}[(Engine.cardDef(it.id)||{}).rarity]||'priceCommon');
function shop(){
 const site=(C.sites||{}).shop||{title:'Pedlar'};
 if(!run.stock||run.stock.floor!==run.floor){
  const items=threeCards().map(id=>({kind:'card',id}));
  const rel=rollRelic();if(rel)items.push({kind:'relic',id:rel});
  items.push({kind:'remove'});items.forEach(it=>it.price=priceOf(it));
  run.stock={floor:run.floor,items,bought:[]};
 }
 const st=run.stock,again=focus=>show('shop',{site,items:st.items,gold:run.gold,focus,again:focus!=null,canRemove:run.deck.length>1,
  onBuy:i=>{
   const it=st.items[i];if(!it||it.sold||run.gold<it.price)return again(i);
   if(it.kind==='remove')return pickCard(site.removeName||'Remove a card','',null,null,k=>{
    if(k!=null){run.gold-=it.price;it.sold=true;st.bought.push(`removed ${cname(run.deck[k])}`);run.deck.splice(k,1)}again(i)},true,'shop');
   run.gold-=it.price;it.sold=true;
   if(it.kind==='card'){run.deck.push(it.id);st.bought.push(cname(it.id))}else{gainRelic(it.id);st.bought.push(rname(it.id))}
   again(i);
  },
  onLeave:()=>{log('shop',site.title,st.bought.length?`Bought ${st.bought.join(', ')}.`.replace(/Bought removed/,'Paid to remove'):'Bought nothing.');run.floorsCleared=run.floor+1;run.stock=null;T(next)}});
 again(null);
}

/* ---------- the campfire ---------- */
/* the campfire: one choice between Rest and Dig. Attune is always there and free, before and after that choice. */
function camp(after){
 const s=(C.sites||{}).campfire||{title:'Campfire',rest:{label:'Rest'},dig:{label:'Dig'}};
 const attuneCh={label:(s.attune&&s.attune.label)||'Attune',hint:run.points?`Spend ${run.points} attribute point${run.points===1?'':'s'}.`:'Look over your attributes. No points to spend.'};
 if(after){   // rested or dug: Attune, or move on
  const ev={id:'campfire',title:s.title,bg:s.bg||'camp',body:s.after||'The fire has burned low.',choices:[attuneCh,{label:(s.leave&&s.leave.label)||'Move on',hint:'Leave the fire.'}]};
  return show('event',{event:ev,run:runView(),canChoose:()=>({ok:true}),onChoose:i=>{if(i===0)return T(()=>attune(()=>T(()=>camp(true))));run.floorsCleared=run.floor+1;T(next)}});
 }
 const pct=set('restPct'),heal=Math.max(0,Math.min(run.maxHp-run.hp,Math.round(run.maxHp*pct/100))),pr=Math.max(0,Math.min(100,set('digRelic')));
 const ev={id:'campfire',title:s.title,bg:s.bg||'camp',body:s.body||'',choices:[
  {label:s.rest.label,hint:`Heal ${pct}% of your max HP${heal?` (+${heal})`:''}${carry()?' and refill your flasks':''}.`},
  {label:s.dig.label,hint:pr>=100?'A relic.':pr<=0?'A choice of three cards.':`${pr}%: a relic. Otherwise a choice of three cards.`},
  attuneCh]};
 const done=(text,mech,changes)=>show('eventResult',{event:ev,run:runView(),changes,text:text+(mech?`\n\n${mech}`:''),onContinue:()=>T(()=>camp(true))});
 show('event',{event:ev,run:runView(),canChoose:()=>({ok:true}),onChoose:i=>{
  if(i===2)return T(()=>attune(()=>T(camp)));
  if(i===0){const fill=flaskMax()-flaskNow();run.hp+=heal;run.flaskNow=null;
   const mech=[heal?`Healed ${heal}.`:'',carry()&&fill>0?`Refilled ${fill} flask charge${fill===1?'':'s'}.`:''].filter(Boolean).join(' ')||'You were already whole.';
   log('camp',s.title,'Rested. '+mech);return done(s.rest.result||'',mech,[])}
  const roll=Math.random()*100;
  if(roll<pr){const id=rollRelic();if(id){gainRelic(id);log('camp',s.title,`Dug up the relic ${rname(id)}.`);return done(s.dig.relic||'',`Gained the relic ${rname(id)}.`,[{t:'relic',id}])}}
  {const cards=threeCards();
   return T(()=>show('reward',{title:'Unearthed',bg:'camp',cards,relic:null,run:runView(),onPick:pick=>{
    if(pick&&pick.type==='card'){run.deck.push(pick.id);log('camp',s.title,`Dug up teachings. Took ${cname(pick.id)}.`);T(()=>done(s.dig.cards||'',`${cname(pick.id)} added to your deck.`,[{t:'add',e:pick.id}]))}
    else{log('camp',s.title,'Dug up teachings. Took none.');T(()=>done(s.dig.cards||'','You leave the pages to the fire.',[]))}
   }}))}
 }});
}

/* ---------- attributes: spend level points (campfire) ---------- */
function attune(back){
 const s=(C.sites||{}).campfire||{};
 show('attrs',{title:(s.attune&&s.attune.title)||'Attune',bg:'camp',attrs:{...run.attrs},points:run.points,level:run.level,
  maxHpFor:v=>run.maxHp+10*(v-run.attrs.vig),
  onConfirm:a=>{
   const spent=Object.keys(a).reduce((n,k)=>n+Math.max(0,a[k]-run.attrs[k]),0);
   if(spent>0){
    const dv=a.vig-run.attrs.vig;if(dv){run.maxHp+=10*dv;run.hp+=10*dv}
    const ups=(C.attributes||[]).filter(d=>a[d.id]>run.attrs[d.id]).map(d=>`${d.n} ${run.attrs[d.id]}→${a[d.id]}`);
    run.attrs=a;run.points-=spent;log('camp','Attuned',ups.join(', ')+'.');
   }
   back();
  },onBack:back});
}

/* ---------- end of run ---------- */
function finish(result){
 run.stats.timeMs=Date.now()-run.startedAt;
 const rec={id:run.id,startedAt:run.startedAt,endedAt:Date.now(),result,starter:run.starter,hp:run.hp,maxHp:run.maxHp,level:run.level,attrs:run.attrs,deck:[...run.deck],relics:[...run.relics],level:run.level,attrs:run.attrs,
  floorsCleared:result==='victory'?FLOORS.length:Math.max(0,run.floorsCleared),killedBy:run.killedBy,log:run.log,stats:run.stats};
 saveHistory(rec);run=null;
 show('summary',{run:rec,totalFloors:FLOORS.length,onDone:()=>T(menu)});if(window.DeckView)DeckView.set({deck:rec.deck,relics:rec.relics,force:true});
}
Engine.onQuit=m=>{
 if(m==='lab'||!run)return T(menu);
 const sn=Engine.snapshot();run.hp=sn.hp;for(const k in sn.stats)run.stats[k]=(run.stats[k]||0)+sn.stats[k];
 const ft=FLOORS[run.floor].type;log(ft==='boss'?'boss':'fight',ft==='boss'?'Boss':ft==='event'?'Ambush':'Fight',`Abandoned the run mid-fight. ${sn.stats.damageDealt} dealt, ${sn.stats.damageTaken} taken.`);T(()=>finish('abandoned'));
};
window.__run=()=>run;

/* ---------- boot ---------- */
let booted=false;const boot=()=>{if(booted)return;booted=true;UI.init({root,content:C,backgrounds:BGS});Engine.setBackgrounds(BGS);menu()};
const t=setTimeout(boot,900);
fetch('assets/backgrounds.json').then(r=>r.ok?r.json():{}).then(m=>{BGS={...BGS,...m}}).catch(()=>{}).finally(()=>{clearTimeout(t);boot()});
})();
