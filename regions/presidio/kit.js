import * as THREE from 'three';
import { ccw, hex } from '../../src/world/assets/landmarks/mesh.js';
import { noise } from '../../src/world/assets/landmarks/kit.js';

// Tools for the Presidio's buildings: walls fine enough to take weather, arches with their rings, sloping roofs, hexagon railings. G is a Geo writer; f the building's frame() from parts.js.

// Puts the writer on the wall from A to B (own axes): x runs along it from A, +z out of it, heights as they are. Gives back its length.
export const onWall = (f, G, A, B) => { const x = B[0] - A[0], z = B[1] - A[1]; f(G, A[0], A[1], Math.atan2(-z, x)); return Math.hypot(x, z); };
// The point u along the wall from A to B and d behind its face.
export const along = (A, B, u, d = 0) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1]), x = (B[0] - A[0]) / l, z = (B[1] - A[1]) / l; return [A[0] + x * u + z * d, A[1] + z * u - x * d]; };
// Breaks from a to b, no further apart than about s, through all the given ones.
export const steps = (a, b, s, through = []) => { const K = [a, ...through.filter(t => t > a + 1e-3 && t < b - 1e-3).sort((p, q) => p - q), b], out = [a]; for (let i = 0; i + 1 < K.length; i++) { const w = K[i + 1] - K[i]; if (w < 1e-3) continue; const n = Math.max(1, Math.ceil(w / s - 0.1)); for (let j = 1; j <= n; j++) out.push(K[i] + w * j / n); } return out; };
// Flat wall in the plane z, facing +z, in cells small enough to take weather. The rectangles [x0, y0, x1, y1] stay open; xs, ys: further breaks.
export function field(G, x0, x1, y0, y1, z, holes = [], { sx = 1.5, sy = 1.2, xs = [], ys = [] } = {}) {
  const X = steps(x0, x1, sx, holes.flatMap(h => [h[0], h[2]]).concat(xs)), Y = steps(y0, y1, sy, holes.flatMap(h => [h[1], h[3]]).concat(ys)), n = X.length, id = new Int32Array(n * Y.length).fill(-1), at = (i, j) => { const k = j * n + i; return id[k] < 0 ? (id[k] = G.v(X[i], Y[j], z, 0, 0, 1, X[i], Y[j])) : id[k]; };
  for (let i = 0; i + 1 < n; i++) { const cx = (X[i] + X[i + 1]) / 2, H = holes.filter(h => cx > h[0] && cx < h[2]); for (let j = 0; j + 1 < Y.length; j++) { const cy = (Y[j] + Y[j + 1]) / 2; if (H.some(h => cy > h[1] && cy < h[3])) continue; const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); G.t(a, b, c); G.t(a, c, d); } }
}

// Ashlar in the plane z: courses about h high, stones w[0] to w[1] long, each in its own colour col(course, stone, height), thin joints over a dark ground. The rectangles in `holes` stay open.
export function ashlar(G, x0, x1, y0, y1, z, holes, col, { h = 0.42, w = [0.8, 1.35], gap = 0.0045, sty = 0, rough = 0.9, seed = 1, ao, base = 0x4b463c } = {}) {
  const cut = (a, b, c, d) => holes.reduce((R, q) => R.flatMap(r => { if (q[0] >= r[2] || q[2] <= r[0] || q[1] >= r[3] || q[3] <= r[1]) return [r]; const lo = Math.max(r[1], q[1]), hi = Math.min(r[3], q[3]); return [[r[0], r[1], r[2], lo], [r[0], hi, r[2], r[3]], [r[0], lo, q[0], hi], [q[2], lo, r[2], hi]].filter(t => t[2] - t[0] > 1e-3 && t[3] - t[1] > 1e-3); }), [[a, b, c, d]]), put = (r, z) => G.quad(r[0], r[1], z, r[2], r[1], z, r[2], r[3], z, r[0], r[3], z, r[0], r[1], r[2], r[3]), rnd = (i, j) => { const s = Math.sin(i * 12.9898 + j * 78.233 + seed * 37.719) * 43758.5453; return s - Math.floor(s); };
  G.use(base, { sty, rough, ao }); for (const r of cut(x0, y0, x1, y1)) put(r, z - 0.008); const n = Math.max(1, Math.round((y1 - y0) / h)), s = (y1 - y0) / n;
  for (let j = 0; j < n; j++) { let x = x0 - w[1] * rnd(j, 0.5), i = 0; while (x < x1) { const l = w[0] + (w[1] - w[0]) * rnd(j, i + 1), a = Math.max(x0, x + gap), b = Math.min(x1, x + l - gap); if (b - a > 0.02) { G.use(col(j, i, y0 + j * s), { sty, rough, ao, seed: Math.floor(rnd(i, j + 7) * 250) }); for (const r of cut(a, y0 + j * s + gap, b, y0 + (j + 1) * s - gap)) put(r, z); } x += l; i++; } }
}

