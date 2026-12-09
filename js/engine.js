window.Engine=(()=>{
const $=s=>document.querySelector(s);
const cv=$('#cv'),ctx=cv.getContext('2d'),fig=$('#fig');
const COLS=6,ROWS=3;
const DEF={enemyDmg:1,hazards:true,holeMs:5000,crackMs:9000,fireTick:6,seek:true,punish:true,style:'bn',moveOut:50,moveIn:84,moveEnd:84,movev:2,moveMs:80,ease:'outCubic',chain:70,buffer:120,das:170,arr:90,recovery:180,drawMs:500,regen:1.5,autoAdv:true,preview:true,hitstop:70,shake:1,squash:true,ghosts:true,dust:true,bonk:true,sound:true,enemyMove:true,enemyAtk:true,deadzone:.45,stance:'2',char:'rin',tapMs:200,focusMs:900,boutMs:8000,slowMult:1.8,flaskHeal:60,drinkMs:900,flasks:3,hitCancel:true,dodgeIf:220,dodgeCd:500,trans:'wipe',transMs:420,turnBanner:true,turnMs:1300,bstunMelee:120,bstunRanged:450,blockCut:.7,blockPost:2.2,postRegen:45,gbreakMs:900,parryWin:150,parryWhiff:250,posture:true,postGain:34,breakMs:2000,atkGap:1900,rumble:true,rumbleStep:false,goldStart:60,goldFight:35,restPct:30,digRelic:35,priceCommon:45,priceUncommon:70,priceRare:110,priceRelic:130,priceRemove:60,poker:true,pokerBonus:1,energyOn:false,hitOnStrike:true,flaskCarry:true,pointsPerLevel:1};
const PRESETS={
 'Default':{},
 'Snappy':{moveMs:55,ease:'outExpo',chain:60,buffer:150,das:140,arr:70,recovery:120,hitstop:60},
 'Heavy':{moveMs:140,ease:'outBack',chain:90,buffer:80,das:230,arr:140,recovery:280,hitstop:110,shake:1.4},
 'Snap':{style:'snap',moveMs:90,chain:100,buffer:40,das:200,arr:110,ghosts:false,dust:false},
 'Battle Network 6':{style:'bn',moveOut:50,moveIn:84,moveEnd:84,ghosts:false},
 'No juice':{squash:false,ghosts:false,dust:false,bonk:false,hitstop:0,shake:0,buffer:0}
};
let S={...DEF};
/* movement v2: Battle Network 6 timing became the default; settings saved before that move over to it once */
try{const saved=JSON.parse(localStorage.getItem('gridFeelLab.v1')||'null');if(saved){S={...DEF,...saved};if((saved.movev||0)<2)Object.assign(S,{style:'bn',moveOut:DEF.moveOut,moveIn:DEF.moveIn,moveEnd:DEF.moveEnd,movev:2})}}catch(e){}
const save=()=>{try{localStorage.setItem('gridFeelLab.v1',JSON.stringify(S))}catch(e){}};

const CTRL=[
 {h:'Knight'},
 {k:'char',t:'sel',l:'Character (Testing Grounds)',o:[['rin','Rin, the Timebound (Vanguard)'],['pyre','Maren, the Cinder Adept (Pyre)'],['warden','Tobin, the Gatewarden (Warden)'],['knight','Edric, the knight (all ten stances)']],hint:'Which character sprite to use in Testing Grounds. Runs use the chosen starter\'s character. Stance below only applies to Edric.'},
 {k:'stance',t:'sel',l:'Ready stance',o:[["0", "Vanguard"], ["1", "Ox Guard"], ["2", "Plow"], ["3", "Roof"], ["4", "Fool's Guard"], ["5", "Tail Guard"], ["6", "Shield Wall"], ["7", "Duelist"], ["8", "Berserker"], ["9", "Hanging Guard"]],hint:'The pose he holds between actions. Steps, landings and recoveries all return to it.'},
 {h:'Movement'},
 {k:'style',t:'sel',l:'Move style',o:[['bn','Battle Network 6'],['tween','Slide (tween)'],['snap','Snap (blink)']],hint:'Battle Network 6: a short wind-up, then you step, then a short lock. Holding repeats each cycle; taps during a step are dropped.'},
 {k:'moveOut',t:'rng',l:'BN: wind-up before the step',min:0,max:150,step:1,u:' ms',hint:'BN6: 3 frames (50 ms). You are still on the old panel and can still be hit there.'},
 {k:'moveIn',t:'rng',l:'BN: arrival',min:0,max:200,step:1,u:' ms',hint:'BN6: 5 frames (84 ms) of landing animation on the new panel.'},
 {k:'moveEnd',t:'rng',l:'BN: lock after arriving',min:0,max:200,step:1,u:' ms',hint:'BN6: 5 frames (84 ms) standing before you can act. One full step is 13 frames (218 ms).'},
 {k:'moveMs',t:'rng',l:'Move time',min:30,max:220,step:5,u:' ms',hint:'How long one step takes.'},
 {k:'ease',t:'sel',l:'Easing',o:[['outCubic','Out cubic'],['outExpo','Out expo'],['outBack','Out back (overshoot)'],['linear','Linear']]},
 {k:'chain',t:'rng',l:'Chain window',min:30,max:100,step:5,u:'%',hint:'How far into a step the next action may start.'},
 {k:'buffer',t:'rng',l:'Input buffer',min:0,max:300,step:10,u:' ms',hint:'Early presses wait this long instead of being dropped.'},
 {k:'das',t:'rng',l:'Hold delay',min:80,max:400,step:10,u:' ms',hint:'Hold a direction this long before it repeats (Tetris DAS).'},
 {k:'arr',t:'rng',l:'Repeat rate',min:30,max:250,step:5,u:' ms',hint:'Gap between repeated steps while held (Tetris ARR).'},
 {h:'Cards'},
 {k:'recovery',t:'rng',l:'Card recovery',min:0,max:500,step:10,u:' ms',hint:'Lockout after playing a card. Inputs buffer through it.'},
 {k:'hitOnStrike',t:'tog',l:'Card hits land on the strike frame',hint:'On: a card connects when the blade does (about 55 ms in for slashes and thrusts, 95 ms for casts). Off: it connects the instant you press.'},
 {k:'energyOn',t:'tog',l:'Energy costs (off for now)',hint:'Off: cards cost nothing and show no cost; the energy bar is hidden.'},
 {k:'regen',t:'rng',l:'Seconds per energy',min:.5,max:4,step:.1,u:' s'},
 {k:'autoAdv',t:'tog',l:'Auto-advance selection after use'},
 {k:'preview',t:'tog',l:'Show selected card’s attack area'},
 {h:'Impact'},
 {k:'hitstop',t:'rng',l:'Hitstop',min:0,max:200,step:5,u:' ms',hint:'World freeze on hit. Inputs are held, not dropped.'},
 {k:'shake',t:'rng',l:'Screen shake',min:0,max:2,step:.1,u:'×'},
 {k:'squash',t:'tog',l:'Squash and stretch'},{k:'ghosts',t:'tog',l:'Afterimages'},{k:'dust',t:'tog',l:'Dust puffs'},{k:'bonk',t:'tog',l:'Wall bump feedback'},{k:'sound',t:'tog',l:'Sound'},
 {h:'Controller'},
 {k:'deadzone',t:'rng',l:'Stick deadzone',min:.15,max:.8,step:.05,u:'',hint:'How far the left stick must tilt to count as a step. Release point sits a bit lower so it never flickers.'},
 {k:'rumble',t:'tog',l:'Rumble on hits, damage and bumps'},{k:'rumbleStep',t:'tog',l:'Tiny rumble tick on every step'},
 {h:'Guard and deflect'},
 {k:'blockCut',t:'rng',l:'Guard damage reduction',min:0,max:1,step:.05,u:'',hint:'Share of damage a held guard stops. A deflect (guard pressed just before impact) stops all of it.'},
 {k:'blockPost',t:'rng',l:'Your posture per guarded damage',min:0,max:5,step:.1,u:'×',hint:'Guarding fills your posture bar. A 20 damage hit at 2.2× adds 44. At 100 your posture breaks and you stagger.'},
 {k:'postRegen',t:'rng',l:'Your posture recovery',min:5,max:150,step:5,u:'/s',hint:'Drains once you have not guarded a hit for 0.6 s.'},
 {k:'gbreakMs',t:'rng',l:'Posture break stagger',min:200,max:2000,step:50,u:' ms'},
 {k:'bstunMelee',t:'rng',l:'Blockstun: melee',min:0,max:800,step:10,u:' ms',hint:'How long a guarded melee hit locks you. Shorter than the enemy recovery means you act first.'},
 {k:'bstunRanged',t:'rng',l:'Blockstun: ranged',min:0,max:1200,step:10,u:' ms',hint:'How long a guarded ranged hit pins you. Move or deflect instead.'},
 {t:'btns',items:[['Forgiving (Sekiro-ish)',{parryWin:220,parryWhiff:0,postGain:25}],['Punishing (Souls-ish)',{parryWin:100,parryWhiff:450,postGain:50}]]},
 {k:'parryWin',t:'rng',l:'Deflect window',min:40,max:400,step:10,u:' ms',hint:'How long after pressing guard a hit still counts as a deflect.'},
 {k:'parryWhiff',t:'rng',l:'Re-press lockout',min:0,max:800,step:10,u:' ms',hint:'Pressing guard again this soon after the last press opens no deflect window, so mashing does not work. 0 allows mashing.'},
 {k:'posture',t:'tog',l:'Deflects build enemy posture'},
 {k:'postGain',t:'rng',l:'Enemy posture per deflect',min:10,max:100,step:2,u:'',hint:'At 100 the enemy breaks: stunned, no attacks, double damage taken.'},
 {k:'breakMs',t:'rng',l:'Break duration',min:500,max:4000,step:100,u:' ms'},
 {h:'Flask and focus'},
 {k:'flasks',t:'rng',l:'Flask charges',min:1,max:6,step:1,u:'',hint:'Refilled when you restart the round or vanquish the revenant.'},
 {k:'flaskHeal',t:'rng',l:'Flask heal',min:10,max:200,step:5,u:' HP'},
 {k:'drinkMs',t:'rng',l:'Drink time',min:300,max:2000,step:50,u:' ms',hint:'Committed: no cards, parry or dodge while drinking. Heals just past halfway.'},
 {k:'tapMs',t:'rng',l:'Tap or hold',min:100,max:400,step:10,u:' ms',hint:'Let go of A / F before this to drink. Keep holding past it to start focusing.'},
 {k:'focusMs',t:'rng',l:'Focus charge time',min:300,max:2500,step:50,u:' ms',hint:'How long you must keep holding before the card screen opens.'},
 {k:'boutMs',t:'rng',l:'Bout length before focus',min:2000,max:20000,step:500,u:' ms',hint:'After each card draft, focus stays locked this long.'},
 {k:'slowMult',t:'rng',l:'Slowdown while drinking or focusing',min:1,max:4,step:.1,u:'×',hint:'Multiplies how long each step takes.'},
 {k:'hitCancel',t:'tog',l:'Getting hit breaks focus'},
 {h:'Dodge (placeholder)'},
 {k:'dodgeIf',t:'rng',l:'Dodge invincibility',min:60,max:500,step:10,u:' ms'},
 {k:'dodgeCd',t:'rng',l:'Dodge cooldown',min:100,max:1500,step:50,u:' ms'},
 {h:'Floor transitions'},
 {k:'trans',t:'sel',l:'Transition',o:[['wipe','Stepped wipe'],['dissolve','Pixel dissolve'],['iris','Iris'],['blinds','Blinds'],['ember','Ember burn'],['slash','Blade slash'],['random','Random each time'],['off','Off']],hint:'Plays between floors: entering a floor, after fights, after rewards and events, and back to the menu.'},
 {k:'transMs',t:'rng',l:'Transition speed',min:150,max:1200,step:10,u:' ms',hint:'Length of the whole wipe: old floor out, new floor in, in one pass.'},
 {t:'btns',items:[['Preview: wipe',()=>window.Transitions&&Transitions.preview('wipe')],['Dissolve',()=>window.Transitions&&Transitions.preview('dissolve')],['Iris',()=>window.Transitions&&Transitions.preview('iris')],['Blinds',()=>window.Transitions&&Transitions.preview('blinds')],['Ember',()=>window.Transitions&&Transitions.preview('ember')],['Slash',()=>window.Transitions&&Transitions.preview('slash')]]},
 {h:'Turn banner'},
 {k:'turnBanner',t:'tog',l:'Show a TURN banner after each draft'},
 {k:'turnMs',t:'rng',l:'Banner length',min:500,max:2500,step:50,u:' ms',hint:'The fight is frozen while it plays, then starts.'},
 {h:'Poker hands'},
 {k:'poker',t:'tog',l:'Picks must make a poker hand',hint:'One card alone is always allowed. Off: pick anything.'},
 {k:'pokerBonus',t:'rng',l:'Hand bonus scale',min:0,max:3,step:.1,u:'×',hint:'Pair +5%, two pair +10%, trips +15%, straight +20%, flush +22%, full house +30%, quads +40%, straight flush +50%, five of a kind +60% damage for the bout, times this.'},
 {h:'Road: gold, pedlar, campfire'},
 {k:'goldStart',t:'rng',l:'Starting gold',min:0,max:300,step:5,u:' g',hint:'Takes effect on the next new run.'},
 {k:'goldFight',t:'rng',l:'Gold per fight won',min:0,max:150,step:5,u:' g',hint:'Each win pays this, give or take 5.'},
 {k:'priceCommon',t:'rng',l:'Pedlar: common card',min:5,max:300,step:5,u:' g'},
 {k:'priceUncommon',t:'rng',l:'Pedlar: uncommon card',min:5,max:300,step:5,u:' g'},
 {k:'priceRare',t:'rng',l:'Pedlar: rare card',min:5,max:300,step:5,u:' g'},
 {k:'priceRelic',t:'rng',l:'Pedlar: relic',min:5,max:400,step:5,u:' g'},
 {k:'priceRemove',t:'rng',l:'Pedlar: remove a card',min:5,max:300,step:5,u:' g'},
 {k:'pointsPerLevel',t:'rng',l:'Attribute points per level',min:0,max:5,step:1,u:'',hint:'You level up after each floor; spend the points at a campfire.'},
 {k:'flaskCarry',t:'tog',l:'Flasks carry over between fights',hint:'On: what you drink stays drunk until you rest at a campfire. Off: flasks refill at the start of every fight.'},
 {k:'restPct',t:'rng',l:'Campfire: rest heals',min:5,max:100,step:5,u:'% max HP'},
 {k:'digRelic',t:'rng',l:'Campfire: dig finds a relic',min:0,max:100,step:5,u:'%',hint:'Otherwise it finds a choice of three cards. Digging always finds something.'},
 {h:'Opponent'},
 {k:'atkGap',t:'rng',l:'Enemy attack gap',min:700,max:4000,step:100,u:' ms',hint:'Shortest time between enemy attacks. Lower it to drill parries.'},
 {k:'enemyMove',t:'tog',l:'Enemy moves'},{k:'enemyAtk',t:'tog',l:'Enemy attacks (telegraphed)'},
 {k:'enemyDmg',t:'rng',l:'Enemy damage',min:.25,max:2,step:.05,u:'×',hint:'Multiplies every enemy hit. Elites and ascension multiply on top.'},
 {k:'seek',t:'tog',l:'Enemies line up before row attacks',hint:'Battle Network style: shockwaves and row attacks step into your row first.'},
 {k:'punish',t:'tog',l:'Enemies punish drinking',hint:'Some enemies attack sooner when you raise a flask.'},
 {k:'hazards',t:'tog',l:'Panel hazards',hint:'Cracked panels (break into holes when you step off), holes (cannot be entered) and burning panels.'},
 {k:'holeMs',t:'rng',l:'Holes last',min:1000,max:15000,step:500,u:' ms'},
 {k:'crackMs',t:'rng',l:'Cracks last',min:1000,max:20000,step:500,u:' ms'},
 {k:'fireTick',t:'rng',l:'Burning panel damage',min:0,max:20,step:1,u:' per 0.5 s',hint:'Unguardable. Step off.'}
];
const fmt=(c,v)=>(c.step<1?(+v).toFixed(c.step<.1?2:c.step%.1?2:1):v)+(c.u||'');
function buildRack(){
 $('#ctrls').innerHTML=CTRL.map(c=>{
  if(c.h)return `<h2>${c.h}</h2>`;
  if(c.t==='btns')return `<div class="presets" style="margin:2px 0 6px">${c.items.map(([n],i)=>`<button class="btn" data-pp="${CTRL.indexOf(c)}:${i}">${n}</button>`).join('')}</div>`;
  if(c.t==='tog')return `<label class="tog">${c.l}<input type="checkbox" data-k="${c.k}"${S[c.k]?' checked':''}></label>`;
  const hint=c.hint?`<div class="h">${c.hint}</div>`:'';
  if(c.t==='sel')return `<div class="row"><div class="l"><span>${c.l}</span></div><select data-k="${c.k}">${c.o.map(([v,t])=>`<option value="${v}"${S[c.k]===v?' selected':''}>${t}</option>`).join('')}</select>${hint}</div>`;
  return `<div class="row"><div class="l"><span>${c.l}</span><output id="o-${c.k}">${fmt(c,S[c.k])}</output></div><input type="range" data-k="${c.k}" min="${c.min}" max="${c.max}" step="${c.step}" value="${S[c.k]}">${hint}</div>`;
 }).join('');
 $('#presets').innerHTML=Object.keys(PRESETS).map(n=>`<button class="btn" data-p="${n}">${n}</button>`).join('');
}
buildRack();
energyUI();
$('#ctrls').addEventListener('input',e=>{
 const k=e.target.dataset.k;if(!k)return;const c=CTRL.find(x=>x.k===k);
 S[k]=c.t==='tog'?e.target.checked:c.t==='rng'?+e.target.value:e.target.value;
 if(c.t==='rng')$('#o-'+k).textContent=fmt(c,S[k]);
 if(k==='char'&&mode==='lab')setCharSprite(S.char);
 if(k==='energyOn')energyUI();
 save();
});
$('#ctrls').addEventListener('click',e=>{const v=e.target.dataset&&e.target.dataset.pp;if(!v)return;const [a,b]=v.split(':').map(Number);const it=CTRL[a].items[b];if(typeof it[1]==='function'){it[1]();e.target.blur();return}Object.assign(S,it[1]);save();buildRack();banner(it[0]+' parry')});
$('#ctrls').addEventListener('change',e=>{if(e.target.tagName!=='INPUT'||e.target.type!=='range')e.target.blur()});
$('#ctrls').addEventListener('pointerup',e=>{if(e.target.type==='range')e.target.blur()});
$('#presets').addEventListener('click',e=>{const n=e.target.dataset.p;if(!n)return;S={...DEF,...PRESETS[n]};save();buildRack();banner(n+' preset')});
$('#copy').addEventListener('click',async e=>{try{await navigator.clipboard.writeText(JSON.stringify(S,null,1));e.target.textContent='Copied'}catch(err){e.target.textContent='Copy blocked'}setTimeout(()=>e.target.textContent='Copy settings',1400)});

/* ---------- audio ---------- */
let AC=null,NB=null;
function ac(){if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();const n=AC.sampleRate*.4;NB=AC.createBuffer(1,n,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1}catch(e){AC=null}}if(AC&&AC.state==='suspended')AC.resume();return AC}
function tone(f,d,type,v,slide,delay){if(!S.sound)return;const a=ac();if(!a)return;const t=a.currentTime+(delay||0),o=a.createOscillator(),g=a.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f*slide),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.03)}
function noise(d,v,freq){if(!S.sound)return;const a=ac();if(!a)return;const t=a.currentTime,s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=NB;f.type='bandpass';f.frequency.value=freq;f.Q.value=.8;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(a.destination);s.start(t);s.stop(t+d+.03)}
const SFX={
 move:()=>tone(500+Math.random()*60,.045,'square',.035,1.5),
 bonk:()=>{tone(120,.08,'square',.06,.6);noise(.05,.05,300)},
 select:()=>tone(1250,.03,'triangle',.06),
 use:()=>{noise(.1,.07,2400);tone(320,.09,'sawtooth',.025,2.2)},
 hit:()=>{noise(.16,.2,500);tone(170,.14,'square',.08,.4)},
 raise:()=>tone(760,.035,'triangle',.035,1.3),
 clang:()=>{tone(1900,.22,'square',.045,.75);tone(2600,.16,'triangle',.05,1.05);noise(.09,.18,3200)},
 brk:()=>{tone(420,.35,'sawtooth',.06,.35);tone(210,.4,'square',.05,.5);noise(.3,.15,700)},
 fail:()=>tone(95,.12,'sawtooth',.05,.9),
 warn:()=>tone(900,.05,'square',.025),
 hurt:()=>{tone(240,.22,'sawtooth',.07,.45);noise(.12,.1,900)},
 heal:()=>{tone(660,.08,'triangle',.06,1.3);tone(990,.1,'triangle',.05,1.2,.07)},
 draw:()=>tone(1700,.02,'triangle',.025),
 drink:()=>{tone(300,.12,'sine',.05,1.4);tone(400,.12,'sine',.045,1.3,.16);tone(340,.14,'sine',.045,1.5,.32)},
 healed:()=>{tone(660,.1,'triangle',.05,1.3);tone(990,.16,'triangle',.05,1.2,.08)},
 focus:()=>{tone(180,.7,'sine',.05,2.6);tone(270,.7,'triangle',.025,2.4,.1)},
 open:()=>{tone(523,.1,'triangle',.05);tone(784,.18,'triangle',.05,1,.08);tone(1046,.22,'triangle',.04,1,.16)},
 go:()=>{noise(.12,.08,1800);tone(392,.12,'square',.03,2)},
 fizzle:()=>{noise(.16,.07,600);tone(300,.2,'sawtooth',.03,.4)},
 dodge:()=>{noise(.1,.08,2600);tone(700,.06,'triangle',.03,.6)},
 ko:()=>{noise(.4,.2,250);tone(300,.4,'square',.06,.25)},
 level:()=>{[392,523,659,784].forEach((f,i)=>tone(f,.22,'triangle',.06,1,i*.08));tone(1046,.5,'sine',.05,1,.34)},
 died:()=>{tone(98,2.4,'sine',.13,.7,.35);tone(147,2.0,'triangle',.05,.7,.35);tone(49,3.0,'sine',.12,.9,.35);noise(1.2,.05,90)}
};

