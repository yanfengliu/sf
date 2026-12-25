// Joinery of the wooden houses from the years around 1906: bands of paint and mouldings one over the other, frames with ears round the windows, hoods, an iron lily over a window, a wall covered with silk flowers.
// x: metres from the left end of a front as somebody sees it from the street; heights: metres above the sea.
import { MAT, col, sweep } from './hand.js';
import { off } from './bits.js';

// From the second level on a moulding keeps its foot, the point that stands out farthest, and its head.
const plain = (P, lod) => { if (!lod || P.length < 3) return P; let m = 0; P.forEach((p, i) => { if (p[0] > P[m][0]) m = i; }); return [...new Set([0, m, P.length - 1])].map(i => P[i]); };
// Bands along a run of points of the plan: [[colour, [[metres out, height], …] from bottom to top, the level from which on it is left out], …]
export function bands(h, line, list, mat = MAT.TRIM) { for (const [c, P, end = 3] of list) { if (h.lod >= end) continue; h.pen(mat, c, 3); sweep(h.g, line, plain(P, h.lod), { y: h.y(0), ends: h.lod < 2 }); } return h; }
// Shapes for them: a flat skin of paint; a moulding whose upper edge lies at y, k times as deep as usual; the slanted board over it; a thin line under a row of windows
export const skin = (y0, y1, d = 0.014) => [[d, y0], [d, y1]], bead = (y, k = 1, high = 0.3) => [[0, y - high], [0.12 * k, y - high * 0.93], [0.2 * k, y - high * 0.63], [0.24 * k, y - high * 0.53], [0.24 * k, y - high * 0.1], [0.19 * k, y]], slant = (y, k = 1, high = 0.2) => [[0.19 * k, y], [0.02, y + high]], line = (y, d = 0.085) => [[0, y - 0.1], [d * 0.7, y - 0.09], [d, y - 0.02], [d * 0.7, y + 0.02], [0, y + 0.03]];

// The outer strip of the frame round windows of width w at the places xs, broader at head and foot. t: width of the frame inside it, e: its own
export function ears(f, xs, w, Y, c, { t = 0.11, e = 0.05, d = 0.05, ear = 0.9 } = {}) {
  const lod = f.h.lod; if (lod > 1) return f;
  for (const x of xs) for (const [y0, y1] of Y) {
    const a = w / 2 + t, b = a + e, q = b + e * ear, top = y1 + t + e, B = (k, p, r, u, v) => f.box(k < 0 ? x - r : x + p, k < 0 ? x - p : x + r, u, v, 0, d, c, MAT.TRIM, lod ? 'F' : 'FLRTB');
    for (const k of [-1, 1]) { B(k, a, b, y0, top); if (!lod && ear) { B(k, b, q, y1 - 0.26, top); B(k, b, q, y0, y0 + 0.24); } } f.box(x - a, x + a, y1 + t, top, 0, d, c, MAT.TRIM, lod ? 'F' : 'FTB');
  } return f;
}
// A hood on the wall over a window: x0..x1, its foot at y, out metres deep
export function hood(f, x0, x1, y, out, c, high = 0.24) { return bands(f.h, [off(f, x1), off(f, x0)], [[c, [[0, y], [out * 0.45, y + high * 0.1], [out * 0.85, y + high * 0.45], [out, y + high * 0.55], [out, y + high * 0.85], [0, y + high]]]]), f; }

const both = P => [P, P.map(([a, b]) => [-a, b]).reverse()], LILY = [[[0, 1], [-0.1, 0.78], [-0.13, 0.6], [-0.07, 0.42], [-0.05, 0.28], [-0.09, 0.12], [0, 0], [0.09, 0.12], [0.05, 0.28], [0.07, 0.42], [0.13, 0.6], [0.1, 0.78]], ...both([[0.05, 0.3], [0.12, 0.3], [0.2, 0.44], [0.28, 0.54], [0.36, 0.52], [0.34, 0.42], [0.42, 0.46], [0.42, 0.58], [0.32, 0.66], [0.2, 0.62], [0.1, 0.46]]), ...both([[0.04, 0.26], [0.1, 0.14], [0.2, 0.08], [0.24, 0.14], [0.22, 0.2], [0.12, 0.24]]), [[-0.16, 0.26], [0.16, 0.26], [0.16, 0.34], [-0.16, 0.34]]];
// An iron lily that stands over a window: its foot at x, y, s metres high. Near by only.
export function lily(f, x, y, s, c) { if (!f.h.lod) f.paint(LILY.map(P => [c, P.map(([a, b]) => [x + a * s, y + b * s])]), { d: 0.05, big: 0, mat: MAT.TRIM }); return f; }

