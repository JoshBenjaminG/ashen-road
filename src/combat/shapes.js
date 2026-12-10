/* The tiles a card covers, from the player's tile. Shared by the fight and the card info demo. */
export function cardTiles(c, pc, pr) {
  const t = [];
  switch (c.shape) {
    case 'ahead1': t.push([pc + 1, pr]); break;
    case 'ahead2': t.push([pc + 1, pr], [pc + 2, pr]); break;
    case 'column': t.push([pc + 1, 0], [pc + 1, 1], [pc + 1, 2]); break;
    case 'row': case 'wave': case 'dash': case 'crack': for (let k = pc + 1; k < 6; k++) t.push([k, pr]); break;   // along her row
    case 'back': t.push([5, 0], [5, 1], [5, 2]); break;                       // the enemy's back column, wherever she stands
    case 'lob3': t.push([pc + 3, pr]); break;
    case 'lob2': t.push([pc + 2, pr]); break;
    case 'self': break;
    default: for (const [dc, dr] of c.tiles || []) t.push([pc + dc, pr + dr]);
  }
  return t.filter(([x, y]) => x >= 0 && x < 6 && y >= 0 && y < 3);
}
