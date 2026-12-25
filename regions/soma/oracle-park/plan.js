import { STY, plain, win, shade } from '../../../src/world/assets/landmarks/kit.js';
import { frame } from '../../../src/world/assets/landmarks/parts.js';

// The ballpark on the bay as numbers. Everything is measured in the laser scan of 2023 (../notes.md). Places are metres east (x) and south (z) of the point [X, Z] of the city, heights metres above the sea.
export const X = 2679, Z = 2524, FIELD = 3.7, RAD = Math.PI / 180;
export const city = P => P.map(([x, z]) => [X + x, Z + z]);
export const rel = G => G.at(X, 0, Z); // the writer in the numbers of the survey, not turned
export const axes = (x, z, deg) => frame(X + x, Z + z, deg * RAD); // a wall's own axes: x to the right as seen from outside, z out of it
export const of = (f, x, z) => { const p = f.w(x, 0, z); return [p[0] - X, p[2] - Z]; }; // a point of such axes back in the numbers of the survey

export const along = (p, q) => ({ f: frame(X + p[0], Z + p[1], Math.atan2(p[1] - q[1], q[0] - p[0])), L: Math.hypot(q[0] - p[0], q[1] - p[1]) }); // axes of a wall from p to q, left to right as seen from outside, and its length

// Axes of the fronts.
export const KING = axes(-60, -60, 225.203);      // King Street: x runs south-west; x = 108.6 tower at Third Street, -67.7 the other end; piers stand at z = 3.22
export const SECOND = axes(5.739, -126.206, 135.203); // Second Street: x = -(metres from King Street), z = 0 the plane of the wall
export const THIRD = axes(-185.28, 66.167, -44.797);  // Third Street: x = metres from King Street
export const GATE = axes(-142.5, 53, -125);       // the gate at the palm plaza: x = 0 its middle
export const ARC = axes(35, 88, 25.95);           // the arcade at the water: x runs north-east, z towards the water
export const BOARD = axes(95.6, 13, -84.8);       // the scoreboard: z towards the field
export const TOWERS = [[-137.86, 23.86], [-0.61, -114.51]]; // middles of the clock towers

