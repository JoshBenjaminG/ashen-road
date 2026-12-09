// Validate js/content/cards.js against CONTRACT.md and print the starter balance arithmetic.
// usage: node tools/cards/validate.js
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'..','..');
const ctx={};vm.createContext(ctx);
vm.runInContext('var window=globalThis;'+fs.readFileSync(path.join(ROOT,'js/content/cards.js'),'utf8'),ctx);
const C=ctx.CONTENT;
let fails=0;const ok=(cond,msg)=>{if(!cond){fails++;console.log('FAIL',msg)}};

const CARD_KEYS=new Set(['id','n','cost','dmg','hits','shape','tiles','anim','fx','c','area','text','heal','guard','guardMs','posture','energy','flask','step','vsBroken','exhaust','rarity','unplayable','wild','calm','up']);
const SHAPES=new Set(['ahead1','ahead2','column','row','lob3','lob2','self','tiles']);
const ANIMS=new Set(['slash','thrust','cast']);
const FX=new Set(['slash','wide','thrust','beam','lob','burst','heal','ward']);
const RAR=new Set(['starter','common','uncommon','rare','curse','fusion']);
const MODS=new Set(['maxHp','flasks','flaskHeal','energyStart','energyMax','regenMult','parryWin','postGain','breakMs','boutMs','dmgMult','winHeal','parryEnergy','parryHeal','dodgeCd','dealt','guardStart']);
const REL_RAR=new Set(['common','uncommon','rare','boss']);
const isURI=s=>typeof s==='string'&&s.startsWith('data:image/png;base64,');
const pngSize=s=>{const b=Buffer.from(s.split(',')[1],'base64');return [b.readUInt32BE(16),b.readUInt32BE(20)]};

