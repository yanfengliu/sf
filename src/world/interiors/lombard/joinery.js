// The woodwork of the flat: panels up to the height of a chair's back, boards at the foot of the walls, the frames of the doorways and the glazed pair of doors between living room and hall.
// Redwood, painted white every ten years for more than a century. Its edges have gone soft, the paint lies thick in the corners and has dirt in it; where hands, shoes and toys knock against it an older coat shows, here and there the wood.
// solids.js draws with this only what the lens of the film passes (level 0, `made` in the paint of a room); everything else of the house keeps its plain boxes.
import { rng } from '../../buildings/geo.js';
import { through } from '../forms.js';
import { M, byte } from '../looks.js';

const { PI, sin, cos, min, max, abs, hypot, exp, floor, ceil, round } = Math;
const OLD = 250; // third byte of the paint: put on with a brush, see PAINT in material.js
const SOIL = [0.50, 0.41, 0.27], DUST = [158, 149, 131], COATS = [[171, 181, 154], [199, 180, 140]], BARE = [121, 82, 52], BRASS = '#a9884f';
const hash = (x, y, s) => { const v = sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - floor(v); };
// Even noise, 0..1, the same for the same place.
export const N = (x, y, s) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const clamp01 = v => max(0, min(1, v)), bell = (v, m, w) => exp(-(((v - m) / w) ** 2)), soiled = (c, g) => c.map((v, i) => v * (1 - g * (1 - SOIL[i]))), mixed = (c, d, k) => c.map((v, i) => v + (d[i] - v) * k);
// How much an edge at this height above the floor has had to take: shoes and the vacuum cleaner, a child and its toys, hands.
const worn = y => 0.08 + 0.42 * exp(-y / 0.10) + 0.20 * bell(y, 0.66, 0.20) + 0.34 * bell(y, 1.04, 0.16);
const paint = (pen, c, seed, gloss = 116) => pen.mat(M.PAINT, c, byte(seed), gloss, OLD);

