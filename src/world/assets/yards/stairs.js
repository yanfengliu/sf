// The wooden stairs at the back of an old house: painted posts, open treads with the paint worn off where feet go, on each floor a landing with a door, and what people put down there: a mop, a pair of boots, a crate of bottles.
// Origin on the ground at the wall, below the middle of the doors; the wall is behind (+z), the yard in front (-z). The doors are at the right end, the flights run to the left and back again. Three grades as in goods.js.
import { TAU, clamp, foot, lerp, mixfx, noise, rng, shade, smooth } from '../furniture/lib.js';
const { PI, abs, sin, cos, sqrt, max, min, hypot, atan2, round } = Math;

export const STAIRS = { floors: [2.82, 5.83, 8.84], step: 0.188, going: 0.26, wide: 2.06, a: 0.52, b: -0.78, c: -2.60, d: -3.62 }; // metres: heights of the floors above the ground, a step, the depth of the landing; from a to b the landing before the doors, from b to c the flights, from c to d the landing half way
const { floors: L, step: S, going: G, wide: W, a: A, b: B, c: C, d: D } = STAIRS, HALF = [L[0] - 8 * S, L[0] + 8 * S, L[1] + 8 * S], IN = [-0.08, -0.98], OUT = [-1.10, -2.00], POST = 0.11, RAIL = 1.0; // IN, OUT: the two lanes of the flights
const GREEN = '#74857a', DEEP = '#66766c', TREAD = '#69766e', BARE = '#9b8a72', M = { rough: 0.66, kind: 'PLAIN' }, EDGE = { color: '#93907f', rough: 0.85, kind: 'WOOD' };
const hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

