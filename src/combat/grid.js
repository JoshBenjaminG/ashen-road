export const COLS = 6, ROWS = 3, PLAYER_COLS = [0, 2], ENEMY_COLS = [3, 5];
export const TILE = .96, TILE_D = .96;
export const VIEW = { flip: false };
export const boardX = c => (c - (COLS - 1) / 2) * TILE;
export const tileX = c => (VIEW.flip ? -1 : 1) * boardX(c);
export const fwd = () => (VIEW.flip ? -1 : 1);
export const tileZ = r => (r - (ROWS - 1) / 2) * TILE_D;
export const onBoard = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
export const side = c => (c <= PLAYER_COLS[1] ? 'player' : 'enemy');
