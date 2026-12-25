import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY, plain, win } from '../../src/world/assets/landmarks/styles.js';

export { EDGE, LOW, WEDGE } from './cliff-lines.js';

// The Cliff House, 1090 Point Lobos Avenue: measures shared by its files (sources: notes.md).
// Axes of the building: u towards the street (east-north-east), v along the coast towards the beach (south). Heights are metres above the sea. Measured in the laser scan of 2023; windows from two photographs whose cameras were solved on corners of the scan (errors of 3 to 10 cm).
export const CH = frame(-8302, 2607, 25.4 * Math.PI / 180);

// ---- surfaces
win('chSash', { cell: [1.28, 3.05], open: [0.06, 0.028, 0.94, 0.976], depth: 0.05, panes: [1, 2], bar: [0.05, 0.065], glass: '#20282b', shine: 0.3, frame: '#cfc9b9', blinds: 0.12, lit: -0.3, tilt: 0.004, rough: 0.06, weather: [0.04, 0.05, 0.03, 0] });
win('chPane', { cell: [2.4, 3.6], open: [0, 0, 1, 1], depth: 0.02, panes: [1, 4], bar: [0.055, 0.055], glass: '#5c7f8c', shine: 0.34, frame: '#b9beba', blinds: 0, lit: -0.38, tilt: 0.007, rough: 0.05, kind: 'metal', weather: [0.03, 0.03, 0, 0] });
win('chLift', { cell: [1.35, 1.75], open: [0, 0, 1, 1], depth: 0.02, panes: [1, 1], bar: [0.09, 0.09], glass: '#5a7573', shine: 0.3, frame: '#46554f', blinds: 0, lit: -0.12, tilt: 0.006, rough: 0.09, kind: 'metal', weather: [0.05, 0.05, 0, 0] });
plain('chCast', 'concrete', { joint: [2.4, 0, 0.014, 0.16], weather: [0.07, 0.17, 0.05, 0] });
plain('chFin', 'concrete', { weather: [0.18, 0.42, 0.1, 0] });
plain('chSeam', 'ribbed', { joint: [0.61, 0, 0.05, 0.28], weather: [0.14, 0.1, 0.05, 0] });

export const C = {
  wall: 0xdbd4c3, trim: 0xe1dbcb, panel: 0xd7d0bf, wing: 0xd2ccbd, fin: 0xaaa69b, paint: 0x868c94, seam: 0x676b65, coping: 0x4f5d57, roof: 0x8f8c83, lobby: 0xb7b9b2, frame: 0xc6c9c4, dark: 0x33383a, cast: 0x9d978a, rail: 0x7d6c58, letter: 0x9d978b, edge: 0x45484a, shade: 0x8f8a7f, old: 0x9c8e74, fence: 0x7a746a,
};
export const LOOK = { wall: [C.wall, STY.paint], wing: [C.wing, STY.chCast], fin: [C.fin, STY.chFin], glass: [0x8d9490, STY.chPane] };

// ---- the old block of 1909: outline, bays
export const BLOCK = [[-7.15, 14], [14, 14], [14, -12], [-7.15, -12]];
export const Y = { foot: 16.2, plaza: 17.6, terrace: 21.3, street: 25.8, low: [18.6, 20.55], string1: 21.3, mid: [22, 24.35], string2: 25.1, niche: [26.05, 30.45], up: [26.45, 29.5], cornice: 30.62, parapet: 32.45, roof: 31.3 };
export const LONG = Array.from({ length: 11 }, (_, i) => -10.59 + 2.318 * i), SHORT = Array.from({ length: 9 }, (_, i) => -5.64 + 2.266 * i); // middles of the bays along v and along u

// ---- the wing of 2004
export const WING = { u0: -5.1, u1: 9.9, v0: -34.55, v1: -20, eave: 30.2, crown: 32.2 };
export const TERRACE = [[-9.9, -16.4], [-11.9, -10.1], [-14.8, 3], [-14.8, 9.3]]; // front edge of the terrace over the plaza, from north to south

// Lengths along a line, and the piece of it between two of them.
export const run = P => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return D; };
export function between(P, a, b) { const D = run(P), at = s => { let i = 1; while (i < P.length - 1 && D[i] < s) i++; const t = (s - D[i - 1]) / (D[i] - D[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; }; return [at(a), ...P.filter((_, i) => D[i] > a + 1e-3 && D[i] < b - 1e-3), at(b)]; }
export const flip = P => P.slice().reverse();