/* ---------- state ---------- */
const EASE={linear:t=>t,outCubic:t=>1-(1-t)**3,outExpo:t=>t>=1?1:1-Math.pow(2,-10*t),outBack:t=>{const c1=1.70158,c3=c1+1;return 1+c3*(t-1)**3+c1*(t-1)**2}};
const P={c:1,r:1,x:1,y:1,fx:1,fy:1,tx:1,ty:1,mt:1,moving:false,rec:0,hp:200,max:200,inv:0,sx:1,sy:1,lunge:0,bonk:0,bdx:0,bdy:0,pst:0,pt:0,block:false,post:0,pzT:0,gbrk:0,blkT:-9e9,lastPress:-9e9,home:null,bstun:0,openT:-9e9};
const E={c:4,r:1,x:4,y:1,fx:4,fy:1,mt:1,hp:600,max:600,flash:0,moveCd:1200,atkCd:2600,dead:0,charge:0,kb:0,post:0,postT:0,broken:0};
let gt=0,stop=0,trauma=0,bannerMsg=null,deathT=0;
const buf=[],held=new Map(),ghosts=[],parts=[],nums=[],fx=[],warns=[];
const tileFlash=[...Array(COLS)].map(()=>[0,0,0]);
/* panel hazards on the player's 3x3 (Battle Network): crack = breaks into a hole when you step off it; hole = cannot be entered;
   fire = burns while you stand on it. Each has t (ms left). */
const PAN=[0,1,2].map(()=>[null,null,null]);
const panAt=(c,r)=>c>=0&&c<3&&r>=0&&r<3?PAN[c][r]:null;
const isHole=(c,r)=>{const p=panAt(c,r);return !!p&&p.k==='hole'};
function stepOff(c,r){const p=panAt(c,r);if(p&&p.k==='crack'){PAN[c][r]={k:'hole',t:S.holeMs,t0:S.holeMs};for(let i=0;i<8;i++)parts.push({x:tx(c)+(Math.random()-.5)*40,y:ty(r)-4,vx:(Math.random()-.5)*.05*tw/100,vy:.02*tw/100,g:.0003*tw/100,life:380,max:380,col:'70,58,72',sz:tw*.03});tone(140,.18,'sawtooth',.05,.5)}}
function leavePanels(tiles,lv){
 if(!S.hazards||!lv)return;
 for(const [c,r] of tiles){if(c<0||c>2)continue;const here=P.c===c&&P.r===r;
  if(lv.k==='fire'){PAN[c][r]={k:'fire',t:lv.ms||2500,t0:lv.ms||2500,tick:0};continue}
  let holes=0;for(const col of PAN)for(const q of col)if(q&&(q.k==='hole'||q.k==='crack'))holes++;
  if(holes>=4)continue;                                        // never more than four broken panels: always somewhere to stand
  const k=here||lv.k==='crack'?'crack':'hole',ms=k==='crack'?S.crackMs:(lv.ms||S.holeMs);PAN[c][r]={k,t:ms,t0:ms}}
}
const stats={moves:0,bonks:0,buffered:0,dropped:0,waits:[],hits:0,whiffs:0,parries:0,pwhiffs:0,breaks:0};

