// What thirty years of hands, steam and pots leave on the things of the kitchen in the flat of the film: patches, smears that take the shine, places where the enamel has come off, sheet metal that is no longer quite flat.
import { M, byte } from '../looks.js';
import { rgb } from '../pen.js';

const { PI, sin, cos, min, max, abs, hypot, floor, imul } = Math, TAU = 2 * PI;
export const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, bell = v => Math.exp(-v * v);
// A lot drawn for a place that is counted in whole steps, 0 to 1: the same every time and everywhere
export const lot = (i, j = 0, s = 0) => { let h = imul(i, 374761393) + imul(j, 668265263) + imul(s, 1274126177) | 0; h = imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Soft patches, 0 to 1, about one step wide
export const patchy = (x, y, s = 0) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), c = v * v * (3 - 2 * v), p = lot(i, j, s), q = lot(i + 1, j, s), r = lot(i, j + 1, s), t = lot(i + 1, j + 1, s); return p + (q - p) * a + (r + (t - r) * a - p - (q - p) * a) * c; };
// Mixes a colour c (three numbers, changed in place) towards d by k
export const mix = (c, d, k) => { k = clamp(k); for (let i = 0; i < 3; i++) c[i] += (d[i] - c[i]) * k; return c; };
export const dark = (c, k) => { for (let i = 0; i < 3; i++) c[i] *= k; return c; };
export const tint = (...l) => l.map(c => rgb(c).slice(0, 3));

// Everything that draw() draws passes f on its way: f(x, y, z, C, S, id, nx, ny, nz) gets the place of every corner in the frame that holds now, its colour C and its four bytes S to change, its material and its normal (one long) in its own frame. So a thing that was built new gets the traces of use without being built a second time.
export function soiled(pen, f, draw) {
  const A = pen.M, put = Object.getPrototypeOf(pen).v, C = [0, 0, 0], S = [0, 0, 0, 0];
  pen.v = function (x, y, z, nx, ny, nz, u, w, a, b) {
    const B = this.M, c = this.c, s = this.s; let X = x, Y = y, Z = z; if (B !== A) { const p = B[0] * x + B[3] * y + B[6] * z + B[9] - A[9], q = B[1] * x + B[4] * y + B[7] * z + B[10] - A[10], r = B[2] * x + B[5] * y + B[8] * z + B[11] - A[11]; X = A[0] * p + A[1] * q + A[2] * r; Y = A[3] * p + A[4] * q + A[5] * r; Z = A[6] * p + A[7] * q + A[8] * r; }
    for (let i = 0; i < 3; i++) C[i] = c[i]; for (let i = 0; i < 4; i++) S[i] = s[i]; const l = hypot(nx, ny, nz) || 1; f(X, Y, Z, C, S, this.id, nx / l, ny / l, nz / l); S[1] = clamp(Math.round(S[1]), 0, 255); this.c = C; this.s = S; const i = put.call(this, x, y, z, nx, ny, nz, u, w, a, b); this.c = c; this.s = s; return i;
  };
  try { draw(); } finally { delete pen.v; }
}

// Cuts from 0 to l: at the given places and in between no wider apart than gap
export function cutsOf(l, gap, more = []) { const o = [0, ...more.filter(v => v > 0 && v < l), l].sort((a, b) => a - b), r = [0]; for (let i = 1; i < o.length; i++) { const a = r.at(-1), e = o[i] - a; if (e < 2e-4) { if (i === o.length - 1) r[r.length - 1] = l; continue; } const n = max(1, Math.ceil(e / gap - 1e-6)); for (let j = 1; j <= n; j++) r.push(a + e * j / n); } return r; }
// n cuts close together around a place
export const around = (at, half, n) => Array.from({ length: n + 1 }, (_, i) => at - half + 2 * half * i / n);

// A sheet of enamelled steel whose edges are bent back, seen from the front (z): a door, the side of a cupboard. It lies from (x0, y0) to (x1, y1) with its face at z1 and goes back to z0; r: how round its edges are. X, Y: cuts measured from its lower left corner. bump(x, y): by how much a place stands out (metres, in the same frame as x0, y0): its slope turns the normal, so what is mirrored bends there. sides: which of its edges are drawn
export function sheet(pen, x0, y0, x1, y1, z0, z1, r, { gap = 0.02, X = [], Y = [], bump = null, sides = 'LRUD' } = {}) {
  const bend = [0, 0.42, 0.73, 1].map(v => v * r), grid = (l, more) => cutsOf(l, gap, [...bend, ...bend.map(v => l - v), ...more.filter(v => v > r && v < l - r)]), gx = grid(x1 - x0, X).map(v => x0 + v), gy = grid(y1 - y0, Y).map(v => y0 + v), e = 5e-4, zs = [z1, ...[0.42, 0.73, 1].map(v => z1 - v * r), ...(z1 - r - z0 > 1e-4 ? [z0] : [])];
  const put = (x, y, z, face) => { // the nearest place of a box that is smaller by r all round, and from there r outwards
    const a = clamp(x, x0 + r, x1 - r), c = clamp(y, y0 + r, y1 - r), q = min(z, z1 - r); let u = x - a, v = y - c, w = z - q; const l = hypot(u, v, w) || 1; u /= l; v /= l; w /= l; let px = a + u * r, py = c + v * r, pz = q + w * r;
    if (bump && face) { const k = clamp(min(px - x0, x1 - px, py - y0, y1 - py) / r - 0.4) ; if (k > 0) { pz += bump(px, py) * k; u -= (bump(px + e, py) - bump(px - e, py)) / (2 * e) * k; v -= (bump(px, py + e) - bump(px, py - e)) / (2 * e) * k; } } return pen.v(px, py, pz, u, v, w, px, py); };
  const net = (n, m, at) => { const B = pen.n; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) at(i, j); for (let j = 0; j + 1 < m; j++) for (let i = 0; i + 1 < n; i++) { const q = B + j * n + i; pen.four(q, q + 1, q + n + 1, q + n); } };
  net(gx.length, gy.length, (i, j) => put(gx[i], gy[j], z1, true)); for (const [s, x] of [['L', x0], ['R', x1]]) if (sides.includes(s)) net(zs.length, gy.length, (i, j) => put(x, gy[j], zs[i], false)); for (const [s, y] of [['D', y0], ['U', y1]]) if (sides.includes(s)) net(gx.length, zs.length, (i, j) => put(gx[i], y, zs[j], false));
}

