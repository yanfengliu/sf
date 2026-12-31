// Where the things of Pioneer Park stand, in the plan of the hill (plan.js): a to the tower's east side, b to its entrance. Numbers only, the catalogue of famous places reads them too.
import { world } from './plan.js';
// Benches: middle of the seat's rear edge, which way one looks from them (degrees from north to the east).
export const BENCHES = [{ id: 'coffee', at: [-5.35, -15.12], face: 75 }, { id: 'west', at: [-14.56, -15.95], face: 62 }, { id: 'north', at: [7.3, 12.8], face: 345 }];
export const BINS = [[-6.5, -13.22], [7.45, -15.66], [-14.78, -13.62]], LAMPS = [[-8.15, -15.75]], BOARD = { at: [-7.1, -17.7], face: 88 };
// Tall shrubs in the corners of the gallery, lower ones on the slope before the parapet: place, radius, height. They leave the ramp and the steps of the deck free.
export const SHRUBS = [[7.7, -10.3, 1.4, 3.7], [-7.8, -10.1, 1.1, 3.5], [12.75, -8.9, 1.9, 3.6], [7.1, 11.0, 1.35, 3.4], [-7.1, 11.0, 1.45, 3.5], [13.5, -13.1, 1.3, 2.2], [13.95, -16.4, 1.1, 1.7]];
export const GUM = [16.2, -23.5]; // the eucalyptus over the east path, whose leaves and bark lie about
// Two seats on a bench: [a, b] of a sitter's hips, 17 cm before the back; the wood is 0.455 m above the ground there.
export const seats = q => [-0.42, 0.42].map(s => { const t = (q.face - 75.14) * Math.PI / 180; return [q.at[0] + 0.17 * Math.cos(t) + s * Math.sin(t), q.at[1] - 0.17 * Math.sin(t) + s * Math.cos(t)]; });
// For the catalogue: the ball round all of it, the outline a click draws, and what nobody walks through.
const box = ([a, b], w, d, face) => { const t = (face - 75.14) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [[-w, d[0]], [w, d[0]], [w, d[1]], [-w, d[1]]].map(([x, z]) => world(a + z * c + x * s, b - z * s + x * c)); }, disc = ([a, b], r) => [0, 1, 2, 3, 4, 5].map(i => world(a + r * Math.cos(i * Math.PI / 3), b + r * Math.sin(i * Math.PI / 3)));
export const PARK = { at: world(-0.5, -9), ground: 88, r: 28.2, top: 6.7, ring: [[-15.3, -13.4], [-11.4, -24.1], [-7.8, -28.1], [0, -31.4], [7.3, -34.7], [13.3, -30], [13.3, -23.5], [10.4, -15.6], [10, -13.4], [-7.3, -13.4]].map(p => world(...p)),
  walls: [...BENCHES.map(q => box(q.at, 0.93, [-0.18, 0.46], q.face)), ...BINS.map(p => disc(p, 0.34)), ...LAMPS.map(p => disc(p, 0.2)), box(BOARD.at, 0.68, [-0.1, 0.12], BOARD.face), ...SHRUBS.map(([a, b, r]) => disc([a, b], r * 0.8))] };
