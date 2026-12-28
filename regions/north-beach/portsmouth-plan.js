// Portsmouth Square as people used it until June 2026, when it was closed to be rebuilt (reopening planned for 2028). The laser survey of 2023 and photographs of 2007 to 2022 show this state, and the rest of the city shows 2023 too.
// Plain numbers for the ground (ground.js), trees, benches (things.js), the buildings (portsmouth-*.js) and for those who send people here (TABLES, TAICHI, LOOKERS).
// Frame: x metres east along Clay Street, z metres south along Kearny Street, from (1258, 731). Heights over the sea.
const X = 1258, Z = 731, A = 0.16389, C = Math.cos(A), S = Math.sin(A), r2 = v => +v.toFixed(2);
export const SQUARE = [X, Z, A], at = (x, z) => [r2(X + x * C + z * S), r2(Z - x * S + z * C)];
export const turn = (dx, dz) => +(((Math.atan2(dx * C + dz * S, dx * S - dz * C) * 180 / Math.PI) + 360) % 360).toFixed(1); // a direction of the square as degrees clockwise from north
const M = P => P.map(p => at(...p)), Y = P => P.map(([x, z, y]) => [...at(x, z), y]);
const along = L => x => { let i = 1; while (i < L.length - 1 && x > L[i][0]) i++; const [a, p] = L[i - 1], [b, q] = L[i]; return p + (q - p) * (x - a) / (b - a); };
export const upper = along([[-31, 18.7], [-27.5, 18.55], [-25, 18.48], [-5, 17.87], [0, 17.77], [3.3, 17.69]]); // the upper plaza falls gently to the east
export const lower = (x, z) => z > 15 ? 15.1 + Math.max(0, 17 - x) * 0.033 : z < -5 ? 15.13 - (x > 0 ? 0.0115 : 0.052) * x : 15.09; // the lower terrace
export const HALL = 18.19; // floor of the pavilion
// The footbridge: height of its deck along the square's x, where it begins and ends, its posts with lanterns.
export const deck = along([[-7.2, 18.57], [-6, 18.62], [0, 18.75], [8, 18.92], [14, 19.03], [20, 19.13], [26, 19.23], [30, 19.21], [34, 19.14], [42, 18.99], [50, 18.82], [58, 18.8]]), DECK = [-7.2, 50.3], POSTS = [-5.6, 2.1, 9.75, 17.4, 25.05, 32.7, 40.35, 47.9];

