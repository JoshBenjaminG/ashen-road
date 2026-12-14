export const MINIGAMES = [
  { id: 'archer', n: 'Archer Defense', enemy: 'mini_archer', lane: true, ammo: 'miniArcherAmmo', noAttack: true,
    text: 'One lane, Kit against an archer. Arrows come at your panel or down the whole lane, one after another. Outlast the quiver.',
    rule: 'Survive until the archer runs out of arrows. No cards, no kick.' },
  { id: 'cannons', n: "Crossing No-Man's Land", enemy: 'mini_cannons', ammo: 'miniCannonAmmo', noAttack: true, cannons: true,
    text: 'A line of cannons fires on the whole arena, faster than any soldier, shots landing over each other.',
    rule: 'Survive until the cannons run dry. No cards, no kick.' },
  { id: 'protector', n: 'Protector', enemy: null, pup: true, noAttack: true,
    text: 'A pup turns up in your front column. An enemy fights as usual, and some of its blows go for the pup. Every so often the pup runs back a column.',
    rule: 'Get the pup off the back of the arena. Stand on it to take the hit for it. No cards, no kick.' },
];