// ---- arches: lines [[x, y], …] from the left spring over the crown to the right one ----
export const arch = (x, w, spring, rise, n = 10, oval = false) => { if (oval) return Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return [x + Math.cos(a) * w / 2, spring + Math.sin(a) * rise]; }); const R = (w * w / 4 + rise * rise) / (2 * rise), a = Math.asin(w / 2 / R), c = spring + rise - R; return Array.from({ length: n + 1 }, (_, i) => { const t = a * (2 * i / n - 1); return [x + R * Math.sin(t), c + R * Math.cos(t)]; }); };
// The same line moved out by t: the back of its ring of voussoirs.
export const outer = (H, t) => H.map((p, i) => { const a = H[Math.max(0, i - 1)], b = H[Math.min(H.length - 1, i + 1)], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [p[0] - y / l * t, p[1] + x / l * t]; });
// Ring of bricks or stones between two such lines in the plane z: u runs round it, v out of it; bond: the other way round, for courses of bricks that stand across the ring.
export function ring(G, H, Q, z, bond = false) { let u = 0; for (let i = 0; i + 1 < H.length; i++) { const [a, b] = H[i], [c, d] = H[i + 1], [e, f] = Q[i + 1], [g, h] = Q[i], l = Math.hypot((c + e - a - g) / 2, (d + f - b - h) / 2), t = Math.hypot(e - c, f - d); if (bond) G.quad8(a, b, z, c, d, z, e, f, z, g, h, z, 0, u, 0, u + l, t, u + l, t, u); else G.quad8(a, b, z, c, d, z, e, f, z, g, h, z, u, 0, u + l, 0, u + l, t, u, t); u += l; } }
// Steps by which a ring t thick is toothed into the courses of the wall, from the spring up: [foot, top, left edge, right edge], each about h high.
export function teeth(H, t, h = 0.3335) { const Q = outer(H, t), m = Q.length >> 1, s = H[0][1], n = Math.max(1, Math.round((Q[m][1] - s) / h)), k = (Q[m][1] - s) / n, c = H[0][0] + H.at(-1)[0]; return Array.from({ length: n }, (_, i) => { const y = s + (i + 0.5) * k; let j = 0; while (j < m - 1 && Q[j + 1][1] < y) j++; const [a, b] = Q[j], [d, e] = Q[j + 1], x = a + (d - a) * Math.max(0, Math.min(1, (y - b) / (e - b || 1))); return [s + i * k, s + (i + 1) * k, x, c - x]; }); }
// Ring between such a line and those steps, its courses standing across it.
export function toothed(G, H, S, z) {
  const O = [...S.flatMap(s => [[s[2], s[0]], [s[2], s[1]]]), ...S.slice().reverse().flatMap(s => [[s[3], s[1]], [s[3], s[0]]])], L = [0]; for (let i = 1; i < H.length; i++) L.push(L[i - 1] + Math.hypot(H[i][0] - H[i - 1][0], H[i][1] - H[i - 1][1]));
  const U = O.map(([x, y]) => { let best = [1e9, 0]; for (let i = 0; i + 1 < H.length; i++) { const [a, b] = H[i], [c, d] = H[i + 1], l = L[i + 1] - L[i], t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / (l * l))), q = Math.hypot(a + (c - a) * t - x, b + (d - b) * t - y); if (q < best[0]) best = [q, L[i] + l * t]; } return best; });
  const a = H.map(([x, y], i) => G.v(x, y, z, 0, 0, 1, 0, L[i])), b = O.map(([x, y], i) => G.v(x, y, z, 0, 0, 1, U[i][0], U[i][1])); let i = 0, j = 0; while (i + 1 < H.length || j + 1 < O.length) if (j + 1 >= O.length || (i + 1 < H.length && L[i + 1] <= U[j + 1][1])) { G.t(a[i], a[i + 1], b[j]); i++; } else { G.t(a[i], b[j + 1], b[j]); j++; }
}
// What is left of a rectangle above an arch line, up to `top`.
export function above(G, H, top, z) { for (let i = 0; i + 1 < H.length; i++) { const [a, b] = H[i], [c, d] = H[i + 1]; if (c - a > 1e-4) G.quad8(a, b, z, c, d, z, c, top, z, a, top, z, a, b, c, d, c, top, a, top); } }
// Underside of an arch line, from the plane z back by d; bricks run along it.
export function under(G, H, z, d) { let v = 0; for (let i = 0; i + 1 < H.length; i++) { const [a, b] = H[i], [c, e] = H[i + 1], l = Math.hypot(c - a, e - b); G.quad8(a, b, z - d, c, e, z - d, c, e, z, a, b, z, 0, v, 0, v + l, d, v + l, d, v); v += l; } }
// Upright faces of an opening from y0 to y1 between x0 and x1, d deep, with sill and lintel if wanted.
export function jambs(G, x0, x1, y0, y1, z, d, { sill = true, head = false } = {}) { G.quad(x0, y0, z, x0, y0, z - d, x0, y1, z - d, x0, y1, z, 0, y0, d, y1); G.quad(x1, y0, z - d, x1, y0, z, x1, y1, z, x1, y1, z - d, 0, y0, d, y1); if (sill) G.quad(x0, y0, z, x1, y0, z, x1, y0, z - d, x0, y0, z - d, x0, 0, x1, d); if (head) G.quad(x0, y1, z - d, x1, y1, z - d, x1, y1, z, x0, y1, z, x0, 0, x1, d); }

