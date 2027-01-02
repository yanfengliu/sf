// The table in the kitchen of the flat on the afternoon of the Mid-Autumn Festival: a tin of mooncakes, tea, fruit, and what a family leaves lying about between all that. Frame of the table: x to its right (towards the hall), y up, z to its front (towards the sink), metres.
// The daughter sits at the back: x 0.075 to 0.475, z -0.375 to -0.075 stays free for her plate, her mooncake and her knife (../../assets/folk/act draws them).
import { draped } from '../draped.js';
import { strap, through, tube } from '../forms.js';
import { lay } from '../laid.js';
import { M, byte } from '../looks.js';
import { blend } from '../pen.js';
import { drawing, folded, onLid, roundTin } from './paper.js';

const { PI, sin, cos, min, max, abs, hypot, sqrt } = Math, TAU = 2 * PI, clamp = (v, a = 0, b = 1) => max(a, min(b, v)), step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, bell = (t, m, w) => Math.exp(-(((t - m) / w) ** 2));
const china = (b, c, s = 24) => b.pen.mat(M.CHINA, c, byte(b.R()), s), stuff = (b, c, g = 90) => b.pen.mat(M.PLASTIC, c, byte(b.R()), g), steel = (b, c = '#c9cccc', r = 50) => b.pen.mat(M.METAL, c, byte(b.R()), r);

