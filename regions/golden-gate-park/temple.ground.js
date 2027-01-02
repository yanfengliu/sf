import { spot } from './concourse.plan.js';
import { ahead as T } from './temple.plan.js';

// The south-western end of the Concourse: an amphitheatre of curved steps round the Temple of Music. From the bowl four steps lead up to a walk, four more to a terrace, seven to the level of the drives; before the Temple they run straight, and round the ends of its colonnades they turn and climb on to the floor of the columns.
// Every radius, riser and height is measured in the laser points of 2023 (circles fitted to the height contours, 6 cm scatter). u along the axis of the Concourse, v across it; x, z: the axes of the Temple (temple.js).
const lay = P => P.map(([u, v]) => spot(u, v)), H = P => P.map(([u, v, y]) => [...spot(u, v), y]);
const arc = (c, r, a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const w = (a + (b - a) * i / n) * Math.PI / 180; return [c[0] + r * Math.cos(w), c[1] + r * Math.sin(w)]; });
const TAR = { stone: 'asphalt', colour: '#6d6a66' }, SAND = { stone: 'gravel', colour: '#a08a68' }, STEP = { stone: 'concrete', colour: '#8f887b' }, DAIS = { stone: 'concrete', colour: '#8b8477', other: '#857e71', share: 0.4, vary: 0.25, size: [2.1, 2.1], joint: 0.01, grout: '#625e55', bond: 'stack', turn: 131.8 }, FLAG = { stone: 'concrete', colour: '#938b7c', size: [1.155, 1.155], joint: 0.008, grout: '#6a6458', bond: 'stack', turn: 131.8 }, BARK = { stone: 'mulch', colour: '#5b4231' }, RIM = { stone: 'concrete', colour: '#8b8478' };

// ---- the curved flights ----
// Each side: middle of its circles, sign of v, how the radius follows from z, and where the arc ends at the bank
const SIDE = [{ c: [-103.54, -28.9], s: -1, k: 25.39, end: 270 }, { c: [-102.85, 29.8], s: 1, k: 25.63, end: 91.4 }];
const LOW = Array.from({ length: 4 }, (_, k) => [6.15 - 0.27 * k, 73.02 + 0.145 * (k + 1)]), HIGH = Array.from({ length: 10 }, (_, j) => ({ z: 5.07 - 0.267 * j, x: 27.6 - 0.273 * j, back: -0.43 - 0.343 * j, y: j < 7 ? 73.6 + (j + 1) / 7 : 74.6 + 0.15 * (j - 6) }));
const LAST = HIGH[6].back, IN = 8.75; // the upper flight ends at LAST, the colonnades begin IN metres from the middle
const sweep = ({ c, k, end }, z, back) => back ? arc(c, k - z, end, 180) : arc(c, k - z, 180, end);
const wings = SIDE.flatMap(q => { const X = x => -q.s * x; return [
  ...LOW.map(([z, y]) => ({ name: 'Temple of Music, curved steps', pave: y > 73.55 ? TAR : STEP, edge: STEP, ring: lay([T(X(IN), z), T(X(27.8), z), ...sweep(q, z), ...sweep(q, HIGH[0].back - 0.3, true), T(X(27.3), HIGH[0].back - 0.3), T(X(27.3), 1), T(X(IN), 1)]), y })),
  ...HIGH.slice(0, 7).map(({ z, x, back, y }, j) => { const far = sweep(q, LAST - 1.2, true); return { name: 'Temple of Music, steps', pave: STEP, edge: STEP, ring: lay([T(X(IN), z), T(X(x), z), T(X(x), back), ...sweep(q, back), ...far, T(X(x), LAST - 1.2), T(X(IN), LAST - 1.2)]), y, ...(j === 6 ? { melt: { line: lay(far), wide: 1 } } : null) }; }),
  ...HIGH.slice(7).map(({ z, x, y }, i) => ({ name: 'Temple of Music, colonnade', pave: i === 2 ? FLAG : STEP, edge: STEP, ring: lay([T(X(IN), z), T(X(x), z), T(X(x), -2.6), T(X(IN), -2.6)]), y })),
]; });