// ---- roofs and floors ----
// Polygon, level or sloping: h is its height, or a linear function of (x, z).
export function sheet(G, P, h, up = true) { P = ccw(P); const fn = typeof h === 'function' ? h : null, o = G.n; G.cap2(P, fn ? 0 : h, up); if (!fn) return; const [a, b] = P[0], q = fn(a, b), gx = fn(a + 1, b) - q, gz = fn(a, b + 1) - q, l = (up ? 1 : -1) / Math.hypot(gx, gz, 1), X = (-gx * G.c - gz * G.s) * l, Z = (gx * G.s - gz * G.c) * l, N = ((Math.round(X * 127) & 255) | ((Math.round(l * 127) & 255) << 8) | ((Math.round(Z * 127) & 255) << 16)) >>> 0; P.forEach(([x, z], i) => { G.P[(o + i) * 3 + 1] = G.oy + fn(x, z); G.N[o + i] = ((G.N[o + i] & 0xff000000) | N) >>> 0; }); }
// Upward sheet over an outline with holes in it; every corner is [x, z, height].
export function plate(G, P, holes = []) { const V = P => P.map(p => new THREE.Vector2(p[0], p[1])), A = [P, ...holes].flat(), o = G.n, [q, H] = [V(P), holes.map(V)], T = THREE.ShapeUtils.triangulateShape(q, H); for (const [x, z, y] of A) G.v(x, y, z, 0, 1, 0, x, z); for (const [a, b, c] of T) { const s = (A[b][0] - A[a][0]) * (A[c][1] - A[a][1]) - (A[b][1] - A[a][1]) * (A[c][0] - A[a][0]); s < 0 ? G.t(o + a, o + b, o + c) : G.t(o + a, o + c, o + b); } }
// Upright faces along a line of points seen from its left to its right, from y0 up to a height that may change from point to point.
export function skirt(G, P, y0, y1, closed = false) { const f = typeof y0 === 'function' ? y0 : () => y0, g = typeof y1 === 'function' ? y1 : () => y1; let u = 0; for (let i = 0; i + (closed ? 0 : 1) < P.length; i++) { const [a, b] = P[i], [c, d] = P[(i + 1) % P.length], l = Math.hypot(c - a, d - b); if (l < 1e-4) continue; const p = f(a, b), q = f(c, d), r = g(c, d), s = g(a, b); G.quad8(a, p, b, c, q, d, c, r, d, a, s, b, u, p, u + l, q, u + l, r, u, s); u += l; } }