// A section through a piece of wood, point by point: [across, out, way the surface looks across, out, dirt 0..1, edge 0..1]. It is followed so that the wood lies on its right.
export const section = () => { const P = [], o = { P,
  to(u0, h0, u1, h1, d0 = 0, d1 = 0) { const l = hypot(u1 - u0, h1 - h0) || 1, n = [-(h1 - h0) / l, (u1 - u0) / l]; P.push([u0, h0, ...n, d0, 0], [u1, h1, ...n, d1, 0]); return o; },
  round(u, h, r, a, b, e = 1, n = 4) { for (let i = 0; i <= n; i++) { const t = (a + (b - a) * i / n) * PI / 180; P.push([u + cos(t) * r, h + sin(t) * r, cos(t), sin(t), 0, e * sin(PI * (0.15 + 0.7 * i / n))]); } return o; },
  hollow(u, h, r, a, b, d = 0.6, n = 4) { for (let i = 0; i <= n; i++) { const t = (a + (b - a) * i / n) * PI / 180; P.push([u + cos(t) * r, h + sin(t) * r, -cos(t), -sin(t), d * (0.45 + 0.55 * i / n), 0]); } return o; },
  bent(pts, d = 0, n = 3) { const Q = through(pts, n); Q.forEach((q, i) => { const a = Q[max(0, i - 1)], b = Q[min(Q.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; P.push([q[0], q[1], -(b[1] - a[1]) / l, (b[0] - a[0]) / l, d, 0]); }); return o; } }; return o; };
// Draws a section along a line. way: { p(s, across, out) -> place, n(across, out) -> way it looks }, S: where it has corners along the line, col(s, point) -> colour, m0, m1: how much shorter it is at its two ends, by (across, out); ends: closed there or not
export function run(pen, way, P, S, col, { m0 = null, m1 = null, off = 0, ends = [false, false] } = {}) {
  const k = P.length, B = pen.n, C = pen.c, q = [0], a = S[0], b = S.at(-1); for (let i = 1; i < k; i++) q.push(q[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  for (const s of S) for (let i = 0; i < k; i++) { const p = P[i], lo = a + (m0 ? m0(p[0], p[1]) : 0), hi = b - (m1 ? m1(p[0], p[1]) : 0), x = lo + (hi - lo) * (s - a) / (b - a || 1); pen.c = col(x, p); pen.v(...way.p(x, p[0], p[1]), ...way.n(p[2], p[3]), x + off, q[i] + off * 1.37); }
  for (let j = 0; j + 1 < S.length; j++) for (let i = 0; i + 1 < k; i++) if (q[i + 1] - q[i] > 1e-6) pen.four(B + j * k + i, B + j * k + i + 1, B + (j + 1) * k + i + 1, B + (j + 1) * k + i);
  ends.forEach((on, e) => { if (!on) return; const x = e ? b : a, A = way.p(0, 0, 0), D = way.p(1, 0, 0), t = D.map((v, i) => (v - A[i]) * (e ? 1 : -1)), m = (P[0][0] + P[k - 1][0]) / 2; pen.c = col(x, [m, 0.01, 0, 1, 0.1, 0]); const o = pen.v(...way.p(x, m, 0), ...t, 0, 0), f = pen.n; for (const p of P) pen.v(...way.p(x, p[0], p[1]), ...t, p[0], p[1]); for (let i = 0; i + 1 < k; i++) pen.tri(o, f + i, f + i + 1); }); pen.c = C;
}
const up = (x, d = 1) => ({ p: (s, u, h) => [x + d * u, s, h], n: (u, h) => [d * u, 0, h] }), flat = y => ({ p: (s, u, h) => [s, y + u, h], n: (u, h) => [0, u, h] });
// Where a line of wood needs corners: close together where its edge is worn, or the spots on it would be as long as a hand.
const standing = (y0, y1, fine = 0.0065) => { const S = [y0]; for (let y = y0; y < y1 - 1e-4;) { const w = worn(y); y = min(y1, y + (w > 0.24 ? fine : w > 0.15 ? fine * 2.5 : 0.045)); if (y1 - y < 0.004) y = y1; S.push(y); } return S; };
export const even = (a, b, d) => { const n = max(1, ceil((b - a) / d)); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
// The colour of a spot. c: the paint, x, y: where (y above the floor), d: dirt that sits in a corner, e: how much of an edge it is, g: dirt of hands or shoes; k: wear of this piece
function spot(c, x, y, d, e, g, seed, k = 1) {
  let o = soiled(c, min(0.75, 0.05 * N(x * 3.1, y * 1.9, seed) + d * (0.30 + 0.45 * N(x * 31, y * 17, seed + 1)) + g * (0.55 + 0.9 * N(x * 9, y * 13, seed + 2)))); if (!e) return o;
  const q = e * worn(y) * k, n = 0.55 * N(x * 47 + 3, y * 62, seed + 3) + 0.45 * N(x * 130, y * 170, seed + 4); if (n > 1.02 - q) o = n > 1.16 - q ? BARE : COATS[hash(floor(y * 4), 1, seed) > 0.35 ? 0 : 1]; else if (n > 0.90 - q) o = mixed(o, COATS[1], 0.35); return o;
}
// A place where the paint has come off: the coat before it, in its middle the wood. at(u, v, out) -> place on the surface, n: the way it looks, r: its size, l: how long it is drawn out
function chip(pen, R, at, n, r, l = 1, seed = 0) {
  const one = (k, c, out) => { paint(pen, c, 0.5, c === BARE ? 30 : 80); const o = pen.v(...at(0, 0, out), ...n, 0, 0), B = pen.n, m = 11, a0 = R() * 6; for (let i = 0; i < m; i++) { const a = a0 + i / m * 2 * PI, q = r * k * (0.55 + 0.6 * R()); pen.v(...at(cos(a) * q, sin(a) * q * l, out), ...n, cos(a) * q, sin(a) * q); } for (let i = 0; i < m; i++) pen.tri(o, B + i, B + (i + 1) % m); };
  const k = hash(seed, 3, 1) > 0.45 ? 0 : 1; one(1, COATS[k], 0.00022); if (r > 0.0034) one(0.62, R() < 0.5 ? COATS[1 - k] : BARE, 0.00036);
}
// What a shoe, a toy or the pipe of the vacuum cleaner has left: a dark streak, l long, w thick in its middle, turned by a, k: how dark
function streak(pen, R, at, n, l, w, a, k) {
  const C = pen.c, B = pen.n, m = 7, bow = (R() - 0.5) * 0.2; for (let i = 0; i <= m; i++) { const t = i / m * 2 - 1, g = w * (1 - t * t) * (0.7 + 0.6 * R()) + 0.0001, x = t * l / 2, y = bow * l * t * t; pen.c = mixed(C, [74, 64, 54], k * (1 - t * t) * (0.6 + 0.6 * R())); for (const s of [0.5, -0.5]) pen.v(...at(x * cos(a) - (y + s * g) * sin(a), x * sin(a) + (y + s * g) * cos(a), 0.00018), ...n, x, s * g); }
  for (let i = 0; i < m; i++) pen.four(B + 2 * i, B + 2 * i + 1, B + 2 * i + 3, B + 2 * i + 2); pen.c = C;
}

// The board beside an opening, w wide, from its inner edge outwards, and the one above it, cap high, with or without a crown
const casing = w => section().to(-0.005, 0, -0.005, 0.0125, 0.5, 0).round(-0.0005, 0.0125, 0.0045, 180, 90).to(-0.0005, 0.017, w - 0.0215, 0.0178, 0, 0.1).to(w - 0.0215, 0.0178, w - 0.0205, 0.0172, 0.8, 1).to(w - 0.0205, 0.0172, w - 0.0205, 0.0230, 0.9, 0).round(w - 0.0165, 0.0230, 0.004, 180, 90, 0.5).to(w - 0.0165, 0.0270, w - 0.004, 0.0270).round(w - 0.004, 0.0230, 0.004, 90, 0, 0.6).to(w, 0.0230, w, 0.004, 0, 0.3).hollow(w + 0.004, 0.004, 0.004, 180, 270, 0.9).P;
function head(pen, C, { y1, cap, crown, L, R, seed, s0 }) {
  const P = section().to(-0.005, 0.004, -0.005, 0.0175, 0.5, 0).round(-0.0005, 0.0175, 0.0045, 180, 90, 0.35).to(-0.0005, 0.022, cap - 0.014, 0.022, 0, 0.1).P;
  if (crown) { P.push(...section().bent([[cap - 0.014, 0.022], [cap - 0.010, 0.0228], [cap - 0.004, 0.0262], [cap - 0.0005, 0.033]], 0.55).to(cap, 0.033, cap, 0.040, 0.5, 0.1).round(cap + 0.005, 0.040, 0.005, 180, 90, 0.3).to(cap + 0.005, 0.045, cap + 0.019, 0.045).round(cap + 0.019, 0.038, 0.007, 90, 0, 0.3).to(cap + 0.026, 0.038, cap + 0.026, 0.003, 0.2, 0.6).P); } else P.push(...section().round(cap - 0.014, 0.018, 0.004, 90, 0, 0.3).to(cap - 0.010, 0.018, cap - 0.010, 0, 0, 0.5).P);
  const top = p => (p[0] > cap + 0.020 ? 0.75 : 0), e = p => (p > cap - 0.0005 ? 0.02 : 0); paint(pen, C, seed + 0.77); run(pen, flat(y1), P, even(L, R, 0.06), (x, p) => { const o = spot(C, x, 2, p[4], p[5] * 0.4, 0.04, s0 + 9, 0.6); return top(p) ? mixed(o, DUST, top(p)) : o; }, { m0: u => -e(u), m1: u => -e(u), off: s0, ends: [true, true] });
}

// ---- the frame of a doorway, in the frame of the wall: a, c: the edges of the opening, L, R: how far the boards go, y1: its height, half: the depth that belongs to this room, j: thickness of the boards in the opening, stop: the strip the door shuts against is this room's; it covers the joint between the two halves
export function frame(pen, { a, c, L, R, y1, half, j, cw, seed, cap, stop }) {
  const C = pen.c, K = rng(round(seed * 9973) + 11), s0 = seed * 61;
  for (const d of [-1, 1]) {
    const x = d < 0 ? a : c, w = d < 0 ? a - L : R - c, sd = s0 + d; if (w > 0.03) {
      const P = casing(w);
      paint(pen, C, seed + 0.13 * d); run(pen, up(x, d), P, standing(0.0005, y1 - 0.005), (y, p) => spot(C, p[0] * 3 + sd, y, p[4], p[5], p[0] < w ? 0.20 * bell(y, 1.06, 0.20) * exp(-max(p[0], 0) / 0.045) + 0.13 * bell(y, 0.70, 0.16) * exp(-max(p[0], 0) / 0.03) + 0.30 * exp(-y / 0.035) : 0.1, sd), { off: sd });
      const at = (u, y) => (q, v, o) => [x + d * (u + q), y + v, 0.0172 + o + (u / w) * 0.0006]; for (let i = 0; i < 4; i++) { const y = K() < 0.4 ? 0.03 + 0.4 * K() : 0.55 + 0.65 * K(), u = K() < 0.6 ? 0.006 + 0.006 * K() : 0.012 + (w - 0.045) * K(); chip(pen, K, at(u, y), [0, 0, 1], 0.0022 + 0.0042 * K() * K(), 1 + 1.4 * K(), i + sd); } for (let i = floor(K() * 2.6); i > 0; i--) streak(pen, K, at(0.02 + (w - 0.055) * K(), 0.05 + 0.5 * K() * K()), [0, 0, 1], 0.014 + 0.026 * K(), 0.0022, (K() - 0.5) * 0.7, 0.14 + 0.14 * K());
    }
    // the board in the opening, up to the middle of the wall or to the doorstop
    const J = section().to(0, 0.0045, 0, j - 0.003, 0.7, 0).round(0.003, j - 0.003, 0.003, 180, 90, 0.9).to(0.003, j, half - 0.004, j).to(half - 0.004, j, half, j - 0.0015, 0, 0).P; paint(pen, C, seed + 0.31 * d); run(pen, { p: (s, u, h) => [x - d * h, s, -u], n: (u, h) => [-d * h, 0, -u] }, J, standing(0, y1 - j), (y, p) => spot(C, p[0] * 3 + sd + 5, y, p[4], p[5], 0.24 * bell(y, 1.08, 0.19) * exp(-p[0] / 0.06) + 0.12 * bell(y, 0.72, 0.15) + 0.28 * exp(-y / 0.04), sd + 5), { off: sd + 2 });
    if (stop) { const e = half - 0.033, q = half + 0.002, T = j + 0.011, B = section().to(e, j, e, T - 0.003, 0.6, 0).round(e + 0.003, T - 0.003, 0.003, 180, 90, 0.8).to(e + 0.003, T, q - 0.003, T).round(q - 0.003, T - 0.003, 0.003, 90, 0, 0.8).to(q, T - 0.003, q, j, 0, 0.6).P; paint(pen, C, seed + 0.47 * d); run(pen, { p: (s, u, h) => [x - d * h, s, -u], n: (u, h) => [-d * h, 0, -u] }, B, standing(0, y1 - j), (y, p) => spot(C, p[0] * 3 + sd + 8, y, p[4], p[5], 0.18 * bell(y, 1.08, 0.19) + 0.26 * exp(-y / 0.04), sd + 8, 0.8), { off: sd + 4 }); }
  }
  if (stop) { paint(pen, C, seed + 0.52); pen.box(a + j, y1 - j - 0.011, -half - 0.002, c - j, y1 - j, 0.033 - half, { skip: 'ULR', r: 0.003 }); }
  paint(pen, C, seed + 0.5); pen.box(a + j, y1 - j, -half, c - j, y1, 0, { skip: 'BULR', r: 0.003 });
  const T = y1 + cap; head(pen, C, { y1, cap, crown: cw > 0.1 && cap > 0.08, L, R, seed, s0 }); pen.c = C; return T;
}

// ---- what a window is set in: the boards beside and above it, the stool below with its round nose, the apron under that. a, c: the edges of the opening, y0, y1: its foot and its head, D: how deep its sashes lie (below 0), cw: width of the boards, l: length of the wall, H: height of the room. Sun and wet get at it here, so the paint comes off the stool along the glass and there is dirt in every corner
export function window(pen, { a, c, y0, y1, D, cw, l, H, casing: wide, apron, seed }) {
  const C = pen.c, K = rng(round(seed * 37) + 5), s0 = 3 + seed * 0.61, L = max(0.002, a - cw), R = min(l - 0.002, c + cw), top = min(H - 0.01, y1 + cw * 1.1), low = y => exp(-(y - y0) / 0.07);
  for (const d of [-1, 1]) { const x = d < 0 ? a : c, w = d < 0 ? a - L : R - c, sd = s0 + d; if (w < 0.03) continue; const S = standing(y0, y1), near = even(y0, min(y1, y0 + 0.16), 0.0065);
    paint(pen, C, (seed * 0.137 + 0.2 * d + 1) % 1); run(pen, up(x, d), casing(w), cuts(near, S.filter(y => y > near.at(-1) + 0.003)), (y, p) => spot(C, p[0] * 3 + sd, y, p[4], p[5], 0.34 * exp(-(y - y0) / 0.016) + 0.16 * low(y) + 0.13 * bell(y, 1.25, 0.25) * exp(-max(p[0], 0) / 0.035), sd, 1 + 1.3 * low(y)), { off: sd });
    const at = (u, y) => (q, v, o) => [x + d * (u + q), y + v, 0.0172 + o + (u / w) * 0.0006]; for (let i = floor(2 + 3 * K()); i > 0; i--) chip(pen, K, at(K() < 0.6 ? 0.006 + 0.006 * K() : 0.012 + (w - 0.045) * K(), y0 + 0.02 + (min(y1, y0 + 1) - y0) * K() * K()), [0, 0, 1], 0.0020 + 0.0036 * K() * K(), 1 + 1.4 * K(), i + sd); }
  paint(pen, C, 0.5); head(pen, C, { y1, cap: top - y1, crown: wide > 0.1 && top + 0.03 < H, L, R, seed: seed * 0.137 % 1, s0 }); if (!apron || y0 <= 0.12) { pen.c = C; return; }
  const e = D * 0.5, A = max(0.002, L - 0.02), B = min(l - 0.002, R + 0.02), stool = section().to(-0.028, 0, -0.028, 0.036, 0.4, 0.2).round(-0.014, 0.036, 0.014, 180, 0, 0.75, 8).P; for (const [h0, h1, d0, d1] of [[0.036, 0.020, 0, 0], [0.020, 0.004, 0, 0], [0.004, e * 0.45, 0, 0.05], [e * 0.45, e * 0.8, 0.05, 0.15], [e * 0.8, e, 0.15, 0.7]]) stool.push([0, h0, 1, 0, d0, 0], [0, h1, 1, 0, d1, 0]);
  paint(pen, C, (seed * 0.137 + 0.61) % 1, 104); run(pen, flat(y0), stool, even(A, B, 0.0085), (x, p) => { const h = p[1], inside = x > a && x < c ? 1 : 0, g = inside * 0.16 * clamp01(N(x * 7, h * 30 + 3, s0) * 2 - 0.7) + 0.30 * exp(-min(abs(x - a), abs(x - c)) / 0.006) * (h < 0.03 ? 1 : 0), wet = inside && p[2] > 0.9 ? clamp01((0.55 * N(x * 21, h * 46, s0 + 3) + 0.45 * N(x * 95, h * 120, s0 + 4) + 0.30 * (h / e) - 0.80) * 9) : 0; let o = spot(C, x, 1.04, p[4], p[5] * (inside ? 1 : 0.5), g, s0 + 31, 1.5); if (wet > 0.5) o = wet > 0.9 ? BARE.map(v => v * 1.12) : COATS[1]; return p[2] > 0.9 && wet <= 0.5 ? mixed(o, DUST, (inside ? 0.16 : 0.34) * N(x * 40, h * 260, s0)) : o; }, { off: s0, ends: [true, true] });
  const u0 = -0.028 - cw * 0.75; paint(pen, C, (seed * 0.137 + 0.83) % 1); run(pen, flat(y0), section().to(u0, 0, u0, 0.013, 0.2, 0.3).round(u0 + 0.003, 0.013, 0.003, 180, 90, 0.6).to(u0 + 0.003, 0.016, u0 * 0.5, 0.016).to(u0 * 0.5, 0.016, -0.028, 0.016, 0, 0.6).P, even(L, R, 0.02), (x, p) => spot(C, x, 0.9, p[4], p[5], 0.05, s0 + 41), { off: s0 + 2, ends: [true, true] }); pen.c = C;
}

// ---- the board at the foot of a wall. free: the stretches where it stands, l: length of the wall, k0, k1: how it is cut in the corners, B: its height
export function foot(pen, { free, l, k0, k1, B, seed }) {
  const C = pen.c, P = section().round(0, 0.019, 0.013, 90, 0, 0.5).to(0.013, 0.019, 0.0135, 0.019, 0.9, 0.9).to(0.0135, 0.019, B - 0.036, 0.019, 0.7, 0).round(B - 0.036, 0.0155, 0.0035, 90, 0, 0.5).to(B - 0.0325, 0.0155, B - 0.0322, 0.0130, 0.6, 0.8).bent([[B - 0.0322, 0.0130], [B - 0.022, 0.0118], [B - 0.012, 0.0080], [B - 0.006, 0.0066]], 0.15).round(B - 0.005, 0.0036, 0.003, 90, 0, 0.3, 3).to(B - 0.002, 0.0036, B - 0.0015, 0.0036, 0.5, 0.6).hollow(B + 0.0015, 0.0036, 0.0036, 180, 270, 0.9).P, s0 = seed * 47;
  for (const [a, c] of free(0.01)) { const A = a < 0.001 ? k0 : 0, D = c > l - 0.001 ? k1 : 0; paint(pen, C, seed + a % 1); run(pen, flat(0), P, even(a, c, 0.022), (x, p) => { const y = p[0], scuff = y > 0.02 && y < 0.13 ? max(0, N(x * 5.3, y * 75, s0) - 0.66) * 1.5 * N(x * 1.7, 4, s0) : 0, o = spot(C, x, y, p[4], p[5], 0.30 * exp(-max(0, y - 0.01) / 0.02) + scuff, s0, 0.8); return y > B - 0.006 || y > 0.0110 && y < 0.0140 ? mixed(o, DUST, 0.5) : o; }, { m0: (u, h) => h * A, m1: (u, h) => h * D, off: s0 + a, ends: [!A, !D] }); pen.c = C; }
}

// The round of moulding inside an opening: from the face of the frame at h0 down to what it holds at h1, w wide; x0 … y1: its outer edge. f: which side it is on
function rim(pen, x0, y0, x1, y1, h0, h1, w, f, C, seed, ledge, d = 0.55) {
  const q = h0 - h1, P = [[0, h0, 1, 0, 0.1, 0], [0, h0 - 0.10 * q, 1, 0, d, 0]], n = 5; for (let i = 0; i <= n; i++) { const t = i / n * PI / 2, a = 0.05 * w, e = [0.92 * w, 0.72 * q], m = [sin(t) / e[0], cos(t) / e[1]], l = hypot(...m); P.push([a + e[0] * sin(t), h0 - 0.10 * q - e[1] * (1 - cos(t)), m[0] / l, m[1] / l, i ? (i === n ? 0.5 * d : 0) : d, 0]); } P.push([0.97 * w, h0 - 0.82 * q, 1, 0, 0.5 * d, 0], [w, h1, 1, 0, 1.3 * d, 0]);
  const sides = [[x0, x1, (s, u, h) => [s, y0 + u, f * h], (u, h) => [0, u, f * h], 1], [x0, x1, (s, u, h) => [s, y1 - u, f * h], (u, h) => [0, -u, f * h], 0], [y0, y1, (s, u, h) => [x0 + u, s, f * h], (u, h) => [u, 0, f * h], 0], [y0, y1, (s, u, h) => [x1 - u, s, f * h], (u, h) => [-u, 0, f * h], 0]];
  for (const [a, b, p, nn, low] of sides) { const L = b - a, S = [0, 0.012, 0.03, ...even(0.06, L - 0.06, 0.06), L - 0.03, L - 0.012, L].map(v => a + v); run(pen, { p, n: nn }, P, L > 0.15 ? S : even(a, b, 0.03), (s, q) => { const e = min(s - a, b - s), y = p(s, 0, 0)[1], o = spot(C, s + seed, y, min(1, q[4] + 0.5 * exp(-e / 0.006)), 0, 0.05, seed); return low && q[2] > 0.3 ? mixed(o, DUST, ledge * (0.35 + 0.65 * N(s * 60, q[0] * 300, seed)) * q[2]) : o; }, { m0: u => u, m1: u => u, off: seed + a }); }
}
// A flat face with openings in it. X, Y: its cuts, holes: [x0, y0, x1, y1], z: where it lies, f: which way it looks, upright: the brush went up and down there
function face(pen, X, Y, holes, z, f, col, upright, off = 0) {
  const C = pen.c, I = new Map(), at = (i, j, u) => { const k = (j * 999 + i) * 2 + (u ? 1 : 0); let v = I.get(k); if (v === undefined) { pen.c = col(X[i], Y[j]); I.set(k, v = pen.v(X[i], Y[j], z, 0, 0, f, ...(u ? [Y[j] + off, X[i] + off] : [X[i] + off, Y[j] + off]))); } return v; };
  for (let j = 0; j + 1 < Y.length; j++) for (let i = 0; i + 1 < X.length; i++) { const x = (X[i] + X[i + 1]) / 2, y = (Y[j] + Y[j + 1]) / 2; if (holes.some(h => x > h[0] && x < h[2] && y > h[1] && y < h[3])) continue; const u = upright(x, y); pen.four(at(i, j, u), at(i + 1, j, u), at(i + 1, j + 1, u), at(i, j + 1, u)); } pen.c = C;
}
const cuts = (...l) => l.flat().sort((a, b) => a - b).filter((v, i, a) => !i || v - a[i - 1] > 1e-5), edges = (a, b) => [0, 0.003, 0.008, 0.018, 0.045].flatMap(v => [a + v, b - v]).filter(v => v >= a && v <= b);

// ---- panels of a wall from the board at its foot (B) up to a ledge (h). low(x0, x1): how high they can go there, under a window. near: [from, to] of what stands before the wall
export function panels(pen, { free, l, k0, k1, B, h, low, seed, near = [] }) {
  const beside = (a, b) => near.flatMap(([p, q]) => [p + 0.006, p - 0.003, p - 0.03, p - 0.09, q - 0.006, q + 0.003, q + 0.03, q + 0.09]).filter(x => x > a + 0.001 && x < b - 0.001);
  const C = pen.c, T = h - 0.041, Z = 0.012, W = 0.009, s0 = seed * 53, K = rng(round(seed * 7919) + 5);
  for (const [a, c] of free(0.5)) { const n = max(1, round((c - a) / 0.55)), w = (c - a) / n, A = a < 0.001 ? k0 : 0, D = c > l - 0.001 ? k1 : 0; if (c - a < 0.02) continue;
    for (let i = 0; i < n; i++) {
      const xa = i ? a + w * i : a + Z * A, xb = i < n - 1 ? a + w * (i + 1) : c - Z * D, top = min(T, low(xa, xb)), x0 = i ? xa + 0.035 : a + 0.060, x1 = i < n - 1 ? xb - 0.035 : c - 0.060, y0 = B + 0.060, y1 = top - 0.056, hole = x1 - x0 > 0.10 && y1 - y0 > 0.10, sd = s0 + i * 1.7 + a; if (top - B < 0.02) continue;
      const shade = (x, y) => (hole ? 0.10 * exp(-max(x0 - x, x - x1, y0 - y, y - y1, 0) / 0.004) : 0) + 0.5 * exp(-max(0, top - y) / 0.005) + 0.35 * exp(-(y - B) / 0.006);
      paint(pen, C, seed + i * 0.17 % 1); face(pen, cuts([xa, xb], beside(xa, xb), hole ? [x0 - 0.008, x0, x1, x1 + 0.008] : even(xa, xb, 0.1)), cuts([B, B + 0.006, B + 0.02, top - 0.02, top - 0.006, top], even(B, top, 0.06), hole ? [y0 - 0.008, y0, y1, y1 + 0.008] : []), hole ? [[x0, y0, x1, y1]] : [], Z, 1, (x, y) => spot(C, x, y, shade(x, y), 0, 0.07 * bell(y, 0.66, 0.18) + 0.06 * bell(y, 0.9, 0.06), sd), x => x < x0 || x > x1, sd);
      for (const [x, on, t] of [[xa, !i && !A, -1], [xb, i === n - 1 && !D, 1]]) if (on) pen.quad([x, B, 0], [x, B, Z], [x, top, Z], [x, top, 0], [t, 0, 0]);
      if (!hole) continue; rim(pen, x0, y0, x1, y1, Z, 0.0016, W, 1, C, sd + 3, 0.55);
      const X = [x0 + W, x1 - W], Y = [y0 + W, y1 - W]; paint(pen, C, seed + i * 0.17 % 1 + 0.4); face(pen, cuts(edges(...X), even(...X, 0.09), beside(...X)), cuts(edges(...Y), even(...Y, 0.09)), [], 0.0016, 1, (x, y) => { const e = [x - X[0], X[1] - x, y - Y[0], Y[1] - y]; return spot(C, x, y, min(1, e.reduce((q, v, m) => q + (m === 3 ? 0.55 : 0.42) * exp(-v / 0.0042) + (m === 3 ? 0.10 : 0.06) * exp(-v / 0.02), 0)), 0, 0.05 * bell(y, 0.5, 0.2), sd + 7); }, () => true, sd + 1);
      for (let q = floor(K() * 2.4); q > 0; q--) streak(pen, K, (u, v, o) => [(x0 + x1) / 2 + u, B + 0.03 + 0.02 * q + v, Z + o], [0, 0, 1], 0.03 + 0.06 * K(), 0.0028, (K() - 0.5) * 0.3, 0.12 + 0.12 * K());
      const m = floor(K() * 2.3); for (let q = 0; q < m; q++) { const side = K() < 0.5, x = side ? (K() < 0.5 ? x0 - 0.0045 - 0.02 * K() * K() : x1 + 0.0045 + 0.02 * K() * K()) : x0 + (x1 - x0) * K(), y = side ? B + 0.05 + (top - B - 0.1) * K() : K() < 0.6 ? y0 - 0.005 - 0.02 * K() : y1 + 0.006 + 0.01 * K(); chip(pen, K, (u, v, o) => [x + u, y + v, Z + o], [0, 0, 1], 0.002 + 0.0042 * K() * K(), 0.7 + 1.2 * K(), q + i); }
    }
    const P = section().bent([[-0.0005, 0.012], [0.004, 0.0124], [0.011, 0.0152], [0.016, 0.0205], [0.0175, 0.0245]], 0.45).to(0.0176, 0.0245, 0.0180, 0.0270, 0.7, 0.3).round(0.0245, 0.0275, 0.0065, 180, 0, 0.55, 7).to(0.031, 0.0275, 0.031, 0.006, 0, 0.3).to(0.031, 0.006, 0.0312, 0.0055).hollow(0.041, 0.0062, 0.0062, 205, 270, 0.9).P, over = low(a, c) < T;
    if (!over || free(h - 0.02).length) for (const [e, g] of free(h - 0.02)) { if (g <= a || e >= c) continue; const E = e < 0.001 ? k0 : 0, G = g > l - 0.001 ? k1 : 0; paint(pen, C, seed + 0.6); run(pen, flat(T), P, even(e, g, 0.018), (x, p) => { const o = spot(C, x, 1.04, p[4], p[5] * 0.8, p[0] > 0.018 ? 0.10 * N(x * 3, 2, s0) : 0.05, s0 + 21, 0.9); return p[2] > 0.8 ? mixed(o, DUST, (p[1] < 0.02 ? 0.55 : 0.25) * (0.5 + 0.5 * N(x * 40, p[1] * 300, s0))) : o; }, { m0: (u, v) => v * E, m1: (u, v) => v * G, off: s0 + e, ends: [!E, !G] }); }
    pen.c = C; }
}

// ---- a glazed leaf: hinge at x = 0, w wide, h high, its two faces look to +z and -z. Ten lights between stiles, rails and thin bars, each in its own round of moulding. pin: on which side of the leaf the hinges show, no: 0 the leaf that is used, 1 the one that is bolted
export function leaf(pen, w, h, o, v, { pin = 0.021, no = 0 } = {}) {
  paint(pen, o.door.col, v); const C = pen.c, t = 0.018, r = 0.0028, S = 0.1, BR = 0.24, TR = 0.12, b = 0.012, W = 0.010, K = rng(round(v * 9973) + 131 * no + 7), s0 = v * 37 + no * 11, kx = w - 0.065, ky = 0.98, lights = [];
  for (let i = 0; i < 5; i++) for (const q of [0, 1]) { const H = h - BR - TR, y = BR + H * i / 5; lights.push([q ? w / 2 + b : S, y + (i ? b : 0), q ? w - S : w / 2 - b, BR + H * (i + 1) / 5 - (i < 4 ? b : 0)]); }
  const holes = lights.map(q => [q[0] - W, q[1] - W, q[2] + W, q[3] + W]), X = cuts([r, 0.02, 0.05, S - W - 0.006, S - W, w / 2 - b + W, w / 2 + b - W, w - S + W, w - S + W + 0.006, w - 0.075, w - 0.055, w - 0.035, w - 0.018, w - r], even(S, w - S, 0.12).slice(1, -1).filter(x => abs(x - w / 2) > 0.02)), Y = cuts([r, 0.008, 0.02, 0.04, 0.07, 0.11, 0.16, h - r, h - 0.03, h - 0.07], holes.flatMap(q => [q[1], q[3]]), even(0.74, 1.24, 0.02), even(0.26, 0.74, 0.08), even(1.24, h - 0.13, 0.1));
  for (const f of [1, -1]) {
    const sd = s0 + f * 3, col = (x, y) => { const k = hypot(x - kx, (y - ky) * 0.75); return spot(C, x + sd, y, 0.3 * exp(-min(...holes.map(q => max(q[0] - x, x - q[2], q[1] - y, y - q[3], 0))) / 0.0015), 0, 0.50 * exp(-((k / 0.066) ** 2)) + 0.30 * exp(-((k / 0.16) ** 2)) + 0.12 * bell(y, 0.74, 0.13) * (x > w - 0.14 || x < 0.12 ? 1 : 0.6) + 0.34 * exp(-y / 0.03), sd); };
    paint(pen, C, v + 0.21 * f); face(pen, X, Y, holes, f * t, f, col, (x, y) => x < S - W || x > w - S + W || y > BR + 0.01 && y < h - TR - 0.01 && abs(x - w / 2) < b - W + 0.001, sd);
    for (const q of holes) rim(pen, ...q, t, 0.0024, W, f, C, sd + q[0] * 9 + q[1] * 5, 0.5, 0.6);
    for (let i = 0; i < 5; i++) streak(pen, K, ((X, Y) => (u, q, out) => [X + u, Y + q, f * (t + out)])(0.05 + (w - 0.1) * K(), 0.03 + 0.13 * K()), [0, 0, f], 0.02 + 0.08 * K(), 0.0030, (K() - 0.5) * 0.5, 0.12 + 0.20 * K());
    for (let i = 0; i < 8; i++) { const e = K(), y = e < 0.35 ? 0.01 + 0.10 * K() : e < 0.7 ? 0.5 + 0.75 * K() : 0.9 + 0.2 * K(), x = e < 0.35 ? 0.02 + (w - 0.04) * K() : K() < 0.8 ? w - 0.006 - 0.012 * K() * K() : 0.008 + 0.02 * K(); chip(pen, K, (u, q, out) => [x + u, y + q, f * (t + out)], [0, 0, f], 0.002 + 0.0044 * K() * K(), 1 + K(), i + sd); }
  }
  // its edges, worn through where it is taken hold of
  for (const [x, d] of [[0, -1], [w, 1]]) { const P = section().round(r, t - r, r, 90, 0, 1).to(0, t - r, 0, r - t, 0, 0).P.map(p => p[5] || p[2] === 0 || p[3] === 0 ? p : p), Q = []; for (let i = 0; i <= 4; i++) { const a = PI / 2 * i / 4; Q.push([-r + sin(a) * r, t - r + cos(a) * r, sin(a), cos(a), 0, sin(PI * (0.15 + 0.7 * i / 4))]); } Q.push([0, t - r, 1, 0, 0, 0.3], [0, 0.006, 1, 0, 0, 0], [0, -0.006, 1, 0, 0, 0], [0, r - t, 1, 0, 0, 0.3]); for (let i = 0; i <= 4; i++) { const a = PI / 2 * i / 4; Q.push([-r + cos(a) * r, r - t - sin(a) * r, cos(a), -sin(a), 0, sin(PI * (0.15 + 0.7 * i / 4))]); } void P; paint(pen, C, v + 0.5 + 0.1 * d); run(pen, { p: (s, u, q) => [x + d * u, s, q], n: (u, q) => [d * u, 0, q] }, Q, standing(r, h - r), (y, p) => spot(C, p[1] * 20 + s0 + d, y, 0, p[5], d > 0 ? 0.26 * bell(y, 1.02, 0.15) + 0.14 * bell(y, 0.7, 0.14) : 0.06, s0 + 13 * d, d > 0 ? 1.25 : 0.7), { off: s0 + d }); }
  paint(pen, C, v); for (const [y, n] of [[0.001, -1], [h - 0.0005, 1]]) pen.quad([0.001, y, -t], [w - 0.001, y, -t], [w - 0.001, y, t], [0.001, y, t], [0, n, 0]);
  // panes of old glass: none quite in line with the next, each with waves of its own
  for (const q of lights) { pen.mat(M.GLASSY, '#e8f0ee', floor(K() * 255), 140, 170); const a = (K() - 0.5) * 0.010, e = (K() - 0.5) * 0.008, z = (K() - 0.5) * 0.001; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const x = [0, 1].map(s => q[0] - 0.001 + (q[2] - q[0] + 0.002) * (i + s) / 2), y = [0, 1].map(s => q[1] - 0.001 + (q[3] - q[1] + 0.002) * (j + s) / 2); pen.quad([x[0], y[0], z], [x[1], y[0], z], [x[1], y[1], z], [x[0], y[1], z], [a, e, 1], [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]]); } }
  hinged(pen, h, t, pin, C, v, s0); lock(pen, kx, ky, t, w, no, K); if (no) for (const [y, n] of [[0.045, 1], [h - 0.045, -1]]) bolt(pen, w - 0.046, y, n, t, pin < 0 ? -1 : 1, K); pen.c = C;
}
// Three butt hinges, painted over more than once: the barrel stands clear of the edge, its leaf shows as a low step
function hinged(pen, h, t, pin, C, v, s0) {
  const f = pin < 0 ? -1 : 1, z = pin + f * 0.0015; for (const [y, k] of [[0.21, 0], [h / 2, 1], [h - 0.20, 2]]) { paint(pen, soiled(C, 0.12), v + k * 0.2, 100); pen.box(-0.0012, y - 0.045, -t + 0.006, 0.0004, y + 0.045, t - 0.0045, { r: 0.0006, skip: 'R', g: 1 });
    for (let i = 0; i < 5; i++) { const a = y - 0.045 + i * 0.018, rub = hash(i, k, s0); if (rub > 0.86) pen.mat(M.METAL, '#b39a66', 7, 130); else paint(pen, soiled(C, 0.10 + 0.15 * rub), v + i * 0.1, 105); pen.rod([-0.0036, a + 0.0004, z], [-0.0036, a + 0.0176, z], 0.0056, { n: 16, caps: true }); } paint(pen, soiled(C, 0.2), v + 0.3, 100); for (const q of [-1, 1]) pen.ball(-0.0036, y + q * 0.0485, z, 0.0042, { n: 14 }); }
}
// Plate, keyhole and knob on both faces; brass that hands have kept bright in the middle and that has gone brown at the rim
function lock(pen, x, y, t, w, no, K) {
  for (const f of [1, -1]) pen.at({ p: [x, 0, f * t], yaw: f < 0 ? PI : 0 }, () => {
    pen.mat(M.METAL, BRASS, byte(K()), 96); const a = y - 0.112, b = y + 0.062; plate(pen, 0.0235, a, b, 0.0024, K() * 9);
    pen.mat(M.METAL, '#6f5a35', 5, 110); for (const q of [a + 0.011, b - 0.011]) { pen.at({ p: [0, q, 0.0024], tilt: PI / 2 }, () => pen.lathe(0, 0, [[0.0040, 0], [0.0036, 0.0007], [0.0018, 0.0011], [0, 0.0012]], { n: 18 })); const c = K() * 3, A = cos(c) * 0.0034, D = sin(c) * 0.0034; pen.mat(M.PAINT, '#1c160e', 3, 10); pen.quad([-A + D * 0.16, q - D - A * 0.16, 0.0036], [A + D * 0.16, q + D - A * 0.16, 0.0036], [A - D * 0.16, q + D + A * 0.16, 0.0036], [-A - D * 0.16, q - D + A * 0.16, 0.0036], [0, 0, 1]); pen.mat(M.METAL, '#6f5a35', 5, 110); }
    if (!no) { pen.mat(M.PAINT, '#0d0a07', 3, 0); const c = y - 0.064, o = pen.v(0, c, 0.00262, 0, 0, 1), B = pen.n; for (let i = 0; i <= 20; i++) { const g = -0.35 * PI + 1.7 * PI * i / 20 + 0; pen.v(-0.0034 * cos(g), c + 0.0034 * sin(g) + 0.001, 0.00262, 0, 0, 1); } for (let i = 0; i < 20; i++) pen.tri(o, B + i, B + i + 1); pen.quad([-0.0014, c - 0.0100, 0.00262], [0.0014, c - 0.0100, 0.00262], [0.0011, c, 0.00262], [-0.0011, c, 0.00262], [0, 0, 1]); }
    pen.mat(M.METAL, BRASS, byte(K()), 64); pen.at({ p: [0, y, 0.0024], tilt: PI / 2 }, () => pen.lathe(0, 0, [[0.0165, 0], [0.0160, 0.0022], [0.0105, 0.0048], [0.0088, 0.0070], [0.0084, 0.0200], [0.0098, 0.0245], [0.0172, 0.0272], [0.0242, 0.0330], [0.0270, 0.0405], [0.0258, 0.0475], [0.0196, 0.0532], [0.0090, 0.0562], [0, 0.0568]], { n: 40, dim: (q, v) => (v < 0.008 ? 0.62 : v < 0.026 ? 0.74 : 0.80 + 0.28 * (v - 0.026) / 0.03) }));
  });
  pen.mat(M.METAL, '#8a7246', 5, 105); pen.box(w + 0.0001, y - 0.078, -0.0105, w + 0.0007, y + 0.060, 0.0105); pen.mat(M.PAINT, '#15100a', 3, 0); if (no) pen.quad([w + 0.0009, y - 0.012, -0.006], [w + 0.0009, y - 0.012, 0.006], [w + 0.0009, y + 0.012, 0.006], [w + 0.0009, y + 0.012, -0.006], [1, 0, 0]); else { pen.mat(M.METAL, BRASS, 5, 70); pen.box(w, y - 0.011, -0.0055, w + 0.0065, y + 0.011, 0.0055, { r: 0.002 }); }
}
// A plate that faces the front: X half its width, from a to b, with round corners and a soft edge, brown towards its rim
function plate(pen, X, a, b, d, s) {
  const C = pen.c, rc = 0.007, n = 7, cx = [[X - rc, b - rc, 0], [-X + rc, b - rc, 1], [-X + rc, a + rc, 2], [X - rc, a + rc, 3]], ring = i => cx.flatMap(([x, y, q]) => Array.from({ length: n + 1 }, (_, j) => { const g = (q + j / n) * PI / 2, r = max(rc - i, 0.0002); return [x + cos(g) * r, y + sin(g) * r, cos(g), sin(g)]; })), R = [[0, 0, 1, 0, 0.45], [0, d - 0.0012, 0.95, 0.3, 0.50], [0.0004, d - 0.0004, 0.7, 0.7, 0.72], [0.0014, d, 0, 1, 0.62], [0.0060, d, 0, 1, 0.80]], m = 4 * (n + 1), B = pen.n;
  for (const [i, z, o, f, k] of R) for (const p of ring(i)) { pen.c = C.map((v, q) => v * (k + 0.16 * (N(p[0] * 210, p[1] * 120, s) - 0.5)) * (q === 2 ? 0.9 + 0.1 * k : 1)); pen.v(p[0], p[1], z, p[2] * o, p[3] * o, f, p[1], p[0]); } for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < m; j++) pen.four(B + i * m + j, B + i * m + (j + 1) % m, B + (i + 1) * m + (j + 1) % m, B + (i + 1) * m + j);
  const g = pen.n, last = B + (R.length - 1) * m; for (let i = 0; i <= 12; i++) { const y = a + 0.006 + (b - a - 0.012) * i / 12; pen.c = C.map(v => v * (0.84 + 0.20 * bell(y, b - 0.062, 0.04) + 0.12 * (N(3, y * 90, s) - 0.5))); pen.v(0, y, d, 0, 0, 1, y, 0); } for (let j = 0; j < m; j++) { const q = (j + 1) % m, y = (pen.pos ? 0 : 0) + 0, idx = k => { const p = ring(0.006)[k], e = round(max(0, min(1, (p[1] - a - 0.006) / (b - a - 0.012))) * 12); return g + e; }; void y; pen.tri(last + j, last + q, idx(j)); if (idx(j) !== idx(q)) pen.tri(last + q, idx(q), idx(j)); } pen.c = C;
}
// A barrel bolt that holds the second leaf at the floor (n 1) or at the head (n -1); f: the face it sits on
function bolt(pen, x, y, n, t, f, K) {
  pen.at({ p: [x, y, f * t], yaw: f < 0 ? PI : 0 }, () => { pen.mat(M.METAL, '#9a7f4c', byte(K()), 100); pen.box(-0.0125, min(0, n * 0.115), 0, 0.0125, max(0, n * 0.115), 0.0017, { r: 0.0007, skip: 'B' }); for (const q of [0.016, 0.060, 0.100]) pen.box(-0.0095, n * q - 0.006, 0.0016, 0.0095, n * q + 0.006, 0.0112, { r: 0.002, skip: 'B' }); pen.mat(M.METAL, '#b79a63', byte(K()), 70); pen.rod([0, -n * 0.028, 0.0062], [0, n * 0.104, 0.0062], 0.0042, { n: 16, caps: true }); pen.at({ p: [0, n * 0.080, 0.0100], tilt: PI / 2 }, () => pen.lathe(0, 0, [[0.0022, 0], [0.0022, 0.005], [0.0046, 0.0078], [0.0050, 0.0104], [0.0030, 0.0126], [0, 0.0130]], { n: 18 })); });
}
export const joinery = { frame, foot, panels, leaf, window, old: OLD };