// ---- ground ----
const slab = { stone: 'concrete', colour: '#605e59', size: [1.33, 1.33], vary: 0.18, from: at(-5.75, 1.3), turn: -9.39 }, plaza = { ...slab, bands: { every: 5.32, wide: 0.3, colour: '#7f7c74', both: true } }, bed = { pave: 'mulch', only: 'lot' }, granite = { edge: { stone: 'granite', size: [0.9, 0.45], bond: 'running' } };
const oct = (x, z, a, b, k) => [[x - a, z - b + k], [x - a + k, z - b], [x + a - k, z - b], [x + a, z - b + k], [x + a, z + b - k], [x + a - k, z + b], [x - a + k, z + b], [x - a, z + b - k]], round = (x, z, r, n = 14) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), z + r * Math.sin(i / n * 2 * Math.PI)]);
const surface = (xs, zs, f) => Y(xs.flatMap(x => zs.map(z => [x, z, r2(f(x, z))])));
export const PLANTERS = [[-14.6, -0.5], [-10.4, -0.5], [-14.6, 9], [-10.2, 9]], COURT = [8.2, -30.25], SAND = [9.8, 22, 3.6];
export const areas = [
  { name: 'Portsmouth Square, lower terrace, north', ring: M([[-7.2, -38.2], [20.9, -38.2], [20.9, -14.5], [18.9, -14.5], [18.9, -5.2], [-7.2, -5.2]]), y: surface([-7, 0, 20.9], [-38, -5.2], lower), pave: slab },
  { name: 'Portsmouth Square, lower terrace, middle', ring: M([[3.4, -5.3], [18.9, -5.3], [18.9, 15.1], [3.4, 15.1]]), y: 15.09, pave: slab },
  { name: 'Portsmouth Square, lower terrace, south', ring: M([[3.4, 15], [18.9, 15], [18.9, 15.9], [21.4, 15.9], [21.4, 36.6], [3.4, 36.6]]), y: surface([3.4, 17, 21.4], [15, 36.6], lower), pave: slab },
  { name: 'Portsmouth Square, way in from Clay Street', ring: M([[3.4, 36.5], [14.5, 36.5], [14.5, 41.2], [3.4, 41.2]]), y: Y([[3.4, 36.5, 15.55], [14.5, 36.5, 15.18], [3.4, 41.2, 15.5], [14.5, 41.2, 14.25]]), pave: slab },
  { name: 'Portsmouth Square, court', ring: M(oct(...COURT, 5.4, 4.7, 2.2)), pave: { stone: 'concrete', colour: '#85827b', size: 0 } },
  { name: 'Portsmouth Square, inner court', ring: M(oct(...COURT, 5.05, 4.35, 2.05)), pave: { stone: 'concrete', colour: '#58504a', size: 0, vary: 0.2 } },
  { name: 'Portsmouth Square, medallion', ring: M(round(...COURT, 1.75, 20)), pave: { stone: 'concrete', colour: '#85827b', size: 0 } },
  { name: 'Portsmouth Square, medallion, field', ring: M(round(...COURT, 1.5, 20)), pave: { stone: 'concrete', colour: '#58504a', size: 0 } },
  { name: 'Portsmouth Square, upper plaza', ring: M([[-37, -37.2], [-7.2, -37.2], [-7.2, -5.2], [5.4, -5.2], [5.4, -3.3], [3.3, -3.3], [3.3, 36.7], [-37, 36.7]]), y: surface([-37, -31, -27.5, -25, -15, -5, 0, 3.3], [-37.2, 0, 36.7], x => upper(Math.max(-31, x))), pave: plaza, edge: { stone: 'concrete', size: [2.4, 1.2] } },
  ...[[-37.2, -24.1], [-15.3, -5.2]].map(([a, b], i) => ({ name: `Portsmouth Square, floor of the pavilion, ${i ? 'south' : 'north'}`, ring: M([[-15.7, a], [-7.2, a], [-7.2, b], [-15.7, b]]), y: HALL, pave: plaza })),
  { name: 'Portsmouth Square, way to the footbridge', ring: M([[-14.8, -24.1], [-7.2, -24.1], [-7.2, -15.3], [-14.8, -15.3]]), y: Y([[-14.8, -24.1, 18.18], [-14.8, -15.3, 18.18], [-9.7, -24.1, deck(-9.7)], [-9.7, -15.3, deck(-9.7)], [-7.2, -24.1, 18.57], [-7.2, -15.3, 18.57]]), pave: plaza },
  { name: 'Portsmouth Square, ramp of the footbridge', ring: M([[-9.7, -23.02], [-7.15, -23.02], [-7.15, -16.58], [-9.7, -16.58]]), pave: { stone: 'brick', colour: '#6a4a40', bond: 'running', turn: -9.39 } },
  { name: 'Portsmouth Square, way in from Washington Street', ring: M([[-36.5, -41], [-30.8, -41], [-30.8, -37.1], [-36.5, -37.1]]), y: Y([[-36.5, -41, 18.35], [-30.8, -41, 18.2], [-30.8, -37.1, 18.69], [-36.5, -37.1, 18.7]]), pave: slab },
  { name: 'Portsmouth Square, way in from Clay Street above', ring: M([[-36.4, 36.6], [-29.2, 36.6], [-29.2, 41.1], [-36.4, 41.1]]), y: Y([[-36.4, 36.6, 18.75], [-29.2, 36.6, 18.63], [-29.2, 41.1, 19.05], [-36.4, 41.1, 19.65]]), pave: slab },
  // beds
  { name: 'Portsmouth Square, green along Walter U. Lum Place', ring: M([[-37, -37.2], [-27.4, -37.2], [-27.4, -28.2], [-30.4, -24.4], [-30.4, -14.1], [-27.3, -11.2], [-27.3, -3.7], [-30.4, -0.6], [-30.4, 12.8], [-37, 12.8]]), y: Y([[-37, -37, 18.75], [-37, -20, 19.2], [-37, 0, 19.75], [-37, 12.8, 19.95], [-28, -37, 18.85], [-31, -20, 19.02], [-28, -8, 18.92], [-31, 0, 19.12], [-31, 12.8, 19.15]]), pave: 'lawn', ...granite },
  { name: 'Portsmouth Square, bed behind the restrooms', ring: M([[-37, 12.8], [-34.5, 12.8], [-34.5, 31.6], [-30.6, 31.6], [-30.6, 36.5], [-37, 36.5]]), y: Y([[-37, 12.8, 19.95], [-37, 36.5, 19.6], [-34.5, 12.8, 19.6], [-34.5, 31.6, 19.3], [-30.6, 36.5, 19]]), ...bed, ...granite },
  { name: 'Portsmouth Square, green with the pines', ring: M(oct(-24.7, -19.5, 2.8, 4, 0.9)), up: 0.3, pave: 'lawn', ...granite },
  { name: 'Portsmouth Square, green with the stone', ring: M(oct(-20.8, 26.2, 2.6, 4, 0.7)), up: 0.3, pave: 'lawn', ...granite },
  { name: 'Portsmouth Square, bed over the terrace wall', ring: M([[-7.15, -5.2], [5.35, -5.2], [5.35, -3.35], [-7.15, -3.35]]), y: Y([[-7.1, -4, 17.86], [-2.5, -5, 17.6], [0, -5, 17.42], [2.5, -5, 17.2], [5.3, -5, 17], [3, -3.4, 17.5], [-2.5, -3.4, 17.78]]), ...bed },
  { name: 'Portsmouth Square, white stones round the figure', ring: M([[-12.2, 13.75], [-9.75, 16.2], [-12.2, 18.65], [-14.65, 16.2]]), pave: { stone: 'concrete', colour: '#96938b', size: 0 } },
  { name: 'Portsmouth Square, sunken bed', ring: M([[-5.2, 10.6], [0.6, 10.6], [0.6, 14.4], [-5.2, 14.4]]), y: 17.57, ...bed, ...granite },
  ...PLANTERS.map(([x, z], i) => ({ name: `Portsmouth Square, planter ${i + 1}`, ring: M(round(x, z, 1.25, 8)), up: 0.4, ...bed, ...granite })),
  { name: 'Portsmouth Square, bed north of the stairs', ring: M([[-7.3, -2.7], [2.6, -2.7], [2.6, 1.7], [-7.3, 1.7]]), up: 0.14, ...bed, ...granite },
  { name: 'Portsmouth Square, bed south of the stairs', ring: M([[-7.3, 6.8], [2.6, 6.8], [2.6, 14.6], [-7.3, 14.6]]), up: 0.14, ...bed, ...granite },
  { name: 'Portsmouth Square, upper playground', ring: M([[-13, 21], [-8.9, 16.7], [3.25, 16.7], [3.25, 36.6], [-9.2, 36.6], [-13, 33]]), pave: { stone: 'rubber', colour: '#465058', size: [0.6, 0.6], vary: 0.2 } },
  { name: 'Portsmouth Square, slope beside the stairs, north', ring: M([[3.4, -3.3], [5.4, -3.3], [5.4, -5.2], [9.2, -5.2], [13.4, -3.2], [13.4, 1.95], [3.4, 1.95]]), y: Y([[3.5, -3, 17.1], [5, -5, 17], [5, 1.5, 17.15], [8, -4.8, 15.95], [8, 0, 16.85], [10.5, 0, 16.1], [10.5, -4, 15.8], [13.4, 1.9, 15.4], [13.4, -3, 15.4]]), ...bed },
  { name: 'Portsmouth Square, slope beside the stairs, south', ring: M([[3.4, 6.45], [13.4, 6.45], [14, 10.5], [13.4, 15], [3.4, 15]]), y: Y([[3.5, 6.6, 17.1], [3.5, 15, 16.4], [7.5, 6.6, 16.7], [7.5, 15, 16.3], [10.5, 7.5, 15.95], [10.5, 14, 15.95], [13.4, 6.6, 15.35], [13.8, 14.8, 15.45]]), ...bed },
  { name: 'Portsmouth Square, landing', ring: M([[5.6, 1.95], [8.35, 1.95], [8.35, 6.45], [5.6, 6.45]]), y: 16.74, pave: slab },
  { name: 'Portsmouth Square, ramp of the lower playground', ring: M([[3.4, 15], [9.6, 15], [9.6, 18.2], [7.4, 18.2], [6.2, 19.6], [6.2, 27], [3.4, 27]]), y: Y([[3.4, 15, 16.4], [9.6, 15, 16.35], [9.6, 18.2, 16.3], [5, 19.5, 16.25], [3.4, 23.5, 16], [6.2, 23.5, 16], [3.4, 27, 15.57], [6.2, 27, 15.5]]), pave: { ...slab, size: 0 } },
  { name: 'Portsmouth Square, sand', ring: M(round(...SAND, 16)), y: 14.98, pave: 'sand' },
  { name: 'Portsmouth Square, floor of the lower playground', ring: M([[5, 27.6], [14.6, 27.6], [14.6, 33.4], [5, 33.4]]), pave: { stone: 'rubber', colour: '#5a4a42', size: [0.6, 0.6], vary: 0.2 } },
  // towards the streets
  { name: 'Portsmouth Square, bank on Clay Street', ring: M([[-29.2, 36.7], [3.4, 36.7], [3.4, 41.2], [-29.2, 41.2]]), y: Y([[-29, 36.7, 18.7], [-16, 36.7, 18.2], [-6, 36.7, 17.8], [3.4, 36.7, 17], [-29, 41.2, 18.75], [-16, 41.2, 17.65], [-6, 41.2, 16.55], [3.4, 41.2, 15.5]]), ...bed },
  { name: 'Portsmouth Square, bank on Clay Street below', ring: M([[14.5, 36.6], [25.3, 36.6], [25.3, 41.2], [14.5, 41.2]]), y: Y([[14.5, 36.6, 15.05], [21.4, 36.6, 14.6], [25.3, 36.6, 13.3], [14.5, 41.2, 14.4], [25.3, 41.2, 13.1]]), ...bed },
  { name: 'Portsmouth Square, bank on Kearny Street, north', ring: M([[20.9, -38.2], [25.3, -38.2], [25.3, -14.5], [20.9, -14.5]]), y: Y([[20.9, -38.2, 14.6], [20.9, -14.5, 14.5], [25.3, -38.2, 13.15], [25.3, -14.5, 13.05]]), ...bed },
  { name: 'Portsmouth Square, bank on Kearny Street, south', ring: M([[21.4, 15.9], [25.3, 15.9], [25.3, 36.6], [21.4, 36.6]]), y: Y([[21.4, 15.9, 14.5], [21.4, 36.6, 14.6], [25.3, 15.9, 13.1], [25.3, 36.6, 13.3]]), ...bed },
  { name: 'Portsmouth Square Garage, drive', ring: M([[18.9, -14.5], [25.4, -14.5], [25.4, 15.9], [18.9, 15.9]]), y: Y([[18.9, -14.4, 11.85], [18.9, 15.8, 11.9], [25.4, -14.4, 12.25], [25.4, 15.8, 12.32]]), pave: { stone: 'concrete', colour: '#6f6c66', size: [3, 3] }, only: 'lot' },
  { name: 'Portsmouth Square Garage, island', ring: M([[19.2, -2.1], [24.6, -2.1], [24.6, 1.6], [19.2, 1.6]]), y: 12.62, ...bed },
];
export const steps = [{ line: M([[5.6, 4.2], [3.3, 4.2]]), wide: 4.45, foot: 16.74, head: 17.74, n: 6, stone: 'concrete' }, { line: M([[11.7, 4.2], [8.35, 4.2]]), wide: 4.45, foot: 15.1, head: 16.74, n: 10, stone: 'concrete' }];
export const drops = [{ ring: M([[-36.8, -37], [25, -37], [25, 40.8], [-36.8, 40.8]]), what: ['steps', 'paths', 'lots', 'pits'] }];

