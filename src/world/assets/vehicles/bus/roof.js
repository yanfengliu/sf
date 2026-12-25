// Roof of an Xcelsior: the cap over the sign, the long shrouds along both edges and what stands between them. Places measured on bus 8886 seen from above, checked on 8942 and 8935 from the street.
import { E, sheet, box, spin, range, curve, face, circle, sweep, tube, label, fill, plain, dress, mixd, clamp, smooth, ring, rect, flatFill, outline, lift, wire } from './mesh.js';
import { bare, edge, ofZ } from './mask.js';
import { capBase } from './front.js';
import { L } from './look.js';
import { Y } from './plan.js';

export const bez = (a, b, c, d, t) => { const u = 1 - t, w0 = u * u * u, w1 = 3 * u * u * t, w2 = 3 * u * t * t, w3 = t * t * t; return [0, 1, 2].map(i => w0 * a[i] + w1 * b[i] + w2 * c[i] + w3 * d[i]); };
// Edge between cap and shroud: over z. In front of it the cap ends in a lip over the trough.
const shX = curve([[-4.90, 0.80], [-4.80, 0.93], [-4.72, 1.035], [-4.45, 1.080], [-4.1, 1.118], [-3.75, 1.165], [-3.4, 1.215], [-3.24, 1.243]]), shY = curve([[-4.90, 2.985], [-4.80, 2.985], [-4.72, 2.983], [-4.45, 2.973], [-4.1, 2.949], [-3.75, 2.913], [-3.4, 2.868], [-3.24, 2.850]]);
// Crest of the shroud, and its inner edge a hand further in and lower.
const crX = curve([[-4.90, 0.805], [-4.8, 0.825], [-4.7, 0.858], [-4.57, 0.888], [-4.42, 0.912], [-4.1, 0.940], [-3.73, 0.950], [-3.3, 0.950]]), crY = curve([[-4.90, 2.990], [-4.8, 3.028], [-4.7, 3.062], [-4.57, 3.092], [-4.42, 3.120], [-4.1, 3.156], [-3.73, 3.190], [-3.37, 3.208], [-3.05, 3.214]]);
const RX = 0.95, INNER = 0.055, topZ = z => 3.214 - 0.012 * smooth(-3, 5, z); // it sinks a little towards the rear: 8806, 8886 and 8935 agree on 3.20 there
const lipZ = x => -4.93 + 0.03 * (x / 0.8) ** 2, lipY = x => 3.008 - 0.024 * (x / 0.8) ** 2;