// A board whose upper side is worn: paint gone where feet go. x0..x1, z0..z1, top at y, t thick; worn(x, z) -> 0..1. n, m: into how many fields its upper side is cut
function board(k, x0, x1, y, t, z0, z1, n, m, worn, tone = 1) {
  const c = hx(TREAD), w = hx(BARE), was = k.fx, b = 0.004; k.fx = (o, x, yy, z) => { const v = yy > y - 0.01 ? clamp(worn(x, z)) : 0, f = tone * (0.86 + 0.24 * noise(x * 3.1 + y * 5, z * 17, 2.2)); for (let i = 0; i < 3; i++) o[i] = lerp(c[i], w[i], v) * f; }; k.use({ color: TREAD, rough: 0.8, kind: 'WOOD' });
  const P = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) P.push(k.v(lerp(x0 + b, x1 - b, i / n), y, lerp(z0 + b, z1 - b, j / m), i ? i === n ? 0.3 : 0 : -0.3, 1, j ? j === m ? 0.3 : 0 : -0.3)); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = P[j * (n + 1) + i], d = P[j * (n + 1) + i + 1], e = P[(j + 1) * (n + 1) + i + 1], f = P[(j + 1) * (n + 1) + i]; k.face(a, f, e); k.face(a, e, d); }
  k.bx(x1 - x0, t - 0.002, z1 - z0, (x0 + x1) / 2, y - 0.002 - (t - 0.002) / 2, (z0 + z1) / 2, 0, { skip: '+y' }); for (const [X0, Z0, X1, Z1, nx, nz] of [[x0, z0, x1, z0, 0, -1], [x1, z1, x0, z1, 0, 1], [x0, z1, x0, z0, -1, 0], [x1, z0, x1, z1, 1, 0]]) { const p = k.v(X0, y - 0.004, Z0, nx, 0.5, nz), q = k.v(X1, y - 0.004, Z1, nx, 0.5, nz), r = k.v(clamp(X1, x0 + b, x1 - b), y, clamp(Z1, z0 + b, z1 - b), nx * 0.4, 1, nz * 0.4), s = k.v(clamp(X0, x0 + b, x1 - b), y, clamp(Z0, z0 + b, z1 - b), nx * 0.4, 1, nz * 0.4); k.face(p, r, q); k.face(p, s, r); } k.fx = was;
}
// A bar of w by h from p to q, both in one upright plane
const bar = (k, p, q, w, h, b = 0) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hypot(...d), yaw = -atan2(d[2], d[0]), pitch = Math.asin(d[1] / l); k.at({ p: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], r: [0, yaw, 0] }, () => k.at({ p: [0, 0, 0], r: [0, 0, pitch] }, () => k.bx(l, h, w, 0, 0, 0, b, b ? { edge: EDGE } : {}))); };
// A railing from p to q (feet of it, on the boards or the noses of the steps): flat rail on top, one below, bars between
function railing(k, p, q, high = RAIL) {
  const g = k.q, l = hypot(q[0] - p[0], q[2] - p[2]), at = (t, y) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t) + y, lerp(p[2], q[2], t)]; if (l < 0.12) return; k.use({ color: GREEN, ...M }); bar(k, at(0, high), at(1, high), 0.095, 0.042, g ? 0 : 0.006); bar(k, at(0, 0.10), at(1, 0.10), 0.042, 0.066, g ? 0 : 0.004); if (!g) bar(k, at(0, high - 0.055), at(1, high - 0.055), 0.036, 0.068, 0.003);
  const n = max(1, round(l / (g > 1 ? 0.36 : 0.128))), w = g > 1 ? 0.05 : 0.034; k.use({ color: DEEP, ...M }); for (let i = g > 1 ? 1 : 0; i < n; i++) { const t = (i + 0.5) / n, a = at(t, 0.11), o = high - 0.13; k.bx(w, o, w, a[0], a[1] + o / 2, a[2], 0, { skip: '+y-y' }); }
}
// One flight: from (x, y) up n steps; s: +1 to the right, -1 to the left; lane: [z0, z1]
function flight(k, x, y, n, s, [z0, z1], r) {
  const g = k.q, e = x + s * (n - 1) * G, h = n * S, a = [x - s * 0.10, y - 0.02], b = [e + s * 0.02, y + h - S - 0.02 + 0.08], lo = min(z0, z1), hi = max(z0, z1); k.use({ color: GREEN, ...M }); for (const z of [lo + 0.022, hi - 0.022]) bar(k, [a[0], a[1] + 0.02, z], [b[0], b[1] + 0.02, z], 0.044, 0.25, g ? 0 : 0.005);
  for (let i = 1; i < n; i++) { const m = x + s * (i - 0.5) * G, top = y + i * S; if (g > 1) { k.use({ color: BARE, rough: 0.85, kind: 'WOOD' }); k.bx(0.27, 0.036, hi - lo - 0.09, m, top - 0.018, (lo + hi) / 2); continue; } const q = (lo + hi) / 2 + (r() - 0.5) * 0.06, f = 0.86 + 0.26 * r(); board(k, m - 0.142, m + 0.142, top, 0.038, lo + 0.044, hi - 0.044, g ? 2 : 3, g ? 5 : 12, (X, Z) => (1 - smooth(0.10, 0.36, abs(Z - q))) * (0.55 + 0.5 * smooth(0.02, 0.14, -s * (X - m) + 0.03)) * (0.75 + 0.5 * noise(X * 21, i * 3.3, Z * 13)), f); }
}
// The floor of a landing: joists, a beam before them, boards along the wall. feet: where people stand and turn, [x, z, radius]
function landing(k, x0, x1, y, feet, r) {
  const g = k.q, n = 14, w = (W - 0.03) / n; k.use({ color: DEEP, ...M }); if (g > 1) { k.use({ color: '#7c7d6e', rough: 0.85, kind: 'WOOD' }); k.bx(x1 - x0, 0.03, W - 0.02, (x0 + x1) / 2, y - 0.015, -W / 2); k.use({ color: DEEP, ...M }); k.bx(x1 - x0, 0.17, 0.05, (x0 + x1) / 2, y - 0.115, -W + 0.035); for (const x of [x0 + 0.025, x1 - 0.025]) k.bx(0.05, 0.17, W - 0.06, x, y - 0.115, -W / 2); return; }
  for (let i = 0; i < n; i++) { const z0 = -0.012 - (i + 1) * w, f = 0.86 + 0.24 * r(), o = (r() - 0.5) * 0.02; board(k, x0 - 0.012 + o, x1 + 0.012 + o, y - 0.002 * r(), 0.027, z0 + 0.0035, z0 + w - 0.0035, g ? 4 : 11, 1, (X, Z) => { let v = 0.10 * noise(X * 3, 7, Z * 8); for (const [fx, fz, R] of feet) v = max(v, 1.12 * (1 - smooth(R * 0.35, R, hypot(X - fx, Z - fz)))); return v * (0.7 + 0.6 * noise(X * 13, y, Z * 19)); }, f); }
  k.use({ color: DEEP, ...M }); k.bx(x1 - x0 + 0.02, 0.19, 0.045, (x0 + x1) / 2, y - 0.125, -W + 0.03, g ? 0 : 0.004); k.bx(x1 - x0, 0.17, 0.04, (x0 + x1) / 2, y - 0.115, -0.022); for (const x of [x0 + 0.02, x1 - 0.02]) k.bx(0.04, 0.17, W - 0.09, x, y - 0.115, -W / 2, g ? 0 : 0.004); if (!g) for (let i = 1; i < 3; i++) k.bx(0.04, 0.15, W - 0.09, lerp(x0, x1, i / 3), y - 0.105, -W / 2);
}
// A post from y0 to y1 with a chamfered head
function post(k, x, z, y0, y1, w = POST) { const g = k.q; k.use({ color: GREEN, ...M }); k.bx(w, y1 - y0, w, x, (y0 + y1) / 2, z, g ? 0 : 0.008, g ? {} : { edge: EDGE }); if (g > 1) return; k.at({ p: [x, y1, z] }, () => { const a = w / 2 + 0.012; k.bx(2 * a, 0.022, 2 * a, 0, 0.011, 0, g ? 0 : 0.004); k.lathe([[a * 1.25, 0.022], [0, 0.058]], 4, { start: PI / 4, crease: 0.2 }); }); }
// A door of the house with its frame, sill, lamp and mat, a hand's breadth before the wall
function door(k, y, tone) {
  const g = k.q, T = { color: '#d9d5c6', rough: 0.55, kind: 'PAINT' }, P = { color: tone, rough: 0.5, kind: 'PAINT' }; k.use(T); for (const s of [-1, 1]) k.bx(0.095, 2.12, 0.042, s * 0.452, y + 1.06, -0.021, g ? 0 : 0.005); k.bx(1.06, 0.13, 0.048, 0, y + 2.165, -0.024, g ? 0 : 0.005); if (g < 2) k.bx(1.12, 0.028, 0.075, 0, y + 2.244, -0.036, g ? 0 : 0.004); k.use(P); if (g > 1) { k.bx(0.81, 2.10, 0.012, 0, y + 1.06, -0.008); k.use({ color: '#1b2226', rough: 0.08 }); k.bx(0.56, 0.80, 0.012, 0, y + 1.52, -0.010); k.use({ color: '#b9b7ab', rough: 0.95, kind: 'FABRIC' }); k.bx(0.56, 0.40, 0.004, 0, y + 1.72, -0.016); return; }
  const z = -0.010, slab = (w, h, x, yy, d = 0.020) => k.bx(w, h, d, x, y + yy, z - d / 2 + 0.010, 0.0035); for (const s of [-1, 1]) slab(0.115, 2.04, s * 0.347, 1.045); slab(0.60, 0.12, 0, 2.005); slab(0.60, 0.13, 0, 1.055); slab(0.60, 0.22, 0, 0.135); slab(0.10, 0.70, 0, 0.62); k.use({ ...P, color: tone }); k.fx = shade(0.3, 6); k.bx(0.62, 0.76, 0.006, 0, y + 0.60, -0.005); for (const s of [-1, 1]) k.bx(0.17, 0.60, 0.012, s * 0.155, y + 0.62, -0.010, 0.006); k.fx = null;
  k.use({ color: '#1b2226', rough: 0.06 }); k.bx(0.60, 0.84, 0.006, 0, y + 1.53, -0.006); k.use({ color: '#b9b7ab', rough: 0.95, kind: 'FABRIC' }); if (g) k.bx(0.57, 0.42, 0.003, 0, y + 1.73, -0.0098); else { /* a half curtain behind the upper panes, gathered on its rod */ const n = 72, row = (h, a) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [0.57 * t - 0.285, y + h, -0.0128 - a * (sin(t * TAU * 9.5 + 1.1 * sin(t * 13)) + 0.35 * sin(t * TAU * 21 + 2))]; }); k.skin([row(1.938, 0.0008), row(1.915, 0.0014), row(1.80, 0.0022), row(1.62, 0.0026), row(1.522, 0.0028)], { closed: false }); } k.use(P); if (!g) { k.bx(0.022, 0.84, 0.014, 0, y + 1.53, -0.012, 0.003); k.bx(0.60, 0.022, 0.014, 0, y + 1.50, -0.012, 0.003); }
  k.use({ color: '#8a6a2c', rough: 0.35, metal: 0.9, kind: 'METAL' }); k.at({ p: [-0.345, y + 1.02, -0.022], r: [-PI / 2, 0, 0] }, () => k.lathe([[0.028, 0], [0.026, 0.006], [0.009, 0.010], [0.009, 0.036], [0.026, 0.044], [0.030, 0.058], [0.022, 0.072], [0, 0.076]], g ? 8 : 16)); k.use({ color: '#6f6a5c', rough: 0.8, kind: 'WOOD' }); k.bx(0.98, 0.035, 0.12, 0, y + 0.018, -0.055, 0.004);
  // the lamp beside it
  k.use({ color: '#2c2f2f', rough: 0.55, metal: 0.4, kind: 'METAL' }); k.at({ p: [0, y + 2.42, 0], r: [-PI / 2, 0, 0] }, () => k.lathe([[0.050, 0], [0.050, 0.012], [0.024, 0.018], [0.024, 0.05], [0, 0.05]], g ? 8 : 16)); k.at({ p: [0, y + 2.42, -0.062] }, () => { k.lathe([[0.046, 0.03], [0.05, 0.004], [0, 0.036]], g ? 8 : 16); k.use({ color: '#e9e6da', rough: 0.25 }); k.lathe([[0, -0.105], [0.028, -0.098], [0.040, -0.07], [0.043, 0.0], [0.041, 0.012]], g ? 8 : 18, { crease: 3 }); });
  // the mat
  k.use({ color: '#6d5a42', rough: 0.98, kind: 'FABRIC' }); k.fx = shade(0.35, 40); k.bx(0.66, 0.012, 0.40, 0.02, y + 0.006, -0.34, 0.003); k.use({ color: '#2f2a24', rough: 0.98, kind: 'FABRIC' }); for (const s of [-1, 1]) k.bx(0.60, 0.002, 0.016, 0.02, y + 0.0125, -0.34 + s * 0.165); k.fx = null;
}