// ---- the pavilion: rows of columns under the eaves and under the ridge of its two halls [x, z] ----
export const HALLS = [{ s: 1, z0: -15.2, z1: -5.2, rows: [-14.7, -10.4, -6.1], inner: [-14.7, -7.9] }, { s: -1, z0: -24, z1: -36.8, rows: [-24.7, -28.5, -32.3, -36.1], inner: [-24.7, -34.1] }];
export const COLUMNS = HALLS.flatMap(h => [...h.rows.flatMap(z => [[-15.3, z], [-8.95, z]]), ...h.inner.flatMap(z => [[-13.75, z], [-10.55, z]])]);

// ---- the figure with the torch, lamps [x, z, height of the ground], railings [[x, z, height of the ground], [the other end]] ----
export const STATUE = [-12.2, 16.2];
export const LAMPS = [...[[-27.2, -12.9], [-27.2, -2.4], [-25.4, 13.2], [-10, 13.1], [-5.6, 1.1], [-17.4, 32.6], [-18.2, -35.4], [-24.9, 21.4]].map(([x, z]) => [x, z, r2(upper(x))]), ...[[13.2, 1.7], [13, 6.7], [13.3, -7], [18.35, 9.7], [18.35, 3.3], [10.4, 16.2], [0.3, -12.4], [2, -35.2], [17.8, -33.2]].map(([x, z]) => [x, z, r2(x === 10.4 ? 16.3 : lower(x, z))])];
export const RAILS = [[[-7.45, -37.1, HALL], [-7.45, -24.35, HALL]], [[-7.45, -15.1, HALL], [-7.45, -5.35, HALL]], [[-7.1, -3.1, 17.93], [3.1, -3.1, 17.7]], [[3.15, -3, 17.7], [3.15, 1.75, 17.7]], [[3.15, 6.65, 17.7], [3.15, 36.5, 17.7]], [[18.68, -14.3, 15.09], [18.68, 15.7, 15.09]], [[20.7, -37.9, 14.9], [20.7, -14.6, 14.9]], [[21.2, 16.1, 15.08], [21.2, 36.3, 15.08]]];

