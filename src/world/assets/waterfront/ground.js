// Ground of the wharf: paved blocks behind the surveyed sidewalks, quay walls, rubble slope, parked cars.
// The street mesh of the city keeps its own roads and sidewalks; these surfaces stand a hand's breadth above it and end where its sidewalks begin.
import { K, C, edges, along, pile, rail, lamp, bollard, quay, inset } from './parts.js';
import { PIERS, COAST, BLD } from './data.js'; import { TOP, P45, pos } from './fixed.js'; import { rand } from './geo.js'; import { BEACH, WEST, LAND, level as coveLevel } from './cove.js';

// Each block: height, water side (walked with the water on the left), land side back to the start.
const B = {
  tip: { y: 3.8, q: [-139.5, -771, -139.5, -808, -127, -807.8, -112.8, -817.2, -109.7, -818, -103.6, -818.4, -100.9, -800.7, -75.6, -805.7, -74.8, -800.5, -85.2, -792.1, -93.9, -790.7, -90.8, -771], l: [], c: '#7c7a75' },
  west: { y: 3.9, q: [-90.8, -770.9, -86.6, -744.9, -85.6, -739.1, 13.4, -756.5], l: [13.8, -742, 17.3, -724, 21.3, -709.6, -98, -689.6, -105, -720, -110, -740, -116, -770.9], c: '#74726e' },
  foot: { y: 3.96, q: [13.4, -756.5, 13.4, -762.7, 18.3, -763.5, 17, -771.7, 38.5, -775.1], l: [37.6, -761], c: '#85827a' },
  mid: { y: 4.16, q: [38.5, -775.1, 140.8, -791.1, 145.9, -794.3, 157, -788.2, 176.6, -788.3, 174.1, -771.1, 158.3, -768.8, 160, -756.4], l: [159, -745, 157, -733.3, 41.5, -713.2, 39, -724, 37.4, -742, 37.6, -761], c: '#7d7a74' },
  prom: { y: 3.8, q: [160, -756.4, 181.9, -760.3, 185.9, -738.1, 272.9, -752.2], l: [273.4, -749.2, 186.4, -735, 157, -733.3, 159, -745], c: '#9a968b' },
  east: { y: 3.76, q: [272.9, -752.2, 272.1, -759, 278, -759.6, 274.9, -776.1, 284, -777.7, 285.3, -811, 288.4, -810.8, 288.7, -817.3, 285.2, -820.6], l: [307.5, -821.5, 306, -790, 306.5, -757, 290, -753.4], c: '#8b877d' },
  rest: { y: 4.0, q: [285.2, -820.6, 236, -822.5, 236.7, -840.9, 233, -841.1, 230.2, -843.9], l: [307.6, -843.9, 307.5, -821.5], c: '#8b877d' },
  plaza: { y: 3.74, q: [360.5, -840.3, 361.4, -853.1, 375, -852.4, 389, -855.7, 412.4, -866.7, 440, -865.6, 475.5, -836.6, 579.7, -833.1, 582, -837.4, 613, -834], l: [613, -823, 575, -822.5, 479, -825.5, 456, -833, 400, -830, 353, -830.5, 344, -841], c: '#a19b8e' },
  p39: { y: 3.86, q: [613, -834, 632, -856, 648.6, -867.8, 687.9, -857.2, 708.8, -826.6, 766, -816.5, 789, -812.4], l: [790, -776, 700, -771, 613, -774], c: '#9b9184' },
};
export const BLOCKS = Object.fromEntries(Object.entries(B).map(([k, b]) => [k, { ...b, ring: pos([...b.q, ...b.l]) }]));

const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
// Level of the paved block under a point, or of the street beside it.
export const level = (x, z, other = 3.5) => { for (const b of Object.values(BLOCKS)) if (inside(b.ring, x, z)) return b.y; return other; };

