export const KIT = {
  id: 'kit', n: 'Kit', title: 'the Stray', starter: 'brawler', maxHp: 200, flasks: 3,
  attrs: { vig: 10, res: 9, mig: 14, kin: 8, gra: 13, dev: 10 },
  perk: { n: 'Light Feet', text: 'Your dodge is ready again 150 ms sooner.', mods: { dodgeCd: -150 } },
};

export const STARTER = { id: 'brawler', n: 'Brawler', relic: 'ember_locket', blurb: 'Quick feet, hard kicks. Close the gap and keep moving.',
  deck: ['cleave:a', 'cleave:a', 'cleave:b', 'pommel:a', 'pommel:*', 'closing_step:b', 'closing_step:f', 'lunge:a', 'sweep:b', 'sweep:c'] };

export const TRIAL_DECK = [...STARTER.deck, 'ember_bolt', 'ember_bolt', 'fire_pot', 'brace', 'riposte', 'mend', 'steady_breath',
  'cannon', 'gatling', 'grenade', 'sonic_wave', 'wood_strike', 'dash', 'panel_steal', 'crack',
  'pot_of_deerg', 'swordsman', 'disgraceful_charity', 'self_destruct', 'reversal_cannon', 'goblin_mode',
  'pinwheel', 'bull_market', 'neuter', 'silencer'];

export const PT_STARTER = { id: 'playtest02', n: 'Playtest 02', blurb: 'Move to aim, close distance, cover a column, predict a landing, block damage and improve a draft.',
  deck: ['pt_cannon', 'pt_cannon', 'pt_long_sword', 'pt_long_sword', 'pt_wide_sword', 'pt_grenade', 'pt_brace', 'pt_brace', 'pt_quick_study', 'pt_quick_study'] };

export const ATTRIBUTES = [
  { id: 'vig', n: 'Vigor', what: 'Max HP', per: '+10 max HP' },
  { id: 'res', n: 'Resolve', what: 'Posture from guarded hits', per: 'Guarded hits build 4% less posture' },
  { id: 'mig', n: 'Might', what: 'Slash and thrust damage', per: '+4% slash and thrust damage' },
  { id: 'kin', n: 'Kindling', what: 'Cast damage', per: '+5% cast damage' },
  { id: 'gra', n: 'Grace', what: 'Deflect window', per: '+6 ms deflect window' },
  { id: 'dev', n: 'Devotion', what: 'Flask heal', per: 'Flasks heal 5 more' },
];

export function attrMods(a) {
  const d = k => (a && a[k] != null ? a[k] : 10) - 10;
  return { meleeMult: 1 + .04 * d('mig'), castMult: 1 + .05 * d('kin'), parryWin: 6 * d('gra'), flaskHeal: 5 * d('dev'),
    blockPostMult: Math.max(.4, 1 - .04 * d('res')) };
}