// ---- trees: places, heights and crowns from the scan, kinds after photographs ----
const T = (species, l) => l.map(([x, z, h, r]) => ({ species, at: at(x, z), h, r }));
export const trees = [
  ...T('pine', [[-29, -40, 7.7, 4.2], [-19.5, -40, 8.8, 4], [-25, -21.5, 11, 3.6], [-24, -17.8, 10.4, 3.2]]), ...T('ficus', [[-33.5, -24, 9.9, 4.6], [-33, -15, 10.4, 5], [-31.6, -7, 9.1, 4.4], [-18, 39.2, 9.3, 3.8], [-12, 39.6, 9.6, 4.2], [-5.6, 39.2, 10.6, 4.2], [-34, 34.6, 8.3, 4.4]]),
  ...T('broadleaf', [[-30.4, -31, 7.7, 3.8], [-33, 2.4, 6.7, 3.6], [-32.6, 9.6, 6.1, 3.2], [-26.4, 39.6, 8.6, 2.4], [9.7, 39.6, 8, 3], [18.4, 38.8, 10.5, 4], [22.6, -27, 8.6, 4.2], [23.2, -35.6, 7.9, 3.4], [22.6, -15.6, 7.4, 2]]), ...T('plum', [[...PLANTERS[1], 4.4, 1.9], [-4, -0.7, 4.1, 1.8], [0.5, -0.7, 4.6, 1.9], [-4, 8.6, 5, 2.6], [1, 8.8, 5.6, 2.6], [8.4, -2.6, 6.3, 3.4], [22, -0.3, 6, 2.5]]),
  ...T('pittosporum', [[-1.6, -14.4, 5.2, 2.2], [11.4, 11.8, 7, 3.4], [16.6, 18.8, 6, 2.8], [23.2, 18.4, 5.5, 2.4], [23.4, 26, 4.4, 2]]), ...T('olive', [[-21.4, 27.4, 4.5, 2.7]]),
  ...T('shrub', [...[-28, -26, -24, -22, -20, -18, -16.4].map(x => [x, 37.7, 1.35, 1.05]), ...[14.4, 16.4, 18.4, 20.4, 22.4, 24.4, 26.4, 28.4].map(z => [-35.7, z, 1.3, 1]), ...[-36, -33.4, -30.8, -28, -25.4, -21, -17.4].flatMap(z => [[22.4, z, 0.8, 0.9], [24.3, z + 1.2, 0.7, 0.8]]), ...[17.4, 20, 22.6, 25.4, 28, 30.6, 33.2, 35.6].flatMap(z => [[22.6, z, 0.8, 0.9], [24.4, z + 1.2, 0.7, 0.8]]),
    [4.6, -2.4, 0.9, 0.8], [6.4, -4.3, 1, 0.9], [6.6, -1.4, 1.1, 1], [8.6, 0.6, 0.9, 0.9], [10.6, -1.2, 1.1, 1], [11.6, -3.4, 0.9, 0.9], [12.2, 0.8, 0.8, 0.8], [5, 8, 1.1, 1], [7, 7.6, 0.9, 0.8], [6.4, 11, 1.2, 1.1], [9, 9.4, 1.1, 1], [9.2, 13, 1.2, 1.1], [12.2, 8.6, 0.9, 0.9], [12.6, 13.4, 0.9, 0.9], [-5.6, 12.6, 0.9, 0.9], [-2.4, 12.8, 1, 1], [0.6, 12.6, 0.9, 0.9], [20.4, -0.2, 0.9, 0.8], [23.6, 0.4, 0.9, 0.8]])];
