// The ground of yards, lots and parks as it is stored in public/world/sheets/<sheet>/yard.bin (written by tools/bake/yards.mjs): a map of looks, 0.65 m a spot, a coarse picture of how light the bigger surfaces are, and what stands or is painted there: fences, rows of stalls, courts.
// Plain numbers in, plain numbers out: the page, its helpers and the bake read the same file.
export const W = 1600, H = 2032; // spots of a sheet
export const LAYERS = 20; // sheets that can be on the graphics card at once
export const SOFT = 170; // looks from here on grow or crumble: their edges are ragged. Below, somebody has laid them.
export const TONE = 48; // steps of the coarse picture that double the brightness; 128 = as the look says
export const STONE = { names: ['concrete', 'granite', 'brick', 'cobble', 'slate', 'tile', 'asphalt', 'gravel', 'sand', 'soil', 'mulch', 'lawn', 'wood', 'rubber'], soft: ['gravel', 'sand', 'soil', 'mulch', 'lawn'] };
export const FINE = 40, TURN = 65536 / (2 * Math.PI); // places are stored in steps of 1/40 m from the sheet's corner, directions in 65536 steps around
// Fences: fa = four numbers (from x, z, to x, z), fk = four bytes (kind, height in 2 cm, tone, 0).
export const FENCE = { BOARDS: 0, LATTICE: 1, GATE: 2, WALL: 3, CURB: 4, MESH: 5, BARS: 6 };
// Stalls: sa = three numbers (corner x, z, direction), sk = four bytes (how many, width in 2 cm, depth in 4 cm, wear).
// Courts: ca = five numbers (middle x, z, direction, length, width), ck = the sport.
export const COURT = { TENNIS: 0, PICKLEBALL: 1, BASKETBALL: 2, HALF: 3, VOLLEYBALL: 4, SOCCER: 5, FOUR_SQUARE: 6 };
