// Small solids for everything that stands over and beside the roadways (gear.js, toll.js), and what they are made of. Pure, for the helper; signs.js paints them.
import { clamp, face, side, spot } from './shape.js';

// aTag of a face: what it is made of | how thick it is in decimetres (0: never fades) | a number | another. For signs the two numbers are the face (10 bits) and how it is lit (<< 2: 0 by cars, 1 from lamps below, 2 by itself, 3 not at all).
export const STUFF = { sign: 0, zinc: 1, sheet: 2, lens: 3, wood: 4, red: 5, dark: 6, nose: 7, board: 8, guard: 9, orange: 10, shell: 11, glass: 12, stone: 13, yellow: 14, white: 15, kerb: 16, mover: 17, amber: 18, inox: 19, boards: 20, shingle: 21, pane: 22 };
// A box on the plan of a frame: u along, l across.
export function brick(S, M, u0, u1, l0, l1, y0, y1, stuff, size, seed = 0, faces = 'fblrtu') {
  const V = (u, l, y) => { const [x, z] = spot(M, u, l); return [x, y, z]; }, F = (P, N, UV) => face(S, P, N, UV, stuff, size, seed, 0), h = y1 - y0;
  if (faces.includes('f')) F([V(u1, l0, y0), V(u1, l1, y0), V(u1, l1, y1), V(u1, l0, y1)], side(M, 1, 0), [[l0, 0], [l1, 0], [l1, h], [l0, h]]); if (faces.includes('b')) F([V(u0, l0, y0), V(u0, l1, y0), V(u0, l1, y1), V(u0, l0, y1)], side(M, -1, 0), [[l0, 0], [l1, 0], [l1, h], [l0, h]]);
  if (faces.includes('l')) F([V(u0, l0, y0), V(u1, l0, y0), V(u1, l0, y1), V(u0, l0, y1)], side(M, 0, -1), [[u0, 0], [u1, 0], [u1, h], [u0, h]]); if (faces.includes('r')) F([V(u0, l1, y0), V(u1, l1, y0), V(u1, l1, y1), V(u0, l1, y1)], side(M, 0, 1), [[u0, 0], [u1, 0], [u1, h], [u0, h]]);
  if (faces.includes('t')) F([V(u0, l0, y1), V(u1, l0, y1), V(u1, l1, y1), V(u0, l1, y1)], [0, 1, 0], [[u0, l0], [u1, l0], [u1, l1], [u0, l1]]); if (faces.includes('u')) F([V(u0, l0, y0), V(u1, l0, y0), V(u1, l1, y0), V(u0, l1, y0)], [0, -1, 0], [[u0, l0], [u1, l0], [u1, l1], [u0, l1]]);
}
// A slab whose heights differ at both ends across: a: [lower, upper] at l0, b: at l1.
export function slab(S, M, u0, u1, l0, l1, a, b, stuff, seed = 0, faces = 'fblrtu') {
  const V = (u, l, y) => { const [x, z] = spot(M, u, l); return [x, y, z]; }, F = (P, N, UV) => face(S, P, N, UV, stuff, 0, seed, 0), w = l1 - l0, n = (y0, y1, up) => { const m = Math.hypot(w, y1 - y0), q = side(M, 0, -(y1 - y0) / m * up); return [q[0], w / m * up, q[2]]; }, ha = a[1] - a[0], hb = b[1] - b[0];
  for (const [k, u, d] of [['f', u1, 1], ['b', u0, -1]]) if (faces.includes(k)) F([V(u, l0, a[0]), V(u, l1, b[0]), V(u, l1, b[1]), V(u, l0, a[1])], side(M, d, 0), [[l0, 0], [l1, 0], [l1, hb], [l0, ha]]); for (const [k, l, q, d, h] of [['l', l0, a, -1, ha], ['r', l1, b, 1, hb]]) if (faces.includes(k)) F([V(u0, l, q[0]), V(u1, l, q[0]), V(u1, l, q[1]), V(u0, l, q[1])], side(M, 0, d), [[u0, 0], [u1, 0], [u1, h], [u0, h]]);
  if (faces.includes('t')) F([V(u0, l0, a[1]), V(u1, l0, a[1]), V(u1, l1, b[1]), V(u0, l1, b[1])], n(a[1], b[1], 1), [[u0, l0], [u1, l0], [u1, l1], [u0, l1]]); if (faces.includes('u')) F([V(u0, l0, a[0]), V(u1, l0, a[0]), V(u1, l1, b[0]), V(u0, l1, b[0])], n(a[0], b[0], -1), [[u0, l0], [u1, l0], [u1, l1], [u0, l1]]);
}
// An upright block with round corners of radius r; its walls are measured around and upwards.
export function tower(S, M, u0, u1, l0, l1, y0, y1, r, stuff, seed = 0, { top = false, bottom = false, grow = 0, size = 0 } = {}) {
  const uc = (u0 + u1) / 2, lc = (l0 + l1) / 2, a = (u1 - u0) / 2, b = (l1 - l0) / 2, q = Math.min(r, a, b), P = []; for (const [cu, cl, t0] of [[a - q, b - q, 0], [-a + q, b - q, 0.5], [-a + q, -b + q, 1], [a - q, -b + q, 1.5]]) for (let i = 0; i <= 3; i++) { const t = (t0 + i / 6) * Math.PI; P.push([cu + Math.cos(t) * q, cl + Math.sin(t) * q]); }
  const V = ([u, l], y, g) => { const [x, z] = spot(M, uc + u + Math.sign(u) * g, lc + l + Math.sign(l) * g); return [x, y, z]; }; let w = 0; P.forEach((p, i) => { const e = P[(i + 1) % P.length], n = Math.hypot(e[0] - p[0], e[1] - p[1]); if (n < 1e-4) return; const N = side(M, (e[1] - p[1]) / n, -(e[0] - p[0]) / n); face(S, [V(p, y0, 0), V(e, y0, 0), V(e, y1, grow), V(p, y1, grow)], N, [[w, 0], [w + n, 0], [w + n, y1 - y0], [w, y1 - y0]], stuff, size, seed); w += n; });
  const flat = P.map(p => [uc + p[0], lc + p[1]]); if (top) face(S, P.map(p => V(p, y1, grow)), [0, 1, 0], flat, stuff, size, 0); if (bottom) face(S, P.map(p => V(p, y0, 0)), [0, -1, 0], flat, stuff, size, 0);
}
export const disc = (S, x, y, z, r, stuff, size, up = 1) => face(S, Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 6 * Math.PI) * r, y, z + Math.sin(i / 6 * Math.PI) * r]), [0, up, 0], Array.from({ length: 12 }, (_, i) => [Math.cos(i / 6 * Math.PI) * r, Math.sin(i / 6 * Math.PI) * r]), stuff, size);
// A tapered pole: rods of falling thickness.
export function pole(W, x, z, y0, y1, r0, r1, n = 5) { for (let i = 0; i < n; i++) W.seg(x, y0 + (y1 - y0) * i / n, z, x, y0 + (y1 - y0) * (i + 1) / n, z, r0 + (r1 - r0) * (i + 0.5) / n); }
// The face of a sign: its left lower corner u0, y0 on the plan of a frame whose second axis looks at the reader, `out` metres in front of it. how: see STUFF
export function plate(S, M, u0, y0, f, no, out, how, size) {
  const V = (u, l, y) => { const [x, z] = spot(M, u, l); return [x, y, z]; }, N = side(M, 0, 1), R = Math.min(f.w, f.h) < 1.3 && !f.shape ? 0.05 : 0; let P;
  if (f.shape === 1) P = [[f.w / 2, 0], [f.w, f.h / 2], [f.w / 2, f.h], [0, f.h / 2]]; else if (f.shape === 2) P = Array.from({ length: 32 }, (_, i) => [f.w / 2 * (1 + Math.cos(i / 16 * Math.PI)), f.h / 2 * (1 + Math.sin(i / 16 * Math.PI))]);
  else if (R) { P = []; for (const [cx, cy, a0] of [[f.w - R, R, -0.5], [f.w - R, f.h - R, 0], [R, f.h - R, 0.5], [R, R, 1]]) for (const k of [0, 1, 2]) { const a = (a0 + k * 0.25) * Math.PI; P.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } } else P = [[0, 0], [f.w, 0], [f.w, f.h], [0, f.h]];
  face(S, P.map(([u, y]) => V(u0 + u, out, y0 + y)), N, P, STUFF.sign, size, no & 255, no >> 8 | how << 2); return P;
}
// A profile carried along a line of points { x, y, z, nx, nz } (nx, nz: outwards): [[outward, up], …], each piece flat across, a kerb or a rail.
export function strip(S, L, profile, stuff, seed = 0, every = 24) {
  let run = 0; for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], n = Math.hypot(b.x - a.x, b.z - a.z); let w = 0; for (let k = 0; k + 1 < profile.length; k++) { const [o0, h0] = profile[k], [o1, h1] = profile[k + 1], m = Math.hypot(o1 - o0, h1 - h0) || 1e-6, V = (q, o, h) => [q.x + q.nx * o, q.y + h, q.z + q.nz * o], up = (o1 - o0) / m, out = -(h1 - h0) / m, N = [(a.nx + b.nx) / 2 * out, up, (a.nz + b.nz) / 2 * out]; face(S, [V(a, o0, h0), V(b, o0, h0), V(b, o1, h1), V(a, o1, h1)], N, [[run, w], [run + n, w], [run + n, w + m], [run, w + m]], stuff, 0, seed); w += m; } run += n; if (i % every === every - 1) S.piece(); } S.piece();
}
export { clamp, face, side, spot };
