import { STY } from '../../src/world/assets/landmarks/styles.js';
import { PI, cos, hypot, sin } from './plaza-kit.js';

// Bronze figure of the bridge's chief engineer (1941, by Frederick W. Schweigardt): open jacket with broad lapels, waistcoat, tie, the right hand before the hip, two rolls of plans in the left.
// Proportions from five free photographs (notes.md), height from the scan. Metres from the sole; he looks along +z, +x lies on the right of somebody who looks at him.
const near1 = (d, s) => Math.exp(-((d / s) ** 2)), both = (f, at, s) => near1(f - at, s) + near1(f + at, s), step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
// Row of a table [[y, …], …] at a height, on a smooth curve through the rows.
function row(T, y) {
  let i = 0; while (i + 2 < T.length && T[i + 1][0] <= y) i++; const P = T[i], Q = T[i + 1], h = Q[0] - P[0], t = Math.min(1, Math.max(0, (y - P[0]) / h)), O = T[Math.max(0, i - 1)], R = T[Math.min(T.length - 1, i + 2)];
  return P.map((p, k) => { const a = (Q[k] - O[k]) / (Q[0] - O[0]) * h, b = (R[k] - p) / (R[0] - P[0]) * h; return p * (1 + 2 * t) * (1 - t) ** 2 + a * t * (1 - t) ** 2 + Q[k] * t * t * (3 - 2 * t) - b * t * t * (1 - t); });
}
const heights = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
// Outline point at the angle f from the front; E below 1 makes the ellipse squarer.
const E = 0.8, rim = (a, b, f, e = E) => [a * Math.sign(sin(f)) * Math.abs(sin(f)) ** e, b * Math.sign(cos(f)) * Math.abs(cos(f)) ** e];
const round = (n, k = 0) => Array.from({ length: n }, (_, i) => { const u = 2 * i / n - 1; return PI * u * (1 - k + k * u * u); }); // angles from the back over -x to the front and over +x again, closer together in front
const body = (G, T, ys, n, { x = 0, turn = 0, push = null, dense = 0 } = {}) => { const F = round(n, dense), c = cos(turn), s = sin(turn); G.skin(ys.map(y => { const [, a, b, z = 0, m = 0] = row(T, y); return { y, P: F.map(f => { let [u, w] = rim(a, b, f); if (push) { const d = push(f, y); u += d * sin(f); w += d * cos(f); } w += z; return [x + m + u * c + w * s, w * c - u * s]; }) }; })); };

// Round body along a line of [x, y, z, radius], bent smoothly; `flat` presses it together along `up`.
function limb(G, P, n, { seg = 3, flat = 1, up = [0, 0, 1], caps = true } = {}) {
  const Q = []; for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < seg; k++) { const t = k / seg, O = P[Math.max(0, i - 1)], R = P[Math.min(P.length - 1, i + 2)]; Q.push(P[i].map((p, j) => { const q = P[i + 1][j], a = (q - O[j]) / 2, b = (R[j] - p) / 2; return p * (1 + 2 * t) * (1 - t) ** 2 + a * t * (1 - t) ** 2 + q * t * t * (3 - 2 * t) - b * t * t * (1 - t); })); } Q.push(P.at(-1));
  const base = G.n, W = n + 1, T = Q.map((_, j) => unit(add(Q[Math.min(Q.length - 1, j + 1)], Q[Math.max(0, j - 1)], -1)));
  Q.forEach((q, j) => { const s = unit(cross(up, T[j])), w = cross(T[j], s); for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, N = unit(add(s.map(v => v * cos(a) * flat), w, sin(a))), p = add(add(q, s, cos(a) * q[3]), w, sin(a) * q[3] * flat); G.v(...p, ...N, i / n, j); } });
  for (let j = 0; j + 1 < Q.length; j++) for (let i = 0; i < n; i++) { const a = base + j * W + i; G.t(a, a + 1, a + W + 1); G.t(a, a + W + 1, a + W); }
  if (caps) for (const [j, e] of [[0, -1], [Q.length - 1, 1]]) { const k = G.n, N = T[j].map(v => v * e), s = unit(cross(up, T[j])), w = cross(T[j], s); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; G.v(...add(add(Q[j], s, cos(a) * Q[j][3]), w, sin(a) * Q[j][3] * flat), ...N, 0, 0); } for (let i = 1; i + 1 < n; i++) e > 0 ? G.t(k, k + i, k + i + 1) : G.t(k, k + i + 1, k + i); }
}

