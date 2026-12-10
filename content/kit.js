/* Kit, the Stray: the one player character. Attributes are 10-neutral; attrMods turns them into fight mods. */
export const KIT = {
  id: 'kit', n: 'Kit', title: 'the Stray', starter: 'brawler', maxHp: 200, flasks: 3,
  attrs: { vig: 10, res: 9, mig: 14, kin: 8, gra: 13, dev: 10 },
  perk: { n: 'Light Feet', text: 'Your dodge is ready again 150 ms sooner.', mods: { dodgeCd: -150 } },
};

export const STARTER = { id: 'brawler', n: 'Brawler', relic: 'ember_locket', blurb: 'Quick feet, hard kicks. Close the gap and keep moving.',
  // each entry is 'card:code': the starter deck's codes are fixed (four cards go together on A, three on B, a wild Pommel)
  deck: ['cleave:a', 'cleave:a', 'cleave:b', 'pommel:a', 'pommel:*', 'closing_step:b', 'closing_step:f', 'lunge:a', 'sweep:b', 'sweep:c'] };

/* the sandbox's deck: the Brawler plus a few cards that show the other shapes (beam, lob, guard, heal); entries 'card' or 'card:code' */
export const TRIAL_DECK = [...STARTER.deck, 'ember_bolt', 'ember_bolt', 'fire_pot', 'brace', 'riposte', 'mend', 'steady_breath',
  'cannon', 'gatling', 'grenade', 'sonic_wave', 'wood_strike', 'dash', 'panel_steal', 'crack',
  'pot_of_deerg', 'swordsman', 'disgraceful_charity', 'self_destruct', 'reversal_cannon', 'goblin_mode',
  'pinwheel', 'bull_market', 'neuter', 'silencer'];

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
