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

export const PT_KITS = [
  { id: 'range', n: 'Range', cards: ['pt_gatling', 'pt_strength', 'pt_train_arrow', 'pt_yo_yo', 'pt_spreader', 'pt_double_tap'], q: 'Does Kit back away for Train Arrow even when a sword is ready?' },
  { id: 'front', n: 'Front line', cards: ['pt_panel_steal', 'pt_close_quarters', 'pt_hammer', 'pt_step_sword', 'pt_finisher', 'pt_riposte'], q: 'Can a measured deflect and a forward step turn into a break punish?' },
  { id: 'impact', n: 'Impact', cards: ['pt_air_shot', 'pt_rock_cube', 'pt_wood_strike', 'pt_wind_racket', 'pt_checkmate', 'pt_sidestep'], q: 'Can the player use enemy movement to land an attack that would have missed?' },
  { id: 'furnace', n: 'Furnace', cards: ['pt_grass_seed', 'pt_fire_pot', 'pt_black_bomb', 'pt_fire_blade', 'pt_seek', 'pt_echo'], q: 'Will the player use a modest fire attack now or hold it as a detonator?' },
  { id: 'broken', n: 'Broken ground', cards: ['pt_crack', 'pt_summon_black', 'pt_sonic_wave', 'pt_air_hockey', 'pt_headbutt', 'pt_battle_trance'], q: 'Does opening a hole help the phantom while getting in the way of another attack?' },
  { id: 'fortress', n: 'Fortress', cards: ['pt_juggernaut', 'pt_backflip', 'pt_heavy_guard', 'pt_shield_bash', 'pt_second_wind', 'pt_burning_pact'], q: 'Does the player spend Block on damage before a dangerous pattern?' },
  { id: 'ashes', n: 'Ashes', cards: ['pt_funeral_rites', 'pt_sacrifice', 'pt_ashen_blade', 'pt_everything_burns', 'pt_blood_offering', 'pt_regret'], q: 'Is the player willing to shrink the deck before a long fight?' },
];
export const PT_BASIC = ['pt_air_shot', 'pt_gatling', 'pt_heavy_guard', 'pt_sonic_wave', 'pt_fire_pot', 'pt_sidestep', 'pt_hammer'];
export const PT_FIRE = ['pt_fire_blade', 'pt_fire_pot'];
export const PT_NEEDS_FIRE = ['pt_grass_seed', 'pt_black_bomb'];
export const PT_MULTI = ['pt_spreader'];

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
