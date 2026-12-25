import { frame } from '../../src/world/assets/landmarks/parts.js';
import { arc } from '../../src/world/assets/landmarks/kit.js';

// What the files of the Castro Theatre share. Own axes: u along the front, to the right as seen from the street; v out of the front towards the street; y metres above the sea. The front is the same on both sides of u = 0.
export const X = -1332.26, Z = 4390.51, R = -1.487893, f = frame(X, Z, R);
export const WHITE = 0xd8d5cb, BEIGE = 0xc3b69e, TAN = 0xb3a07e, WINE = 0x55292e, BRICK = 0x6b262a, PLASTER = 0xc3bcab, ROOF = 0x6b6f70;

export const flip = P => P.map(([x, y]) => [-x, y]).reverse(), two = (P, fn) => { fn(P, 1); fn(flip(P), -1); }, both = fn => { fn(1); fn(-1); };
export const box4 = (x0, y0, x1, y1) => [[x0, y0], [x0, y1], [x1, y1], [x1, y0]]; // clockwise, as rail() wants the way round an opening
export const arcs = (x, y, r, a0, a1, n) => arc(x, y, r, r, a0, a1, n);
export const shade2 = (c, k) => [16, 8, 0].reduce((s, b) => s | Math.min(255, Math.round(((c >> b) & 255) * k)) << b, 0);
export const street = u => 43.2 - 0.055 * u; // the sidewalk along the front falls to the south