// A wall of silk flowers on a dark board; n: how many tufts on a square metre, hole: [x, y, radius] of a round place without any
export function bloom(f, x0, x1, y0, y1, { on = '1C1819', tones = ['8E2429', '701D23', 'A22F31'], mean = '4E2125', n = 150, size = 0.058, hole = null } = {}) {
  const h = f.h, { F, s0, s1 } = f.at(x0, x1), far = h.lod > 1; f.box(x0, x1, y0, y1, 0, 0.04, far ? mean : on, MAT.TRIM, h.lod ? 'F' : 'FLRT'); if (far) return f;
  const q = (i, j) => { const v = Math.sin((i + x0 * 7.7) * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); }, S = h.lod ? size * 2.2 : size, twig = 2, m = 2 / (twig + 0.5), N = Math.round((x1 - x0) * (y1 - y0) * (h.lod ? n / 5 : n)), C = tones.map(col);
  for (let i = 0; i < N; i++) {
    const s = s0 + S * 0.7 + (s1 - s0 - S * 1.4) * q(i, 1), y = h.y(y0) + S * 0.7 + (y1 - y0 - S * 1.4) * q(i, 2), a = q(i, 3) * 6.28319, l = S * (0.75 + 0.5 * q(i, 4)), u = Math.cos(a) * l, v = Math.sin(a) * l, tilt = (q(i, 5) - 0.5) * 0.7 * l, d = 0.05 + 0.04 * q(i, 6); if (hole && Math.hypot(s0 + x1 - s - hole[0], y - h.y(hole[1])) < hole[2] + l * 0.6) continue; const at = (p, e) => F.p(s + u * p - v * m * e, y + v * p + u * m * e, d + tilt * p);
    h.g.pen(MAT.LEAF, C[i % C.length], Math.floor(q(i, 7) * 256), twig); h.g.quad(at(-1, -1), at(-1, 1), at(1, 1), at(1, -1), F.out, [[0, -1, 0, 0], [0, 1, 0, 0], [twig + 0.5, 1, 0, 0], [twig + 0.5, -1, 0, 0]]);
  } return f;
}

