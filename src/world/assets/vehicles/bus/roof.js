// Roof of an Xcelsior: the cap over the sign, the long shrouds along both edges and what stands between them. Places measured on bus 8886 seen from above, checked on 8942 and 8935 from the street.
import { E, sheet, box, spin, range, curve, face, circle, sweep, tube, label, fill, plain, dress, mixd, clamp, smooth, ring, rect, flatFill, outline } from './mesh.js';
import { bare, edge, ofZ } from './mask.js';
import { capBase } from './front.js';
import { L } from './look.js';
import { Y } from './plan.js';

export const bez = (a, b, c, d, t) => { const u = 1 - t, w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t; return [0, 1, 2].map(i => w0 * a[i] + w1 * b[i] + w2 * c[i] + w3 * d[i]); };
// Edge between cap and shroud: over z. In front of it the cap ends in a lip over the trough.
const shX = curve([[-4.90, 0.80], [-4.80, 0.93], [-4.72, 1.035], [-4.45, 1.080], [-4.1, 1.118], [-3.75, 1.165], [-3.4, 1.215], [-3.24, 1.243]]), shY = curve([[-4.90, 2.985], [-4.80, 2.985], [-4.72, 2.983], [-4.45, 2.973], [-4.1, 2.949], [-3.75, 2.913], [-3.4, 2.868], [-3.24, 2.850]]);
// Crest of the shroud, and its inner edge a hand further in and lower.
const crX = curve([[-4.90, 0.805], [-4.8, 0.825], [-4.7, 0.858], [-4.57, 0.888], [-4.42, 0.912], [-4.1, 0.940], [-3.73, 0.950], [-3.3, 0.950]]), crY = curve([[-4.90, 2.990], [-4.8, 3.028], [-4.7, 3.062], [-4.57, 3.092], [-4.42, 3.120], [-4.1, 3.160], [-3.73, 3.200], [-3.37, 3.222], [-3.05, 3.228]]);
const TOP = 3.228, RX = 0.95, INNER = 0.055;
const lipZ = x => -4.93 + 0.03 * (x / 0.8) ** 2, lipY = x => 3.008 - 0.024 * (x / 0.8) ** 2;

