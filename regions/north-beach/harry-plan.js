// Harry Bridges Plaza between the two roadways before the Ferry Building, its platforms and crossings, and the promenade on the city's side of the street: every place and height.
// u runs along the front of the building to the south-east, v away from it towards the city, 0 is the middle of its tower. Heights and curbs: raw laser points of 2023; paving, stripes and bars: aerial photograph c196165251 (2026),
// whose camera was solved against the laser points to 0.1 m. Beyond u -50 and 60 trees hide the paving: there the pattern goes on as in the middle.
export const AT = [2288.6, 658.1], TURN = -0.9322;
const { PI, abs, cos, hypot, max, min, round, sin } = Math, c = cos(TURN), s = sin(TURN), mm = v => round(v * 1000) / 1000, clamp = (x, a, b) => min(b, max(a, x));
export const world = (u, v) => [mm(AT[0] + u * c + v * s), mm(AT[1] - u * s + v * c)];
export const AXIS = 143.4; // bearing of u, clockwise from north
// a line that is known at some u
const line = L => u => { let i = 1; while (i < L.length - 1 && u > L[i][0]) i++; const [a, b] = [L[i - 1], L[i]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); };
const run = (f, a, b, step = 4) => { const n = Math.ceil(abs(b - a) / step); return Array.from({ length: n + 1 }, (_, i) => { const u = a + (b - a) * i / n; return [u, f(u)]; }); };

// ---- curbs as the laser sees them: the island towards the building, along the tracks on both sides, towards the city; the building's sidewalk; the far side
export const EAST = line([[-104, 37.8], [-76, 37], [-60, 36.65], [-30, 36.75], [0, 36.85], [15, 36.85], [22, 36.8], [28, 36.6], [34, 36.85], [55, 37.15], [70, 37.1], [84, 36.75], [97, 36.2]]);
export const TRACK = line([[-104, 42.6], [-50, 42.5], [-36, 42.6], [60, 42.6], [68, 42.45], [76, 42], [84, 41.2], [97, 39.7]]), INNER = line([[-97, 50], [-44, 50], [-20, 50.15], [36, 50.15], [52, 50.3], [60, 50.3], [68, 50.1], [76, 49.4], [84, 48.3], [97, 46.5]]);
export const WEST = line([[-97, 55], [-94, 57.2], [-90, 59.6], [-86, 61.1], [-76, 63.8], [-68, 66], [-60, 68.25], [-52, 70.25], [-44, 72.2], [-36, 73.8], [-29.2, 74.8], [-20, 75.9], [-13.8, 76.45], [-6.2, 76.8], [0, 76.85], [6.2, 76.65], [12, 76.35], [18, 75.95], [27, 75], [36, 73.6], [44, 71.95], [52, 69.95], [60, 67.7], [68, 65.2], [76, 62.4], [84, 59.4], [97, 54.4]]);
const FRONT = line([[-31, 22.35], [-27, 22.6], [-20, 25.35], [0, 25.55], [20, 25.35], [25, 22.7], [31, 22.4]]);
export const FAR = line([[-98, 74.3], [-60, 81.8], [-33.5, 86.1], [-18.8, 86.7], [-5, 88.1], [8, 88.2], [16, 88.1], [20, 87.5], [28, 86.8], [40, 85.2], [48, 84], [56, 82.4], [65.4, 80.5], [84, 77.2], [97, 73.5]]);
// ---- heights: smooth surfaces fitted to the laser ground (middle error 9 to 12 mm, 95 percent within 27 mm)
const fit = (A, v0) => (u, v) => { const x = clamp(u, -90, 92) / 50, y = (v - v0) / 10; return A.reduce((h, R, j) => h + y ** j * R.reduce((q, a, i) => q + a * x ** i, 0), 0); };
const rails = fit([[3.2748, 0.086, 0.1606, 0.0083, -0.0402], [0.2073, -0.0664, -0.1536, 0.0159, 0.0271], [0.1022, -0.039, -0.065, 0.0139, 0.0038]], 46), road = fit([[2.9276, 0.1538, 0.137, -0.0391, -0.0158], [0.2884, 0.104, -0.1758, -0.0337, 0.0839], [-0.0607, 0.0893, 0.1971, -0.0205, -0.0969]], 31);
const field = fit([[3.3638, 0.0653, 0.078, 0.0101, -0.0188], [-0.1507, -0.0433, -0.1644, 0.0232, 0.0626], [0.0096, -0.0271, -0.0262, 0.0441, 0.0283]], 55);
export const plaza = (u, v) => field(u, v) + (rails(u, 50.2) + 0.1 - field(u, 50.2)) * clamp((58 - v) / 7.8, 0, 1); // a curb of 10 cm along the tracks
export const strip = (u, v) => { const a = road(u, 36.8) + 0.12, b = rails(u, 42.5) + 0.1, t = clamp((v - EAST(u)) / (TRACK(u) - EAST(u)), 0, 1); return a + (b - a) * t; };

