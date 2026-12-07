window.CONTENT=window.CONTENT||{};
/* One character per starter deck (keyed by starter id). Hand-written content.
   sprite: 'knight' is the original Vanguard sheet; others come from CONTENT.charSprites (tools/sprites/render_chars.py).
   perk.mods uses the relic mod keys (see CONTRACT.md), plus blockPostMult (scales the posture a guarded hit costs). */
CONTENT.characters={
 vanguard:{id:'edric', n:'Edric', title:'the Oathsworn', sprite:'knight', maxHp:220, flasks:3,
  perk:{n:'Iron Will', text:'Guarded hits fill your posture 25% slower.', mods:{blockPostMult:.75}}},
 pyre:    {id:'maren', n:'Maren', title:'the Cinder Adept', sprite:'pyre', maxHp:170, flasks:3,
  perk:{n:'Kindled', text:'Energy regenerates 12% faster.', mods:{regenMult:.88}}},
 warden:  {id:'tobin', n:'Tobin', title:'the Gatewarden', sprite:'warden', maxHp:200, flasks:4,
  perk:{n:'Bulwark', text:'Your deflect window is 40 ms longer.', mods:{parryWin:40}}}
};
