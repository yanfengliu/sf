// Where the things of Pioneer Park stand, in the plan of the hill (plan.js): a to the tower's east side, b to its entrance. Numbers only, the catalogue of famous places reads them too.
import { LOWER, PARK as LOT, UPPER, arc, world } from './plan.js';
// Benches: middle of the seat's rear edge, which way one looks from them (degrees from north to the east).
export const BENCHES = [{ id: 'coffee', at: [-5.35, -15.12], face: 75 }, { id: 'west', at: [-14.56, -15.95], face: 62 }];
export const BINS = [[-6.5, -13.22], [7.45, -15.66], [-14.78, -13.62]], LAMPS = [[-8.15, -15.75]], BOARD = { at: [-7.1, -17.7], face: 88 };
// Tall shrubs in the southern corners of the gallery, lower ones on the slope before the parapet: place, radius, height. They leave the ramp and the steps of the deck free.
export const SHRUBS = [[7.7, -10.3, 1.4, 3.7], [-7.8, -10.1, 1.1, 3.5], [12.75, -8.9, 1.9, 3.6], [13.5, -13.1, 1.3, 2.2], [13.95, -16.4, 1.1, 1.7]], CORNER = [1.72, 1.36]; // CORNER: how far the round beds of the first two reach, to the outside of their curb
export const GUM = [16.2, -23.5]; // the eucalyptus over the east path, whose leaves and bark lie about
// Two seats on a bench: [a, b] of a sitter's hips, 17 cm before the back; the wood is 0.455 m above the ground there.
export const seats = q => [-0.42, 0.42].map(s => { const t = (q.face - 75.14) * Math.PI / 180; return [q.at[0] + 0.17 * Math.cos(t) + s * Math.sin(t), q.at[1] - 0.17 * Math.sin(t) + s * Math.cos(t)]; });
// For the catalogue: the ball round all of it, the outline a click draws, and what nobody walks through.
const box = ([a, b], w, d, face) => { const t = (face - 75.14) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [[-w, d[0]], [w, d[0]], [w, d[1]], [-w, d[1]]].map(([x, z]) => world(a + z * c + x * s, b - z * s + x * c)); }, disc = ([a, b], r) => [0, 1, 2, 3, 4, 5].map(i => world(a + r * Math.cos(i * Math.PI / 3), b + r * Math.sin(i * Math.PI / 3)));
export const EDGE = 28.2; // so far out from the middle of the park things are laid, measured on the ground
export const PARK = { at: world(-0.5, -9), ground: 88, r: EDGE + 1.2, top: 6.7, ring: [[-15.3, -13.4], [-11.4, -24.1], [-7.8, -28.1], [0, -31.4], [7.3, -34.7], [13.3, -30], [13.3, -23.5], [10.4, -15.6], [10, -13.4], [-7.3, -13.4]].map(p => world(...p)),
  walls: [...BENCHES.map(q => box(q.at, 0.93, [-0.18, 0.46], q.face)), ...BINS.map(p => disc(p, 0.34)), ...LAMPS.map(p => disc(p, 0.2)), box(BOARD.at, 0.68, [-0.1, 0.12], BOARD.face), ...SHRUBS.map(([a, b, r], i) => disc([a, b], CORNER[i] ?? r * 0.8))],
  wallTops: [92.0, 90.0, 92.1, 92.0, 90.05, 94.4, 92.85, ...[91.16, 91.15, 90.58, 90.39, 90.93].map((y, i) => y + SHRUBS[i][3])] }; // where each of them ends, metres above the sea: whoever flies over a bench is not to be pushed aside

// ---- the car park and the stairs up to the door (round.js)
// Coin telescopes on the low wall: [degrees round the middle of the car park from the east side towards the entrance, which way they look]. at: their foot on the wall, y: its top; who looks through one stands at `stand`, his back to the island.
export const SCOPES = [[30.5, 47], [38.9, 33], [90.5, 340], [102, 328], [138.8, 298], [168.2, 268], [175.1, 255]].map(([t, face]) => { const east = t < 95, r = east ? 21.2 : 21.4, on = r => arc(...LOT.at, r, t, t, 1)[0]; return { at: on(r), y: east ? 87.4 : 87.34, face, stand: on(r - 0.62) }; });
export const TALL = [[-7.55, 11.75, 2.35, 6.1], [7.35, 11.25, 2.15, 6.4]]; // behind the walls beside the front door, higher than the roof of the gallery: a, b, radius, height
export const SIGN = { at: [-9.9, 38.1], face: 345 }; // blue, for the bay of the disabled
// The island: bushes with pincushion flowers [a, b, radius, height], agaves [a, b, how far their leaves reach, colour: 0 blue, 1 green]
export const PINS = [[-1.6, 52.3, 0.62, 0.72], [-0.45, 51.75, 0.6, 0.72], [0.65, 51.45, 0.52, 0.62], [1.6, 52.05, 0.5, 0.55], [2.95, 52.5, 0.62, 0.62], [3.6, 53.35, 0.42, 0.48], [3.3, 56.7, 0.6, 0.72], [2.5, 57.45, 0.5, 0.56], [1.3, 58.1, 0.6, 0.62], [0.35, 58.45, 0.42, 0.45], [-1.4, 57.35, 0.66, 0.82], [-2.45, 56.6, 0.58, 0.72], [-3.25, 55.55, 0.46, 0.42], [-2.95, 53.45, 0.46, 0.42]];
export const AGAVES = [[-3.45, 54.5, 0.62, 0], [-2.5, 52.55, 0.70, 0], [0.5, 52.75, 0.60, 0], [2.3, 53.45, 0.72, 0], [3.6, 55.3, 0.66, 0], [1.75, 56.75, 0.60, 0], [-0.4, 57.6, 0.66, 0], [-2.1, 55.4, 0.56, 1], [-0.95, 51.0, 0.48, 1], [1.15, 50.95, 0.52, 1], [2.3, 51.45, 0.5, 1], [4.0, 54.35, 0.46, 1], [2.95, 57.75, 0.45, 1], [-1.15, 58.45, 0.46, 1], [-3.35, 56.75, 0.42, 1]];
export const POSTS = [UPPER, LOWER].flatMap(f => [[0, f.foot[1] - 0.12], [0, f.head[1] + 0.35]]); // feet of the handrail in the middle of both broad flights
const disc4 = ([a, b], r) => [[a - r, b - r], [a + r, b - r], [a + r, b + r], [a - r, b + r]].map(p => world(...p)), slim = f => [[-0.27, f.head[1] - 0.7], [0.27, f.head[1] - 0.7], [0.27, f.foot[1] + 0.35], [-0.27, f.foot[1] + 0.35]].map(p => world(...p));
export const ROUND = { at: world(0, 46), ground: 86.8, r: 38, top: 9, ring: arc(...LOT.at, 21.9, 0, 350, 35).map(p => world(...p)), walls: [disc4(SIGN.at, 0.09), ...SCOPES.map(q => disc4(q.at, 0.16)), slim(UPPER), slim(LOWER), ...TALL.map(([a, b, r]) => disc([a, b], r * 0.8))], wallTops: [90.93, ...SCOPES.map(q => q.y + 1.28), UPPER.y[1] + 0.95, LOWER.y[1] + 0.95, ...TALL.map(q => 91.12 + q[3])] };