// ---- mooncakes. 7 cm wide, 3.8 cm high: a golden crust pressed in a wooden mould, brushed with egg, inside dark lotus paste and the yolk of a salted duck egg. The same size as the one that is being cut (../../assets/folk/act).
export const CAKE = { r: 0.035, h: 0.038, yolk: 0.011, crust: 0.0026 };
const SIDE = a => 1 - 0.045 * abs(cos(a * 10)) ** 0.6, GOLD = '#c98b3f', BAKED = '#8f4d1d';
// What the mould has pressed into the top: a rim, twelve petals, a ring, a sign of four strokes in the middle. k: 0 middle to 1 rim. -> height, 0 to 1
const mould = (k, a) => max(bell(k, 0.88, 0.055), step(0.10, 0.03, abs(k - 0.62 - 0.10 * cos(a * 12))) * 0.85, bell(k, 0.40, 0.035) * 0.9, k < 0.34 ? step(0.055, 0.02, min(abs(k * sin(a)), abs(k * cos(a)), abs(k - 0.24) + 0.02)) * 0.8 : 0);
// A whole one. a0: how it is turned
export function mooncake(b, x, y, z, a0 = 0, { tilt = 0, s = 1 } = {}) {
  const { pen } = b; if (pen.lod > 1) return; const r = CAKE.r * s, h = CAKE.h * s, n = pen.lod ? 40 : 120, tone = (v, up) => blend(blend(GOLD, '#e0b064', 0.35 * (1 - v)), BAKED, clamp(up * (0.25 + 0.75 * v)));
  pen.at({ p: [x, y, z], yaw: a0, tilt }, () => {
    stuff(b, GOLD, 120); const put = (k, a, v, hgt, nn, t) => { pen.c = t; return pen.v(cos(a) * k, hgt, sin(a) * k, ...nn, a * r, v); };
    { const P = [[0.90, 0], [0.985, 0.003 * s], [1, 0.010 * s], [1.002, h * 0.55], [0.995, h - 0.006 * s], [0.965, h - 0.002 * s], [0.93, h]], B = []; for (let i = 0; i < P.length; i++) { const row = []; for (let j = 0; j <= n; j++) { const a = j / n * TAU, e = 0.004, k = P[i][0] * r * SIDE(a), g = (SIDE(a + e) - SIDE(a - e)) / 2 / e, u = P[max(0, i - 1)], w = P[min(P.length - 1, i + 1)], ny = -(w[0] - u[0]) * r, nr = w[1] - u[1], l = hypot(ny, nr) || 1; row.push(put(k, a, P[i][1], P[i][1], [(cos(a) + g * sin(a)) * nr / l, ny / l, (sin(a) - g * cos(a)) * nr / l], tone(P[i][1] / h * 0.8, 0.35 + 0.5 * step(0.5, 1, P[i][1] / h) + 0.12 * sin(a * 3 + x * 90)))); } B.push(row); } for (let i = 0; i + 1 < B.length; i++) for (let j = 0; j < n; j++) pen.four(B[i][j], B[i][j + 1], B[i + 1][j + 1], B[i + 1][j]); }
    const m = pen.lod ? 10 : 34, up = 0.0016 * s, H = (k, a) => h + up * mould(k, a) - 0.0008 * s, B = []; for (let i = 0; i <= m; i++) { const k = 0.93 * (1 - i / m), row = []; for (let j = 0; j <= n; j++) { const a = j / n * TAU, e = 0.012, q = max(k, 1e-3), dk = (H(min(0.93, k + e), a) - H(max(0, k - e), a)) / (2 * e * r), da = (H(k, a + e) - H(k, a - e)) / (2 * e * q * r), v = mould(k, a); row.push(put(k * r * SIDE(a), a, k, H(k, a), [-dk * cos(a) + da * sin(a), 1, -dk * sin(a) - da * cos(a)], tone(1, 0.20 + 0.72 * v + 0.08 * sin(a * 2 + x * 70 + k * 5)))); } B.push(row); } for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) pen.four(B[i][j], B[i][j + 1], B[i + 1][j + 1], B[i + 1][j]);
  });
  pen.can([x, y, z], [x, y + h * 0.98, z], r * 0.95, 1);
}
// A wedge of one: an eighth, its tip at x, z, its rim towards a. Crust, paste and yolk as the knife has left them.
export function wedge(b, x, y, z, a = 0, { part = 1 / 8, tip = 0 } = {}) {
  const { pen } = b; if (pen.lod > 1) return; const { r, h, yolk, crust } = CAKE, A = part * TAU / 2, n = pen.lod ? 6 : 14, seed = b.R() * 9;
  pen.at({ p: [x, y, z], yaw: -a, roll: tip }, () => {
    // the two cut faces, each a grid whose corners know what they are made of
    const nu = pen.lod ? 12 : 44, nv = pen.lod ? 12 : 44; for (const e of [-1, 1]) { const c = cos(A * e), s = sin(A * e), B = []; stuff(b, '#5a2f16', 120); for (let j = 0; j <= nv; j++) { const row = []; for (let i = 0; i <= nu; i++) { const u = i / nu * r * 0.985, v = j / nv * h, d = hypot(u, v - h * 0.5), t = min(r * 0.985 - u, v, h - v), w = 0.0006 * sin(u * 900 + seed + v * 500), ring = d + w, col = t < crust + w ? blend('#b97a36', '#dca45a', clamp(t / crust)) : ring < yolk - 0.0008 ? blend('#e2801c', '#f2a63a', clamp(0.5 + 0.5 * sin(u * 1300 + v * 900 + seed))) : ring < yolk + 0.0004 ? '#b4560f' : blend('#4a2410', '#6b3a1c', clamp(0.5 + 0.5 * sin(u * 700 - v * 1100 + seed * 3))); pen.c = typeof col === 'string' ? hex(col) : col; row.push(pen.v(c * u, v, s * u, -s * e, 0.05 * sin(u * 2000), c * e, u, v)); } B.push(row); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) pen.four(B[j][i], B[j][i + 1], B[j + 1][i + 1], B[j + 1][i]); }
    // the crust outside, and the top
    stuff(b, GOLD, 110); const P = [[0.93, 0], [0.99, 0.004], [1, h * 0.5], [0.99, h - 0.005], [0.94, h]], B = P.map(([k, v]) => Array.from({ length: n + 1 }, (_, j) => { const q = -A + 2 * A * j / n, m = k * r * SIDE(q + 0.3); pen.c = blend(GOLD, BAKED, 0.25 + 0.55 * step(0.4, 1, v / h)); return pen.v(cos(q) * m, v, sin(q) * m, cos(q), v > h * 0.9 ? 0.8 : v < 0.002 ? -0.6 : 0, sin(q), q * r, v); })); for (let i = 0; i + 1 < B.length; i++) for (let j = 0; j < n; j++) pen.four(B[i][j], B[i][j + 1], B[i + 1][j + 1], B[i + 1][j]);
    const K = pen.lod ? 4 : 16, T = Array.from({ length: K + 1 }, (_, i) => { const k = 0.94 * (1 - i / K); return Array.from({ length: n + 1 }, (_, j) => { const q = -A + 2 * A * j / n, m = mould(k, q + 0.3); pen.c = blend(GOLD, BAKED, 0.25 + 0.65 * m); return pen.v(cos(q) * k * r, h + 0.0016 * m - 0.0008, sin(q) * k * r, 0, 1, 0, k * r, q); }); }); for (let i = 0; i < K; i++) for (let j = 0; j < n; j++) pen.four(T[i][j], T[i][j + 1], T[i + 1][j + 1], T[i + 1][j]);
  }); const m = [x + cos(a) * r * 0.6, z + sin(a) * r * 0.6]; pen.small(m[0] - 0.010, y, m[1] - 0.010, m[0] + 0.010, y + h * 0.95, m[1] + 0.010);
}
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

