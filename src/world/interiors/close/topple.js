// A tower of wooden toy bricks that has been built too high, and somebody has touched it in passing: where every brick is at any moment. The fall is worked out once, as bodies that push, rub and spring off each other (fall()), and afterwards only looked up (Heap). The same second always shows the same fall: nothing is left to chance, and only sums, products and roots are used, which every computer works out alike.
// Metres and seconds; x to the right, y up, z to the front, the foot of the tower is the origin. It falls to the right. No three.js: runs in a worker and in Node.
import { Shape } from './shape.js';

const C = 0.0225, L = 0.045, T = 0.0112, P = 0.0675; // half the edge of a cube, half a long brick, half the thickness of a plank, half its length
export const COLOURS = ['#b5382b', '#2c5a92', '#dba52c', '#47804f', '#dcbd8e', '#cb7634']; // beech, stained; the fifth is bare wood
// [half width, half height, half depth, middle x, y, z, colour, how far it is turned (tangent)], in the order in which a child puts them there: the tower from the ground up, then what is left over and lies about on the floor
export const BRICKS = (() => {
  const out = []; let y = 0; const post = (h, x, z, c, tw = 0) => out.push([C, h, C, x, y + h, z, c, tw]), plank = (along, off, c, tw = 0) => out.push(along ? [P, T, C, 0, y + T, off, c, tw] : [C, T, P, off, y + T, 0, c, tw]);
  post(L, -0.044, -0.030, 1, 0.03); post(L, 0.044, -0.031, 0, -0.04); post(L, -0.043, 0.031, 2, -0.02); post(L, 0.045, 0.030, 5, 0.05); y += 2 * L; plank(true, -0.030, 4, 0.02); plank(true, 0.030, 4, -0.02); y += 2 * T;
  post(L, -0.030, -0.036, 5, 0.06); post(L, 0.032, -0.037, 2, 0.02); post(L, -0.029, 0.037, 0, -0.05); post(L, 0.031, 0.036, 1, 0.03); y += 2 * L; plank(false, -0.030, 4, 0.03); plank(false, 0.030, 3, 0.01); y += 2 * T;
  post(L, -0.040, 0.004, 3, 0.05); post(L, 0.040, -0.004, 0, -0.06); y += 2 * L; plank(true, 0, 2, 0.04); y += 2 * T;
  post(C, -0.034, 0.001, 4, 0.08); post(C, 0.036, 0, 1, -0.05); y += 2 * C; plank(true, 0.003, 0, -0.06); y += 2 * T; post(L, 0.004, 0.002, 5, 0.1); y += 2 * L; post(C, 0.006, 0.001, 3, 0.35);
  for (const [a, b, c, x, z, col, tw] of [[P, T, C, -0.235, 0.105, 1, 0.35], [C, C, C, -0.195, -0.120, 2, 0.2], [L, C, C, 0.105, 0.265, 3, -0.45], [C, C, C, 0.390, -0.215, 0, 0.12], [P, T, C, 0.520, 0.225, 5, -0.7]]) out.push([a, b, c, x, b, z, col, tw]); return out;
})();
export const HIGH = Math.max(...BRICKS.map(b => b[4] + b[1])), RATE = 240, LONG = 2.6; // moments a second that are kept, and for how long: then everything lies still
const TOUCH = 0.12, HARD = 45, WHERE = 0.27, WIDE = 0.10, LEAN = 3, ASIDE = 0.18; // it is knocked for that long, hardest at that height (m/s²), less and less up to WIDE above and below it; LEAN: how hard all above is pushed along with it; ASIDE: how much of it goes to the front
const G = 9.81, RHO = 640, STEP = 1 / 720, ROUNDS = 9, NEAR = 0.0003, REST = 0.30, RUB = 0.34, FLOOR_RUB = 0.48;