const BASE_ICON={"cleave":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABYAAAAWCAYAAADEtGw7AAABDklEQVR42mNgGAXUBKoa1v+pbqCqhvX/l+8//Kea4aoa1v/rexbgNJSJXEOjUlIZspIDGKbN3cBAdZfW9yygThCMGkodQ6NMJf7TxNDfzxf8jzKV+E81Q9nZuP/3RCn9f7Y79P/v5wuoG6bsbNz/dSQE/vdEKVFsKErOUxHhYTBWkWC4/IiNYXG2EUNNNAODKe9dBooM1pYS/2+iJAiXWLDvHcPrK1sZFm7qQIlQYgEzLNJefmZgePb+B4OUICfDmXvvGe68/cEg9usTw/Sp2xmWnX7BSFZK2N9l+P/38wX/taXE/2tLif9HDnNy44vx2e7Q/wwMDAw3z99hmL36OXmuw5USnu0O/U9OOOIDALCo1CpSdWwOAAAAAElFTkSuQmCC","sweep":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABYAAAAWCAYAAADEtGw7AAABuUlEQVR42mNgoBFgJKQgylTiPzbxZadf4NXLgk+SnY37v5EqF0N+bx2mpF/Ff3wWEHQxOxv3/9YQcYQPEo0ZGBgYGER1vBkYGBgY4v0qsBrOQmyYnbv9jWHtxc8MDAxnoRZADF+4qYOBwa/iP6GgwelqZDY7G/f/niil/892h/7//XzB/9/PF/zHFRdkWYbPcCZyDf756ytj9ZqXDMvmn2V4fWUrhjwTNdPuwk0d8ORJkcH4XM1Eq5w3MAaralj/V9WwxpuMgvV5STNYVcP6f1RKKsOR41sZcBnOzsb9PzVUEp4bjyyeiN9gmKGmxloM0+ZuwOvasxc+wrP47NXP4dmbBZ+hp89eY1g2ZzbD7RtHGbGVeqmhkgzqhioYroUXQrC0d/qzMgM2Q6NMJeBlAUwtsqE3z99BcS0DAwMDIzsb9//7W70YGBgYGELbmRhkFZQZ1LXU4Iays3H///JwKkO8XwUDzECb2Hx4usVmKIbBMMNfPXsC936UqQRKmQwzcNn8swzGBvxYDYUHBbrhJVWHGZadfsGIXhbDAMzAtRc/M/z89ZWRYGn1bHcoRvEHKybRMdnlLqUAAKRI5+LctWnEAAAAAElFTkSuQmCC","lunge":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABYAAAAWCAYAAADEtGw7AAABAElEQVR42mNgGAVQwEiOJnY27v/oYj9/fWWkyGB2Nu7/rSHiGOLVa16iGM5IrgtJdnGUqcR/BgYGhmWnXzDicyEul+J02f4uw/+/ny/4D7MAJo4L4zKLCV3g7IWPWL2JC+MymIWBgYFBW0ocbvOCfe8Y8qFsVQ3r/+Skmts3jjIysrNx/48wk0W4+M4Lhr3XH1CUhm0svSEuRgdCPzYwaDnOZjC2sseqcWJvGXEZBDkSVIVYGc6fn8AQ71fBsPbiZ7Jc/PPXV0YW5DTIzsb9P8FJCGfaJAVgpIpzt78xHFk8kfplBSxYkH1BTE4jqRDCl+sI5ThGcssJSsJ/FFAHAADrKH8wgZSAjAAAAABJRU5ErkJggg==","ember_bolt":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABYAAAAWCAYAAADEtGw7AAABe0lEQVR42u1UPWvCUBQ9UUksKShkdeosFR2LoJQOnURwSEfpaCFLt/6GFoqDY9EhRQuCZOpUGnBudSjdCgXXgAUtKpXbQfNMXhJqvzYPZLjvvpx7ct55ATbYgIfwnc3NTIz81o8e3oQfK2hmYkTPZ0TvPc/jN9AzSRJlms7GAq9S1U8WC4/3voNb508u5RGedFJPIVruUyO5aBmDOXRTY3usuxco1Vs3a6cCtWsC2RzZ5CFnfzobC9FyH41kBAeZrVVjqdK6uAr2qlNxlSG+z5Pqpgak86z2qAWAYg0AoHZNZl2IPyAnqTGYezy1tMMv1bqIJVF2kbqwJFdOj4OtSOeB1xtvKiRRplJcQCERZlZoxmhhx+Uue9nPZ2V/ByjW0MrmWDIizoNrD2VqDz9QGoxQSIRRLWwzckYSpNqh1qPYzq8kygQApfgq5ky1/dmcVXyOBS6/cF4Oe4CNST211uUIVOxX+w1y2rjWf0ESZaLrPQoi+hX+hfQv8Am6na07DUxPzgAAAABJRU5ErkJggg==","fire_pot":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABYAAAAWCAYAAADEtGw7AAABkUlEQVR42rWVP0vDQBjGnyuSPyS0llQMklJIi0txsqCoH8DZxclNcBBHF7+Cs4NfQPBbOCp2cLAIIoVikQgtJdLatA7n1KOm9+Zi0XcLl/zuued97g0wZ+maxfnTGe8culzXLI6/Kl2zuK5ZnH8+cH61NQNfmAcIAJfHGwAAY3EbADAaD9j0eywNbL20JNSc7K0BAI4u7qTA1Ip1zeKbq3nxfP/Yxu1zjwT+yoqbRgg3ZwAAPMdE9JVRfpNJA3ZzBjzHhOeYKLl2ql4kKq6uLHMACMIIQRjNrDXe3kk7WBK05ufR7g6l6we7ZZxfN0DBGQWdHL/k2vCLWfJUFJzJUrBTLsBzTAAgPZ3eTAaf8bhSsBGEkQC3gj6p1i9m0Xz9UKdC1yzu5gzU/Hzqm+gXszjdr4pGk3GLd5+qVtAXamWqpTmmkiAryorEHNebPajWqUj+AI/GA/bSgfAqyevptNSbPXUq4pZM0iHzOMk2Rk20SsEWgydek83a3SGCMEp3QeLwpMFEQZWDXvUvU83kf6lv4oCgENhp+BkAAAAASUVORK5CYII=","mend":"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABYAAAAWCAYAAADEtGw7AAAB7ElEQVR42q1VMUscQRT+Zjl2AwupvEJQcrIS9YrASZQrVoRTUiiBYGVjAlZikaTS9v5CLCyPI+lFEK8S4XCLcMWmCcIFlshxaHEIIiyy2zwb37Izt3cOeF+1zM58b9773vdGQBPFSoH4+/L8SmAUsEyb9usrdH1Xp+u7OqWDDIKhS/7ndw9+p6V9GQMjgmXaNJRY3aBL+v90TTprPLdBxY/jX4mYXOsoDsXUegNRHAqtlNKHLdOmDzvviNdYzEFC9pWCoxYrBfr42cHZURXFSoEcN4/xvzECr4eJt6+xND8Dv9NK/muJx6TpwwzXGUOzFuDg0AOAgeTGMFIAuPDbWN2oIvB60r7nyHNqfTlNJj35GeDy/EqogkZxKJq1gACgVM5j73tDcqTIEm9520GpnE9IeX1zcRLd2wfcjIvE2hxQ7QgxrDOiOBTp9BbiV+jePuD9/jS+fdrC6kZVmh2WaRMHyBQvikPhuHmpM7LsfXZUTWpbrBQkDxhZN00Tcr2z4HdaUtekTZJTXTe13pBaLe22dEcwvu66fR6QiJ9sSZzq0vwMDg69RMTA62FhcTKTvFRu92WTU2vL5bjw2+j+u0ezFkjr6u2atYB4j9a0Uoks06Yv7iytzL0hnQmYG9QVL53PIxv0L34ldB+CR4vYJCsEKaO+AAAAAElFTkSuQmCC"};

/* ---------- cards: definitions come from CONTENT.cards. A deck entry is '<id>[+][@<value><suit>|@W][#n]': '+' is the upgraded
   card, '@7s' its suit and value (js/poker.js), '#n' marks a fused card made in this fight ---------- */
const CT=()=>window.CONTENT||{};
const FALLBACK_CARDS={
 cleave:{n:'Cleave',cost:1,dmg:80,shape:'ahead1',anim:'slash',fx:'slash',c:'#e0bf62',area:'1 tile ahead',up:{dmg:110}},
 sweep:{n:'Sweeping Arc',cost:2,dmg:80,shape:'column',anim:'slash',fx:'wide',c:'#e0bf62',area:'column ahead',up:{dmg:110}},
 lunge:{n:'Lunge',cost:2,dmg:70,shape:'ahead2',anim:'thrust',fx:'thrust',c:'#e0bf62',area:'2 tiles ahead',up:{dmg:100}},
 ember_bolt:{n:'Ember Bolt',cost:1,dmg:40,shape:'row',anim:'cast',fx:'beam',c:'#ff8a2a',area:'whole row',up:{dmg:60}},
 fire_pot:{n:'Fire Pot',cost:1,dmg:60,shape:'lob3',anim:'cast',fx:'lob',c:'#e0603a',area:'3 tiles ahead',up:{dmg:90}},
 mend:{n:'Mend',cost:1,dmg:0,heal:50,shape:'self',anim:'cast',fx:'heal',c:'#b9e07a',area:'self',up:{heal:75}}
};
function cardDef(entry){
 if(!entry)return null;entry=String(entry);const pp=Poker.parse(entry),up=pp.up,id=pp.id;
 const b=(CT().cards||{})[id]||FALLBACK_CARDS[id];if(!b)return null;
 const d={...b,...(up&&b.up?b.up:{}),id,entry,upgraded:up,tag:pp.tag,wild:pp.wild};if(up)d.n=(b.n||id)+'+';return d;
}
const iconOf=entry=>{const id=Poker.baseId(entry);return (CT().cardIcons||{})[id]||BASE_ICON[id]||'data:image/gif;base64,R0lGODlhAQABAAAAACw='};
/* fusions: combine two cards in the draft into one. The fused entry is '<result>[+]#n'; its parts go back to the discard when it is played. */
const fuse={src:-1,parts:new Map(),n:0,msg:''};
const fzc={t:0,cur:0,hold:false,both:false};   // pad chord state: undo a single LB/RB move if the other shoulder follows within 160 ms
const baseOf=e=>Poker.baseId(e);
function suitTag(e){const l=Poker.label(e);return l?`<span class="suit ${l.cls}" title="${l.title}">${l.txt}</span>`:''}
function fusionOf(a,b){const A=baseOf(a),B=baseOf(b);for(const [x,y,r] of (CT().fusions||[]))if((x===A&&y===B)||(x===B&&y===A))return r;return null}
const LAB_DECK=[...Array(5).fill('cleave'),...Array(3).fill('sweep'),...Array(3).fill('lunge'),...Array(4).fill('ember_bolt'),...Array(3).fill('fire_pot'),...Array(2).fill('mend')];
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
let deckList=[...LAB_DECK],draw=shuffle([...deckList]),discard=[],exhausted=[],hand=[null,null,null,null,null],slotT=[0,0,0,0,0],sel=0,energy=3;
function drawCard(){if(!draw.length){if(!discard.length)return null;draw=shuffle(discard);discard=[];banner('Reshuffle')}return draw.pop()}
/* fight context: lab sandbox or a run fight with relic mods */
let mode='lab',fightCb=null,fightOver=0,fightResult=null,M={},bgKey='boss',braziers=true,later=[],screenOpen=false,screenInput=null,onQuit=null;
let fs={parries:0,dealt:0,taken:0,flasks:0,cards:0,t0:0};
const mod=k=>M[k]||0,multOf=k=>M[k]==null?1:M[k];
function aggregateMods(ids){const out={};for(const id of ids||[]){const r=(CT().relics||{})[id];if(!r||!r.mods)continue;for(const [k,v] of Object.entries(r.mods)){if(/Mult$/.test(k))out[k]=(out[k]==null?1:out[k])*v;else out[k]=(out[k]||0)+v}}return out}
const emax=()=>5+mod('energyMax');
/* energy is switched off for now (rack: energyOn): cards cost nothing, costs and the energy bar are hidden */
const costOf=c=>S.energyOn&&c?(c.cost||0):0;
function energyUI(){document.body.dataset.energy=S.energyOn?'on':'off';const en=document.getElementById('en');if(en)en.hidden=!S.energyOn}
const eff={parryWin:()=>S.parryWin+mod('parryWin'),boutMs:()=>Math.max(1000,S.boutMs+mod('boutMs')),dodgeCd:()=>Math.max(50,S.dodgeCd+mod('dodgeCd')),flaskHeal:()=>S.flaskHeal+mod('flaskHeal'),postGain:()=>S.postGain+mod('postGain'),dealt:()=>Math.max(3,Math.min(8,6+mod('dealt')))};

/* ---------- hand DOM ---------- */
const handEl=$('#hand');
handEl.innerHTML=hand.map((_,i)=>`<div class="slot" data-i="${i}"></div>`).join('');
const slots=[...handEl.children];
let pips=[];
function buildPips(){const en=$('#en');en.querySelectorAll('.pip').forEach(p=>p.remove());en.insertAdjacentHTML('beforeend',[...Array(emax())].map(()=>'<div class="pip"><i></i></div>').join(''));pips=[...en.querySelectorAll('.pip')]}
buildPips();
function cardBig(d){if(d.unplayable)return '<span class="dmg" style="color:#8f86a6">—</span>';if(d.dmg)return `<span class="dmg">${d.dmg}${d.hits>1?'×'+d.hits:''}</span>`;if(d.heal)return `<span class="dmg">+${d.heal}</span>`;if(d.guard)return `<span class="dmg">${Math.round(d.guard*100)}%</span>`;return ''}
function renderSlot(i){
 const id=hand[i],el=slots[i];el.classList.toggle('sel',i===sel);
 if(!id){el.innerHTML='<div class="empty"><i></i></div>';return}
 const c=cardDef(id);if(!c){el.innerHTML='<div class="empty"><i></i></div>';return}
 el.innerHTML=`<div class="card${c.upgraded?' upg':''}${c.unplayable?' curse':''}${c.rarity==='fusion'?' fused':''}" style="--c:${c.c||'#e0bf62'}" title="${(c.text||'').replace(/"/g,'&quot;')}"><span class="cost">${c.unplayable?'–':c.cost}</span><span class="key">${i+1}</span>${suitTag(id)}<img class="ico" src="${iconOf(id)}" alt=""><b>${c.n}</b>${cardBig(c)}<small>${c.text||c.area||''}</small></div>`;
}
function renderHand(){for(let i=0;i<5;i++)renderSlot(i)}
renderHand();
function renderDeckList(){
 const counts=new Map();for(const e of deckList){const k=Poker.strip(e);counts.set(k,(counts.get(k)||0)+1)}
 $('#decklist').innerHTML=[...counts].map(([e,n])=>{const d=cardDef(e);return `<li><b>${n}×</b><img src="${iconOf(e)}" alt="">${d?d.n:e}</li>`}).join('')+`<li class="tot">${deckList.length} cards · ${eff.dealt()} dealt to each draft · discards reshuffle when the draw pile runs out</li>`;
}
renderDeckList();
function nope(i){const el=slots[i];el.classList.remove('nope');void el.offsetWidth;el.classList.add('nope')}
handEl.addEventListener('contextmenu',e=>{const s=e.target.closest('.slot');if(!s||screenOpen)return;e.preventDefault();infoFor(hand[+s.dataset.i])});
handEl.addEventListener('pointerdown',e=>{const s=e.target.closest('.slot');if(!s||paused||screenOpen)return;e.preventDefault();ac();fig.focus();const i=+s.dataset.i;if(i===sel)pushInput({type:'card',slot:i});else setSel(i)});
function setSel(i){if(i===sel)return;sel=i;selT=gt;SFX.select();for(let k=0;k<5;k++)slots[k].classList.toggle('sel',k===sel)}
let selT=-9e9,stackIn=-9e9;
function cycle(d){for(let k=1;k<=5;k++){const i=(sel+d*k+10)%5;if(hand[i]){setSel(i);return}}}

/* ---------- input ---------- */
const DIRS={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const KEYMAP={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyQ:'prev',KeyE:'next',Space:'use',KeyJ:'use',Digit1:'s0',Digit2:'s1',Digit3:'s2',Digit4:'s3',Digit5:'s4',KeyK:'parry',KeyN:'devwin',KeyI:'info',KeyC:'combine',KeyV:'deck',KeyM:'map',ShiftLeft:'parry',ShiftRight:'parry',Escape:'pause',KeyP:'pause',KeyF:'flask',KeyL:'dodge',Enter:'go',NumpadEnter:'go'};
/* ---------- rebindable fight controls (Settings > Controls) ----------
   Fights use the player's bindings (CTL). Everything else (screens, pause, the Focus draft, card info, the deck viewer)
   always uses the standard KEYMAP above and the standard pad map in pollPad, so a bad binding can never lock you out
   of a menu. Keyboard bindings are KeyboardEvent.code strings plus Mouse0-4 and WheelUp/WheelDown; pad bindings are
   standard-mapping button indexes. Saved in localStorage 'gridSlice.controls.v1'. Up to 2 bindings per action and
   device; a key or button belongs to one action at a time (binding it again moves it). */
const CTL_KEY='gridSlice.controls.v1';
const CTL_ACTIONS=[['up','Move up'],['down','Move down'],['left','Move left'],['right','Move right'],['use','Play selected card'],['prev','Select previous card'],['next','Select next card'],['s0','Play card 1'],['s1','Play card 2'],['s2','Play card 3'],['s3','Play card 4'],['s4','Play card 5'],['parry','Guard (hold) / deflect (tap)'],['dodge','Dodge'],['flask','Flask (tap) / Focus (hold)'],['info','Card info'],['deck','Deck'],['map','Map'],['pause','Pause']];
const CTL_DEF={
 kb:{up:['ArrowUp','KeyW'],down:['ArrowDown','KeyS'],left:['ArrowLeft','KeyA'],right:['ArrowRight','KeyD'],use:['Space','KeyJ'],prev:['KeyQ','WheelUp'],next:['KeyE','WheelDown'],s0:['Digit1'],s1:['Digit2'],s2:['Digit3'],s3:['Digit4'],s4:['Digit5'],parry:['KeyK','ShiftLeft'],dodge:['KeyL'],flask:['KeyF'],info:['KeyI'],deck:['KeyV'],map:['KeyM'],pause:['Escape','KeyP']},
 pad:{up:[12],down:[13],left:[14],right:[15],use:[2,7],prev:[4],next:[5],s0:[],s1:[],s2:[],s3:[],s4:[],parry:[6],dodge:[1],flask:[0],info:[3],deck:[8],map:[],pause:[9]}};
const PAD_NAME=['A / Cross','B / Circle','X / Square','Y / Triangle','LB / L1','RB / R1','LT / L2','RT / R2','View / Share','Menu / Options','L3 (left stick)','R3 (right stick)','D-pad up','D-pad down','D-pad left','D-pad right','Home / PS'];
const PAD_SHORT=['A','B','X','Y','LB','RB','LT','RT','View','Menu','L3','R3','D-pad ↑','D-pad ↓','D-pad ←','D-pad →','Home'];
const KEY_NAME={Space:'Space',Escape:'Esc',Enter:'Enter',NumpadEnter:'Num Enter',Tab:'Tab',CapsLock:'Caps Lock',Backspace:'Backspace',ShiftLeft:'Left Shift',ShiftRight:'Right Shift',ControlLeft:'Left Ctrl',ControlRight:'Right Ctrl',AltLeft:'Left Alt',AltRight:'Right Alt',MetaLeft:'Left Cmd/Win',MetaRight:'Right Cmd/Win',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Mouse0:'Left click',Mouse1:'Middle click',Mouse2:'Right click',Mouse3:'Mouse 4',Mouse4:'Mouse 5',WheelUp:'Wheel up',WheelDown:'Wheel down',Backquote:'`',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\'};
const keyName=c=>c==null?'':KEY_NAME[c]||(/^Key[A-Z]$/.test(c)?c[3]:/^Digit\d$/.test(c)?c[5]:/^Numpad/.test(c)?'Num '+c.slice(6):String(c).replace(/([a-z])([A-Z0-9])/g,'$1 $2'));
const padName=i=>PAD_NAME[i]||('Button '+i);
function loadCtl(){
 let sv=null;try{sv=JSON.parse(localStorage.getItem(CTL_KEY)||'null')}catch(e){}
 const o={kb:{},pad:{}};
 for(const d of ['kb','pad'])for(const [a] of CTL_ACTIONS){const v=sv&&sv[d]&&sv[d][a];o[d][a]=Array.isArray(v)?v.filter(x=>d==='kb'?typeof x==='string':Number.isInteger(x)).slice(0,2):[...CTL_DEF[d][a]]}
 return o;
}
let CTL=loadCtl(),FIGHT_KB={},FIGHT_PAD={};
function rebuildCtl(){
 FIGHT_KB={};FIGHT_PAD={};
 for(const [a] of CTL_ACTIONS){for(const c of CTL.kb[a])FIGHT_KB[c]=a;for(const b of CTL.pad[a])(FIGHT_PAD[b]=FIGHT_PAD[b]||[]).push(a)}
 renderLegend();
}
function saveCtl(){try{localStorage.setItem(CTL_KEY,JSON.stringify(CTL))}catch(e){}rebuildCtl()}
/* bind v (a code / button index) to action a in slot 0|1, or v==='clear' to empty that slot. Returns the action it was taken from, if any. */
function bindCtl(dev,a,slot,v){
 if(!CTL[dev]||!CTL[dev][a])return null;const L=CTL[dev][a];
 if(v==='clear'){if(slot<L.length)L.splice(slot,1);saveCtl();return null}
 let from=null;
 for(const [o] of CTL_ACTIONS){const M=CTL[dev][o],i=M.indexOf(v);if(i>=0&&!(o===a&&i===slot)){if(o!==a)from=o;M.splice(i,1)}}
 if(slot<L.length)L[slot]=v;else L.push(v);
 saveCtl();return from;
}
function resetCtl(dev){for(const d of dev?[dev]:['kb','pad'])for(const [a] of CTL_ACTIONS)CTL[d][a]=[...CTL_DEF[d][a]];saveCtl()}
/* is a fight taking input right now (as opposed to a menu, pause, the draft, card info or the deck viewer)? */
const inFight=()=>!(screenOpen||paused||draft.open||(window.DeckView&&DeckView.active)||(window.CardInfo&&CardInfo.open));
/* the in-fight legend under the stage, written from the bindings */
function renderLegend(){
 const kbL=document.querySelector('.legend.kb'),gpL=document.querySelector('.legend.gp');if(!kbL||!gpL)return;
 const E_=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const k=a=>CTL.kb[a].map(c=>`<kbd>${E_(keyName(c))}</kbd>`).join('/')||'<i>unbound</i>';
 const kd=(a,i)=>CTL.kb[a][i]!=null?`<kbd>${E_(keyName(CTL.kb[a][i]))}</kbd>`:'';
 const dirs=['up','left','down','right'],row=i=>dirs.map(a=>kd(a,i)).join('');
 const XB={0:'a',1:'b',2:'x',3:'y'};
 const g=a=>CTL.pad[a].map(b=>`<i class="xb ${XB[b]||'sh'}">${E_(PAD_SHORT[b]||'B'+b)}</i>`).join(' or ')||'<i>unbound</i>';
 const sl=['s0','s1','s2','s3','s4'];
 kbL.innerHTML=`<span>${row(0)}${row(1)?'/'+row(1):''} move</span><span>${k('prev')} ${k('next')} select</span><span>${k('use')} use selected</span>`+
  `<span>${sl.map(a=>kd(a,0)).join('')||'<i>unbound</i>'} use slot directly</span><span>${k('parry')} hold to guard, tap on impact to deflect</span><span>guard + sword card in the enemy's row: blink strike</span>`+
  `<span>${k('info')} or right-click: card info</span><span><kbd>N</kbd> skip fight as a win (testing)</span><span>${k('flask')} tap: flask &middot; hold: focus</span><span>${k('dodge')} dodge</span>`;
 const dDef=dirs.every(a=>CTL.pad[a].length===1&&CTL.pad[a][0]===CTL_DEF.pad[a][0]);
 const pslot=sl.filter(a=>CTL.pad[a].length);
 gpL.innerHTML=`<span>${dDef?'<i class="xb sh">D-pad</i>':dirs.map(g).join(' ')} or <i class="xb sh">L stick</i> move</span><span>${g('prev')}${g('next')} select</span><span>${g('use')} use selected</span>`+
  (pslot.length?`<span>${pslot.map(a=>g(a)+' card '+(+a[1]+1)).join(' &middot; ')}</span>`:'')+
  `<span>${g('parry')} hold to guard, tap on impact to deflect</span><span>${g('parry')}+${g('use')} in the enemy's row: blink strike</span><span>${g('info')} card info</span><span>${g('flask')} tap: flask &middot; hold: focus</span><span>${g('dodge')} dodge</span>`;
}
/* "press a key" capture for the Controls screen: the next key / mouse button / wheel (dev 'kb') or pad button (dev 'pad')
   goes to cb instead of the game. Esc cancels (cb(null)), Backspace/Delete clears (cb('clear')), 6 s with nothing cancels. */
let capture=null,swallowClick=false;
function startCapture(dev,cb){cancelCapture();capture={dev,cb,t0:performance.now(),raw:null,to:setTimeout(()=>endCapture(null),6000)}}
function endCapture(v){const c=capture;if(!c)return;capture=null;clearTimeout(c.to);try{c.cb(v)}catch(e){console.error(e)}}
function cancelCapture(){if(capture){const c=capture;capture=null;clearTimeout(c.to)}}
const FL={n:S.flasks,drinkT:-1,healed:false,bonus:0};let aDown=-1,focusP=-1,boutT=0,bouts=0,dodgeT=0,dodgeCd=0,nrWarned=false;
const draft={open:false,hand:[],sel:[],cur:0};
const slowF=()=>(FL.drinkT>=0||focusP>=0)?S.slowMult:1;
let paused=false;
const pauseEl=$('#pause');
let pf=0;const pbtns=()=>['#resume','#restart','#skipwin','#skiplose','#quit'].map(q=>$(q)).filter(b=>!b.hidden);
/* the same pause menu opens over out-of-combat screens during a run (Esc / Menu): just Resume and Abandon run.
   Abandoning asks once more before it ends the run. */
let scrPause=false,quitArm=false;
function quitLabel(){$('#quit').textContent=quitArm?'Abandon run? Press again':(mode==='lab'&&!scrPause?'Main menu':'Abandon run');$('#quit').classList.toggle('arm',quitArm)}
function screenPause(){
 if(paused)return;scrPause=true;
 for(const q of ['#restart','#skipwin','#skiplose'])$(q).hidden=true;
 setPause(true);
}
function markPause(){pbtns().forEach((b,i)=>b.classList.toggle('on',i===pf))}
function setPause(v){
 if(v===paused)return;paused=v;held.clear();P.block=false;buf.length=0;trauma=0;
 pauseEl.hidden=!v;quitArm=false;if(!v&&scrPause){scrPause=false;$('#restart').hidden=mode!=='lab';$('#skipwin').hidden=$('#skiplose').hidden=mode==='lab'}quitLabel();if(v){pf=0;markPause()}$('#pauseBtn').firstChild.textContent=v?'Resume ':'Pause ';
 if(v){focusEl.hidden=true;tone(520,.08,'triangle',.05,.6)}else{tone(520,.08,'triangle',.05,1.6);fig.focus({preventScroll:true})}
}

function resetRound(){
 Object.assign(P,{c:1,r:1,x:1,y:1,fx:1,fy:1,mt:1,moving:false,mv:null,rec:0,inv:0,sx:1,sy:1,lunge:0,bonk:0,guard:0,guardT:0,dead:0});
 Object.assign(E,{c:4,r:1,x:4,y:1,fx:4,fy:1,mt:1,hp:E.max,flash:0,moveCd:1200,atkCd:E.def.tier==='boss'?1300:1900,dead:0,charge:0,kb:0,post:0,postT:0,broken:0,swing:0,p2:false,atk:null});P.pst=0;P.pt=0;Object.assign(P,{block:false,post:0,pzT:0,gbrk:0,home:null,bstun:0});E.home=null;E.awayT=0;
 warns.length=fx.length=parts.length=nums.length=ghosts.length=later.length=0;fightOver=0;fightResult=null;for(const col of PAN)col.fill(null);
 draw=shuffle([...deckList]);discard=[];exhausted=[];fuse.src=-1;fuse.parts.clear();fuse.msg='';for(let i=0;i<5;i++){hand[i]=null;slotT[i]=0}draft.hand=[];sel=0;energy=Math.min(emax(),3+mod('energyStart'));buildPips();renderHand();renderDeckList();
 FL.n=S.flasks+mod('flasks')+(FL.bonus||0);if(FL.carry!=null)FL.n=Math.max(0,Math.min(FL.n,FL.carry));FL.drinkT=-1;aDown=-1;focusP=-1;boutT=0;bouts=0;dodgeT=0;dodgeCd=0;
 if(mod('guardStart')){P.guard=Math.min(.9,mod('guardStart'));P.guardT=5000}
 fs={parries:0,dealt:0,taken:0,flasks:0,cards:0,t0:gt};
 setPause(false);openDraft();
}
/* testing: end a run fight at once */
function devEnd(win){
 if(mode==='lab'||fightOver>0||P.dead||E.dead)return;
 setPause(false);draft.open=false;draftEl.hidden=true;fs.skipped=true;
 if(win){E.broken=0;hitEnemy(E.hp)}else{P.inv=0;P.block=false;P.pst=0;hurtPlayer(Math.max(1,P.hp))}
}
function restartRound(){if(mode!=='lab')return;P.hp=P.max;resetRound()}
$('#pauseBtn').addEventListener('click',e=>{e.currentTarget.blur();ac();if(screenOpen&&!paused){if(screenInput)screenInput('pause')}else setPause(!paused)});
$('#resume').addEventListener('click',()=>setPause(false));
$('#restart').addEventListener('click',restartRound);
$('#skipwin').addEventListener('click',()=>devEnd(true));$('#skiplose').addEventListener('click',()=>devEnd(false));
$('#quit').addEventListener('click',()=>{
 const run=scrPause||mode!=='lab';
 if(run&&!quitArm){quitArm=true;quitLabel();SFX.warn();return}      // abandoning a run takes a second press
 const sp=scrPause;setPause(false);if(onQuit)onQuit(sp?'screen':mode);
});
function pauseInput(a){
 const bs=pbtns();if(a==='pause'||a==='dodge'){setPause(false);return}
 if(a==='up'||a==='left'||a==='prev'){pf=(pf+bs.length-1)%bs.length;if(quitArm){quitArm=false;quitLabel()}markPause();SFX.move()}
 else if(a==='down'||a==='right'||a==='next'){pf=(pf+1)%bs.length;if(quitArm){quitArm=false;quitLabel()}markPause();SFX.move()}
 else if(a==='use'||a==='flask'||a==='go')bs[pf].click();
}
function press(a){
 if(window.DeckView&&DeckView.active){DeckView.input(a);return}
 if(a==='deck'||a==='map'){if(window.DeckView&&DeckView.visible){held.clear();P.block=false;DeckView.show(a)}else SFX.fail();return}
 if(screenOpen&&!paused){if(screenInput)screenInput(a);return}
 if(screenOpen&&paused){pauseInput(a);return}
 if(fightOver>0)return;
 if(a==='devwin'){devEnd(true);return}
 if(intro&&a!=='pause')return;
 if(window.CardInfo&&CardInfo.open&&!paused){
  if(a==='left'||a==='right'||a==='prev'||a==='next'){const fw=a==='right'||a==='next';if(draft.open){draftInput(fw?'right':'left');infoFor(draft.hand[draft.cur])}else{cycle(fw?1:-1);infoFor(hand[sel])}}
  else if(a==='info'||a==='dodge'||a==='pause'||a==='use'||a==='flask'||a==='go')CardInfo.hide();
  return}
 if(a==='info'){if(!paused)infoFor(draft.open?draft.hand[draft.cur]:hand[sel]);return}
 if(draft.open&&!paused&&a!=='pause'){draftInput(a);return}
 if(a==='pause'){setPause(!paused);return}
 if(paused){pauseInput(a);return}
 if(a==='go')return;
 if(a==='flask'){if(aDown<0){aDown=gt;nrWarned=false}return}
 if(DIRS[a]){if(!held.has(a)){held.set(a,{t0:gt,last:gt});pushInput({type:'move',dir:a})}return}
 if(FL.drinkT>=0){if(a==='use'||a==='parry'||a==='dodge'||a[0]==='s')SFX.fail();if(a!=='prev'&&a!=='next')return}
 if(a==='dodge'){dodge();return}
 if(a==='parry'){guardDown();return}
 if(a==='prev')cycle(-1);else if(a==='next')cycle(1);else if(a==='use')pushInput({type:'card'});else if(a[0]==='s')pushInput({type:'card',slot:+a[1]});
}
function infoFor(e){if(!window.CardInfo)return;if(!e){CardInfo.hide();SFX.fail();return}held.clear();buf.length=0;P.block=false;CardInfo.show(e)}
function release(a){
 held.delete(a);if(a==='parry'){P.block=false}if(screenOpen)return;
 if(a==='flask'&&aDown>=0){const tap=gt-aDown<S.tapMs;aDown=-1;if(focusP>=0)cancelFocus();else if(tap&&!draft.open)drink()}
}
function drink(){
 if(FL.drinkT>=0||focusP>=0)return;
 if(P.block){SFX.fail();return}
 if(FL.n<=0){SFX.fail();banner('No flasks left');return}
 if(S.punish&&E.def.punish&&!E.dead&&E.broken<=0&&!warns.length)E.atkCd=Math.min(E.atkCd,E.def.punish);   // it saw you raise the flask
 FL.n--;FL.drinkT=0;FL.healed=false;stats.flasks=(stats.flasks||0)+1;fs.flasks++;SFX.drink();rumble(.15,0,80);
}
function cancelFocus(){
 if(focusP<0)return;focusP=-1;aDown=-1;SFX.fizzle();num(tx(P.x),ty(P.y)-74,'FOCUS LOST','#8f86a6');
}
function dodge(){
 if(dodgeCd>0||P.rec>0)return;
 cancelFocus();dodgeT=S.dodgeIf;dodgeCd=eff.dodgeCd();P.dodgeT0=gt;SFX.dodge();ghosts.push({x:P.x,y:P.y,a:.9});
}
/* card draft: a dealt hand of 6 that persists between drafts; picks fill your empty slots */
const draftEl=$('#draft'),dhand=$('#dhand'),dq=$('#dq'),draftInfo=$('#draftInfo');
dhand.addEventListener('contextmenu',e=>{const c=e.target.closest('.pc');if(!c||c.dataset.i==null)return;e.preventDefault();infoFor(draft.hand[+c.dataset.i])});
const room=()=>hand.filter(h=>!h).length;
/* poker: which picks are allowed, what the current picks make, and the damage bonus they give the bout */
let boutBonus=0,boutHand=null;
const pickedHand=()=>Poker.classify(draft.sel.map(i=>draft.hand[i]));
const canAdd=i=>!S.poker||Poker.feasible([...draft.sel,i],draft.hand,room());

function openDraft(){
 draft.open=true;held.clear();buf.length=0;aDown=-1;focusP=-1;
 const n=eff.dealt();while(draft.hand.length<n)draft.hand.push(null);
 for(let i=0;i<n;i++)if(!draft.hand[i])draft.hand[i]=drawCard();
 draft.sel=[];draft.cur=draft.hand.findIndex(x=>x);if(draft.cur<0)draft.cur=n;
 dhand.style.gridTemplateColumns=`repeat(${n},minmax(0,1fr))`;
 renderDraft();draftEl.hidden=false;SFX.open();
}

function renderDraft(){
 const n=draft.hand.length;
 const fsrc=fuse.src>=0&&draft.hand[fuse.src];
 const hk=draft.sel.length?pickedHand():null,hb=hk?Poker.HANDS[hk].b*S.pokerBonus:0;
 draftInfo.textContent=fuse.msg?fuse.msg:fsrc?`Combining ${cardDef(fsrc).n}: choose a card to combine it with`:
  (draft.sel.length?(hk?`${Poker.HANDS[hk].n}${hb>0?` · +${Math.round(hb*100)}% damage`:''}`:'Not a hand yet')+' · ':'')+`Picked ${draft.sel.length} of ${room()} · Draw ${draw.length} · Discard ${discard.length}`;
 draftInfo.classList.toggle('fusing',!!fsrc||!!fuse.msg);
 dhand.innerHTML=draft.hand.map((id,i)=>{
  if(!id)return `<div class="pc none"></div>`;
  const c=cardDef(id),k=draft.sel.indexOf(i);
  const fz=fsrc?(i===fuse.src?' fuse-src':fusionOf(fsrc,id)?' fuse-ok':' fuse-no'):'';
  const off=!fsrc&&k<0&&draft.sel.length>0&&!canAdd(i)?' poker-no':'';
  return `<div class="pc${k>=0?' picked':''}${draft.cur===i?' cur':''}${fz}${off}${fuse.flash===i?' fuse-new':''}" data-i="${i}"><div class="card${c.upgraded?' upg':''}${c.unplayable?' curse':''}${c.rarity==='fusion'?' fused':''}" style="--c:${c.c||'#e0bf62'}"><span class="cost">${c.unplayable?'–':c.cost}</span>${suitTag(id)}${k>=0?`<span class="ord">${k+1}</span>`:''}<img class="ico" src="${iconOf(id)}" alt=""><b>${c.n}</b>${cardBig(c)}<small>${c.text||c.area||''}</small></div></div>`}).join('');
 let pi=0;
 dq.innerHTML=hand.map(h=>{if(h)return `<div class="qs keep" title="${cardDef(h).n}"><img src="${iconOf(h)}" alt=""></div>`;if(pi<draft.sel.length){const id=draft.hand[draft.sel[pi++]];return `<div class="qs new" title="${cardDef(id).n}"><img src="${iconOf(id)}" alt=""></div>`}return `<div class="qs"></div>`}).join('');
 $('#draftGo').classList.toggle('cur',draft.cur===n);
}
function togglePick(i){
 if(!draft.hand[i])return;const k=draft.sel.indexOf(i);
 if(k>=0)draft.sel.splice(k,1);else if(draft.sel.length>=room()){SFX.fail();banner('Hand is full');return}
 else if(!canAdd(i)){SFX.fail();fuse.msg=`${cardDef(draft.hand[i]).n} doesn't make a poker hand with your picks`;renderDraft();fuse.msg='';const el=dhand.querySelector(`.pc[data-i="${i}"]`);if(el){el.classList.add('nope');setTimeout(()=>el.classList.remove('nope'),220)}return}
 else draft.sel.push(i);
 SFX.select();renderDraft();
}
let intro=null;   // 'TURN n' banner between a draft and the fight resuming; the fight is frozen while it plays
function confirmDraft(){
 const chosen=draft.sel.map(i=>draft.hand[i]),hk=chosen.length?Poker.classify(chosen):null;
 if(S.poker&&chosen.length&&!hk){SFX.fail();fuse.msg='Not a poker hand yet: finish it or take a card out';renderDraft();fuse.msg='';return}
 boutHand=hk;boutBonus=hk?Poker.HANDS[hk].b*S.pokerBonus:0;draft.sel.forEach(i=>draft.hand[i]=null);
 let k=0;for(let i=0;i<5&&k<chosen.length;i++)if(!hand[i])hand[i]=chosen[k++];
 draft.open=false;draftEl.hidden=true;boutT=0;bouts++;if(!hand.some(x=>x)&&!draw.length&&!discard.length)banner('Deck spent');
 if(!hand[sel]){const j=hand.findIndex(x=>x);sel=j<0?0:j}
 renderHand();SFX.go();if(S.turnBanner){intro={t:0,dur:S.turnMs,n:bouts};bannerMsg=null;held.clear();buf.length=0}else banner(bouts>1?'Bout '+bouts:'Fight');fig.focus({preventScroll:true});
}
function draftCombine(i){
 if(i==null)i=draft.cur;const n=draft.hand.length;fuse.msg='';
 if(i>=n||!draft.hand[i]){SFX.fail();renderDraft();return}
 if(fuse.src<0){fuse.src=i;SFX.raise();renderDraft();return}
 if(fuse.src===i){fuse.src=-1;SFX.select();renderDraft();return}
 const a=draft.hand[fuse.src],b=draft.hand[i],r=fusionOf(a,b);
 if(!r){SFX.fail();fuse.msg=`${cardDef(a).n} and ${cardDef(b).n} don't combine`;renderDraft();const el=dhand.querySelector(`.pc[data-i="${i}"]`);if(el){el.classList.add('nope');setTimeout(()=>el.classList.remove('nope'),220)}return}
 const up=Poker.isUp(a)||Poker.isUp(b);
 const id=Poker.build({id:r,up,tag:Poker.parse(a).tag||Poker.parse(b).tag,fuse:'#'+(++fuse.n)});fuse.parts.set(id,[...(fuse.parts.get(a)||[a]),...(fuse.parts.get(b)||[b])]);fuse.parts.delete(a);fuse.parts.delete(b);
 const at=fuse.src;draft.hand[at]=id;draft.hand[i]=null;draft.sel=draft.sel.filter(k=>k!==at&&k!==i);draft.cur=at;fuse.src=-1;fuse.flash=at;fuse.flashT=performance.now();
 SFX.clang();rumble(.3,.6,90);renderDraft();setTimeout(()=>{fuse.flash=-1;renderDraft()},420);
}
function draftInput(a){
 const n=draft.hand.length;
 if(a==='left'||a==='prev')draft.cur=(draft.cur+n)%(n+1);
 else if(a==='right'||a==='next')draft.cur=(draft.cur+1)%(n+1);
 else if(a==='down')draft.cur=n;
 else if(a==='up'){if(draft.cur===n)draft.cur=0}
 else if(a==='use'||a==='flask'){if(draft.cur===n)confirmDraft();else togglePick(draft.cur);return}
 else if(a==='combine'){draftCombine();return}
 else if(a==='dodge'){if(fuse.src>=0){fuse.src=-1;fuse.msg='';SFX.select()}else if(draft.sel.length){draft.sel.pop();SFX.select()}}
 else if(a==='go'||a==='pause'){confirmDraft();return}
 else if(a[0]==='s'){togglePick(+a[1]);return}
 else return;
 renderDraft();
}
dhand.addEventListener('pointerdown',e=>{const c=e.target.closest('.pc');if(!c||c.dataset.i==null||e.button===2)return;e.preventDefault();ac();draft.cur=+c.dataset.i;if(fuse.src>=0||e.shiftKey||e.altKey)draftCombine(+c.dataset.i);else togglePick(+c.dataset.i)});
$('#draftFuse').addEventListener('click',()=>{ac();draftCombine()});
$('#draftGo').addEventListener('click',()=>{ac();confirmDraft()});
const kbDown={};   // code -> the action its keydown pressed, so keyup releases the same one even if the context changed
function kbAction(code){if(inFight()){const a=FIGHT_KB[code];if(a)return a;return code==='KeyN'?'devwin':code==='Escape'?'pause':null}return KEYMAP[code]||null}
addEventListener('keydown',e=>{
 if(capture){e.preventDefault();e.stopPropagation();if(e.repeat)return;
  if(e.code==='Escape')endCapture(null);else if(capture.dev!=='kb')return;else if(e.code==='Backspace'||e.code==='Delete')endCapture('clear');else endCapture(e.code);return}
 const a=kbAction(e.code);if(!a)return;const t=e.target;
 if(!(screenOpen&&t.closest&&t.closest('#screen'))&&(t.tagName==='SELECT'||(t.type==='range'&&e.code.startsWith('Arrow'))||(t.tagName==='BUTTON'&&e.code==='Space'&&!t.closest('.pad'))))return;
 e.preventDefault();ac();setDev('kb');if(e.repeat)return;kbDown[e.code]=a;press(a);
});
addEventListener('keyup',e=>{const a=kbDown[e.code];delete kbDown[e.code];if(a)release(a)});
const focusEl=$('#focus');
addEventListener('blur',()=>{held.clear();if(!screenOpen&&fightOver<=0)setPause(true)});
addEventListener('focus',()=>{if(!paused)focusEl.hidden=true});
focusEl.hidden=true;
focusEl.addEventListener('pointerdown',()=>{focusEl.hidden=true;fig.focus();ac()});
let wheelT=0;fig.addEventListener('wheel',e=>{if(screenOpen||capture)return;e.preventDefault();if(!inFight()||!e.deltaY)return;const n=performance.now();if(n-wheelT<70)return;wheelT=n;const a=FIGHT_KB[e.deltaY>0?'WheelDown':'WheelUp'];if(a){press(a);release(a)}},{passive:false});
/* mouse buttons bound to fight actions (only on the stage, only in a fight) */
const mouseDown={};
fig.addEventListener('pointerdown',e=>{if(capture||e.pointerType==='touch'||!inFight())return;const a=FIGHT_KB['Mouse'+e.button];if(!a)return;e.preventDefault();ac();setDev('kb');mouseDown[e.button]=a;press(a)});
addEventListener('pointerup',e=>{const a=mouseDown[e.button];if(a){delete mouseDown[e.button];release(a)}});
fig.addEventListener('contextmenu',e=>{if(inFight()&&FIGHT_KB.Mouse2)e.preventDefault()});
/* capture: mouse buttons and the wheel (keyboard & mouse bindings). The click that started the capture is ignored. */
addEventListener('pointerdown',e=>{if(!capture||capture.dev!=='kb'||performance.now()-capture.t0<200)return;e.preventDefault();e.stopPropagation();swallowClick=true;endCapture('Mouse'+e.button)},true);
addEventListener('click',e=>{if(swallowClick){swallowClick=false;e.preventDefault();e.stopPropagation()}},true);
addEventListener('contextmenu',e=>{if(capture||swallowClick){e.preventDefault();e.stopPropagation()}},true);
addEventListener('wheel',e=>{if(!capture)return;e.preventDefault();e.stopPropagation();if(capture.dev==='kb'&&e.deltaY&&performance.now()-capture.t0>200)endCapture(e.deltaY>0?'WheelDown':'WheelUp')},{passive:false,capture:true});
document.querySelectorAll('.dpad button').forEach(b=>{const d=b.dataset.d;b.addEventListener('pointerdown',e=>{e.preventDefault();ac();press(d)});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>release(d)))});
$('#tPar').addEventListener('pointerdown',e=>{e.preventDefault();ac();press('parry')});
['pointerup','pointercancel','pointerleave'].forEach(t=>$('#tPar').addEventListener(t,()=>{if(P.block)release('parry')}));
$('#tUse').addEventListener('pointerdown',e=>{e.preventDefault();ac();press('use')});
$('#tFl').addEventListener('pointerdown',e=>{e.preventDefault();ac();press('flask')});['pointerup','pointerleave','pointercancel'].forEach(ev=>$('#tFl').addEventListener(ev,()=>release('flask')));
$('#tDg').addEventListener('pointerdown',e=>{e.preventDefault();ac();press('dodge')});
/* Xbox / standard-layout controller */
let padIdx=null,padPrev={},stickDir=null,dev='kb';
const padstEl=$('#padst');
function setDev(d){if(d!==dev){dev=d;document.body.dataset.dev=d}}
function padStatus(p){padstEl.classList.toggle('on',!!p);padstEl.textContent=p?'Controller: '+(p.id.replace(/\(.*?\)/g,'').replace(/\s+/g,' ').trim().slice(0,36)||'connected'):'No controller found. Press a button on it.'}
addEventListener('gamepadconnected',e=>{padIdx=e.gamepad.index;padStatus(e.gamepad);banner('Controller connected')});
addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index!==padIdx)return;padIdx=null;for(const k in padPrev)if(padPrev[k])release(k);padPrev={};stickDir=null;padStatus(null);setDev('kb');banner('Controller disconnected')});
function getPad(){
 let pads;try{pads=navigator.getGamepads?navigator.getGamepads():null}catch(e){return null}if(!pads)return null;
 if(padIdx!=null&&pads[padIdx]&&pads[padIdx].connected)return pads[padIdx];
 for(const p of pads)if(p&&p.connected){padIdx=p.index;padStatus(p);return p}
 return null;
}
function readStick(ax,ay){
 const m=Math.hypot(ax,ay),dz=S.deadzone,ah=Math.abs(ax),av=Math.abs(ay);
 const want=ah>av?(ax>0?'right':'left'):(ay>0?'down':'up');
 if(!stickDir){if(m>=dz)stickDir=want}
 else if(m<dz*.7)stickDir=null;                                  // release point below press point: no flicker at the edge
 else if(want!==stickDir&&Math.max(ah,av)>Math.min(ah,av)*1.35)stickDir=want; // diagonals keep the current direction
 return stickDir;
}
let padFight=false;
function pollPad(){
 const p=getPad();if(!p)return;
 const b=i=>{const x=p.buttons[i];return !!x&&(x.pressed||x.value>.5)};
 let du=b(12),dd=b(13),dl=b(14),dr=b(15);
 if(p.mapping!=='standard'){const hx=p.axes[6]||0,hy=p.axes[7]||0;du=du||hy<-.5;dd=dd||hy>.5;dl=dl||hx<-.5;dr=dr||hx>.5}
 const sd=readStick(p.axes[0]||0,p.axes[1]||0);
 const fight=inFight();
 let st;
 if(fight){          // the player's bindings; the left stick (and a non-standard pad's hat) always move too
  st={};for(const [a] of CTL_ACTIONS)st[a]=false;
  for(const i in FIGHT_PAD)if(b(+i))for(const a of FIGHT_PAD[i])st[a]=true;
  if(b(9)&&!FIGHT_PAD[9])st.pause=true;      // Menu/Options always pauses unless it's bound to something else
  const hat=p.mapping!=='standard';
  st.up=st.up||sd==='up'||(hat&&du);st.down=st.down||sd==='down'||(hat&&dd);st.left=st.left||sd==='left'||(hat&&dl);st.right=st.right||sd==='right'||(hat&&dr);
 }else st={up:du||sd==='up',down:dd||sd==='down',left:dl||sd==='left',right:dr||sd==='right',use:b(2)||b(7),flask:b(0),dodge:b(1),prev:b(4),next:b(5),pause:b(9),deck:b(8),parry:b(6),info:b(3)};
 if(capture){          // binding a control: the first newly pressed button goes to the Controls screen, nothing reaches the game
  const raw=p.buttons.map((x,i)=>b(i));
  if(capture.raw&&capture.dev==='pad'){const i=raw.findIndex((v,j)=>v&&!capture.raw[j]);if(i>=0){capture.raw=raw;padPrev=st;padFight=fight;endCapture(i);return}}
  if(capture)capture.raw=raw;padPrev=st;padFight=fight;return;
 }
 if(fight!==padFight){padFight=fight;       // buttons just changed roles: drop what the old role was holding and swallow the edges
  if(padPrev.parry)release('parry');if(padPrev.flask){if(focusP>=0)cancelFocus();aDown=-1}for(const d in DIRS)if(padPrev[d])held.delete(d);
  padPrev=Object.assign({},st);
 }
 const any=p.buttons.some(x=>x&&x.pressed)||!!sd;
 if(any){setDev('pad');if(!focusEl.hidden)focusEl.hidden=true}
 if(screenOpen){for(const k in st){if(st[k]&&!padPrev[k])press(k)}padPrev=st;return}
 if(draft.open&&!paused){                     // LB / RB alone move the cursor; LB+RB together combine
  const both=st.prev&&st.next;
  if(both&&!fzc.both){if(performance.now()-fzc.t<160)draft.cur=fzc.cur;press('combine');fzc.hold=true}
  fzc.both=both;
  if(fzc.hold){if(!st.prev&&!st.next)fzc.hold=false;st.prev=!!padPrev.prev;st.next=!!padPrev.next}
  else if((st.prev&&!padPrev.prev)||(st.next&&!padPrev.next)){fzc.cur=draft.cur;fzc.t=performance.now()}
 }
 for(const k in st){if(st[k]&&!padPrev[k])press(k);if(!st[k]&&padPrev[k])release(k)}
 padPrev=st;
}
function rumble(weak,strong,ms){
 if(!S.rumble||dev!=='pad'||padIdx==null)return;const p=getPad();if(!p)return;
 try{const va=p.vibrationActuator;
  if(va&&va.playEffect)va.playEffect('dual-rumble',{startDelay:0,duration:ms,weakMagnitude:weak,strongMagnitude:strong}).catch(()=>{});
  else if(p.hapticActuators&&p.hapticActuators[0])p.hapticActuators[0].pulse(Math.max(weak,strong),ms);
 }catch(e){}
}
/* Battle Network 6 movement (style 'bn', from the BN6 disassembly): the step starts the frame you press, the hitbox
   stays on the old panel for moveOut (3 frames), jumps to the new one, lands for moveIn (5 frames), then stands locked for
   moveEnd (5 frames): 13 frames (218 ms) per step, no actions during it, no buffering, holding repeats each cycle. */
