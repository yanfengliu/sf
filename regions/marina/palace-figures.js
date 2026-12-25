import { shade } from '../../src/world/assets/landmarks/kit.js';
import { place } from '../north-beach/sculpt.js';
import { C, S, TAU, blank, pillow } from './palace.js';
import { RELIEFS, WHEEL } from './palace-reliefs.js';
import { STATUES } from './palace-statues.js';

// The figures of the Palace of Fine Arts. Reliefs: limbs laid on the wall, traced from photographs. Statues: carved beforehand (palace-sculpt.js, carve.mjs). Everything looks along +z, feet at y = 0, metres.
const cos = Math.cos, sin = Math.sin, H = Math.hypot, F = { sty: S.pfaCarved, rough: 0.9 };

// A limb in relief: points [x, y, half width, height, foot], a half ellipse over the ground at every one, a tip at both ends. Dark where it meets the ground.
export function rope(G, P, n = 4, z = 0) {
  const k = P.length, ao = G.ao, o = G.n, D = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(k - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = H(x, y); return l > 1e-6 ? [x / l, y / l] : [0, 1]; }), deep = Math.round(ao * 0.42);
  P.forEach(([x, y, r, h, f = 0], i) => { const [tx, ty] = D[i]; for (let j = 0; j <= n; j++) { const t = Math.PI * (j / n - 0.5), s = sin(t), c = cos(t), a = s / r, b = c / h, l = H(a, b); G.ao = Math.round(deep + (ao - deep) * c ** 0.6); G.v(x + ty * s * r, y - tx * s * r, z + f + c * h, ty * a / l, -tx * a / l, b / l, x + ty * s * r, y - tx * s * r); } });
  G.ao = deep; const tip = (i, s) => { const [x, y, r, , f = 0] = P[i], [tx, ty] = D[i]; return G.v(x + tx * r * 0.9 * s, y + ty * r * 0.9 * s, z + f, tx * s * 0.8, ty * s * 0.8, 0.6, x, y); }, a = tip(0, -1), b = tip(k - 1, 1), W = n + 1; G.ao = ao;
  for (let j = 0; j < n; j++) { G.t(a, o + j + 1, o + j); const e = o + (k - 1) * W + j; G.t(e, e + 1, b); for (let i = 0; i + 1 < k; i++) { const q = o + i * W + j; G.t(q, q + 1, q + W + 1); G.t(q, q + W + 1, q + W); } }
}
// One of the three panels: A winged horse and lion, B centaurs, C chariot. Origin: middle of its lower edge, on the sunk ground.
export const relief = k => { const T = blank(), L = RELIEFS[k]; for (const l of L) { const P = []; for (let i = 1; i < l.length; i += 3) { const r = l[i + 2] / 100; P.push([l[i] / 100, l[i + 1] / 100, r, 0.05 * l[0] + 0.95 * r / (1 + 1.1 * r)]); } T.use(shade(C.light, 0.96 + 0.03 * l[0]), F); rope(T, P); }
  if (k === 'C') { const [x, y, r] = WHEEL.map(v => v / 100), at = (a, q) => [x + q * cos(a), y + q * sin(a)]; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, b = (i + 1) / 8 * TAU; rope(T, [[...at(a, r), 0.09, 0.16], [...at((a + b) / 2, r), 0.09, 0.16], [...at(b, r), 0.09, 0.16]], 3); if (i & 1) rope(T, [[...at(a, 0.12), 0.05, 0.1], [...at(a, r), 0.05, 0.1]], 2); } pillow(T, x, y, 0, 0.17, 0.17, 0.2, 7); }
  if (k === 'A') for (let i = 0; i < 7; i++) T.quad(4.08 + i * 0.105, 2.45, 0.05, 4.1 + i * 0.105, 2.45, 0.05, 4.1 + i * 0.1, 3.2, 0.05, 4.08 + i * 0.1, 3.2, 0.05); return T; };