// ---- head: height above the chin, half width, half depth, middle ----
const SKULL = [[0, 0.036, 0.042, 0.054], [0.016, 0.066, 0.073, 0.04], [0.04, 0.09, 0.097, 0.026], [0.08, 0.107, 0.114, 0.015], [0.13, 0.117, 0.124, 0.007], [0.18, 0.12, 0.131, 0.002], [0.225, 0.121, 0.135, -0.002], [0.27, 0.12, 0.136, -0.005], [0.305, 0.112, 0.128, -0.009], [0.335, 0.093, 0.107, -0.013], [0.356, 0.064, 0.075, -0.016], [0.369, 0.03, 0.035, -0.016], [0.373, 0.004, 0.004, -0.016]];
const ROWS = [0, 0.01, 0.022, 0.036, 0.05, 0.062, 0.071, 0.077, 0.084, 0.093, 0.101, 0.107, 0.112, 0.116, 0.12, 0.126, 0.133, 0.139, 0.1425, 0.145, 0.1475, 0.15, 0.153, 0.158, 0.166, 0.176, 0.186, 0.195, 0.203, 0.209, 0.215, 0.222, 0.23, 0.238, 0.247, 0.258, 0.27, 0.282, 0.294, 0.304, 0.312, 0.32, 0.329, 0.339, 0.349, 0.358, 0.366, 0.371, 0.373];
const NOSE = h => step(0.24, 0.166, h) * step(0.142, 0.151, h);
function features(f, h) {
  const s = Math.abs(f); let d = 0.034 * NOSE(h) * near1(f, 0.115 + 0.055 * step(0.205, 0.155, h)) + 0.008 * both(f, 0.18, 0.07) * near1(h - 0.156, 0.011); // nose with its wings
  d += 0.012 * near1(h - 0.236, 0.011) * both(f, 0.32, 0.25) - 0.015 * near1(h - 0.211, 0.013) * both(f, 0.36, 0.17) + 0.009 * near1(h - 0.21, 0.0065) * both(f, 0.37, 0.11) - 0.004 * near1(h - 0.197, 0.004) * both(f, 0.38, 0.13); // brows, sockets, lids
  d += 0.007 * near1(h - 0.175, 0.018) * both(f, 0.68, 0.22) - 0.007 * near1(h - 0.138, 0.02) * both(f, 0.42 + (0.15 - h) * 1.6, 0.06) + 0.005 * near1(h - 0.1, 0.03) * both(f, 0.72, 0.2); // cheeks and their folds
  d += -0.006 * near1(h - 0.114, 0.0045) * near1(f, 0.27) + 0.003 * near1(h - 0.123, 0.007) * near1(f, 0.22) + 0.004 * near1(h - 0.104, 0.007) * near1(f, 0.19) - 0.006 * near1(h - 0.082, 0.009) * near1(f, 0.24) + 0.01 * near1(h - 0.048, 0.022) * near1(f, 0.26); // mouth and chin
  d += 0.024 * near1(s - 1.68, 0.09) * step(0.1, 0.122, h) * step(0.2, 0.18, h); // ears
  const line = s < 0.6 ? 0.312 : s < 1.15 ? 0.312 - (s - 0.6) / 0.55 * 0.122 : s < 1.5 ? 0.19 - (s - 1.15) / 0.35 * 0.03 : s < 1.86 ? 0.205 : 0.205 - Math.min(1, (s - 1.86) / 0.5) * 0.17, deep = h - line, side = step(0.8, 1.25, s); // hair, brushed back from a high forehead
  return d + step(-0.004, 0.034, deep) * 0.013 + step(0, 0.02, deep) * (0.004 * (1 - side) * sin(f * 8.5 + h * 34) + 0.0035 * side * sin(h * 150 - s * 9) + 0.002 * sin(f * 31 - h * 75) + 0.012 * near1(h - 0.33, 0.028) * near1(f - 0.35, 0.8));
}

