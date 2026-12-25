// Tools for things made of thin tubes: tubes whose cross-section changes along the way, plates seen from both sides, mudguards, toothed rings, chains.
import { Buf, box, circle, clamp, face, mixd, outline, sheet, smooth, spin, tube } from '../bus/mesh.js';
import { bend } from '../bus/gear.js';
import { loop, pad, shift, turnedAt, wallX } from '../work/tools.js';
export { Buf, bend, box, circle, clamp, face, loop, mixd, outline, pad, sheet, shift, smooth, spin, tube, turnedAt, wallX };

const { cos, sin, PI, hypot, abs, sign } = Math;
// Tube through stations [x, y, z, half width along x, half height, squareness (2 round, 4 nearly a box)], shaded round. n: points around.
export function pipe(b, S, n, { caps = true } = {}) {
  const m = S.length, F = S.map((s, i) => { const p = S[Math.max(0, i - 1)], q = S[Math.min(m - 1, i + 1)], t = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = hypot(...t); for (let k = 0; k < 3; k++) t[k] /= l; const k = hypot(1 - t[0] * t[0], t[0] * t[1], t[0] * t[2]), r = [(1 - t[0] * t[0]) / k, -t[0] * t[1] / k, -t[0] * t[2] / k]; return { t, r, u: [t[1] * r[2] - t[2] * r[1], t[2] * r[0] - t[0] * r[2], t[0] * r[1] - t[1] * r[0]] }; });
  const at = (i, j) => { const s = S[j], { r, u } = F[j], a = i / n * 2 * PI, e = 2 / (s[5] ?? 2), c = cos(a), d = sin(a), x = sign(c) * abs(c) ** e * s[3], y = sign(d) * abs(d) ** e * (s[4] ?? s[3]); return [s[0] + r[0] * x + u[0] * y, s[1] + r[1] * x + u[1] * y, s[2] + r[2] * x + u[2] * y]; };
  sheet(b, n, m, at, { wrapU: true }); if (caps) for (const [j, g] of [[0, -1], [m - 1, 1]]) { const t = F[j].t, id = []; for (let i = 0; i < n; i++) { const p = at(i, j); id.push(b.v(p[0], p[1], p[2], t[0] * g, t[1] * g, t[2] * g)); } for (let i = 1; i < n - 1; i++) face(b, id[0], id[i], id[i + 1]); }
}
// Thin rod through points; round however few sides it has.
export const rod = (b, m, P, r, n = 4, o = {}) => { b.use(m); tube(b, P, r, n, null, o); };
// Plate of thickness t in a plane x = const; C: corners [z, y, radius] counter-clockwise.
export function plate(b, C, x, t, m, { seg = 2, r = 0.0015 } = {}) { const e = Math.min(r, t / 2.2); pad(b, wallX(1, x), C, t / 2, m, { seg, r: e }); pad(b, wallX(-1, -x), C, t / 2, m, { seg, r: e }); }
// Mudguard round the axle [y, z]: section [[x, height above r]…], angles from the top towards the back, n pieces.
export function guard(b, y, z, r, sec, a0, a1, n) { sheet(b, sec.length, n + 1, (i, j) => { const a = mixd(a0, a1, j / n), q = r + sec[i][1]; return [sec[i][0], y + q * cos(a), z + q * sin(a)]; }, { flip: true }); }
// Point at the radius r and the angle a (from the top towards the back) round an axle.
export const round = (y, z, r, a, x = 0) => [x, y + r * cos(a), z + r * sin(a)];
// Toothed ring at x, thickness t, from the radius r0 out to the pitch circle r.
export function cog(b, x, t, r0, r, teeth, m, { h = 0.0042, back = true, k = 4, y = 0, z = 0, root = 128 } = {}) {
  const P = [], n = teeth * k; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, q = k === 4 ? r + [h, h, -h * 0.9, -h * 0.9][i % 4] : r + (i % 2 ? -h * 0.6 : h); P.push([y + sin(a) * q, z + cos(a) * q, y + sin(a) * r0, z + cos(a) * r0]); } b.use(m);
  for (const g of back ? [1, -1] : [1]) { const id = P.map(p => { b.use(m); const o = b.v(x + g * t / 2, p[0], p[1], g, 0, 0); b.use(m, root); return [o, b.v(x + g * t / 2, p[2], p[3], g, 0, 0)]; }); b.use(m); for (let i = 0; i < n; i++) { const p = id[i], q = id[(i + 1) % n]; face(b, p[0], q[0], q[1]); face(b, p[0], q[1], p[1]); } }
  if (t > 0.001) for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], u = q[1] - p[1], v = p[0] - q[0], l = hypot(u, v), o = u * (p[0] - y) + v * (p[1] - z) < 0 ? -1 / l : 1 / l, id = [[x - t / 2, p], [x + t / 2, p], [x + t / 2, q], [x - t / 2, q]].map(([X, w]) => b.v(X, w[0], w[1], 0, u * o, v * o)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); }
}
// Chain along [z, y] points at x: plates of 12.7 mm, light and dark in turn, seen from outside, from above and from below.
export function chain(b, x, P, m, dark, { w = 0.0062, h = 0.0085, pitch = 0.0127 } = {}) {
  let L = 0; const D = [0]; for (let i = 1; i < P.length; i++) D.push(L += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const n = Math.round(L / pitch), at = d => { let i = 1; while (i < P.length - 1 && D[i] < d) i++; const t = clamp((d - D[i - 1]) / (D[i] - D[i - 1])), a = P[i - 1], c = P[i], l = D[i] - D[i - 1]; return [mixd(a[0], c[0], t), mixd(a[1], c[1], t), (c[0] - a[0]) / l, (c[1] - a[1]) / l, mixd(a[2] ?? 0, c[2] ?? 0, t)]; };
  for (let i = 0; i < n; i++) { const o = i % 2, p = at((i + 0.02) * L / n), q = at((i + 0.98) * L / n), k = o ? 1 : 0.86, g = h / 2 * k, e = w / 2 * k; b.use(o ? m : dark); const c = [[p, 1], [q, 1], [q, -1], [p, -1]].map(([s, u]) => [s[4], s[1] + s[2] * g * u, s[0] - s[3] * g * u, s]); const put = (list, N) => { const id = list.map(v => b.v(v[0], v[1], v[2], N[0], N[1], N[2])); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); }, side = (v, u) => [x + v[0] + u * e, v[1], v[2]];
    put(c.map(v => side(v, 1)), [1, 0, 0]); put([side(c[0], 1), side(c[1], 1), side(c[1], -1), side(c[0], -1)], [0, p[2], -p[3]]); put([side(c[2], 1), side(c[3], 1), side(c[3], -1), side(c[2], -1)], [0, -p[2], p[3]]); }
}