// ---- the tin. 18.4 cm square, four places, one of them empty
const S = 0.092, squared = (k, y, w, e = 9) => ({ y, w: w * k, d: w * k, e });
export function tin(b, x, y, z, yaw) {
  const { pen } = b; if (pen.lod > 1) { b.pen.mat(M.PAINT, '#9c2a20', 3, 200); pen.at({ p: [x, y, z], yaw }, () => pen.box(-S, 0, -S, S, 0.05, S)); return; }
  pen.at({ p: [x, y, z], yaw }, () => {
    const h = 0.054; pen.mat(M.PAINT, '#98281f', byte(b.R()), 215); pen.loft([squared(1, 0, S - 0.003), squared(1, 0.0014, S), squared(1, h * 0.5, S), squared(1, h - 0.003, S)], { n: 120 }); if (!pen.lod) roundTin(b, S, h); pen.mat(M.METAL, '#c8a04a', 9, 70); pen.loft([squared(1, h - 0.0032, S + 0.0004), squared(1, h - 0.0018, S + 0.0014), squared(1, h, S + 0.0008), squared(1, h + 0.0004, S - 0.0006), squared(1, h - 0.001, S - 0.0016)], { n: 120 });
    pen.hollow(() => { pen.mat(M.METAL, '#c9a65a', 9, 85); pen.loft([squared(1, h - 0.001, S - 0.0016), squared(1, h * 0.5, S - 0.0018), squared(1, 0.012, S - 0.002)], { n: 120, inside: true }); });
    // the tray of gold-coloured foil with its four wells
    pen.mat(M.METAL, '#d8b463', 7, 60); const W = S - 0.0025, f = (u, v) => { const X = -W + 2 * W * u, Z = -W + 2 * W * v, q = max(abs(abs(X) - W / 2), abs(abs(Z) - W / 2)) / (W / 2); return [X, 0.006 + 0.021 * step(0.86, 0.98, q) + 0.0006 * sin(X * 900) * sin(Z * 900) * step(0.9, 0.5, q), Z]; }; pen.sheet(f, pen.lod ? 12 : 64, pen.lod ? 12 : 64, { turn: -1, dim: (u, v) => 0.45 + 0.55 * step(0.006, 0.027, f(u, v)[1]) });
    const at = [[-1, -1, 0.3], [1, -1, 0.9], [-1, 1, 2.1]]; for (const [i, j, a] of at) { const c = [i * W / 2, j * W / 2]; china(b, '#f3efe4', 60); for (let k = 0; k < 2; k++) pen.at({ p: [c[0], 0.0072 + 0.0004 * k, c[1]], yaw: a * 0.2 + k * 0.06 }, () => pen.quad([-0.036, 0, -0.036], [0.036, 0, -0.036], [0.036, 0, 0.036], [-0.036, 0, 0.036], [0, 1, 0])); mooncake(b, c[0] + 0.001 * sin(a * 9), 0.008, c[1] + 0.001 * cos(a * 7), a); }
    // in the empty well crumbs, and the little bag that keeps the air dry
    pen.mat(M.PAPERS, '#eef0ee', 3, 0, 0); pen.at({ p: [W / 2 + 0.006, 0.0085, W / 2 - 0.004], yaw: 0.5, tilt: 0.06 }, () => pen.soft(-0.017, 0, -0.012, 0.017, 0.0042, 0.012, { r: 0.002, n: 3, puff: 0.0008 }));
    for (const [u, v, k, l] of [[-S, 0, 0.0015, S], [S, 0, 0.0015, S]]) pen.small(u - k, 0, v - l, u + k, h, v + l); for (const e of [-1, 1]) pen.small(-S, 0, e * S - 0.0015, S, h, e * S + 0.0015); pen.small(-S + 0.004, 0, -S + 0.004, S - 0.004, 0.005, S - 0.004);
  });
}
// Its lid, face up: red lacquer, a moon, clouds and osmanthus in gold
export function lid(b, x, y, z, yaw, tilt = 0) {
  const { pen } = b, h = 0.016, w = S + 0.0022; if (pen.lod > 1) return; pen.at({ p: [x, y, z], yaw, tilt }, () => {
    pen.mat(M.PAINT, '#98281f', byte(b.R()), 215); pen.loft([squared(1, 0, w), squared(1, h - 0.004, w), squared(1, h - 0.0012, w - 0.0012), squared(1, h, w - 0.004)], { n: 120 }); pen.mat(M.PAINT, '#a32c21', byte(b.R()), 215); pen.loft([squared(1, h, w - 0.004), squared(1, h, w * 0.6), squared(1, h, 0.001)], { n: 120, cap: 'U' });
    if (!pen.lod) onLid(b, w, h); pen.small(-w + 0.002, 0, -w + 0.002, w - 0.002, h - 0.001, w - 0.002);
  });
}