export const bare = [[-30, -30], [-30, -14], [-30, 2], [-30, 18], [-33, 33], [-15, -30], [-15, -14], [-15, 2], [-15, 18], [-15, 34], [0, -30], [0, -14], [0, 2], [0, 18], [0, 34], [14, -30], [14, -14], [14, 2], [14, 18], [14, 33], [22, -27], [22, 24]].map(([x, z]) => [...at(x, z), 10.5]); // the guessed trees of the rules make way

// ---- benches [x, z, the way one looks from them] ----
const E = [1, 0], W = [-1, 0], N = [0, -1], O = [0, 1];
export const BENCHES = [...[-32.6, -30.6, -28.7].map(z => [-26.75, z, E]), [-28.7, -25.6, [0.8, 0.6]], ...[-10.3, -8.3, -6.3, -4.4].map(z => [-26.65, z, E]), [-28.6, -1.6, [0.8, 0.6]], ...[1.6, 3.6, 5.6, 7.6].map(z => [-29.75, z, E]), ...[-3.2, -1.2, 0.8].flatMap(x => [[x, 2.35, O], [x, 6.05, N]]), [-8.6, -0.5, E], [-10.4, 1.3, O], [-16.4, -0.5, W], [-14.6, -2.3, N], [-16.4, 9, W], [-14.6, 10.8, O], [-8.35, 9.6, E],
  [-4.7, 16.1, O], [1.4, 16.1, O], [-13.5, 23.4, E], [-13.5, 29.2, E], ...[-7, -5, -3, -1].map(x => [x, 36.1, N]), ...[-25.4, -23.4, -20.4].map(x => [x, 36.2, N]), ...[1.9, 3.8, 5.7].map(x => [x, -9, N]), ...[-4.6, -2.7, -0.8].map(z => [13.95, z, E]), ...[-13.2, -11.3, -9.4, -7.5, -5.6, -3.7, -1, 9.6, 11.5, 13.4].map(z => [17.35, z, W]), [-2.9, -32, E], [-2.9, -30, E], ...[-11.5, -9.6, -7.7].map(z => [-3.85, z, E]), ...[5.3, 7.3, 9.3, 11.3].map(x => [x, 34.3, N])];