const bnTotal=()=>(S.moveOut+S.moveIn+S.moveEnd)*slowF();
function canAct(){if(S.style==='bn')return P.rec<=0&&!P.mv;return P.rec<=0&&(!P.moving||P.mt*100>=S.chain)}
function pushInput(a){a.t=gt;buf.push(a);if(buf.length>3){buf.shift();stats.dropped++}processBuffer()}
function processBuffer(){
 if(stop>0)return;
 while(buf.length){
  const a=buf[0];
  if(S.style==='bn'&&a.type==='move'&&!canAct()){buf.shift();stats.dropped++;continue}   // BN: a tap mid-step is lost; holding still repeats
  if(canAct()){buf.shift();const w=gt-a.t;if(w>1)stats.buffered++;stats.waits.push(w);if(stats.waits.length>30)stats.waits.shift();a.type==='move'?startMove(a.dir,false):useCard(a.slot);continue}
  if(gt-a.t>S.buffer){buf.shift();stats.dropped++;continue}
  break;
 }
}

/* ---------- actions ---------- */
function startMove(dir,repeat){
 if(P.block||P.gbrk>0)return;
 const [dc,dr]=DIRS[dir],nc=P.c+dc,nr=P.r+dr;
 if(!E.dead&&E.c===nc&&E.r===nr){if(!repeat&&S.bonk){P.bonk=1;P.bdx=dc;P.bdy=dr;SFX.bonk()}return}
 if(isHole(nc,nr)){if(!repeat&&S.bonk){P.bonk=1;P.bdx=dc;P.bdy=dr;SFX.bonk()}return}
 if(nc<0||nc>2||nr<0||nr>2){if(!repeat&&S.bonk){P.bonk=1;P.bdx=dc;P.bdy=dr;SFX.bonk();addShake(.12);rumble(0,.35,60)}if(!repeat)stats.bonks++;return}
 if(S.style==='bn'){P.mv={nc,nr,dc,dr,t:0,done:false};P.moving=true;P.mt=0;stats.moves++;SFX.move();if(S.rumbleStep)rumble(.12,0,28);return}
 const ox=P.x,oy=P.y;stepOff(P.c,P.r);
 P.fx=P.x;P.fy=P.y;P.c=nc;P.r=nr;P.mt=0;P.moving=true;stats.moves++;
 if(S.style==='snap'){P.x=nc;P.y=nr;ghosts.push({x:ox,y:oy,a:.8});if(S.squash){P.sx=.55;P.sy=1.35}}
 else if(S.squash){if(dc){P.sx=1.22;P.sy=.84}else{P.sx=.86;P.sy=1.16}}
 tileFlash[nc][nr]=.55;
 if(S.dust)for(let i=0;i<6;i++)parts.push({x:tx(ox),y:ty(oy),vx:(-dc*.08+(Math.random()-.5)*.08)*tw/100,vy:(-dr*.05-Math.random()*.06)*tw/100,g:.0002*tw/100,life:260+Math.random()*120,max:380,col:'200,210,235',sz:tw*(.02+Math.random()*.025)});
 SFX.move();if(S.rumbleStep)rumble(.12,0,28);
}

