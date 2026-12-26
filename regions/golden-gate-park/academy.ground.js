import { world } from './academy.plan.js';

// Ground round the California Academy of Sciences: the forecourt between two gardens, the steps to the drive with a long ramp on either side, the walks under the canopy, the light well behind the house.
// Heights and outlines: laser scan of 2023, in which steps, ramps, walls, hedges and benches stand out; stones: photographs of 2018 to 2026 (notes.md). Axes of the house: x to the right, z towards the concourse.
const along = 227.8, box = (x0, x1, z0, z1) => world([[x0, z0], [x0, z1], [x1, z1], [x1, z0]]), table = (zs, rows) => world(Object.entries(rows).flatMap(([x, hs]) => hs.map((h, i) => [+x, zs[i], h]).filter(p => p[2])));
const SLABS = { stone: 'concrete', colour: '#948d80', other: '#8c867a', share: 0.4, vary: 0.2, size: [3.65, 3.65], joint: 0.012, grout: '#6d695f', bond: 'stack', turn: along }, PLAIN = { ...SLABS, size: 0 }, STEP = { stone: 'concrete', colour: '#857f73' }, TAN = { stone: 'gravel', colour: '#8f8169' };
const bed = { stone: 'mulch', colour: '#46382a' }, soil = { stone: 'soil', colour: '#4e402e' }, dark = { stone: 'cobble', colour: '#55544f', other: '#494844', share: 0.5, vary: 0.4, turn: along };

// The ramps: height of the terrace above the steps, falling to both ends. The steps are level; pavement and ramp swallow them one after another.
const RAMP = [[-50, 75.66], [-46, 75.64], [-36, 75.56], [-28, 75.78], [-20, 76.02], [-12, 76.29], [-8, 76.34], [8, 76.35], [12, 76.33], [20, 76.2], [28, 76.07], [36, 75.94], [44, 75.82], [52, 75.71], [60, 75.58], [70, 75.56]], FALL = 0.0188, Z0 = 62.1;
const n = 7, rise = 0.154, going = 0.34, foot = 75.22, edge = k => 67.95 - (k - 1) * going, ends = (h, z) => { const want = h + FALL * (z - Z0), hit = L => { for (let i = 0; i + 1 < L.length; i++) { const [a, p] = L[i], [b, q] = L[i + 1]; if (p >= want && q < want) return a + (b - a) * (p - want) / (p - q); } }; return [hit(RAMP.filter(p => p[0] <= -8).reverse().map(([x, y]) => [x, y])), hit(RAMP.filter(p => p[0] >= 8))]; };
const treads = Array.from({ length: n - 1 }, (_, i) => { const k = i + 1, y = foot + rise * k, [a, b] = k === 1 ? [-27.5, 28.5] : ends(y, edge(k + 1)); return { name: 'Academy, steps', pave: STEP, edge: STEP, ring: box(a, b, edge(k + 1), edge(k)), y: +y.toFixed(3) }; });