export function roof(b, P, lod) {
  const lo = lod > 0; if (P.front) capAll(b, lod); // gutter: at the joint its dark strip stops before the last piece of the shroud
  if (lod < 2) for (const g of [1, -1]) gutter(b, g, P.front ? -3.24 : -0.60, P.tails ? P.tails[g > 0 ? 1 : 0][0] + 0.18 : 2.40); if (P.joins && lod < 2) for (const g of [1, -1]) { const [a, c] = P.front ? [2.40, P.shroud[1]] : [P.shroud[0], -0.60]; b.use(L.silver); const k = [[2.8415, a], [2.8415, c], [2.8565, c], [2.8565, a]].map(([y, z]) => b.v(g * 1.2506, y, z, g, 0.1, 0)); face(b, k[0], k[1], k[2]); face(b, k[0], k[2], k[3]); } for (const g of [1, -1]) shroud(b, g, P, lod, P.shroud[1]);
  if (lod < 3) equipment(b, P, lod);
}
function capAll(b, lod) {
  const lo = lod > 0, z0 = -3.24, S1 = ofZ(z0, Y.drip); b.use(L.silver);
  // cap: from the lower edge line over the brow to the lip (front) or to the shroud (sides)
  const U = lo ? [-S1, -2.3, -1.42, -1.2, -0.6, 0, 0.6, 1.2, 1.42, 2.3, S1] : [...range(-S1, -1.75, 0.4), ...range(-1.75, -1.05, 0.1).slice(1), ...range(-1.05, 1.05, 0.21).slice(1), ...range(1.05, 1.75, 0.1).slice(1), ...range(1.75, S1, 0.4).slice(1)], nv = lod === 2 ? 3 : lo ? 5 : 8, p = [0, 0, 0], q = [0, 0, 0];
  const topOf = s => { const a = Math.abs(s), g = s < 0 ? -1 : 1, a1 = 0.86, a2 = 1.40; if (a <= a1) { const x = a * 0.80 / a1; return [g * x, lipY(x), lipZ(x)]; } const zs = a >= a2 ? mixd(-4.62, z0, (a - a2) / (S1 - a2)) : mixd(-4.90, -4.62, ((a - a1) / (a2 - a1)) ** 1.25); return [g * shX(zs), shY(zs), zs]; };
  const cap = (s, v) => { const y0 = capBase(s); bare(s, y0, p); bare(s, y0 + 0.02, q); const T = topOf(s), d = Math.hypot(T[0] - p[0], T[1] - p[1], T[2] - p[2]), u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]].map(w => w / Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])), side = smooth(1.25, 1.75, Math.abs(s)), k0 = d * mixd(0.24, 0.36, side), k1 = d * mixd(0.52, 0.30, side), h = [T[0] - p[0], 0, T[2] - p[2]], l = Math.hypot(h[0], h[2]) || 1, rise = mixd(0.02, 0.55, side) * k1; return bez(p, [p[0] + u[0] * k0, p[1] + u[1] * k0, p[2] + u[2] * k0], [T[0] - h[0] / l * k1, T[1] - rise, T[2] - h[2] / l * k1], T, v); };
  if (lod < 2) capPanel(b, cap, U, nv, lod); else sheet(b, U.length, nv, (i, j) => cap(U[i], j / (nv - 1)), { flip: false });
  if (lo) { browLamps(b, cap); }
  // lip: rolls over into the trough
  if (lod < 2) { b.use(L.silver); const X = range(-0.80, 0.80, lo ? 0.4 : 0.1), rows = lo ? [[0, 0], [0.05, -0.09]] : [[0, 0], [0.018, -0.002], [0.030, -0.012], [0.036, -0.03], [0.040, -0.115]]; sheet(b, X.length, rows.length, (i, j) => [X[i], lipY(X[i]) + rows[j][1], lipZ(X[i]) + rows[j][0]]); }
}
// The five lamps over the sign, flat, for the farther levels.
export function browLamps(b, cap, CL = CORNER) { const on = (s, y) => { let a = 0, c = 0.6; for (let i = 0; i < 14; i++) { const m = (a + c) / 2; if (cap(s, m)[1] < y) a = m; else c = m; } return cap(s, a); }; b.use(L.amber); for (const s of [-CL[0], -0.161, 0, 0.161, CL[0]]) { const far = Math.abs(s) > 1, n = [far ? Math.sign(s) * 0.4 : 0, 0.4, -0.85], m = far ? CL[1] : 2.8213, id = [[-0.055, m - 0.021], [0.055, m - 0.021], [0.055, m + 0.021], [-0.055, m + 0.021]].map(([d, y]) => { const q = on(s + d, y); return b.v(...q.map((v, i) => v + n[i] * 0.008), ...n); }); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); } }
// The cap is cut by the seam between mask and roof, by the slots and the lamps over the sign.
const CORNER = [1.118, 2.8213], SEAMS = [[1.405, 0], [1.425, 0.18], [1.44, 0.36], [1.425, 0.60], [1.385, 0.82], [1.32, 1]];
export function capPanel(b, cap, U, nv, lod, SEAM = SEAMS, CL = CORNER) { // CL: place of the corner lamps
  const H = new Float64Array(6), e = 0.004, S = { at(s, v) { const a = cap(s - e, v), c = cap(s + e, v), d = cap(s, v - e), f = cap(s, v + e), o = cap(s, v), ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = f[0] - d[0], vy = f[1] - d[1], vz = f[2] - d[2]; let x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux; const l = Math.hypot(x, y, z) || 1, h = v < -1e-4 ? -0.0022 : 0; H[3] = x / l; H[4] = y / l; H[5] = z / l; for (let i = 0; i < 3; i++) H[i] = o[i] + H[i + 3] * h; return H; } };
  const V = range(0, 1, 1 / (nv - 1)); V[0] = -0.02; const all = [...U.map(s => [s, -0.02, 0]), ...U.slice().reverse().map(s => [s, 1, 0])], grid = plain(U, V); b.use(L.silver); if (lod) { fill(b, S, [all], grid); return; }
  // length of the surface along v at a place, to give the slots their true size
  const vOf = (s, y) => { const y0 = cap(s, 0)[1]; if (y < y0) return (y - y0) / (cap(s, 0.02)[1] - y0) * 0.02; let lo = 0, hi = 0.6; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (cap(s, m)[1] < y) lo = m; else hi = m; } return (lo + hi) / 2; }, G = E.GAP, cuts = [], slot = g => { const a = range(0.292, 0.888, 0.1), l = [...a.map(s => [g * s, vOf(s, 2.8035), 6]), ...a.slice().reverse().map(s => [g * s, vOf(s, 2.841), 6])]; return g > 0 ? l : l.reverse(); };
  const lamp = (s, w) => { const a = s - w / 2, c = s + w / 2; return [[a, vOf(s, 2.7985), 7], [c, vOf(s, 2.7985), 7], [c, vOf(s, 2.845), 7], [a, vOf(s, 2.845), 7]]; }; const LM = [lamp(-0.161, 0.128), lamp(0, 0.128), lamp(0.161, 0.128)]; cuts.push(slot(1), slot(-1), ...LM);
  const line = g => { const n = SEAM.map(([s, v]) => [g * s, v, G]), c = curve(SEAM.map(([s, v]) => [v, s])), P = range(0, 1, 0.06).map(v => [g * c(v), v]); void n; return P; }, part = (g, front) => { const q = line(g), far = front ? 0 : g * 9, off = front ? -g * 0.0012 : g * 0.0012, loop = [...q.map(p => [p[0] + off, p[1] === 0 ? -0.1 : p[1] === 1 ? 1.1 : p[1], G]), [far, 1.1, 0], [far, -0.1, 0]]; return loop; };
  let F = [all]; for (const g of [1, -1]) F = and2(F, part(g, true), g); const W = [1, -1].map(g => { const l = part(g, false); return cutIn([all], l); });
  for (const c of cuts) F = subIn(F, c);
  const D = { [G]: [[0.0016, -0.0050, 0.7, 0.7, L.dark]], 6: [[0.0020, -0.0020, 0.7, 0.7, -1], [0.0040, -0.0130, 0.95, 0.3, L.black]], 7: [[0.0010, -0.0020, 0.8, 0.6, -1], [0.0030, -0.0070, 0.9, 0.4, L.black]] };
  dress(b, fill(b, S, F, grid), D); for (const w of W) { b.use(L.silver); dress(b, fill(b, S, w, grid), D); }
  const low = h => ({ at(s, v) { const Q = S.at(s, v); Q[0] += Q[3] * h; Q[1] += Q[4] * h; Q[2] += Q[5] * h; return Q; } }); b.use(L.black); for (const g of [1, -1]) fill(b, low(-0.0125), [grow(slot(g), 0.004)], grid);
  // marker lamps: amber domes in shallow pockets
  b.use(L.black); for (const l of LM) fill(b, low(-0.0068), [grow(l, 0.003)], grid); for (const s of [-0.161, 0, 0.161]) marker(b, S, s - 0.056, s + 0.056, vOf(s, 2.8020), vOf(s, 2.8415), L.amber);
  for (const g of [1, -1]) { const s = g * CL[0]; pocketLamp(b, S, s, 0.064, vOf(s, CL[1] - 0.0208), vOf(s, CL[1] + 0.0207)); }
}
const grow = (l, d) => { const cx = l.reduce((s, p) => s + p[0], 0) / l.length, cy = l.reduce((s, p) => s + p[1], 0) / l.length; return l.map(p => [p[0] + Math.sign(p[0] - cx) * d, p[1] + Math.sign(p[1] - cy) * d * 2, 0]); };
import { and, sub, bool, ccw } from './mesh.js';
const cutIn = (A, l) => and(A, ccw(l)), subIn = (A, l) => sub(A, ccw(l)); const and2 = (A, l) => { const a = ccw(l), x = Math.sign(l[0][0]); const big = l.slice(0, -2), s = [...big, [-9 * x, 1.1, 0], [-9 * x, -0.1, 0]]; void a; return and(A, ccw(s)); };
// Lamp glass on a chart: bevelled edges, slightly domed.
export function marker(b, S, s0, s1, v0, v1, m, plain = false) { // plain: a housing whose top is covered anyway
  const at = (s, v, h, k) => { const H = S.at(s, v); return [H[0] + H[3] * h, H[1] + H[4] * h, H[2] + H[5] * h, H[3], H[4], H[5], k]; }, ds = (s1 - s0) * 0.10, dv = (v1 - v0) * 0.18, A = [[s0, v0], [s1, v0], [s1, v1], [s0, v1]].map(p => at(...p, -0.006)), B = [[s0 + ds * 0.4, v0 + dv * 0.4], [s1 - ds * 0.4, v0 + dv * 0.4], [s1 - ds * 0.4, v1 - dv * 0.4], [s0 + ds * 0.4, v1 - dv * 0.4]].map(p => at(...p, 0.004)), C = [[s0 + ds, v0 + dv], [s1 - ds, v0 + dv], [s1 - ds, v1 - dv], [s0 + ds, v1 - dv]].map(p => at(...p, 0.0065)); b.use(m); const quad = (p, q, r, t) => { const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = t[0] - p[0], vy = t[1] - p[1], vz = t[2] - p[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = (Math.hypot(x, y, z) || 1) * (x * p[3] + y * p[4] + z * p[5] < 0 ? -1 : 1), id = [p, q, r, t].map(w => b.v(w[0], w[1], w[2], x / l, y / l, z / l)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); }; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(A[i], A[j], B[j], B[i]); if (!plain) quad(B[i], B[j], C[j], C[i]); } quad(...(plain ? B : C)); }