// ---- clothes: height, half width, half depth, middle ----
const COAT = [[1.055, 0.292, 0.207, 0.004, -0.2, 0.165], [1.12, 0.286, 0.204, 0.008, -0.13, 0.148], [1.2, 0.278, 0.203, 0.016, -0.085, 0.125], [1.3, 0.267, 0.201, 0.021, -0.055, 0.106], [1.42, 0.263, 0.198, 0.02, -0.05, 0.092], [1.55, 0.274, 0.196, 0.013, -0.07, 0.088], [1.68, 0.29, 0.194, 0.006, -0.088, 0.092], [1.78, 0.298, 0.187, 0, -0.097, 0.099], [1.86, 0.284, 0.166, -0.006, -0.1, 0.102], [1.92, 0.236, 0.142, -0.012, -0.102, 0.103], [1.965, 0.172, 0.121, -0.016, -0.103, 0.103], [2, 0.13, 0.11, -0.02, -0.103, 0.103], [2.035, 0.112, 0.1, -0.024, -0.1, 0.1]];
const VEST = [[1.262, 0.236, 0.18, 0.013], [1.3, 0.238, 0.181, 0.015], [1.45, 0.238, 0.18, 0.015], [1.62, 0.25, 0.174, 0.006], [1.76, 0.26, 0.162, -0.003], [1.86, 0.215, 0.14, -0.008], [1.94, 0.12, 0.112, -0.01], [1.99, 0.088, 0.094, -0.004]];
const TROUSERS = [[0.845, 0.02, 0.05, 0], [0.87, 0.1, 0.1, 0], [0.92, 0.17, 0.125, 0], [1, 0.21, 0.142, 0.004], [1.15, 0.225, 0.152, 0.01], [1.3, 0.225, 0.155, 0.012]], NECK = [[1.9, 0.105, 0.1, -0.006], [1.98, 0.08, 0.084, 0], [2.06, 0.074, 0.08, 0.008], [2.12, 0.074, 0.08, 0.01]];
const LEG = [[0.092, 0.096, 0.106, 0.004, 0.152], [0.096, 0.109, 0.121, 0.004, 0.152], [0.15, 0.108, 0.12, 0, 0.15], [0.155, 0.101, 0.113, 0, 0.15], [0.32, 0.101, 0.112, -0.006, 0.14], [0.47, 0.105, 0.118, 0, 0.13], [0.64, 0.111, 0.127, 0.004, 0.119], [0.82, 0.117, 0.143, 0.002, 0.112], [0.96, 0.122, 0.158, 0.004, 0.114], [1.1, 0.124, 0.168, 0.01, 0.116], [1.27, 0.122, 0.172, 0.014, 0.116]];
const SHOE = [[0, 0.056, 0.152, 0.055], [0.022, 0.058, 0.155, 0.055], [0.026, 0.052, 0.147, 0.054], [0.06, 0.053, 0.137, 0.045], [0.088, 0.049, 0.108, 0.018], [0.13, 0.046, 0.07, -0.016]];
// Front of the jacket at a place across, the edges of its opening are at row(COAT)[4] and [5].
const front = (T, x, y) => { const [, a, b, z] = row(T, y); return z + b * Math.max(0, 1 - Math.min(1, Math.abs(x) / a) ** (2 / E)) ** (E / 2); };

