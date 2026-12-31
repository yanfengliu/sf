// What the light of the small sources (lamps.small.js) and the helper that collects them (../world/things/night/small.job.js) have to agree on: how one of them is put into four whole numbers.
import { GRID } from './lamps.table.js';
// How a source shares out its light. PANE a wall that shines, brightest straight ahead; BOX a lit box that stands out from the wall; ALL a bulb, a tube, a lantern: to all sides; BLADE a box that stands across the wall and shines along it, both ways; WALL a lamp at a wall; DOWN a lamp in a shade; AWNING cloth over a frame with tubes in it, dark on top: ahead into the street and down on the pavement, next to nothing up along the wall.
export const PANE = 0, BOX = 1, ALL = 2, BLADE = 3, WALL = 4, DOWN = 5, AWNING = 6;
// What each of them sends out in all directions together, in lumens for one candela.
export const LUMENS = [3.14, 3.93, 12.57, 7.04, 5.61, 3.77, 4.71];
// When it burns. SHOP while the shop is open, and one in two leaves a little on (../world/buildings/lights.js); SIGN from dusk to dawn; PORCH from its own moment of dusk until somebody goes to bed; CELL from dusk to dawn by a light cell.
export const SHOP = 0, SIGN = 1, PORCH = 2, CELL = 3;
// Candelas that a metre of show window sends out into the street, and a square metre of a lit box. The shader of the houses draws the face of a box with 150 candelas per square metre: in a picture set for the street it is burnt out even so. A box in life has 300 and more, and its pool on the pavement tells, so that is what counts here.
export const PER_METRE = 100, BOXED = 330;
export const SMALL_REACH = 26, SPAN = GRID.cell * GRID.n, UP = -40; // the farthest a small source lights; width of the map; the lowest height
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Below this many lux nobody sees the light of one of them: it ends there.
const FAINT = 0.45;
// facing: the angle of its direction in plan (x east, z south). cd: candelas in red, green and blue. half: half its length along the wall in metres, for windows and signs. size: its radius, which softens the light close to it. drop: how far down it reaches; a lamp on a roof does not light the rooms below. -> null if it lies outside the map or is too weak
export function pack(x, y, z, facing, { lobe = 0, when = 0, seed = 0, cd, half = 0, size = 0.1, drop = 10 }) {
  const X = Math.round((x - GRID.x0) / SPAN * 2 ** 20), Z = Math.round((z - GRID.z0) / SPAN * 2 ** 20), Y = Math.round((y - UP) * 100), top = Math.max(...cd); if (!(X >= 0 && X < 2 ** 20 && Z >= 0 && Z < 2 ** 20 && Y >= 0 && Y < 65536 && top > 1)) return null;
  const e = clamp(Math.ceil(Math.log2(top)) + 8, 0, 31), k = 256 / 2 ** (e - 8), q = v => clamp(Math.round(v * k), 0, 255), reach = clamp(Math.sqrt(top / FAINT) * (lobe === ALL ? 0.9 : 1), 3, SMALL_REACH - half), dir = Math.round(facing / (2 * Math.PI) * 256) & 255;
  return [(X * 4096 + (Z >>> 8)) >>> 0, ((Z & 255) * 2 ** 24 + Y * 256 + dir) >>> 0, (q(cd[0]) | q(cd[1]) << 8 | q(cd[2]) << 16 | e << 24 | lobe << 29) >>> 0, (clamp(Math.round(half / 0.05), 0, 127) | (seed & 255) << 7 | when << 15 | clamp(Math.round((size - 0.04) / 0.06), 0, 15) << 18 | (clamp(Math.round(reach), 1, 32) - 1) << 22 | clamp(Math.round(drop / 0.5), 0, 31) << 27) >>> 0];
}
export function unpack(S, i) { const [a, b, c, d] = S.subarray(i * 4, i * 4 + 4), k = 2 ** ((c >>> 24 & 31) - 8) / 256; return { x: (a >>> 12) * SPAN / 2 ** 20 + GRID.x0, z: ((a & 4095) << 8 | b >>> 24) * SPAN / 2 ** 20 + GRID.z0, y: (b >>> 8 & 65535) / 100 + UP, facing: (b & 255) / 256 * 2 * Math.PI, cd: [c & 255, c >>> 8 & 255, c >>> 16 & 255].map(v => v * k), lobe: c >>> 29, half: (d & 127) * 0.05, seed: d >>> 7 & 255, when: d >>> 15 & 7, size: (d >>> 18 & 15) * 0.06 + 0.04, reach: (d >>> 22 & 31) + 1, drop: (d >>> 27) * 0.5 }; }