// ---- what stands on it
export const PYLONS = [[-24.16, 63.36, 3.5], [33.18, 63.39, 3.6]]; // middle, height of the first step; the ground falls by 0.22 m from one side of the base to the other
export const TREADS = [6.5, 6.04, 5.58, 5.12], TABLE = 4.65; // half widths of the four steps and of the platform on them
const octagon = ([u, v], r) => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * PI / 4, R = r / cos(PI / 8); return [u + R * cos(a), v + R * sin(a)]; });
export const ROOFS = [{ s: -1, top: 7.92, post: 6.15 }, { s: 1, top: 8.1, post: 5.65 }]; // both platforms are the same, turned about [0, 46.4]: the high side at the tracks, the low one 4 m away; height of the high side, distance of the posts from the middle
export const POSTS = Array.from({ length: 8 }, (_, i) => 20 + i * 4.43); // along the platform from the crossing on
export const spin = (k, u, v) => k > 0 ? [u, 46.4 + v] : [-u, 46.4 - v]; // a place on platform k: along it from the crossing, and across from the middle between the tracks
export const RAMP = { foot: 40.4, head: 50.2, end: 53.7, v: [6.35, 7.5], deck: [4.1, 7.5], rise: 0.72 }; // to the raised end for wheelchairs
export const HOOPS = [ // rails of black pipe: from, to
  ...[-1, 1].flatMap(k => [...[[13.8, 16.1], [16.35, 19.2], [19.4, 22.3], [22.5, 25.45], [25.65, 28.6], [28.8, 31.75], [31.95, 34.9], [35.1, 38.05]].map(([a, b]) => [spin(k, a, 7.15), spin(k, b, 7.15)]), [spin(k, 13.9, 4.1), spin(k, 16.3, 4.1)]]),
  ...[42.15, 50.95].flatMap(v => [[[-5.95, v], [-3.15, v]], [[3.25, v], [6.05, v]]]),
];
export const BALLS = [[-59.1, 67.4], [-50.4, 69.7], [-41.7, 71.6], [-33.1, 73.3], [-24.2, 74.5], [-14.5, 75.2], [-4.8, 75.7], [24.4, 74.3], [33.2, 72.9], [41.8, 71.4], [50.5, 69.5], [59.3, 67.1], [67.8, 64.3]].map(([u, v]) => [u, min(v, WEST(u) - 1), 0.56]);
export const BOLLARDS = [[6.4, 74.1], [8.3, 73.9], [10.2, 73.6], [12.1, 73.35], [14, 73.1], [15.8, 72.8], ...Array.from({ length: 6 }, (_, i) => [8.9 + i * 1.9, 90 - i * 0.232])];
export const BENCHES = [-1, 1].flatMap(k => [26.1, 27.6, 34.6, 36.1].map(u => [...spin(k, u, 6.5), k])), TOTEM = [26.6, 39.8], COLUMNS = [[-17, 22.6], [19.6, 23.6]];
export const BIKES = { u: [-47.5, -18.2], v: 51.3, n: 32 }, RACKS = [15.7, 17.1, 18.5, 19.9, 21.3].map(u => [u, 55.8]);
// Signals of the crossing for whoever runs the traffic lights: masts with an arm [foot, end of the arm], posts with lights for walkers.
export const MASTS = [[[-13.8, 23.5], [-13.8, 29.7]], [[26.8, 73.7], [27.5, 79]], [[28.6, 88.6], [28.2, 82]], [[13.4, 38.3], [13.4, 32]]], WALKLIGHTS = [[-4.6, 25], [4.6, 25], [-4.5, 37.5], [4.7, 37.6], [-4.6, 42.1], [4.6, 42.3], [-4.6, 50.9], [4.6, 51], [3.9, 73.2], [18.6, 73.6], [6.3, 89.2], [20.6, 88.4]];
// Plane trees, measured one by one: u, v, height, half width of the crown.
export const PLANES = [[-89.5, 21.6, 7.3, 3.5], [-82.1, 20.4, 8.4, 3.7], [-71.7, 21.2, 8.3, 3.3], [-64.7, 21.2, 9, 3.8], [-54.7, 21.2, 7.8, 3.8], [-46.6, 21.2, 7.6, 3.6], [-37.2, 21.2, 8, 3.2], [49, 20.2, 7.9, 4.1], [58.8, 20.9, 8.9, 4.2], [67.5, 20.8, 7.5, 4], [74.6, 20.7, 6.9, 3.4], [85.2, 20.4, 9, 3.8], [91.3, 21, 8.8, 4],
  [-88.5, 40.6, 8.8, 3.5], [-82.3, 40, 6.7, 3], [-72.3, 39.5, 7.3, 2.9], [-66, 38.6, 8.4, 3.4], [-56.8, 38, 8.9, 3.9], [-45.2, 37.7, 7.7, 3.2], [-39.4, 37.8, 8.9, 3.6], [57.6, 38.9, 8.9, 3.3], [50.4, 38.7, 7.1, 3.9], [66.3, 39.4, 7.2, 3.6], [74.5, 38.6, 8, 3.4], [83.8, 38.4, 9, 3.1], [92.4, 37.8, 8.8, 3.5],
  [-89.2, 54.3, 8.8, 3.5], [-82.7, 55.3, 7.2, 3.2], [-71.1, 52.6, 6.6, 2.6], [-65.9, 54.2, 7.1, 3.1], [-58.4, 53, 9, 2.9], [-47.2, 54, 7.6, 3.1], [-37.1, 53.4, 8.9, 3.6], [49.2, 56.3, 7.3, 3.3], [59.2, 56.2, 7.5, 3.3], [66.9, 56.2, 7.6, 3.3], [75.5, 54.8, 6.3, 2.6], [82.8, 53.9, 8.1, 3.7]];
