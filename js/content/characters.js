window.CONTENT=window.CONTENT||{};
/* One character per starter deck (keyed by starter id). Hand-written content.
   stance: the stance prefix her sheet's frames use ('2').
   sprite: a key in CONTENT.charSprites. Rin's sheet is cut from drawn art by tools/sprites/rin_sheet.py; portrait is the
   drawn image the character select shows; portraitArt marks a painted illustration (shown smooth, not pixelated) and
   portraitFace is where the thumbnail centres (CSS object-position). Juno's sheet and portrait come from
   tools/sprites/juno_sheet.py, Kit's from tools/sprites/kit_sheet.py (she has no portrait, so the
   select shows her sprite). (The knight sheet, ASSET.knight, is still used by the Testing Grounds.)
   perk.mods uses the relic mod keys (see CONTRACT.md), plus blockPostMult (scales the posture a guarded hit costs). */
CONTENT.characters={
 vanguard:{id:'rin', n:'Rin', title:'the Timebound', sprite:'rin', stance:'2', portrait:'assets/portrait_rin.png', maxHp:220, flasks:3,
  attrs:{vig:12,res:12,mig:12,kin:8,gra:10,dev:10},
  perk:{n:'Iron Will', text:'Guarded hits fill your posture 25% slower.', mods:{blockPostMult:.75}}},
 duelist: {id:'juno', n:'Juno', title:'the Unbowed', sprite:'juno', stance:'2', portrait:'assets/portrait_juno.png',
  portraitArt:true, portraitFace:'40% 12%', maxHp:200, flasks:4,
  attrs:{vig:10,res:14,mig:10,kin:8,gra:13,dev:10},
  perk:{n:'Quick Eye', text:'Your deflect window is 40 ms longer.', mods:{parryWin:40}}},
 brawler: {id:'kit', n:'Kit', title:'the Stray', sprite:'kit', stance:'2', maxHp:200, flasks:3,
  attrs:{vig:10,res:9,mig:14,kin:8,gra:13,dev:10},
  perk:{n:'Light Feet', text:'Your dodge is ready again 150 ms sooner.', mods:{dodgeCd:-150}}}
};

/* Attributes. 10 is neutral; each point above or below moves the stat. maxHp is 100 + 10 x Vigor (the characters'
   maxHp above match their Vigor). Points come from levelling up after each floor and are spent at a campfire. */
CONTENT.attributes=[
 {id:'vig', n:'Vigor',    what:'Max HP',                     per:'+10 max HP'},
 {id:'res', n:'Resolve',  what:'Posture from guarded hits',  per:'Guarded hits build 4% less posture'},
 {id:'mig', n:'Might',    what:'Slash and thrust damage',    per:'+4% slash and thrust damage'},
 {id:'kin', n:'Kindling', what:'Cast damage',                per:'+5% cast damage'},
 {id:'gra', n:'Grace',    what:'Deflect window',             per:'+6 ms deflect window'},
 {id:'dev', n:'Devotion', what:'Flask heal',                 per:'Flasks heal 5 more'}
];
/* what a set of attributes does in a fight, as relic-style mods (Mult keys multiply, the rest add) */
CONTENT.attrMods=a=>{
 const d=k=>(a&&a[k]!=null?a[k]:10)-10;
 return {meleeMult:1+.04*d('mig'),castMult:1+.05*d('kin'),parryWin:6*d('gra'),flaskHeal:5*d('dev'),blockPostMult:Math.max(.4,1-.04*d('res'))};
};
/* the value shown for each attribute on the level-up screen (maxHp comes from the run) */
CONTENT.attrShow=(id,a,run)=>{
 const v=a[id],d=v-10,pct=x=>Math.round(x*100)+'%',sg=x=>(x>=0?'+':'')+x;
 switch(id){
  case 'vig':return String(run&&run.maxHpFor?run.maxHpFor(v):100+10*v);
  case 'res':return pct(Math.max(.4,1-.04*d));
  case 'mig':return pct(1+.04*d);
  case 'kin':return pct(1+.05*d);
  case 'gra':return sg(6*d)+' ms';
  case 'dev':return sg(5*d)+' HP';
 }
 return String(v);
};