function jacket(G, ys, n) { // outer side round the back, inner side the other way: a cloth 2 cm thick, open in front
  G.skin(ys.map(y => { const [, a, b, z, r, l] = row(COAT, y), at = x => Math.asin(Math.min(1, Math.abs(x) / a) ** (1 / E)), f0 = at(l), f1 = 2 * PI - at(r), line = (d, back) => Array.from({ length: n }, (_, i) => { const t = i / (n - 1), f = f0 + (f1 - f0) * (back ? 1 - t : t), [u, w] = rim(a - d, b - d, f); return [u, w + z]; }); return { y, P: [...line(0, false), ...line(0.02, true)] }; }));
}
// Curved sheet through rows of points, seen from the side where the points run from left to right (e = 1) or from right to left (e = -1).
function sheet(G, P, e) {
  const m = P.length, n = P[0].length, base = G.n; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) G.v(...P[j][i], ...unit(cross(add(P[j][Math.min(n - 1, i + 1)], P[j][Math.max(0, i - 1)], -1), add(P[Math.min(m - 1, j + 1)][i], P[Math.max(0, j - 1)][i], -1))).map(v => v * e), i, j);
  for (let j = 0; j + 1 < m; j++) for (let i = 0; i + 1 < n; i++) { const a = base + j * n + i, [b, c, d] = [a + 1, a + n + 1, a + n]; e > 0 ? (G.t(a, b, c), G.t(a, c, d)) : (G.t(a, c, b), G.t(a, d, c)); }
}
const LAPEL = [[[1.55, 0.002], [1.62, 0.042], [1.7, 0.088], [1.78, 0.132], [1.845, 0.166], [1.872, 0.085]], [[1.879, 0.128], [1.915, 0.108], [1.95, 0.07], [1.985, 0.038], [2.02, 0.014]]]; // height, breadth: lapel, collar above the notch
function lapels(G) {
  for (const T of LAPEL) for (const e of [-1, 1]) {
    const ys = []; T.slice(1).forEach(([y], i) => { for (let k = 0; k < 3; k++) ys.push(T[i][0] + (y - T[i][0]) * k / 3); }); ys.push(T.at(-1)[0]);
    const Q = ys.map(y => { let i = 0; while (i + 2 < T.length && T[i + 1][0] <= y) i++; const o = T[i][1] + (T[i + 1][1] - T[i][1]) * (y - T[i][0]) / (T[i + 1][0] - T[i][0]), a = row(COAT, y)[1] * 0.96, x0 = Math.abs(row(COAT, y)[e < 0 ? 4 : 5]) - 0.004, p = (x, d) => { x = Math.min(x, a); return [e * x, y, front(COAT, x, y) + d]; }; return [p(x0 - 0.006, -0.03), p(x0 - 0.006, 0.006), p(x0 + o * 0.1, 0.014), p(x0 + o * 0.5, 0.016), p(x0 + o + 0.004, 0.015), p(x0 + o + 0.008, -0.006)]; });
    for (const [a, b] of [[0, 2], [1, 5], [4, 6]]) sheet(G, Q.map(q => q.slice(a, b)), e);
  }
}
function hand(G, B, D, S, curl = 1) { // wrist, direction of the fingers, direction from the forefinger to the little one
  D = unit(D); S = unit(S); const N = unit(cross(S, D)), p = (d, s, u) => add(add(add(B, D, d), S, s), N, u), l = (P, n, o) => limb(G, P.map(([q, r]) => [...q, r]), n, o);
  l([[p(-0.03, 0, 0), 0.03], [p(0.03, 0, 0.002), 0.04], [p(0.095, 0.002, 0), 0.042], [p(0.108, 0.002, -0.004), 0.03]], 12, { flat: 0.46, up: N });
  for (let k = 0; k < 4; k++) { const s = -0.031 + k * 0.021, m = [0.94, 1, 0.96, 0.8][k]; l([[p(0.085, s, 0.004), 0.0125], [p(0.085 + 0.042 * m, s * 1.05, 0.002 - 0.006 * curl), 0.012], [p(0.085 + 0.072 * m, s * 1.05, -0.022 * curl), 0.011], [p(0.085 + 0.088 * m, s * 1.02, -0.042 * curl), 0.0085]], 7, { seg: 2, up: N }); }
  l([[p(0.015, -0.03, -0.004), 0.017], [p(0.055, -0.055, -0.012), 0.015], [p(0.098, -0.052, -0.022), 0.011]], 7, { seg: 2, up: N });
}