export function roof(b, P, lod) {
  const lo = lod > 0, zE = P.shroud[1], z0 = -3.24, S1 = ofZ(z0, Y.drip); b.use(L.silver);
  // cap: from the lower edge line over the brow to the lip (front) or to the shroud (sides)
  const U = lo ? [-S1, -2.3, -1.42, -1.2, -0.6, 0, 0.6, 1.2, 1.42, 2.3, S1] : [...range(-S1, -1.75, 0.4), ...range(-1.75, -1.05, 0.1).slice(1), ...range(-1.05, 1.05, 0.21).slice(1), ...range(1.05, 1.75, 0.1).slice(1), ...range(1.75, S1, 0.4).slice(1)], nv = lod === 2 ? 3 : lo ? 5 : 8, p = [0, 0, 0], q = [0, 0, 0];
  const topOf = s => { const a = Math.abs(s), g = s < 0 ? -1 : 1, a1 = 0.86, a2 = 1.40; if (a <= a1) { const x = a * 0.80 / a1; return [g * x, lipY(x), lipZ(x)]; } const zs = a >= a2 ? mixd(-4.62, z0, (a - a2) / (S1 - a2)) : mixd(-4.90, -4.62, ((a - a1) / (a2 - a1)) ** 1.25); return [g * shX(zs), shY(zs), zs]; };
  const cap = (s, v) => { const y0 = capBase(s); bare(s, y0, p); bare(s, y0 + 0.02, q); const T = topOf(s), d = Math.hypot(T[0] - p[0], T[1] - p[1], T[2] - p[2]), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]].map(w => w / Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])), side = smooth(1.25, 1.75, Math.abs(s)), k0 = d * mixd(0.24, 0.36, side), k1 = d * mixd(0.52, 0.30, side), h = [T[0] - p[0], 0, T[2] - p[2]], l = Math.hypot(h[0], h[2]) || 1, rise = mixd(0.02, 0.55, side) * k1; return bez(p, [p[0] + u[0] * k0, p[1] + u[1] * k0, p[2] + u[2] * k0], [T[0] - h[0] / l * k1, T[1] - rise, T[2] - h[2] / l * k1], T, v); };
  if (lod < 2) capPanel(b, cap, U, nv, lod); else sheet(b, U.length, nv, (i, j) => cap(U[i], j / (nv - 1)), { flip: false });
  if (lo) { const on = (s, y) => { let a = 0, c = 0.6; for (let i = 0; i < 14; i++) { const m = (a + c) / 2; if (cap(s, m)[1] < y) a = m; else c = m; } return cap(s, a); }; b.use(L.amber); for (const s of [-1.118, -0.161, 0, 0.161, 1.118]) { const n = [Math.abs(s) > 1 ? Math.sign(s) * 0.4 : 0, 0.4, -0.85], id = [[-0.055, 2.80], [0.055, 2.80], [0.055, 2.842], [-0.055, 2.842]].map(([d, y]) => { const q = on(s + d, y); return b.v(...q.map((v, i) => v + n[i] * 0.008), ...n); }); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); } }
  // lip: rolls over into the trough
  if (lod < 2) { const X = range(-0.80, 0.80, lo ? 0.4 : 0.1), rows = lo ? [[0, 0], [0.05, -0.09]] : [[0, 0], [0.018, -0.002], [0.030, -0.012], [0.036, -0.03], [0.040, -0.115]]; sheet(b, X.length, rows.length, (i, j) => [X[i], lipY(X[i]) + rows[j][1], lipZ(X[i]) + rows[j][0]]); }
  if (lod < 2) for (const g of [1, -1]) gutter(b, g, z0, zE - 0.02); for (const g of [1, -1]) shroud(b, g, P, lod, zE);
  if (lod < 3) equipment(b, P, lod);
}
// The cap is cut by the seam between mask and roof, by the slots and the lamps over the sign.
const SEAMS = [[1.405, 0], [1.425, 0.18], [1.44, 0.36], [1.425, 0.60], [1.385, 0.82], [1.32, 1]];
export function capPanel(b, cap, U, nv, lod, SEAM = SEAMS) {
  const H = new Float64Array(6), e = 0.004, S = { at(s, v) { const a = cap(s - e, v), c = cap(s + e, v), d = cap(s, v - e), f = cap(s, v + e), o = cap(s, v), ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = f[0] - d[0], vy = f[1] - d[1], vz = f[2] - d[2]; let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; const l = Math.hypot(x, y, z) || 1; H[0] = o[0]; H[1] = o[1]; H[2] = o[2]; H[3] = x / l; H[4] = y / l; H[5] = z / l; return H; } };
  const V = range(0, 1, 1 / (nv - 1)), all = [...U.map(s => [s, 0, 0]), ...U.slice().reverse().map(s => [s, 1, 0])], grid = plain(U, V); b.use(L.silver); if (lod) { fill(b, S, [all], grid); return; }
  // length of the surface along v at a place, to give the slots their true size
  const vOf = (s, y) => { let lo = 0, hi = 0.6; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (cap(s, m)[1] < y) lo = m; else hi = m; } return (lo + hi) / 2; }, G = E.GAP, cuts = [], slot = g => { const a = range(0.292, 0.888, 0.1), l = [...a.map(s => [g * s, vOf(s, 2.8035), 6]), ...a.slice().reverse().map(s => [g * s, vOf(s, 2.841), 6])]; return g > 0 ? l : l.reverse(); };
  const lamp = (s, w) => { const a = s - w / 2, c = s + w / 2; return [[a, vOf(s, 2.7985), 7], [c, vOf(s, 2.7985), 7], [c, vOf(s, 2.845), 7], [a, vOf(s, 2.845), 7]]; }; const LM = [lamp(-0.161, 0.128), lamp(0, 0.128), lamp(0.161, 0.128)]; cuts.push(slot(1), slot(-1), ...LM);
  const line = g => { const n = SEAM.map(([s, v]) => [g * s, v, G]), c = curve(SEAM.map(([s, v]) => [v, s])), P = range(0, 1, 0.06).map(v => [g * c(v), v]); void n; return P; }, part = (g, front) => { const q = line(g), far = front ? 0 : g * 9, off = front ? -g * 0.0012 : g * 0.0012, loop = [...q.map(p => [p[0] + off, p[1] === 0 ? -0.1 : p[1] === 1 ? 1.1 : p[1], G]), [far, 1.1, 0], [far, -0.1, 0]]; return loop; };
  let F = [all]; for (const g of [1, -1]) F = and2(F, part(g, true), g); const W = [1, -1].map(g => { const l = part(g, false); return cutIn([all], l); });
  for (const c of cuts) F = subIn(F, c);
  const D = { [G]: [[0.0016, -0.0050, 0.7, 0.7, L.dark]], 6: [[0.0020, -0.0020, 0.7, 0.7, -1], [0.0040, -0.0130, 0.95, 0.3, L.black]], 7: [[0.0010, -0.0020, 0.8, 0.6, -1], [0.0030, -0.0070, 0.9, 0.4, L.black]] };
  dress(b, fill(b, S, F, grid), D); for (const w of W) { b.use(L.silver); dress(b, fill(b, S, w, grid), D); }
  const low = h => ({ at(s, v) { const Q = S.at(s, v); Q[0] += Q[3] * h; Q[1] += Q[4] * h; Q[2] += Q[5] * h; return Q; } }); b.use(L.black); for (const g of [1, -1]) fill(b, low(-0.0125), [grow(slot(g), 0.004)], grid);
  // marker lamps: amber domes in shallow pockets
  b.use(L.black); for (const l of LM) fill(b, low(-0.0068), [grow(l, 0.003)], grid); for (const s of [-0.161, 0, 0.161]) marker(b, S, s - 0.056, s + 0.056, vOf(s, 2.8020), vOf(s, 2.8415), L.amber);
  for (const g of [1, -1]) { const s = g * 1.118; pocketLamp(b, S, s, 0.064, vOf(s, 2.8005), vOf(s, 2.842)); }
}
const grow = (l, d) => { const cx = l.reduce((s, p) => s + p[0], 0) / l.length, cy = l.reduce((s, p) => s + p[1], 0) / l.length; return l.map(p => [p[0] + Math.sign(p[0] - cx) * d, p[1] + Math.sign(p[1] - cy) * d * 2, 0]); };
import { and, sub, bool, ccw } from './mesh.js';
const cutIn = (A, l) => and(A, ccw(l)), subIn = (A, l) => sub(A, ccw(l)); const and2 = (A, l) => { const a = ccw(l), x = Math.sign(l[0][0]); const big = l.slice(0, -2), s = [...big, [-9 * x, 1.1, 0], [-9 * x, -0.1, 0]]; void a; return and(A, ccw(s)); };
// Lamp glass on a chart: bevelled edges, slightly domed.
export function marker(b, S, s0, s1, v0, v1, m) { const at = (s, v, h, k) => { const H = S.at(s, v); return [H[0] + H[3] * h, H[1] + H[4] * h, H[2] + H[5] * h, H[3], H[4], H[5], k]; }, ds = (s1 - s0) * 0.10, dv = (v1 - v0) * 0.18, A = [[s0, v0], [s1, v0], [s1, v1], [s0, v1]].map(p => at(...p, -0.006)), B = [[s0 + ds * 0.4, v0 + dv * 0.4], [s1 - ds * 0.4, v0 + dv * 0.4], [s1 - ds * 0.4, v1 - dv * 0.4], [s0 + ds * 0.4, v1 - dv * 0.4]].map(p => at(...p, 0.004)), C = [[s0 + ds, v0 + dv], [s1 - ds, v0 + dv], [s1 - ds, v1 - dv], [s0 + ds, v1 - dv]].map(p => at(...p, 0.0065)); b.use(m); const quad = (p, q, r, t) => { const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = t[0] - p[0], vy = t[1] - p[1], vz = t[2] - p[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = (Math.hypot(x, y, z) || 1) * (x * p[3] + y * p[4] + z * p[5] < 0 ? -1 : 1), id = [p, q, r, t].map(w => b.v(w[0], w[1], w[2], x / l, y / l, z / l)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); }; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(A[i], A[j], B[j], B[i]); quad(B[i], B[j], C[j], C[i]); } quad(...C); }
function pocketLamp(b, S, s, w, v0, v1) { marker(b, S, s - w, s + w, v0 - 0.02, v1 + 0.02, L.silver); const T = { at(a, c) { const H = S.at(a, c); for (let i = 0; i < 3; i++) H[i] += H[i + 3] * 0.0075; return H; } }; marker(b, T, s - w * 0.86, s + w * 0.86, v0 + 0.004, v1 - 0.004, L.amber); }