// All bricks in one mesh, each in its own frame: a box whose edges and corners are round. aK: number of the brick, its colour, the axis along which the wood has grown
export function brickShape() {
  const S = new Shape(1), R = 0.0018, A = [-1, -2 / 3, -1 / 3, 0].map(t => Math.tan(t * Math.PI / 4));
  BRICKS.forEach(([a, b, c, , , , col], i) => { const h = [a, b, c], long = h.indexOf(Math.max(...h)); S.as(i, col, a === b && b === c ? 1 : long); for (let k = 0; k < 3; k++) for (const s of [1, -1]) { const u = (k + 1) % 3, v = (k + 2) % 3, row = [...A.map(t => [-1, t]), ...A.map(t => [1, -t]).reverse()], B = S.n; for (const [gv, tv] of row) for (const [gu, tu] of row) { const n = [0, 0, 0]; n[k] = s; n[u] = tu; n[v] = tv; const l = Math.hypot(...n), p = [0, 0, 0]; p[k] = s * (h[k] - R) + n[k] / l * R; p[u] = gu * (h[u] - R) + n[u] / l * R; p[v] = gv * (h[v] - R) + n[v] / l * R; S.v(p, n); } for (let j = 0; j < 7; j++) for (let g = 0; g < 7; g++) { const q = B + j * 8 + g; S.tri(q, q + 1, q + 9); S.tri(q, q + 9, q + 8); } } });
  return S.done();
}