export const WELLS = PLANES;

// ---- the ground
const on = l => l.map(p => world(...p)), R = (a, b, d, e) => [[a, b], [d, b], [d, e], [a, e]], flat = l => l.map(([u, v, h]) => [...world(u, v), mm(h)]), grid = (f, U, V) => flat(U.flatMap(u => V.map(k => k(u)).filter((v, i, l) => !i || v - l[i - 1] > 0.4).map(v => [u, v, f(u, v)])));
const LIGHT = { stone: 'granite', colour: '#948d84', other: '#877f76', share: 0.4, size: [0.457, 0.914], bond: 'running', vary: 0.3, turn: AXIS, from: world(0, 51.6) }, DARK = { ...LIGHT, colour: '#5c5c5e', other: '#666665', vary: 0.35 }, PALE = { stone: 'granite', colour: '#958e85', size: 0 }, DUSK = { stone: 'granite', colour: '#5b5c5f', size: 0 };
const BEIGE = { stone: 'concrete', colour: '#8b8074', size: 0 }, SLATE = { stone: 'concrete', colour: '#5f584f', size: [0.6, 1.2], turn: AXIS, vary: 0.25 }, TAR = { stone: 'asphalt', colour: '#6b6a68' }, WHITE = { stone: 'concrete', colour: '#c4c2bc', size: 0 }, GREEN = { stone: 'asphalt', colour: '#6a7a5e' }, CURB = { stone: 'granite', colour: '#8f8a81', size: [1.8, 0.4], bond: 'running' }, SETTS = { stone: 'cobble', colour: '#585550', size: [0.1, 0.1], joint: 0.012, vary: 0.4, turn: AXIS };
const SLAB = { stone: 'concrete', colour: '#8f8880', size: [1.52, 1.52], turn: AXIS }, CLAY = { stone: 'brick', colour: '#7a5a51', other: '#6b4c45', share: 0.4, bond: 'herringbone', turn: AXIS + 38 };
const EDGES = [2.45, 7.35, 12.25, 17.15, 22.05, 26.7, 31.15, 35.1, 40, 44.2, 49.5, 52.9, 57.6, 62, 66.5, 71, 75.5, 80, 84.5, 89, 94]; // of the stripes across the plaza, alike on both sides of the middle; the first is light
const STRIPES = [[-EDGES[0], EDGES[0], false], ...EDGES.slice(1).flatMap((b, i) => [[EDGES[i], b, i % 2 === 0], [-b, -EDGES[i], i % 2 === 0]])]; // from, to, dark
const CROSS = [-12.3, 13.1]; // the wide crossing before the tower
const away = (u, v, r) => PYLONS.every(p => max(abs(u - p[0]), abs(v - p[1]), (abs(u - p[0]) + abs(v - p[1])) / Math.SQRT2) > r);
// Bars let into the stripes: rows 2.287 m apart, by turns one bar, a square and a bar, or two halves of long bars that meet the next stripe's; light ones in dark stripes and the other way round.
const inlays = Array.from({ length: 10 }, (_, k) => 54 + 2.287 * k).flatMap((v, k) => STRIPES.filter(q => abs(q[0] + q[1]) < 124).flatMap(([a, b, dark]) => { const w = (b - a) / 4.9; return ((k % 2 === 0) !== dark ? [[0.7, 1.77], [2.35, 2.6], [3.15, 4.2]] : [[0, 1.77], [3.15, 4.9]]).map(([p, q]) => [a + p * w, a + q * w, v, dark]); }))
  .filter(([a, b, v]) => [a, b].every(u => v < WEST(u) - 1.3 && away(u, v, 7.8)) && !(b > 3.4 && a < 18.9 && v > 69.8) && !(a > 38 && b < 54.5 && v < 54.4)).map(([a, b, v, dark]) => ({ ring: on(R(a, v - 0.14, b, v + 0.14)), pave: dark ? PALE : DUSK }));