// ---------------------------------------------------------------- shrouds
// Section at z: foot, crest, inner edge. Behind the cap the foot runs along the gutter.
const FACE = [[0, 0], [0.30, 0.42], [0.55, 0.72], [0.72, 0.87], [0.86, 0.963], [1, 1]];
export const capTop = x => [x, lipY(x), lipZ(x)];
export function section(z, n) {
  const zc = Math.min(z, -3.24), fx = z < -3.24 ? shX(zc) : 1.2495, fy = z < -3.24 ? shY(zc) : 2.853, cx = z < -3.05 ? crX(Math.min(z, -3.3)) : RX, cy = z < -3.05 ? crY(z) : TOP, h = cy - fy, w = fx - cx, o = [], k = smooth(-4.9, -3.6, z);
  // outer face: leans about 18 degrees, then turns over with a radius of some 17 cm; in front it begins hollow where it grows out of the cap
  const r = Math.min(0.17, h * 0.62), lean = 0.31; for (let i = 0; i <= n; i++) { const t = i / n; let x, y; const b0 = [fx, fy], b1 = [fx - lean * h * 0.62 * mixd(1.6, 1, k), fy + h * 0.62], b2 = [cx + r * 0.85, cy], b3 = [cx, cy], u = 1 - t; x = u * u * u * b0[0] + 3 * u * u * t * b1[0] + 3 * u * t * t * b2[0] + t * t * t * b3[0]; y = u * u * u * b0[1] + 3 * u * u * t * b1[1] + 3 * u * t * t * b2[1] + t * t * t * b3[1]; o.push([x, y]); }
  o.push([cx - INNER * 0.5, cy - 0.008], [cx - INNER * 0.85, cy - 0.026], [cx - INNER, cy - 0.05]); return o;
}
function shroud(b, g, P, lod, zE) {
  const lo = lod > 0, n = lod === 2 ? 2 : lo ? 4 : 6, joints = P.shroud[2], piece = (z0, z1, dz, end, cap0) => {
    const Z = range(z0, z1, dz), R = []; for (const z of Z) R.push(section(z, n).map(([x, y]) => [g * x, y, z]));
    if (end) { // rounded rear end: the section sinks and the face bends inwards
      const m = lo ? 4 : 6; for (let i = 1; i <= m; i++) { const w = i / m * Math.PI / 2, s = Math.sin(w), c = Math.cos(w); R.push(section(z1, n).map(([x, y]) => { const t = (y - 2.853) / (TOP - 2.853); return [g * (RX - 0.055 + (x - RX + 0.055) * (0.35 + 0.65 * c)), 2.853 + (y - 2.853) * (0.12 * (1 - s) + 0.88 * Math.sqrt(Math.max(0, 1 - s * s * 0.985))), z1 + (0.33 - 0.10 * t) * s]; })); } }
    b.use(L.silver); sheet(b, R.length, R[0].length, (i, j) => R[i][j], { flip: g > 0 });
    // inner wall down to the trough, light grey, with a few ribs
    if (lod < 2) { b.use(L.roofG); const I = R.map(r => r.at(-1)); sheet(b, I.length, 2, (i, j) => j ? [I[i][0] - g * 0.004, Math.max(2.885, I[i][1] - 0.4), I[i][2]] : [I[i][0] - g * 0.001, I[i][1], I[i][2]], { flip: g > 0 }); }
    if (cap0) { b.use(L.dark); const r = R[0], c = b.v(g * 1.0, 2.95, z0, 0, 0, -1), id = r.map(p => b.v(p[0], p[1], p[2], 0, 0, -1)); for (let j = 0; j < id.length - 1; j++) face(b, c, id[j], id[j + 1]); } };
  if (lod === 2) { piece(-4.86, -3.24, 0.4, false); piece(-3.24, zE - 0.33, 9, true); return; }
  piece(-4.895, -3.242, lo ? 0.3 : 0.19, false); const Z = [-3.236, ...joints, zE - 0.33]; for (let i = 0; i < Z.length - 1; i++) piece(Z[i] + (i ? 0.003 : 0), Z[i + 1] - (i < Z.length - 2 ? 0.003 : 0), lo ? 3 : 0.7, i === Z.length - 2, i > 0 || true);
  if (!lo) { b.use(L.black); for (const z of [-3.24, ...joints]) for (const d of [-0.10, 0.10]) for (const y of [2.905]) { const s = section(z + d, n), p = s.find(q => q[1] >= y) ?? s[1]; spinAt(b, [g * (p[0] + 0.003), p[1], z + d], [g * 0.95, 0.31, 0], 0.011, 0.004, 5); } }
}
export function gutter(b, g, z0, z1) { b.use(L.dark); const k = [[1.2488, 2.8536, z0], [1.2488, 2.8536, z1], [1.222, 2.834, z1], [1.222, 2.834, z0]].map(([x, y, z]) => b.v(g * x, y, z, g * 0.5, 0.87, 0)); face(b, k[0], k[1], k[2]); face(b, k[0], k[2], k[3]); }
// Small disc facing a direction.
export function spinAt(b, c, n, r, h, seg = 8, m = null) { if (m) b.use(m); const l = Math.hypot(...n), a = n.map(v => v / l), u = Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let p = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]]; const k = Math.hypot(...p); p = p.map(v => v / k); const q = [a[1] * p[2] - a[2] * p[1], a[2] * p[0] - a[0] * p[2], a[0] * p[1] - a[1] * p[0]], R = [], T = [], mid = b.v(c[0] + a[0] * h, c[1] + a[1] * h, c[2] + a[2] * h, ...a); for (let i = 0; i < seg; i++) { const w = i / seg * Math.PI * 2, C = Math.cos(w), S = Math.sin(w), d = [0, 1, 2].map(j => p[j] * C + q[j] * S); R.push(b.v(...c.map((v, j) => v + d[j] * r), ...d)); T.push([b.v(...c.map((v, j) => v + d[j] * r * 0.92 + a[j] * h), ...d.map((v, j) => v * 0.7 + a[j] * 0.7)), b.v(...c.map((v, j) => v + d[j] * r * 0.92 + a[j] * h), ...a)]); } for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; face(b, R[i], R[j], T[j][0]); face(b, R[i], T[j][0], T[i][0]); face(b, mid, T[i][1], T[j][1]); } }