// Heights of the two gardens at the distances ROWS from the middle of the house, for places x along it; level(x, z): height of the ground in between.
const ROWS = [47.6, 50, 53, 56, 58, 60, 62], WEST = { [-60]: [77.05, 76.93, 76.81, 76.62, 76.6, 76.55, 76.5], [-52]: [77.06, 76.98, 76.87, 76.8, 76.69, 76.54, 76.54], [-40]: [77.06, 76.99, 76.97, 76.95, 76.74, 76.52, 76.53], [-28]: [77.06, 76.96, 76.94, 76.8, 76.65, 76.52, 76.53], [-18.7]: [77.07, 76.97, 76.88, 76.74, 76.6, 76.52, 76.48] };
const EAST = { 18.4: [77.08, 77.07, 76.95, 76.78, 76.64, 76.5, 76.45], 26: [77.08, 77.08, 76.96, 76.8, 76.66, 76.5, 76.42], 33: [77.08, 77.0, 76.96, 76.8, 76.6, 76.44, 76.4], 44: [77.08, 77.05, 77, 76.8, 76.53, 76.36, 76.33], 54: [77.09, 77.03, 76.96, 76.8, 76.53, 76.36, 76.34], 62: [77.08, 77.01, 76.89, 76.7, 76.52, 76.35, 76.33], 70: [77.07, 76.98, 76.82, 76.7, 76.52, 76.36, 76.36] };
export function level(x, z) { const T = Object.entries(x < 0 ? WEST : EAST).map(([a, h]) => [+a, h]).sort((p, q) => p[0] - q[0]), pick = (L, v) => { let i = 0; while (i < L.length - 2 && v > L[i + 1]) i++; return [i, Math.max(0, Math.min(1, (v - L[i]) / (L[i + 1] - L[i])))]; }, [i, s] = pick(T.map(t => t[0]), x), [j, t] = pick(ROWS, z), at = k => T[k][1][j] * (1 - t) + T[k][1][j + 1] * t; return at(i) * (1 - s) + at(i + 1) * s; }