function cardTiles(d,c,r){
 let t;
 switch(d.shape){
  case 'ahead1':t=[[c+1,r]];break;
  case 'ahead2':t=[[c+1,r],[c+2,r]];break;
  case 'column':t=[[c+1,0],[c+1,1],[c+1,2]];break;
  case 'row':t=[];for(let k=c+1;k<COLS;k++)t.push([k,r]);break;
  case 'lob3':t=[[c+3,r]];break;
  case 'lob2':t=[[c+2,r]];break;
  case 'self':t=[];break;
  default:t=(d.tiles||[]).map(([dc,dr])=>[c+dc,r+dr]);
 }
 return t.filter(([x,y])=>x>=0&&x<COLS&&y>=0&&y<ROWS);
}
const onTiles=(tiles,c,r)=>tiles.some(([x,y])=>x===c&&y===r);

function useCard(slot){
 const i=slot==null?sel:slot,id=hand[i],c=cardDef(id);
 if(!c){SFX.fail();nope(i);rumble(0,.2,70);return}
 if(c.unplayable){SFX.fail();nope(i);rumble(0,.2,70);banner(c.n+' cannot be played');return}
 if(energy<costOf(c)){SFX.fail();nope(i);rumble(0,.2,70);banner('Not enough energy');return}
 energy-=costOf(c);cancelFocus();fs.cards++;
 if(P.moving&&S.style==='tween'){P.x=P.c;P.y=P.r}
 P.moving=false;P.mv=null;P.mt=1;P.rec=S.recovery;P.lunge=1;P.actK=c.anim||'slash';P.actT=gt;
 const blink=P.block&&(c.anim==='slash'||c.anim==='thrust')&&c.dmg>0&&!E.dead&&P.r===E.r&&E.c-1!==P.c;
 if(blink){const home=P.home||{c:P.c,r:P.r};fx.push({k:'blink',x:tx(P.x),y:ty(P.y),t:0,dur:220});ghosts.push({x:P.x,y:P.y,a:.9});P.c=E.c-1;P.x=P.fx=P.c;P.y=P.fy=P.r;P.home=home;fx.push({k:'blink',x:tx(P.x),y:ty(P.y),t:0,dur:220});SFX.move();rumble(.2,.3,50);
  later.push({at:gt+300,fn:()=>{const h=P.home;if(!h)return;P.home=null;if(P.dead)return;fx.push({k:'blink',x:tx(P.x),y:ty(P.y),t:0,dur:200});P.c=h.c;P.r=h.r;P.x=P.fx=h.c;P.y=P.fy=h.r;P.mt=1;P.moving=false;fx.push({k:'blink',x:tx(P.x),y:ty(P.y),t:0,dur:200})}})}
 else if(c.step){const nc=Math.max(0,Math.min(2,P.c+c.step));if(nc!==P.c&&!isHole(nc,P.r)){stepOff(P.c,P.r);ghosts.push({x:P.x,y:P.y,a:.8});P.c=nc;P.x=P.fx=nc;tileFlash[nc][P.r]=.55;SFX.move()}}
 const fly=slots[i].querySelector('.card');if(fly){const f=fly.cloneNode(true);f.classList.add('flyout');slots[i].appendChild(f);setTimeout(()=>f.remove(),220)}
 hand[i]=null;slotT[i]=S.drawMs;(c.exhaust?exhausted:discard).push(...(fuse.parts.get(id)||[id]));fuse.parts.delete(id);
 if(S.autoAdv){for(let k=1;k<5;k++){const j=(i+k)%5;if(hand[j]){sel=j;break}}}
 renderHand();
 SFX.use();rumble(.25,0,40);
 const px=tx(P.x),py=ty(P.y);
 if(c.energy&&S.energyOn){energy=Math.min(emax(),energy+c.energy);num(px,py-86,'+'+c.energy+' EN','#ffcf7a')}
 if(c.calm){P.post=0;P.gbrk=0;num(px,py-86,'CALM','#c8f2e6')}
 if(c.flask){FL.n+=c.flask;num(px,py-86,'+'+c.flask+' FLASK','#e6bb55')}
 if(c.guard){P.guard=Math.min(.95,c.guard);P.guardT=c.guardMs||1500;fx.push({k:'ward',t:0,dur:320});SFX.raise()}
 if(c.heal){const hv=Math.min(c.heal,P.max-P.hp);P.hp+=hv;num(px,py-74,'+'+hv,'#b9e07a');SFX.heal();for(let k=0;k<12;k++)parts.push({x:px+(Math.random()-.5)*tw*.4,y:py,vx:0,vy:-(.05+Math.random()*.08)*tw/100,g:0,life:500,max:500,col:'185,224,122',sz:tw*.02})}
 if(!c.dmg)return;
 const tiles=cardTiles(c,P.c,P.r),hits=Math.max(1,c.hits||1),c0=P.c,r0=P.r;
 const lead=S.hitOnStrike?(STRIKE[c.anim||'slash']||0):0;
 for(let h=0;h<hits;h++){const go=()=>cardHit(c,tiles,c0,r0);if(h===0&&!lead)go();else later.push({at:gt+lead+90*h,fn:go})}
}
function cardHit(c,tiles,c0,r0){
 if(c.fx==='lob'||/^lob/.test(c.shape||'')){const t=tiles.length?tiles:[[c0+3,r0]];fx.push({k:'bomb',c0,r0,c1:t[0][0],r1:t[0][1],tiles:t,t:0,dur:380,card:c});return}
 if(c.shape==='row'||c.fx==='beam'){const hit=!E.dead&&onTiles(tiles,E.c,E.r);fx.push({k:'beam',r:r0,c0,c1:hit?E.c:COLS,t:0,dur:160});resolve(hit,c);return}
 if(c.fx==='burst'){for(const [cc,rr] of tiles)fx.push({k:'flame',c:cc,r:rr,t:0,dur:280,seed:(cc*7+rr*3+(gt|0))})}
 else fx.push({k:'slash',tiles,t:0,dur:190,col:c.c,id:c.fx==='wide'?'wide':c.fx==='thrust'?'long':'slash'});
 resolve(!E.dead&&onTiles(tiles,E.c,E.r),c);
}
function resolve(hit,c){
 if(!hit){stats.whiffs++;return}
 stats.hits++;let dmg=c.dmg*multOf('dmgMult')*multOf(c.anim==='cast'?'castMult':'meleeMult')*(1+boutBonus);if(E.broken>0)dmg*=(c.vsBroken||1);
 hitEnemy(Math.round(dmg));if(c.posture&&!E.dead)addPosture(c.posture);
}
function hitEnemy(dmg){
 if(E.dead)return;const crit=E.broken>0;if(crit)dmg*=2;fs.dealt+=Math.min(dmg,E.hp);
 E.hp=Math.max(0,E.hp-dmg);E.flash=1;E.kb=1;stop=Math.max(stop,S.hitstop);addShake(.42);SFX.hit();rumble(.5,.7,90+S.hitstop);
 num(tx(E.x),ty(E.y)-eh(.8),crit?dmg+'!':dmg,crit?'#e0bf62':'#f3ecdc');
 for(let k=0;k<10;k++){const a=Math.random()*Math.PI*2,v=(.1+Math.random()*.2)*tw/100;parts.push({x:tx(E.x),y:ty(E.y)-eh(.5),vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.0003*tw/100,life:280,max:280,col:'255,230,140',sz:tw*.018})}
 if(E.hp<=0){E.dead=1000;stats.kos=(stats.kos||0)+1;stop=Math.max(stop,S.hitstop*1.8);addShake(1);SFX.ko();rumble(1,1,320);banner('Vanquished');if(mode==='lab')FL.n=S.flasks+mod('flasks');else{warns.length=0;later.length=0;fightOver=1500;fightResult={won:true}}
  for(let k=0;k<30;k++){const a=Math.random()*Math.PI*2,v=(.05+Math.random()*.3)*tw/100;parts.push({x:tx(E.x),y:ty(E.y)-eh(.42),vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.0002*tw/100,life:600,max:600,col:'255,90,100',sz:tw*.025})}}
}

function hurtPlayer(d,isBlock){
 if(P.dead)return;if(P.guardT>0&&P.guard>0){d=Math.max(1,Math.round(d*(1-P.guard)));num(tx(P.x)+14,ty(P.y)-60,'GUARD','#9fc6d6')}
 if(S.hitCancel)cancelFocus();fs.taken+=Math.min(d,Math.max(0,P.hp));P.hp-=d;if(!isBlock){P.inv=800;addShake(.6);stop=Math.max(stop,S.hitstop*.6);SFX.hurt();rumble(.9,.6,200)}if(isBlock)num(tx(P.x)-18,ty(P.y)-46,d,'#d8c3b8');else num(tx(P.x),ty(P.y)-74,d,'#ff7a6a');
 checkDeath();
}
function checkDeath(){
 if(P.hp<=0&&!P.dead){
  if(mode==='lab'){P.hp=P.max;banner('Fallen. HP restored');return}
  P.hp=0;P.dead=1;warns.length=0;later.length=0;E.charge=0;fightOver=DEATH_MS;deathT=0;fightResult={won:false};bannerMsg=null;SFX.ko();SFX.died();rumble(1,1,400);stop=Math.max(stop,S.hitstop*2);
 }
}
function burnPlayer(d){if(P.dead||d<=0)return;fs.taken+=Math.min(d,Math.max(0,P.hp));P.hp-=d;num(tx(P.x)+10,ty(P.y)-66,d,'#ffa63a');tone(200,.06,'sawtooth',.04,.6);if(S.hitCancel)cancelFocus();checkDeath()}
function guardDown(){
 if(P.gbrk>0){SFX.fail();return}
 cancelFocus();P.block=true;
 if(gt-P.lastPress>=S.parryWhiff){P.pst=1;P.pt=eff.parryWin();P.pT0=gt}else stats.pwhiffs++;   // mashing opens no deflect window
 P.lastPress=gt;SFX.raise();
}
const isRanged=a=>!!a&&(a.range?a.range==='ranged':!(a.fx==='slash'||a.fx==='thrust'));
const enemyRecovering=()=>!E.dead&&E.broken<=0&&(E.swing>0||!!E.home);
function guarded(w){
 const d=Math.max(1,Math.round(w.dmg*(1-S.blockCut)));P.blkT=gt;P.pzT=0;P.post+=w.dmg*S.blockPost*multOf('blockPostMult');
 const px=tx(P.x)+16,py=ty(P.y)-44;
 for(let k=0;k<8;k++){const a=Math.PI*(.6+Math.random()*.8),v=(.08+Math.random()*.14)*tw/100;parts.push({x:px,y:py,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.0005*tw/100,life:200,max:200,col:'200,214,224',sz:tw*.014})}
 const bs=w.atk&&w.atk.blockstun!=null?w.atk.blockstun:isRanged(w.atk)?S.bstunRanged:S.bstunMelee;P.bstun=bs;P.rec=Math.max(P.rec,bs);
 num(px,py-tw*.2,'GUARD','#9fc6d6');stop=Math.max(stop,S.hitstop*.7);addShake(.25);tone(180,.07,'square',.06,.7);rumble(.5,.4,90);
 hurtPlayer(d,true);
 if(P.post>=100&&!P.dead){P.post=100;P.gbrk=S.gbreakMs;P.block=false;P.pst=0;P.rec=Math.max(P.rec,S.gbreakMs);banner('Your posture broke');SFX.brk();addShake(.6);rumble(1,.8,240)}
}
function parry(){
 if(P.pst!==0)return;cancelFocus();                     // already in a window, or locked out after a whiff
 P.pst=1;P.pt=eff.parryWin();P.pT0=gt;SFX.raise();
}
function parried(w){
 P.pst=0;P.pt=0;P.deflT=gt;stats.parries++;fs.parries++;
 if(mod('parryEnergy'))energy=Math.min(emax(),energy+mod('parryEnergy'));if(mod('parryHeal')&&P.hp>0){const hv=Math.min(mod('parryHeal'),P.max-P.hp);if(hv>0){P.hp+=hv;num(tx(P.x)-14,ty(P.y)-60,'+'+hv,'#b9e07a')}}           // success ends the window at once, so you can parry the next hit
 const px=tx(P.x)+16,py=ty(P.y)-44;
 fx.push({k:'parry',x:px,y:py,t:0,dur:300});
 for(let k=0;k<14;k++){const a=Math.random()*Math.PI*2,v=(.12+Math.random()*.22)*tw/100;parts.push({x:px,y:py,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:.0004*tw/100,life:260,max:260,col:'255,240,180',sz:tw*.016})}
 num(px,py-tw*.25,'DEFLECT','#cfeeff');
 stop=Math.max(stop,S.hitstop*1.4);addShake(.35);SFX.clang();rumble(.3,.9,120);
 E.kb=1;E.charge=0;

 addPosture(eff.postGain());
}
function addPosture(v){
 if(!S.posture||E.broken>0||E.dead)return;
 E.post=Math.min(100,E.post+v*(E.def.postureMult||1));E.postT=0;
 if(E.post>=100){E.broken=E.def.breakMs||S.breakMs;E.broken+=mod('breakMs');E.brokenMax=E.broken;stats.breaks++;warns.length=0;later=later.filter(l=>!l.enemy);E.charge=0;banner('Posture broken!');SFX.brk();addShake(.8);rumble(1,.6,260);stop=Math.max(stop,S.hitstop*2)}
}

function patTiles(a){
 const pc=P.c,pr=P.r,inb=([c,r])=>c>=0&&c<3&&r>=0&&r<3,p=a.pattern||'target';
 if(a.tiles)return a.tiles.filter(inb);
 switch(p){
  case 'target':case 'blink':return [[pc,pr]];
  case 'enemyRow':return [[0,E.r],[1,E.r],[2,E.r]];
  case 'playerRow':return [[0,pr],[1,pr],[2,pr]];
  case 'playerCol':return [[pc,0],[pc,1],[pc,2]];
  case 'cross':return [[pc,pr],[pc-1,pr],[pc+1,pr],[pc,pr-1],[pc,pr+1]].filter(inb);
  case 'around':{const t=[];for(let dc=-1;dc<=1;dc++)for(let dr=-1;dr<=1;dr++)t.push([pc+dc,pr+dr]);return t.filter(inb)}
  case 'checker':{const par=Math.random()<.5?0:1,t=[];for(let c=0;c<3;c++)for(let r=0;r<3;r++)if((c+r)%2===par)t.push([c,r]);return t}
  case 'col0':case 'col1':case 'col2':{const c=+p[3];return [[c,0],[c,1],[c,2]]}
  case 'front':return [[2,0],[2,1],[2,2]];
 }
 const m=/^random(\d)$/.exec(p);
 if(m){const all=[];for(let c=0;c<3;c++)for(let r=0;r<3;r++)if(c!==pc||r!==pr)all.push([c,r]);shuffle(all);return [[pc,pr],...all.slice(0,+m[1]-1)]}
 return [[pc,pr]];
}
function pickAttack(){
 let list=[...(E.def.attacks||[]),...(E.p2&&E.def.phase2&&E.def.phase2.attacks||[])];
 const al=list.filter(a=>!a.aligned||P.r===E.r);if(al.length)list=al;   // 'aligned' attacks (row shots) only when you share its row
 let r=Math.random()*list.reduce((s,a)=>s+(a.w||1),0);for(const a of list){r-=(a.w||1);if(r<=0)return a}return list[0];
}
function enemyAttack(a,rep,seeked){
 a=a||pickAttack();if(!a)return;
 // Battle Network: row attacks and shockwaves step into your row before the wind-up
 if(a.seek&&S.seek&&!rep&&!seeked&&E.r!==P.r&&!(P.c===E.c&&P.r!==E.r&&P.c>=3)){const ms=(E.def.move&&E.def.move.ms)||140;E.fx=E.x;E.fy=E.y;E.r=P.r;E.mt=0;
  later.push({at:gt+ms+60,enemy:1,fn:()=>{if(!E.dead&&E.broken<=0&&!P.dead)enemyAttack(a,0,true)}});return}
 const dur=rep?Math.max(420,Math.round(a.windup*.6)):a.windup,dmg=Math.round(a.dmg*S.enemyDmg*(E.dmgMult||1));
 const base={kind:a.kind||'physical',parryable:a.parryable!==false,atk:a,rep:rep||0,dmg};
 if(a.pattern==='wave'){   // a shockwave runs down the row panel by panel, from your front column to the back
  const row=a.row==='player'?P.r:E.r,tr=a.travel||220;
  for(let k=0;k<3;k++)warns.push({...base,tiles:[[2-k,row]],t:0,dur:dur+k*tr,sub:k>0,wave:1});
 }else warns.push({...base,tiles:patTiles(a),t:0,dur});
 E.charge=dur;E.cT0=gt;E.atk=a;SFX.warn();
}
const strikeSeq=a=>(a&&a.anim&&a.anim.strike)||E.def.anim.strike;
function enemyLand(w){
 const a=w.atk;E.atk=a;E.strike=strikeSeq(a);E.swingTot=E.strike.reduce((s,x)=>s+x[1],0);E.swing=Math.max(E.swingTot,(a&&a.recovery)||0);E.swT0=gt;
 if(a&&a.pattern==='blink'&&!E.dead){const [tc,tr]=w.tiles[0];let lc=tc+1;if(P.c===lc&&P.r===tr)lc++;lc=Math.min(5,lc);
  if(lc!==E.c||tr!==E.r){fx.push({k:'blink',x:tx(E.x),y:ty(E.y),t:0,dur:220,col:'#ff7a6a'});E.home=E.home||{c:E.c,r:E.r};E.c=lc;E.r=tr;E.x=E.fx=lc;E.y=E.fy=tr;E.mt=1;fx.push({k:'blink',x:tx(E.x),y:ty(E.y),t:0,dur:220,col:'#ff7a6a'})}}
 landFx(w);
 if(a&&a.repeat&&w.rep<a.repeat.n&&!E.dead&&E.broken<=0&&!P.dead)later.push({at:gt+(a.repeat.gap||260),enemy:1,fn:()=>{if(!E.dead&&E.broken<=0&&!P.dead)enemyAttack(a,w.rep+1)}});
 else if(a&&a.then&&!w.wave&&!E.dead&&E.broken<=0&&!P.dead)later.push({at:gt+(a.then.gap||260),enemy:1,fn:()=>{if(!E.dead&&E.broken<=0&&!P.dead)enemyAttack(a.then)}});
}
function landFx(w){
 const a=w.atk,kind=(a&&a.fx)||'flame';
 leavePanels(w.tiles,a&&a.leave);
 if(w.wave){addShake(.12);for(const [c,r] of w.tiles)for(let i=0;i<6;i++)parts.push({x:tx(c)+(Math.random()-.5)*36,y:ty(r)-2,vx:-(.04+Math.random()*.06)*tw/100,vy:-(.04+Math.random()*.08)*tw/100,g:.0004*tw/100,life:300,max:300,col:kind==='flame'?'255,140,60':'170,150,130',sz:tw*.025})}
 for(const [c,r] of w.tiles){
  if(kind==='flame')fx.push({k:'flame',c,r,t:0,dur:280,seed:(c*7+r*3+(gt|0))});
  else if(kind==='shock')fx.push({k:'shock',c,r,t:0,dur:260});
  else if(kind==='thrust')fx.push({k:'ethrust',c,r,t:0,dur:200});
  else fx.push({k:'eslash',c,r,t:0,dur:200});
 }
}
const addShake=v=>{trauma=Math.min(1,trauma+v)};
const num=(x,y,txt,col)=>nums.push({x,y,txt:String(txt),col,t:0});
function banner(t){bannerMsg={t:0,txt:t}}