// ---- what lies about
// A string mop, head up, leaning into a corner. p: foot of the handle, q: where its head rests
function mop(k, p, q) {
  const g = k.q, r = rng(61), d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hypot(...d), u = d.map(v => v / l); k.use({ color: '#b98f55', rough: 0.6, kind: 'WOOD' }); k.pipe([p, q], 0.0125, g ? 6 : 10); k.use({ color: '#5d666a', rough: 0.45, metal: 0.8, kind: 'METAL' }); const h = p.map((v, i) => v + u[i] * (l - 0.05)); k.pipe([h, q.map((v, i) => v + u[i] * 0.03)], 0.019, g ? 6 : 12); k.use({ color: '#d8d2c2', rough: 0.98, kind: 'FABRIC' }); k.fx = shade(0.4, 22);
  const n = g ? 22 : 74; for (let i = 0; i < n; i++) { const a = i / n * TAU * 5 + r(), w = 0.035 + 0.075 * r(), h1 = 0.20 + 0.12 * r(), x = cos(a), z = sin(a); k.pipe([[q[0] + x * 0.010, q[1] + 0.03, q[2] + z * 0.010], [q[0] + x * w * 0.8, q[1] + 0.045 - 0.02 * r(), q[2] + z * w * 0.8], [q[0] + x * w * 1.15, q[1] - h1 * 0.45, q[2] + z * w * 1.15], [q[0] + x * w * (0.75 + 0.5 * r()), q[1] - h1, q[2] + z * w * (0.75 + 0.5 * r())]], g ? 0.008 : 0.0042, g ? 3 : 5, { caps: false }); } k.fx = null;
}
// A pair of rubber boots, one of them fallen in at the top
function boots(k, x, y, z, turn, color = '#3f5a34') {
  const g = k.q, n = g ? 9 : 18; [-1, 1].forEach(s => k.at({ p: [x + s * 0.062, y, z + (s > 0 ? 0.02 : 0)], r: [0, turn + s * 0.10, 0] }, () => {
    k.use({ color, rough: 0.34 }); const ring = (cx, cy, rx, rz, tilt = 0) => Array.from({ length: n }, (_, i) => { const a = -i / n * TAU, zz = sin(a) * rz + cx; return [cos(a) * rx, cy + tilt * (sin(a) * rz), zz]; });
    k.skin([ring(-0.045, 0.012, 0.046, 0.135), ring(-0.045, 0.045, 0.048, 0.137), ring(-0.032, 0.075, 0.047, 0.118, -0.12), ring(-0.004, 0.105, 0.046, 0.082, -0.35), ring(0.022, 0.135, 0.045, 0.060, -0.30), ring(0.030, 0.18, 0.045, 0.055), ring(0.032, 0.26, 0.051 - (s > 0 ? 0.004 : 0), 0.060), ring(0.032 + (s > 0 ? 0.012 : 0), 0.335, 0.056 - (s > 0 ? 0.016 : 0), 0.066), ring(0.032 + (s > 0 ? 0.016 : 0), 0.340, 0.053 - (s > 0 ? 0.016 : 0), 0.063), ring(0.032 + (s > 0 ? 0.010 : 0), 0.24, 0.044 - (s > 0 ? 0.012 : 0), 0.052)], { cap1: true });
    k.use({ color: '#c9b98d', rough: 0.7 }); k.skin([ring(-0.045, 0, 0.047, 0.137), ring(-0.045, 0.010, 0.050, 0.140), ring(-0.045, 0.018, 0.049, 0.138)], { cap0: true });
  }));
}
// A crate with empty bottles
function crate(k, x, y, z, turn) {
  const g = k.q, r = rng(83), X = 0.205, Z = 0.145, H = 0.20; k.at({ p: [x, y, z], r: [0, turn, 0] }, () => {
    k.use({ color: '#a8342a', rough: 0.45 }); k.bx(2 * X, 0.012, 2 * Z, 0, 0.006, 0); for (const s of [-1, 1]) { for (const [h, yy] of g ? [[0.18, 0.10]] : [[0.05, 0.03], [0.045, 0.092], [0.05, 0.17]]) { k.bx(2 * X, h, 0.010, 0, yy, s * Z, g ? 0 : 0.002); k.bx(0.010, h, 2 * Z, s * X, yy, 0, g ? 0 : 0.002); } for (const t of [-1, 1]) k.bx(0.026, H, 0.026, s * (X - 0.004), H / 2, t * (Z - 0.004), g ? 0 : 0.004); }
    const n = g ? 7 : 14; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { if (g && (i + j) % 2 || (i * 7 + j * 3) % 11 === 4) continue; const px = (i - 2) * 0.077, pz = (j - 1.5) * 0.068; k.use({ color: ['#3d2712', '#20381f', '#3d2712', '#2a4a30', '#b9c4bd'][(i * 3 + j) % 5], rough: 0.10 }); k.at({ p: [px, 0.013, pz], r: [(r() - 0.5) * 0.05, 0, (r() - 0.5) * 0.05] }, () => { k.lathe([[0, 0], [0.028, 0.002], [0.030, 0.012], [0.030, 0.128], [0.026, 0.150], [0.015, 0.178], [0.0125, 0.205], [0.0125, 0.226], [0.0145, 0.228], [0.0145, 0.236], [0.010, 0.237], [0.009, 0.20]], n); if (!g) { k.use({ color: ['#d9cfa8', '#b9402f', '#e6e2d5'][(i + j) % 3], rough: 0.8 }); k.lathe([[0.0304, 0.048], [0.0304, 0.105]], n); } }); }
  });
}
// A bucket with a cloth over its rim
function pail(k, x, y, z) { const g = k.q, n = g ? 10 : 22; k.at({ p: [x, y, z] }, () => { k.use({ color: '#3f6f94', rough: 0.42 }); k.lathe([[0, 0.006], [0.098, 0.002], [0.102, 0], [0.136, 0.235], [0.144, 0.238], [0.144, 0.250], [0.133, 0.250], [0.100, 0.016], [0, 0.014]], n); k.use({ color: '#c9cdca', rough: 0.35, metal: 0.8, kind: 'METAL' }); k.pipe(Array.from({ length: 13 }, (_, i) => { const a = PI * i / 12; return [cos(a) * 0.145, 0.236 - sin(a) * 0.05, -sin(a) * 0.150]; }), 0.003, 5); k.use({ color: '#d9b84a', rough: 0.95, kind: 'FABRIC' }); if (!g) k.skin([[0.02, 0.10], [0.028, 0.17], [0.026, 0.254], [0.034, 0.262], [0.050, 0.252], [0.058, 0.18], [0.066, 0.11]].map(([o, yy], j) => Array.from({ length: 7 }, (_, i) => { const a = -0.9 + 0.16 * i, R = (yy > 0.2 ? 0.116 : 0.100) + o, f = 0.004 * sin(i * 2.4 + j * 0.8); return [cos(a) * (R + f), yy + 0.006 * sin(i * 1.9), sin(a) * (R + f)]; })), { closed: false }); }); }