// Where enamel or glaze has come off down to what it was fired on. (x, y): its middle, z: the face it lies on, rx, ry: how large; cols: from the rim inwards, [colour, how large it is, how shiny]
export function chip(b, x, y, z, rx, ry, cols, a = 0) {
  const { pen, R } = b, n = 11, c = cos(a), s = sin(a), edge = Array.from({ length: n }, () => 0.68 + 0.5 * R()); cols.forEach(([col, k, g], j) => { pen.mat(M.PAINT, col, byte(R()), g); const up = z + 0.00016 * (j + 1), o = pen.v(x, y, up, 0, 0, 1), p = edge.map((q, i) => { const t = i / n * TAU, u = cos(t) * rx * q * k, v = sin(t) * ry * q * k; return pen.v(x + u * c - v * s, y + u * s + v * c, up, 0, 0, 1, u, v); }); for (let i = 0; i < n; i++) pen.tri(o, p[i], p[(i + 1) % n]); });
}
export const IRON = [['#cfc0a0', 1, 120], ['#86603f', 0.84, 40], ['#453a33', 0.56, 60]], CLAY = [['#cbb48f', 1, 20], ['#b79a72', 0.66, 10]]; // enamel on steel: its edge, a seam of rust, the black coat below; glaze on a tile: the clay

// A scratch or a scuff, thin and pointed at both ends, on a face that looks to the front: its middle, how long, half as thick, turned by a. up(x, y): how far the face stands out there
export function stroke(pen, x, y, l, t, a, col, g, up = () => 0) { pen.mat(M.CHINA, col, 5, g); const c = cos(a), s = sin(a), k = max(3, Math.ceil(l / 0.02)), B = pen.n; for (let i = 0; i <= k; i++) { const u = (i / k - 0.5) * l, e = t * (1 - (2 * i / k - 1) ** 2) + 4e-5, q = (i % 2 ? 0.3 : -0.3) * t; for (const v of [q - e, q + e]) { const X = x + u * c - v * s, Y = y + u * s + v * c; pen.v(X, Y, up(X, Y) + 0.00016, 0, 0, 1, X, Y); } } for (let i = 0; i < k; i++) pen.four(B + 2 * i, B + 2 * i + 2, B + 2 * i + 3, B + 2 * i + 1); }

// The fine net of cracks in an old glaze: a field (corners [x, y]) is split again and again, each crack at about a right angle to the edge it starts from. line(points) is called for every crack
export function crazed(field, size, R, line) {
  const area = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; s += a[0] * c[1] - a[1] * c[0]; } return abs(s) / 2; }, split = (P, deep) => {
    if (deep > 9 || area(P) < size * size * (0.5 + 1.3 * R())) return; let k = 0, l = 0; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length], q = hypot(c[0] - a[0], c[1] - a[1]); if (q > l) { l = q; k = i; } }
    const a = P[k], c = P[(k + 1) % P.length], t = 0.34 + 0.32 * R(), o = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], w = Math.atan2(c[0] - a[0], -(c[1] - a[1])) + (R() - 0.5) * 0.7, d = [cos(w), sin(w)]; let far = 1e9, hit = -1; for (let i = 0; i < P.length; i++) { if (i === k) continue; const e = P[i], f = P[(i + 1) % P.length], gx = f[0] - e[0], gy = f[1] - e[1], n = d[0] * gy - d[1] * gx; if (abs(n) < 1e-12) continue; const s = ((e[0] - o[0]) * gy - (e[1] - o[1]) * gx) / n, u = ((e[0] - o[0]) * d[1] - (e[1] - o[1]) * d[0]) / n; if (abs(s) < abs(far) && u >= 0 && u <= 1) { far = s; hit = i; } } if (hit < 0) return;
    const q = [o[0] + d[0] * far, o[1] + d[1] * far], g = (R() - 0.5) * 0.16 * abs(far), m = [(o[0] + q[0]) / 2 - d[1] * g, (o[1] + q[1]) / 2 + d[0] * g]; line([o, m, q]); const one = [o], two = [q]; for (let i = (k + 1) % P.length; ; i = (i + 1) % P.length) { one.push(P[i]); if (i === hit) break; } one.push(q, m); for (let i = (hit + 1) % P.length; ; i = (i + 1) % P.length) { two.push(P[i]); if (i === k) break; } two.push(o, m); split(one, deep + 1); split(two, deep + 1); };
  split(field, 0);
}
