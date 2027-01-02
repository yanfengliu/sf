import { TURN, spot } from './concourse.plan.js';

// Where the Spreckels Temple of Music stands: light, for the list of landmarks and for the ground. The building: temple.js, its steps: temple.ground.js.
export const MIDDLE = [-128.7, 1.26], LEAN = 0.0077, AT = spot(...MIDDLE), ROT = TURN + Math.PI / 2 + LEAN; // it stands half a degree askew to the axis of the bowl
export const COLS = Array.from({ length: 7 }, (_, k) => 10.85 + 2.31 * k), ROW = 2.165; // how far from the middle the columns of a colonnade stand, and how far its two rows from its own middle
const C = Math.cos(LEAN), S = Math.sin(LEAN); // from the axes of the Temple (x to the right as one stands before it, z out of the front) to those of the bowl, and on the map
export const ahead = (x, z) => [MIDDLE[0] + z * C - x * S, MIDDLE[1] - (z * S + x * C)], on = P => P.map(([x, z]) => spot(...ahead(x, z)));
export const OUTLINE = on([[-25.3, 2.7], [25.3, 2.7], [25.3, -2.7], [8.8, -2.7], [8.8, -14.1], [-8.8, -14.1], [-8.8, -2.7], [-25.3, -2.7]]);
// what nobody walks through: the walls round the shell, the building behind it, and every column
const NICHE = Array.from({ length: 9 }, (_, i) => { const w = Math.PI * i / 8; return [6.05 * Math.cos(w), 3.8 - 6.05 * Math.sin(w)]; }), box = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]];
export const SOLID = [on([[9.3, 5.9], [6.05, 5.9], ...NICHE, [-6.05, 5.9], [-9.3, 5.9], [-9.3, -5.9], [9.3, -5.9]]), on([[8.8, -5.9], [-8.8, -5.9], [-8.8, -14.1], [8.8, -14.1]]), ...[1, -1].flatMap(e => COLS.flatMap(x => [1, -1].map(k => on(box(e * x, k * ROW, 0.5)))))];
