import { BANK, EDGE, RIGHT, ROAD, SOUTH, WALK, at } from './cliff-lines.js';
import { UNDER, UNDER_SLOPE } from './cliff-ground-scan.js';
import { HEIGHTS, LAWN, PAVED, W, walkY } from './legion-lines.js';

// Grounds of the famous places of the Richmond (format: regions/README.md). Heights from the laser scan of 2023.
const lay = P => P.map(([u, v]) => at(u, v)), back = P => P.slice().reverse(), high = P => P.map(p => at(...p));

// ---- the Cliff House: plaza over the rocks, stair and forecourt at the street, path to the lookout and back up to the sidewalk (axes: cliff-lines.js)
const SLABS = { stone: 'concrete', colour: '#8b8478', size: [3.4, 3.4], joint: 0.018, vary: 0.22, turn: -25.4 }, CAST = { stone: 'concrete', colour: '#8f897d', size: [2.4, 2.4], joint: 0.012, vary: 0.12, turn: -25.4 }, TAR = { stone: 'concrete', colour: '#625e57', size: 0 }, face = { stone: 'concrete', colour: '#8d8677', size: 0 }, DIRT = { stone: 'soil', colour: '#6d5d43' }, ROCK = { stone: 'soil', colour: '#4f4535' };
// Kelly's Cove: dry sand at the foot of the wall. Damp and wet sand, foam and water are drawn by the surf (src/world/surf.js).
const SAND = { stone: 'sand', colour: '#9b9081' };
const FOOT = [[14, 106], [15, 114], [18, 125], [20, 140], [22, 155], [25, 172], [29, 188], [34, 203], [40, 216], [46, 230], [51, 243], [53, 256], [53, 268], [66, 268], [66.4, 256], [64.2, 243], [59, 230], [53.2, 216], [47.6, 203], [42.6, 188], [38.6, 172], [35.8, 155], [34.2, 140], [31.3, 125], [26.5, 114], [22, 107]];
const BEACH = [[14, 112, 3.52], [10, 100, 3.7], [22, 106, 3.6], [18, 125, 3.25], [22, 125, 3.16], [28, 125, 3.1], [20, 140, 3.14], [24, 140, 3.17], [30, 140, 3.35], [22, 155, 3.21], [26, 155, 3.32], [32, 155, 3.6], [25, 172, 3.79], [29, 172, 3.96], [35, 172, 3.85], [29, 188, 4.42], [33, 188, 4.52], [39, 188, 4.3], [34, 203, 5.3], [38, 203, 5.47], [44, 203, 5], [40, 216, 5.57], [44, 216, 5.61], [50, 216, 5.3], [46, 230, 5.45], [50, 230, 5.62], [56, 230, 5.5], [51, 243, 5.97], [55, 243, 6.13], [61, 243, 6.2], [53, 256, 5.99], [57, 256, 6.21], [63, 256, 6.8], [53, 268, 5.93], [57, 268, 6.16], [63, 268, 6.9]]; // the city's ground rises to the road here, the real beach is level up to the wall
// Along the inner side of the road the hill itself comes down to the sidewalk: no wall between them.
const HILL = [[-8260, 2520], [-8261, 2578], [-8258, 2594], [-8254, 2608], [-8246, 2629], [-8237.5, 2652], [-8224, 2668], [-8207, 2683], [-8185, 2706], [-8164, 2731], [-8148, 2751.5], [-8128, 2774], [-8116, 2787], [-8104, 2796], [-8094, 2804]], beside = d => HILL.map((p, i) => { const a = HILL[Math.max(0, i - 1)], b = HILL[Math.min(HILL.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / l * d, p[1] - (b[0] - a[0]) / l * d]; });
const SHORE = EDGE.findIndex(p => p[1] > 27), n = ROAD.length;
// Lane of the outside stair: its inner side is the curved wall of the house, its outer side the low wall RIGHT that holds the slope.
const lane = (a, b) => { const inner = v => { const W = [[14, -26], [15.2, -27.75], [16.1, -30], [16.6, -32], [16.8, -34.5], [16.85, -36.3], [16.75, -37.8], [16.4, -39.3], [15.9, -41.3], [15.1, -43.2], [14.15, -45.3], [13.2, -47.4], [12.9, -48]]; let i = 1; while (i < W.length - 1 && W[i][1] > v) i++; const t = (v - W[i - 1][1]) / (W[i][1] - W[i - 1][1]); return W[i - 1][0] + (W[i][0] - W[i - 1][0]) * t; }, outer = v => { let i = 1; while (i < RIGHT.length - 1 && RIGHT[i][1] < v) i++; const t = (v - RIGHT[i - 1][1]) / (RIGHT[i][1] - RIGHT[i - 1][1]); return RIGHT[i - 1][0] + (RIGHT[i][0] - RIGHT[i - 1][0]) * t; }, k = 4, V = Array.from({ length: k + 1 }, (_, i) => a + (b - a) * i / k); return lay([...V.map(v => [outer(v), v]), ...V.reverse().map(v => [inner(v), v])]); };
const slope = (a, b, ya, yb) => [at(15, a, ya), at(19, a, ya), at(17, b, yb)]; // a plane that only climbs along the coast

// ---- the Legion of Honor: walk between two lawns, steps down to the parking places, beds before the balustrade (axes and heights: legion-lines.js)
const SLAB = { stone: 'concrete', colour: '#8d897f', size: [1.83, 1.22], joint: 0.01, vary: 0.1, bond: 'running', turn: 48.72 }, POUR = { stone: 'concrete', colour: '#8f8a7e', size: 0 }, GRASS = { stone: 'lawn', colour: '#50622f' }, EARTH = { stone: 'sand', colour: '#5f5140' }, CHIPS = { stone: 'gravel', colour: '#5c544d' }; // soil and mulch would grow weeds of their own
const lie = (P, s = 1) => P.map(([x, z]) => W(s * x, z)), tops = (P, s = 1) => P.map(([x, z, y]) => [...W(s * x, z), y]), walk = (a, b, d = 0) => [[-4, a], [4, a], [0, b]].map(([x, z]) => [...W(x, z), walkY(z) + d]);
const legion = [
  { name: 'Legion of Honor, under the floor of the court', pave: POUR, edge: POUR, ring: lie([[-21, 2], [21, 2], [21, 50.6], [-21, 50.6]]), y: 116.3 },
  // a centimetre below the floors that the building brings along (legion-court.js), so that people stand on those and not in them
  { name: 'Legion of Honor, court', pave: POUR, edge: POUR, ring: lie([[-14.88, 6.38], [14.88, 6.38], [14.88, 46.58], [-14.88, 46.58]]), y: 116.59 },
  { name: 'Legion of Honor, passage of the gateway', pave: POUR, edge: POUR, ring: lie([[-2.11, 46.55], [2.11, 46.55], [2.11, 50.52], [-2.11, 50.52]]), y: [[-2, 46.5, 116.59], [2, 46.5, 116.59], [0, 50.68, 116.31]].map(([x, z, y]) => [...W(x, z), y]) },
  { name: 'Legion of Honor, loggias and portico', pave: POUR, edge: POUR, ring: lie([[-17.9, 3.44], [-5.74, 3.44], [-5.74, 6.22], [5.74, 6.22], [5.74, 3.44], [17.9, 3.44], [17.9, 50.43], [4.97, 50.43], [4.97, 46.68], [14.92, 46.68], [14.92, 6.34], [6.28, 6.34], [6.28, 11.43], [-6.28, 11.43], [-6.28, 6.34], [-14.92, 6.34], [-14.92, 46.68], [-4.97, 46.68], [-4.97, 50.43], [-17.9, 50.43]]), y: 116.76 },
  { name: 'Legion of Honor, parking before the steps', pave: 'asphalt', edge: POUR, ring: lie([[-20.2, 92], [20.2, 92], [20.2, 105.6], [-20.2, 105.6]]), y: tops(PAVED) },
  ...[1, -1].flatMap((s, i) => [
    { name: `Legion of Honor, ${i ? 'left' : 'right'} lawn`, pave: GRASS, edge: EARTH, ring: lie(LAWN, s), y: tops(HEIGHTS[i], s) },
    { name: `Legion of Honor, bed beside the walk, ${i ? 'left' : 'right'}`, pave: EARTH, edge: EARTH, ring: lie([[4.7, 55.5], [8.2, 55.5], [8.2, 88.6], [17.3, 88.6], [17.3, 90.55], [4.7, 90.55]], s), y: walk(55.5, 90.5, -0.06) },
    { name: `Legion of Honor, bed before the balustrade, ${i ? 'left' : 'right'}`, pave: CHIPS, ring: lie([[20.2, 92.1], [29.2, 92.1], [29.2, 95.1], [41.6, 95.1], [41.6, 92.1], [46, 91.4], [50, 89.4], [53.5, 86.2], [56, 81], [60, 84], [62, 93], [58, 98], [54, 101.6], [47, 104.4], [43, 105.8], [20.2, 105.8]], s) },
  ]),
  { name: 'Legion of Honor, walk', pave: SLAB, edge: POUR, ring: lie([[-4.85, 56], [4.85, 56], [4.85, 104.2], [-4.85, 104.2]]), y: walk(56, 104) },
  { name: 'Legion of Honor, head of the walk', pave: SLAB, edge: POUR, ring: lie([[-8.2, 50.5], [8.2, 50.5], [8.2, 55.5], [4.85, 56], [-4.85, 56], [-8.2, 55.5]]), y: walk(50.5, 56) },
];

// Temple Emanu-El, in the axes of emanu-parts.js: the building brings the floors of its court along, the ground lies a little below them and falls with the steps under the gate.
const E = (u, v) => [-3527.7 + 0.99803 * u + 0.06279 * v, 1568.05 - 0.06279 * u + 0.99803 * v].map(q => +q.toFixed(2)), temple = [
  { name: 'Temple Emanu-El, under the terrace', pave: 'concrete', ring: [[-8.5, 22.9], [8.5, 22.9], [8.5, 36.5], [-8.5, 36.5]].map(p => E(...p)), y: 69 },
  { name: 'Temple Emanu-El, under court and cloisters', pave: 'concrete', ring: [[-17.2, 35], [-8.6, 35], [-8.6, 36.5], [8.6, 36.5], [8.6, 35], [17.2, 35], [17.2, 54.4], [-17.2, 54.4]].map(p => E(...p)), y: 68.5 },
  { name: 'Temple Emanu-El, under the steps of the gate', pave: 'concrete', ring: [[-2.8, 54.4], [2.8, 54.4], [2.8, 60.3], [-2.8, 60.3]].map(p => E(...p)), y: [[60.3, 66.38], [55.95, 68.5], [54.4, 68.5]].flatMap(([v, y]) => [-2, 2].map(u => [...E(u, v), y])) },
];

// Holy Virgin Cathedral, in the axes of virgin-parts.js: steps and raised walk belong to the building, the ground lies 5 cm below them.
const V = (u, v) => [-5859.22 + 0.99803 * u + 0.06279 * v, 2381.7 - 0.06279 * u + 0.99803 * v].map(q => +q.toFixed(2)), virgin = [
  { name: 'Holy Virgin Cathedral, forecourt', pave: 'concrete', melt: { line: [V(-29.35, 16.15), V(12.75, 16.15)], wide: 0.6 }, ring: [[-29.35, 15.3], [-13.1, 15.3], [-13.1, 13.4], [12.75, 13.4], [12.75, 16.15], [-29.35, 16.15]].map(p => V(...p)), y: [[-29, 15.9, 51.12], [-24, 15.9, 50.98], [-19, 15.9, 50.87], [-14, 15.9, 50.76], [-12, 13.5, 50.73], [-9, 15.9, 50.67], [-4, 15.9, 50.59], [0, 15.9, 50.52], [4, 15.9, 50.48], [8, 13.6, 50.42], [8, 15.9, 50.38], [12.5, 13.6, 50.4], [12.5, 15.9, 50.22]].map(([u, v, y]) => [...V(u, v), y]) },
  { name: 'Holy Virgin Cathedral, at the door', pave: 'concrete', ring: [[-2.85, 13.6], [2.85, 13.6], [2.85, 15], [-2.85, 15]].map(p => V(...p)), y: 51.17 },
  { name: 'Holy Virgin Cathedral, under the steps', pave: 'concrete', ring: [[-6.6, 13.95], [-2.86, 13.95], [-2.86, 15.01], [2.86, 15.01], [2.86, 13.95], [6.6, 13.95], [6.6, 15.45], [-6.6, 15.45]].map(p => V(...p)), y: 50.87 },
  { name: 'Holy Virgin Cathedral, walk to the side door', pave: 'concrete', ring: [[-10.45, -3.3], [-9.15, -3.3], [-9.15, 13.9], [-10.45, 13.9]].map(p => V(...p)), y: [[-3.3, 51.07], [0, 51.07], [13.9, 50.73]].flatMap(([v, y]) => [-10.4, -9.2].map(u => [...V(u, v), y])) },
];

export default {
  areas: [
    ...legion,
    ...temple,
    ...virgin,
    { name: 'Kelly’s Cove, foot of the sea wall', pave: SAND, edge: SAND, ring: lay(FOOT), y: high(BEACH) },
    { name: 'Sutro Heights, slope above the road', pave: { stone: 'lawn', colour: '#565537' }, ring: [...beside(1.5), [-8092, 2782], [-8100, 2752], [-8116, 2724], [-8130, 2712], [-8148, 2690], [-8165, 2670], [-8180, 2655], [-8190, 2640], [-8205, 2630], [-8215, 2610], [-8228, 2590], [-8236, 2560], [-8238, 2520]] },
    // under the rocks of cliff-rocks.js, a little inside them; first, so that plaza and path lie over their edge
    { name: 'Under the cliffs of the Cliff House', pave: ROCK, edge: ROCK, ring: lay(UNDER.ring), up: -5 },
    { name: 'Under the slope towards the Sutro Baths', pave: ROCK, edge: ROCK, ring: lay(UNDER_SLOPE.ring), y: high(UNDER_SLOPE.y) },
    { name: 'Cliff House, slope above the old wall', pave: { stone: 'gravel', colour: '#82775f' }, edge: face, ring: lay([...ROAD.slice(0, n - 2), [16.2, 74], [15.6, 66], [15.4, 55], [15.6, 40], [15.8, 32], [16.6, 27], [16.8, 23.5]]), y: high([[6, 23.4, 21.08], [6.2, 26.8, 21.15], [8.4, 28.2, 22.05], [10.5, 30.1, 22.85], [11.6, 32.6, 23.1], [12.6, 40, 22.7], [12.5, 50, 22.1], [12.9, 60, 21.25], [13.4, 69, 20.6], [15.2, 75.4, 20], [16.4, 74, 19.9], [15.8, 62, 20.8], [15.4, 50, 21.95], [15.8, 40, 22.85], [15.6, 32, 23.55], [16.6, 25, 24.25], [11, 25, 22.75]]) },
    { name: 'Plaza of the Cliff House', pave: SLABS, edge: face, ring: lay([...EDGE.slice(0, SHORE + 1), [7, 27.4], [6.2, 26.6], [6.2, 23], [4.3, 21.4], [4.3, 13.5], [-5.6, 13], [-5.6, -11], [-3.6, -13], [-3.6, -33], [9, -35.6], [11.6, -46.6], [13.1, -47.7], [16, -47.6]]), y: high([[0, -44, 17.48], [14, -51, 17.55], [-10, -30, 17.49], [-20, -8, 17.54], [-27, 8, 17.55], [-12, 13, 17.49], [0, 20, 17.55], [2, 28, 17.7]]) },
    { name: 'Path to the lookout', pave: TAR, edge: face, ring: lay([...EDGE.slice(SHORE), [-2.2, 60], ...SOUTH, [14.4, 83.6], [16, 86.2], [18.7, 85], ...back(ROAD.slice(12, n - 1)), ...back(BANK).slice(2)]), y: high([[0, 28, 17.7], [6.5, 28, 17.98], [2, 31, 17.95], [8, 32, 18.02], [6, 35, 18.05], [8.5, 40, 18.1], [8, 48, 18.1], [8, 55, 18.02], [0, 60, 18], [10, 60, 18.02], [4, 64, 18.02], [10, 67, 18.1], [11.5, 72, 18.2], [13.5, 76, 18.25], [15, 80, 18.32], [15.5, 83, 18.48], [17, 85.4, 18.75]]) },
    { name: 'Under the ice plants', pave: DIRT, edge: DIRT, ring: lay([...BANK, ...back(ROAD.slice(1, 13))]), y: 17.7 },
    { name: 'Cliff House, foot of the stair', pave: SLABS, edge: face, ring: lane(-48, -47.2), y: 17.62 },
    { name: 'Cliff House, under the lowest flight', pave: face, edge: face, ring: lane(-47.7, -41.2), y: slope(-47.7, -41.2, 17.42, 20.62) },
    { name: 'Cliff House, lower landing', pave: CAST, edge: face, ring: lane(-41.3, -37.8), y: 20.85 },
    { name: 'Cliff House, under the middle flight', pave: face, edge: face, ring: lane(-37.9, -32.9), y: slope(-37.9, -32.9, 20.6, 23.1) },
    { name: 'Cliff House, upper landing', pave: CAST, edge: face, ring: lane(-33, -31.3), y: 23.35 },
    { name: 'Cliff House, under the upper flight', pave: face, edge: face, ring: lane(-31.4, -27), y: slope(-31.4, -27, 23.1, 25.65) },
    { name: 'Forecourt of the Cliff House', pave: CAST, edge: face, ring: lay([[9.2, -12.3], [9.2, -20.2], [9.8, -21], [12.2, -23.6], [14, -25.8], [14.8, -27.2], [19.2, -27.2], [22.55, -34.2], [24.2, -34.2], [24.2, -36], [25.2, -36], [25.6, -33.2], ...back(WALK.slice(0, 11)).map(([u, v]) => [u - 0.1, v]), [20.6, -22.8], [18.35, -22.8], [18.35, -12.3]]), y: 25.78 },
    { name: 'Forecourt, strip along the wall', pave: CAST, edge: face, ring: lay([...back(WALK.slice(4, 12)).map(([u, v]) => [u - 0.12, v]), ...WALK.slice(4, 12).map(([u, v]) => [u - 0.85, v - 0.42])]), y: 26.02 },
    { name: 'Cliff House, way to the bridge', pave: CAST, edge: face, ring: lay([[24.5, -36], [29.3, -36], [30.4, -35.4], [29.6, -33.4], [27.2, -34], [25.6, -33.2]]), y: high([[24.5, -34.5, 25.8], [25.5, -34.5, 25.95], [26.5, -34.8, 26.45], [27.4, -35, 26.95], [29, -35.2, 27.1], [30.4, -34.6, 27.12], [24.5, -36, 25.8], [27, -36, 26.75]]) },
  ],
  walls: [{ line: RIGHT.map(([u, v]) => at(u, v)), top: RIGHT.map(p => p[2] + 0.12), thick: 0.22, pave: face }],
  steps: [
    ...[1, -1].map(s => ({ line: [W(s * 12.8, 92.2), W(s * 12.8, 90.5)], wide: 8.9, foot: 113.12, head: 113.84, n: 5, stone: 'concrete' })),
    { line: [at(14.7, -47.75), at(17.35, -41.3)], wide: 2.3, foot: 17.62, head: 20.85, n: 19, stone: 'concrete' },
    { line: [at(18.05, -37.8), at(18.05, -33)], wide: 2.35, foot: 20.85, head: 23.35, n: 15, stone: 'concrete' },
    { line: [at(17.95, -31.3), at(17.1, -27.2)], wide: 2.3, foot: 23.35, head: 25.78, n: 15, stone: 'concrete' },
    { line: [at(18.3, -15.2), at(19, -15.2)], wide: 5.4, foot: 25.78, head: 26.1, n: 2, stone: 'concrete' },
  ],
  drop: [{ ring: lie([[-56, 50.4], [56, 50.4], [56, 95], [48, 106], [-48, 106], [-56, 95]]), what: ['paths', 'steps', 'lots'] }, { ring: [...beside(5), ...back(beside(-5))], what: ['lots'] }, { ring: lay([[-38, -18], [-14, -60], [13, -60], [17.5, -50.5], [27, -39], [34, -36.5], [33, -33], [21, -21.5], [24.6, -18.8], [24.6, -17], [19.5, -14], [22.5, -2], [18.5, 10], [17, 24], [15.6, 60], [18, 78], [37, 82], [38, 86], [20, 92], [12, 90], [-14, 68], [-38, 20]]), what: ['paths', 'steps', 'lots'] }],
};