const star = PYLONS.flatMap(p => { const q = octagon(p, TABLE - 0.06), m = octagon(p, 2.75); return Array.from({ length: 8 }, (_, i) => { const a = q[i], b = q[(i + 1) % 8], k = m[i], l = m[(i + 1) % 8], mid = (x, y, t) => [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t]; return i % 2 ? [mid(a, b, 0.5), l, k] : [a, mid(k, l, 0.5), k]; }); }).map(ring => ({ ring: on(ring), pave: DUSK }));
const base = PYLONS.flatMap(p => [
  { name: 'Harry Bridges Plaza, small setts round a pylon', ring: on(octagon(p, 7.5)), pave: SETTS },
  ...TREADS.map((r, i) => ({ name: `Harry Bridges Plaza, step ${i + 1} of a pylon`, ring: on(octagon(p, r)), y: mm(p[2] + i * 0.15), clip: true, pave: DUSK, edge: { stone: 'granite', colour: '#4a4b4d', size: 0, gloss: 0.5 } })),
  { name: 'Harry Bridges Plaza, platform of a pylon', ring: on(octagon(p, TABLE)), y: mm(p[2] + 0.6), clip: true, pave: { ...LIGHT, colour: '#8f8b85', size: 0 }, edge: { stone: 'granite', colour: '#4a4b4d', size: 0, gloss: 0.5 } },
]);
// where the page's older curbs reach beyond the true ones: [u, v, height of the roadway beside them]
const OLD = {
  strip: [[-100.5, 42.75, 3.18], [-97.5, 43.63, 3.17], [-86, 43.6, 3.21], [-76, 43.6, 3.26], [-63.5, 43.6, 3.32], [-63, 43.75, 3.32], [-53, 43.75, 3.3], [-41, 43.63, 3.28], [-29, 43.63, 3.26], [-28.5, 43.42, 3.26], [-12, 43.42, 3.21], [4, 43.42, 3.27], [16, 43.38, 3.33], [21.5, 42.95, 3.36], [24, 42.95, 3.39]],
  plaza: [[-92.5, 50, 3.21], [-79.5, 49.6, 3.28], [-66, 49.6, 3.33], [-53, 49.6, 3.36], [-45.5, 49.35, 3.36], [-32, 49.35, 3.33], [-20, 49.35, 3.31], [-6, 49.22, 3.32], [6.5, 49.1, 3.35], [20, 49.1, 3.41], [34, 49.1, 3.45], [49.5, 48.97, 3.48], [64, 48.85, 3.54], [75, 48.1, 3.57], [85, 47.35, 3.59], [96.5, 45.72, 3.56]],
  west: [[-86, 61.25, 3.1], [-82.5, 63.8, 2.98], [-73.5, 65.45, 2.86], [-73, 69.3, 2.78], [-61, 71.6, 2.73], [-49, 73.4, 2.74], [-37, 75.2, 2.78], [-27, 76.1, 2.81], [-18, 76.95, 2.85], [-3, 77.7, 2.93]], south: [[52.6, 69.6, 3], [53.5, 70.7, 3], [60, 69.45, 3.05], [69.5, 67.2, 3.13], [84.5, 62.95, 3.24], [85, 59.2, 3.32], [97, 55.8, 3.44]],
  front: [[-21, 24.5, 2.74], [-15, 25.2, 2.76], [0, 25.2, 2.79], [13, 23.9, 2.84], [26, 22.5, 2.87]], far: [[52, 79.35, 2.845], [56, 78.7, 2.884], [60, 78.1, 2.916], [66, 77.2, 2.965]],
};
// the west roadway in the middle, where the page's profile follows curbs 3 m beside the true ones; and the ground between street and promenade: laser near the street, the page's own height along its outline
const MID = [[-3, 77.9, 2.933], [-3, 81.13, 2.869], [-3, 84.47, 2.8], [-3, 87.8, 2.743], [7, 77.2, 2.92], [7, 80.78, 2.86], [7, 84.47, 2.8], [7, 88.04, 2.745], [17, 76.6, 2.86], [17, 80.3, 2.81], [17, 84.1, 2.74], [17, 87.8, 2.68], [27, 75.6, 2.83], [27, 79.3, 2.765], [27, 83.1, 2.71], [27, 86.7, 2.65], [37, 74, 2.87], [37, 77.8, 2.81], [37, 81.7, 2.73], [37, 85.4, 2.65], [45, 72.3, 2.93], [45, 76.3, 2.87], [45, 80.3, 2.78], [45, 84.3, 2.71], [52, 69.9, 3.005], [52, 72.9, 2.98], [52, 76, 2.906], [52, 79.1, 2.843], [52, 83.1, 2.76]];
const SQUARE = [[-4.3, 93.9], [5, 93.35], [6.8, 92.35], [21.95, 92.35], [26.3, 92.6], [25.8, 98], [26.9, 100.4], [44.3, 98.6], [47.2, 129.2], [27.3, 131.6], [20, 132.6], [12, 133.4], [9, 133.8], [5.6, 137.6], [-35.6, 133.8], [-23.8, 122], [-14, 109.2], [-13.6, 102.6], [-4.3, 101.4]];
const RISE = [[-3.8, 94, 2.96], [5, 93.4, 2.95], [6.9, 92.4, 2.93], [14, 92.4, 2.93], [21.8, 92.4, 2.9], [26, 92.7, 2.89], [25.9, 98, 2.98], [27, 100.5, 3.22], [35, 99.7, 3.6], [44.2, 98.7, 3.63], [45.8, 114, 3.17], [47, 129.3, 3.31], [36, 131, 3.27], [27, 131.7, 3.22], [19, 132.7, 3.17], [12, 133.4, 3.15], [5.7, 137.4, 3.26], [-15, 135.5, 3.39], [-35.4, 133.7, 3.03], [-23.7, 122.1, 3.07], [-14, 109.3, 3.26], [-13.5, 102.8, 3.94], [-4.2, 101.6, 3.9], [6, 100, 3.06], [14, 100, 3.06], [22, 100, 3.03], [14, 106, 3.17], [0, 108, 3.38], [30, 108, 3.2], [14, 114, 3.28], [-6, 118, 3.42], [34, 118, 3.29], [14, 123, 3.35], [-14, 126, 3.22], [30, 126, 3.29], [2, 128, 3.36]];
const level = (name, old, f, over, tilt = 0.017) => ({ name: `The Embarcadero, ${name}`, ring: on([...old.map(([u, v]) => [u, v]), ...old.map(([u]) => [u, f(u) + over]).reverse()]), y: flat(old.flatMap(([u, v, h]) => [[u, v, h], [u, f(u) + over, h + abs(f(u) + over - v) * tilt]])), pave: TAR });
// the promenade towards Market Street: its own axis, 7 degrees aslant; bands of dark and light granite between two light borders
const SL = 0.1224, NORM = hypot(1, SL), prom = (a, b) => [6.4 + (a * SL + b) / NORM, 88.2 + (a - b * SL) / NORM], side = (b, v) => prom((v - 88.2) * NORM + b * SL, b), WIDE = 15.1;
const cut = (a0, a1, b0, b1) => [prom(a0, b0), prom(a0, b1), prom(a1, b1), prom(a1, b0)];
const bar = (a, b, v, d, slant = 0) => R(a, v - d / 2, b, v + d / 2).map(([u, w]) => [u, w + (u - a) * slant]);
const lane = (a, b, f, d0, d1, step = 5) => [...run(u => f(u) + d0, a, b, step), ...run(u => f(u) + d1, b, a, step)];
const BIKE = line([[-97, 23.3], [-30, 23.4], [-14, 26.7], [14, 26.6], [26, 25.1], [36, 23.8], [97, 23]]);
const dashes = (a, b, f, w = 0.12) => Array.from({ length: Math.floor((b - a) / 12.2) }, (_, i) => { const u = a + 1.5 + i * 12.2; return [[u, f(u) - w / 2], [u + 3.05, f(u + 3.05) - w / 2], [u + 3.05, f(u + 3.05) + w / 2], [u, f(u) + w / 2]]; });
const paint = (rings, pave = WHITE) => rings.map(q => ({ ring: on(q), pave }));
const ramp = (name, ring, y, pave = BEIGE) => ({ name: `Crossing before the Ferry Building, ${name}`, ring: on(ring), y: flat(y), pave, edge: CURB });
const U = [-97, -84, -70, -56, -42, -28, -12, 4, 20, 36, 52, 68, 82, 96];