/* ---------- update ---------- */
function update(dt){
 boutT+=dt;dodgeT=Math.max(0,dodgeT-dt);dodgeCd=Math.max(0,dodgeCd-dt);
 if(dodgeT>0&&S.ghosts&&Math.random()<dt/30)ghosts.push({x:P.x,y:P.y,a:.55});
 if(aDown>=0&&focusP<0&&gt-aDown>=S.tapMs){
  if(boutT>=eff.boutMs()&&FL.drinkT<0&&P.pst!==1){focusP=0;SFX.focus()}
  else if(!nrWarned){nrWarned=true;if(boutT<eff.boutMs())banner('Focus not ready')}
 }
 if(focusP>=0){
  focusP+=dt/S.focusMs;
  if(Math.random()<dt/35)parts.push({x:tx(P.x)+(Math.random()-.5)*28,y:ty(P.y)-Math.random()*10,vx:0,vy:-(.03+Math.random()*.05)*tw/100,g:0,life:600,max:600,col:'200,242,230',sz:1});
  if(focusP>=1){openDraft();return}
 }
 if(FL.drinkT>=0){
  FL.drinkT+=dt;
  if(Math.random()<dt/55)parts.push({x:tx(P.x)+6+(Math.random()-.5)*14,y:ty(P.y)-58,vx:0,vy:-(.02+Math.random()*.04)*tw/100,g:0,life:500,max:500,col:'255,200,110',sz:1});
  if(!FL.healed&&FL.drinkT>=S.drinkMs*.55){FL.healed=true;const hv=Math.min(eff.flaskHeal(),P.max-P.hp);P.hp+=hv;if(hv>0)num(tx(P.x),ty(P.y)-74,'+'+hv,'#e6bb55');SFX.healed();rumble(.2,.1,90)}
  if(FL.drinkT>=S.drinkMs)FL.drinkT=-1;
 }
 // held-direction auto repeat
 let best=null;for(const [d,h] of held)if(!best||h.t0>best[1].t0)best=[d,h];
 if(S.style==='bn'){if(best&&!buf.length&&canAct()){best[1].last=gt;startMove(best[0],true)}}
 else if(best&&!buf.length){const h=best[1];if(gt-h.t0>=S.das&&gt-h.last>=S.arr*slowF()&&canAct()){h.last=gt;startMove(best[0],true)}}
 if(P.mv){const m=P.mv;m.t+=dt;
  if(!m.done&&m.t+8>=S.moveOut*slowF()){m.done=true;   // +8 ms: a half-frame tolerance so 3 frames = 50 ms at 60 Hz
   m.done=true;const ox=P.x,oy=P.y;   // the step: hitbox and sprite move to the new panel now
   if(isHole(m.nc,m.nr)){P.mv=null;P.moving=false;P.mt=1;P.bonk=1;P.bdx=m.dc;P.bdy=m.dr;SFX.bonk()}else{stepOff(P.c,P.r);
   P.c=m.nc;P.r=m.nr;P.x=P.fx=m.nc;P.y=P.fy=m.nr;ghosts.push({x:ox,y:oy,a:.7});tileFlash[m.nc][m.nr]=.55;
   if(S.squash){if(m.dc){P.sx=1.18;P.sy=.86}else{P.sx=.88;P.sy=1.14}}
   if(S.dust)for(let i=0;i<5;i++)parts.push({x:tx(ox),y:ty(oy),vx:(-m.dc*.08+(Math.random()-.5)*.08)*tw/100,vy:(-m.dr*.05-Math.random()*.06)*tw/100,g:.0002*tw/100,life:240+Math.random()*120,max:360,col:'200,210,235',sz:tw*(.02+Math.random()*.025)})}}
  if(P.mv&&m.t+8>=bnTotal()){if(!m.done){P.c=m.nc;P.r=m.nr;P.x=P.fx=m.nc;P.y=P.fy=m.nr}P.mv=null;P.moving=false;P.mt=1;
   if(best&&!buf.length&&canAct()){best[1].last=gt;startMove(best[0],true)}}}   // still held: the next step starts on this frame, as in BN6
 else if(P.moving){P.mt=Math.min(1,P.mt+dt/(S.moveMs*slowF()));
  if(S.style==='tween'){const e=EASE[S.ease](P.mt);P.x=P.fx+(P.c-P.fx)*e;P.y=P.fy+(P.r-P.fy)*e;if(S.ghosts)ghosts.push({x:P.x,y:P.y,a:.35})}
  if(P.mt>=1){P.moving=false;P.x=P.c;P.y=P.r;if(S.squash&&S.style==='tween'){P.sx=1.1;P.sy=.9}}}
 P.rec=Math.max(0,P.rec-dt);P.inv=Math.max(0,P.inv-dt);if(P.guardT>0){P.guardT-=dt;if(P.guardT<=0){P.guardT=0;P.guard=0}}
 for(let i=later.length-1;i>=0;i--)if(gt>=later[i].at){const l=later[i];later.splice(i,1);l.fn()}
 const k=1-Math.exp(-dt/45);P.sx+=(1-P.sx)*k;P.sy+=(1-P.sy)*k;if(!S.squash){P.sx=P.sy=1}
 if(P.pst===1){P.pt-=dt;if(P.pt<=0){P.pst=0;P.pt=0}}else if(P.pst===2)P.pst=0;
 if(P.bstun>0){P.bstun-=dt;if(P.bstun<=0){P.bstun=0;if(enemyRecovering()&&!P.dead){P.openT=gt;tone(1320,.05,'square',.05,1.2)}}}
 if(P.gbrk>0){P.gbrk-=dt;if(P.gbrk<=0){P.gbrk=0;P.post=0}}
 else if(P.post>0){P.pzT+=dt;if(P.pzT>600)P.post=Math.max(0,P.post-dt*S.postRegen/1000)}
 P.lunge=Math.max(0,P.lunge-dt/140);P.bonk=Math.max(0,P.bonk-dt/120);
 processBuffer();
 // cards & energy
 energy=Math.min(emax(),energy+dt/(S.regen*1000*multOf('regenMult')));
 // enemy

 const ED=E.def,gapM=S.atkGap/1900*(E.p2&&ED.phase2?ED.phase2.gapMult||1:1);
 if(E.dead>0){E.dead-=dt;if(E.dead<=0){if(mode==='lab'){E.dead=0;E.hp=E.max;E.post=0;E.broken=0;E.p2=false;E.home=null;E.c=3+(Math.random()*3|0);E.r=Math.random()*3|0;E.x=E.fx=E.c;E.y=E.fy=E.r;E.mt=1}else E.dead=1e-6}}
 else if(!P.dead){
  if(E.home&&E.swing<=0&&E.broken<=0){const h=E.home;E.home=null;fx.push({k:'blink',x:tx(E.x),y:ty(E.y),t:0,dur:200,col:'#ff7a6a'});E.c=h.c;E.r=h.r;E.x=E.fx=h.c;E.y=E.fy=h.r;E.mt=1;fx.push({k:'blink',x:tx(E.x),y:ty(E.y),t:0,dur:200,col:'#ff7a6a'})}
  if(ED.phase2&&!E.p2&&E.hp<=E.max*(ED.phase2.at||.5)){E.p2=true;if(ED.phase2.banner)banner(ED.phase2.banner);addShake(.3)}
  const mv=ED.move;
  if(mv&&!E.home&&(S.enemyMove||mode!=='lab')&&E.charge<=0&&E.broken<=0&&!(E.swing>0)&&!later.some(l=>l.enemy)){E.moveCd-=dt;if(E.moveCd<=0){const ev=mv.every||[800,1700];E.moveCd=ev[0]+Math.random()*(ev[1]-ev[0]);const o=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[E.c+a,E.r+b]).filter(([c,r])=>c>=3&&c<=5&&r>=0&&r<=2);const [c,r]=o[Math.random()*o.length|0];E.fx=E.x;E.fy=E.y;E.c=c;E.r=r;E.mt=0}}
  if(E.mt<1){E.mt=Math.min(1,E.mt+dt/((mv&&mv.ms)||130));const e=EASE.outCubic(E.mt);E.x=E.fx+(E.c-E.fx)*e;E.y=E.fy+(E.r-E.fy)*e}
  if((S.enemyAtk||mode!=='lab')&&E.broken<=0){E.atkCd-=dt;if(E.atkCd<=0&&!E.home&&!warns.length&&!later.some(l=>l.enemy)){const g=ED.gap||[1900,3400];E.atkCd=(g[0]+Math.random()*(g[1]-g[0]))*gapM;enemyAttack()}}
 }
 if(E.broken>0){E.broken-=dt;if(E.broken<=0){E.broken=0;E.post=0;banner('Recovered')}}else{E.postT+=dt;if(E.postT>1500)E.post=Math.max(0,E.post-dt*.012)}
 E.charge=Math.max(0,E.charge-dt);E.swing=Math.max(0,(E.swing||0)-dt);E.flash=Math.max(0,E.flash-dt/110);E.kb=Math.max(0,E.kb-dt/160);
 for(let i=warns.length-1;i>=0;i--){const w=warns[i];w.t+=dt;if(w.t>=w.dur){warns.splice(i,1);if(onTiles(w.tiles,P.c,P.r)&&!P.dead){if(P.pst===1&&w.parryable)parried(w);else if(P.block&&P.gbrk<=0&&dodgeT<=0&&!(w.atk&&w.atk.guard===false))guarded(w);else if(dodgeT>0){stats.evades=(stats.evades||0)+1;num(tx(P.x),ty(P.y)-74,'EVADE','#c8f2e6')}else if(P.inv<=0)hurtPlayer(w.dmg)}
  if(!w.sub)enemyLand(w);else{landFx(w);const a=w.atk;if(a&&a.then&&!warns.some(x=>x.wave)&&!E.dead&&E.broken<=0&&!P.dead)later.push({at:gt+(a.then.gap||260),enemy:1,fn:()=>{if(!E.dead&&E.broken<=0&&!P.dead)enemyAttack(a.then)}})}}}
 // panels: timers, burning
 for(let c=0;c<3;c++)for(let r=0;r<3;r++){const q=PAN[c][r];if(!q)continue;q.t-=dt;
  if(q.k==='fire'&&P.c===c&&P.r===r&&!P.dead&&dodgeT<=0){q.tick-=dt;if(q.tick<=0){q.tick=500;burnPlayer(S.fireTick)}}
  if(q.t<=0){PAN[c][r]=null;if(q.k==='hole'&&!(P.c===c&&P.r===r))tileFlash[c][r]=.4}}
 for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;if(f.t>=f.dur){fx.splice(i,1);if(f.k==='bomb'){const hit=!E.dead&&onTiles(f.tiles,E.c,E.r);for(const [c,r] of f.tiles)fx.push({k:'flame',c,r,t:0,dur:320,big:1,seed:(gt|0)+c});addShake(.15);resolve(hit,f.card)}}}
 for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.g*dt;p.life-=dt;if(p.life<=0)parts.splice(i,1)}
 for(let i=ghosts.length-1;i>=0;i--){ghosts[i].a-=dt/150;if(ghosts[i].a<=0)ghosts.splice(i,1)}
 for(let i=nums.length-1;i>=0;i--){nums[i].t+=dt;if(nums[i].t>700)nums.splice(i,1)}
 for(const col of tileFlash)for(let r=0;r<3;r++)col[r]=Math.max(0,col[r]-dt/220);
}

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
for(const k in ASSET){const im=new Image();im.onload=()=>{IMG[k]=im;if(k==='knight'){IMG.knightW=tinted(im,'#fff8e8');IMG.ghost=tinted(im,'#4f7c82')}loaded++};im.src=ASSET[k].src}
/* enemies: the revenant reuses the old sheet; others come from CONTENT.enemies with their own sheet files */
const REVENANT={id:'revenant',name:'Ashen Revenant',hp:760,tier:'boss',w:ASSET.rev.w,h:ASSET.rev.h,ax:ASSET.rev.ax,foot:ASSET.rev.foot,frames:ASSET.rev.frames,src:ASSET.rev.src,
 anim:{idle:{frames:['ridle0','ridle1','ridle2','ridle3','ridle4','ridle5'],ms:200},wind:['wind1','wind2','windhold'],strike:[['slam_mid',70],['slam_hit',110],['slam_hold',60],['slam_rec',150]],hurt:['rhurt','rhurt_rec'],broken:['kneel_in','kneel','kneel2']},
 move:{every:[900,1700],ms:130},gap:[1200,2100],postureMult:.85,punish:500,
 attacks:[{id:'sweep',name:'Ash Wave',w:2,pattern:'wave',seek:true,travel:200,windup:600,dmg:24,parryable:false,guard:false,kind:'fire',range:'ranged',fx:'flame',leave:{k:'fire',ms:2200}},
  {id:'slam',name:'Mace Slam',w:2,pattern:'target',windup:620,dmg:32,parryable:true,kind:'physical',range:'melee',fx:'flame',leave:{k:'crack'}},
  {id:'leap',name:'Leaping Slam',w:1,pattern:'blink',windup:700,dmg:34,parryable:true,kind:'physical',range:'melee',fx:'slash',recovery:700}],
 phase2:{at:.5,gapMult:.8,banner:'The revenant burns brighter',attacks:[
  {id:'pyre',name:'Pyre',w:1,pattern:'cross',windup:760,dmg:26,parryable:true,kind:'fire',range:'ranged',fx:'flame',leave:{k:'fire',ms:2600}},
  {id:'double',name:'Twin Slam',w:1,pattern:'target',windup:600,dmg:22,parryable:true,kind:'physical',range:'melee',fx:'flame',repeat:{n:2,gap:260}},
  {id:'embers',name:'Ember Rain',w:1,pattern:'random4',windup:760,dmg:18,parryable:false,guard:false,kind:'fire',range:'ranged',fx:'flame',leave:{k:'fire',ms:2000},
   then:{id:'embers_wave',name:'Ember Rain',pattern:'wave',row:'player',travel:190,windup:560,dmg:22,parryable:true,kind:'fire',range:'ranged',fx:'flame',gap:220}}]}};
function enemyDef(id){return id==='revenant'?REVENANT:((CT().enemies||{})[id]||REVENANT)}
function ensureEnemyImg(d){
 if(d._img||d._loading)return;d._loading=1;d._fi=Object.fromEntries(d.frames.map((n,i)=>[n,i]));
 const im=new Image();im.onload=()=>{d._img=im;d._imgW=tinted(im,'#fff8e8')};im.onerror=()=>console.warn('enemy sheet failed',d.id);im.src=d.src||d.sheet;
}
ensureEnemyImg(REVENANT);E.def=REVENANT;
const BG={};let BGM={};
function setBackgrounds(m){BGM=m||{};for(const [k,p] of Object.entries(BGM)){if(BG[k])continue;const im=new Image();im.onload=()=>{BG[k]=im};im.src=p}}
const FI={knight:Object.fromEntries(ASSET.knight.frames.map((n,i)=>[n,i]))};
/* the player's sprite: the original knight (all ten stances) or a character sheet from CONTENT.charSprites */
const CHAR={key:'knight',meta:ASSET.knight,img:null,white:null,ghost:null,stance:null};
const charSheets={};
function setCharSprite(key){
 const cs=(CT().charSprites||{})[key];
 if(!key||!cs){Object.assign(CHAR,{key:'knight',meta:ASSET.knight,img:null,white:null,ghost:null,stance:null});return}
 let e=charSheets[key];
 if(!e){e=charSheets[key]={meta:Object.assign({},cs,{_fi:Object.fromEntries(cs.frames.map((n,i)=>[n,i]))}),img:null};const im=new Image();im.onload=()=>{e.img=im;e.white=tinted(im,'#fff8e8');e.ghost=tinted(im,'#4f7c82');if(CHAR.key===key){const st=CHAR.stance;setCharSprite(key);if(st!=null)CHAR.stance=st}};im.src=cs.sheet}
 Object.assign(CHAR,{key,meta:e.meta,img:e.img,white:e.white,ghost:e.ghost,stance:cs.stance});
}
const hasF=n=>{const fi=CHAR.meta===ASSET.knight?FI.knight:CHAR.meta._fi;return !!fi&&fi[n]!=null};   // a sheet can add frames others don't have (Rin's land2)
const kImg=()=>CHAR.img||IMG.knight,kWhite=()=>CHAR.img?CHAR.white:IMG.knightW,kGhost=()=>CHAR.img?CHAR.ghost:IMG.ghost,kStance=()=>CHAR.stance!=null?CHAR.stance:S.stance;
function frameDraw(sheet,meta,name,fx,fy,sx=1,sy=1){const fi=meta===ASSET.knight?FI.knight:meta._fi;let i=fi[name];if(i==null){const o=oldName(name);if(o!=null)i=fi[o]}if(i==null)i=0;const w=meta.w,h=meta.h,dw=Math.round(w*sx),dh=Math.round(h*sy);const cc=meta.cols||1e9;X.drawImage(sheet,(i%cc)*w,Math.floor(i/cc)*h,w,h,Math.round(fx-meta.ax*sx),Math.round(fy-meta.foot*sy),dw,dh)}
const eh=k=>Math.round((E.def.foot||100)*k);
/* overlays built once */
const SHADOW=(()=>{const c=mk(30,6),g=c.getContext('2d');for(let y=0;y<6;y++)for(let x=0;x<30;x++){const dx=(x-14.5)/15,dy=(y-2.5)/3;const d=dx*dx+dy*dy;if(d<=1&&dith(x,y,d<.45?1:.55)){g.fillStyle='rgba(4,3,8,.75)';g.fillRect(x,y,1,1)}}return c})();
const W8=(()=>{const mkw=(fn,col)=>{const c=mk(FW,FH),g=c.getContext('2d');g.fillStyle=col;for(let y=0;y<FH;y++)for(let x=0;x<FW;x++)if(fn(x,y))g.fillRect(x,y,1,1);return c};
 return{a:mkw((x,y)=>(x+y)%2===0,'#ff6a1a'),b:mkw((x,y)=>(x+y)%2===1,'#ff6a1a'),s:mkw((x,y)=>dith(x,y,.85),'#ff7a2a'),edge:mkw((x,y)=>x===0||y===0||x===FW-1||y===FH-1,'#ffd77a'),ua:mkw((x,y)=>(x+2*y)%4===0,'#ff2a3a'),ub:mkw((x,y)=>(x+2*y)%4===2,'#ff2a3a'),us:mkw((x,y)=>dith(x,y,.85),'#ff4a4a'),uedge:mkw((x,y)=>x===0||y===0||x===FW-1||y===FH-1||x===1||x===FW-2,'#ffffff'),ra:mkw((x,y)=>y%3===0,'#b77cff'),rb:mkw((x,y)=>y%3===1,'#b77cff'),rs:mkw((x,y)=>dith(x,y,.85),'#c99aff'),redge:mkw((x,y)=>x===0||y===0||x===FW-1||y===FH-1,'#ead6ff')}})();
/* panel hazards: a crack pattern and a pit, drawn once */
const CRACK=(()=>{const c=mk(FW,FH),g=c.getContext('2d'),r=RND(7);const line=(x,y,a,n,col)=>{for(let i=0;i<n;i++){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),1,1);x+=Math.cos(a);y+=Math.sin(a)*.55;a+=(r()-.5)*.9;if(r()<.12&&n>6)line(x,y,a+(r()<.5?1:-1)*.9,n/3|0,col)}};
 for(let k=0;k<4;k++){const a=k*Math.PI/2+.4;line(FW/2,FH/2,a,18+r()*6,'#0b090e')}g.fillStyle='#6e6070';g.fillRect(FW/2,FH/2-1,2,1);return c})();
const PIT=(()=>{const c=mk(FW,FH),g=c.getContext('2d');for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){const dx=Math.min(x,FW-1-x),dy=Math.min(y,FH-1-y),e=Math.min(dx,dy*2);if(e<1)continue;
 let col;if(e<3)col=dith(x,y,.6)?'#3a3240':'#1c1620';else if(y<11){const t=(y-2)/9;col=dith(x,y,1-t)?((x+y*3)%11<2?'#2a2230':'#221b27'):'#09070b'}else col=dith(x,y,.12)?'#120e15':'#040306';g.fillStyle=col;g.fillRect(x,y,1,1)}
 g.fillStyle='#4a4050';g.fillRect(3,2,FW-6,1);g.fillStyle='#2e2634';g.fillRect(2,FH-2,FW-4,1);return c})();
const FOG=(()=>{const c=mk(960,40),g=c.getContext('2d');g.fillStyle='#2a2433';for(let y=0;y<40;y++)for(let x=0;x<960;x++){const n=.5+.25*Math.sin(x*.021+y*.3)+.25*Math.sin(x*.0057*3.1+1.7);const t=n*(1-Math.abs(y-20)/20)*.55;if(dith(x,y,t))g.fillRect(x,y,1,1)}return c})();