// The bowl: corners of the outer edge of its roof, from left field round home plate to right field. Between two of them it is straight; a facet's own axes are those of somebody who looks at it from the field: x to the right, z towards the field, both from the facet's first corner.
export const OUT = [[36.3, -80], [20.62, -95.57], [-2.95, -102.95], [-63.01, -60.57], [-105.56, -17.74], [-112.31, -8.13], [-117.42, 3.07], [-120.54, 14.61], [-121.52, 27.29], [-120.43, 39.35], [-117.01, 50.98], [-112.35, 60.91], [-105.37, 71.01], [-96.75, 79.51], [-39, 119.6]];
const K = [0, 0.2439, 0.4942, 0.0873, 0.0851, 0.0924, 0.0822, 0.0937, 0.0838, 0.0982, 0.0765, 0.0832, 0.0941, 0.086, -0.5607]; // how far a corner moves along the facet for every metre towards the field
export const FACETS = OUT.slice(0, -1).map((a, i) => { const b = OUT[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return { i, L, f: frame(X + a[0], Z + a[1], Math.atan2(t[1], -t[0])), l: d => K[i + 1] * d - L, r: d => -K[i] * d }; });
export const HOME = i => i >= 4 && i <= 12, PRESS = i => i >= 6 && i <= 10;
export const POSTS_BACK = [0.8, 8.3, 12.2, 21.3, 25.6, 34.2, 38.6, 47.2, 51.6, 60.2, 64.5]; // steel columns behind the last facet, metres from its first corner

// Colours.
export const C = { brick: 0x77463c, dark: 0x43312d, stone: 0xbdb4a5, cream: 0xcbc0ab, steel: 0x263a38, rack: 0x2e423f, roof: 0x3d4d49, pyramid: 0x545e60, seat: 0x2f4c3e, step: 0x9d9b93, slab: 0xa5a199, shade: 0x6f706b, black: 0x1f2624, wall: 0x24382f, grass: 0x2f4a28, dirt: 0x6f4f3c, track: 0x5f3d32, deck: 0x303e37, tread: 0x505c54, white: 0xd9d8d2, mesh: 0x1e2725, red: 0x9b3a34, glass: 0x222a2c, neon: 0xa82c1b, face: 0x94795c };

// Styles.
win('opSeat', { cell: [0.52, 1], open: [0.04, 0.06, 0.96, 0.84], depth: 0.01, bar: [0.48, 0.78], frame: '#21382d', shine: 0, blinds: 0, lit: 0, tilt: 0, rough: 0.7, weather: [0.05, 0, 0.05, 0] }); // a deck of seats from afar: one seat by one row, the seat drawn as one broad bar
plain('opChair', 'metal', { joint: [0.52, 0, 0.055, 0.5], weather: [0.05, 0, 0.03, 0] });
win('opLow', { cell: [4.1225, 13], open: [0.134, 0, 0.866, 0.915], depth: 0.31, panes: [4, 12], bar: [0.09, 0.1], glass: '#232b2c', shine: 0.12, frame: '#263a38', blinds: 0, lit: 0.8, tilt: 0.01, rough: 0.1, kind: 'brick', joint: [0.215, 0.076, 0.011, 0.3], weather: [0.14, 0.12, 0.16, 0] }); // King Street: two windows between two broad piers
win('opHigh', { cell: [4.1225, 7.3], open: [0.134, 0.007, 0.866, 0.916], depth: 0.31, panes: [4, 8], bar: [0.09, 0.09], glass: '#232b2c', shine: 0.12, frame: '#263a38', blinds: 0.1, lit: 0.8, tilt: 0.01, rough: 0.1, kind: 'brick', joint: [0.215, 0.076, 0.011, 0.3], weather: [0.14, 0.12, 0.16, 0] });
win('opPane', { cell: [2.8, 6], open: [0, 0, 1, 1], depth: 0.001, panes: [4, 5], bar: [0.075, 0.075], glass: '#232b2c', shine: 0.14, frame: '#263a38', blinds: 0, lit: 0.8, tilt: 0.012, rough: 0.08, kind: 'metal', weather: [0, 0, 0, 0] }); // glass behind steel bars, four by five panes
win('opEnds', { cell: [3.76, 3.9], open: [0, 0, 1, 1], depth: 0.001, panes: [4, 5], bar: [0.07, 0.075], glass: '#55646a', shine: 0.3, frame: '#263a38', blinds: 0.45, lit: 0.85, tilt: 0.012, rough: 0.08, kind: 'metal', weather: [0, 0, 0, 0] }); // the tall windows at the ends of the stands
win('opClub', { cell: [2.2, 2], open: [0.03, 0.05, 0.97, 0.95], depth: 0.12, panes: [2, 1], bar: [0.06, 0.05], glass: '#263032', shine: 0.2, frame: '#c9ccc6', blinds: 0.15, lit: 0.95, tilt: 0.006, rough: 0.08, kind: 'metal', weather: [0.04, 0.05, 0, 0] }); // suites, clubs, press
win('opArch', { cell: [6.702, 7.35], open: [0.179, 0.01, 0.821, 0.785], arch: 0.16, depth: 0.55, panes: [4, 5], bar: [0.09, 0.09], glass: '#262e2d', shine: 0.08, frame: '#263a38', blinds: 0, lit: 0.8, tilt: 0.01, rough: 0.15, kind: 'stone', joint: [1.68, 0.62, 0.014, 0.14], weather: [0.09, 0.16, 0.06, 0] }); // the arcade at the water
win('opMow', { cell: [11, 400], open: [0, 0, 0.5, 1], row: [0, 0], infill: 0.88, depth: 0.001, lit: 0, blinds: 0, tilt: 0, rough: 0.95, kind: 'concrete', weather: [0.05, 0, 0.12, 0] }); // grass, mown up and down
plain('opBench', 'concrete', { joint: [0, 1, 0.42, 0.42], weather: [0.06, 0, 0.06, 0] }); // benches on their steps from afar: v counts the rows
plain('opSoffit', 'concrete', { joint: [0, 0.98, 0.34, 0.2], weather: [0.1, 0, 0.1, 0] }); // undersides of the decks: v runs up the slope, a step every 0.98 m
plain('opRib', 'ribbed', { joint: [0.6, 0, 0.06, 0.2], weather: [0.1, 0.1, 0.04, 0] });

// Which rooms are lit at night, as src/world/assets/landmarks/material.js decides it: hash12 (src/engine/common.js) of the room's place and the seed, against `lit` of the style.
export const burns = (x, y, seed, lit = 0.8) => { const f = v => v - Math.floor(v), a = f((x + seed * 3.1 + 33) * 0.1031), b = f((y + seed * 1.7 + 33) * 0.1031), d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33), p = a + d, q = b + d, s = a + d; return f((p + q) * s) < lit; };