// ---- weather ----
// Daylight that reaches one corner, 0 to 1 (the writer's `ao` is for whole parts).
export const veil = (G, i, ao) => { G.N[i] = ((G.N[i] & 0xffffff) | Math.round(127 * Math.max(0, Math.min(1, ao))) << 24) >>> 0; };
const styleOf = t => (t & 255) | ((t >>> 13) & 7) << 8; // number of a style out of a corner's tag (mesh.js, tag())
// Gives every corner from n0 on whose style is in `sty` a new colour: fn(x, y, z, k, nx, ny, nz, i) with the place in the building's own axes; k: brightness the part was given, against `base`; i: number of the corner. It answers [r, g, b].
export function stain(f, G, n0, sty, base, fn) {
  const [ox, , oz] = f.w(0, 0, 0), c = Math.cos(f.r), s = Math.sin(f.r), L = v => (v & 255) * 0.3 + ((v >> 8) & 255) * 0.6 + ((v >> 16) & 255) * 0.1, lb = L(hex(base)), S = new Set([sty].flat());
  for (let i = n0; i < G.n; i++) { if (!S.has(styleOf(G.S[i]))) continue; const X = G.P[i * 3] - ox, Z = G.P[i * 3 + 2] - oz, N = G.N[i], a = (N << 24 >> 24) / 127, b = (N << 8 >> 24) / 127, q = fn(X * c - Z * s, G.P[i * 3 + 1], X * s + Z * c, L(G.K[i]) / lb, a * c - b * s, (N << 16 >> 24) / 127, a * s + b * c, i), r = j => Math.max(0, Math.min(255, Math.round(q[j]))); G.K[i] = ((G.K[i] & 0xff000000) | (r(2) << 16) | (r(1) << 8) | r(0)) >>> 0; }
}
export const rgb = c => [(c >> 16) & 255, (c >> 8) & 255, c & 255], mix = (a, b, t) => { const u = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; };
// Noise in several sizes, about 0 to 1 with its middle at 0.5.
export const cloud = (x, y, z, f = 1) => noise(x * f, y * f, z * f) * 0.55 + noise(x * f * 2.7 + 9, y * f * 2.7, z * f * 2.7) * 0.3 + noise(x * f * 6.1, y * f * 6.1 + 4, z * f * 6.1) * 0.15;