// ---- bodies: place p, turn q, speed v, spin w, half sizes h, one over the mass im, one over the moments of inertia i, the turn as a matrix R (column k: axis k of the brick in the room), J: one over the inertia in the room
const F = n => new Float64Array(n), { abs, sqrt, max, min } = Math;
function turned(B) { const { R, J, i } = B, [x, y, z, w] = B.q; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - z * w); R[2] = 2 * (x * z + y * w); R[3] = 2 * (x * y + z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - x * w); R[6] = 2 * (x * z - y * w); R[7] = 2 * (y * z + x * w); R[8] = 1 - 2 * (x * x + y * y); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) J[r * 3 + c] = R[r * 3] * i[0] * R[c * 3] + R[r * 3 + 1] * i[1] * R[c * 3 + 1] + R[r * 3 + 2] * i[2] * R[c * 3 + 2]; }
function body([a, b, c, x, y, z, , t]) { const m = 8 * a * b * c * RHO, s = t / 2, q = 1 / sqrt(1 + s * s), B = { h: F(3), p: F(3), q: F(4), v: F(3), w: F(3), im: 1 / m, i: [3 / (m * (b * b + c * c)), 3 / (m * (a * a + c * c)), 3 / (m * (a * a + b * b))], R: F(9), J: F(9), far: sqrt(a * a + b * b + c * c) }; B.h.set([a, b, c]); B.p.set([x, y, z]); B.q.set([0, s * q, 0, q]); turned(B); return B; }
const FLOOR = { im: 0, J: F(9), v: F(3), w: F(3), p: F(3) };
// The places where bricks touch, used again in every step. d: for the direction in which they are pushed apart and two along the surface: the direction, how it turns either brick (before and after the inertia), how much a push does, the push so far
// key: which pair (times 16) and which of its places; what was needed there to hold a brick in the last step is where the next one begins, or a tower of ten would sink and creep
let used = 0, key = 0; const spots = [], spot = (A, B, nx, ny, nz, px, py, pz, deep, rub) => { const c = spots[used] ??= { d: F(51) }; used++; c.key = key++; c.A = A; c.B = B; c.deep = deep; c.rub = rub; c.d[0] = nx; c.d[1] = ny; c.d[2] = nz; c.x = px; c.y = py; c.z = pz; };
const C9 = F(9), A9 = F(9), tt = F(3), qa = F(48), qb = F(48);
// Where two bricks touch: along which direction they overlap least, then the corners of the one face cut off by the edges of the other, or the crossing of two edges. The direction points from A to B
function touch(A, B) {
  const { R: a, h } = A, { R: b, h: g } = B, dx = B.p[0] - A.p[0], dy = B.p[1] - A.p[1], dz = B.p[2] - A.p[2]; for (let i = 0; i < 3; i++) { tt[i] = dx * a[i] + dy * a[i + 3] + dz * a[i + 6]; for (let j = 0; j < 3; j++) { const v = a[i] * b[j] + a[i + 3] * b[j + 3] + a[i + 6] * b[j + 6]; C9[i * 3 + j] = v; A9[i * 3 + j] = abs(v); } }
  let best = 1e9, kind = 0, k = 0, m = 0, sign = 1;
  for (let i = 0; i < 3; i++) { const e = h[i] + g[0] * A9[i * 3] + g[1] * A9[i * 3 + 1] + g[2] * A9[i * 3 + 2] - abs(tt[i]); if (e < -NEAR) return; if (e < best - 1e-6) { best = e; kind = 1; k = i; sign = tt[i] < 0 ? -1 : 1; } }
  for (let j = 0; j < 3; j++) { const t = tt[0] * C9[j] + tt[1] * C9[3 + j] + tt[2] * C9[6 + j], e = g[j] + h[0] * A9[j] + h[1] * A9[3 + j] + h[2] * A9[6 + j] - abs(t); if (e < -NEAR) return; if (e < best - 1e-6) { best = e; kind = 2; k = j; sign = t < 0 ? -1 : 1; } }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const l = 1 - C9[i * 3 + j] * C9[i * 3 + j]; if (l < 1e-6) continue; const i1 = (i + 1) % 3, i2 = (i + 2) % 3, j1 = (j + 1) % 3, j2 = (j + 2) % 3, t = tt[i2] * C9[i1 * 3 + j] - tt[i1] * C9[i2 * 3 + j], e = h[i1] * A9[i2 * 3 + j] + h[i2] * A9[i1 * 3 + j] + g[j1] * A9[i * 3 + j2] + g[j2] * A9[i * 3 + j1] - abs(t); if (e < -NEAR) return; if (e / sqrt(l) * 1.04 + 1e-4 < best) { best = e / sqrt(l); kind = 3; k = i; m = j; sign = t < 0 ? -1 : 1; } }
  if (kind === 3) { // edge on edge: the nearest points of both
    let nx = a[k + 3] * b[m + 6] - a[k + 6] * b[m + 3], ny = a[k + 6] * b[m] - a[k] * b[m + 6], nz = a[k] * b[m + 3] - a[k + 3] * b[m]; const l = 1 / sqrt(nx * nx + ny * ny + nz * nz), s0 = nx * dx + ny * dy + nz * dz < 0 ? -l : l; nx *= s0; ny *= s0; nz *= s0; let ax = A.p[0], ay = A.p[1], az = A.p[2], bx = B.p[0], by = B.p[1], bz = B.p[2];
    for (let i = 0; i < 3; i++) { if (i !== k) { const s = a[i] * nx + a[i + 3] * ny + a[i + 6] * nz > 0 ? h[i] : -h[i]; ax += s * a[i]; ay += s * a[i + 3]; az += s * a[i + 6]; } if (i !== m) { const s = b[i] * nx + b[i + 3] * ny + b[i + 6] * nz > 0 ? -g[i] : g[i]; bx += s * b[i]; by += s * b[i + 3]; bz += s * b[i + 6]; } }
    const uv = C9[k * 3 + m], wx = ax - bx, wy = ay - by, wz = az - bz, u = a[k] * wx + a[k + 3] * wy + a[k + 6] * wz, v = b[m] * wx + b[m + 3] * wy + b[m + 6] * wz, e = 1 - uv * uv, s = (uv * v - u) / e, t = (v - uv * u) / e; spot(A, B, nx, ny, nz, (ax + a[k] * s + bx + b[m] * t) / 2, (ay + a[k + 3] * s + by + b[m + 3] * t) / 2, (az + a[k + 6] * s + bz + b[m + 6] * t) / 2, best, RUB); return;
  }
  const X = kind === 1 ? A : B, Y = kind === 1 ? B : A, x = X.R, y = Y.R, so = kind === 1 ? sign : -sign, Nx = so * x[k], Ny = so * x[k + 3], Nz = so * x[k + 6]; let f = 0, fs = 1, low = 1e9; for (let i = 0; i < 3; i++) { const v = y[i] * Nx + y[i + 3] * Ny + y[i + 6] * Nz; if (-abs(v) < low) { low = -abs(v); f = i; fs = v > 0 ? -1 : 1; } }
  const f1 = (f + 1) % 3, f2 = (f + 2) % 3; let P = qa, Q = qb, n = 4; for (let i = 0; i < 4; i++) { const s = (i === 0 || i === 3 ? 1 : -1) * Y.h[f1], t = (i < 2 ? 1 : -1) * Y.h[f2], o = fs * Y.h[f]; for (let c = 0; c < 3; c++) P[i * 3 + c] = Y.p[c] + o * y[f + c * 3] + s * y[f1 + c * 3] + t * y[f2 + c * 3]; }
  for (let w = 0; w < 4; w++) { const i = (k + 1 + (w >> 1)) % 3, s = w & 1 ? -1 : 1, ux = s * x[i], uy = s * x[i + 3], uz = s * x[i + 6], lim = X.p[0] * ux + X.p[1] * uy + X.p[2] * uz + X.h[i]; let o = 0; for (let j = 0; j < n; j++) { const a0 = j * 3, b0 = (j + 1) % n * 3, e1 = P[a0] * ux + P[a0 + 1] * uy + P[a0 + 2] * uz - lim, e2 = P[b0] * ux + P[b0 + 1] * uy + P[b0 + 2] * uz - lim; if (e1 <= 0) { Q[o * 3] = P[a0]; Q[o * 3 + 1] = P[a0 + 1]; Q[o * 3 + 2] = P[a0 + 2]; o++; } if (e1 < 0 && e2 > 0 || e1 > 0 && e2 < 0) { const t = e1 / (e1 - e2); for (let c = 0; c < 3; c++) Q[o * 3 + c] = P[a0 + c] + (P[b0 + c] - P[a0 + c]) * t; o++; } } [P, Q] = [Q, P]; n = o; if (!n) return; }
  const top = X.p[0] * Nx + X.p[1] * Ny + X.p[2] * Nz + X.h[k], z = kind === 1 ? 1 : -1; for (let i = 0; i < n; i++) { const deep = top - (P[i * 3] * Nx + P[i * 3 + 1] * Ny + P[i * 3 + 2] * Nz); if (deep > -NEAR) spot(A, B, z * Nx, z * Ny, z * Nz, P[i * 3], P[i * 3 + 1], P[i * 3 + 2], deep, RUB); }
}
function ground(B) { if (B.p[1] > B.far + NEAR) return; const { R, h, p } = B; for (let i = 0; i < 8; i++) { const a = i & 1 ? h[0] : -h[0], b = i & 2 ? h[1] : -h[1], c = i & 4 ? h[2] : -h[2], y = p[1] + a * R[3] + b * R[4] + c * R[5]; if (y < NEAR) spot(FLOOR, B, 0, 1, 0, p[0] + a * R[0] + b * R[1] + c * R[2], y, p[2] + a * R[6] + b * R[7] + c * R[8], -y, FLOOR_RUB); } }
// d + o: direction 0-2, turning A 3-5, turning B 6-8, the same after the inertia 9-11 and 12-14, what a push does 15, the push so far 16
const speed = (A, B, d, o) => (B.v[0] - A.v[0]) * d[o] + (B.v[1] - A.v[1]) * d[o + 1] + (B.v[2] - A.v[2]) * d[o + 2] + B.w[0] * d[o + 6] + B.w[1] * d[o + 7] + B.w[2] * d[o + 8] - A.w[0] * d[o + 3] - A.w[1] * d[o + 4] - A.w[2] * d[o + 5];
const push = (A, B, d, o, j) => { const a = j * A.im, b = j * B.im; for (let i = 0; i < 3; i++) { A.v[i] -= a * d[o + i]; B.v[i] += b * d[o + i]; A.w[i] -= j * d[o + 9 + i]; B.w[i] += j * d[o + 12 + i]; } };
function ready(c) {
  const { A, B, d } = c, ra = [c.x - A.p[0], c.y - A.p[1], c.z - A.p[2]], rb = [c.x - B.p[0], c.y - B.p[1], c.z - B.p[2]], x = d[0], y = d[1], z = d[2]; let a = 0, b = 0, e = 0; if (abs(y) > 0.7) { b = z; e = -y; } else { a = -z; e = x; } const l = 1 / sqrt(a * a + b * b + e * e); d[17] = a *= l; d[18] = b *= l; d[19] = e *= l; d[34] = y * e - z * b; d[35] = z * a - x * e; d[36] = x * b - y * a;
  for (let o = 0; o < 51; o += 17) { let m = A.im + B.im; for (const [r, J, s] of [[ra, A.J, 3], [rb, B.J, 6]]) { const u = d[o + s] = r[1] * d[o + 2] - r[2] * d[o + 1], v = d[o + s + 1] = r[2] * d[o] - r[0] * d[o + 2], w = d[o + s + 2] = r[0] * d[o + 1] - r[1] * d[o], t = o + 9 + (s - 3); d[t] = J[0] * u + J[1] * v + J[2] * w; d[t + 1] = J[3] * u + J[4] * v + J[5] * w; d[t + 2] = J[6] * u + J[7] * v + J[8] * w; m += u * d[t] + v * d[t + 1] + w * d[t + 2]; } d[o + 15] = 1 / m; d[o + 16] = 0; }
  const v = speed(A, B, d, 0); c.want = c.deep > 0 ? min(0.9, 0.16 / STEP * c.deep) : c.deep / STEP; if (v < -0.25 && v * STEP < c.deep) c.want = max(c.want, 0) - REST * v; /* a place within 0.3 mm counts already: so much it may still come nearer */ if (c.deep > fall.deep) fall.deep = c.deep;
}
// -> Float32Array: for each of LONG * RATE + 1 moments x y z and the turn (x y z w) of every brick
// hard: 1 as it happens, 0 nobody touches it (for the check that it stands by itself)
export function fall(hard = 1) {
  const all = BRICKS.map(body), n = all.length, held = F((n + 1) * (n + 1) * 96), many = new Int32Array((n + 1) * (n + 1)), stamp = new Int32Array((n + 1) * (n + 1)), frames = Math.round(LONG * RATE) + 1, every = Math.round(1 / STEP / RATE), out = new Float32Array(frames * n * 7); let f = 0, quiet = 0; fall.deep = 0; const keep = () => { for (let i = 0; i < n; i++) { out.set(all[i].p, (f * n + i) * 7); out.set(all[i].q, (f * n + i) * 7 + 3); } f++; }; keep();
  for (let k = 1; f < frames; k++) {
    if (quiet > 60) { out.copyWithin(f * n * 7, (f - 1) * n * 7, f * n * 7); f++; continue; } // everything lies: nothing more will happen
    const t = k * STEP, u = t / TOUCH, wind = u < 1 ? hard * STEP * 16 * u * u * (1 - u) * (1 - u) : 0, calm = max(0, min(1, (t - 0.9) / 1.2)), s = 1 - STEP * (0.25 + 12 * calm * calm), r = 1 - STEP * (0.35 + 14 * calm * calm); used = 0; let most = 0;
    for (const B of all) { const y = (B.p[1] - WHERE) / WIDE, q = max(0, 1 - y * y), g = wind * (HARD * q * q + LEAN * max(0, min(1, y))); B.v[1] -= G * STEP; B.v[0] = (B.v[0] + g) * s; B.v[2] = (B.v[2] + g * ASIDE) * s; for (let c = 0; c < 3; c++) B.w[c] *= r; }
    for (let i = 0; i < n; i++) { const A = all[i]; key = (i * (n + 1) + n) * 16; ground(A); for (let j = i + 1; j < n; j++) { const B = all[j], x = B.p[0] - A.p[0], y = B.p[1] - A.p[1], z = B.p[2] - A.p[2], q = A.far + B.far; if (x * x + y * y + z * z < q * q + 1e-4) { key = (i * (n + 1) + j) * 16; touch(A, B); } } }
    for (let i = 0; i < used; i++) ready(spots[i]);
    for (let i = 0; i < used; i++) { const c = spots[i], d = c.d, pair = c.key >> 4; if (k > 1 && stamp[pair] === k - 1) { let q = -1, best = 1.6e-5; for (let m = 0; m < many[pair]; m++) { const o = (pair * 16 + m) * 6, x = held[o] - c.x, y = held[o + 1] - c.y, z = held[o + 2] - c.z, e = x * x + y * y + z * z; if (e < best) { best = e; q = o; } } if (q >= 0) { held[q] = 1e9; /* one place hands on what it held to one place only */ for (let o = 0; o < 3; o++) { d[o * 17 + 16] = held[q + 3 + o] * 0.7; push(c.A, c.B, d, o * 17, d[o * 17 + 16]); } } } }
    for (let g = 0; g < ROUNDS; g++) for (let i = 0; i < used; i++) { const { A, B, d, want, rub } = spots[i], was = d[16], j = max(0, was + (want - speed(A, B, d, 0)) * d[15]); d[16] = j; push(A, B, d, 0, j - was); const lim = rub * j; for (let o = 17; o < 51; o += 17) { const w = d[o + 16], e = max(-lim, min(lim, w - speed(A, B, d, o) * d[o + 15])); d[o + 16] = e; push(A, B, d, o, e - w); } }
    for (let i = 0; i < used; i++) { const { key: q, d, x, y, z } = spots[i], pair = q >> 4, o = q * 6; if (stamp[pair] !== k) { stamp[pair] = k; many[pair] = 0; } many[pair]++; held[o] = x; held[o + 1] = y; held[o + 2] = z; for (let c = 0; c < 3; c++) held[o + 3 + c] = d[c * 17 + 16]; }
    for (const B of all) { for (let c = 0; c < 3; c++) { B.p[c] += B.v[c] * STEP; most = max(most, abs(B.v[c]), abs(B.w[c]) * 0.05); } const [x, y, z, w] = B.q, [a, b, c] = B.w, h = STEP / 2, q = B.q; q[0] = x + h * (a * w + b * z - c * y); q[1] = y + h * (b * w + c * x - a * z); q[2] = z + h * (c * w + a * y - b * x); q[3] = w - h * (a * x + b * y + c * z); const l = 1 / sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]); for (let i = 0; i < 4; i++) q[i] *= l; turned(B); }
    quiet = t > 0.6 && most < 0.012 ? quiet + 1 : 0; if (k % every === 0) keep();
  }
  return out;
}