// Surfaces: M.brick(G) sets the writer to brick; k makes it lighter or darker, ex lets it glow at night.
const mat = (col, sty, rough) => (G, k = 1, ex = 0) => G.use(k === 1 ? C[col] : shade(C[col], k), { sty: STY[sty], rough, ex });
export const M = { brick: mat('brick', 'brick', 0.9), dark: mat('dark', 'brick', 0.9), stone: mat('stone', 'ashlar', 0.85), cream: mat('cream', 'paint', 0.8), steel: mat('steel', 'smooth', 0.7), rack: mat('rack', 'smooth', 0.75), roof: mat('roof', 'seamed', 0.8), pyramid: mat('pyramid', 'opRib', 0.8), soffit: mat('shade', 'opSoffit', 0.9), step: mat('step', 'concrete', 0.9), slab: mat('slab', 'concrete', 0.9), shade: mat('shade', 'concrete', 0.9), black: mat('black', 'dark', 0.8), wall: mat('wall', 'paint', 0.7), track: mat('track', 'dark', 0.95), dirt: mat('dirt', 'dark', 0.95), white: mat('white', 'smooth', 0.5), mesh: mat('mesh', 'opRib', 0.8), seat: mat('seat', 'opChair', 0.88), deck: mat('deck', 'opSeat', 0.85), tread: mat('tread', 'concrete', 0.9), club: mat('steel', 'opClub', 0.5), top: mat('slab', 'roof', 0.92), glass: mat('glass', 'smooth', 0.15), red: mat('red', 'paint', 0.6) };

// ---- small tools ----
export const fn = v => typeof v === 'function' ? v : () => v;
// A strip along a facet (or anything else with axes f and sides l, r) between two lines of its section [z, y], from the one below or in front to the one above or behind. back: seen from the other side.
export function strip(G, F, [d0, y0], [d1, y1], { l = F.l, r = F.r, cell = null, back = false } = {}) {
  const a0 = fn(l)(d0), b0 = fn(r)(d0), a1 = fn(l)(d1), b1 = fn(r)(d1); if (b0 - a0 < 0.02 && b1 - a1 < 0.02) return; const s = Math.hypot(d1 - d0, y1 - y0), [cu, cv] = cell ?? [1, 1], v = cell || Math.abs(y1 - y0) < 0.9 * s ? 0 : Math.min(y0, y1), w = v + s / cv; F.f(G);
  back ? G.quad8(b0, y0, d0, a0, y0, d0, a1, y1, d1, b1, y1, d1, -b0 / cu, v, -a0 / cu, v, -a1 / cu, w, -b1 / cu, w) : G.quad8(a0, y0, d0, b0, y0, d0, b1, y1, d1, a1, y1, d1, a0 / cu, v, b0 / cu, v, b1 / cu, w, a1 / cu, w);
}
export const path = (G, F, P, o) => { for (let i = 0; i + 1 < P.length; i++) strip(G, F, P[i], P[i + 1], o); };
// A flat polygon, corners as seen from its front, in the writer's axes. uv: metres along and up.
export function face(G, P) {
  let nx = 0, ny = 0, nz = 0; const n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); } const l = Math.hypot(nx, ny, nz); if (l < 1e-6) return; nx /= l; ny /= l; nz /= l;
  const h = Math.hypot(nx, nz), flat = h < 0.3, U = p => flat ? p[0] : (p[0] * nz - p[2] * nx) / h, V = p => flat ? -p[2] : p[1], o = G.n; for (const p of P) G.v(...p, nx, ny, nz, U(p), V(p)); for (let i = 1; i + 1 < n; i++) G.t(o, o + i, o + i + 1);
}
// A block with a foot P (left to right as seen from outside) and a top, walls and roof in different surfaces.
export const block = (G, P, y0, y1, wall, roof, o) => { wall(G); G.prism(P, y0, y1, { cap: false, ...o }); if (roof) { roof(G); G.cap2(P, y1); } };
export { STY, shade };