export const areas = [
  // the roadways, where the page's curbs stood in them
  level('beside the strip of the platforms', OLD.strip, TRACK, -0.3, -0.017), level('beside the plaza', OLD.plaza, INNER, 0.3), level('west roadway', OLD.west, WEST, -0.5), level('west roadway, south', OLD.south, WEST, -0.5), level('far side', OLD.far, FAR, 0.4, -0.017),
  { name: 'The Embarcadero, west roadway before the plaza', ring: on([...run(u => WEST(u) - 0.5, -3, 52, 5), ...run(u => FAR(u) + 0.4, 52, -3, 5)]), y: flat(MID), pave: TAR },
  // sidewalks: before the building as far as its true curb, and on the far side
  { name: 'Ferry Building, sidewalk', ring: on([...run(FRONT, -21, 26, 3.9), ...OLD.front.map(([u, v]) => [u, v - 0.5]).reverse()]), y: flat([...run(FRONT, -21, 26, 9.4).map(([u, v]) => [u, v, road(u, 25.7) + 0.11]), ...OLD.front.map(([u, v, h]) => [u, v - 0.5, h + 0.14])]), pave: SLAB, edge: CURB },
  { name: 'Embarcadero, sidewalk at the promenade', ring: on([...run(FAR, -5.2, 65.3, 5), [65.2, 85.9], [57.7, 87.9], [39.8, 90.9], [27.3, 92.3], [6.8, 92.3], [-3.4, 93.7], [-8.2, 93.3]]), y: flat([[-5, 88.1, 2.86], [4, 88.2, 2.85], [13, 88.1, 2.82], [20, 87.5, 2.79], [28, 86.8, 2.79], [40, 85.2, 2.79], [52, 83.2, 2.88], [65, 80.6, 2.98], [-7, 93, 2.95], [4, 92.2, 2.93], [12, 92.2, 2.94], [20, 92.2, 2.89], [28, 92.2, 2.89], [40, 90.8, 2.88], [52, 88.8, 2.95], [65, 85.8, 3.05]]), pave: SLAB, edge: CURB },
  { name: 'Ferry Building, forecourt', ring: on([[-97, 3], [97, 3], [97, 19.9], [84, 20.7], [74, 21.3], [60, 21.5], ...run(FRONT, 31, -31, 3.9).map(([u, v]) => [u, v - 0.45]), [-97, 21.8]]), pave: { ...LIGHT, colour: '#8f887e', other: '#867f76', size: [0.61, 1.22], from: world(0, 17.35) } },
  { name: 'Ferry Building, band in the forecourt', ring: on(R(-97, 16.45, 97, 17.35)), pave: { ...PALE, colour: '#a0998f', size: [0.9, 1.22], turn: AXIS } },
  // the island: strip of the platforms, plaza
  { name: 'Embarcadero, strip of the platforms', ring: on([[-103.9, 38.8], ...run(EAST, -102.5, 97, 6), ...run(TRACK, 97, -100.5, 6), [-103, 40.8]]), y: grid(strip, U, [EAST, TRACK]), pave: BEIGE, edge: CURB },
  { name: 'Harry Bridges Plaza', ring: on([[-96.8, 52.2], [-95, 50.8], ...run(INNER, -93, 97, 6), [99, 47.6], [99.4, 50.5], ...run(WEST, 97, -94, 3), [-96.6, 54.6]]), y: grid(plaza, U, [INNER, ...[54, 60, 66].map(v => u => min(v, WEST(u) - 1.5)), WEST]), pave: LIGHT, edge: CURB },
  // stripes over plaza, tracks and strip
  ...STRIPES.filter(q => q[2]).flatMap(([a, b]) => [on([...run(INNER, a, b, 6).map(([u, v]) => [u, v + 0.02]), ...run(u => WEST(u) - 0.3, b, a, 3)])]).map(ring => ({ name: 'Harry Bridges Plaza, dark stripe', ring, pave: DARK })),
  ...STRIPES.filter(([a, b]) => b <= CROSS[0] + 0.1 || a >= 12).map(([a, b, dark]) => ({ name: 'The Embarcadero, between the platforms', ring: on([...run(u => TRACK(u) + 0.02, max(a, a > 0 ? CROSS[1] : a), min(b, b < 0 ? CROSS[0] : b), 6), ...run(u => INNER(u) - 0.02, min(b, b < 0 ? CROSS[0] : b), max(a, a > 0 ? CROSS[1] : a), 6)]), pave: dark ? SLATE : BEIGE })),
  ...STRIPES.filter(([a, b, dark]) => dark && (b <= CROSS[0] + 0.1 || a >= 12)).map(([a, b]) => ({ name: 'Embarcadero, dark stripe on the platforms', ring: on([...run(u => EAST(u) + 0.35, max(a, a > 0 ? CROSS[1] : a), min(b, b < 0 ? CROSS[0] : b), 6), ...run(u => TRACK(u) - 0.02, min(b, b < 0 ? CROSS[0] : b), max(a, a > 0 ? CROSS[1] : a), 6)]), pave: SLATE })),
  ...STRIPES.filter(([a, b]) => abs(a + b) < 124 && (b < CROSS[0] || a > 13)).flatMap(([a, b, dark]) => dark ? [0.3, 0.72].map(t => ({ ring: on(bar(a + (b - a) * t - 0.25, a + (b - a) * t + 0.25, 46.2, 0.28)), pave: PALE })) : []),
  // the crossing: its curbs dip, bands of dark stone run along the rails, white bars lie on the roadways
  ramp('at the building', [...run(FRONT, CROSS[0], CROSS[1], 8.5), [CROSS[1], 24.15], [CROSS[0], 24.15]], [CROSS[0], 0.4, CROSS[1]].flatMap(u => [[u, 25.5, road(u, 25.6) + 0.012], [u, 24.15, road(u, 25.7) + 0.115]])),
  { name: 'Crossing before the Ferry Building, east roadway', ring: on([...run(FRONT, CROSS[0], CROSS[1], 8.5), ...run(EAST, CROSS[1], CROSS[0], 8.5)]), pave: { stone: 'concrete', colour: '#7f7971', size: [0.76, 1.52], turn: AXIS, vary: 0.25 } },
  ramp('at the platforms', [...run(EAST, CROSS[0], CROSS[1], 8.5), [CROSS[1], 38.15], [CROSS[0], 38.15]], [CROSS[0], 0.4, CROSS[1]].flatMap(u => [[u, EAST(u), road(u, 36.8) + 0.012], [u, 38.15, strip(u, 38.15)]])),
  ramp('down to the tracks', [[CROSS[0], 41.35], [CROSS[1], 41.35], ...run(TRACK, CROSS[1], CROSS[0], 8.5)], [CROSS[0], 0.4, CROSS[1]].flatMap(u => [[u, 41.35, strip(u, 41.35)], [u, 42.6, rails(u, 42.6) + 0.012]])),
  { name: 'Crossing before the Ferry Building, over the tracks', ring: on([...run(TRACK, CROSS[0], CROSS[1], 8.5), ...run(INNER, CROSS[1], CROSS[0], 8.5)]), pave: BEIGE },
  ramp('up to the plaza', [...run(INNER, CROSS[0], CROSS[1], 8.5), [CROSS[1], 51.55], [CROSS[0], 51.55]], [CROSS[0], 0.4, CROSS[1]].flatMap(u => [[u, 50.15, rails(u, 50.15) + 0.012], [u, 51.55, plaza(u, 51.55)]])),
  ...[[40.25, 0.5], [42.05, 0.85], [44.45, 0.5], [46.5, 0.6], [48.55, 0.65], [51.22, 0.5]].map(([v, d]) => ({ ring: on(bar(...CROSS, v, d)), pave: SLATE })),
  ...[24.9, 38.55].flatMap((v, i) => [[-11.9, -6.2], [-3.1, 3], [6.1, 11.9]].map(([a, b]) => ({ ring: on(bar(a, b, v, i ? 0.75 : 1.2)), pave: SLATE }))),
  ...paint([[27.9, 0.42], [29.6, 0.5], [31.05, 0.5], [32.45, 0.45], [34.1, 0.45], [35.6, 0.5]].map(([v, d]) => bar(-12, 12.9, v, d))), ...paint([-12.5, 13].map(u => R(u, 38.2, u + 0.24, 51.5)), PALE),
  // setts, steps and platforms of the pylons; the inlaid bars
  ...base, ...star, ...inlays,
  // the dip at the crossing to the city: a dark frame, a light border, the slope between them
  { ring: on([[3.45, 72.1], [18.2, 69.95], [19.1, 75.25], [17.6, 75.6], [16.75, 73.15], [5.8, 74.8], [6.1, 75.75], [4.2, 76]]), pave: PALE }, { ring: on([[3.8, 72.4], [17.9, 70.35], [18.75, 75.05], [17.75, 75.2], [16.95, 72.8], [5.6, 74.45], [5.85, 75.4], [4.5, 75.65]]), pave: DARK },
  ramp('to the city', [[5.95, 74.75], [16.75, 73.1], ...run(WEST, 17.3, 6.1, 3.7)], [[6, 74.75, plaza(6, 74.75)], [11.5, 73.9, plaza(11.5, 73.9)], [16.75, 73.1, plaza(16.75, 73.1)], [6.1, WEST(6.1), 2.958], [11.7, WEST(11.7), 2.935], [17.3, WEST(17.3), 2.9]], LIGHT),
  ...paint([[7, 77.47, 78.08], [7, 79.08, 79.66], [7, 80.84, 81.4], [7, 82.5, 83], [7, 84.05, 84.6], [7, 85.6, 86.2]].map(([a, r, l]) => [[a, l - 0.27], [19.2, r - 0.27], [19.2, r + 0.27], [a, l + 0.27]])), ...paint([[[4.45, 77.05], [5.05, 77], [5.05, 87.3], [4.45, 87.35]], R(14.2, 29.5, 14.75, 36.4)]),
  // green lanes for bicycles between white lines, dashes between the lanes for cars
  ...[[-96, 4.2], [19.4, 96]].flatMap(([a, b]) => [...paint([lane(a, b, FAR, -4.7, -3.2)], GREEN), ...paint([lane(a, b, FAR, -4.82, -4.7), lane(a, b, FAR, -3.2, -3.08)])]), ...[[-96, -12.8], [14.9, 96]].flatMap(([a, b]) => [...paint([lane(a, b, BIKE, 0, 2.35)], GREEN), ...paint([lane(a, b, BIKE, -0.12, 0), lane(a, b, BIKE, 2.35, 2.47)])]),
  ...paint([...dashes(-96, 3, u => (WEST(u) + FAR(u) - 4.8) / 2), ...dashes(20, 96, u => (WEST(u) + FAR(u) - 4.8) / 2), ...dashes(-96, -14, u => 32.7), ...dashes(15.5, 96, u => 32.7)]),
  // the raised ends of the platforms
  ...[-1, 1].flatMap(k => { const f = (u, v) => k > 0 ? plaza(...spin(k, u, v)) : strip(...spin(k, u, v)), top = f(RAMP.head, 5.4) + RAMP.rise, q = (a, b, d, e) => on([spin(k, a, b), spin(k, d, b), spin(k, d, e), spin(k, a, e)]), wall = { stone: 'concrete', colour: '#8a8379', size: 0 }; return [
    { name: 'Embarcadero, ramp of a platform', ring: q(RAMP.foot, RAMP.v[0], RAMP.head, RAMP.v[1]), y: flat([[...spin(k, RAMP.foot, RAMP.v[0]), f(RAMP.foot, RAMP.v[0]) + 0.01], [...spin(k, RAMP.foot, RAMP.v[1]), f(RAMP.foot, RAMP.v[1]) + 0.01], [...spin(k, RAMP.head, RAMP.v[0]), top], [...spin(k, RAMP.head, RAMP.v[1]), top]]), pave: { stone: 'concrete', colour: '#8f887f', size: 0 }, edge: wall },
    { name: 'Embarcadero, raised end of a platform', ring: q(RAMP.head, RAMP.deck[0], RAMP.end, RAMP.deck[1]), y: mm(top), pave: { stone: 'concrete', colour: '#8f887f', size: 0 }, edge: wall }]; }),
  // wells of the trees
  ...WELLS.map(([u, v]) => ({ name: 'Harry Bridges Plaza, well of a tree', ring: on(R(u - 0.75, v - 0.75, u + 0.75, v + 0.75)), pave: { stone: 'gravel', colour: '#6f665a' } })),
  // the city's side: brick, the promenade between its borders, the low terrace beside it
  { name: 'Embarcadero Plaza, brick', ring: on(SQUARE), y: flat(RISE), pave: CLAY },
  { name: 'Embarcadero Plaza, promenade', ring: on([prom(0.3, 0), prom(0.3, WIDE), side(WIDE, 131.6), [20, 132.6], side(0, 133.4)]), pave: { ...LIGHT, turn: AXIS + 7 } },
  ...Array.from({ length: 12 }, (_, k) => 6.5 + 3.65 * k).map(a => ({ name: 'Embarcadero Plaza, dark band', ring: on(cut(a - 0.83, a + 0.83, 0.7, WIDE - 0.7)), pave: { ...DARK, turn: AXIS + 7 } })),
  { ring: on([prom(0.35, 1.1), prom(3.9, 1.1), prom(3.9, WIDE - 1.1), prom(0.35, WIDE - 1.1), prom(0.35, WIDE - 2.7), prom(2.6, WIDE - 2.7), prom(2.6, 2.7), prom(0.35, 2.7)]), pave: { ...DARK, turn: AXIS + 7 } },
  ...[[-1, 5.4], [21.2, 34]].map(([a, b]) => ({ ring: on(lane(a, b, FAR, 0.02, 0.17, 4)), pave: { stone: 'concrete', colour: '#8c3a34', size: 0 } })),
  { name: 'Embarcadero Plaza, low terrace', ring: on([[-4.4, 93.8], [3.1, 93.6], [3.4, 100.6], [-4.1, 101.2]]), y: 3.42, pave: { stone: 'concrete', colour: '#928b80', size: [1.9, 1.9], turn: AXIS }, edge: { stone: 'concrete', colour: '#969085', size: 0 } },
];
export const steps = [
  { line: on([[4.35, 96], [3.2, 95.95]]), wide: 4.5, foot: 2.97, head: 3.42, n: 3, stone: 'concrete' }, { line: on([[-4.2, 97.4], [-5.35, 97.35]]), wide: 5, foot: 3.42, head: 3.87, n: 3, stone: 'concrete' },
];
export const walls = [{ line: on([[3.1, 93.45], [-4.5, 93.75]]), top: 3.66, thick: 0.36, pave: { stone: 'concrete', colour: '#969085', size: 0 } }]; // the low wall between street and terrace
export const drop = [
  { ring: on([[-101, 22.2], [99, 21.6], [99, 36], [99, 88], [70, 82], [22, 89], [-6, 90], [-40, 87], [-101, 74]]), what: ['paint'] },
  { ring: on([[-100, 11], [98, 11], [98, 59], [80, 66], [40, 76], [0, 90], [-100, 90]]), what: ['paths', 'lots', 'drives'] },
  { ring: on([[-6, 91], [27, 91], [27, 101], [45, 99.2], [47, 128.8], [27, 133], [5.6, 137], [-34, 133], [-13, 108], [-13, 103], [-6, 101.5]]), what: ['paths', 'lots', 'steps'] },
];