function pocketLamp(b, S, s, w, v0, v1) { marker(b, S, s - w, s + w, v0 - 0.02, v1 + 0.02, L.silver, true); const T = { at(a, c) { const H = S.at(a, c); for (let i = 0; i < 3; i++) H[i] += H[i + 3] * 0.0075; return H; } }; marker(b, T, s - w * 0.86, s + w * 0.86, v0 + 0.004, v1 - 0.004, L.amber); }

// ---------------------------------------------------------------- shrouds
// Section at z: foot, crest, inner edge. Behind the cap the foot runs along the gutter.
// Side of a shroud: straight and leaning a little, then a tight shoulder. w: how far the crest lies inwards of the foot, h: how high above it; t: 0 foot, V end of the straight part, 1 crest.
// K: [lean, how far below the crest the straight part ends, handles of the shoulder: inwards and below the crest, twice]. Returns [inwards, up]. Joints of 5703, 5759 and 5809 (trolley), 8886 and 8942 (hybrid) seen in two views each.
export const V = 2 / 7, steps = n => Array.from({ length: n + 1 }, (_, i) => i === 0 ? 0 : n < 3 ? i === n ? 1 : V + (1 - V) / 3 : V + (1 - V) * (i - 1) / (n - 1));
export function flank(w, h, t, [lean, d0, a1, b1, a2, b2]) { const d = Math.min(d0, h * 0.9), a = lean * (h - d), q = w - a; if (t <= V) return [a * t / V, (h - d) * t / V]; const s = (t - V) / (1 - V), u = 1 - s, c0 = u * u * u, c1 = 3 * u * u * s, c2 = 3 * u * s * s, c3 = s * s * s; return [c0 * a + c1 * (a + a1 * q) + c2 * (w - a2 * q) + c3 * w, c0 * (h - d) + c1 * (h - b1 * d) + c2 * (h - b2 * d) + c3 * h]; }
const SIDE = [0.267, 0.135, 0.057, 0.467, 0.70, 0.12];
export const capTop = x => [x, lipY(x), lipZ(x)];
export function section(z, n) {
  const zc = Math.min(z, -3.24), fx = z < -3.24 ? shX(zc) : 1.2495, fy = z < -3.24 ? shY(zc) : 2.853, cx = z < -3.05 ? crX(Math.min(z, -3.3)) : RX, cy = z < -3.05 ? crY(z) : topZ(z), h = cy - fy, w = fx - cx;
  const K = SIDE.slice(); K[0] *= mixd(1.5, 1, smooth(-4.9, -3.6, z)); K[1] *= Math.min(1, h / 0.375); const o = steps(n).map(t => { const [a, u] = flank(w, h, t, K); return [fx - a, fy + u]; }); // in front it leans more, where it grows out of the cap
  o.push([cx - INNER * 0.5, cy - 0.008], [cx - INNER * 0.85, cy - 0.026], [cx - INNER, cy - 0.05]); return o;
}
function shroud(b, g, P, lod, zE) {
  const lo = lod > 0, n = lod === 2 ? 2 : lo ? 4 : b.slim ? 5 : 6, T = P.tails?.[g > 0 ? 1 : 0], joints = [...P.shroud[2], T ? T[0] : zE], first = P.front ? -3.236 : P.shroud[0], piece = (z0, z1, dz, end, cap0, cap1) => {
    const Z = range(z0, z1, dz), R = []; for (const z of Z) R.push(section(z, n).map(([x, y]) => [g * x, y, z]));
    if (end) { // rear end, a piece of its own: in plan and seen from the side it closes in a round corner, its foot climbs with the corner of the bus (8806 and 8935 from the street, 8886 from above)
      const m = lod === 2 ? 3 : lo ? 4 : b.slim ? 6 : 7, xi = RX - INNER, hi = topZ(z1); for (let i = 1; i <= m; i++) { const w = i / m * 1.53, s = Math.sin(w), C = Math.cos(w) ** 0.667, H = (1 - s ** 1.667) ** 0.34, foot = 2.853 + (1.2495 - xi) * (1 - C) * 0.25, high = 2.94 + (hi - 2.94) * H; R.push(section(z1, n).map(([x, y]) => [g * (xi + (x - xi) * C), mixd(foot, high, (y - 2.853) / (hi - 2.853)), z1 + (end - z1) * s ** 0.667])); } }
    b.use(L.silver); sheet(b, R.length, R[0].length, (i, j) => R[i][j], { flip: g > 0 });
    // inner wall down to the trough, light grey, with a few ribs
    if (lod < 2) { b.use(L.roofG); const I = R.map(r => r.at(-1)); sheet(b, I.length, 2, (i, j) => j ? [I[i][0] - g * 0.004, Math.max(2.885, I[i][1] - 0.4), I[i][2]] : [I[i][0] - g * 0.001, I[i][1], I[i][2]], { flip: g > 0 }); }
    for (const [on, r, z, s] of [[cap0, R[0], z0, -1], [cap1, R.at(-1), z1, 1]]) if (on) { b.use(L.dark); const c = b.v(g * 1.0, 2.95, z, 0, 0, s), id = r.map(p => b.v(p[0], p[1], p[2], 0, 0, s)); for (let j = 0; j < id.length - 1; j++) face(b, c, id[j], id[j + 1]); } };
  if (lod === 2) { const a = P.front ? -3.24 : first, c = T ? T[1] : zE; if (P.front) piece(-4.86, -3.24, 0.4); piece(a, joints.at(-1), 9, T?.[1]); b.use(L.silver, 84); const k = [[2.800, a], [2.800, c], [2.860, c], [2.860, a]].map(([y, z]) => b.v(g * 1.2498, y, z, g, 0.1, 0)); face(b, k[0], k[1], k[2]); face(b, k[0], k[2], k[3]); return; }
  if (P.front) piece(-4.895, -3.242, lo ? 0.3 : 0.19); const Z = [first, ...joints]; for (let i = 0; i < Z.length - 1; i++) piece(Z[i] + (i ? 0.003 : 0), Z[i + 1] - 0.003, lo || b.slim ? 3 : 0.7, 0, true, !T && i === Z.length - 2); if (T) piece(T[0] + 0.003, T[0] + 0.02, 1, T[1], true);
}
export function gutter(b, g, z0, z1) { b.use(L.dark); const k = [[1.2488, 2.8536, z0], [1.2488, 2.8536, z1], [1.222, 2.834, z1], [1.222, 2.834, z0]].map(([x, y, z]) => b.v(g * x, y, z, g * 0.5, 0.87, 0)); face(b, k[0], k[1], k[2]); face(b, k[0], k[2], k[3]); }
// A round dot, flat: heads of bolts and rivets.
export function dot(b, c, n, r, k = 5) { const l = Math.hypot(...n), a = n.map(v => v / l), u = Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], p = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]], h = Math.hypot(...p), q = [a[1] * p[2] - a[2] * p[1], a[2] * p[0] - a[0] * p[2], a[0] * p[1] - a[1] * p[0]], id = Array.from({ length: k }, (_, i) => { const w = (i + 0.5) / k * Math.PI * 2, C = Math.cos(w) * r / h, S = Math.sin(w) * r / h; return b.v(...c.map((v, j) => v + p[j] * C + q[j] * S), ...a); }); for (let i = 1; i < k - 1; i++) face(b, id[0], id[i], id[i + 1]); }
// Small disc facing a direction.
export function spinAt(b, c, n, r, h, seg = 8, m = null) { if (m) b.use(m); const l = Math.hypot(...n), a = n.map(v => v / l), u = Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let p = [u[1] * a[2] - u[2] * a[1], u[2] * a[0] - u[0] * a[2], u[0] * a[1] - u[1] * a[0]]; const k = Math.hypot(...p); p = p.map(v => v / k); const q = [a[1] * p[2] - a[2] * p[1], a[2] * p[0] - a[0] * p[2], a[0] * p[1] - a[1] * p[0]], R = [], T = [], mid = b.v(c[0] + a[0] * h, c[1] + a[1] * h, c[2] + a[2] * h, ...a); for (let i = 0; i < seg; i++) { const w = i / seg * Math.PI * 2, C = Math.cos(w), S = Math.sin(w), d = [0, 1, 2].map(j => p[j] * C + q[j] * S); R.push(b.v(...c.map((v, j) => v + d[j] * r), ...d)); T.push([b.v(...c.map((v, j) => v + d[j] * r * 0.92 + a[j] * h), ...d.map((v, j) => v * 0.7 + a[j] * 0.7)), b.v(...c.map((v, j) => v + d[j] * r * 0.92 + a[j] * h), ...a)]); } for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; face(b, R[i], R[j], T[j][0]); face(b, R[i], T[j][0], T[i][0]); face(b, mid, T[i][1], T[j][1]); } }

