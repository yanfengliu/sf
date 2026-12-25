// Sizes of the Peter Witt cars from Milan (1928), solved from nine photographs of 1807, 1811, 1814 and 1893, good to about 1 cm: metres, rail tops at y = 0, front towards -z, z = 0 between the trucks.
// The body is made of flat plates: two long sides, a tapered platform at each end, a nose of three facets. Front and rear differ only in their windows.
import { hypot, abs, dot, cross, sub, add, unit, wave, clamp, bend, floor, max } from './shape.js';
export const W = 1.17, ZA = 4.816, TRUCK = 3.64, BASE = 1.625, WHEEL = 0.33; // half width, corner between side and platform, truck centres, wheelbase, wheel radius
export const CORNER = [[0.815, -6.36], [0.795, 6.42]], NOSE = [[0.343, -6.68], [0.26, 6.64]]; // where platform and nose meet, where the nose bends: front, rear
export const Y = { hem: 0.722, plate: 0.770, low: 0.788, mid: 1.099, belt0: 1.572, belt1: 1.630, sill: 1.648, tr0: 2.372, tr1: 2.430, glass: 2.693, lip0: 2.702, lip1: 2.738, rim0: 2.903, rim1: 2.972, top: 3.23, floor: 0.742, sole: 0.738, well: 0.470, bump0: 0.633, bump1: 0.777 };

// A wall is an upright plane: P(a, y, d) is the point a along it, d in front of it. n looks outward; turn > 0 when a runs to the right for somebody who stands outside
export const wall = (x0, z0, x1, z1) => { const L = hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / L, 0, (z1 - z0) / L], c = t[2] * (x0 + x1) - t[0] * (z0 + z1), n = c > 0 ? [t[2], 0, -t[0]] : [-t[2], 0, t[0]]; return { L, t, n, turn: dot(cross(t, [0, 1, 0]), n), P: (a, y, d = 0) => [x0 + t[0] * a + n[0] * d, y, z0 + t[2] * a + n[2] * d] }; };
// Sides run with z itself; platforms from the body corner outwards; facets of the nose from the corner to the bend; its middle from right to left
export const SIDE = s => ({ ...wall(s * W, -1, s * W, 1), P: (z, y, d = 0) => [s * (W + d), y, z] }), PLAT = (s, e) => wall(s * W, e ? ZA : -ZA, s * CORNER[e][0], CORNER[e][1]), FACET = (s, e) => wall(s * CORNER[e][0], CORNER[e][1], s * NOSE[e][0], NOSE[e][1]), BOW = e => wall(NOSE[e][0], NOSE[e][1], -NOSE[e][0], NOSE[e][1]);

// Windows as [from, to] along their wall
const FIVE = Array.from({ length: 5 }, (_, i) => [1.037 + i * 0.741, 1.691 + i * 0.741]), BACK = FIVE.map(([a, b]) => [-b, -a]).reverse(), PAIR = [[-0.696, -0.057], [0.057, 0.696]];
export const PANES = { right: [BACK, FIVE], left: [BACK, PAIR, FIVE], plat: [[[0.175, 0.795], [0.885, 1.495]], [[0.189, 0.845], [0.931, 1.576]]] }; // sides in groups under one drip rail; left platform front, rear
export const DOOR = { a0: 0.105, a1: 1.519, half: 0.750, top: 2.700, sill: 0.800 }, DEEP = 0.067; // openings: on the platforms from a0 to a1, in the middle to either side of z = 0; the leaves lie so deep behind the plates
// Lower edge of the plates. On the right it dips to the step of the middle door and to the platforms, on the left only at the very ends
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); }, S = t => (t <= 0 ? 0 : t < 0.12 ? t * 2.2 : t < 0.8 ? 0.264 + (t - 0.12) * 0.97 : 0.9236 + 0.0764 * ease((t - 0.8) / 0.2));
export const hemRight = z => { const a = abs(z); return a < 1.09 ? Y.well : a < 1.75 ? Y.well + (Y.hem - Y.well) * (a - 1.09) / 0.66 : a < 4.24 ? Y.hem : Y.hem - 0.16 * S((a - 4.24) / 0.3); };
export const hemPlat = (a, L) => Y.hem - 0.16 * S((a - L + 0.18) / 0.17);
export const HEMS = [1.09, 1.75, 4.24, 4.276, 4.36, 4.44, 4.48, 4.51, 4.54]; // where that edge bends

