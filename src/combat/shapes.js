export function cardTiles(c, pc, pr) {
  const t = [];
  switch (c.shape) {
    case 'ahead1': t.push([pc + 1, pr]); break;
    case 'ahead2': t.push([pc + 1, pr], [pc + 2, pr]); break;
    case 'column': t.push([pc + 1, 0], [pc + 1, 1], [pc + 1, 2]); break;
    case 'row': case 'wave': case 'dash': case 'crack': for (let k = pc + 1; k < 6; k++) t.push([k, pr]); break;
    case 'back': t.push([5, 0], [5, 1], [5, 2]); break;
    case 'lob3': t.push([pc + 3, pr]); break;
    case 'lob2': t.push([pc + 2, pr]); break;
    case 'self': break;
    default: for (const [dc, dr] of c.tiles || []) t.push([pc + dc, pr + dr]);
  }
  return t.filter(([x, y]) => x >= 0 && x < 6 && y >= 0 && y < 3);
}