// Winged woman in a skirt of leaves who stands in the middle of a capital's side (r: shaft, h: height of the capital), a flower on each hand.
export const genius = (r, h) => { const T = blank(), k = h / 2.7, z = y => r * 1.02 + Math.max(0, y / h - 0.3) * r * 0.5, p = (x, y, w, d) => [x * k, y * k, w * k, d * k, z(y * k)]; T.use(shade(C.leaf, 1.08), F);
  for (const s of [-1, 1]) { rope(T, [p(s * 0.1, 0.22, 0.09, 0.18), p(s * 0.13, 1.05, 0.13, 0.26)]); rope(T, [p(s * 0.27, 2.02, 0.09, 0.22), p(s * 0.42, 1.62, 0.08, 0.2), p(s * 0.34, 1.3, 0.07, 0.2)], 3); rope(T, [p(s * 0.36, 1.75, 0.12, 0.08), p(s * 0.66, 2.15, 0.15, 0.09)], 3); pillow(T, s * 0.13 * k, 1.9 * k, z(1.9 * k) + 0.2 * k, 0.11 * k, 0.11 * k, 0.1 * k, 5); pillow(T, s * 0.42 * k, 0.72 * k, z(0.7 * k), 0.22 * k, 0.16 * k, 0.3 * k, 5); }
  rope(T, [p(0, 1.05, 0.36, 0.3), p(0, 1.42, 0.2, 0.27)]); rope(T, [p(0, 1.42, 0.2, 0.25), p(0, 1.7, 0.18, 0.23), p(0, 2.0, 0.24, 0.22)]); T.use(shade(C.leaf, 0.9), F); rope(T, [p(0, 2.36, 0.2, 0.2), p(0, 2.55, 0.17, 0.22)]); T.use(shade(C.leaf, 1.08), F); rope(T, [p(0, 2.26, 0.11, 0.33), p(0, 2.46, 0.13, 0.32)]); return T; };

// The same in a quarter of the triangles, for the thirty tall columns of the colonnade.
export const geniusLean = (r, h) => { const T = blank(), k = h / 2.7, z = y => r * 1.02 + Math.max(0, y / h - 0.3) * r * 0.5, p = (x, y, w, d) => [x * k, y * k, w * k, d * k, z(y * k)]; T.use(shade(C.light, 1.05), F); rope(T, [p(0, 0.3, 0.2, 0.2), p(0, 1.15, 0.34, 0.3), p(0, 1.6, 0.2, 0.24), p(0, 2.0, 0.27, 0.23)], 3); rope(T, [p(0, 2.24, 0.13, 0.33), p(0, 2.5, 0.16, 0.3)], 3); for (const s of [-1, 1]) { rope(T, [p(s * 0.3, 1.3, 0.09, 0.2), p(s * 0.66, 2.12, 0.17, 0.12)], 2); pillow(T, s * 0.42 * k, 0.74 * k, z(0.7 * k), 0.22 * k, 0.17 * k, 0.3 * k, 4); } return T; };

// ---- statues ----
// Packed by carve.mjs: corners of 6 bytes (3 x 11 bits, the normal on an octahedron, how open the place is), triangles as steps back from the highest corner so far.
export function unpack({ n, m, box, data }) {
  const s = atob(data), P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = new Float32Array(n), I = new Uint16Array(m); let o = 0; const b = () => s.charCodeAt(o++);
  for (let i = 0; i < n; i++) { const lo = b() | b() << 8 | b() << 16, hi = b() | b() << 8 | b() << 16, q = [lo & 2047, lo >> 11 & 2047, lo >> 22 | (hi & 511) << 2]; for (let k = 0; k < 3; k++) P[i * 3 + k] = box[k] + q[k] / 2047 * (box[k + 3] - box[k]); let x = (hi >> 9 & 63) / 31.5 - 1, y = (hi >> 15 & 63) / 31.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)]; const l = H(x, y, z); N.set([x / l, y / l, z / l], i * 3); T[i] = (hi >> 21 & 7) / 7; }
  let top = 0; for (let i = 0; i < m; i++) { let d = b(); if (d > 127) d = d & 127 | b() << 7; I[i] = top - d; if (!d) top++; } return { P, N, T, I };
}
const made = {}; export const statue = name => made[name] ??= unpack(STATUES[name]);
export const set = (G, name, at = {}) => place(G, statue(name), { col: C.light, sty: S.pfaCarved, rough: 0.9, dark: 0.62, ...at });