// Which wall a rounded line around the car follows: plan points with outward normals, `out` further out than the plates. radii: at the body corner, the end corner, the bend of the nose
export function around(out, radii = [0.05, 0.05, 0.2], { n = 4, ends = [0, 1] } = {}) {
  const half = e => { const s = e ? 1 : -1, A = PLAT(1, e), B = FACET(1, e), C = BOW(e), meet = (P, Q) => { const p = P.P(0, 0, out), q = Q.P(0, 0, out), d = P.t[0] * Q.t[2] - P.t[2] * Q.t[0], k = ((q[0] - p[0]) * Q.t[2] - (q[2] - p[2]) * Q.t[0]) / d; return [p[0] + P.t[0] * k, 0, p[2] + P.t[2] * k]; }; void s; return [meet(SIDE(1), A), meet(A, B), meet(B, C)]; };
  const F = half(0), R = half(1), M = p => [-p[0], p[1], p[2]], loop = [...[...F].reverse(), ...R, ...[...R].reverse().map(M), ...F.map(M)], r = [...[...radii].reverse(), ...radii, ...[...radii].reverse(), ...radii]; void ends;
  const k = loop.length, o = []; for (let i = 0; i < k; i++) { const p = loop[(i + k - 1) % k], q = loop[(i + 1) % k], a = add([0, 0, 0], p, 0.5, loop[i], 0.5), b = add([0, 0, 0], q, 0.5, loop[i], 0.5), c = bend([a, loop[i], b], r[i], n); o.push(...c.slice(1, -1)); } return o; // closed, seen from above: front, right side, rear, left side
}
// Frames for run() along plan points: p at height y, n outward (longer where the line bends, so that strips keep their width), o upwards
export function rail(P, y, { loop = false } = {}) { const k = P.length; return P.map((p, i) => { const a = loop ? P[(i + k - 1) % k] : P[max(0, i - 1)], b = loop ? P[(i + 1) % k] : P[Math.min(k - 1, i + 1)], u = a === p ? null : unit(sub(p, a)), v = b === p ? null : unit(sub(b, p)), m = q => { const w = [q[2], 0, -q[0]]; return w; }, nu = u && m(u), nv = v && m(v), c = nu && nv ? unit(add(nu, nv, 1)) : nu ?? nv, g = nu && nv ? 1 / max(0.6, dot(c, nu)) : 1; let n = c.map(q => q * g); if (n[0] * p[0] + n[2] * p[2] < 0) n = n.map(q => -q); return { p: [p[0], y, p[2]], n, o: [0, 1, 0] }; }); }
export const straight = (w, A, y, d = 0) => A.map(a => ({ p: w.P(a, y, d), n: w.n, o: [0, 1, 0] }));

