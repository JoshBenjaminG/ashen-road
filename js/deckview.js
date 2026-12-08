/* The top bar and the viewers it opens, available anywhere: a slim strip across the top of the stage with
   your relics, a map icon and a card-back deck icon (icons only). Out of combat it's there during a run; in
   combat only while the fight is paused (pause menu or a Focus draft). Owner: lead.
   DeckView.show(view) opens 'deck' (default) or 'map'; DeckView.open says whether a viewer is up.
   Keys: V / pad View opens the deck, again switches to the map, again closes. M opens the map.
   run.js / engine.js call DeckView.set({deck, relics, floors}); pass force:true to show the bar on a screen
   outside a run (the Parting Gift, the summary); DeckView.set(null) clears it. The engine calls tick(visible). */
window.DeckView=(()=>{
 let host=null,bar=null,layer=null,view=null,cur=0,items=[],vis=false,live=null,shown='',bf=false,bcur=0,tipOn=false,tipEl=null,st={deck:[],relics:[],floors:[],force:false};
 const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 function ensure(){
  if(host)return;
  host=document.createElement('div');host.id='overlay';host.className='screen ov';
  host.innerHTML='<div class="ui-s"><div class="tb" hidden></div><div class="dv-layer"></div></div>';
  (document.getElementById('fig')||document.body).appendChild(host);
  bar=host.querySelector('.tb');layer=host.querySelector('.dv-layer');
  bar.addEventListener('mousedown',e=>e.preventDefault());
  bar.addEventListener('mouseleave',()=>{if(!bf)tip(null)});
  bar.addEventListener('mouseover',e=>{if(bf)return;const el=e.target.closest('[data-r],[data-k]');if(el&&el!==tipEl)tip(el);else if(!el&&tipEl)tip(null)});
  bar.addEventListener('click',e=>{const r=e.target.closest('[data-r],[data-k]');if(r){if(!tipOn)tip(r);return}const b=e.target.closest('[data-v]');if(!b)return;if(view===b.dataset.v)close();else show(b.dataset.v)});
  layer.addEventListener('mousedown',e=>e.preventDefault());
  layer.addEventListener('click',e=>{
   if(e.target.closest('[data-f="close"]')||e.target.classList.contains('ui-modal'))return close();
   const c=e.target.closest('[data-f^="dk"],[data-f^="n"]');if(!c)return;
   cur=items.indexOf(c);mark();if(c.dataset.entry&&window.CardInfo)CardInfo.show(c.dataset.entry);
  });
  layer.addEventListener('contextmenu',e=>{const c=e.target.closest('[data-entry]');if(c&&window.CardInfo){e.preventDefault();CardInfo.show(c.dataset.entry)}});
 }
 const hasMap=()=>!!(st.floors&&st.floors.rows&&st.floors.rows.length);
 function stat(){const l=live||{};return {hp:l.hp!=null?l.hp:st.hp,maxHp:l.maxHp!=null?l.maxHp:st.maxHp,flasks:l.flasks!=null?l.flasks:st.flasks,gold:st.gold}}
 function statHTML(){
  const s=stat();let h='';
  if(s.hp!=null&&s.maxHp){const pct=Math.max(0,Math.min(100,s.hp/s.maxHp*100));
   h+=`<div class="tb-hp${pct<=30?' is-low':''}" role="meter" aria-label="HP" aria-valuemin="0" aria-valuemax="${s.maxHp}" aria-valuenow="${Math.round(s.hp)}"><i style="width:${pct}%"></i><b>${Math.ceil(s.hp)}/${s.maxHp}</b></div>`}
  if(st.level!=null)h+=`<div class="tb-lvl${st.points?' has-pts':''}" data-k="level" aria-label="Level ${st.level}${st.points?`, ${st.points} points to spend`:''}"><b>${st.level}</b>${st.points?`<i>${st.points}</i>`:''}</div>`;
  if(s.gold!=null)h+=`<div class="tb-gold" data-k="gold" aria-label="${s.gold} gold"><img src="assets/coin_icon.png" alt=""><b>${s.gold}</b></div>`;
  if(s.flasks!=null)h+=`<div class="tb-flask${s.flasks<=0?' is-empty':''}" data-k="flask" aria-label="${s.flasks} flask charges"><img src="assets/flask_icon.png" alt=""><b>${Math.max(0,s.flasks)}</b></div>`;
  return h;
 }
 /* a quick +N / -N that rises off the coin when gold changes */
 function goldPop(d){const c=bar&&bar.querySelector('.tb-gold');if(!c)return;const p=document.createElement('span');p.className='tb-gpop'+(d<0?' is-neg':'');p.textContent=(d>0?'+':'')+d;c.appendChild(p);setTimeout(()=>p.remove(),1100)}
 function renderStat(){const el=bar&&bar.querySelector('.tb-stat');if(!el)return;const h=statHTML();if(h!==shown){shown=h;el.innerHTML=h;if(bf)markBar()}}
 function renderBar(){
  ensure();
  const rel=(st.relics||[]).map(id=>{const r=window.UI&&UI.relicData?UI.relicData(id):null;return `<button type="button" class="tb-rel" data-r="${esc(id)}" aria-label="${esc(r?r.n:id)}">${window.UI&&UI.relicIcon?UI.relicIcon(id,'tb-ico'):''}</button>`}).join('');
  shown='';
  bar.innerHTML=`<div class="tb-stat"></div><span class="tb-gap"></span><div class="tb-rels">${rel}</div>`+
   (hasMap()?`<button type="button" class="tb-btn" data-v="map" title="Map (M)" aria-label="View map"><img src="assets/map_icon.png" alt="" style="aspect-ratio:28/34"></button>`:'')+
   `<button type="button" class="tb-btn" data-v="deck" title="Deck (V)" aria-label="View deck, ${(st.deck||[]).length} cards"><img src="assets/card_back.png" alt="" style="aspect-ratio:24/34"></button>`;
 }
 function set(s){
  const g0=st.gold;
  st={deck:[...((s&&s.deck)||[])],relics:[...((s&&s.relics)||[])],level:s&&s.level,points:s&&s.points,attrs:s&&s.attrs,hp:s&&s.hp,maxHp:s&&s.maxHp,flasks:s&&s.flasks,flaskMax:s&&s.flaskMax,flaskCarry:!!(s&&s.flaskCarry),gold:s&&s.gold,
   floors:s&&s.floors?JSON.parse(JSON.stringify(s.floors)):(s&&s.force?st.floors:null),force:!!(s&&s.force)};
  renderBar();renderStat();if(view)show(view);else onBtn();
  if(g0!=null&&st.gold!=null&&st.gold!==g0)goldPop(st.gold-g0);
 }
 function tick(v,l){
  ensure();live=l||null;if(vis||v)renderStat();if(!v&&bf)blur();v=!!v&&(st.deck||[]).length>0;
  if(v!==vis){vis=v;bar.hidden=!v;const sc=document.getElementById('screen');if(sc)sc.classList.toggle('has-tbar',v);if(!v&&view)close(true)}
 }
 function mark(){
  items.forEach((el,i)=>el.classList.toggle('ui-cur',i===cur));const el=items[cur];if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest'});
  const d=layer.querySelector('[data-detail]');if(!d)return;
  d.innerHTML=el&&el.dataset.entry&&UI.cardLine?UI.cardLine(el.dataset.entry):el&&el.dataset.info?el.dataset.info:'&nbsp;';
 }
 function show(v){
  ensure();if(!window.UI||!UI.deckHTML)return;
  v=v==='map'&&hasMap()?'map':'deck';
  const swap=!!view&&view!==v;
  layer.innerHTML=v==='map'?UI.mapHTML(st.floors):UI.deckHTML(st.deck,'Your Deck');
  if(swap)layer.querySelector('.ui-modal').classList.add('dv-swap');
  if(v==='map'){const n=[...layer.querySelectorAll('[data-f^="n"]')];items=[...n,layer.querySelector('[data-f="close"]')];const here=n.findIndex(el=>/s-(here|current)/.test(el.className));cur=Math.max(0,here)}
  else{items=[...layer.querySelectorAll('[data-f^="dk"]'),layer.querySelector('[data-f="close"]')].filter(Boolean);cur=0}
  view=v;host.classList.add('dv-open');onBtn();mark();
 }
 /* bar focus (controller): Y on the map focuses the bar; left/right picks a relic, the map or the deck */
 const bitems=()=>[...bar.querySelectorAll('[data-k],[data-r],[data-v]')];
 function markBar(){const l=bitems();bcur=Math.max(0,Math.min(l.length-1,bcur));l.forEach((el,i)=>el.classList.toggle('tb-cur',bf&&i===bcur));
  if(bf){const el=l[bcur];if(el&&(el.dataset.r||el.dataset.k)){if(tipEl!==el)tip(el)}else tip(null)}}
 function levelInfo(){const D=(window.CONTENT||{}).attributes||[],a=st.attrs||{};
  return {n:`Level ${st.level}`,text:(st.points?`${st.points} point${st.points===1?'':'s'} to spend at a campfire. `:'')+D.map(d=>`${d.n} ${a[d.id]!=null?a[d.id]:'–'}`).join(' · ')}}
 function goldInfo(){return {n:'Gold',text:'Spend it at the pedlar. Won from fights.'}}
 function flaskInfo(){const base=+(window.Engine&&Engine.setting&&Engine.setting('flaskHeal'))||60;
  const rel=(window.CONTENT&&CONTENT.relics)||{},bonus=(st.relics||[]).reduce((a,id)=>a+(((rel[id]||{}).mods||{}).flaskHeal||0),0),max=st.flaskMax!=null?st.flaskMax:st.flasks;
  return {n:'Flask',text:`Drink in a fight to restore ${base+bonus} HP.${max==null?'':st.flaskCarry?` Holds ${max}. Rest at a campfire to refill.`:` Refills to ${max} each fight.`}`}}
 function tip(el){let t=bar.querySelector('.tb-tip');if(t)t.remove();tipOn=false;tipEl=null;if(!el||!(el.dataset.r||el.dataset.k))return;tipEl=el;
  const r=el.dataset.k==='flask'?flaskInfo():el.dataset.k==='gold'?goldInfo():el.dataset.k==='level'?levelInfo():window.UI&&UI.relicData?UI.relicData(el.dataset.r):null;if(!r)return;
  t=document.createElement('div');t.className='tb-tip';t.innerHTML=`<b>${esc(r.n)}</b><span>${esc(r.text||'')}</span>`;bar.appendChild(t);
  const br=bar.getBoundingClientRect(),er=el.getBoundingClientRect();
  if(er.left-br.left<br.width/2)t.style.left=Math.max(4,er.left-br.left)+'px';else t.style.right=Math.max(4,br.right-er.right)+'px';tipOn=true}
 function focusBar(){if(!vis)return false;bf=true;const l=bitems();bcur=Math.max(0,l.findIndex(e=>e.dataset.v==='deck'));markBar();document.getElementById('screen')?.classList.add('tb-focus');return true}
 function blur(){bf=false;tip(null);markBar();document.getElementById('screen')?.classList.remove('tb-focus')}
 function barInput(a){
  const l=bitems(),el=l[bcur];
  if(a==='left'||a==='prev'){if(bcur>0)bcur--;markBar();return true}
  if(a==='right'||a==='next'){if(bcur<l.length-1)bcur++;markBar();return true}
  if(a==='use'||a==='flask'||a==='go'){if(el&&el.dataset.v){tip(null);show(el.dataset.v)}return true}
  if(a==='deck'||a==='map'){tip(null);show(a);return true}
  if(a==='info'||a==='dodge'||a==='pause'||a==='down'){blur();return true}
  return true;
 }
 function onBtn(){bar.querySelectorAll('[data-v]').forEach(b=>b.classList.toggle('is-on',b.dataset.v===view))}
 function close(now){
  if(!view)return;view=null;onBtn();if(window.CardInfo)CardInfo.hide();
  const m=layer.querySelector('.ui-modal'),done=()=>{if(!view){layer.innerHTML='';host.classList.remove('dv-open')}};
  if(now||!m||matchMedia('(prefers-reduced-motion: reduce)').matches)return done();
  m.classList.add('ui-mclose');setTimeout(done,130);
 }
 function cols(){const n=items.length-1;if(n<=1)return 1;const t=items[0].offsetTop;let c=0;while(c<n&&items[c].offsetTop===t)c++;return Math.max(1,c)}
 function input(a){
  if(!view)return bf?barInput(a):false;
  if(window.CardInfo&&CardInfo.open){if(['info','dodge','pause','use','flask','go','deck','map'].includes(a))CardInfo.hide();return true}
  if(a==='deck'){if(view==='deck'&&hasMap())show('map');else if(view==='map')close();else close();return true}
  if(a==='map'){if(view==='map')close();else show('map');return true}
  if(a==='dodge'||a==='pause'){close();return true}
  const last=items.length-1;
  if(view==='map'){                       // the road runs bottom to top: up climbs it
   if(a==='up'||a==='next'||a==='right')cur=cur===last?last:Math.min(last-1,cur+1);
   else if(a==='down'||a==='prev'||a==='left')cur=cur===last?last-1:Math.max(0,cur-1);
   else if(a==='use'||a==='flask'||a==='go'){if(cur===last)close();return true}
   mark();return true;
  }
  const c=cols();
  if(a==='left'||a==='prev')cur=Math.max(0,cur-1);
  else if(a==='right'||a==='next')cur=Math.min(last,cur+1);
  else if(a==='down')cur=cur===last?last:(cur+c>last-1?last:cur+c);
  else if(a==='up')cur=cur===last?Math.max(0,last-1):Math.max(0,cur-c);
  else if(a==='info'){const e=items[cur]&&items[cur].dataset.entry;if(e&&window.CardInfo)CardInfo.show(e);return true}
  else if(a==='use'||a==='flask'||a==='go'){if(cur===last)close();else{const e=items[cur].dataset.entry;if(e&&window.CardInfo)CardInfo.show(e)}return true}
  mark();return true;
 }
 return {set,tick,show,close,input,focusBar,blur,get active(){return !!view||bf},get barFocus(){return bf},get forced(){return !!st.force},get open(){return !!view},get view(){return view},get visible(){return vis}};
})();