// Everything here that can be walked on, highest first.
const DECKS = [[PIERS.muni, TOP.muni], [PIERS.hyde, TOP.hyde], [PIERS.p39, TOP.p39], [P45, TOP.p45], [PIERS.p43, TOP.p43], [PIERS.p47, TOP.p47], [PIERS.lagN, 3.55], [PIERS.black, 3.4]];
export function height(x, z) { let y = null; for (const [r, h] of DECKS) if ((y == null || h > y) && inside(r, x, z)) y = h; for (const b of Object.values(BLOCKS)) if ((y == null || b.y > y) && inside(b.ring, x, z)) y = b.y; return y ?? (x < -135 && x > -640 && z > -800 ? coveLevel(x, z) : null); }
// True where the city's own ground should be left out: under these decks and quays, and in open harbour water, where boats that lay at their
// moorings during the lidar flight stand up as small hills.
const SHORELAND = [...COAST, -640, -738, -700, -725, -700, -470, 1060, -470];
const OWN39 = [784.8,-790.3,787.8,-812.7,791.7,-827.7,822.5,-854,857.5,-870.2,858.7,-869.2,870.4,-860.8,892.5,-857.4,892.4,-854,904.6,-852.6,903.8,-842.5,904.8,-839.4,911,-826.2,912.7,-825.7,916,-818.4,915.4,-816.8,919.8,-807.6,926.8,-805.1,923.6,-795.5,926.4,-789.3,918.6,-773,785.3,-789.4]; // the entrance of Pier 39 stands on the ground of the city (regions/north-beach/pier39-plan.js)
let shoreRings = null;
export function covers(x, z) {
  if (x < -690 || x > 1040 || z > -529 || z < -1180 || inside(OWN39, x, z)) return false; for (const b of Object.values(BLOCKS)) if (inside(b.ring, x, z)) return true; for (const [r] of DECKS) if (inside(r, x, z)) return true;
  shoreRings ??= [LAND, ...[[BEACH, 9, s => 0.8 - s[4]], [WEST, 3, () => -10.2]].map(([S, a, b]) => [...S.flatMap(s => [s[0] + s[2] * a, s[1] + s[3] * a]), ...S.slice().reverse().flatMap(s => [s[0] + s[2] * b(s), s[1] + s[3] * b(s)])])]; for (const r of shoreRings) if (inside(r, x, z)) return true;
  if (inside(SHORELAND, x, z)) return false; for (let i = 0; i + 3 < COAST.length; i += 2) { const ax = COAST[i], az = COAST[i + 1], dx = COAST[i + 2] - ax, dz = COAST[i + 3] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - t * dx, z - az - t * dz) < 4) return false; } return true;
}

