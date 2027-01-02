import { shade } from '../../src/world/assets/landmarks/kit.js';
import { C, S, TAU, blank, pillow } from './palace.js';

// The capital of the tall columns under the boxes of the colonnades, as it is seen from across the lagoon and from the path below: two rings of broad hollow leaves whose scalloped lips curl over, little coils between them, at each corner a thick scroll, in the middle of each side a fluted cap over a hanging palmette, a slab with hollow sides. After San Francisco (39226585170). About 7,000 triangles; capital() in palace.js is the same for everybody farther off.
const { cos, sin, exp, abs, min, max, PI } = Math, H = Math.hypot, F = { sty: S.pfaCarved, rough: 0.88 };
const tint = (c, k) => { const f = s => min(255, Math.round((c >>> s & 255) * k)) << s; return ((c & 0xff000000) | f(0) | f(8) | f(16)) >>> 0; }; // a packed colour, k times as light

// A skin over nu by nv points. f(u, v) -> [x, y, z, how open to the sky (0 to 1), how light the stone is]; u from -1 to 1, v from 0 to 1. Its front is where u goes to the right and v goes up
function skin(G, nu, nv, f) {
  const A = [], o = G.n, ao = G.ao, body = G.C, W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) A.push(f(i / nu * 2 - 1, j / nv));
  const at = (i, j) => A[min(nv, max(0, j)) * W + min(nu, max(0, i))]; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - c[0], vy = d[1] - c[1], vz = d[2] - c[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = H(nx, ny, nz) || 1, p = at(i, j); G.ao = Math.round(ao * min(1, p[3])); G.C = tint(body, p[4] ?? 1); G.v(p[0], p[1], p[2], nx / l, ny / l, nz / l, H(p[0], p[2]) * Math.atan2(p[0], p[2]), p[1]); }
  G.ao = ao; G.C = body; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * W + i; G.t(a, a + 1, a + W + 1); G.t(a, a + W + 1, a + W); }
}
const along = (P, t) => { const x = min(0.99999, max(0, t)) * (P.length - 1), i = Math.floor(x), w = x - i; return P[i].map((v, k) => v + (P[i + 1][k] - v) * w); };

// A leaf on the bell at angle a: hollow like a scoop, its lip bent out and over, with seven lobes. wide: half its width as an angle, out: how far the lip stands off
const SIDE = [[0.02, 0, 0.66], [0.035, 0.24, 0.90], [0.04, 0.48, 1], [0.07, 0.70, 1.02], [0.20, 0.86, 1.0], [0.56, 0.93, 0.96], [0.93, 0.84, 0.88], [1.0, 0.89, 0.86], [0.86, 0.99, 0.88], [0.48, 1.03, 0.92], [0.0, 1.0, 0.94]];
function leaf(G, bell, a, wide, y0, y1, out) {
  skin(G, 14, 8, (u, v) => { const [o, y, w] = along(SIDE, v), lobe = abs(cos(u * PI * 3.5)), lip = Math.min(1, max(0, (v - 0.32) / 0.25)), hang = v > 0.45 && v < 0.85 ? 1 : 0.3, Y = y0 + (y1 - y0) * (y - lip * hang * (0.05 * lobe + 0.10 * u * u)), root = min(1, v * 5), scoop = v < 0.42 ? (0.05 * u ** 4 + 0.014 * lobe + 0.028 * exp(-u * u * 50)) * root : 0, off = o * out * (1 - 0.24 * u * u * lip) * (1 - lip * 0.16 * (1 - lobe)) * (1 - u ** 10) + scoop, b = bell(min(Y, y1)) + off, t = a + u * w * wide; return [sin(t) * b, Y, cos(t) * b, v < 0.5 ? 0.42 + 0.5 * v + 0.16 * u * u : 1, v < 0.45 ? 0.80 + 0.12 * lobe + 0.10 * u * u : 1.06 - 0.16 * (1 - lobe)]; });
}
// A band wound into a coil in the vertical plane through angle a. P: [distance from the axis, height, which way is outwards (angle in that plane), half its width, how thick] from its root to its eye
function coil(G, a, P, rim) {
  const s = sin(a), c = cos(a), K = [[-1, -0.55], [-1, 0.5], [-0.66, 1], [-0.28, 0.72], [0.28, 0.72], [0.66, 1], [1, 0.5], [1, -0.55]], n = P.length - 1;
  skin(G, K.length - 1, n, (u, v) => { const [d, y, g, w, t] = P[Math.round(v * n)], [q, k] = K[Math.round((u + 1) / 2 * (K.length - 1))], e = k * t, D = d + cos(g) * e, z = -q * w; return [s * D + c * z, y + sin(g) * e, c * D - s * z, k < 0 ? 0.45 : 0.72 + 0.28 * max(0, k), 0.86 + 0.2 * max(0, k)]; });
  const [d, y] = rim, R = rim[2], w = rim[3]; for (const m of [-1, 1]) { const o = G.n, ao = G.ao; G.ao = Math.round(ao * 0.5); const z = m * w * 0.55, n2 = [c * m, -s * m]; G.v(s * d + c * z, y, c * d - s * z, n2[0], 0, n2[1], 0, 0); for (let i = 0; i <= 12; i++) { const b = i / 12 * TAU * m, D = d + cos(b) * R, Y = y + sin(b) * R; G.v(s * D + c * z, Y, c * D - s * z, n2[0], 0, n2[1], D, Y); if (i) m > 0 ? G.t(o, o + i + 1, o + i) : G.t(o, o + i + 1, o + i); } G.ao = ao; }
}