/* 3x5 pixel font */
const FONT={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111',
A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',
'!':'010010010000010','+':'000010111010000','-':'000000111000000','.':'000000000000010','/':'001001010100100','(':'010100100100010',')':'010001001001010',':':'000010000010000',',':'000000000010100','?':'111001010000010','%':'101001010100101',"'":'010010000000000',' ':'000000000000000'};
/* BN-style 'TURN n' banner: a dark band opens across the stage, the words dither in block by block, hold, then dither out */
const B4T=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
function drawTurn(it){
 const p=it.t/it.dur,ease=q=>1-Math.pow(1-Math.max(0,Math.min(1,q)),3);
 const open=p<.18?ease(p/.18):p>.86?ease((1-p)/.14):1;               // band height
 const reveal=p<.12?0:p<.36?(p-.12)/.24:p<.7?1:p<.9?1-(p-.7)/.2:0;   // share of text blocks shown
 const cy=Math.round(VH*.44),bh=Math.round(26*open);
 if(bh>0){
  X.globalAlpha=.86;X.fillStyle='#0b090e';X.fillRect(0,cy-bh,VW,bh*2);X.globalAlpha=1;
  for(let x=0;x<VW;x++){if(dith(x,cy-bh-1,.5))dot(x,cy-bh-1,'#0b090e');if(dith(x,cy+bh,.5))dot(x,cy+bh,'#0b090e')}
  const lw=Math.round(VW*.42*open);X.fillStyle='#e0bf62';X.fillRect(VW/2-lw,cy-bh+3,lw*2,1);X.fillRect(VW/2-lw,cy+bh-4,lw*2,1);
  X.fillStyle='#8a6a2a';X.fillRect(VW/2-lw,cy-bh+4,lw*2,1);X.fillRect(VW/2-lw,cy+bh-5,lw*2,1);
 }
 if(reveal<=0)return;
 const s='TURN '+it.n,k=5,w=textW(s,k),x0=Math.round(VW/2-w/2),y0=cy-Math.round(2.5*k),rise=p>.7?Math.round((p-.7)*30):0;
 const out=p>.7;
 for(let i=0;i<s.length;i++){const f=FONT[s[i]]||FONT[' '];for(let q=0;q<15;q++){if(f[q]!=='1')continue;
  const bx=i*3+(q%3),by=(q/3)|0,th=(B4T[by&3][bx&3]+.5)/16;if(th>reveal)continue;
  const edge=th>reveal-.12,x=x0+i*4*k+(q%3)*k,y=y0+by*k-(out?Math.round(rise*th):0);
  X.fillStyle='#0b090e';X.fillRect(x+1,y+1,k,k);
  X.fillStyle=edge?'#fff6d8':(by<2?'#f0d68a':'#e0bf62');X.fillRect(x,y,k,k);
  if(!edge&&by===0){X.fillStyle='#fff6d8';X.fillRect(x,y,k,1)}
 }}
}
/* BN-style card stack above the knight's head: the selected card's mini portrait in front, the rest of the hand stacked
   behind it in play order. LB/RB (Q/E) tabs through them; the front one is what Use plays. */
const MINI={};
function miniImg(entry){const id=baseOf(entry);if(id in MINI)return MINI[id];const src=(CT().cardMinis||{})[id];if(!src)return MINI[id]=null;const im=new Image();im.src=src;return MINI[id]=im}
function drawHandStack(){
 if(draft.open||P.dead||fightOver>0||intro||!hand.some(x=>x))return;
 const order=[];for(let k=0;k<5;k++){const i=(sel+k)%5;if(hand[i])order.push(i)}
 if(!hand[sel])return;
 const inT=Math.min(1,(gt-stackIn)/220),drop=Math.round((1-inT)*(1-inT)*8);
 const px=Math.round(tx(P.x)+P.lunge*3),py=Math.round(ty(P.y)),bx=px-8,by=py-86-drop;
 X.globalAlpha=inT;
 for(let n=Math.min(order.length,4)-1;n>=0;n--){
  const i=order[n],d=cardDef(hand[i]),im=miniImg(hand[i]),x=bx+n*3,y=by-n*3;
  if(n>0){X.fillStyle='#0b090e';X.fillRect(x-1,y-1,18,18);X.fillStyle='#2c2630';X.fillRect(x,y,16,16);if(im&&im.complete){X.globalAlpha=inT*.6;X.drawImage(im,x+1,y+1);X.globalAlpha=inT}continue}
  const pop=gt-selT<90?-2:0,yy=y+pop,poor=!d||d.unplayable||costOf(d)>energy;
  X.fillStyle='#0b090e';X.fillRect(x-2,yy-2,20,20);
  X.fillStyle=d&&d.unplayable?'#5a3d66':poor?'#4a3d33':'#e0bf62';X.fillRect(x-1,yy-1,18,18);
  X.fillStyle='#16131a';X.fillRect(x,yy,16,16);
  if(im&&im.complete){X.globalAlpha=inT*(poor?.5:1);X.drawImage(im,x+1,yy+1);X.globalAlpha=inT}
  if(d&&!d.unplayable&&S.energyOn){X.fillStyle=poor?'#6a2a24':'#ec6418';X.fillRect(x+12,yy+11,6,7);text(d.cost,x+13,yy+12,'#fff',1,'left',null)}
 }
 X.globalAlpha=1;
}
/* death: the scene drains, a black band rises across the middle and YOU DIED burns into it, growing very slowly,
   then everything goes to black before the run summary. Our own take: thresholded serif type, ember-red, dithered band. */
const DEATH_MS=4200;
let DEATH_IMG=null;
const deathText=()=>DEATH_IMG||(DEATH_IMG=(()=>{const W=300,H=44,c=mk(W,H),g=c.getContext('2d');
 g.font='400 34px "Cormorant Garamond","Cormorant",Georgia,"Times New Roman",serif';g.textAlign='center';g.textBaseline='middle';
 const tryLS=()=>{try{g.letterSpacing='5px'}catch(e){}};tryLS();g.fillStyle='#fff';g.fillText('YOU DIED',W/2,H/2+2);
 const d=g.getImageData(0,0,W,H),a=d.data,out=g.createImageData(W,H),o=out.data,on=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&a[(y*W+x)*4+3]>110;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;let col=null;
  if(on(x,y)){const t=y/H;col=t<.34?[214,72,52]:t<.62?[168,38,32]:[120,22,24]}        // lit from above, darker toward the foot
  else if(on(x-1,y)||on(x+1,y)||on(x,y-1)||on(x,y+1))col=[24,6,8];                       // 1px dark rim
  if(col){o[i]=col[0];o[i+1]=col[1];o[i+2]=col[2];o[i+3]=255}}
 g.clearRect(0,0,W,H);g.putImageData(out,0,0);return c})());
function drawDeath(t){
 const sm=(a,b)=>{const q=Math.max(0,Math.min(1,(t-a)/(b-a)));return q*q*(3-2*q)};
 const drain=sm(150,1800)*.55,band=sm(500,1500),txt=sm(800,2300),out=sm(3300,4150),cy=118;
 // the world drains toward black
 if(drain>0){X.globalAlpha=drain;X.fillStyle='#06050a';X.fillRect(0,0,VW,VH);X.globalAlpha=1}
 // the band: solid core, dithered edges
 if(band>0){const h=Math.round(54*band),y0=cy-(h>>1);X.globalAlpha=.86;X.fillStyle='#050407';X.fillRect(0,y0,VW,h);
  X.fillStyle='#050407';for(let k=1;k<=6;k++){const a=.86*(1-k/7);X.globalAlpha=a;X.fillRect(0,y0-k,VW,1);X.fillRect(0,y0+h+k-1,VW,1)}
  X.globalAlpha=.35*band;X.fillStyle='#4a1414';X.fillRect(0,y0,VW,1);X.fillRect(0,y0+h-1,VW,1);X.globalAlpha=1}
 // the words: fade in, then a slow swell the whole time
 if(txt>0){const DT=deathText(),s=1+.09*Math.min(1,t/DEATH_MS),w=Math.round(DT.width*s),h=Math.round(DT.height*s);
  X.imageSmoothingEnabled=false;
  X.globalAlpha=txt*.28;X.drawImage(DT,Math.round(VW/2-w/2)-1,Math.round(cy-h/2)+1,w+2,h);   // a faint bleed under the letters
  X.globalAlpha=txt;X.drawImage(DT,Math.round(VW/2-w/2),Math.round(cy-h/2),w,h);X.globalAlpha=1}
 if(out>0){X.globalAlpha=out;X.fillStyle='#000';X.fillRect(0,0,VW,VH);X.globalAlpha=1}
}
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
let lastGt=0,lagP=200,lagE=600,wasMoving=false,landT=-9e9;
/* card animations (tools/sprites/kanim3.py): anticipation, strike with smear, held follow-through, three recovery
   frames back into the stance. '_rec<n>' frames are per stance. STRIKE is when the blade connects (ms in). */
const KSEQ={slash:[['sl_wind',30],['sl_hi',25],['sl_mid',30],['sl_lo',40],['sl_follow',60],['sl_hold',70],['sl_rec1',55],['sl_rec2',55],['sl_rec3',60]],
 thrust:[['th_wind',35],['th_push',25],['th_ext',50],['th_hold',70],['th_hold2',70],['th_rec1',55],['th_rec2',55],['th_rec3',60]],
 cast:[['cs_gather',30],['cs_up',30],['cs_peak',35],['cs_fw',50],['cs_fw2',70],['cs_rec1',55],['cs_rec2',55],['cs_rec3',60]]};
const STRIKE={slash:55,thrust:60,cast:95};
const isRec=q=>/_rec\d$/.test(q||'');
/* sheets made before the detailed animations only have the old 3-pose set: map the new names onto it */
const OLDF={sl_wind:'swing_hi',sl_hi:'swing_hi',sl_mid:'swing_lo',sl_lo:'swing_lo',sl_follow:'follow',sl_hold:'follow',th_wind:'thrust',th_push:'thrust',th_ext:'thrust',th_hold:'thrust2',th_hold2:'thrust2',cs_gather:'cast_up',cs_up:'cast_up',cs_peak:'cast_up',cs_fw:'cast_fw',cs_fw2:'cast_fw'};
const oldName=n=>{const m=/^(s\d+_)(sl|th|cs)_rec\d$/.exec(n);if(m)return m[1]+{sl:'slash',th:'thrust',cs:'cast'}[m[2]]+'_rec';return OLDF[n]};
const RSLAM=[['slam_mid',70],['slam_hit',110],['slam_hold',60],['slam_rec',150]];
function pick(seq,t){for(const [n,d] of seq){if(t<d)return n;t-=d}return null}