export function wharfGround(g) {
  for (const b of Object.values(B)) {
    const r = pos([...b.q, ...b.l]); g.use(b.c, K.PAVE, 0.92, { aux: 0.8 }).flat(r, b.y); quay(g, b.q, b.y);
    // Land side: a short slope down to the street, so no edge hangs in the air.
    const n = r.length / 2, m = b.q.length / 2; for (let i = m - 1; i < n; i++) { const j = (i + 1) % n, ax = r[i * 2], az = r[i * 2 + 1], bx = r[j * 2], bz = r[j * 2 + 1], l = Math.hypot(bx - ax, bz - az) || 1, nx = (bz - az) / l * 1.3, nz = -(bx - ax) / l * 1.3; g.q(bx + nx, b.y - 0.75, bz + nz, ax + nx, b.y - 0.75, az + nz, ax, b.y, az, bx, b.y, bz); }
  }
  // Courtyard between the two halves of the Cannery, and the well inside the next warehouse.
  g.use('#8b7264', K.PAVE, 0.92, { aux: 0.6 }).flat(pos([-31, -676, 24, -690, 34, -640, 9, -634, -19, -638]), 3.68); g.use('#8a857b', K.PAVE, 0.92, { aux: 0.6 }).flat(inset(BLD.c45.r, 0.5), 3.7);
  // Fender piles and bollards; rails where people walk; street lamps.
  for (const [ax, az, bx, bz, y] of [[18, -771.8, 139, -791, 4.16], [186.4, -738.2, 272.4, -752.1, 3.8], [284.4, -778, 285.6, -810, 3.76], [285, -820.9, 237, -822.7, 4], [160, -756.6, 181.5, -760.4, 3.8], [175, -771, 177, -787.8, 4.16], [-93.7, -789, -86.8, -746, 3.85]]) { along(ax, az, bx, bz, 3.2, (x, z, ux, uz, i) => pile(g, x + uz * 0.75, z - ux * 0.75, y + 0.35 + 0.12 * (i * 5 % 3), 0.17, '#6b5d4c')); along(ax, az, bx, bz, 9, (x, z, ux, uz) => bollard(g, x - uz * 0.7, y, z + ux * 0.7), 3); }
  rail(g, [187, -736.9, 272.6, -750.9], 3.8, { post: 2.2, rails: 2, color: '#3c4a4c', r: 0.03 }); rail(g, [-90.2, -769, -86, -744.4, -84.8, -738.4, 13.6, -755.8], 3.9, { post: 2.4, rails: 3, color: '#6d6a62' }); rail(g, [17.4, -771, 38, -774.4], 3.96, { post: 2.2, rails: 3, color: '#6d6a62' });
  for (let x = 195; x < 272; x += 14) lamp(g, x, 3.8, -735.9 - 0.162 * (x - 187), 4.6, '#2e3a3a'); for (const [x, z] of [[-70, -737], [-38, -742.5], [-6, -748], [-104, -781], [-92, -756], [60, -776.5], [92, -781.5], [124, -786.5], [150, -752], [380, -836], [430, -835], [500, -828], [560, -826], [640, -835], [700, -815], [760, -806]]) lamp(g, x, level(x, z), z, 7.2, '#4d5150', 1.6, 0);
  rubble(g); cars(g);
}

// Boulders tipped against the quay on the inner lagoon.
function rubble(g) {
  const rnd = rand(41), n = 50, m = 4, a = [-84.8, -738.8], b = [13.2, -756.2], c = [-85.9, -746.2], d = [13.2, -763.6], P = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / m, e = j === 0 || i === 0 || i === n ? 0 : 1, x0 = a[0] + (b[0] - a[0]) * u, z0 = a[1] + (b[1] - a[1]) * u, x1 = c[0] + (d[0] - c[0]) * u, z1 = c[1] + (d[1] - c[1]) * u; P.push([x0 + (x1 - x0) * v + (rnd() - 0.5) * 1.3 * e, 3.05 - 3.5 * v + (rnd() - 0.35) * 0.95 * e, z0 + (z1 - z0) * v + (rnd() - 0.5) * 1.1 * e]); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const p = P[j * (n + 1) + i], q = P[j * (n + 1) + i + 1], r = P[(j + 1) * (n + 1) + i + 1], s = P[(j + 1) * (n + 1) + i]; g.use(['#8d867a', '#a09888', '#7b756b', '#968c7b', '#847c70'][rnd() * 5 | 0], K.CONC, 0.95); if (rnd() < 0.5) { g.t(...p, ...q, ...r); g.t(...p, ...r, ...s); } else { g.t(...p, ...q, ...s); g.t(...q, ...r, ...s); } }
}

