// Louise M. Davies Symphony Hall: its lines, surfaces and tools. The house is the same on both sides of a diagonal: two straight walls joined by a quarter circle, sides cut off square.
// Axes of City Hall as in ../library/plan.js: u east along Fulton Street, v south. Read out of the laser points of 2023, see ../notes.md.
import { plain, win } from '../../../src/world/assets/landmarks/styles.js';
import { TURN, world, whole } from '../library/plan.js';
export { TURN, world, whole };

export const C = [-135.8, 158.8], R = 35.38, ARC = R * Math.PI / 4, W = 27.18, END = ARC + W; // middle and radius of the quarter circle, half its length, a straight wall, half of the whole front
export const BAY = 1.985, EDGE = 44.3, FINS = Array.from({ length: 21 }, (_, k) => k < 14 ? (k + 0.5) * BAY : 29.06 + (k - 14) * 2.15), POTS = [4, 12.05, 20.1, 28.35, 36.6]; // on either side of the middle: fins, end of the glass, half-round planters
export const EAR0 = 49.53;
export const both = L => [...L.map(t => -t).reverse(), ...L];

export const CONCRETE = 0xb3ad9e, GROOVE = 0x3a3936, ROOF = 0x282723, FLAT = 0x7f7e79, BRONZE = 0x45423d, GOLD = 0xf0c763, EARTH = 0x4a4a33;
const rain = [0.09, 0.2, 0.07, 0];
plain('dvWide', 'concrete', { joint: [2 * BAY, 0, 0.035, 0.7], weather: rain });    // the big slabs of the front
plain('dvSlab', 'concrete', { joint: [BAY, 0, 0.035, 0.7], weather: rain });        // the narrower ones of the sides
plain('dvPlain', 'concrete', { weather: rain });
plain('dvBase', 'concrete', { joint: [0, 0.64, 0.1, 0.72], weather: [0.12, 0.24, 0.12, 0] }); // the plinth with its grooves
plain('dvSeam', 'metal', { joint: [0.5, 0, 0.07, 0.6], weather: [0.14, 0.2, 0.1, 0] });          // the brown roof with its standing seams
plain('dvLit', 'concrete', { weather: [0, 0, 0, 0.62] });                                       // what glows golden behind the glass after dark
plain('dvRibs', 'ribbed', { joint: [1.6, 0, 0.3, 0.3], weather: [0.14, 0, 0.1, 0] });          // the sunk roof
const pane = { panes: [1, 1], bar: [0.03, 0.03], glass: '#2f3a3a', shine: 0.4, frame: '#4a4945', blinds: 0, tilt: 0.006, rough: 0.05, kind: 'metal', weather: [0.03, 0.05, 0, 0] };
win('dvGlass', { ...pane, cell: [1.9, 4.85], open: [0.03, 0.012, 0.97, 0.99], depth: 0.05, lit: 3.1 });
win('dvDoor', { ...pane, cell: [0.98, 2.5], open: [0.05, 0.02, 0.95, 0.97], depth: 0.06, frame: '#8b8a84', lit: 3.02 });
win('dvStrip', { ...pane, cell: [1.84, 2.4], open: [0.025, 0.03, 0.975, 0.97], depth: 0.1, blinds: 0.3, lit: 0.3 });                     // offices on Hayes Street
win('dvGrid', { ...pane, cell: [0.3, 0.3], open: [0.2, 0.2, 0.8, 0.8], depth: 0.12, glass: '#1d1d1c', shine: 0, frame: '#b3ad9e', kind: 'concrete', lit: 0 }); // the pierced screen

// A place on the front: t metres along it from the middle, to the right as seen from the street; r metres before the wall. Returns [u, v, outwards u, outwards v].
export const at = (t, r = 0) => { const a = Math.PI / 4 - Math.max(-ARC, Math.min(ARC, t)) / R, s = Math.sin(a), c = Math.cos(a), k = Math.max(0, t - ARC), l = Math.max(0, -ARC - t); return [C[0] + (R + r) * s - k, C[1] - (R + r) * c + l, s, -c]; };
const mitred = (t, r) => at(Math.abs(t) === END && r > 0 ? Math.sign(t) * (END + r) : t, r); // what stands out goes on round the corners, what lies behind the wall ends at the side
// x to the right, z outwards, at a place of the front
export function stand(G, t, r = 0) { const [u, v, a, b] = at(t, r), [x, z] = world(u, v); return G.at(x, 0, z, TURN + Math.atan2(a, b)); }
// the same on a side wall: k -1 = towards Hayes Street, 1 = towards the yard; x is k times the distance from the corner
export function flank(G, k) { const [x, z] = k < 0 ? world(C[0] + R, C[1] + W) : world(C[0] - W, C[1] - R); return G.at(x, 0, z, TURN + (k < 0 ? 0 : -Math.PI / 2)); }

// A surface over places J (left to right from outside) and a section S = [[distance, height], …] (from below upwards); P(j, distance) says where that is and which way is out.
export function strip(G, J, S, P, { soft = false, cell = null } = {}) {
  const seg = (i, j) => { const x = S[j][0] - S[i][0], y = S[j][1] - S[i][1], l = Math.hypot(x, y) || 1; return [y / l, -x / l, l]; }; let len = 0;
  for (let i = 0; i + 1 < S.length; i++) {
    const n = seg(i, i + 1), a = soft && i ? seg(i - 1, i + 1) : n, b = soft && i + 2 < S.length ? seg(i, i + 2) : n, up = n[0] > 0.7, o = G.n, rows = [[S[i], a, up ? S[i][1] : len], [S[i + 1], b, up ? S[i + 1][1] : len + n[2]]];
    for (const j of J) rows.forEach(([q, N, v], e) => { const [x, z, nx, nz] = P(j, q[0]); cell ? G.v(x, q[1], z, nx * N[0], N[1], nz * N[0], j / cell[0], e * n[2] / cell[1]) : G.v(x, q[1], z, nx * N[0], N[1], nz * N[0], j, v); });
    for (let c = 0; c + 1 < J.length; c++) { const e = o + c * 2; G.t(e, e + 2, e + 3); G.t(e, e + 3, e + 1); } len += n[2];
  }
}
export const along = (G, T, S, o) => { whole(G); strip(G, T, S, mitred, o); };
// round something: a disc or a pot before the front, a0 to a1 from left to right
export const around = (G, t, r, S, n, a0, a1, o) => { whole(G); const [x, z, nx, nz] = at(t, r), tx = nz, tz = -nx; strip(G, Array.from({ length: n + 1 }, (_, i) => a0 + (a1 - a0) * i / n), S, (a, q) => { const s = Math.sin(a), c = Math.cos(a), p = tx * s + nx * c, w = tz * s + nz * c; return [x + p * q, z + w * q, p, w]; }, o); };
// a round section, from below over the outside to the top: middle (r, y), radius q
export const tube = (r, y, q, n, a0 = -Math.PI / 2, a1 = Math.PI / 2) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [r + q * Math.cos(a), y + q * Math.sin(a)]; });
// places between a and b: every bay on the curve, only the ends on the straight parts
export function steps(a, b, every = 1) { const L = [a]; for (let k = -14; k <= 14; k += every) { const t = k * BAY; if (t > a + 0.3 && t < b - 0.3) L.push(t); } L.push(b); return L; }
