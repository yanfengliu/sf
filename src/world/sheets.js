// The city as a street map in sheets: columns A to O from west to east, rows 1 to 12 from north to south, each 1040 m wide and 1320 m high. J3 is Lombard and Hyde.
// A sheet is the unit of work: its files lie in public/world/sheets/<name>/, and each one belongs to exactly one region (regions/<region>/region.js).
export const GRID = { x0: -9780, z0: -3540, w: 1040, h: 1320, cols: 15, rows: 12 }, HOME = 'J3';
const LETTERS = 'ABCDEFGHIJKLMNO';
// name of the sheet a place lies on, null outside the map
export const sheetAt = (x, z) => { const i = Math.floor((x - GRID.x0) / GRID.w), j = Math.floor((z - GRID.z0) / GRID.h); return i < 0 || j < 0 || i >= GRID.cols || j >= GRID.rows ? null : LETTERS[i] + (j + 1); };
// [west, north, east, south] in metres
export const boxOf = name => { const i = LETTERS.indexOf(name[0]), j = +name.slice(1) - 1, x = GRID.x0 + i * GRID.w, z = GRID.z0 + j * GRID.h; return [x, z, x + GRID.w, z + GRID.h]; };
// sheets that come nearer than r metres to a place, nearest first
export function sheetsNear(x, z, r) { const out = []; for (let j = 0; j < GRID.rows; j++) for (let i = 0; i < GRID.cols; i++) { const n = LETTERS[i] + (j + 1), b = boxOf(n), d = Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - z, 0, z - b[3])); if (d <= r) out.push([d, n]); } return out.sort((a, b) => a[0] - b[0]).map(q => q[1]); }