export function tallCapital({ r, h, reach, col = C.light }) {
  const T = blank(), bell = y => { const t = max(0, y / h); return t < 0.35 ? r * 0.96 : r * (0.96 + 0.58 * ((t - 0.35) / 0.65) ** 1.9); }, top = h * 0.865;
  T.use(shade(col, 0.8), { ...F, ao: 0.6 }); T.lathe(0, 0, [0.03, 0.3, 0.5, 0.64, 0.76, 0.87].map(t => [bell(t * h), t * h]), 20, { smooth: true });
  T.use(col, F); T.lathe(0, 0, [[r, -0.04], [r * 1.07, -0.02], [r * 1.115, h * 0.012], [r * 1.115, h * 0.034], [r * 1.07, h * 0.052], [r * 0.98, h * 0.058]], 24, { smooth: true });
  T.use(shade(col, 0.97), F); for (let i = 0; i < 8; i++) leaf(T, bell, (i + 0.5) * TAU / 8, PI / 8 * 0.99, h * 0.055, h * 0.335, r * 0.27);
  T.use(shade(col, 1.02), F); for (let i = 0; i < 8; i++) leaf(T, bell, i * TAU / 8, PI / 8 * 1.0, h * 0.27, h * 0.565, r * (i & 1 ? 0.52 : 0.40));
  // little coils that hang between the lips
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * TAU / 8, q = bell(h * 0.47) + r * 0.20; T.at(sin(a) * q, 0, cos(a) * q, a); pillow(T, 0, h * 0.455, -r * 0.05, r * 0.115, r * 0.115, r * 0.10, 8); T.at(sin(a) * (q + r * 0.045), 0, cos(a) * (q + r * 0.045), a); pillow(T, 0, h * 0.455, 0, r * 0.06, r * 0.06, r * 0.05, 5); } T.at();
  // a thick scroll at each corner; its band comes up from behind the leaves
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * TAU / 4, R = h * 0.165, d = reach * 0.93 - R, y = top - R * 1.0, P = [], n = 21, turns = 1.6; const d0 = bell(h * 0.56) - r * 0.04, y0 = h * 0.555; for (let k = 0; k < 7; k++) { const t = k / 7, x1 = d0 + (d - d0) * 0.25, y1 = top * 0.99, x = (1 - t) ** 2 * d0 + 2 * t * (1 - t) * x1 + t * t * d, Y = (1 - t) ** 2 * y0 + 2 * t * (1 - t) * y1 + t * t * (y + R * 0.86), tx = 2 * (1 - t) * (x1 - d0) + 2 * t * (d - x1), ty = 2 * (1 - t) * (y1 - y0) + 2 * t * (y + R * 0.86 - y1); P.push([x, Y, Math.atan2(tx, -ty), r * (0.11 + 0.09 * t), R * (0.16 + 0.06 * t)]); }
    for (let k = 0; k <= n; k++) { const t = k / n, g = PI / 2 - t * turns * TAU, q = R * (0.86 - 0.66 * t ** 0.85); P.push([d + cos(g) * q, y + sin(g) * q, g, r * (0.20 + 0.03 * t), R * (0.22 - 0.13 * t)]); } T.use(shade(col, 1.03), F); coil(T, a, P.map(p => { const [x, Y, g, w, t] = p; return [x, Y, g, w, t]; }), [d, y, R * 0.9, r * 0.2]); for (const m of [0, PI]) { const z = r * 0.14 * (m ? -1 : 1); T.at(sin(a) * d + cos(a) * z, 0, cos(a) * d - sin(a) * z, a + PI / 2 + m); pillow(T, 0, y, 0, R * 0.2, R * 0.2, r * 0.13, 8); } T.at(); }
  // the middle of each side: a fluted cap over a hanging palmette, a small coil to its left and right, a curled leaf under either arm of the slab
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4; T.at(0, 0, 0, a); const z0 = bell(h * 0.74) * 0.93, w = r * 0.34; T.use(shade(col, 1.04), F);
    skin(T, 14, 4, (u, v) => { const t = u * PI * 0.5, k = 1 + 0.07 * abs(cos(t * 7)), q = cos(v * PI * 0.5) ** 0.7; return [sin(t) * w * k * q, h * 0.765 + sin(v * PI * 0.5) * h * 0.085, z0 + cos(t) * w * 1.25 * k * q, 0.7 + 0.3 * v, 0.9 + 0.16 * abs(cos(t * 7))]; });
    skin(T, 10, 5, (u, v) => { const k = abs(cos(u * PI * 2.5)), l = 1 - v, drop = h * (0.20 - 0.07 * u * u) * (0.84 + 0.16 * k), x = u * w * (1.05 + 0.5 * sin(l * PI * 0.8)); return [x, h * 0.768 - l * drop, z0 * (1 - 0.06 * l) + w * (1.18 - 1.1 * u * u) * (1 - 0.8 * l * l) + r * 0.16 * sin(l * PI * 0.9) + 0.035 * k * sin(l * PI), 0.55 + 0.4 * l, 0.84 + 0.2 * k]; });
    for (const m of [-1, 1]) { pillow(T, m * r * 0.52, h * 0.775, z0 + r * 0.16, r * 0.10, r * 0.10, r * 0.11, 7); pillow(T, m * r * 0.52, h * 0.775, z0 + r * 0.24, r * 0.05, r * 0.05, r * 0.05, 5); skin(T, 6, 3, (u, v) => { const k = abs(cos(u * PI * 1.5)), x = m * r * 0.78 + u * r * 0.27; return [x, top - h * 0.085 + h * 0.07 * sin(v * PI * 0.75), z0 - r * 0.02 + abs(x) * 0.18 + r * (0.06 + 0.24 * v ** 1.5) * (0.82 + 0.18 * k) * (1 - 0.3 * u * u), 0.45 + 0.5 * v, 0.84 + 0.2 * k]; }); } T.at(); }
  // the slab: hollow sides, cut corners, a moulded edge
  const e = reach * Math.SQRT1_2, cut = reach * 0.105, hollow = reach * 0.655, N = 6, ring = o => { const L = []; for (const i of [0, 1, 2, 3]) { const a = i * TAU / 4, c = cos(a), s = sin(a); for (let k = 0; k <= N; k++) { const u = k / N * 2 - 1, x = u * (e - cut * 0.7 + o * 0.6), z = hollow + (e + cut * 0.7 - hollow) * u * u + o; L.push([x * c + z * s, -x * s + z * c]); } } return L; }, lv = [[-0.17 * r, top], [-0.08 * r, top + h * 0.018], [-0.06 * r, top + h * 0.05], [0.0, top + h * 0.058], [0.05 * r, top + h * 0.085], [0.05 * r, h]], m = (N + 1) * 4;
  T.use(shade(col, 1.04), F); for (let j = 0; j + 1 < lv.length; j++) { const A = ring(lv[j][0]), B = ring(lv[j + 1][0]); for (let k = 0; k < m; k++) { const b = (k + 1) % m; T.quad(A[k][0], lv[j][1], A[k][1], A[b][0], lv[j][1], A[b][1], B[b][0], lv[j + 1][1], B[b][1], B[k][0], lv[j + 1][1], B[k][1], 0, lv[j][1], 0.4, lv[j + 1][1] + 0.01); } }
  T.use(C.flash, { sty: S.pfaCast, rough: 0.7 }); T.cap2(ring(lv.at(-1)[0]), h); T.use(shade(col, 0.6), F); T.cap2(ring(lv[0][0]), top, false); return T;
}
