/* Deck access from anywhere: a slim bar across the top of the stage with your relics and a card-back deck icon,
   and a deck viewer that opens from it (V / View button / click). Out of combat it's always there during a run;
   in combat it only appears while the fight is paused (pause menu or a Focus draft). Owner: lead.
   DeckView.show() opens the viewer, DeckView.open says whether it's up. run.js / engine.js call DeckView.set({deck, relics}); pass force:true to show the bar on a screen outside a run (the Parting Gift, the summary); DeckView.set(null) clears it. the engine calls DeckView.tick(visible) every frame. */
window.DeckView=(()=>{
 let host=null,bar=null,layer=null,isOpen=false,cur=0,items=[],vis=false,st={deck:[],relics:[]};
 const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 function ensure(){
  if(host)return;
  host=document.createElement('div');host.id='overlay';host.className='screen ov';
  host.innerHTML='<div class="ui-s"><div class="tb" hidden></div><div class="dv-layer"></div></div>';
  (document.getElementById('fig')||document.body).appendChild(host);
  bar=host.querySelector('.tb');layer=host.querySelector('.dv-layer');
  bar.addEventListener('mousedown',e=>e.preventDefault());
  bar.addEventListener('click',e=>{if(e.target.closest('.tb-deck'))show()});
  layer.addEventListener('mousedown',e=>e.preventDefault());
  layer.addEventListener('click',e=>{
   if(e.target.closest('[data-f="close"]')||e.target.classList.contains('ui-modal'))return close();
   const c=e.target.closest('[data-f^="dk"]');if(c){cur=items.indexOf(c);mark();if(window.CardInfo)CardInfo.show(c.dataset.entry)}
  });
  layer.addEventListener('contextmenu',e=>{const c=e.target.closest('[data-entry]');if(c&&window.CardInfo){e.preventDefault();CardInfo.show(c.dataset.entry)}});
 }
 function renderBar(){
  ensure();
  const rel=(st.relics||[]).map(id=>{const r=window.UI&&UI.relicData?UI.relicData(id):null;return `<span class="tb-rel" title="${esc(r?r.n+': '+(r.text||''):id)}">${window.UI&&UI.relicIcon?UI.relicIcon(id,'tb-ico'):''}</span>`}).join('');
  bar.innerHTML=`<div class="tb-rels">${rel}</div><button type="button" class="tb-deck" title="View your deck (V / View button)" aria-label="View deck, ${(st.deck||[]).length} cards"><img src="assets/card_back.png" alt=""><b>${(st.deck||[]).length}</b></button>`;
 }
 function set(s){st={deck:[...((s&&s.deck)||[])],relics:[...((s&&s.relics)||[])],force:!!(s&&s.force)};renderBar();if(isOpen)show()}
 function tick(v){
  ensure();v=!!v&&(st.deck||[]).length>0;
  if(v!==vis){vis=v;bar.hidden=!v;const sc=document.getElementById('screen');if(sc)sc.classList.toggle('has-tbar',v);if(!v&&isOpen)close(true)}
 }
 function mark(){items.forEach((el,i)=>el.classList.toggle('ui-cur',i===cur));const el=items[cur];if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest'});
  const d=layer.querySelector('[data-detail]');if(d)d.innerHTML=el&&el.dataset.entry&&UI.cardLine?UI.cardLine(el.dataset.entry):'&nbsp;'}
 function show(){
  ensure();if(!window.UI||!UI.deckHTML)return;
  layer.innerHTML=UI.deckHTML(st.deck,'Your Deck');
  items=[...layer.querySelectorAll('[data-f^="dk"]'),layer.querySelector('[data-f="close"]')].filter(Boolean);
  cur=0;isOpen=true;host.classList.add('dv-open');mark();
 }
 function close(now){
  if(!isOpen)return;isOpen=false;if(window.CardInfo)CardInfo.hide();
  const m=layer.querySelector('.ui-modal'),done=()=>{if(!isOpen){layer.innerHTML='';host.classList.remove('dv-open')}};
  if(now||!m||matchMedia('(prefers-reduced-motion: reduce)').matches)return done();
  m.classList.add('ui-mclose');setTimeout(done,130);
 }
 function cols(){const n=items.length-1;if(n<=1)return 1;const t=items[0].offsetTop;let c=0;while(c<n&&items[c].offsetTop===t)c++;return Math.max(1,c)}
 function input(a){
  if(!isOpen)return false;
  if(window.CardInfo&&CardInfo.open){if(['info','dodge','pause','use','flask','go','deck'].includes(a))CardInfo.hide();return true}
  const n=items.length,last=n-1,c=cols();
  if(a==='left'||a==='prev')cur=Math.max(0,cur-1);
  else if(a==='right'||a==='next')cur=Math.min(last,cur+1);
  else if(a==='down')cur=cur===last?last:Math.min(last,cur+c>last-1?last:cur+c);
  else if(a==='up')cur=cur===last?Math.max(0,last-1):Math.max(0,cur-c);
  else if(a==='info'){const e=items[cur]&&items[cur].dataset.entry;if(e&&window.CardInfo)CardInfo.show(e);return true}
  else if(a==='use'||a==='flask'||a==='go'){if(cur===last)close();else{const e=items[cur].dataset.entry;if(e&&window.CardInfo)CardInfo.show(e)}return true}
  else if(a==='dodge'||a==='pause'||a==='deck'){close();return true}
  mark();return true;
 }
 return {set,tick,show,close,get forced(){return !!st.force},input,get open(){return isOpen},get visible(){return vis}};
})();