export const academy = {
  areas: [
    // the pavement along the drive, the ramps, the steps between them, dark stones along the upper edge of the steps
    { name: 'Academy, at the drive', pave: SLABS, ring: box(-50, 70, 67.2, 71.6), y: table([67.3, 69, 71.6], { [-50]: [75.6, 75.57, 75.55], [-46]: [75.56, 75.52, 75.5], [-36]: [75.46, 75.44, 75.39], [-28]: [75.38, 75.36, 75.32], [-20]: [75.3, 75.29, 75.26], [-12]: [75.23, 75.22, 75.19], 0: [75.22, 75.21, 75.18], 8: [75.22, 75.22, 75.21], 16: [75.27, 75.26, 75.27], 24: [75.34, 75.33, 75.32], 32: [75.4, 75.39, 75.37], 44: [75.45, 75.45, 75.44], 56: [75.46, 75.44, 75.41], 70: [75.41, 75.38, 75.34] }) },
    { name: 'Academy, ramps', pave: SLABS, edge: STEP, ring: box(-45.95, 70, 62.05, edge(3)), y: world(RAMP.flatMap(([x, h]) => [[x, Z0, h], [x, edge(3), +(h - FALL * (edge(3) - Z0)).toFixed(3)]])) },
    { name: 'Academy, dark stones', pave: dark, ring: box(-36.5, -12, 64.5, 65.8) },
    ...treads,
    // gardens on both sides of the forecourt: lawn, beds with rows of low shrubs next to the forecourt, a terrace on the right, soil under the ferns along the walls
    { name: 'Academy, west lawn', pave: 'lawn', edge: STEP, ring: world([[-61, 47.6], [-61, 50], [-59.5, 54], [-57.5, 58], [-55.5, 62.05], [-18.7, 62.05], [-18.7, 47.6]]), melt: { line: world([[-61, 47.6], [-61, 50], [-59.5, 54], [-57.5, 58], [-55.5, 62.05]]), wide: 3 },
      y: table(ROWS, WEST) },
    { name: 'Academy, bed', pave: bed, ring: box(-33.4, -18.7, 47.6, 62.05) }, { name: 'Academy, grating', pave: { stone: 'slate', colour: '#2b2b29', size: [0.1, 1.2], joint: 0.03, grout: '#0c0c0c', turn: along }, ring: box(-54.4, -50.9, 54.4, 57.6) },
    { name: 'Academy, east lawn', pave: 'lawn', edge: STEP, ring: box(18.4, 70, 47.6, 62.05), y: table(ROWS, EAST) },
    { name: 'Academy, bed', pave: bed, ring: box(18.4, 33, 47.6, 62.05) },
    { name: 'Academy, raised lawn', pave: 'lawn', edge: STEP, ring: box(33.2, 53.6, 48.4, 57.15), y: table([48.4, 50, 53, 57.1], { 33.2: [77.06, 77, 76.97, 77.02], 40: [77.08, 77.07, 77.15, 77.22], 47: [77.08, 77.06, 77.13, 77.18], 53.6: [77.07, 77.03, 77, 76.9] }) },
    { name: 'Academy, bed under the palms', pave: soil, ring: box(-69.6, -25, 40.3, 45) , y: 77.05 }, { name: 'Academy, bed under the palms', pave: soil, ring: box(28, 69.6, 40.3, 45), y: 77.07 },
    { name: 'Academy, walk', pave: TAN, ring: box(-72, -25, 45, 47.7), y: 77.06 }, { name: 'Academy, walk', pave: TAN, ring: box(28, 78.4, 45, 47.7), y: 77.08 },
    // the forecourt and the porch
    { name: 'Academy, forecourt', pave: SLABS, edge: STEP, ring: world([[-25, 40.3], [-25, 47.7], [-18.7, 47.7], [-18.7, 62.05], [18.4, 62.05], [18.4, 47.7], [28, 47.7], [28, 40.3]]), y: table([40, 46, 47.8, 50, 53, 56, 58, 60, 62], Object.fromEntries([-25, 0, 28].map(x => [x, [77.06, 77.05, 77.05, 76.945, 76.785, 76.645, 76.53, 76.42, 76.34]]))) },
    { name: 'Academy, porch', pave: SLABS, ring: box(-13.1, 13.1, 34.45, 40.3), y: 77.06 },
    // walks under the canopy along the short sides, the light well and the bank behind it
    { name: 'Academy, west walk', pave: PLAIN, ring: box(-80.4, -69.7, -43, 45) }, { name: 'Academy, east walk', pave: PLAIN, edge: STEP, ring: box(69.7, 78.4, -46, 45), y: 77.09 },
    { name: 'Academy, bank', pave: bed, edge: STEP, ring: box(-70, 66, -63.6, -51), y: table([-51, -54, -56, -58, -60, -62, -63.6], Object.fromEntries([[-70, 0.9], [-60, 0.4], [-45, 0], [0, 0], [45, 0], [57, 0.4], [66, 1.6]].map(([x, d]) => [x, [69.9, 71.7, 72.95, 74.05, 75.15, 76.2, 77].map((h, i) => +(h + d * (1 - i / 6)).toFixed(2))]))) },
    { name: 'Academy, light well', pave: PLAIN, edge: STEP, ring: world([[-69.6, -46.4], [-69.6, -42.5], [69.6, -42.5], [69.6, -45.2], [60, -48], [51, -51.6], [-51, -51.6], [-61, -50.4]]), y: 69.73 },
  ],
  walls: [
    { line: world([[-46.1, 67.6], [-46.1, 62.12], [-18.7, 62.12], [-10.6, 62.12]]), top: [76.35, 76.62, 76.62, 76.5], thick: 0.26, pave: STEP }, { line: world([[-59.5, 67.75], [-46.25, 67.75]]), top: [76.3, 76.2], thick: 0.26, pave: STEP },
    { line: world([[10.9, 62.12], [18.4, 62.12], [70, 62.12]]), top: [76.5, 76.58, 76.5], thick: 0.26, pave: STEP }, { line: world([[33.2, 57.28], [40, 57.28], [47, 57.28], [53.6, 57.28]]), top: [77.12, 77.3, 77.26, 76.98], thick: 0.22, pave: STEP },
  ],
  drop: [{ ring: world([[-61, 40], [-61, 50], [-55, 62], [-46, 67.8], [-46, 71.4], [70, 71.4], [70, 47], [80, 47], [80, -46], [69.6, -46], [69.6, 40.4], [13, 40.4], [13, 34], [-13, 34], [-13, 40.4]]), what: ['paths', 'steps', 'pits', 'lots'] }],
};