// ---- railings ----
// Net of upright hexagons in the wall frame's plane z from x0 to x1, its foot at y (a height or a function of x): cells w wide, one row p above the other, `rows` of them; their upright sides s long and `up` wide (two bands side by side), the others t wide; flat. front, back: triangles for each side of a cell as seen from +z and from behind: 2 for a band, 1 for a tapering one that will do from ten metres on, 0 for none.
export function hexes(G, x0, x1, y, z, { w = 0.17, s = 0.088, p = 0.147, rows = 6, t = 0.0125, up = 0.021, front = 2, back = 0 } = {}) {
  const n = Math.max(1, Math.round((x1 - x0) / w)), W = (x1 - x0) / n, Y = typeof y === 'function' ? y : () => y;
  const face = (a, b, c, d, h, q, z, nz) => { const X = c - a, U = d - b, l = Math.hypot(X, U), k = (q === 1 ? 2 : 1) * nz, px = -U / l * h * k, py = X / l * h * k, o = G.v(a - px, b - py, z, 0, 0, nz, 0, 0); if (q === 1) { G.v(c, d, z, 0, 0, nz, l, h); G.v(a + px, b + py, z, 0, 0, nz, 0, 2 * h); G.t(o, o + 1, o + 2); return; } G.v(c - px, d - py, z, 0, 0, nz, l, 0); G.v(c + px, d + py, z, 0, 0, nz, l, 2 * h); G.v(a + px, b + py, z, 0, 0, nz, 0, 2 * h); G.t(o, o + 1, o + 2); G.t(o, o + 2, o + 3); };
  const bar = (a, b, c, d, h) => { if (front) face(a, b, c, d, h, front, z, 1); if (back) face(c, d, a, b, h, back, z - 0.004, -1); };
  // Row j: upright sides at whole cells (even rows) or half ones, then the roofs and floors that join it to the next.
  for (let j = 0; j < rows; j++) { const o = j % 2 ? 0.5 : 0, y0 = j * p; for (let i = 0; i <= n; i++) { const X = x0 + (i + o) * W; if (X > x1 + 1e-6) continue; const b = Y(X) + y0; if (i + o > 0 && i + o < n) bar(X, b, X, b + s, up / 2); if (j + 1 < rows) for (const k of [-0.5, 0.5]) { const Q = X + k * W; if (Q > x0 - 1e-6 && Q < x1 + 1e-6) bar(X, b + s, Q, Y(Q) + y0 + p, t / 2); } } }
}
// Upright bars between two rails, on a slope as well: y(x) is the lower rail's height.
export function bars(G, x0, x1, y, h, z, { gap = 0.14, t = 0.014 } = {}) { const n = Math.max(1, Math.round((x1 - x0) / gap)); for (let i = 1; i < n; i++) { const x = x0 + (x1 - x0) * i / n, b = typeof y === 'function' ? y(x) : y; G.quad(x - t / 2, b, z, x + t / 2, b, z, x + t / 2, b + h, z, x - t / 2, b + h, z); G.quad(x + t / 2, b, z - 0.004, x - t / 2, b, z - 0.004, x - t / 2, b + h, z - 0.004, x + t / 2, b + h, z - 0.004); } }
// Links of a chain hanging from a to b (both [x, y, z] in the writer's frame) with the sag `dip`: flat rings, every other one turned.
export function chain(G, a, b, dip, { link = 0.13, r = 0.012 } = {}) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(L * 1.02 / (link * 0.74))), P = i => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - dip * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }; for (let i = 0; i < n; i++) { const p = P(i), q = P(i + 1), k = 0.16, A = [p[0] - (q[0] - p[0]) * k, p[1] - (q[1] - p[1]) * k, p[2] - (q[2] - p[2]) * k], B = [q[0] + (q[0] - p[0]) * k, q[1] + (q[1] - p[1]) * k, q[2] + (q[2] - p[2]) * k], l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, u = i % 2 ? [0, link * 0.26, 0] : [-(q[2] - p[2]) / l * link * 0.26, 0, (q[0] - p[0]) / l * link * 0.26]; for (const e of [-1, 1]) G.tube(A[0] + u[0] * e, A[1] + u[1] * e, A[2] + u[2] * e, B[0] + u[0] * e, B[1] + u[1] * e, B[2] + u[2] * e, r, r, 4); } }
// Railing of such a net from A to B (own axes) along its foot at height y: flat rails, posts about every `gap` metres; net and iron are two writers, because the net is finer.
export function railing(f, net, iron, A, B, y, { h = 1, gap = 1.7, ends = true, front = 2, back = 0, w = 0.17, rows = 6, col = 0x232322, sty = 1, rough = 0.82, feet = false } = {}) {
  const l = onWall(f, iron, A, B), y0 = y + h - 0.86, n = Math.max(1, Math.round(l / gap)); iron.use(col, { sty, rough }); for (const [a, b] of [[y0 - 0.035, y0], [y + h - 0.03, y + h]]) iron.box(0, a, -0.022, l, b, 0.022, 'lr'); for (let i = ends ? 0 : 1; i <= n - (ends ? 0 : 1); i++) { const x = l * i / n; iron.box(x - 0.018, y - 0.02, -0.018, x + 0.018, y + h, 0.018, 'b'); if (feet && i < n) iron.box(x + l / n / 2 - 0.015, y - 0.02, -0.02, x + l / n / 2 + 0.015, y0 - 0.03, 0.02, 'bt'); }
  onWall(f, net, A, B); net.use(col, { sty, rough }); hexes(net, 0, l, y0, 0, { w, rows, front, back });
}