// ---- openings whose head is a curve, and rows of small arches
// Curves for them, from the left side to the right: corners rounded with the radius r; a flat arch with a point, r: radius at its sides, lean: slope of its two long pieces in degrees; a pointed arch
const round = (x, y, r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; }), mirrored = (P, m) => [...P, ...P.map(([x, y]) => [2 * m - x, y]).reverse()];
export const rounded = (x0, x1, y1, r, n) => mirrored(round(x0 + r, y1 - r, r, 180, 90, n), (x0 + x1) / 2);
export const tudor = (x0, x1, y, r, lean, n) => { const m = (x0 + x1) / 2, P = round(x0 + r, y, r, 180, 90 + lean, n), [a, b] = P.at(-1); return mirrored(P, m).toSpliced(P.length, 0, [m, b + (m - a) * Math.tan(lean * Math.PI / 180)]); };
export const pointed = (x0, x1, y, y1, n) => { const a = (x1 - x0) / 2, H = y1 - y, R = (a * a + H * H) / 2 / a, P = round(x0 + R, y, R, 180, Math.atan2(H, a - R) * 180 / Math.PI, n); return [...P, ...P.slice(0, -1).map(([x, y]) => [x0 + x1 - x, y]).reverse()]; };
// An opening from y0 up to such a curve, with a recess behind it: deep metres, its sides and the underside of the curve in the colour c. From far away the wall stays closed.
export function headed(f, curve, y0, deep, c, { mat = MAT.TRIM, foot = true } = {}) {
  const h = f.h, x0 = curve[0][0], x1 = curve.at(-1)[0], y1 = Math.max(...curve.map(p => p[1])); if (h.lod > 1) return f;
  return f.add(x0, x1, { t: 'none', cut: true, y0, y1, seed: 1, after: (F, s0, s1, wall) => {
    const g = h.g, at = ([x, y], d) => F.p(s0 + x1 - x, h.y(y), d), uv = ([x, y]) => [s0 + x1 - x, h.y(y), 2, 2], pairs = curve.slice(1).map((b, i) => [curve[i], b]);
    h.pen(wall.mat ?? h.wallMat, wall.col ?? h.wallCol, h.sd); for (const [a, b] of pairs) { if (b[0] - a[0] < 1e-4 || y1 - Math.min(a[1], b[1]) < 1e-4) continue; const Q = [a, b, [b[0], y1], [a[0], y1]]; g.quad(...Q.map(p => at(p, 0.001)), F.out, Q.map(uv)); }
    h.pen(mat, c, 3); g.ao = 0.8; for (const [a, b] of pairs) { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); if (l > 1e-4) g.quad(at(a, 0), at(b, 0), at(b, -deep), at(a, -deep), [-F.t[0] * y / l, -x / l, -F.t[1] * y / l]); }
    for (const [p, k] of [[curve[0], -1], [curve.at(-1), 1]]) g.quad(at([p[0], y0], 0), at([p[0], y0], -deep), at(p, -deep), at(p, 0), [F.t[0] * k, 0, F.t[1] * k]); if (foot) g.quad(at([x0, y0], 0), at([x1, y0], 0), at([x1, y0], -deep), at([x0, y0], -deep), [0, 1, 0]); g.ao = 1;
  } });
}
// n small round arches side by side from x0 to x1: their upper edge at top, the arches begin at y, the posts between them end at foot. t: width of the posts, d0..d: how far it stands out
export function tracery(f, x0, x1, top, y, foot, n, { t = 0.06, d0 = 0, d = 0.05, c = f.h.trimCol, mat = MAT.TRIM } = {}) {
  const h = f.h, g = h.g, { F, s0 } = f.at(x0, x1), S = x => s0 + x1 - x, e = (x1 - x0) / n, r = (e - t) / 2, m = h.lod ? 4 : 8, at = ([x, v], z) => F.p(S(x), h.y(v), z); h.pen(mat, c, 3); if (h.lod > 1) { F.front(S(x1), S(x0), h.y(y), h.y(top), d); return f; }
  for (let i = 0; i <= n; i++) F.box(S(x0 + e * i + (i < n ? t / 2 : 0)), S(x0 + e * i - (i ? t / 2 : 0)), h.y(foot), h.y(top), d0, d, h.lod ? 'F' : 'FLRB');
  for (let i = 0; i < n; i++) { const P = round(x0 + e * (i + 0.5), y, r, 180, 0, m); for (let j = 0; j < m; j++) { const a = P[j], b = P[j + 1], v = b[0] - a[0], w = b[1] - a[1], l = Math.hypot(v, w); g.quad(at(a, d), at(b, d), at([b[0], top], d), at([a[0], top], d), F.out); if (!h.lod) g.quad(at(a, d0), at(b, d0), at(b, d), at(a, d), [-F.t[0] * w / l, -v / l, -F.t[1] * w / l]); } } return f;
}
// n hanging arches side by side: thin curved ribs on the wall that begin at y and rise by high, between them corbels of three steps. far: colour of the strip that stands for them from far away
export function pendants(f, x0, x1, y, high, n, { t = 0.07, d = 0.07, drop = 0.24, c = f.h.trimCol, far = c, mat = MAT.TRIM } = {}) {
  const h = f.h, g = h.g, { F, s0 } = f.at(x0, x1), S = x => s0 + x1 - x, e = (x1 - x0) / n, m = h.lod ? 3 : 6, at = ([x, v], z) => F.p(S(x), h.y(v), z); if (h.lod > 1) { h.pen(mat, far, 3); F.front(S(x1), S(x0), h.y(y - drop * 0.4), h.y(y + high), 0.012); return f; } h.pen(mat, c, 3);
  for (let i = 0; i < n; i++) { const P = [0, t].map(k => Array.from({ length: m + 1 }, (_, j) => { const q = Math.PI * (1 - j / m); return [x0 + e * (i + 0.5) + Math.cos(q) * (e / 2 - k), y + Math.sin(q) * (high - k)]; })); for (let j = 0; j < m; j++) { const [a, b] = [P[0][j], P[0][j + 1]], [p, q] = [P[1][j], P[1][j + 1]]; g.quad(at(p, d), at(q, d), at(b, d), at(a, d), F.out); if (h.lod) continue; for (const [u, v, k] of [[a, b, 1], [p, q, -1]]) { const x = v[0] - u[0], w = v[1] - u[1], l = Math.hypot(x, w); g.quad(at(u, 0), at(v, 0), at(v, d), at(u, d), [F.t[0] * w / l * k, x / l * k, F.t[1] * w / l * k]); } } }
  for (let i = 0; i <= n; i++) for (const [w, a, b] of h.lod ? [[1.5, 0, 1]] : [[2.3, 0.62, 1], [1.7, 0.3, 0.62], [1.1, 0, 0.3]]) F.box(S(x0 + e * i + (i < n ? t * w / 2 : 0)), S(x0 + e * i - (i ? t * w / 2 : 0)), h.y(y - drop + drop * a), h.y(y - drop + drop * b), 0, d + (w > 2 ? 0.02 : 0), h.lod ? 'F' : 'FLRTB'); return f;
}
