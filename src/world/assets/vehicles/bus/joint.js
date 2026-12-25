// Where the long buses bend: pleats all round, the plate they turn on, the frames of the two openings and the rails in between.
// Pleats counted on 6562, 6594, 7275 and 7281: ten on either side of a middle ring, 7.8 cm apart, each a dark panel between thin light edges; over the windows the cloth changes at a seam.
import { Buf, face, tube, mixd, smooth, clamp } from './mesh.js';
import { L } from './look.js';
import { Y, HALF, wallX, JOINT, lean } from './plan.js';
import { section, spinAt } from './roof.js';
import { sectionT } from './trolley.js';

const IN = 1.235, FL = Y.floor, SEAM = 2.46, S2 = [wallX(SEAM), SEAM];
// Right half of the outline: from below up the side to the seam, and from there over the shroud to the middle of the roof.
const LOW = [[[0.70, 0.300], [1.14, 0.300], [1.262, 0.338], [HALF, 0.425], [HALF, 1.30], [HALF, 2.40], S2], [[1.10, 0.300], [HALF, 0.400], [HALF, 1.30], S2], [[1.10, 0.300], [HALF, 0.400], S2], [[1.15, 0.300], [HALF, 0.340], S2]];
const TOP = (dark, lod) => { const s = dark ? sectionT(-0.15, 4) : section(2.5, 4), roof = [[0.870, 2.985], [0, 2.960]]; return [S2, ...[[[1.2515, 2.826], [s[0][0], s[0][1] + 0.016], s[1], s[2], s[4], s.at(-1)], [[1.2515, 2.830], s[2], s[4]], [[1.2515, 2.830], s[2], s[4]], [s[0], s[4]]][lod], ...roof.slice(lod > 2 ? 1 : 0)]; };
const normals = C => C.map((p, i) => { let x = 0, y = 0; for (const [a, c] of [[C[i - 1], p], [p, C[i + 1]]]) if (a && c) { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); x += (c[1] - a[1]) / l; y -= (c[0] - a[0]) / l; } const l = Math.hypot(x, y); return [x / l, y / l]; });
// Strips along an outline on both sides of the bus. rows: [z, depth, outward and forward part of the normal, material, brightness]
function strips(b, C, rows, of = () => 0, dim = () => 1, closed = 0) {
  const N = normals(C); if (closed) N[N.length - 1] = [0, closed]; for (const g of [1, -1]) { let last = null; for (const [z, d, no, nz, m, s] of rows) { b.m = m; const id = C.map((p, i) => { b.s = clamp(s * dim(p[1]), 1, 255); return b.v(g * (p[0] - N[i][0] * d), p[1] - N[i][1] * d, z + of(p[1]), g * N[i][0] * no, N[i][1] * no, nz); }); if (last && last.m === m && last.z !== z) for (let i = 0; i < id.length - 1; i++) { face(b, last.id[i], last.id[i + 1], id[i + 1]); face(b, last.id[i], id[i + 1], id[i]); } last = { id, m, z }; } } b.s = 128;
}
const tones = P => P.trolley ? [L.pleatR2, L.pleat2, L.pleatR3, L.pleat3] : [L.pleatR, L.pleat, L.pleatR1, L.pleat1], shade = y => mixd(0.62, 1, smooth(0.30, 1.30, y)) * (y > 2.9 ? 0.96 : 1);
// One pleat, z = 0 in its middle. Its flanks reach through those of its neighbours, so the skin stays closed until the bus bends by some sixty degrees. At level 0 with the lining of the room behind it.
export function pleat(P, lod) {
  const b = new Buf(512, 2048), [r0, f0, r1, f1] = tones(P), w = 0.078, d = 0.072; for (const [C, r, f] of [[LOW[lod], r0, f0], [TOP(P.trolley, lod), r1, f1]]) strips(b, C, lod ? [[-w, d, 0.80, -0.60, f, 40], [0, -0.004, 0.80, -0.60, f, 146], [0, -0.004, 0.80, 0.60, f, 146], [w, d, 0.80, 0.60, f, 40]] : [[-w, d, 0.80, -0.60, f, 34], [-0.0085, -0.003, 0.80, -0.60, f, 122], [-0.0085, -0.003, 0.97, -0.24, r, 128], [0.0085, -0.003, 0.97, 0.24, r, 128], [0.0085, -0.003, 0.80, 0.60, f, 122], [w, d, 0.80, 0.60, f, 34]], y => lean(y) - (y > 2.84 ? 0.024 : 0), shade);
  if (lod) return b; // the lining: dark cloth in ribs of aluminium that stand towards the room
  const C = [[0.860, 0.372], [1.115, 0.860], [1.150, 2.050], [0.950, 2.470], [0, 2.505]]; strips(b, C, [[-0.062, -0.052, -0.6, 0.8, L.cloth, 26], [-0.009, 0, -0.6, 0.8, L.cloth, 92], [-0.009, 0, -1, 0, L.rib, 84], [0.009, 0, -1, 0, L.rib, 84], [0.009, 0, -0.6, -0.8, L.cloth, 92], [0.062, -0.052, -0.6, -0.8, L.cloth, 26]], () => 0, y => mixd(0.55, 1, smooth(0.4, 1.6, y))); return b;
}
// What closes the wall of a section at the joint: a dark edge behind the pleats, and a sheet of the skirt's colour in shade behind the corner that is cut off. From level 2 on stiff halves stand for the pleats: they grow narrower, so that they don't stick out of each other in a bend.
export function wallEnd(b, P, lod) {
  const s = P.joins, z = s > 0 ? P.z1 : P.z0, q = JOINT - (s > 0 ? 0 : 5.9916), [r0, f0, r1, f1] = tones(P), l = Math.min(lod, 3);
  if (lod < 2) for (const C of [LOW[lod], TOP(P.trolley, lod)]) strips(b, C, [[z, 0.001, 0, s, L.dark, 128], [z, 0.092, 0, s, L.dark, 128]], lean); else {
    const far = lod > 2 ? 0.22 : 0.35, k = (1.15 - (s < 0 ? 0.01 : 0)) / HALF; for (const [C, f, sh] of [[LOW[l], P.trolley ? L.pleatFar2 : L.pleatFar, 118], [TOP(P.trolley, l), P.trolley ? L.pleatFar3 : L.pleatFar1, 124]]) { const N = normals(C); b.use(f, sh); for (const g of [1, -1]) { const id = [[z, 1], [q + s * far, k]].map(([zz, w]) => C.map((p, i) => b.v(g * p[0] * w, p[1] - (p[1] > 2.9 ? (1 - w) * 0.25 : 0), zz + lean(p[1]), g * N[i][0], N[i][1], 0))); for (let i = 0; i < C.length - 1; i++) { face(b, id[0][i], id[0][i + 1], id[1][i + 1]); face(b, id[0][i], id[1][i + 1], id[1][i]); } } }
  }
  if (lod < 3) { b.use(L.redD); for (const g of [1, -1]) { const id = [[g * (HALF - 0.004), 0.410, z], [g * (HALF - 0.004), 0.297, s > 0 ? 2.85 : -0.76], [g * 1.02, 0.300, z]].map(p => b.v(...p, g * 0.45, -0.85, s * 0.25)); face(b, ...id); } }
  if (s > 0 && lod < 2) { const n = lod ? 8 : 14, id = [0.235, 0.345].map(y => Array.from({ length: n }, (_, i) => { const w = i / n * Math.PI * 2; b.use(L.under); return b.v(Math.cos(w) * 0.80, y, JOINT + Math.sin(w) * 0.80, Math.cos(w), 0, Math.sin(w)); })); for (let i = 0; i < n; i++) { const j = (i + 1) % n; face(b, id[0][i], id[0][j], id[1][j]); face(b, id[0][i], id[1][j], id[1][i]); } const o = id[0].map(k => b.v(b.P[k * 3], 0.235, b.P[k * 3 + 2], 0, -1, 0)); for (let i = 1; i < n - 1; i++) face(b, o[0], o[i], o[i + 1]); }
}