function checkCard(id,c,tag){
  for(const k in c)ok(CARD_KEYS.has(k),`${tag}: unknown key ${k}`);
  ok(Number.isInteger(c.cost)&&c.cost>=0&&c.cost<=5,`${tag}: cost ${c.cost}`);
  ok(SHAPES.has(c.shape),`${tag}: shape ${c.shape}`);
  ok(ANIMS.has(c.anim),`${tag}: anim ${c.anim}`);
  ok(FX.has(c.fx),`${tag}: fx ${c.fx}`);
  ok(RAR.has(c.rarity),`${tag}: rarity ${c.rarity}`);
  ok(c.shape!=='tiles'||(Array.isArray(c.tiles)&&c.tiles.length&&c.tiles.every(t=>Array.isArray(t)&&t.length===2&&t.every(Number.isInteger))),`${tag}: tiles`);
  ok(c.shape==='tiles'||c.tiles===undefined,`${tag}: tiles without shape:'tiles'`);
  ok(c.guard>=0&&c.guard<=1,`${tag}: guard ${c.guard}`);
  ok(!c.guard||c.guardMs>0,`${tag}: guard without guardMs`);
  ok([-1,0,1].includes(c.step),`${tag}: step ${c.step}`);
  ok(c.dmg>=0&&c.heal>=0&&c.posture>=0&&c.energy>=0&&c.flask>=0&&c.vsBroken>=1&&c.hits>=1,`${tag}: numeric ranges`);
  ok(typeof c.n==='string'&&c.n.length&&c.n.length<=16,`${tag}: name "${c.n}"`);
  ok(typeof c.area==='string'&&c.area.length<=18,`${tag}: area "${c.area}" too long`);
  ok((c.text||'').length<=60,`${tag}: text ${c.text.length} chars`);
  ok(/^#[0-9a-f]{6}$/i.test(c.c),`${tag}: colour ${c.c}`);
  ok(c.rarity==='curse'?true:!c.unplayable,`${tag}: unplayable non-curse`);
  ok(c.rarity!=='curse'||(id.endsWith('+')||c.unplayable),`${tag}: curse must be unplayable`);
  ok(c.dmg>0||c.heal>0||c.guard>0||c.energy>0||c.flask>0||c.step||c.calm||c.unplayable||c.exhaust,`${tag}: card does nothing`);
}
const ids=Object.keys(C.cards);
for(const id of ids){
  const c=C.cards[id];
  ok(c.id===id,`${id}: id field mismatch`);
  checkCard(id,c,id);
  ok(c.up&&typeof c.up==='object'&&Object.keys(c.up).length>0,`${id}: missing up`);
  for(const k in c.up)ok(CARD_KEYS.has(k)&&k!=='up'&&k!=='id',`${id}.up: bad key ${k}`);
  const u=Object.assign({},c,c.up);delete u.up;checkCard(id+'+',u,id+'+');
  ok(isURI(C.cardIcons[id]),`${id}: no icon`);
  if(isURI(C.cardIcons[id])){const [w,h]=pngSize(C.cardIcons[id]);ok(w===22&&h===22,`${id}: icon ${w}x${h}`)}
}
for(const k in C.cardIcons)ok(C.cards[k],`icon for unknown card ${k}`);
const base=['cleave','sweep','lunge','ember_bolt','fire_pot','mend'];
for(const b of base)ok(C.cards[b]&&(C.cards[b].rarity==='starter'||b==='mend'),`base card ${b}`);  // mend moved to uncommon: healing is a premium find
const count=r=>ids.filter(i=>C.cards[i].rarity===r).length;
ok(count('curse')===2,'2 curses');
const resolve=e=>{const up=e.endsWith('+'),id=up?e.slice(0,-1):e;return C.cards[id]?(up?Object.assign({},C.cards[id],C.cards[id].up):C.cards[id]):null};

ok(Array.isArray(C.starters)&&C.starters.length>=1,'at least one starter');
for(const s of C.starters){
  ok(s.id&&s.n&&s.blurb&&/^#[0-9a-f]{6}$/i.test(s.c),`starter ${s.id}: fields`);
  ok(s.blurb.length<=70,`starter ${s.id}: blurb length ${s.blurb.length}`);
  ok(s.deck.length>=8&&s.deck.length<=12,`starter ${s.id}: deck size ${s.deck.length}`);
  for(const e of s.deck)ok(resolve(e)&&resolve(e).rarity!=='curse',`starter ${s.id}: card ${e}`);
  ok(s.relic===null||!!C.relics[s.relic],`starter ${s.id}: relic ${s.relic}`);
}
ok(C.bonusPool.length>=8&&C.bonusPool.length<=10,'bonusPool size');
for(const b of C.bonusPool)ok(C.cards[b]&&!['curse','starter'].includes(C.cards[b].rarity),`bonus ${b}`);
ok(new Set(C.bonusPool).size===C.bonusPool.length,'bonusPool duplicates');

const rel=Object.keys(C.relics),rc=r=>rel.filter(i=>C.relics[i].rarity===r).length;
ok(rel.length===10&&rc('common')===4&&rc('uncommon')===3&&rc('rare')===2&&rc('boss')===1,'relic rarity split 4/3/2/1');
for(const id of rel){
  const r=C.relics[id];
  ok(r.id===id&&r.n&&REL_RAR.has(r.rarity),`relic ${id}: fields`);
  ok(r.text.length<=60,`relic ${id}: text ${r.text.length}`);
  for(const k in r.mods){ok(MODS.has(k),`relic ${id}: mod ${k}`);ok(typeof r.mods[k]==='number',`relic ${id}: mod ${k} not a number`)}
  ok(isURI(C.relicIcons[id]),`relic ${id}: no icon`);
  if(isURI(C.relicIcons[id])){const [w,h]=pngSize(C.relicIcons[id]);ok((w===22&&h===22)||(w===16&&h===16),`relic ${id}: icon ${w}x${h}`)}
}
for(const k in C.relicIcons)ok(C.relics[k],`icon for unknown relic ${k}`);

/* ---------- balance arithmetic ----------
   Hit factor = rough chance a well-played card connects given the enemy wanders cols 3-5 and moves every 0.8-1.7 s.
   ahead1 needs the enemy in col 3 and your row; column only needs col 3; ahead2 reaches cols 3-4; tiles columns
   fix one column but cover rows; row beams only need your row; lobs can be dodged by a move during the 380 ms flight. */
const HIT={ahead1:.65,ahead2:.8,column:.8,row:.95,lob3:.7,lob2:.75,self:0};
const hitOf=c=>{if(c.shape!=='tiles')return HIT[c.shape];const n=c.tiles.length;return n>=9?1:n>=3?.8:.65};
const stepAdj=c=>c.step===1&&c.shape==='ahead1'?.8:hitOf(c);       // stepping in lets ahead1 reach from col 1
console.log('\nstarter          cards energy rawDmg expDmg heal  rawDPE expDPE  cycle(s)  boss600   normal300');
const regen=1.5;
for(const s of C.starters){
  let en=0,raw=0,exp=0,heal=0,refund=0;
  for(const e of s.deck){const c=resolve(e);en+=c.cost;refund+=c.energy;raw+=c.dmg*c.hits;exp+=c.dmg*c.hits*stepAdj(c);heal+=c.heal}
  const net=en-refund;
  const startE=3+((((C.relics[s.relic]||{}).mods)||{}).energyStart||0);
  const cycleS=(net-startE)*regen;                                  // seconds of regen to afford the whole deck once
  const dps=exp/net/regen;                                           // expected damage per second, energy-bound
  const t=hp=>Math.max(0,(hp/(exp/net)-startE))*regen;              // seconds of regen to kill
  console.log(`${s.n.padEnd(16)} ${String(s.deck.length).padStart(5)} ${String(net).padStart(6)} ${String(raw).padStart(6)} ${String(Math.round(exp)).padStart(6)} ${String(heal).padStart(4)}  ${(raw/net).toFixed(1).padStart(6)} ${(exp/net).toFixed(1).padStart(6)}  ${cycleS.toFixed(0).padStart(7)}  ${t(600).toFixed(0).padStart(5)} s   ${t(300).toFixed(0).padStart(5)} s   (${dps.toFixed(1)} dps)`);
}
console.log('survival check: boss hits 20 every ~2.65 s (old lab) = 7.5 dps if every hit lands; 200 HP + 3 flasks x60 = 380 eff. HP -> ~50 s face-tanking, before any parry/dodge/heal.');
console.log('\nper-card: id  cost dmg  hit  exp/energy');
for(const id of ids){const c=C.cards[id];if(!c.dmg)continue;const h=stepAdj(c);console.log(`  ${id.padEnd(14)} ${c.cost} ${String(c.dmg).padStart(4)} ${h.toFixed(2)} ${c.cost?(c.dmg*h/c.cost).toFixed(0):'free'}`)}
console.log(`\n${ids.length} cards (${['starter','common','uncommon','rare','curse'].map(r=>count(r)+' '+r).join(', ')}), ${rel.length} relics, ${C.bonusPool.length} bonus ids`);
console.log(fails?`\n${fails} FAILURE(S)`:'\nALL CHECKS PASSED');
// fusions: every recipe names real, non-fusion parts and a fusion result
{let bad=0;for(const f of (C.fusions||[])){const [a,b,r]=f;if(!C.cards[a]||!C.cards[b]||!C.cards[r]||C.cards[r].rarity!=='fusion'||C.cards[a].rarity==='fusion'||C.cards[b].rarity==='fusion'){bad++;console.log('FAIL fusion',f.join('+'))}}
 for(const id of ids)if(C.cards[id].rarity==='fusion'&&!(C.fusions||[]).some(f=>f[2]===id)){bad++;console.log('FAIL fusion card with no recipe',id)}
 console.log(bad?`${bad} FUSION FAILURE(S)`:`fusions ok (${(C.fusions||[]).length} recipes)`);if(bad)process.exitCode=1}
process.exit(fails||process.exitCode?1:0);