export default function figure(G, near) {
  G.use(0x5a4f3f, { sty: STY.gpBronze, rough: 0.46, seed: 21 });
  const arms = [[[-0.11, 1.89, -0.014, 0.05], [-0.205, 1.885, -0.014, 0.074], [-0.27, 1.835, -0.016, 0.09], [-0.305, 1.7, -0.024, 0.088], [-0.33, 1.52, -0.034, 0.082], [-0.338, 1.38, -0.014, 0.078], [-0.312, 1.29, 0.064, 0.072], [-0.272, 1.228, 0.136, 0.067], [-0.242, 1.192, 0.176, 0.064]], [[0.11, 1.89, -0.014, 0.05], [0.205, 1.885, -0.014, 0.074], [0.27, 1.835, -0.016, 0.09], [0.31, 1.7, -0.022, 0.088], [0.34, 1.52, -0.03, 0.082], [0.352, 1.37, -0.016, 0.078], [0.356, 1.24, 0.022, 0.072], [0.36, 1.135, 0.064, 0.067]]];
  if (!near) { // from afar: jacket, trousers, head, arms, rolls
    body(G, COAT.map(([y, a, b, z]) => [y, a * 1.05, b * 1.05, z]), [1.055, 1.42, 1.78, 1.92, 2.035], 8); for (const e of [-1, 1]) body(G, LEG.map(r => [...r.slice(0, 4), r[4] * e]), [0.092, 0.47, 0.96], 6); body(G, SKULL.map(([y, ...r]) => [y + 2.05, ...r]), [2.03, 2.13, 2.3, 2.37, 2.42], 8);
    for (const P of arms) limb(G, [P[1], P[2], P[5], P.at(-1)], 6, { seg: 1 }); limb(G, [[0.272, 1.376, 0.175, 0.06], [0.24, 0.8, 0.225, 0.06]], 5, { seg: 1 }); return;
  }
  // legs with a crease, turn-ups, shoes that point a little outwards
  for (const e of [-1, 1]) { body(G, LEG.map(r => [...r.slice(0, 4), r[4] * e]), [0.092, 0.096, 0.12, 0.15, 0.155, 0.2, 0.26, 0.32, 0.4, 0.47, 0.56, 0.64, 0.73, 0.82, 0.89, 0.96, 1.03, 1.1, 1.18, 1.27], 24, { push: (f, y) => 0.009 * near1(f, 0.2) + 0.0035 * sin(y * 46 + f * 1.7 * e) * step(0.5, 0.2, y) + 0.003 * sin(y * 30 - f * 2 * e) * step(0.62, 0.86, y) }); body(G, SHOE, [0, 0.022, 0.026, 0.045, 0.06, 0.075, 0.088, 0.108, 0.13], 20, { x: e * 0.152, turn: e * 0.24 }); }
  body(G, TROUSERS, [0.845, 0.855, 0.87, 0.89, 0.92, 0.96, 1, 1.07, 1.15, 1.23, 1.3], 28, { push: (f, y) => -0.012 * near1(f, 0.12) * step(1.16, 0.9, y) });
  body(G, VEST, heights(1.262, 1.99, 12), 28); G.cap2(round(28).map(f => { const [u, w] = rim(0.246, 0.178, f); return [u, w + 0.01]; }), 1.262, false); body(G, NECK, heights(1.9, 2.12, 5), 20);
  const chest = (x, y, d) => [x, y, front(VEST, x, y) + d], strip = (P, o) => limb(G, P.map(([x, y, d, r]) => [...chest(x, y, d), r]), 6, o);
  for (const e of [-1, 1]) { const t = [chest(e * 0.004, 1.275, 0.003), chest(e * 0.13, 1.275, 0.003), [e * 0.062, 1.222, front(TROUSERS, 0.062, 1.222) + 0.012]]; e > 0 ? G.tri(...t[2], ...t[1], ...t[0]) : G.tri(...t[2], ...t[0], ...t[1]); strip([[e * 0.004, 1.7, 0.001, 0.006], [e * 0.034, 1.79, 0.002, 0.007], [e * 0.07, 1.9, 0.002, 0.007]]); } // points of the waistcoat, its opening
  for (let k = 0; k < 6; k++) { const [x, y, z] = chest(0.012, 1.655 - k * 0.063, 0.002); G.lathe(x, z, [[0.011, y - 0.006], [0.012, y], [0.007, y + 0.007], [0, y + 0.008]], 8, { smooth: true }); }
  // tie and collar
  limb(G, [[0, 2.012, 0.112, 0.02], [0, 1.99, 0.119, 0.029], [0, 1.955, 0.118, 0.021], [...chest(0, 1.88, 0.014), 0.034], [...chest(0, 1.78, 0.014), 0.044], [...chest(0, 1.7, 0.004), 0.03]], 10, { flat: 0.42 });
  body(G, [[1.93, 0.098, 0.1, 0.002], [1.985, 0.09, 0.094, 0.004], [2.045, 0.083, 0.089, 0.007], [2.05, 0.078, 0.084, 0.007]], [1.93, 1.96, 1.985, 2.015, 2.045, 2.05], 24);
  for (const e of [-1, 1]) sheet(G, [0, 0.33, 0.67, 1].map(t => [[0.01, 1.986, 2.01], [0.036, 1.955, 2.022], [0.062, 1.928, 2.032], [0.08, 1.955, 2.04], [0.094, 1.98, 2.045]].map(([x, lo, hi]) => [e * x, lo + (hi - lo) * t, 0.006 + 0.112 * Math.sqrt(1 - (x / 0.112) ** 2) - 0.012 * t])), e);
  jacket(G, [1.055, 1.075, 1.1, 1.13, 1.17, 1.22, 1.28, 1.35, 1.42, 1.5, 1.58, 1.66, 1.73, 1.79, 1.84, 1.88, 1.915, 1.945, 1.97, 1.99, 2.01, 2.035], 30); lapels(G);
  // arms, cuffs, hands, the two rolls
  for (const P of arms) { limb(G, P, 16); const [a, b] = P.slice(-2), t = unit(add(b, a, -1)); limb(G, [[...add(b, t, -0.01), 0.05], [...add(b, t, 0.016), 0.05]], 14, { seg: 1 }); }
  hand(G, [-0.236, 1.178, 0.19], [0.46, -0.85, 0.12], [-0.88, -0.46, 0]);
  limb(G, [[0.372, 1.14, 0.068, 0.034], [0.384, 1.07, 0.092, 0.044], [0.378, 0.995, 0.112, 0.042], [0.366, 0.955, 0.128, 0.026]], 12, { flat: 0.5, up: [1, 0, 0] });
  for (let k = 0; k < 4; k++) { const y = 1.058 - k * 0.026; limb(G, [[0.392, y, 0.108, 0.014], [0.385, y - 0.006, 0.17, 0.0135], [0.345, y - 0.012, 0.2, 0.0125], [0.302, y - 0.016, 0.196, 0.0105]], 8, { seg: 2, up: [0, 1, 0] }); }
  for (const [a, b, r] of [[[0.272, 1.376, 0.178], [0.213, 0.826, 0.236], 0.049], [[0.345, 1.1, 0.146], [0.274, 0.79, 0.205], 0.044]]) { const t = unit(add(b, a, -1)); limb(G, [[...a, r], [...b, r]], 18, { seg: 1 }); for (const [p, s] of [[a, -1], [b, 1]]) limb(G, [[...p, r * 0.62], [...add(p, t, s * 0.012), r * 0.6], [...add(p, t, s * 0.013), r * 0.3], [...add(p, t, s * 0.036), r * 0.26]], 12, { seg: 1 }); }
  const F = round(48, 0.56); G.skin(ROWS.map(h => { const [, a, b, z] = row(SKULL, h); return { y: 2.047 + h, P: F.map(f => { const [u, w] = rim(a, b, f, 0.94), d = features(f, h) * step(0.373, 0.35, h); return [u + d * sin(f), w + z + d * cos(f)]; }) }; }));
}