export const benches = BENCHES.map(([x, z, d]) => ({ what: 'bench_wood', at: at(x, z), turn: turn(...d) }));

// ---- where people play. on: 'board' (a board on two crates), 'folding' (a folding table) or 'block' (one of the four rough granite blocks); what: cards or xiangqi, Chinese chess; a: the table's turn in the square; seats: [angle around the table, distance, kind]; then the angles at which people look on. Up to fifty play cards here, about thirty sit at the chess boards or stand around them.
const TOP = { board: 0.55, folding: 0.71, block: 0.47 }, SEAT = { chair: 0.44, stool: 0.42, crate: 0.29 }; // heights of tables and seats
const four = (a, d, b = a) => [[0, d, a], [90, d, b], [180, d, a], [270, d, b]], PLAY = [
  ['cards', 'folding', -12.15, -9.5, 8, four('chair', 0.78, 'stool')], ['cards', 'board', -12.3, -12.7, -20, [[0, 0.86, 'stool'], [90, 0.89, 'crate'], [180, 0.86, 'stool'], [270, 0.89, 'crate']]], ['xiangqi', 'board', -9.75, -11.6, 4, [[0, 0.89, 'stool'], [180, 0.89, 'stool']]],
  ['cards', 'folding', -12.1, -32.1, -6, four('chair', 0.78)], ['cards', 'board', -12.2, -28.4, 25, four('stool', 0.89)], ['xiangqi', 'folding', -14.55, -30.3, 0, [[0, 0.7, 'chair'], [180, 0.7, 'chair']]],
  ['cards', 'board', -20.4, -13.2, 12, [[0, 0.89, 'chair'], [64, 0.97, 'crate'], [116, 0.97, 'crate'], [180, 0.89, 'chair'], [244, 0.97, 'crate'], [296, 0.95, 'stool']]], ['cards', 'board', -19.4, -27.6, 35, four('chair', 0.89, 'crate')], ['xiangqi', 'board', -12.5, -0.5, 0, [[0, 0.89, 'stool'], [180, 0.89, 'crate']], [38, 142, 218]],
  ['cards', 'folding', -12.4, 6.1, 15, four('chair', 0.78, 'stool')], ['xiangqi', 'board', -24.4, -7.3, 90, [[0, 0.89, 'stool'], [180, 0.89, 'stool']]], ['xiangqi', 'block', 4, -33.3, 0, [[0, 1.08, 'stool'], [180, 1.08, 'stool']]],
  ['cards', 'block', 12.4, -33.3, 0, four('stool', 1.08, 'crate')], ['cards', 'block', 4, -27.2, 0, four('chair', 1.08)], ['xiangqi', 'block', 12.4, -27.2, 90, [[0, 1.08, 'chair'], [180, 1.08, 'stool']]], ['cards', 'folding', 8.4, -12.3, -10, four('chair', 0.78)], ['xiangqi', 'board', 15.15, -10.4, 90, [[0, 0.89, 'stool'], [180, 0.89, 'stool']]]];
