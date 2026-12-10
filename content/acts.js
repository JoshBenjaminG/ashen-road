/* The run's acts, in order: each is a new road (map) on its own stage, ending at its boss.
   stage: a key of STAGES in src/stage/stage.js. boss: an enemy id (content/enemies.js). bossHp: the boss's HP
   multiplier on top of the act's (for an elite standing in as a boss). Enemies get stronger each act by the Tuning
   rack's actHpStep and actDmgStep; Tuning → Acts → acts sets how many acts a run has. */
export const ACTS = [
  { id: 'neon', name: 'Neon city', stage: 'neon', boss: 'captain', bossHp: 1.4 },
  { id: 'japan', name: 'Feudal Japan', stage: 'japan', boss: 'revenant' },
  { id: 'castle', name: 'Castle', stage: 'castle', boss: 'revenant' },
];