// ---- the 40 seconds of it
export const ROOM = [-0.45, -0.02, -0.55, 1.0, 0.66, 0.75]; // x0 y0 z0 x1 y1 z1: everything stays inside this, whatever happens
export const PERIOD = 40, REBUILD = 14, EACH = 0.92, TAKES = 1.5; // when the first brick is put back, how long after it the next one, how long one is on its way
const ease = u => { const s = Math.max(0, Math.min(1, u)); return s * s * s * (s * (6 * s - 15) + 10); };
// kept: what fall() has given. at(t, out): seconds since the touch, any number -> 7 numbers a brick (place, turn)
export class Heap {
  constructor(kept) { this.D = kept; this.n = BRICKS.length; this.last = kept.length / 7 / this.n - 1; }
  at(t, out = new Float32Array(this.n * 7)) {
    const { D, n, last } = this, w = n * 7; t -= PERIOD * Math.floor(t / PERIOD); const x = Math.min(last, t * RATE), i = Math.min(last - 1, Math.floor(x)), f = x - i, a = i * w, b = a + w, p = i ? a - w : a, q = i + 2 <= last ? b + w : b;
    for (let k = 0; k < w; k++) { const A = D[a + k], B = D[b + k], m0 = (B - D[p + k]) * (i ? 0.5 : 1), m1 = (D[q + k] - A) * (i + 2 <= last ? 0.5 : 1), d = B - A; out[k] = A + f * (m0 + f * (3 * d - 2 * m0 - m1 + f * (m0 + m1 - 2 * d))); } // a curve through the moments kept, without corners
    if (t > REBUILD) for (let j = 0; j < n; j++) { // an unseen hand lifts it, carries it over and sets it down
      const u = (t - REBUILD - j * EACH) / TAKES, o = j * 7; if (u <= 0) break; const [, , , X, Y, Z, , tw] = BRICKS[j], y0 = out[o + 1], up = Math.max(y0, Y) + 0.055, over = ease((u - 0.16) / 0.62), s = tw / 2, c = 1 / Math.sqrt(1 + s * s); out[o] += (X - out[o]) * over; out[o + 2] += (Z - out[o + 2]) * over; out[o + 1] = u < 0.5 ? y0 + (up - y0) * ease(u / 0.42) : up + (Y - up) * ease((u - 0.62) / 0.38);
      let e = [0, s * c, 0, c], g = out[o + 3] * e[0] + out[o + 4] * e[1] + out[o + 5] * e[2] + out[o + 6] * e[3]; for (let k = 0; k < 4; k++) out[o + 3 + k] += ((g < 0 ? -e[k] : e[k]) - out[o + 3 + k]) * over;
    }
    for (let o = 3; o < w; o += 7) { const l = Math.sqrt(out[o] ** 2 + out[o + 1] ** 2 + out[o + 2] ** 2 + out[o + 3] ** 2) || 1; for (let k = 0; k < 4; k++) out[o + k] /= l; } return out;
  }
}
// Which bricks an unseen hand is just putting back, t seconds after the touch: [{ i, u: from 0, taken hold of, to 1, let go, at: [x, y, z] its middle in the frame of the tower, turn: [x, y, z, w] }], two at most. For whoever draws the hand.
export function carried(heap, t) { t -= PERIOD * Math.floor(t / PERIOD); const out = [], s = heap.at(t); for (let i = 0; i < heap.n; i++) { const u = (t - REBUILD - i * EACH) / TAKES, o = i * 7; if (u > 0 && u < 1) out.push({ i, u, at: [s[o], s[o + 1], s[o + 2]], turn: [s[o + 3], s[o + 4], s[o + 5], s[o + 6]] }); } return out; }
// How the bricks stand in the light of the room (../bodies.js): each a rod along its longest side, in the frame of the tower. s: 7 numbers a brick from Heap.at(); out: eight for each.
export function rodsOf(s, out) {
  BRICKS.forEach(([a, b, c], i) => { const o = i * 7, q = i * 8, h = Math.max(a, b, c), r = 1.1 * Math.sqrt(a * b * c / h), e = Math.max(0, h - 0.8 * r), x = s[o + 3], y = s[o + 4], z = s[o + 5], w = s[o + 6], [u, v, t] = h === a ? [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)] : h === b ? [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)] : [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)]; out[q] = s[o] - u * e; out[q + 1] = s[o + 1] - v * e; out[q + 2] = s[o + 2] - t * e; out[q + 3] = r; out[q + 4] = s[o] + u * e; out[q + 5] = s[o + 1] + v * e; out[q + 6] = s[o + 2] + t * e; out[q + 7] = 0; }); return out;
}