export const TABLES = PLAY.map(([what, on, x, z, a, seats, who = what === 'cards' ? [45, 225] : [70, 110, 250]], i) => { const y = z < -5 && x > -7 ? lower(x, z) : z < -5 && x > -15.7 && x < -7 ? HALL : upper(x), place = (deg, d) => { const t = (a + deg) * Math.PI / 180; return [x + d * Math.sin(t), z + d * Math.cos(t)]; }; return { n: i + 1, what, on, x, z, a, y: r2(y), top: TOP[on], seats: seats.map(([deg, d, kind]) => { const [p, q] = place(deg, d); return { x: p, z: q, a: a + deg, kind, h: SEAT[kind] }; }), lookers: who.map(deg => { const [p, q] = place(deg, 1.25); return { x: p, z: q, look: [x - p, z - q] }; }) }; });
// The same for others, in the axes of the city: x, z of the table, height of its top over the sea; seats [x, z, the way one looks in degrees clockwise from north, height of the seat over the ground]; lookers [x, z, the way they look].
export const PLAYERS = TABLES.map(t => ({ n: t.n, what: t.what, at: at(t.x, t.z), ground: t.y, top: r2(t.y + t.top), seats: t.seats.map(s => [...at(s.x, s.z), turn(t.x - s.x, t.z - s.z), s.h]), lookers: t.lookers.map(l => [...at(l.x, l.z), turn(...l.look)]) }));
export const TAICHI = [{ where: 'Portsmouth Square, upper plaza', at: at(-20.6, 3), ground: r2(upper(-20.6)), look: turn(1, 0), rows: 4, across: 4, gap: 1.9 },
  { where: 'Washington Square, lawn east of the trees', at: [866, 58], ground: 25.29, look: turn(1, 0), rows: 4, across: 6, gap: 1.9 }, { where: 'Washington Square, lawn west of the trees', at: [822, 74], ground: 23.71, look: turn(1, 0), rows: 4, across: 4, gap: 1.9 }]; // groups in the morning; look: the way all of them look; both lawns are free of trees within 9 m