// ---- things to drink and eat from
// A teacup without a handle, white with a ring of blue. fill: how full of tea, 0 to 1
// A surface whose colour changes from corner to corner: f(s, t) -> [x, y, z], col(s, t) -> colour as blend() gives it
export const brushed = (pen, f, nu, nv, col, turn = 1, place = null) => pen.sheet(f, nu, nv, { turn, uv: (s, t) => { pen.c = col(s, t); return place ? place(s, t) : [s * 0.2, t * 0.1]; } });
// Leaves and blossoms with a brush, blue under the glaze, in millimetres of the unrolled cup: [from, to, half its width]. Each cup of the set was painted by hand, so each gets its own
const sprig = R => { const o = []; for (let k = 0; k < 5; k++) { const u = (k + 0.25 * (R() - 0.5)) * 36, v = 15 + 3 * R(), e = R() < 0.5 ? -1 : 1; o.push([u, v, u + e * 13, v + 12 + 4 * R(), 0.55]); for (let i = 0; i < 5; i++) { const t = 0.15 + i * 0.19, x = u + e * 13 * t, y = v + 13 * t, a = (i & 1 ? 0.35 : 2.35) + 0.5 * (R() - 0.5), l = 6.5 + 3 * R(); o.push([x, y, x + l * cos(a) * e, y + l * 0.8 * sin(a), 1.35 + 0.5 * R()]); } } return o; };
export function teacup(b, x, y, z, fill = 0.7, { r = 0.033, h = 0.045, col = '#eceeea', band = '#2c4780', tea = '#a8621f' } = {}) {
  const { pen, R } = b; if (pen.lod > 1) return; const P = through([[r * 0.46, 0], [r * 0.50, 0.0008], [r * 0.50, 0.0042], [r * 0.62, 0.0060], [r * 0.84, h * 0.36], [r * 0.96, h * 0.72], [r, h - 0.0008]], 3), I = [[r, y + h - 0.0008], [r - 0.0009, y + h], [r - 0.0022, y + h - 0.0012], [r * 0.90, y + h * 0.70], [r * 0.77, y + h * 0.38], [r * 0.45, y + 0.0085], [0, y + 0.0070]], near = pen.fine > 0, n = near ? 148 : 52, a0 = R() * 6; china(b, col, 20);
  const S = near ? sprig(R) : [], white = pen.c, ink = blend(band, band, 0), w = 180, at = t => { const q = t * (P.length - 1), i = min(P.length - 2, q | 0), k = q - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k]; };
  const paint = (s, t) => { const v = at(t)[1] * 1000, H = h * 1000, u = s * w; let k = max(0.92 * step(0.55, 0.25, abs(v - H * 0.93)), 0.75 * step(0.45, 0.2, abs(v - H * 0.885)), 0.85 * step(0.6, 0.3, abs(v - 7.4))); for (const [x0, y0, x1, y1, q] of S) for (const o of [0, -w, w]) { const dx = x1 - x0, dy = y1 - y0, X = u + o - x0, e = clamp((X * dx + (v - y0) * dy) / (dx * dx + dy * dy)), m = Math.hypot(X - e * dx, v - y0 - e * dy), b = q * (q < 1 ? 1 : 2.2 * Math.sqrt(e) * (1 - e) + 0.12); k = max(k, (0.62 + 0.3 * sin(x0 * 3 + y0)) * step(b + 0.5, b - 0.3, m)); } return white.map((c, i) => c + (ink[i] - c) * k); };
  brushed(pen, (s, t) => { const [q, v] = at(t), a = a0 + s * 2 * PI; return [x + cos(a) * q, y + v, z + sin(a) * q]; }, n, near ? 46 : 14, paint, -1); pen.c = white; pen.hollow(() => pen.lathe(x, z, through(I, 3), { n: near ? 96 : 52, dim: (_, v) => 1 - 0.5 * clamp((y + h - v) / h) ** 0.8 }));
  if (fill) { const v = y + 0.008 + (h - 0.014) * fill, q = r * (0.45 + 0.47 * clamp((v - y - 0.006) / (h - 0.008)) ** 0.7); stuff(b, tea, 250); pen.disc(x, v, z, q, 1, 40); } pen.can([x, y, z], [x, y + h * 0.9, z], r * 0.8, 2);
}
// A little fork with two teeth, for cake. It lies on y at the handle and on y1 at the teeth
export function fork(b, x, y, z, a, y1 = y) { const { pen } = b; if (pen.lod) return; const c = cos(a), s = sin(a), P = (d, v, e = 0) => [x + c * d - s * e, v, z + s * d + c * e], m = (y + y1) / 2; steel(b); strap(pen, through([P(-0.060, y + 0.0012), P(-0.045, y + 0.0014), P(-0.010, m + 0.0016), P(0.018, y1 + 0.0030), P(0.030, y1 + 0.0030)], 6), [-s, 0, c], through([[0.0036], [0.0042], [0.0018], [0.0020], [0.0042]], 6).map(v => v[0]), 0.0006, { n: 12, e: 3 }); for (const e of [-1, 1]) tube(pen, through([P(0.029, y1 + 0.0030, e * 0.0030), P(0.040, y1 + 0.0024, e * 0.0034), P(0.056, y1 + 0.0012, e * 0.0030)], 4), [...Array(6).fill(0.0008), 0.0006, 0.0004, 0.0003], 8); }
// Fruit that the food of other tables does not have
// A pomelo: as big as a head, wider below, yellow-green, its skin full of pores
export function pomelo(b, x, y, z, { r = 0.082, lean = 0.10, turn = 0.6 } = {}) {
  const { pen, R } = b; if (pen.lod > 1) { stuff(b, '#c3c25a', 60); pen.ball(x, y + r, z, r, { n: 10 }); return; } const nu = pen.lod ? 24 : 84, nv = pen.lod ? 14 : 56, seed = R() * 9, scars = Array.from({ length: pen.lod ? 0 : 26 }, (_, i) => [R() * TAU, 0.16 + 0.72 * R(), i < 3 ? 0.10 + 0.10 * R() : 0.022 + 0.035 * R()]), prof = t => { const q = sin(t * PI), up = step(0.42, 1, t); return [q ** 0.94 * (1 - 0.30 * up * up), -cos(t * PI) * (1 + 0.20 * up) - 0.05 * bell(t, 1, 0.035)]; };
  pen.at({ p: [x, y + r * 0.985, z], yaw: turn, tilt: lean }, () => { stuff(b, '#cbc27a', 14); pen.s[0] = 251; const P = (i, j) => { const a = i / nu * TAU, t = j / nv, [q, v] = prof(t), k = 1 + 0.010 * sin(a * 2 + seed) * q + 0.007 * sin(a * 3 - t * 9 + seed * 2) * q; return [cos(a) * q * k * r, v * r, sin(a) * q * k * r]; }, B = []; for (let j = 0; j <= nv; j++) { const row = []; for (let i = 0; i <= nu; i++) { const a = i / nu * TAU, t = j / nv, p = P(i, j), u = P(i + 0.2, j).map((v, k) => v - P(i - 0.2, j)[k]), w = P(i, min(nv, j + 0.2)).map((v, k) => v - P(i, max(0, j - 0.2))[k]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = hypot(...n), f = n[0] * p[0] + n[1] * p[1] + n[2] * p[2] < 0 ? -1 : 1; n = l > 1e-12 ? n.map(v => v * f / l) : [0, j ? 1 : -1, 0]; const m = clamp(0.45 + 0.35 * sin(a + seed) + 0.18 * sin(a * 3 + t * 6) + 0.30 * step(0.6, 1, t)); const scar = scars.reduce((o, [sa, st, sr]) => max(o, 1 - step(sr * 0.35, sr, hypot(sin((a - sa) / 2) * 2 * sin(t * PI), (t - st) * PI))), 0); pen.c = blend(blend('#d6c470', '#a9b257', m), '#8d7346', 0.55 * scar).map(v => v * (1 - 0.45 * bell(t, 1, 0.03)) * (0.955 + 0.09 * R())); row.push(pen.v(...p, ...n, a * r, t * PI * r)); } B.push(row); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) pen.four(B[j][i], B[j][i + 1], B[j + 1][i + 1], B[j + 1][i]);
    const top = prof(1)[1] * r; if (!pen.lod) { pen.mat(M.WOOD, '#6a6a3c', 3, 20); tube(pen, through([[0, top - 0.003, 0], [0.001, top + 0.006, 0.001], [0.004, top + 0.014, 0.002]], 4), 0.0030, 8); for (const [a, l] of [[0.4, 0.060], [2.3, 0.048]]) { pen.mat(M.LEAF, '#4d6b2f', 3, 0); const c = cos(a), s = sin(a); pen.sheet((u, v) => { const d = 0.004 + l * u, w = 0.016 * sin(PI * min(1, u * 0.94 + 0.05)) ** 0.8, e = (v - 0.5) * 2; return [c * d - s * e * w, top + 0.010 + 0.016 * sin(u * 2.4) - 0.010 * u * u + 0.003 * e * e, s * d + c * e * w]; }, 12, 6, { two: true, uv: (u, v) => [u * l, v * 0.03] }); } } });
  pen.small(x - r * 0.66, y, z - r * 0.66, x + r * 0.66, y + r * 1.5, z + r * 0.66); pen.small(x - r * 0.40, y + 0.002, z - r * 0.40, x + r * 0.40, y + r * 0.4, z + r * 0.40);
}
// A star fruit on its side: five ribs, waxy yellow with green edges. yaw: where it points
export function starfruit(b, x, y, z, yaw, { l = 0.105, r = 0.030, roll = 0.31, ripe = 0.6 } = {}) {
  const { pen } = b; if (pen.lod > 1) return; const nu = pen.lod ? 30 : 90, nv = pen.lod ? 8 : 26, star = a => { const q = abs(((a / TAU * 5) % 1 + 1) % 1 - 0.5) * 2; return 0.42 + 0.58 * step(0.20, 1.0, q) ** 1.15; }; pen.at({ p: [x, y + r * 0.84, z], yaw }, () => { stuff(b, '#d8c648', 150); const P = (i, j) => { const a = i / nu * TAU + roll, t = j / nv, e = sin(PI * (0.06 + 0.90 * t)) ** 0.62, k = r * e * star(i / nu * TAU); return [(t - 0.5) * l, cos(a) * k, sin(a) * k]; }, B = []; for (let j = 0; j <= nv; j++) { const row = []; for (let i = 0; i <= nu; i++) { const p = P(i, j), u = P(i + 0.3, j).map((v, k) => v - P(i - 0.3, j)[k]), w = P(i, min(nv, j + 0.3)).map((v, k) => v - P(i, max(0, j - 0.3))[k]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const o = n[1] * p[1] + n[2] * p[2] < 0 ? -1 : 1; n = n.map(v => v * o); const q = star(i / nu * TAU); pen.c = blend(blend('#e0c94a', '#c3bf48', 1 - ripe), '#8fa03a', step(0.90, 1.0, q) * 0.8 + 0.25 * abs(j / nv - 0.5)); row.push(pen.v(...p, ...n, j / nv * l, i / nu * 0.19)); } B.push(row); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) pen.four(B[j][i], B[j][i + 1], B[j + 1][i + 1], B[j + 1][i]); pen.small(-l * 0.36, -r * 0.5, -r * 0.5, l * 0.36, r * 0.5, r * 0.5); });
}
// A slice of it: a star, pale and wet, with the skin as a darker line round it
function star(b, x, y, z, a, tilt = 0, r = 0.029) {
  const { pen } = b; if (pen.lod > 1) return; pen.at({ p: [x, y, z], yaw: a, tilt }, () => { const n = pen.lod ? 30 : 80, t = 0.0045, q = i => { const e = i / n * TAU, w = abs(((i / n * 5) % 1 + 1) % 1 - 0.5) * 2; return [cos(e), sin(e), r * (0.44 + 0.56 * step(0.16, 1, w) ** 1.1)]; };
    for (const [h, up] of [[t, 1], [0, -1]]) { stuff(b, '#e3d98e', 190); const o = pen.v(0, h, 0, 0, up, 0, 0, 0), B = pen.n; for (const [k, c] of [[0.34, '#e9e2ac'], [0.90, '#e0d47c'], [1, '#c2b23f']]) { pen.c = blend(c, c, 0); for (let i = 0; i <= n; i++) { const [u, v, R] = q(i); pen.v(u * R * k, h, v * R * k, 0, up, 0, u * R * k, v * R * k); } } for (let i = 0; i < n; i++) { const e = [o, B + i, B + i + 1]; if (up > 0) pen.tri(e[0], e[2], e[1]); else pen.tri(...e); for (let j = 0; j < 2; j++) { const s = B + j * (n + 1) + i, f = [s, s + 1, s + n + 2, s + n + 1]; pen.four(...(up > 0 ? f : f.reverse())); } } }
    stuff(b, '#c9b940', 170); const B = pen.n; for (const h of [0, t]) for (let i = 0; i <= n; i++) { const [u, v, R] = q(i); pen.v(u * R, h, v * R, u, 0, v, i * 0.002, h); } for (let i = 0; i < n; i++) pen.four(B + i, B + n + 1 + i, B + n + 2 + i, B + i + 1); });
}
// A bunch of dark grapes that lies over whatever is below. list: how many rows
export function grapes(b, x, y, z, yaw, { n = 34, l = 0.13, w = 0.046 } = {}) {
  const { pen, R } = b; if (pen.lod > 1) return; pen.at({ p: [x, y, z], yaw }, () => { const put = []; for (let tries = 0; tries < 900 && put.length < n; tries++) { const t = R(), u = (t - 0.5) * l, k = w * (0.35 + 0.65 * sin(PI * (0.16 + 0.72 * t))), v = (R() * 2 - 1) * k, r = 0.0088 + 0.0014 * R(); let h = r; for (const q of put) { const d = hypot(q[0] - u, q[2] - v), e = (q[3] + r) * 0.97; if (d < e) h = max(h, q[1] + sqrt(e * e - d * d)); } if (h < 0.046) put.push([u, h, v, r]); } for (const [u, h, v, r] of put) { stuff(b, blend('#2a1626', '#4f2440', R()), 130); pen.ball(u, h, v, r, { n: pen.lod ? 8 : 16, ry: r * 1.04 }); } if (!pen.lod) { pen.mat(M.WOOD, '#7c7a3e', 3, 20); tube(pen, through([[-l * 0.55, 0.024, 0], [-l * 0.2, 0.034, 0.004], [l * 0.1, 0.030, -0.002]], 5), 0.0017, 7); tube(pen, through([[-l * 0.50, 0.026, -0.018], [-l * 0.55, 0.024, 0], [-l * 0.60, 0.022, 0.016]], 4), 0.0022, 7); } pen.small(-l * 0.36, 0, -w * 0.5, l * 0.36, 0.030, w * 0.5); });
}
// A telephone that lies on its back: dark glass in a soft sleeve
export function phone(b, x, y, z, yaw, col = '#8a9a92') { const { pen } = b; if (pen.lod > 1) return; pen.at({ p: [x, y, z], yaw }, () => { stuff(b, col, 30); pen.loft([{ y: 0, w: 0.0355, d: 0.0740, e: 9 }, { y: 0.0015, w: 0.0372, d: 0.0757, e: 9 }, { y: 0.0085, w: 0.0372, d: 0.0757, e: 9 }, { y: 0.0098, w: 0.0365, d: 0.0750, e: 9 }, { y: 0.0098, w: 0.0352, d: 0.0737, e: 9 }, { y: 0.0090, w: 0.0350, d: 0.0735, e: 9 }], { n: 96 }); stuff(b, '#0c0d10', 250); pen.loft([{ y: 0.0091, w: 0.0350, d: 0.0735, e: 9 }, { y: 0.0092, w: 0.018, d: 0.040, e: 6 }, { y: 0.0092, w: 0.001, d: 0.001 }], { n: 96, cap: 'U' }); pen.small(-0.036, 0, -0.0745, 0.036, 0.009, 0.0745); }); }
// A wax crayon in its paper
export function crayon(b, x, y, z, a, col) { const { pen } = b; if (pen.lod) return; const c = cos(a), s = sin(a), p = t => [x + c * t, y + 0.0040, z + s * t]; pen.mat(M.PAPERS, blend(col, '#ffffff', 0.12), byte(b.R()), 0, 0); pen.rod(p(-0.036), p(0.026), 0.0040, { n: 14 }); stuff(b, col, 40); pen.rod(p(0.026), p(0.031), 0.0037, { n: 14 }); pen.rod(p(0.031), p(0.0385), 0.0034, { n: 14, r1: 0.0013 }); pen.disc(...p(-0.036), 0.001, 1, 6); pen.rod(p(-0.0385), p(-0.036), 0.0036, { n: 14, caps: true }); }

// ---- the table itself. cover, cloth: how a table of pieces.js is covered
export function feast(b, { cover, cloth }) {
  const { pen, h, w, d } = b, T = draped('supper'), y = h + (T ? 0.005 : 0.0098); cloth(b, '#efe7d2', 2, '#93a283'); if (T) T.draw(pen); /* laid over this very table beforehand (../draped.js) */ else cover(b, -w / 2 - 0.006, w / 2 + 0.006, -d / 2 - 0.006, d / 2 + 0.006, h + 0.008, h - 0.19, 0.001, '', 0.004); if (pen.lod > 1) return;
  tin(b, 0.428, y, 0.060, 0.13); lid(b, 0.300, y, 0.255, -0.30);
  // for grandmother a piece has been put aside already
  lay.plate(b, -0.060, y, -0.030, 0.062, '#eef0ea'); wedge(b, -0.074, y + 0.0056, -0.034, 0.35); fork(b, -0.046, y + 0.0070, -0.060, 2.7, y + 0.0056);
  teacup(b, -0.010, y, -0.190, 0.72); teacup(b, 0.205, y, 0.085, 0.45); teacup(b, -0.175, y, 0.060, 0.80);
  // plates nobody has needed yet
  for (let i = 0; i < 4; i++) lay.plate(b, -0.190 + 0.0014 * (i % 2), y + i * 0.0052, -0.245 + 0.0012 * (i % 3), 0.062, '#eef0ea'); for (const [u, v, a] of [[-0.190, -0.238, 0.5], [-0.184, -0.252, 0.8], [-0.196, -0.246, 0.15]]) fork(b, u, y + 0.0230, v, a, y + 0.0216);
  pomelo(b, -0.405, y, -0.190); lay.plate(b, -0.375, y, 0.045, 0.118, '#dfe6e6'); starfruit(b, -0.420, y + 0.0062, 0.016, 1.25, { roll: 0.9, ripe: 0.3, l: 0.096, r: 0.034 }); star(b, -0.330, y + 0.0068, 0.000, 0.3); star(b, -0.352, y + 0.0100, -0.018, 1.0, 0.10); star(b, -0.322, y + 0.0112, 0.028, 2.1, -0.12); star(b, -0.372, y + 0.0074, 0.002, 0.7, 0.05); grapes(b, -0.368, y + 0.0060, 0.085, 0.25, { n: 30, l: 0.12, w: 0.036 });
  phone(b, 0.020, y, -0.300, 0.35);
  // the boy has been drawing here: a rabbit that pounds herbs in the moon; beside it the upper half of a page somebody has read
  if (!pen.lod) { drawing(b, 'moonrabbit', 0.020, y, 0.212, 0.06); folded(b, 'front', -0.362, y, 0.268, -0.07, true); }
  for (const [u, v, a, c] of [[0.128, 0.135, 0.5, '#d8a21c'], [0.150, 0.300, -0.4, '#c33a2c'], [0.060, 0.335, 0.1, '#3f74b0'], [-0.070, 0.345, 2.9, '#3f8a4a'], [0.164, 0.165, 1.1, '#8a5a34']]) crayon(b, u, y + 0.0012, v, a, c);
}