// ---- parked cars, read off the aerial photo ----
export const PAINT = ['#d3d3cf', '#d9d8d4', '#c9cac8', '#a9adb0', '#8d9296', '#2c2e31', '#232427', '#3a3e44', '#d6d5d0', '#5b6066', '#7e2a28', '#2d4a72', '#3d6f9a', '#b9b5a8', '#1f2022', '#c4c6c6'];
export function car(g, x, y, z, yaw, color, van = 0) {
  g.push(x, y, z, yaw); const L = van ? 2.45 : 2.25, W = van ? 0.95 : 0.88, h = van ? 1.0 : 0.84; g.use('#151617', K.PLAIN, 0.9).box(-W + 0.06, 0.04, -L + 0.45, W - 0.06, 0.34, L - 0.45, 51); g.use(color, K.PLAIN, 0.32).box(-W, 0.3, -L, W, h, L, 55);
  const [b0, b1, t0, t1, H] = van ? [-L + 0.1, L - 1.1, -L + 0.25, L - 1.9, 1.95] : [-L + 0.55, L - 1.25, -L + 1.25, L - 1.95, 1.43], w = W - 0.2; g.use('#1d2327', K.PLAIN, 0.12); g.q(-W + 0.05, h, b1, W - 0.05, h, b1, w, H, t1, -w, H, t1); g.q(W - 0.05, h, b0, -W + 0.05, h, b0, -w, H, t0, w, H, t0); g.q(W - 0.05, h, b1, W - 0.05, h, b0, w, H, t0, w, H, t1); g.q(-W + 0.05, h, b0, -W + 0.05, h, b1, -w, H, t1, -w, H, t0); g.use(color, K.PLAIN, 0.32).q(w, H, t1, w, H, t0, -w, H, t0, -w, H, t1); g.pop();
}
function cars(g) {
  const rnd = rand(23), one = (x, y, z, yaw) => car(g, x, y, z, yaw + (rnd() < 0.5 ? Math.PI : 0) + (rnd() - 0.5) * 0.05, PAINT[rnd() * PAINT.length | 0], rnd() < 0.13 ? 1 : 0);
  // Row from a to b with n places, a share of them taken; the cars stand square to the row, or along it.
  const row = (ax, az, bx, bz, n, full, y, turn = Math.PI / 2) => { const t = Math.atan2(bx - ax, bz - az) + turn; for (let i = 0; i < n; i++) if (rnd() < full) { const u = n > 1 ? i / (n - 1) : 0; one(ax + (bx - ax) * u, y, az + (bz - az) * u, t); } };
  const roof = 13.92; row(114.5, -696, 124.6, -630.5, 25, 0.9, roof); row(128, -690.5, 135, -643.8, 18, 0.6, roof); row(135, -692, 143.6, -640.4, 20, 0.75, roof); row(147.8, -693.3, 155.6, -642.6, 19, 0.88, roof); row(153.6, -695, 163, -640.6, 20, 0.88, roof); row(168.2, -682.5, 176, -638.8, 17, 0.8, roof); row(119, -700.2, 158.5, -705.6, 16, 0.85, roof); row(126.5, -625.6, 170.5, -632.6, 17, 0.8, roof);
  row(-116.5, -797.4, -101.5, -800, 6, 0.9, 3.8); row(-114, -786.2, -108.6, -787.1, 3, 1, 3.8); row(-111, -776.6, -103, -778, 4, 0.8, 3.8); row(-137, -801, -137, -776, 5, 0.8, 3.8, 0);
  row(-79, -724.3, -43.5, -730.4, 14, 0.9, 3.9); row(-74, -711.8, -50, -716, 10, 0.55, 3.9); row(-80.5, -738.6, -62, -741.8, 4, 0.5, 3.9, 0); row(-4, -748.6, 10, -751, 3, 0.9, 3.9, 0);
  row(30.6, -758, 34.6, -724, 6, 0.8, 3.62, 0); row(152.2, -770, 149, -741, 11, 0.75, 4.16); row(130.5, -785, 138, -786.2, 3, 0.8, 4.16, 0.3); row(-125.6, -766, -128.3, -744, 4, 0.7, 3.38, 0);
  for (const [x, z, y] of [[209, -692, 4.0], [213.5, -692, 4.02], [231, -694.5, 4.15], [242.5, -696, 4.12], [220, -679.5, 4.15], [224.5, -676, 4.3], [235, -678.5, 4.4], [222.5, -667.5, 4.3], [229, -668, 4.38], [232.8, -668.5, 4.4], [236.6, -668.7, 4.44], [240.4, -669, 4.45], [244.5, -665, 4.44], [223, -653.5, 4.3], [230, -654.5, 4.34], [237, -655.5, 4.36], [240.7, -655.7, 4.36], [246.5, -657.5, 4.36]]) one(x, y, z, 2.45);
}
