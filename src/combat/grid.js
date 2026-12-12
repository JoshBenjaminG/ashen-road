export const COLS = 6, ROWS = 3, PLAYER_COLS = [0, 2], ENEMY_COLS = [3, 5];
export const TILE = .96, TILE_D = .96;
export const tileX = c => (c - (COLS - 1) / 2) * TILE;
export const tileZ = r => (r - (ROWS - 1) / 2) * TILE_D;
export const onBoard = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
export const side = c => (c <= PLAYER_COLS[1] ? 'player' : 'enemy');
export const MAP = { c0: -1, c1: 7, r0: -1, r1: 2 };
export const mapTile = n => (n ? { c: n.row - 2, r: n.type === 'oath' || n.type === 'boss' ? (MAP.r0 + MAP.r1) / 2 : n.lane - 1 } : { c: MAP.c0 - 1, r: (MAP.r0 + MAP.r1) / 2 });