// ---- from the bowl up to the walk: one line from bank to bank, swinging out before the stage ----
const FOOT = [[-112.47, -24], [-112.5, -19], [-112.72, -13.5], [-113.05, -9.6], [-112.6, -7.2], [-111.65, -5], [-110.85, -2.3], [-110.35, 1.25], [-110.85, 4.8], [-111.6, 7.5], [-112.45, 9.7], [-112.85, 12.1], [-112.62, 16], [-112.3, 22], [-112.18, 26]], NC = [-103.85, -28.58], SC = [-103.4, 29.3];
const smooth = P => P.flatMap((p, i) => { const a = P[i - 1] ?? p, b = P[i + 1], c = P[i + 2] ?? b; if (!b) return [p]; return [0, 1 / 3, 2 / 3].map(t => [0, 1].map(k => 0.5 * (2 * p[k] + (b[k] - a[k]) * t + (2 * a[k] - 5 * p[k] + 4 * b[k] - c[k]) * t * t + (3 * p[k] - a[k] - 3 * b[k] + c[k]) * t * t * t))); });
const RUN = smooth(FOOT), inner = d => [...arc(NC, 8.6 + d, 270, 180, 14), ...RUN.map(([u, v], i) => { const a = RUN[Math.max(0, i - 1)], b = RUN[Math.min(RUN.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [u - d * (b[1] - a[1]) / l, v + d * (b[0] - a[0]) / l]; }), ...arc(SC, 8.78 + d, 180, 90, 14)];
const ring = (a, b) => lay([...inner(a), ...inner(b).reverse()]), WALK = [...inner(0.99), ...sweep(SIDE[1], 5.9, true), ...sweep(SIDE[0], 5.9)];

// ---- platform and stage ----
const bow = (P, v0) => [...P.map(([u, d]) => [u, v0 - d]), ...P.slice(0, -1).reverse().map(([u, d]) => [u, v0 + d])];
const PLATFORM = [[-123.2, 8.8], [-118.6, 8.78], [-117.5, 8.5], [-116.6, 7.8], [-115.75, 6.85], [-114.75, 5.75], [-113.85, 4.55], [-113.15, 3.1], [-112.72, 1.6], [-112.58, 0]], SILL = [[-118.2, 8.9], [-116.3, 8.85], [-115.15, 8.5], [-114.25, 7.4], [-113.55, 6.1], [-112.95, 4.5], [-112.5, 2.9], [-112.27, 1.5], [-112.2, 0]];
const STAGE = [...Array.from({ length: 15 }, (_, i) => { const w = Math.PI * i / 14; return [6.3 * Math.cos(w), 3.8 - 6.3 * Math.sin(w)]; }), ...[[-6.3, 5.95], [-4.6, 5.95], [-4.5, 7.7], [-4.05, 8.9], [-3.3, 9.65], [-1.75, 10.3], [0, 10.5], [1.75, 10.3], [3.3, 9.65], [4.05, 8.9], [4.5, 7.7], [4.6, 5.95], [6.3, 5.95]]].map(([x, z]) => T(x, z));
const oval = (u0, u1, v0, v1) => { const a = Math.min(u1 - u0, v1 - v0) * 0.3; return [[u0 + a, v0], [u0, v0 + a], [u0, v1 - a], [u0 + a, v1], [u1 - a, v1], [u1, v1 - a], [u1, v0 + a], [u1 - a, v0]]; };
export const BEDS = [[-116.5, -113.95, -27.1, -13], [-116.5, -113.95, 15.1, 28.4]];

export const temple = {
  areas: [
    { name: 'Temple of Music, ground round it', pave: TAR, ring: lay([[-147, -44], [-118, -57.9], [-103.4, -57.9], [-103.4, 58], [-117, 58], [-147, 45]]) },
    ...[[[-146, -63.4], [-118, -63.4], [-117.5, -59.5], [-124, -55], [-131, -48], [-134, -44.5], [-146, -45]], [[-141.5, 66.5], [-141, 46], [-134.5, 44.5], [-131, 49], [-123.5, 56.5], [-117, 61], [-117.3, 66.5]], oval(-143.3, -136.3, -25, -12), oval(-143.8, -136.1, 13.7, 27.4), oval(-142.6, -134.4, 30.5, 42.6)].map(P => ({ name: 'Temple of Music, planted bed', pave: BARK, ring: lay(P) })),
    { name: 'Concourse, sand before the Temple', pave: SAND, ring: lay([[-102.6, -1.9], [-102.6, -33.5], ...arc(NC, 5, 265, 180, 8), [-108.9, -20], [-109, -12], [-108.7, -8], [-107.6, -4], [-107, -1.9]]) },
    { name: 'Concourse, sand before the Temple', pave: SAND, ring: lay([[-102.6, 1.9], [-107, 1.9], [-107.7, 6], [-108.7, 10], [-108.8, 16], [-108.5, 24], ...arc(SC, 5, 180, 95, 8), [-102.6, 34.2]]) },
    { name: 'Temple of Music, terrace behind it', pave: TAR, ring: lay([[-29, -2.2], [29, -2.2], [29, -7.6], [9.3, -7.6], [9.3, -15], [-9.3, -15], [-9.3, -7.6], [-29, -7.6]].map(([x, z]) => T(x, z))), y: 74.6, melt: { line: lay([T(29, -7.6), T(9.3, -7.6), T(9.3, -15), T(-9.3, -15), T(-9.3, -7.6), T(-29, -7.6)]), wide: 1.5 } },
    { name: 'Concourse, walk below the steps', pave: TAR, ring: ring(-2.4, 0.3), y: 72.37, melt: { line: lay(inner(-2.4)), wide: 2 } },
    ...[0, 1, 2].map(k => ({ name: 'Concourse, steps round the bowl', pave: STEP, edge: STEP, ring: ring(0.33 * k, 1.6), y: 72.37 + 0.14 * (k + 1) })),
    { name: 'Temple of Music, walk before it', pave: TAR, edge: STEP, ring: lay(WALK), y: H([...arc(NC, 9.6, 268, 182, 3).map(p => [...p, 72.93]), ...arc(SC, 9.8, 178, 92, 3).map(p => [...p, 72.93]), [-111.3, 1.25, 72.93], ...[0, 1].flatMap(i => [200, 225, 250].map(a => [...arc(SIDE[i].c, 19, i ? 360 - a : a, 0, 1)[0], 73.01])), [...T(20, 6), 73.02], [...T(-20, 6), 73.02], [...T(8, 7), 72.99], [...T(-8, 7), 72.99]]), melt: { line: lay([[-103.5, -42.9], [-103.5, -48.2]]), wide: 3 } },
    ...BEDS.flatMap(([a, b, c, d]) => [[0, RIM, 73.12, 73.0], [0.24, BARK, 73.07, 72.95]].map(([e, pave, y0, y1]) => ({ name: 'Temple of Music, bed of junipers', pave, ring: lay(oval(a + e, b - e, c + e, d - e)), y: H([[a, c, y0], [a, d, y0], [b, c, y1], [b, d, y1]]) }))),
    { name: 'Temple of Music, step before the platform', pave: STEP, edge: STEP, ring: lay(bow(SILL, 1.15)), y: 73.24 },
    ...wings,
    { name: 'Temple of Music, platform', pave: DAIS, edge: STEP, ring: lay(bow(PLATFORM, 1.15)), y: 73.6 },
    { name: 'Temple of Music, stage', pave: FLAG, edge: STEP, ring: lay(STAGE), y: 74.47 },
  ],
  steps: [1, -1].map(e => ({ line: [spot(...T(e * 6.12, 7)), spot(...T(e * 4.5, 7))], wide: 1.9, foot: 73.6, head: 74.47, n: 6, stone: 'concrete', colour: '#8f887b' })),
  walls: [
    { line: lay([[-103.46, -47.4], [-103.46, -48.1], [-103.46, -49.1], [-103.46, -53.3], [-103.46, -54.6], [-103.46, -56.9], [-103.46, -57.8]]), top: [73.08, 73.2, 73.76, 73.86, 74.16, 74.8, 74.8], thick: 0.3, pave: RIM },
    { line: lay([[-103.4, 48.5], [-103.4, 49.2], [-103.4, 50.2], [-103.4, 54.5], [-103.4, 55.8], [-103.4, 58], [-103.4, 58.9]]), top: [73.08, 73.2, 73.76, 73.86, 74.16, 74.8, 74.8], thick: 0.3, pave: RIM },
  ],
  drop: [{ ring: lay([[-147, -44], [-118, -57.9], [-102.5, -57.9], [-102.5, 59], [-117, 59], [-147, 45]]), what: ['paths', 'steps', 'lots'] }],
};