// ---------------------------------------------------------------- what stands in the trough
export const top = (b, x0, x1, z0, z1, y, m) => { b.use(m); const k = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => b.v(x, y, z, 0, 1, 0)); face(b, k[0], k[1], k[2]); face(b, k[0], k[2], k[3]); };
// Dark grooves in a light lid: narrow sunken strips.
export function slats(b, x0, x1, z0, z1, y, n, along, m) { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, w = (along === 'x' ? z1 - z0 : x1 - x0) / n * 0.21; if (along === 'x') { const z = mixd(z0, z1, t); top(b, x0, x1, z - w, z + w, y, m); } else { const x = mixd(x0, x1, t); top(b, x - w, x + w, z0, z1, y, m); } } }
export function lid(b, x0, x1, y0, y1, z0, z1, m, r = 0.012) { b.use(m); box(b, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, r, 1); }
function equipment(b, P, lod) {
  const lo = lod > 0, W = L.roofW, floor = 2.89; top(b, -0.90, 0.90, -4.90, 6.2, floor, L.roofG); for (const g of [1, -1]) { b.use(L.roofG); const id = [[g * 0.90, floor, 5.6], [g * 1.2, 2.845, 5.6], [g * 1.2, 2.845, 6.2], [g * 0.90, floor, 6.2]].map(p => b.v(...p, g * 0.15, 1, 0)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); }
  // ribbed plate with the front hatch
  if (!lo) for (let i = 0; i < 9; i++) { b.use(L.roofG); box(b, -0.62 + i * 0.155, floor + 0.006, -4.38, 0.06, 0.012, 0.94); }
  if (lod < 2) hatch(b, -0.17, -4.66, 0.64, 0.50, floor + 0.02, lo);
  // air conditioner: box with a slatted lid, then the unit with four fans
  lid(b, -0.665, 0.665, floor, 3.152, -3.845, -2.80, L.roofG, lo ? 0 : 0.008); lid(b, -0.672, 0.672, lo ? 3.15 : 3.156, 3.192, -3.852, -2.803, W, lo ? 0 : 0.008); lid(b, -0.672, 0.672, floor, 3.186, -2.797, -0.80, W, lo ? 0 : 0.008);
  if (lod < 2) { slats(b, -0.57, 0.57, -3.78, -2.88, 3.1925, lo ? 6 : 12, 'x', L.roofD); for (const g of [1, -1]) slats(b, Math.min(g * 0.27, g * 0.60), Math.max(g * 0.27, g * 0.60), -2.70, -0.95, 3.1865, lo ? 3 : 5, 'z', L.roofD); [-2.48, -2.14, -1.77, -1.43].forEach(z => fan(b, 0.05, 3.187, z, 0.158, lo)); }
  // shelves with aerials beside it
  for (const g of [1, -1]) top(b, Math.min(g * 0.672, g * 0.90), Math.max(g * 0.672, g * 0.90), -2.80, -0.80, 3.150, L.roofG);
  if (!lo) { b.use(W); const cyl = (x, z, r, h, y = 3.15) => { b.use(W); turned(b, x, y, z, [[r * 1.04, 0], [r, h * 0.86], [r * 0.8, h], [0, h]], 9); }; turned(b, -0.785, 3.15, -2.66, [[0.052, 0], [0.047, 0.03], [0.020, 0.10], [0, 0.138]], 9); turned(b, -0.785, 3.15, -2.46, [[0.026, 0], [0.024, 0.014], [0, 0.017]], 8, L.black); cyl(-0.785, -2.05, 0.055, 0.085); cyl(-0.785, -1.80, 0.055, 0.095); for (const [z, r, h] of [[-2.70, 0.012, 0.04], [-2.43, 0.012, 0.045], [-2.12, 0.05, 0.05], [-1.80, 0.038, 0.045], [-1.05, 0.045, 0.07]]) cyl(0.785, z, r, h); turned(b, 0.785, 3.15, -1.42, [[0.028, 0], [0.026, 0.014], [0, 0.017]], 8, L.black); }
  // batteries: flat white box with the number of the bus, recesses at its corners
  lid(b, -0.688, 0.688, floor, 3.198, -0.790, 1.415, W, lo ? 0 : 0.010); if (lod < 2) { top(b, -0.665, 0.665, 0.305, 0.311, 3.1986, L.roofD); for (const [x, z] of [[0.55, -0.62], [-0.55, -0.62], [0.55, 1.23], [-0.55, 1.23]]) top(b, x - 0.045, x + 0.045, z - 0.03, z + 0.03, 3.1987, L.fan); const l = P.roofNo; if (l) { b.use(W); const R = l.R, S = { at: (z, x) => [x, 3.1992, z, 0, 1, 0] }; label(b, S, 1.05, -0.46, 0.18, -0.18, R, { nu: 1, nv: 1 }); } }
  // blowers on a black deck
  lid(b, -0.55, 0.62, 3.02, 3.09, 1.45, 2.12, L.fan, 0); if (!lo) { for (const [x, z] of [[0.28, 1.62], [0.28, 1.95], [-0.10, 1.62], [-0.10, 1.95]]) { turned(b, x, 3.09, z, [[0.145, 0], [0.145, 0.055], [0.150, 0.064], [0.118, 0.082], [0, 0.120]], 11, L.blow); } lid(b, -0.46, -0.28, 3.09, 3.17, 1.68, 1.88, L.fan, 0.005); }
  else for (const z of [1.62, 1.95]) lid(b, -0.22, 0.40, 3.09, 3.19, z - 0.13, z + 0.13, L.blow, 0);
  // second lid, hatch, and the grey roof behind
  lid(b, -0.86, 0.80, 3.08, 3.150, 2.15, 3.12, W, lo ? 0 : 0.010); if (lod < 2) { slats(b, -0.75, 0.70, 2.32, 3.02, 3.1505, lo ? 4 : 9, 'x', L.roofD); lid(b, -0.88, 0.88, floor, 3.04, 3.12, 5.10, L.roofG, 0); hatch(b, -0.46, 3.62, 0.60, 0.58, 3.04, lo); if (!lo) for (let i = 0; i < 6; i++) { b.use(L.roofD); top(b, -0.05 + i * 0.12, -0.02 + i * 0.12, 3.16, 5.0, 3.0405, L.roofD); } }
  // radiator hood at the rear, tilted, with mesh
  hood(b, lo);
  if (lod < 2) { b.use(L.pipe); const q = [[-0.80, 2.84, 6.20], [-0.80, 3.02, 6.20], [-0.80, 3.10, 6.215], [-0.80, 3.155, 6.25], [-0.80, 3.19, 6.31], [-0.80, 3.20, 6.36]]; tube(b, q, 0.045, lo ? 5 : 12, [1, 0, 0]); if (!lo) spinAt(b, [-0.80, 3.20, 6.361], [0, 0.1, 1], 0.036, 0.001, 12, L.dark); }
}
function fan(b, x, y, z, r, lo) { spinAt(b, [x, y + 0.0004, z], [0, 1, 0], r, 0.0012, lo ? 8 : 14, L.fan); if (lo) return; b.use(L.roofW); const n = 12, id = []; for (let i = 0; i <= n; i++) { const w = i / n * Math.PI * 2, c = Math.cos(w), s = Math.sin(w); id.push([b.v(x + c * (r + 0.004), y, z + s * (r + 0.004), c, 0.3, s), b.v(x + c * r, y + 0.014, z + s * r, 0, 1, 0), b.v(x + c * (r - 0.008), y + 0.012, z + s * (r - 0.008), -c * 0.5, 0.9, -s * 0.5)]); } for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { face(b, id[i][k], id[i + 1][k], id[i + 1][k + 1]); face(b, id[i][k], id[i + 1][k + 1], id[i][k + 1]); } for (const a of [0.6, 0.6 + Math.PI / 2]) { b.use(L.roofW); sweep(b, [[-0.006, -0.002], [0.006, -0.002], [0.006, 0.003], [-0.006, 0.003]], [[x - Math.cos(a) * r, y + 0.011, z - Math.sin(a) * r], [x + Math.cos(a) * r, y + 0.011, z + Math.sin(a) * r]], [0, 1, 0], { caps: false }); } for (const q of [0.62]) { b.use(L.steel); const c = Array.from({ length: 8 }, (_, i) => { const w = i / 8 * Math.PI * 2; return [x + Math.cos(w) * r * q, y + 0.009, z + Math.sin(w) * r * q]; }); sweep(b, circle(0.0025, 3), c, [0, 1, 0], { loop: true, caps: false }); } spinAt(b, [x, y + 0.009, z], [0, 1, 0], 0.03, 0.006, 10, L.steel); }
// Turned about an upright axis: [[radius, height], …] from below.
export function turned(b, x, y, z, prof, seg, m = null) { if (m) b.use(m); const t = b.nv, n = prof.length; spin(b, prof.map(([r, h]) => [h, r]).reverse(), seg); for (let i = t; i < b.nv; i++) { const k = i * 3, P = b.P, N = b.N, px = P[k], py = P[k + 1], pz = P[k + 2], nx = N[k], ny = N[k + 1], nz = N[k + 2]; P[k] = x + py; P[k + 1] = y + px; P[k + 2] = z + pz; N[k] = ny; N[k + 1] = nx; N[k + 2] = nz; } void n; const I = b.I; const j0 = b.ni; void j0; fixWinding(b, t); }
// Turn triangles made since vertex t so that they agree with their normals.
export function fixWinding(b, t) { const { I, P, N } = b; for (let i = b.ni - 3; i >= 0; i -= 3) { const a = I[i], c = I[i + 1], d = I[i + 2]; if (a < t || c < t || d < t) break; const x0 = P[c * 3] - P[a * 3], y0 = P[c * 3 + 1] - P[a * 3 + 1], z0 = P[c * 3 + 2] - P[a * 3 + 2], x1 = P[d * 3] - P[a * 3], y1 = P[d * 3 + 1] - P[a * 3 + 1], z1 = P[d * 3 + 2] - P[a * 3 + 2], s = (y0 * z1 - z0 * y1) * (N[a * 3] + N[c * 3] + N[d * 3]) + (z0 * x1 - x0 * z1) * (N[a * 3 + 1] + N[c * 3 + 1] + N[d * 3 + 1]) + (x0 * y1 - y0 * x1) * (N[a * 3 + 2] + N[c * 3 + 2] + N[d * 3 + 2]); if (s < 0) { I[i + 1] = d; I[i + 2] = c; } } }
export function hatch(b, x, z, w, d, y, lo) { b.use(L.roofW); const at = (i, j) => { const R = [[1.0, 0], [0.985, 0.035], [0.95, 0.055], [0.86, 0.064], [0, 0.068]]; const a = i / 24 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 6 + Math.abs(s) ** 6) ** (-1 / 6); return [x + c * k * w / 2 * R[j][0], y + R[j][1], z + s * k * d / 2 * R[j][0]]; }; if (lo) { lid(b, x - w / 2, x + w / 2, y, y + 0.06, z - d / 2, z + d / 2, L.roofW, 0); return; } sheet(b, 24, 5, at, { wrapU: true, flip: true }); }
function hood(b, lo) { // sloping front with mesh, flat top, sides falling away
  const x = [0.62, -0.72], y0 = 2.86, y1 = 3.165, z0 = 5.42, z1 = 5.62, z2 = 6.26, z3 = 6.40, id = (p, n, m) => { b.use(m); const k = p.map(q => b.v(...q, ...n)); face(b, k[0], k[1], k[2]); face(b, k[0], k[2], k[3]); }; const [a, c] = x, i = 0.10; id([[a, y0, z0], [c, y0, z0], [c + i, y1, z1], [a - i, y1, z1]], [0, 0.55, -0.83], L.roofW); id([[a - i, y1, z1], [c + i, y1, z1], [c + i, y1 - 0.02, z2], [a - i, y1 - 0.02, z2]], [0, 1, 0.03], L.roofW); id([[a - i, y1 - 0.02, z2], [c + i, y1 - 0.02, z2], [c, y0 + 0.08, z3], [a, y0 + 0.08, z3]], [0, 0.5, 0.86], L.roofW); id([[a, y0, z0], [a - i, y1, z1], [a - i, y1 - 0.02, z2], [a, y0, z3]], [0.95, 0.3, 0], L.roofW); id([[c, y0, z0], [c + i, y1, z1], [c + i, y1 - 0.02, z2], [c, y0, z3]], [-0.95, 0.3, 0], L.roofW); if (!lo) { const e = 0.004, k = t => [mixd(a, a - i, t), mixd(y0, y1, t) + e * 0.55, mixd(z0, z1, t) - e * 0.83], m = t => [mixd(c, c + i, t), mixd(y0, y1, t) + e * 0.55, mixd(z0, z1, t) - e * 0.83]; const q0 = k(0.2), q1 = m(0.2), q2 = m(0.86), q3 = k(0.86); q0[0] -= 0.05; q3[0] -= 0.05; q1[0] += 0.05; q2[0] += 0.05; id([q0, q1, q2, q3], [0, 0.55, -0.83], L.mesh); } }
void clamp; void edge; void bool; void ring; void rect; void flatFill; void outline; void FACE;