// ---------------------------------------------------------------- inside: frame of the opening, the round plate, rails. After photographs of the same model's joint.
const ARCH = [[0.600, FL], [0.605, 0.56], [0.660, 0.78], [0.790, 0.98], [0.905, 1.12], [0.930, 1.28], [0.930, 2.02], [0.895, 2.140], [0.790, 2.255], [0.620, 2.345], [0.400, 2.402], [0, 2.410]], WALL = [[IN, FL], [IN, 0.56], [IN, 0.78], [IN, 0.98], [IN, 1.12], [IN, 1.28], [IN, 2.02], [IN, 2.404], [1.036, 2.468], [0.858, 2.684], [0.545, 2.838], [0, 2.862]], BACK = [[0.900, FL], [0.950, 0.50], [1.080, 0.78], [1.140, 0.98], [1.170, 1.12], [1.170, 1.28], [1.170, 2.02], [1.140, 2.180], [1.040, 2.400], [0.860, 2.510], [0.500, 2.530], [0, 2.535]];
export function opening(b, P, lod) {
  const lo = lod > 0, s = P.joins, zi = s > 0 ? P.room[1] : P.room[0], zo = s > 0 ? P.z1 : P.z0, c = 0.022, pick = C => lo ? [0, 2, 5, 6, 8, 10, 11].map(i => C[i]) : C, A = pick(ARCH), N = normals(A); // its normals look away from the opening
  const band = (P0, P1, n) => { for (const g of [1, -1]) { const id = [P0, P1].map(([C, z, k]) => C.map((p, i) => { const q = n(i, k); return b.v(g * p[0], p[1], z, g * q[0], q[1], q[2]); })); for (let i = 0; i < A.length - 1; i++) { face(b, id[0][i], id[0][i + 1], id[1][i + 1]); face(b, id[0][i], id[1][i + 1], id[1][i]); } } }, wide = A.map((p, i) => [p[0] + N[i][0] * c, i ? p[1] + N[i][1] * c : p[1]]);
  b.use(L.portal); band([pick(WALL), zi, 0], [lo ? A : wide, zi, 0], () => [0, 0, -s]); if (!lo) band([wide, zi, 0], [A, zi + s * c, 1], (i, k) => k ? [-N[i][0], -N[i][1], 0] : [-N[i][0] * 0.3, -N[i][1] * 0.3, -s]); band([A, lo ? zi : zi + s * c, 0], [A, zo, 0], i => [-N[i][0], -N[i][1], 0]); b.use(L.portal, 90); band([A, zo, 0], [pick(BACK), zo, 0], () => [0, 0, s]);
  const flat = (x0, x1, z0, z1, y) => { const id = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => b.v(x, y, z, 0, 1, 0)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); }, wall = (x0, x1, y0, y1, z) => { const id = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => b.v(x, y, z, 0, 0, s)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); };
  b.use(L.floor); flat(-0.62, 0.62, zi, zo + s * 0.06, FL - 0.002); b.use(L.step2); flat(-0.60, 0.60, zi - s * 0.012, zi + s * 0.040, FL + 0.0035); if (lo && s < 0) return;
  if (s > 0) { const n = lo ? 12 : 26; b.use(L.plateT); const o = b.v(0, FL + 0.002, JOINT, 0, 1, 0), id = Array.from({ length: n }, (_, i) => b.v(Math.cos(i / n * Math.PI * 2) * 0.862, FL + 0.002, JOINT + Math.sin(i / n * Math.PI * 2) * 0.862, 0, 1, 0)); for (let i = 0; i < n; i++) face(b, o, id[i], id[(i + 1) % n]); }
  if (lo) return; for (const g of [1, -1]) { // white panes that light the joint, warnings below them, loudspeakers in the upper corners
    b.use(L.cream2); wall(g * 0.990, g * 1.085, 1.24, 2.00, zo + s * 0.004); b.use(L.step2); wall(g * 1.000, g * 1.085, 1.040, 1.150, zo + s * 0.004); b.use(L.red2); wall(g * 1.012, g * 1.073, 1.052, 1.092, zo + s * 0.006); spinAt(b, [g * 0.965, 2.235, zo], [0, 0, s], 0.062, 0.010, 10, L.pit); b.use(L.panel); }
  if (s > 0) for (const g of [1, -1]) { // a rail on either side of the round plate: a long loop on an upright pole
    const x = g * 0.745, O = [[0.150, 0.70], [0.150, 1.80], [0.115, 1.93], [0, 1.985], [-0.115, 1.93], [-0.150, 1.80], [-0.150, 0.70], [-0.115, 0.57], [0, 0.515], [0.115, 0.57]].map(([z, y]) => [x - g * 0.03, y, JOINT + z]); b.use(L.pole); tube(b, [[x, FL, JOINT], [x, 2.495, JOINT]], 0.0175, 5, [0, 0, 1], { caps: false }); tube(b, O, 0.0165, 5, [1, 0, 0], { loop: true }); }
}