// Quad that always faces n
export const q4 = (m, a, b, c, d, n) => (dot(cross(sub(b, a), sub(d, a)), n) >= 0 ? m.quad(a, b, c, d, n) : m.quad(b, a, d, c, n));
// Flat sheet on a wall: columns A, rows H (heights or functions of a); cells whose middle `hole(a, y)` names stay open. dent: slight waves of the plate
export function board(m, w, A, H, { d = 0, hole = null, dent = 0, back = false } = {}) {
  const n = back ? w.n.map(v => -v) : w.n, at = (h, a) => (typeof h === 'function' ? h(a) : h), id = H.map(h => A.map((a, i) => { const y = at(h, a), k = dent ? wave(a * 2.1 + 7, y * 2.7) : 0, l = dent ? wave(a * 1.7 + 3, y * 2.3 + 9) : 0; return m.vert(w.P(a, y, d), dent ? unit(add([n[0], n[1] + dent * k, n[2]], w.t, dent * l)) : n, A.length > 1 ? i / (A.length - 1) : 0, 0); })), s = w.turn > 0 !== back;
  for (let j = 0; j < H.length - 1; j++) for (let i = 0; i < A.length - 1; i++) { if (hole) { const a = (A[i] + A[i + 1]) / 2; if (hole(a, (at(H[j], a) + at(H[j + 1], a)) / 2)) continue; } const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i + 1], e = id[j + 1][i]; if (s) { m.face(a, b, c); m.face(a, c, e); } else { m.face(a, c, b); m.face(a, e, c); } } return m;
}
// Frame around a rectangular opening [a0, a1, y0, y1]. sec: [[away from the opening, in front of the wall], …] from the glass to the plate; each side keeps its own normals
export function bezel(m, w, [a0, a1, y0, y1], sec, { d = 0, sides = 15 } = {}) {
  const P = (a, y, b) => w.P(a, y, d + b), T = w.t, B = T.map(v => -v);
  for (let i = 0; i < sec.length - 1; i++) { const [u, b] = sec[i], [v, c] = sec[i + 1], l = hypot(v - u, c - b) || 1, k = o => add([0, 0, 0], o, (b - c) / l, w.n, (v - u) / l);
    if (sides & 1) q4(m, P(a0 - u, y0 - u, b), P(a1 + u, y0 - u, b), P(a1 + v, y0 - v, c), P(a0 - v, y0 - v, c), k([0, -1, 0])); if (sides & 2) q4(m, P(a0 - u, y1 + u, b), P(a1 + u, y1 + u, b), P(a1 + v, y1 + v, c), P(a0 - v, y1 + v, c), k([0, 1, 0]));
    if (sides & 4) q4(m, P(a0 - u, y0 - u, b), P(a0 - u, y1 + u, b), P(a0 - v, y1 + v, c), P(a0 - v, y0 - v, c), k(B)); if (sides & 8) q4(m, P(a1 + u, y0 - u, b), P(a1 + u, y1 + u, b), P(a1 + v, y1 + v, c), P(a1 + v, y0 - v, c), k(T)); } return m;
}
// A bar lying on a wall: front, two long sides and, with `ends`, two short ones
export function bar(m, w, a0, a1, y0, y1, d0, d1, { ends = true } = {}) { const P = w.P, n = w.n, t = w.t; q4(m, P(a0, y0, d1), P(a1, y0, d1), P(a1, y1, d1), P(a0, y1, d1), n); q4(m, P(a0, y1, d0), P(a1, y1, d0), P(a1, y1, d1), P(a0, y1, d1), [0, 1, 0]); q4(m, P(a0, y0, d0), P(a1, y0, d0), P(a1, y0, d1), P(a0, y0, d1), [0, -1, 0]); if (ends) { q4(m, P(a0, y0, d0), P(a0, y1, d0), P(a0, y1, d1), P(a0, y0, d1), t.map(v => -v)); q4(m, P(a1, y0, d0), P(a1, y1, d0), P(a1, y1, d1), P(a1, y0, d1), t); } return m; }
export const steps = (a, b, l) => { const n = max(1, Math.ceil(abs(b - a) / l - 1e-6)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
export const cuts = (...L) => { const o = [...new Set(L.flat().map(v => Math.round(v * 1e4) / 1e4))].sort((a, b) => a - b); return o; };
// Rivet heads in a row: every `pitch` from a to b, both ends kept
export const row = (a, b, pitch) => { const n = max(1, Math.round(abs(b - a) / pitch)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
void floor;