export function stairs(k) {
  const g = k.q, r = rng(2077), dirt = mixfx(shade(0.20, 2.3), foot(0.35, 0.5, '#4d4a40')); k.fx = g > 1 ? null : dirt; const X0 = B + POST / 2, X1 = A - POST / 2, X2 = C - POST / 2, X3 = D + POST / 2, ZO = -W + POST / 2, ZM = -1.04;
  // posts, and a slab under them
  for (const [x, top] of [[X1, L[2] + 1.07], [X0, L[2] + 1.07], [X2, HALF[2] + 1.07], [X3, HALF[2] + 1.07]]) post(k, x, ZO, -0.5, top); L.forEach((y, i) => { post(k, X0, ZM, y - 0.2, y + 1.07, 0.09); post(k, X2, ZM, HALF[i] - 0.2, HALF[i] + 1.07, 0.09); });
  if (g < 2) { k.fx = shade(0.2, 5); k.use({ color: '#8d897d', rough: 0.95, kind: 'CONCRETE' }); for (const x of [X1, X0, X2, X3]) k.bx(0.26, 0.56, 0.26, x, -0.23, ZO, 0.01); k.bx(0.55, 0.50, 1.0, C + 6 * G + 0.02, -0.22, (OUT[0] + OUT[1]) / 2, 0.012); k.fx = dirt; }
  // landings
  L.forEach((y, i) => landing(k, B, A, y, [[0, -0.55, 0.55], [-0.55, -0.55, 0.42], ...(i < 2 ? [[-0.5, -1.5, 0.45]] : [[-0.05, -1.5, 0.42]])], r)); HALF.forEach(y => landing(k, D, C, y, [[C - 0.3, -1.05, 0.7], [C - 0.35, -0.55, 0.5]], r));
  // flights: up in the outer lane, on in the inner one
  flight(k, C + 6 * G, 0, 7, -1, OUT, r); flight(k, C, HALF[0], 8, 1, IN, r); flight(k, B, L[0], 8, -1, OUT, r); flight(k, C, HALF[1], 8, 1, IN, r); flight(k, B, L[1], 8, -1, OUT, r); flight(k, C, HALF[2], 8, 1, IN, r);
  // railings
  L.forEach((y, i) => { railing(k, [X1, y, ZO + 0.06], [X1, y, -0.02]); railing(k, [X0 + 0.06, y, ZO], [X1 - 0.06, y, ZO]); if (i === 2) railing(k, [X0, y, ZO + 0.06], [X0, y, ZM - 0.05]); }); HALF.forEach(y => { railing(k, [X3, y, ZO + 0.06], [X3, y, -0.02]); railing(k, [X3 + 0.06, y, ZO], [X2 - 0.06, y, ZO]); });
  const slope = (x, y, n, s, z) => railing(k, [x - s * 0.02, y + S * 0.9, z], [x + s * (n - 1) * G, y + n * S * 0.985, z], 0.92); slope(C + 6 * G, 0, 7, -1, ZO); slope(B, L[0], 8, -1, ZO); slope(B, L[1], 8, -1, ZO); if (g < 2) { slope(C + 6 * G, 0, 7, -1, ZM - 0.022); slope(B, L[0], 8, -1, ZM - 0.022); slope(B, L[1], 8, -1, ZM - 0.022); } HALF.forEach(y => slope(C, y, 8, 1, ZM + 0.022));
  // struts between the posts and at the heads
  k.use({ color: DEEP, ...M }); const cross = (x0, y0, x1, y1, z) => bar(k, [x0, y0, z], [x1, y1, z], 0.035, 0.12, g ? 0 : 0.004); cross(X3, 0.12, X2, HALF[0] - 0.24, ZO + 0.075); cross(X1, 0.10, X0, 1.9, ZO + 0.075); if (g < 2) { for (const [x, s, y] of [...L.flatMap(y => [[X1, -1, y], [X0, 1, y]]), ...HALF.flatMap(y => [[X2, -1, y], [X3, 1, y]])]) cross(x, y - 0.62, x + s * 0.40, y - 0.21, ZO); k.at({ p: [X1, 0, 0] }, () => L.forEach(y => bar(k, [0, y - 0.62, ZO], [0, y - 0.21, ZO + 0.40], 0.035, 0.10, g ? 0 : 0.004))); }
  k.fx = null; L.forEach((y, i) => door(k, y, ['#7d3a2c', '#7d3a2c', '#80392b'][i])); if (g > 1) { k.tag({ r: 6.2, h: 9.9 }); return; }
  // what lies about: on the top landing a mop in the corner, boots, a crate; below a bucket, small boots
  mop(k, [0.33, L[2] + 0.005, -0.30], [0.405, L[2] + 1.36, -0.085]); boots(k, 0.335, L[2], -0.52, 1.2); crate(k, 0.26, L[2], -0.98, 0.06); pail(k, 0.30, L[1], -0.42); boots(k, 0.34, L[1], -0.80, 0.9, '#b8932f'); crate(k, 0.27, L[0], -0.60, -0.04); void sqrt; void PI;
  k.tag({ r: 6.2, h: 9.9 });
}