function render(){
 ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=false;
 if(loaded<NEED){ctx.fillStyle='#08070d';ctx.fillRect(0,0,cv.width,cv.height);return}
 const dg=Math.min(50,Math.max(0,gt-lastGt));lastGt=gt;
 X.globalAlpha=1;X.globalCompositeOperation='source-over';X.drawImage((bgKey!=='boss'&&BG[bgKey])||IMG.bg,0,0);
 const fo=(gt*.004)%480;X.globalAlpha=.8;X.drawImage(FOG,-fo,100);X.drawImage(FOG,480-fo,100);X.globalAlpha=1;
 for(const a of AMB){a.y-=a.v*dg;a.x+=Math.sin(gt/900+a.ph)*.02*dg;if(a.y<30){a.y=265;a.x=Math.random()*VW}if((gt/120+a.ph*10|0)%7)dot(a.x,a.y,a.y>140?'#ff9a3c':'#c2501c')}
 // braziers and their light
 const fl=(gt/90|0);
 if(braziers)for(const [bx,o] of [[30,0],[450,3]]){X.drawImage(IMG.brazier,bx-11,150);flameAt(bx,160,fl+o,.72)}
 const sh=S.shake*trauma*trauma*7;X.save();X.translate(Math.round((Math.random()*2-1)*sh),Math.round((Math.random()*2-1)*sh));
 // board
 for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const red=c>=3,x=x0+c*tw+1,y=y0+r*th,v=(c*7+r*3)%4;X.drawImage(IMG.tiles,v*FW,red?33:0,FW,33,x,y,FW,33);
  if(red){X.globalAlpha=.45+.4*Math.sin(gt/520+c*1.7+r*2.3);X.drawImage(IMG.tiles,v*FW,66,FW,33,x,y,FW,33);X.globalAlpha=1}
  if(!red&&c===P.c&&r===P.r){X.globalAlpha=.13;X.fillStyle='#d8e4ff';X.fillRect(x,y,FW,FH);X.globalAlpha=1;X.fillStyle='#9fb3d0';X.fillRect(x+1,y,FW-2,1)}
  if(tileFlash[c][r]>0){X.globalAlpha=tileFlash[c][r]*.5;X.fillStyle='#fff';X.fillRect(x,y,FW,FH);X.globalAlpha=1}
  const q=!red&&PAN[c][r];
  if(q){const end=q.t<700&&(gt/80|0)%2;   // flickers just before it mends
   if(q.k==='hole'){if(!end)X.drawImage(PIT,x,y);else X.drawImage(CRACK,x,y)}
   else if(q.k==='crack'){X.drawImage(CRACK,x,y);if(c===P.c&&r===P.r){X.globalAlpha=.25+.2*Math.sin(gt/70);X.fillStyle='#ff7a6a';X.fillRect(x,y+FH-2,FW,1);X.globalAlpha=1}}
   else if(q.k==='fire'&&!end){X.globalAlpha=.35;X.fillStyle='#c2501c';for(let yy=0;yy<FH;yy++)for(let xx=0;xx<FW;xx+=1)if(dith(xx+(gt/90|0),yy,.3))X.fillRect(x+xx,y+yy,1,1);X.globalAlpha=1;for(let k=0;k<3;k++)flameAt(x+12+k*17,y+FH-4-(k%2)*6,fl+k*2,.42)}}}
 for(const w of warns){const p=w.t/w.dur,late=p>.82,on=Math.sin(w.t/(70-50*p))>0,ub=w.atk&&w.atk.guard===false&&w.atk.parryable===false;for(const [c,r] of w.tiles){const x=x0+c*tw+1,y=y0+r*th;const rg=isRanged(w.atk);X.globalAlpha=late?.9:w.wave?.25+.45*p:.68;X.drawImage(ub?(late?W8.us:on?W8.ua:W8.ub):rg?(late?W8.rs:on?W8.ra:W8.rb):(late?W8.s:on?W8.a:W8.b),x,y);X.globalAlpha=1;if(late)X.drawImage(ub?W8.uedge:rg?W8.redge:W8.edge,x,y)}
  if(w.atk&&w.atk.pattern==='blink'){const [tc,tr]=w.tiles[0],lc=Math.min(5,tc+1),cx=tx(lc),cy=ty(tr)-6;if(E.def._img&&!(P.c===lc&&P.r===tr)){X.globalAlpha=.12+.28*p*(on?1:.7);frameDraw(E.def._img,E.def,(E.def.anim.wind||[])[0]||E.def.anim.idle.frames[0],cx,ty(tr));X.globalAlpha=1}X.globalAlpha=.45+.4*p;ring(cx,cy,6+8*(1-p),3+4*(1-p),'#ff7a6a');X.globalAlpha=1}}
 const sd=cardDef(hand[sel]);
 if(S.preview&&sd&&sd.dmg&&!sd.unplayable&&!P.dead){const off=(gt/60|0),per=2*(FW+FH);X.fillStyle='#e6bb55';const bl=P.block&&(sd.anim==='slash'||sd.anim==='thrust')&&!E.dead&&P.r===E.r;for(const [c,r] of cardTiles(sd,bl?E.c-1:Math.max(0,Math.min(2,P.c+(sd.step||0))),P.r)){const x=x0+c*tw+1,y=y0+r*th;for(let i=0;i<per;i++){if(((i+off)>>2)%2)continue;let px,py;if(i<FW){px=x+i;py=y}else if(i<FW+FH){px=x+FW-1;py=y+i-FW}else if(i<2*FW+FH){px=x+FW-1-(i-FW-FH);py=y+FH-1}else{px=x;py=y+FH-1-(i-2*FW-FH)}X.fillRect(px,py,1,1)}X.globalAlpha=.1;X.fillRect(x,y,FW,FH);X.globalAlpha=1}}
 // actors
 const K=CHAR.img?CHAR.meta:ASSET.knight,R=ASSET.rev,ents=[];
 for(const g of ghosts){X.globalAlpha=g.a*.45;frameDraw(kGhost(),K,'s'+kStance()+'_idle0',tx(g.x),ty(g.y));X.globalAlpha=1}
 if(wasMoving&&!P.moving)landT=gt;wasMoving=P.moving;
 ents.push({y:P.y,d:()=>{
  const bb=Math.sin(P.bonk*Math.PI)*P.bonk;let px=Math.round(tx(P.x)+P.bdx*bb*5+P.lunge*3);const py=Math.round(ty(P.y)+P.bdy*bb*3);
  X.drawImage(SHADOW,px-15,py-3);
  const since=gt-(P.actT??-9e9),dfl=gt-(P.deflT??-9e9);
  const sp='s'+kStance()+'_';let f=sp+'idle'+((gt/160|0)%6),aq=null;
  if(P.inv>680)f='hurt';else if(P.inv>570)f=sp+'hurt_rec';
  else if(dfl<140)f='deflect';else if(dfl<230)f=sp+'deflect_rec';
  else if(P.gbrk>0)f=(gt/90|0)%2?'hurt':sp+'hurt_rec';
  else if(P.actK&&(aq=pick(KSEQ[P.actK],since))&&!(isRec(aq)&&(P.moving||P.block||P.pst===1||P.bstun>0||dodgeT>0||FL.drinkT>=0||focusP>=0)))f=isRec(aq)?sp+aq:aq;
  else if(P.bstun>0)f=sp+'deflect_rec';
  else if(P.pst===1||P.block)f=(gt-(P.pT0??0))<35?sp+'parry_in':'parry';
  else if(FL.drinkT>=0){const q=FL.drinkT/S.drinkMs;f=q<.18||q>.86?'drink1':'drink2'}
  else if(focusP>=0)f=(gt/220|0)%2?'focus2':'focus';
  else if(dodgeT>0)f=sp+'dash';
  else if(P.mv)f=!P.mv.done?sp+'dash':P.mv.t<(S.moveOut+S.moveIn)*slowF()?sp+'land':hasF(sp+'land2')?sp+'land2':f;   // three-beat step where the sheet has it
  else if(P.moving)f=sp+'dash';else if(S.style!=='bn'&&gt-landT<70)f=sp+'land';
  if(dodgeT>0){px-=Math.round(Math.sin(Math.PI*(1-dodgeT/S.dodgeIf))*7);if((gt/40|0)%2)X.globalAlpha=.55}
  if(P.dead){f='hurt';X.globalAlpha=Math.max(.15,1-deathT/1600)}
  else if(P.inv>0&&P.inv<=570&&(P.inv/70|0)%2)return;
  frameDraw(P.inv>720?kWhite():kImg(),K,f,px,py,S.squash?P.sx:1,S.squash?P.sy:1);X.globalAlpha=1;
  if(gt-P.openT<130){X.globalAlpha=.55*(1-(gt-P.openT)/130);frameDraw(kWhite(),K,f,px,py,S.squash?P.sx:1,S.squash?P.sy:1);X.globalAlpha=1}
  if(focusP>=0){X.globalAlpha=.35+.5*focusP;ring(px,py-30,18-6*focusP,30-10*focusP,'#c8f2e6');ring(px,py-30,20-6*focusP,32-10*focusP,focusP>.85?'#ffffff':'#79b8b0');X.globalAlpha=1}
  if(P.guardT>0){X.globalAlpha=.35+.25*Math.sin(gt/90);ring(px,py-30,17,31,'#9fc6d6');X.globalAlpha=1}
  if(P.post>0||P.gbrk>0){const bw=30,by=py-70,f2=P.post/100;X.fillStyle='#0b090e';X.fillRect(px-bw/2-1,by-1,bw+2,5);X.fillStyle='#231d26';X.fillRect(px-bw/2,by,bw,3);X.fillStyle=P.gbrk>0?((gt/90|0)%2?'#e0402c':'#e6bb55'):(f2>.7?'#ec6418':'#d9a843');const fw=Math.round(bw*(P.gbrk>0?1:f2));X.fillRect(Math.round(px-fw/2),by,fw,3);X.fillStyle='#fff3d0';X.fillRect(px,by-1,1,5)}
  if(P.pst===1){X.globalAlpha=Math.max(.3,P.pt/eff.parryWin());ring(px+16,py-44,12,13,'#c8f2e6');X.globalAlpha=1}
 }});

 ents.push({y:E.y,d:()=>{
  const D=E.def,A=D.anim;if(!D._img)return;
  const ex=Math.round(tx(E.x)+E.kb*5),ey=Math.round(ty(E.y)),ids=A.idle.frames;
  let f=ids[(gt/(A.idle.ms||200)|0)%ids.length];
  if(E.dead>0)f=A.broken[1]||A.broken[0];
  else if(E.broken>0){const bt=(E.brokenMax||S.breakMs)-E.broken;f=bt<120?A.broken[0]:((gt/400|0)%2?(A.broken[2]||A.broken[1]):A.broken[1])}
  else if(E.kb>.45)f=A.hurt[0];else if(E.kb>.12)f=A.hurt[1]||A.hurt[0];
  else if(E.swing>0){const sq=E.strike||A.strike;f=pick(sq,gt-(E.swT0??gt))||sq[sq.length-1][0]}
  else if(E.charge>0){const W=(E.atk&&E.atk.anim&&E.atk.anim.wind)||A.wind,t=gt-(E.cT0??gt);f=t<100?W[0]:t<220?(W[1]||W[0]):((t/120|0)%2?(W[2]||W[1]||W[0]):(W[1]||W[0]))}
  else if(E.mt<1&&A.move)f=A.move;
  if(E.dead>0)X.globalAlpha=mode==='lab'?Math.max(0,E.dead/1000):Math.max(0,Math.min(1,fightOver/1500));
  X.drawImage(SHADOW,ex-15,ey-3);frameDraw(E.flash>.3?D._imgW:D._img,D,f,ex,ey);X.globalAlpha=1;
  if(E.dead>0)return;
  if(S.posture&&(E.post>0||E.broken>0)){const bw=44,f2=E.post/100,brk=E.broken>0,by=ey-(brk?eh(.61):eh(.755));X.fillStyle='#0b090e';X.fillRect(ex-bw/2-1,by-1,bw+2,5);X.fillStyle='#231d26';X.fillRect(ex-bw/2,by,bw,3);
   X.fillStyle=brk?((gt/90|0)%2?'#e0402c':'#e6bb55'):(f2>.7?'#ec6418':'#d9a843');const fw=Math.round(bw*f2);X.fillRect(Math.round(ex-fw/2),by,fw,3);X.fillStyle='#fff3d0';X.fillRect(ex,by-1,1,5)}
  if(E.broken>0)for(let k=0;k<3;k++){const a=gt/260+k*2.09;dot(ex-18+Math.cos(a)*13,ey-eh(.54)+Math.sin(a)*3,'#e6bb55',2)}
 }});
 ents.sort((a,b)=>a.y-b.y).forEach(e=>e.d());
 drawHandStack();
 // effects
 for(const f of fx){const p=f.t/f.dur;
  if(f.k==='slash'){X.globalAlpha=p>.6?Math.max(0,(1-p)/.4):1;
   if(f.id==='wide'){const c=f.tiles[0][0];crescent(tx(c)-18,ty(1)-24,40,52,-1.2,-1.2+2.4*Math.min(1,p*2.2))}
   else if(f.id==='long'){const c0=f.tiles[0][0],c1=f.tiles[f.tiles.length-1][0],r=f.tiles[0][1],y=ty(r)-31,xa=tx(c0)-34,xb=xa+(tx(c1)+24-xa)*Math.min(1,p*3);X.fillStyle='#8c5a22';X.fillRect(xa,y-2,xb-xa,5);X.fillStyle='#e6bb55';X.fillRect(xa+6,y-2,xb-xa-6,4);X.fillStyle='#fff1c0';X.fillRect(xa+14,y-1,xb-xa-14,2);X.fillStyle='#ffffff';X.fillRect(xb-6,y-1,7,2);X.fillRect(xb,y,2,1)}
   else for(const [c,r] of f.tiles)crescent(tx(c)-16,ty(r)-24,16,24,-1.35,-1.35+2.7*Math.min(1,p*2.4));
   X.globalAlpha=1}
  if(f.k==='beam'){const y=ty(f.r)-34,xa=tx(f.c0)+12,xb=f.c1>=COLS?VW+10:tx(f.c1),x=xa+(xb-xa)*Math.min(1,p*1.6),q=Math.min(1,p*1.6);
   const r=RND((gt/40|0));for(let i=0;i<34;i++){const tx2=x-r()*Math.min(80,(x-xa));const k=1-(x-tx2)/80;dot(tx2,y+(r()*10-5)*k,k>.7?'#ffa63a':k>.35?'#ec6418':'#a8320f',k>.6?2:1)}
   if(q<1){for(const [rr,cc] of [[6.5,'#a8320f'],[5.2,'#ec6418'],[3.8,'#ffa63a'],[2.4,'#ffd77a'],[1.2,'#fff6d0']]){X.fillStyle=cc;for(let yy=-7;yy<=7;yy++)for(let xx=-9;xx<=7;xx++){const e=xx<0?xx*.72:xx;if(e*e+yy*yy<=rr*rr)X.fillRect(Math.round(x+xx),Math.round(y+yy),1,1)}}}
   else{const pp=(p-.625)/.375;ring(xb,y,4+pp*12,3+pp*8,'#ffa63a');ring(xb,y,2+pp*8,2+pp*5,'#fff1c0')}}
  if(f.k==='bomb'){const x=tx(f.c0+(f.c1-f.c0)*p)+8*(1-p),y=ty(f.r0)-40*(1-p)-Math.sin(p*Math.PI)*46+(-8)*p,sp=(gt/70|0)%4;
   X.fillStyle='#0b090e';X.fillRect(x-4,y-4,9,10);X.fillStyle='#5f3c28';X.fillRect(x-3,y-3,7,8);X.fillStyle='#7e5434';X.fillRect(x-3,y-3,3,3);X.fillStyle='#2b1a17';X.fillRect(x-1,y-5,3,2);
   dot(x+(sp%2?1:2),y-7,sp<2?'#ffd77a':'#ec6418',2);dot(x+2-sp,y-6+sp,'#ffa63a')}
  if(f.k==='flame'){const base=ty(f.r)+4,cx=tx(f.c),fi=Math.floor(p*12);smoke(cx,base-18,p,f.seed||1);if(p<.85){X.globalAlpha=p>.6?(.85-p)/.25:1;flameAt(cx-7,base,fi,f.big?1.1:.85);flameAt(cx+6,base,fi+3,f.big?1.25:.95);X.globalAlpha=1}}
  if(f.k==='ring')ring(f.x,f.y,24*p+3,12*p+2,`rgb(${f.col})`);
  if(f.k==='eslash'){X.globalAlpha=p>.6?Math.max(0,(1-p)/.4):1;crescent(tx(f.c)+16,ty(f.r)-24,16,24,-1.35,-1.35+2.7*Math.min(1,p*2.4),true);X.globalAlpha=1}
  if(f.k==='ethrust'){const y=ty(f.r)-28,xb=tx(f.c)+30,xa=xb-(56*Math.min(1,p*3));X.globalAlpha=p>.6?Math.max(0,(1-p)/.4):1;X.fillStyle='#8c5a22';X.fillRect(xa,y-1,xb-xa,4);X.fillStyle='#fff1c0';X.fillRect(xa,y,xb-xa-10,2);X.fillStyle='#ffffff';X.fillRect(xa-2,y,4,2);X.globalAlpha=1}
  if(f.k==='shock'){const cx=tx(f.c),cy=ty(f.r)-8;X.globalAlpha=1-p;ring(cx,cy,6+22*p,3+10*p,'#c8f2e6');ring(cx,cy,3+14*p,2+6*p,'#ffffff');const r=RND(f.c*13+f.r*7);for(let k=0;k<6;k++){const a=r()*6.28,d=4+22*p*r();dot(cx+Math.cos(a)*d,cy+Math.sin(a)*d*.5-r()*10*p,'#e8f6ff')}X.globalAlpha=1}
  if(f.k==='blink'){X.globalAlpha=1-p;for(let k=0;k<10;k++){const a=k*.628,d=4+16*p;dot(f.x+Math.cos(a)*d,f.y-30+Math.sin(a)*d*1.4,k%2?(f.col||'#c8f2e6'):'#ffffff')}ring(f.x,f.y-30,4+10*p,10+18*p,f.col||'#c8f2e6');X.globalAlpha=1}
  if(f.k==='ward'){X.globalAlpha=1-p;ring(tx(P.x),ty(P.y)-30,10+12*p,20+14*p,'#9fc6d6');X.globalAlpha=1}
  if(f.k==='parry'){X.globalAlpha=1-p*.8;for(let k=0;k<8;k++){const a=k*.785+.39,r1=4+8*p,r2=r1+(k%2?8:14)*(1-p*.5);for(let t=r1;t<r2;t++)dot(f.x+Math.cos(a)*t,f.y+Math.sin(a)*t,k%2?'#e6bb55':'#ffffff')}ring(f.x,f.y,6+20*p,6+20*p,'#c8f2e6');dot(f.x-2,f.y-2,'#ffffff',5);X.globalAlpha=1}
 }
 for(const p of parts){X.fillStyle=`rgba(${p.col},${Math.max(0,p.life/p.max)})`;const s=p.sz>1.6?2:1;X.fillRect(Math.round(p.x),Math.round(p.y),s,s)}
 for(const n of nums){const p=n.t/700;X.globalAlpha=Math.min(1,(1-p)*2);const big=/!$/.test(n.txt);text(n.txt,n.x,n.y-p*16-Math.max(0,4-n.t/30),n.col,big?3:2,'center');X.globalAlpha=1}
 X.restore();
 // warm brazier light, flickering
 X.globalCompositeOperation='lighter';
 if(braziers)for(const [bx,o] of [[30,0],[450,2.1]]){const a=.16+.05*Math.sin(gt/70+o)+.03*Math.sin(gt/23+o*3);const g=X.createRadialGradient(bx,150,2,bx,165,95);g.addColorStop(0,`rgba(255,140,50,${a})`);g.addColorStop(.5,`rgba(200,70,20,${a*.4})`);g.addColorStop(1,'rgba(0,0,0,0)');X.fillStyle=g;X.fillRect(bx-100,60,200,210)}
 X.globalCompositeOperation='source-over';
 X.globalAlpha=.6;X.drawImage(FOG,-((gt*.009)%480),238);X.drawImage(FOG,480-((gt*.009)%480),238);X.globalAlpha=1;
 X.drawImage(IMG.vig,0,0);
 // HUD, souls style: your bar top-left, the revenant's along the bottom
 lagP=lagP>P.hp?Math.max(P.hp,lagP-Math.max(.25,(lagP-P.hp)*.03)):P.hp;lagE=lagE>E.hp?Math.max(E.hp,lagE-Math.max(.4,(lagE-E.hp)*.03)):E.hp;
 const bar=(x,y,w,h,v,lag,max)=>{X.fillStyle='#0b090e';X.fillRect(x-2,y-2,w+4,h+4);X.fillStyle='#3a3028';X.fillRect(x-1,y-1,w+2,h+2);X.fillStyle='#1d171f';X.fillRect(x,y,w,h);X.fillStyle='#d9a843';X.fillRect(x,y,Math.round(w*lag/max),h);X.fillStyle='#7a1d22';X.fillRect(x,y,Math.round(w*v/max),h);X.fillStyle='#b8382f';X.fillRect(x,y,Math.round(w*v/max),Math.max(1,h-2))};
 bar(12,12,120,5,Math.max(0,P.hp),lagP,P.max);text(Math.max(0,P.hp),140,12,P.inv>0?'#ff8a7a':'#d8cfbf');
  {const ready=boutT>=eff.boutMs(),fw=Math.round(120*Math.min(1,boutT/eff.boutMs()));X.fillStyle='#0b090e';X.fillRect(10,20,124,7);X.fillStyle='#1d171f';X.fillRect(12,22,120,3);
   X.fillStyle=ready?((gt/300|0)%2?'#e6bb55':'#c8f2e6'):'#3f6a68';X.fillRect(12,22,fw,3);
   if(focusP>=0){X.fillStyle='#ffffff';X.fillRect(12,22,Math.round(120*focusP),3)}
   text(ready?(focusP>=0?'FOCUSING':'FOCUS READY'):'FOCUS',140,21,ready?'#e6bb55':'#8f86a6');
   for(let i=0;i<Math.max(FL.n,S.flasks+mod('flasks')+(FL.bonus||0));i++){const x=12+i*10,y=31,full=i<FL.n;X.fillStyle='#0b090e';X.fillRect(x,y,7,9);X.fillStyle=full?'#c2661c':'#2a2430';X.fillRect(x+1,y+3,5,5);X.fillStyle=full?'#ffd277':'#3a3340';X.fillRect(x+2,y+4,2,2);X.fillStyle='#9aa8b4';X.fillRect(x+2,y+1,3,2)}}
  if(P.rec>0||buf.length)text(buf.length?'BUFFERED '+buf.length:'RECOVERING',12,46,'#d9a843');
 text(E.def.name||'',90,244,'#d8cfbf');bar(90,252,300,4,Math.max(0,E.hp),lagE,E.max);text(Math.max(0,E.hp),396,251,'#a39a8c');
 if(bannerMsg){const b=bannerMsg,p=b.t/1100;X.globalAlpha=Math.min(1,(1-p)*3);X.fillStyle='rgba(8,7,12,.62)';X.fillRect(0,40,VW,27);X.fillStyle='rgba(230,187,85,.4)';X.fillRect(0,40,VW,1);X.fillRect(0,66,VW,1);text(b.txt,VW/2,46,'#e6bb55',3,'center');X.globalAlpha=1}
 if(intro)drawTurn(intro);
 if(P.dead&&deathT>0)drawDeath(deathT);
 ctx.drawImage(scr,0,0,cv.width,cv.height);
}

/* ---------- loop & readout ---------- */
const deckinfo=$('#deckinfo'),O={moves:$('#s-moves'),bonks:$('#s-bonks'),buf:$('#s-buf'),drop:$('#s-drop'),wait:$('#s-wait'),hits:$('#s-hits'),par:$('#s-par'),brk:$('#s-brk'),ev:$('#s-ev'),fl:$('#s-fl')};
let last=performance.now(),uiT=0;
function frame(now){
 const dt=Math.min(50,now-last);last=now;pollPad();
 if(window.DeckView)DeckView.tick(screenOpen?!!((window.__run&&__run())||DeckView.forced):(paused||draft.open)&&fightOver<=0,screenOpen?null:{hp:P.hp,maxHp:P.max,flasks:FL.n});
 if(screenOpen){requestAnimationFrame(frame);return}
 if(P.dead&&fightOver>0)deathT+=dt;
 if(fightOver>0&&stop<=0){fightOver-=dt;if(fightOver<=0){fightOver=0;endFight()}}
 if(intro&&!paused){intro.t+=dt;if(intro.t>=intro.dur){intro=null;stackIn=gt}}
 if(!paused&&!draft.open&&!intro&&!(window.CardInfo&&CardInfo.open)&&!(window.DeckView&&DeckView.open)){
  if(stop>0){stop-=dt;if(stop<=0){stop=0;processBuffer()}}else{gt+=dt;update(dt)}
  trauma=Math.max(0,trauma-dt/420);if(bannerMsg){bannerMsg.t+=dt;if(bannerMsg.t>1100)bannerMsg=null}
 }
 render();
 pips.forEach((p,i)=>{const f=Math.max(0,Math.min(1,energy-i));p.firstChild.style.width=f*100+'%';p.classList.toggle('full',f>=1)});
 for(let i=0;i<5;i++){const id=hand[i];if(id){const d=cardDef(id);slots[i].classList.toggle('poor',!d||d.unplayable||costOf(d)>energy)}else{const bar=slots[i].querySelector('.empty i');if(bar)bar.style.width='0%'}}
 uiT-=dt;if(uiT<=0){uiT=150;
  deckinfo.textContent=`Draw ${draw.length} · Discard ${discard.length}${exhausted.length?` · Exhausted ${exhausted.length}`:''}`;
  O.moves.textContent=stats.moves;O.bonks.textContent=stats.bonks;O.buf.textContent=stats.buffered;O.drop.textContent=stats.dropped;
  const w=stats.waits;O.wait.textContent=(w.length?Math.round(w.reduce((a,b)=>a+b,0)/w.length):0)+' ms';O.hits.textContent=stats.hits+' / '+stats.whiffs;O.par.textContent=stats.parries+' / '+stats.pwhiffs;O.brk.textContent=stats.breaks;O.ev.textContent=stats.evades||0;O.fl.textContent=stats.flasks||0}
 requestAnimationFrame(frame);
}
$('#resetStats').addEventListener('click',()=>{Object.assign(stats,{moves:0,bonks:0,buffered:0,dropped:0,waits:[],hits:0,whiffs:0,kos:0,parries:0,pwhiffs:0,breaks:0,evades:0,flasks:0})});
window.__lab=()=>({intro:intro&&intro.t,dhand:[...draft.hand],fsrc:fuse.src,dcur:draft.cur,mode,screenOpen,fightOver,ehp:E.hp,enemy:E.def.id,energy,hand:[...hand],boutT:Math.round(boutT),focusP,aDown,flasks:FL.n,drink:FL.drinkT,pst:P.pst,bstun:Math.round(P.bstun),ehome:!!E.home,ec:E.c,er:E.r,block:P.block,ppost:Math.round(P.post),gbrk:P.gbrk,pc:P.c,draft:draft.open,hp:P.hp,boutHand,boutBonus});

function endFight(){
 const r=fightResult||{won:false};draft.open=false;draftEl.hidden=true;setPause(false);
 const out={skipped:!!fs.skipped,won:r.won,hp:Math.max(0,P.hp),flasks:Math.max(0,Math.min(FL.n,S.flasks+mod('flasks')+(FL.bonus||0))),enemy:E.def.id,enemyName:E.def.name,stats:{parries:fs.parries,damageDealt:fs.dealt,damageTaken:fs.taken,flasksUsed:fs.flasks,cardsPlayed:fs.cards,timeMs:Math.round(gt-fs.t0)}};
 if(window.CardInfo)CardInfo.hide();const cb=fightCb;fightCb=null;if(cb)cb(out);
}
function setScreen(open,input){
 screenOpen=!!open;screenInput=input||null;held.clear();P.block=false;buf.length=0;
 document.body.classList.toggle('in-screen',screenOpen);
 if(window.CardInfo)CardInfo.hide();
 if(screenOpen){setPause(false);draft.open=false;draftEl.hidden=true;focusEl.hidden=true}
}
function startFight(cfg){
 mode=cfg.mode||'run';fightCb=cfg.onEnd||null;M=aggregateMods(cfg.relics);for(const [k,v] of Object.entries(cfg.mods||{})){if(/Mult$/.test(k))M[k]=(M[k]==null?1:M[k])*v;else M[k]=(M[k]||0)+v}setCharSprite(cfg.sprite||S.char||'knight');if(cfg.stance!=null)CHAR.stance=String(cfg.stance);FL.bonus=cfg.flaskBonus||0;FL.carry=cfg.flasksNow==null?null:+cfg.flasksNow;
 const d=enemyDef(cfg.enemy);ensureEnemyImg(d);E.def=d;E.max=Math.round(d.hp*(cfg.enemyHpMult||1));E.dmgMult=cfg.enemyDmgMult||1;
 P.max=cfg.maxHp||200;P.hp=Math.min(P.max,cfg.hp==null?P.max:cfg.hp);
 deckList=(cfg.deck||LAB_DECK).map(Poker.ensure);bgKey=cfg.bg||'boss';braziers=cfg.braziers!==false;
 document.body.dataset.mode=mode;$('#restart').hidden=mode!=='lab';$('#skipwin').hidden=$('#skiplose').hidden=mode==='lab';quitLabel();
 setScreen(false);resetRound();fig.focus({preventScroll:true});banner(d.name);
}
function startLab(){const deck=LAB_DECK.map(Poker.ensure);if(window.DeckView)DeckView.set({deck,relics:[]});startFight({mode:'lab',sprite:S.char,enemy:'revenant',deck,relics:[],bg:'boss',braziers:true})}
requestAnimationFrame(frame);
function snapshot(){return {hp:Math.max(0,P.hp),stats:{parries:fs.parries,damageDealt:fs.dealt,damageTaken:fs.taken,flasksUsed:fs.flasks,cardsPlayed:fs.cards,timeMs:Math.round(gt-fs.t0)}}}
rebuildCtl();
const controls={actions:CTL_ACTIONS.map(([id,label])=>({id,label})),get:dev=>JSON.parse(JSON.stringify(dev?CTL[dev]:CTL)),defaults:dev=>JSON.parse(JSON.stringify(dev?CTL_DEF[dev]:CTL_DEF)),
 bind:bindCtl,reset:resetCtl,capture:startCapture,cancel:cancelCapture,get capturing(){return !!capture},keyName,padName,get padConnected(){return !!getPad()}};
return {controls,screenPause,get paused(){return paused},snapshot,startFight,startLab,setScreen,setBackgrounds,cardDef,iconOf,enemyDef,LAB_DECK,set onQuit(f){onQuit=f},get mode(){return mode},setting:k=>S[k],get energyOn(){return !!S.energyOn},sfx:k=>{try{SFX[k]&&SFX[k]()}catch(e){}},anim:{seq:KSEQ,strike:STRIKE,oldName},get stance(){return kStance()},get charKey(){return CHAR.key},charMeta:k=>(CT().charSprites||{})[k]||null,debug:()=>({P,E,hand,energy,warns,fightOver,draft,FL})};
})();
