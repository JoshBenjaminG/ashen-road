/* The board: 6 columns by 3 rows. The player owns columns 0-2, the enemy 3-5. Row 0 is the far row, row 2 the near.
   World units: tiles sit TILE apart (a little under 1), the board is centred on the origin, x runs left to right, z toward the camera. */
export const COLS = 6, ROWS = 3, PLAYER_COLS = [0, 2], ENEMY_COLS = [3, 5];
export const TILE = .96, TILE_D = .96;                // a tile's spacing (the slabs are .93 across: a .03 gap)
export const tileX = c => (c - (COLS - 1) / 2) * TILE;
export const tileZ = r => (r - (ROWS - 1) / 2) * TILE_D;
export const onBoard = (c, r) => c >= 0 && c < COLS && r >= 0 && r < ROWS;
export const side = c => (c <= PLAYER_COLS[1] ? 'player' : 'enemy');