// ---------------------------------------------------------------- what stands in the trough
export const top = (b, x0, x1, z0, z1, y, m) => { b.use(m); const k = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => b.v(x, y, z, 0, 1, 0)); face(b, k[0], k[1], k[2]); face(b, k[0], k[2], k[3]); };
// Dark grooves in a light lid: narrow sunken strips.
export function slats(b, x0, x1, z0, z1, y, n, along, m, k = 0.21) { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, w = (along === 'x' ? z1 - z0 : x1 - x0) / n * k; if (along === 'x') { const z = mixd(z0, z1, t); top(b, x0, x1, z - w, z + w, y, m); } else { const x = mixd(x0, x1, t); top(b, x - w, x + w, z0, z1, y, m); } } }
export function lid(b, x0, x1, y0, y1, z0, z1, m, r = 0.012) { b.use(m); box(b, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, r, 1); }
// Fleet number on a lid, upright for somebody who looks from behind: every figure in its own place [x, z], w wide, h the height of its cell.
export function figures(b, R, place, w, h, y) { const n = R.figs.length; R.figs.forEach((d, i) => { const [x, z] = place(i); label(b, { at: (a, u) => [a, y, z - u, 0, 1, 0] }, x - w / 2, x + w / 2, -h / 2, h / 2, { u0: R.u0 + d * R.du, u1: R.u0 + (d + 1) * R.du, v0: R.v0, v1: R.v1 }, { w: -((n - 1 - i) * 10 + d + 1) / 100 }); }); }
// White box with a slatted lid: the cooling unit of an air conditioner. The flat unit behind it carries fans in a row between long slots.
function cooler(b, x, z0, z1, lo, body = L.roofG) { const W = L.roofW, y = 2.89; lid(b, -x + 0.007, x - 0.007, y, 3.152, z0 + 0.007, z1 - 0.003, body, lo ? 0 : 0.008); lid(b, -x, x, lo ? 3.15 : 3.156, 3.192, z0, z1, W, lo ? 0 : 0.008); }
const turnedDome = (b, x, y, z, r, h, m = L.roofW) => turned(b, x, y, z, [[r * 1.04, 0], [r, h * 0.55], [r * 0.72, h * 0.88], [0, h]], 9, m), strips = (b, x0, x1, Z, y, w = 0.024) => { for (const z of Z) top(b, x0, x1, z - w / 2, z + w / 2, y, L.roofD); };
// Front section of the jointed hybrid, places from one photograph from above (its camera solved) checked with 6594 and 6621: hatch in the middle, five fans, batteries behind them with a flap on either side, a guide rod over the joint.
function gear60(b, lod, floor) {
  const lo = lod > 0, W = L.roofW; if (lod < 2) hatch(b, 0, -4.61, 0.61, 0.62, floor + 0.02, lo); cooler(b, 0.700, -3.852, -2.803, lo); lid(b, -0.700, 0.700, floor, 3.186, -2.797, -0.860, W, lo ? 0 : 0.008); lid(b, -0.720, 0.720, floor, 3.198, 0.095, 2.310, W, lo ? 0 : 0.010); for (const [x0, x1, z0, z1] of [[-0.920, -0.722, 0.860, 1.585], [0.722, 0.935, 0.780, 1.510]]) lid(b, x0, x1, 3.070, 3.190, z0, z1, W, 0); if (lod === 2) return;
  for (const g of [1, -1]) [0.415, 0.495, 0.575, 0.655, 0.735].forEach((x, i) => { if (!lo) top(b, g * x - 0.021, g * x + 0.021, -4.93 + [0, 0, 0.03, 0.20, 0.42][i], -3.98, floor + 0.0015, L.roofD); }); if (!lo) { strips(b, -0.34, 0.36, [-4.16, -4.08], floor + 0.0015, 0.042); strips(b, -0.60, 0.60, [-0.62, -0.548, -0.476, -0.404, -0.332, -0.26, -0.188, -0.116], floor + 0.0015, 0.038); strips(b, -0.60, 0.60, [2.62, 2.68, 2.74, 2.80, 2.86, 2.92], floor + 0.0015, 0.034); lid(b, -0.520, -0.385, floor, floor + 0.03, -4.580, -4.390, W, 0); }
  slats(b, -0.57, 0.57, -3.78, -2.90, 3.1925, lo ? 6 : 12, 'x', L.roofD); for (const [x0, x1] of [[-0.565, -0.255], [0.285, 0.590]]) slats(b, x0, x1, -2.755, -0.920, 3.1865, lo ? 2 : 4, 'z', L.roofD, 0.19); [-2.614, -2.233, -1.850, -1.469, -1.087].forEach(z => fan(b, 0.02, 3.187, z, 0.155, lo));
  for (const [z0, z1] of [[0.250, 1.160], [1.270, 2.230]]) slats(b, -0.460, 0.490, z0, z1, 3.1986, lo ? 5 : 10, 'x', L.roofD, 0.19); if (!lo) for (const [x, z] of [[-0.535, 0.604], [0.562, 0.547], [-0.535, 1.868], [0.562, 1.811]]) top(b, x - 0.036, x + 0.036, z - 0.045, z + 0.045, 3.1987, L.fan);
  for (const [x0, x1, z1] of [[-0.935, -0.700, -1.410], [0.700, 0.945, -1.475]]) lid(b, x0, x1, 3.110, 3.150, -2.790, z1, W, 0); if (lo) return; strips(b, 0.72, 0.945, [-1.71, -1.97, -2.23, -2.49], 3.1505, 0.007); turnedDome(b, -0.820, 3.15, -2.10, 0.078, 0.105); turnedDome(b, -0.825, 3.15, -1.86, 0.052, 0.050); turnedDome(b, -0.825, 3.15, -2.37, 0.036, 0.085); turned(b, -0.822, 3.15, -2.70, [[0.052, 0], [0.047, 0.03], [0.020, 0.10], [0, 0.138]], 9, W); for (const z of [-1.64, -1.89, -2.40]) turnedDome(b, 0.830, 3.15, z, 0.026, 0.016, L.blow);
}
// Front end of the rear section: the second cooling unit stands close behind the joint (places from 6730).
function gear60R(b, lod, floor) { const lo = lod > 0; cooler(b, 0.690, -0.605, 0.400, lo, L.roofW); if (lod === 2) return; slats(b, -0.600, 0.505, -0.510, 0.340, 3.1925, lo ? 6 : 12, 'x', L.roofD); if (!lo) strips(b, -0.70, 0.60, [-0.84, -0.77, -0.70], floor + 0.0015, 0.034); }
// Rod over the joint, one half on each section.
const guide = (b, z0, z1, lo) => { b.use(L.cream); tube(b, [[0.065, 3.045, z0], [0.065, 3.045, z1]], 0.030, lo ? 3 : 6, [0, 1, 0]); if (lo) return; for (const z of [z0 + 0.03, z1 - 0.03]) lid(b, 0.015, 0.115, 2.930, 3.085, z - 0.035, z + 0.035, L.black, 0); };
function equipment(b, P, lod) {
  const lo = lod > 0, W = L.roofW, floor = 2.89; top(b, -0.90, 0.90, P.front ? -4.90 : P.shroud[0], P.rear ? 6.2 : P.shroud[1], floor, L.roofG); if (P.joins && lod < 2) guide(b, ...(P.front ? [2.950, 3.740] : [-1.760, -1.130]), lo); if (P.joins) { if (P.front) gear60(b, lod, floor); else gear60R(b, lod, floor); } else gear40(b, P, lod, floor); if (P.rear) tail(b, P, lod, floor);
}
// Roof of the 40-foot hybrid in front of the blowers.
function gear40(b, P, lod, floor) {
  const lo = lod > 0, W = L.roofW;
  // ribbed plate with the front hatch
  if (!lo) for (let i = 0; i < 9; i++) { b.use(L.roofG); box(b, -0.62 + i * 0.155, floor + 0.006, -4.38, 0.06, 0.012, 0.94); }
  if (lod < 2) hatch(b, -0.17, -4.66, 0.64, 0.50, floor + 0.02, lo);
  // air conditioner: box with a slatted lid, then the unit with four fans
  cooler(b, 0.672, -3.852, -2.803, lo); lid(b, -0.672, 0.672, floor, 3.186, -2.797, -0.80, W, lo ? 0 : 0.008);
  if (lod < 2) { slats(b, -0.57, 0.57, -3.78, -2.88, 3.1925, lo ? 6 : 12, 'x', L.roofD); for (const g of [1, -1]) slats(b, Math.min(g * 0.27, g * 0.60), Math.max(g * 0.27, g * 0.60), -2.70, -0.95, 3.1865, lo ? 3 : 5, 'z', L.roofD); [-2.48, -2.14, -1.77, -1.43].forEach(z => fan(b, 0.05, 3.187, z, 0.158, lo)); }
  // shelves with aerials beside it
  for (const g of [1, -1]) top(b, Math.min(g * 0.672, g * 0.90), Math.max(g * 0.672, g * 0.90), -2.80, -0.80, 3.150, L.roofG);
  if (!lo) { b.use(W); const cyl = (x, z, r, h, y = 3.15) => { b.use(W); turned(b, x, y, z, [[r * 1.04, 0], [r, h * 0.86], [r * 0.8, h], [0, h]], 9); }; turned(b, -0.785, 3.15, -2.66, [[0.052, 0], [0.047, 0.03], [0.020, 0.10], [0, 0.138]], 9); turned(b, -0.785, 3.15, -2.46, [[0.026, 0], [0.024, 0.014], [0, 0.017]], 8, L.black); cyl(-0.785, -2.05, 0.055, 0.085); cyl(-0.785, -1.80, 0.055, 0.095); for (const [z, r, h] of [[-2.70, 0.012, 0.04], [-2.43, 0.012, 0.045], [-2.12, 0.05, 0.05], [-1.80, 0.038, 0.045], [-1.05, 0.045, 0.07]]) cyl(0.785, z, r, h); turned(b, 0.785, 3.15, -1.42, [[0.028, 0], [0.026, 0.014], [0, 0.017]], 8, L.black); }
  // batteries: flat white box with recesses at its corners and the number of the bus, one figure below the other for those who look down from behind
  lid(b, -0.688, 0.688, floor, 3.198, -0.790, 1.415, W, lo ? 0 : 0.010); if (lod < 2) { top(b, -0.665, 0.665, 0.305, 0.311, 3.1986, L.roofD); for (const [x, z] of [[0.55, -0.62], [-0.55, -0.62], [0.55, 1.23], [-0.55, 1.23]]) top(b, x - 0.045, x + 0.045, z - 0.03, z + 0.03, 3.1987, L.fan); if (!lo) { b.use(W); figures(b, P.roofNo, k => [0.020, -0.375 + k * 0.475], 0.27, 0.375, 3.1992); } }
}
// The rear end is the same on both lengths: blowers, a second lid, the rear hatch, the hood over the radiator, the pipe of the exhaust.
function tail(b, P, lod, floor) {
  const lo = lod > 0, W = L.roofW; for (const g of [1, -1]) { b.use(L.roofG); const id = [[g * 0.90, floor, 5.6], [g * 1.2, 2.845, 5.6], [g * 1.2, 2.845, 6.2], [g * 0.90, floor, 6.2]].map(p => b.v(...p, g * 0.15, 1, 0)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); }
  // blowers on a black deck
  lid(b, -0.80, 0.62, 3.02, 3.150, 1.44, 2.25, L.fan, 0); if (!lo) { for (const [x, z] of P.joins ? [[0.313, 1.660], [0.095, 1.870], [-0.093, 1.690], [-0.307, 1.930]] : [[0.28, 1.715], [0.08, 2.030], [-0.15, 1.725], [-0.33, 2.045]]) turned(b, x, 3.15, z, [[0.155, 0], [0.150, 0.082], [0.100, 0.096], [0.092, 0.098], [0.086, 0.132], [0, 0.140]], 9, L.blow); lid(b, -0.455, -0.300, 3.15, 3.212, 1.70, 1.80, L.trim, 0); lid(b, -0.745, -0.520, 3.15, 3.240, 1.76, 1.86, L.trim, 0); }
  else for (const [x, z] of [[0.065, 1.72], [-0.125, 2.04]]) lid(b, x - 0.34, x + 0.34, 3.15, 3.25, z - 0.12, z + 0.12, L.blow, 0);
  // second lid, hatch, and the grey roof behind
  lid(b, -0.87, 0.87, 3.115, 3.205, 2.24, 3.035, W, lo ? 0 : 0.010); lid(b, -0.80, 0.80, floor, 3.115, 2.26, 3.02, L.roofG, 0); if (lod < 2) { slats(b, -0.545, 0.515, 2.27, 2.965, 3.2055, lo ? 4 : 8, 'x', L.roofD); lid(b, -0.88, 0.88, floor, 3.04, 3.035, 5.10, L.roofG, 0); hatch(b, -0.46, 3.62, 0.60, 0.58, 3.04, lo); if (!lo) for (let i = 0; i < 6; i++) { b.use(L.roofD); top(b, -0.05 + i * 0.12, -0.02 + i * 0.12, 3.16, 5.0, 3.0405, L.roofD); } }
  // radiator hood at the rear, tilted, with mesh
  hood(b, lo, P.mesh);
  if (lod < 2) { b.use(L.pipe); if (P.joins) { const q = [[-1.105, 2.840, 5.945], [-1.112, 2.935, 5.950], [-1.118, 2.975, 5.972], [-1.128, 3.000, 6.015], [-1.138, 3.012, 6.070], [-1.146, 3.018, 6.125]]; tube(b, q, 0.044, lo ? 5 : 10, [1, 0, 0]); spinAt(b, [-1.1462, 3.0181, 6.1256], [-0.12, 0.10, 0.99], 0.038, 0.001, lo ? 6 : 9, L.dark); }
    else { const q = [[-0.925, 2.80, 6.150], [-0.925, 2.945, 6.150], [-0.932, 2.990, 6.158], [-0.952, 3.026, 6.180], [-0.985, 3.052, 6.216], [-1.005, 3.064, 6.240]]; tube(b, q, 0.056, lo ? 5 : 10, [1, 0, 0]); spinAt(b, [-1.0055, 3.0643, 6.2406], [-0.62, 0.33, 0.72], 0.049, 0.001, lo ? 6 : 9, L.dark); } }
}
export function fan(b, x, y, z, r, lo, dark = false) { spinAt(b, [x, y + 0.0004, z], [0, 1, 0], r, 0.0012, lo ? 8 : 10, L.fan); if (lo) return; b.use(dark ? L.caseD : L.roofW); const n = 12, id = []; for (let i = 0; i <= n; i++) { const w = i / n * Math.PI * 2, c = Math.cos(w), s = Math.sin(w); id.push([b.v(x + c * (r + 0.004), y, z + s * (r + 0.004), c, 0.3, s), b.v(x + c * r, y + 0.014, z + s * r, 0, 1, 0), b.v(x + c * (r - 0.008), y + 0.012, z + s * (r - 0.008), -c * 0.5, 0.9, -s * 0.5)]); } for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) { face(b, id[i][k], id[i + 1][k], id[i + 1][k + 1]); face(b, id[i][k], id[i + 1][k + 1], id[i][k + 1]); } for (const a of [0.6, 0.6 + Math.PI / 2]) { b.use(dark ? L.caseD : L.roofW); sweep(b, [[-0.006, -0.002], [0.006, -0.002], [0.006, 0.003], [-0.006, 0.003]], [[x - Math.cos(a) * r, y + 0.011, z - Math.sin(a) * r], [x + Math.cos(a) * r, y + 0.011, z + Math.sin(a) * r]], [0, 1, 0], { caps: false }); } for (const q of [0.62]) { b.use(L.steel); const c = Array.from({ length: 6 }, (_, i) => { const w = i / 6 * Math.PI * 2; return [x + Math.cos(w) * r * q, y + 0.009, z + Math.sin(w) * r * q]; }); sweep(b, circle(0.0025, 3), c, [0, 1, 0], { loop: true, caps: false }); } spinAt(b, [x, y + 0.009, z], [0, 1, 0], 0.03, 0.006, 10, L.steel); }
// Turned about an upright axis: [[radius, height], …] from below.
export function turned(b, x, y, z, prof, seg, m = null) { if (b.slim) seg = Math.ceil(seg * 0.8); if (m) b.use(m); const t = b.nv, n = prof.length; spin(b, prof.map(([r, h]) => [h, r]).reverse(), seg); for (let i = t; i < b.nv; i++) { const k = i * 3, P = b.P, N = b.N, px = P[k], py = P[k + 1], pz = P[k + 2], nx = N[k], ny = N[k + 1], nz = N[k + 2]; P[k] = x + py; P[k + 1] = y + px; P[k + 2] = z + pz; N[k] = ny; N[k + 1] = nx; N[k + 2] = nz; } void n; const I = b.I; const j0 = b.ni; void j0; fixWinding(b, t); }
// Turn triangles made since vertex t so that they agree with their normals.
export function fixWinding(b, t) { const { I, P, N } = b; for (let i = b.ni - 3; i >= 0; i -= 3) { const a = I[i], c = I[i + 1], d = I[i + 2]; if (a < t || c < t || d < t) break; const x0 = P[c * 3] - P[a * 3], y0 = P[c * 3 + 1] - P[a * 3 + 1], z0 = P[c * 3 + 2] - P[a * 3 + 2], x1 = P[d * 3] - P[a * 3], y1 = P[d * 3 + 1] - P[a * 3 + 1], z1 = P[d * 3 + 2] - P[a * 3 + 2], s = (y0 * z1 - z0 * y1) * (N[a * 3] + N[c * 3] + N[d * 3]) + (z0 * x1 - x0 * z1) * (N[a * 3 + 1] + N[c * 3 + 1] + N[d * 3 + 1]) + (x0 * y1 - y0 * x1) * (N[a * 3 + 2] + N[c * 3 + 2] + N[d * 3 + 2]); if (s < 0) { I[i + 1] = d; I[i + 2] = c; } } }
export function hatch(b, x, z, w, d, y, lo) { // a flat lid with an upright rim, a narrow bevel and a thin line pressed into its top
  const W = L.roofW; if (lo) { lid(b, x - w / 2, x + w / 2, y, y + 0.05, z - d / 2, z + d / 2, W, 0); return; } const S = { at: (a, c) => [a, y, -c, 0, 1, 0] }, C = rect(x - w / 2, x + w / 2, -z - d / 2, -z + d / 2, 0.075), up = [0, 1];
  ring(b, S, C, [[0, 0, -1, 0, W], [0, 0.034, -1, 0, W], [0, 0.034, -0.55, 0.83, W], [0.014, 0.046, -0.55, 0.83, W], [0.014, 0.046, ...up, W], [0.070, 0.050, ...up, W], [0.074, 0.050, ...up, L.roofG]], 2); b.use(W); flatFill(b, lift(S, 0.050), [outline(C, 0.074, 2).map(p => [p[0], p[1], 0])], 9, 9);
}
// Low hood right in front of the rear edge: a slope of wire mesh that looks forward, a narrow top, a short fall at the back. Corners met by sight lines from 8886 and 8935.
function hood(b, lo, mesh) {
  const X = [0.64, -0.65], R = [[6.060, 2.90], [6.210, 3.085], [6.285, 3.085], [6.365, 3.015], [6.365, 2.88]], quad = (p, n) => { const k = p.map(q => b.v(...q, ...n)); face(b, k[0], k[1], k[2]); face(b, k[0], k[2], k[3]); }; b.use(L.roofW);
  for (let i = 0; i < 4; i++) { const [p, q] = [R[i], R[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]); quad([[X[0], p[1], p[0]], [X[1], p[1], p[0]], [X[1], q[1], q[0]], [X[0], q[1], q[0]]], [0, (q[0] - p[0]) / l, -(q[1] - p[1]) / l]); }
  for (const x of X) { const g = Math.sign(x), id = R.map(([z, y]) => b.v(x, y, z, g, 0, 0)); for (let i = 1; i < 4; i++) face(b, id[0], id[i], id[i + 1]); }
  if (lo) { b.use(L.roofG); quad([[0.59, 2.945, 6.092], [-0.60, 2.945, 6.092], [-0.60, 3.062, 6.187], [0.59, 3.062, 6.187]], [0, 0.63, -0.77]); return; }
  b.use(L.mesh); const at = { at(x, v) { return [x, 2.900 + 0.185 * v + 0.0025, 6.060 + 0.150 * v - 0.0031, 0, 0.63, -0.777]; } }; wire(b, at, -0.60, 0.59, 0.20, 0.88, mesh, 0.30, 0.34);
  b.use(L.roofW); box(b, 0, 2.905, 6.025, 1.72, 0.040, 0.040, 0);
}
void clamp; void edge; void bool; void ring; void rect; void flatFill; void outline;