// ---- bricks near and far ----
// Close up a wall shows all its joints. From some 25 m on the shader stops staggering them, and the upright ones would run together into long stripes. So the bricks (style `near`) are put up in cubes of `cell` metres that show only close up; 6 mm behind them the same walls stay for good in the mean colour of bricks and mortar, with courses only (style `far`). `share`: how much of the wall is mortar (area of near's joints times their strength). Openings' reveals (cavity below 0.8) keep their bricks.
const LIN = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2), back = v => Math.max(0, Math.min(255, Math.round(255 * v ** (1 / 2.2))));
export function bricks(ctx, name, G, near, far, { cell = 6, feature = 0.0155, share = 0.18, opt = {} } = {}) {
  const wall = i => styleOf(G.S[i]) === near && (G.N[i] >>> 24) > 100, parts = new Map(), { I, P } = G, to = new Int32Array(G.n); for (let q = 0; q < G.m; q += 3) { const i = I[q]; if (!wall(i)) continue; const [a, b, c] = [0, 1, 2].map(j => Math.floor((P[i * 3 + j] + P[I[q + 1] * 3 + j] + P[I[q + 2] * 3 + j]) / 3 / cell)), k = `${a} ${b} ${c}`; if (!parts.has(k)) parts.set(k, []); parts.get(k).push(I[q], I[q + 1], I[q + 2]); }
  for (const T of parts.values()) { const B = ctx.geo(0, Math.ceil(T.length * 0.7) + 8); to.fill(-1); const at = i => { if (to[i] >= 0) return to[i]; if (B.n >= B.cap) B.grow(B.cap * 2); const k = B.n++; for (let j = 0; j < 3; j++) B.P[k * 3 + j] = P[i * 3 + j]; B.U[k * 2] = G.U[i * 2]; B.U[k * 2 + 1] = G.U[i * 2 + 1]; B.N[k] = G.N[i]; B.K[k] = G.K[i]; B.S[k] = G.S[i]; return (to[i] = k); }; for (let q = 0; q < T.length; q += 3) B.t(at(T[q]), at(T[q + 1]), at(T[q + 2])); ctx.put(name + ' bricks', B, { feature }); }
  const tag = (far & 255) | (far >> 8) << 13, sh = share, d = -0.006 / 127; for (let i = 0; i < G.n; i++) { if (!wall(i)) continue; const N = G.N[i], K = G.K[i], c = [LIN[K & 255], LIN[(K >> 8) & 255], LIN[(K >> 16) & 255]], m = 0.6 + (c[0] * 0.21 + c[1] * 0.72 + c[2] * 0.07) / 0.3, [r, g, b] = [0.42, 0.39, 0.34].map((v, j) => back((c[j] * (1 - sh) + v * m * sh) / 1.15)); P[i * 3] += (N << 24 >> 24) * d; P[i * 3 + 1] += (N << 16 >> 24) * d; P[i * 3 + 2] += (N << 8 >> 24) * d; G.K[i] = ((K & 0xff000000) | (b << 16) | (g << 8) | r) >>> 0; G.S[i] = ((G.S[i] & ~0xe0ff) | tag) >>> 0; }
  ctx.put(name, G, opt);
}
