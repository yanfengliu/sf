// What stands on Union Square besides column, trees and paving: four pavilions of white steel in the corners, the canopy over the stage, four light columns of red granite, lamps with white discs,
// painted hearts on their blocks of granite, tables and parasols, rails. Places and heights: laser scan of 2023 (union-plan.js); shapes from photographs of 2009 to 2026. The hearts wear patterns of my own.
import { STY, ball, letters, plain, shade, win } from '../../src/world/assets/landmarks/kit.js';
import { bounds, ccw, offset, rect } from '../../src/world/assets/landmarks/mesh.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { body, limb, sculpt, twin } from './sculpt.js';
import { AT, CAFES, DISCS, FAN, HEARTS, MASTS, PAVILIONS, PLINTHS, SE, TABLES, TURN } from './union-plan.js';

plain('usTube', 'concrete', { always: true, weather: [0, 0, 0, 0] });
plain('usPaint', 'metal', { weather: [0.05, 0.14, 0.05, 0] });
plain('usStone', 'concrete', { weather: [0.1, 0.12, 0.08, 0] });
win('usCafe', { cell: [1.5, 2.8], open: [0.02, 0.015, 0.98, 0.985], depth: 0.05, panes: [1, 3], bar: [0.05, 0.05], glass: '#26302e', shine: 0.4, frame: '#a9ada8', blinds: 0, lit: 1, rough: 0.08, kind: 'metal', weather: [0.03, 0.05, 0.02, 0] });
const { PI, abs, atan2, ceil, cos, floor, hypot, max, min, sin } = Math, clamp = (x, a, b) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const WHITE = 0xb9bbb5, STEEL = 0x858b8a, BLACK = 0x2c3134, WARM = 0x9a8671, RED = 0x75402f;
const sides = list => [[0, 1], [1, 0], [0, -1], [-1, 0]].flatMap(([a, b]) => list.map(([d, l]) => [a * d + b * l, b * d - a * l])); // an outline with four like sides: points [out, along], left to right seen from outside
const smooth = (P, n) => P.slice(0, -1).flatMap((b, i) => { const a = P[i - 1] ?? b, c = P[i + 1], d = P[i + 2] ?? c; return Array.from({ length: n }, (_, k) => { const t = k / n; return [0, 1].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)); }); }).concat([P.at(-1)]);
const orb = (G, x, y, z, r, seg, near) => near ? ball(G, x, y, z, r, seg) : G.lathe(x, z, [[0, y - r], [r * 0.84, y - r * 0.5], [r * 0.84, y + r * 0.5], [0, y + r]], 6, { smooth: true });
const walkway = u => 23.07 - (u + 42) * 0.0108;

// Pavilion: posts, a girder along the edge, slats across; the roof rises a little towards the plaza. The low roof beside it covers the way behind.
function pavilion(G, W, S, f, { street, curve, low }, near) {
  const up = u => 27.42 + clamp((53.5 - abs(u)) / 11.5, 0, 1) * 0.3, O = [...street, ...smooth(curve, near ? 5 : 2).slice(1, -1)], [u0, v0, u1, v1] = bounds(O), m = [(u0 + u1) / 2, (v0 + v1) / 2], paint = c => G.use(c, { sty: STY.usPaint, rough: 0.5, seed: 2 });
  paint(WHITE); for (let i = 0; i < O.length; i++) { const a = O[i], b = O[(i + 1) % O.length]; G.beam(a[0], up(a[0]) - 0.17, a[1], b[0], up(b[0]) - 0.17, b[1], 0.13, 0.34, 0, 1, 0, true); }
  const cross = v => { const L = []; O.forEach((a, i) => { const b = O[(i + 1) % O.length]; if (a[1] <= v !== b[1] <= v) L.push(a[0] + (b[0] - a[0]) * (v - a[1]) / (b[1] - a[1])); }); return L.sort((p, q) => p - q); };
  S.use(shade(WHITE, 0.96)); for (let v = v0 + 0.3; v < v1 - 0.1; v += 0.42) { const L = cross(v); for (let i = 0; i + 1 < L.length; i += 2) if (L[i + 1] - L[i] > 0.3) S.seg(...f.w(L[i], up(L[i]) - 0.01, v), ...f.w(L[i + 1], up(L[i + 1]) - 0.01, v), 0.05); }
  const posts = [...street, ...street.flatMap((a, i) => { const b = street[i + 1]; return b && hypot(b[0] - a[0], b[1] - a[1]) > 8 ? [[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]] : []; }), ...curve.slice(1, -1)].map(([u, v]) => { const l = hypot(m[0] - u, m[1] - v); return [u + (m[0] - u) / l * 0.6, v + (m[1] - v) / l * 0.6]; });
  paint(WHITE); W.use(WHITE); for (const [u, v] of posts) { W.seg(...f.w(u, 22.7, v), ...f.w(u, up(u) - 0.1, v), 0.085); if (near) { G.cyl(u, v, 0.15, 23.7, 23.8, 12); for (const s of [-1, 1]) G.beam(u, up(u) - 0.95, v, u + s * 0.75, up(u) - 0.3, v, 0.05, 0.07); } }
  for (const [u, v] of posts.filter((_, i) => i % 3 === 1)) { const L = cross(v); if (L.length > 1) G.beam(L[0], up(L[0]) - 0.24, v, L.at(-1), up(L.at(-1)) - 0.24, v, 0.09, 0.2); }
  // the low roof: a slab on posts
  { const [a, b, c, d] = low; paint(WHITE); G.box(a, 26.36, b, c, 26.58, d, ''); G.use(0x6c716f, { sty: STY.usPaint, rough: 0.7 }); G.box(a + 0.12, 26.3, b + 0.12, c - 0.12, 26.37, d - 0.12, 't'); paint(WHITE); const n = max(1, ceil((d - b - 0.8) / 4)); for (let i = 0; i <= n; i++) for (const u of [a + 0.4, c - 0.4]) G.cyl(u, b + 0.4 + (d - b - 0.8) * i / n, 0.07, 22.6, 26.32, near ? 10 : 4, false); }
}

// The two cafes: glass between steel, a base of black granite, a flat roof below the slats
function cafe(G, P) {
  const Q = ccw(P); G.use(BLACK, { sty: STY.usStone, rough: 0.35 }); G.prism(offset(Q, 0.04), 22.6, 23.98, { cap: true }); G.use(0xa9ada8, { sty: STY.usCafe, rough: 0.5, seed: 7 }); G.prism(Q, 23.98, 26.74, { cell: [1.5, 2.8], floors: 1, cap: false, blank: STY.usPaint });
  G.use(STEEL, { sty: STY.usPaint, rough: 0.5 }); G.sweep(Q, 0, [[0, 26.72], [0.14, 26.74], [0.14, 27.0], [0, 27.02]]); G.use(0x5c5f5e, { sty: STY.usStone, rough: 0.9 }); G.cap2(Q, 27.015);
}

// Canopy of the stage: arched ribs that reach out over it, square posts, a dark wall behind
function canopy(G, S, f, near) {
  const rib = near ? [[-22.7, 29.5], [-21.6, 29.95], [-20.2, 30.24], [-18.8, 30.38], [-17.5, 30.4], [-16.6, 30.3]] : [[-22.7, 29.5], [-20.2, 30.24], [-18.8, 30.38], [-16.6, 30.3]], use = (c, r = 0.5) => G.use(c, { sty: STY.usPaint, rough: r, seed: 5 }), n = 6, out = u => 0.75 * (1 - (u / 7.4) ** 2); use(0x9ea3a1);
  for (let i = 0; i < n; i++) { const u = -7.2 + 14.4 * i / (n - 1), e = out(u); for (let k = 0; k + 1 < rib.length; k++) { const [a, b] = rib[k], [c, d] = rib[k + 1], s = k + 2 === rib.length ? e : 0; G.beam(u, b - 0.13, a, u, d - 0.13, c + s, 0.12, 0.26, 0, 1, 0, near); } }
  const at = v => { let k = 0; while (k + 2 < rib.length && rib[k + 1][0] < v) k++; const [a, b] = rib[k], [c, d] = rib[k + 1]; return mix(b, d, clamp((v - a) / (c - a), 0, 1)); };
  S.use(0xb4b8b4); for (let v = -22.6; v < -16.7; v += 0.42) S.seg(...f.w(-7.4, at(v) + 0.055, v), ...f.w(7.4, at(v) + 0.055, v), 0.045); // slats across
  use(0xc3c6c2); const edge = Array.from({ length: near ? 17 : 7 }, (_, i, l = near ? 16 : 6) => { const u = -7.5 + 15 * i / l; return [u, -16.6 + out(u)]; }); for (let i = 0; i + 1 < edge.length; i++) G.beam(edge[i][0], 30.24, edge[i][1], edge[i + 1][0], 30.24, edge[i + 1][1], 0.1, 0.4, 0, 1, 0, true); G.beam(-7.5, 29.45, -22.75, 7.5, 29.45, -22.75, 0.12, 0.34, 0, 1, 0, true);
  use(0x7e8583); for (const u of [-6.6, -2.2, 2.2, 6.6]) G.box(u - 0.13, 23.8, -21.55, u + 0.13, at(-21.4) - 0.2, -21.29); for (const u of [-6.6, 6.6]) G.box(u - 0.13, 23.8, -18.4, u + 0.13, at(-18.3) - 0.2, -18.14);
  use(0x2b302f, 0.7); G.box(-6.35, 25.3, -21.22, 6.35, 28.95, -21.1); use(0x59605e); for (const y of [25.24, 28.95]) G.box(-6.45, y, -21.27, 6.45, y + 0.12, -21.05, ''); if (near) for (let u = -5.3; u < 6; u += 1.76) G.box(u - 0.03, 25.36, -21.1, u + 0.03, 28.95, -21.06, 'b');
  G.use(BLACK, { sty: STY.usStone, rough: 0.35 }); for (const [a, b] of [[-5.6, -2.4], [2.4, 5.6]]) { G.box(a, 24, -19.9, b, 25.42, -19.0); }
  G.use(0x47562f, { sty: STY.usStone, rough: 0.95, seed: 8 }); for (const [a, b] of [[-5.6, -2.4], [2.4, 5.6]]) for (let u = a + 0.3, i = 0; u < b - 0.1; u += near ? 0.32 : 0.64, i++) orb(G, u, 25.5 + 0.05 * sin(i * 2.3), -19.45, 0.27 + 0.05 * cos(i * 3.1), 8, near);
}

// Light columns: red granite that spreads at the foot, a steel collar, above it glass and mirror. No two are alike.
function mast(G, u, v, kind, near) {
  const y = 23.72, foot = q => sides(near ? [[q, -q * 0.8], [q, -q * 0.17], [q * 0.88, -q * 0.12], [q * 0.88, q * 0.12], [q, q * 0.17], [q, q * 0.8]] : [[q, -q * 0.8], [q, q * 0.8]]), steel = (c, r) => G.use(c, { sty: STY.smooth, rough: r }), at = (P, dx = 0, dz = 0) => P.map(([x, z]) => [x + u + dx, z + v + dz]), n = near ? 20 : 8;
  G.use(RED, { sty: STY.usStone, rough: 0.4, seed: 6 }); G.loft(at(foot(0.55)), y - 1.05, at(foot(0.55)), y + 0.03); G.loft(at(foot(0.55)), y + 0.03, at(foot(0.32)), y + 1.3); G.loft(at(foot(0.32)), y + 1.3, at(foot(0.29)), 27.45); G.cap2(at(foot(0.29)), 27.45);
  steel(0xa6a49b, 0.38); G.lathe(u, v, near ? [[0.255, 27.4], [0.255, 27.6], [0.235, 27.61], [0.235, 27.72], [0, 27.73]] : [[0.25, 27.4], [0.24, 27.72], [0, 27.73]], n);
  const green = 0x7f9a86, stem = (a, b, r = 0.035) => { G.use(green, { sty: STY.usPaint, rough: 0.5 }); G.cyl(u, v, r, a, b, near ? 10 : 4, false); }, knob = (h, r) => G.lathe(u, v, [[0.03, h - r * 0.8], [r, h - r * 0.2], [r * 0.8, h + r * 0.3], [0.03, h + r]], near ? 12 : 5, { smooth: true }), glass = (h, r) => { G.use(0xd9d5c6, { sty: STY.smooth, rough: 0.45, ex: 70 }); orb(G, u, h, v, r, 18, near); }, mirror = (h, r, o = 0, a = 0) => { steel(0xc2c7c9, 0.07); orb(G, u + o * cos(a), h, v + o * sin(a), r, 14, near); };
  if (kind === 3) { // two shells of steel with a gap that glows at night
    const r = 0.81; stem(27.7, 28.1, 0.1); steel(0xa9a79f, 0.3); G.lathe(u, v, [[0.08, 27.98], [r * 0.45, 28.1], [r * 0.8, 28.38], [r * 0.97, 28.62], [r, 28.8]], near ? 32 : 12, { smooth: true }); G.lathe(u, v, [[r * 0.995, 28.93], [r * 0.95, 29.1], [r * 0.76, 29.32], [r * 0.42, 29.5], [0, 29.56]], near ? 32 : 12, { smooth: true });
    G.use(0x37322a, { sty: STY.smooth, rough: 0.6, ex: 40 }); G.lathe(u, v, [[r * 0.86, 28.72], [r * 0.86, 29.02]], near ? 32 : 12); steel(0x716f69, 0.5); G.lathe(u, v, [[r, 28.8], [r * 0.86, 28.8]], near ? 32 : 12); G.lathe(u, v, [[r * 0.86, 28.93], [r * 0.995, 28.93]], near ? 32 : 12); return;
  }
  stem(27.7, 30.62); if (near) for (const h of kind === 2 ? [27.95, 28.3, 29.0, 29.35, 29.75, 30.0] : [27.82, 28.45, 29.02, 29.55, 30.05, 30.4]) knob(h, 0.075);
  if (kind === 2) { for (let i = 0; i < 4; i++) mirror(28.66 + 0.05 * (i % 2), 0.165, 0.18, i * PI / 2 + 0.4); glass(30.36, 0.33); G.use(green, { sty: STY.usPaint, rough: 0.5 }); knob(30.74, 0.05); } else { glass(28.13, 0.27); for (const [h, r] of kind ? [[28.72, 0.21], [29.28, 0.2], [29.8, 0.19]] : [[28.66, 0.15], [28.98, 0.16], [29.3, 0.15], [29.66, 0.14], [30, 0.13]]) { mirror(h, r, 0.05, h * 7); if (near) mirror(h + 0.1, r * 0.72, 0.17, h * 7 + 2.4); } G.use(green, { sty: STY.usPaint, rough: 0.5 }); knob(30.55, 0.1); G.lathe(u, v, [[0.05, 30.55], [0.012, 30.95], [0, 30.96]], 5); }
}

// Hearts of 1.4 m: the shape every visitor knows, the painting my own. colour(x, y) with y from the tip up
const heart = cell => { const f = body([twin(limb([0.335, 0.985, 0], [0, 0.1, 0], 0.385, 0.045))], [twin(limb([0.3, 0.9, 0], [0, 0.35, 0], 0.36, 0.14)), 0.03]); return sculpt((x, y, z) => f(x, y, z * 1.3) * 0.78, [-0.78, 0, -0.4, 0.78, 1.42, 0.4], cell); };
const lerp = (a, b, t) => { const c = k => Math.round(mix(a >> k & 255, b >> k & 255, clamp(t, 0, 1))); return c(16) << 16 | c(8) << 8 | c(0); }, dice = n => { const s = sin(n * 127.1) * 43758.5; return s - floor(s); };
const PATTERN = {
  bay: (x, y) => { const w = k => 0.035 * sin(x * 9 + k * 2.1) + 0.02 * sin(x * 17 + k), h = [0.2, 0.36, 0.52, 0.66]; for (let i = 0; i < 4; i++) { const d = h[i] + w(i) - y; if (d > 0) return d < 0.032 ? 0xd9d6c8 : [0x16325a, 0x1d4d78, 0x2a6c93, 0x3d8ba6][i]; } return hypot(x - 0.05, y - 0.93) < 0.17 ? 0xf2c14a : lerp(0xe0843f, 0xb63a56, (y - 0.7) / 0.6); },
  poppies: (x, y) => { const r = floor(y / 0.27), q = x / 0.31 + (r % 2) / 2, i = floor(q), dx = (q - i - 0.5) * 0.31 + 0.11 * (dice(i + r * 9) - 0.5), dy = y - (r + 0.5) * 0.27 + 0.1 * (dice(i * 5 + r) - 0.5), d = hypot(dx, dy) * (1 + 0.16 * cos(4 * atan2(dy, dx) + i)) / (0.8 + 0.45 * dice(i * 2 + r * 7)); return d < 0.03 ? 0xe9c33a : d < 0.105 ? (dice(i * 3 + r) < 0.75 ? 0xd9691c : 0xc94a1e) : dice(floor(x * 28) + 57 * floor(y * 28)) < 0.3 ? 0x33623b : 0x274f33; },
  fog: (x, y) => { const i = floor(x / 0.115), h = 0.42 + 0.4 * dice(i + 31); if (y < h) { const a = x / 0.115 - i, b = y / 0.075, j = floor(b); return a > 0.25 && a < 0.72 && b - j > 0.3 && b - j < 0.8 && dice(i * 7 + j * 3) < 0.55 ? 0xe2b65a : 0x232a3f; } return y > 1.0 + 0.06 * sin(x * 7) ? 0xc7ccd2 : lerp(0x3b5487, 0x8a78a6, (y - 0.5) / 0.5); },
  stripes: (x, y) => [0xb5322f, 0xd9772b, 0xe0bd3c, 0x3f8a4e, 0x2f62a3, 0x6a4390][((floor((x * 0.8 + y + 0.05 * sin(x * 8)) / 0.17) % 6) + 6) % 6],
};
function paint(G, M, x, y, z, turn, pattern, wide) {
  const b = G.n, c = cos(turn), s = sin(turn), { P, N, T, I } = M, ex = wide ? [-0.06, 0, 0.06] : [0]; for (let i = 0; i < T.length; i++) { const p = P[i * 3], q = P[i * 3 + 1], r = P[i * 3 + 2], m = [0, 0, 0]; for (const d of ex) for (const e of ex) { const k = pattern(r < 0 ? -p + d : p + d, q + e); m[0] += k >> 16; m[1] += k >> 8 & 255; m[2] += k & 255; } const k = m.map(v => Math.round(v / ex.length ** 2)); G.use(shade(k[0] << 16 | k[1] << 8 | k[2], 0.6 + 0.4 * T[i]), { sty: STY.smooth, rough: 0.28, seed: 1 }); const n = N[i * 3], o = N[i * 3 + 2]; G.v(x + p * c + r * s, y + q, z - p * s + r * c, n * c + o * s, N[i * 3 + 1], -n * s + o * c, p, q); }
  for (let i = 0; i < I.length; i += 3) G.t(b + I[i], b + I[i + 1], b + I[i + 2]);
}

// Tables with chairs of blue steel, some under a parasol
function table(G, W, f, [u, v, y, k], near) {
  const blue = 0x2c4c8e, n = near ? 22 : 7, paint = c => G.use(c, { sty: STY.usPaint, rough: 0.45, seed: 1 }), turn = k * 0.9 + u; paint(blue); G.lathe(u, v, near ? [[0.44, y + 0.7], [0.46, y + 0.715], [0.46, y + 0.735], [0, y + 0.738]] : [[0.46, y + 0.69], [0.46, y + 0.735], [0, y + 0.738]], n); if (near) { G.lathe(u, v, [[0, y + 0.7], [0.44, y + 0.7]].reverse(), n); G.lathe(u, v, [[0.27, y - 0.02], [0.26, y + 0.02], [0.06, y + 0.05], [0.036, y + 0.12], [0.036, y + 0.7]], 12, { smooth: true }); }
  for (let i = 0; i < 2 + k % 3; i++) { const a = turn + i * 2 * PI / (2 + k % 3) + 0.3 * sin(i * 5 + u), d = 0.72 + 0.12 * sin(i * 3 + v), c = cos(a), s = sin(a), P = (x, h, z) => [u + c * (d + z) - s * x, y + h, v + s * (d + z) + c * x], Q = p => f.w(...p); // x across the seat, z away from the table
    const bar = (p, q, r) => W.seg(...Q(P(...p)), ...Q(P(...q)), r); paint(blue); G.quad(...P(0.21, 0.44, -0.2), ...P(-0.21, 0.44, -0.2), ...P(-0.21, 0.43, 0.2), ...P(0.21, 0.43, 0.2)); if (!near) { G.quad(...P(0.21, 0.44, 0.2), ...P(-0.21, 0.44, 0.2), ...P(-0.21, 0.8, 0.27), ...P(0.21, 0.8, 0.27)); G.quad(...P(-0.21, 0.44, 0.21), ...P(0.21, 0.44, 0.21), ...P(0.21, 0.8, 0.28), ...P(-0.21, 0.8, 0.28)); continue; }
    G.quad(...P(-0.21, 0.425, -0.2), ...P(0.21, 0.425, -0.2), ...P(0.21, 0.415, 0.2), ...P(-0.21, 0.415, 0.2)); W.use(blue); for (const x of [-0.22, 0.22]) { bar([x, 0, -0.22], [x, 0.64, -0.17], 0.011); bar([x, 0.64, -0.17], [x, 0.64, 0.23], 0.011); bar([x, 0, 0.27], [x, 0.8, 0.27], 0.011); } bar([-0.22, 0.81, 0.28], [0.22, 0.81, 0.28], 0.013); for (let j = -2; j <= 2; j++) bar([j * 0.075, 0.43, 0.2], [j * 0.075, 0.81, 0.28], 0.007); }
  if (k < 3) { const col = k === 1 ? 0x86a5bf : 0xd29a1f, m = 8, R = 1.36; G.use(0xa9a69c, { sty: STY.smooth, rough: 0.4 }); G.cyl(u, v, 0.022, y + 0.7, y + 2.72, near ? 8 : 4, false); for (let i = 0; i < m; i++) { const a = i * PI / 4 + 0.2, b = a + PI / 4, A = [u + R * cos(a), y + 2.16, v + R * sin(a)], B = [u + R * cos(b), y + 2.16, v + R * sin(b)], C = [u, y + 2.68, v], M = [(A[0] + B[0]) / 2, y + 2.19, (A[2] + B[2]) / 2]; G.use(shade(col, 0.94 + 0.06 * (i % 2)), { sty: STY.usStone, rough: 0.85, ex: 0 }); G.tri(...B, ...M, ...C); G.tri(...M, ...A, ...C); G.use(k === 1 ? 0xd6e8f4 : 0xffcf58, { sty: STY.usStone, rough: 0.9 }); /* the sun shines through the cloth: its underside is as light as paint can be */ const l = p => [p[0], p[1] - 0.012, p[2]]; G.tri(...l(M), ...l(B), ...l(C)); G.tri(...l(A), ...l(M), ...l(C)); if (near) { W.use(0xb9b6aa); W.seg(...f.w(A[0], A[1] - 0.02, A[2]), ...f.w(C[0], C[1] - 0.03, C[2]), 0.006); W.seg(...f.w(mix(A[0], u, 0.45), mix(A[1], C[1], 0.45) - 0.02, mix(A[2], v, 0.45)), ...f.w(u, y + 1.95, v), 0.005); } } if (near) { G.use(0xa9a69c, { sty: STY.smooth, rough: 0.4 }); ball(G, u, y + 2.73, v, 0.04, 8); } }
}

// Geary Street. The pavement of the square hangs over the brow of
// the ramps (union-plan.js). Keep all three openings, their returns,
// the change of grade and the rows of lamps at both distances.
function garage(G, F, near) {
  const paint = (colour, ex = 0) => G.use(colour, { sty: STY.usPaint, rough: .56, ex });
  const cast = (colour, ex = 0) => G.use(colour, { sty: STY.usStone, rough: .83, ex });
  const lip = 25.46, toe = 11.55, high = 21.95;
  // The apron falls a little towards Stockton. Carry it down under
  // the plaza in two pitches, with the steeper one out of the sun.
  const level = (u, v) => 19.403 - .0031 * u + .042 * (v - lip) + .07 * min(0, v - 23);
  const ramp = (a, b, v, z, h = 0) => G.quad(
    a, level(a, v) + h, v, b, level(b, v) + h, v,
    b, level(b, z) + h, z, a, level(a, z) + h, z, a, v, b, z);
  const columns = [-10.85, -3.75, 3.95, 11.05];
  cast(0x948d80);
  G.box(-11.15, high, 25.28, 11.35, 22.42, 25.62, '');
  for (const u of columns) G.box(u - .30, 18.6, 25.2, u + .30, high, 25.56);
  for (let i = 0; i < 3; i++) {
    const a = columns[i] + .30, b = columns[i + 1] - .30, mid = (a + b) / 2;
    // Pale reveals, a deeper beam and the return behind it. Keep
    // the distant end in shadow, beyond the last pair of columns.
    cast(0x151818, 5);
    G.wall(a, toe, b, toe, 17.6, high);
    for (const [front, back, wall, floor, ex] of [
      [25.28, 23, 0xbeb9a9, 0x817d73, 30],
      [23, 20.32, 0xa09f92, 0x676761, 24],
      [20.32, 16.5, 0x85877b, 0x4a4a45, 19],
      [16.5, toe, 0x444841, 0x282a29, 12],
    ]) {
      cast(wall, ex);
      G.wall(a, front, a, back, 17.6, high);
      G.wall(b, back, b, front, 17.6, high);
      G.quad(a, high, back, b, high, back, b, high, front, a, high, front, a, back, b, front);
      cast(floor, ex - 5);
      ramp(a, b, front === 25.28 ? lip + .06 : front, back);
      paint(0xb79547, ex);
      for (const u of [a + .22, b - .32]) ramp(u, u + .10, front, back, .012);
      if (near) {
        paint(0xccc9ad, ex - 4);
        for (let v = back + .13; v < front; v += 1.7) ramp(mid - .045, mid + .045, min(front, v + .76), v, .012);
      }
    }
    cast(0x636657, 21);
    G.box(a, 21.49, 20.26, b, high, 20.58, '');
    // A lower landing and a second beam recede with the ramp.
    cast(0x72776a, 20);
    G.box(a, 21.06, 16.11, b, high, 16.57, '');
    for (const u of [a, b - .34]) G.box(u, 18, 16.05, u + .34, 21.07, 16.69);
    paint(0xc4a256, 29);
    for (const u of [a, b - .35]) G.box(u, 18.81, 16.689, u + .35, 19.09, 16.701);
    for (const u of [a, b - .21]) G.box(u, 18.6, 20.19, u + .21, high, 20.67);
    for (const [z, fall] of [[24.25, 0], [20.92, .18], [17.6, .57], [13.1, 1.19]]) {
      cast(0x646658, 17);
      G.box(mid - 2.42, 21.84 - fall, z - .14, mid + 2.42, high - fall, z + .14, '');
      if (fall) for (const u of [mid - 1.83, mid + 1.83]) G.cbox(u, high - fall / 2, z, .024, fall, .024);
      G.use(0xfff9e9, { sty: STY.usTube, ex: z < 16 ? 142 : 222, rough: .38 });
      for (const x of [mid - 2.34, mid + .07]) G.box(x, 21.775 - fall, z - .085, x + 2.27, 21.845 - fall, z + .085, 't');
    }
    // A suspended height bar. The two brackets project from the
    // beam so that the bar reads in front of the opening in profile.
    paint(0xeba92a, 43);
    G.box(mid - 2.89, 21.61, 25.73, mid + 2.89, 21.746, 25.84, '');
    if (near) {
      F.use(0x31322e, { sty: STY.usPaint, rough: .57 });
      for (const side of [-1, 1]) {
        const u = mid + side * 2.48;
        F.cbox(u, 21.993, 25.712, .065, .062, .27);
        F.cbox(u, 21.859, 25.785, .026, .26, .026);
        for (const d of [2.33, 2.66]) F.cbox(mid + side * d, 21.678, 25.785, .125, .142, .116);
      }
    }
  }
}

export default (ctx, near) => {
  const f = frame(...AT, TURN), G = ctx.geo(0, near ? 1 << 16 : 1 << 14), F = ctx.geo(), W = ctx.thin(), S = ctx.thin(); f(G); f(F);
  for (const p of Object.values(PAVILIONS)) pavilion(G, W, S, f, p, near); for (const p of CAFES) cafe(G, p); canopy(G, S, f, near); MASTS.forEach(([u, v], i) => mast(G, u, v, i, near));

  // lamps: a post of five metres, a white disc on top, two spots on an arm that light it from below
  for (const [u, v, y] of DISCS) {
    W.use(0xc6c8c3); W.seg(...f.w(u, y - 0.4, v), ...f.w(u, y + 4.62, v), 0.062); G.use(0xc6c8c3, { sty: STY.usPaint, rough: 0.45 }); G.lathe(u, v, near ? [[0.06, y + 4.56], [0.38, y + 4.66], [0.71, y + 4.8], [0.71, y + 4.83], [0.35, y + 4.9], [0, y + 4.92]] : [[0.06, y + 4.56], [0.72, y + 4.81], [0, y + 4.92]], near ? 28 : 10, { smooth: near });
    if (near) { G.cyl(u, v, 0.11, y - 0.3, y + 0.35, 14); G.cyl(u, v, 0.09, y + 3.35, y + 3.6, 12); const a = u * 0.7; for (const s of [-1, 1]) { const p = [u + s * 0.46 * cos(a), v + s * 0.46 * sin(a)]; W.seg(...f.w(u, y + 3.48, v), ...f.w(p[0], y + 3.55, p[1]), 0.02); G.use(0x6f7675, { sty: STY.smooth, rough: 0.5 }); G.tube(p[0], y + 3.52, p[1], mix(p[0], u, 0.16), y + 3.82, mix(p[1], v, 0.16), 0.075, 0.1, 12); G.use(0xf4f1e6, { sty: STY.smooth, rough: 0.3, ex: 120 }); G.lathe(mix(p[0], u, 0.15), mix(p[1], v, 0.15), [[0.085, y + 3.8], [0, y + 3.805]], 10); G.use(0xc6c8c3, { sty: STY.usPaint, rough: 0.45 }); } for (let i = 0; i < 4; i++) W.seg(...f.w(u, y + 4.3, v), ...f.w(u + 0.42 * cos(i * PI / 2 + 0.6), y + 4.68, v + 0.42 * sin(i * PI / 2 + 0.6)), 0.011); }
    ctx.glow(f.w(u, y + 4.35, v), { cd: 260, tone: 4, reach: 17 });
  }
  MASTS.forEach(([u, v], i) => ctx.glow(f.w(u, i === 3 ? 28.86 : i === 2 ? 30.36 : 28.13, v), { cd: 420, tone: 1, reach: 20, seen: 0.27 })); for (const [u, v] of [[49.4, -10.5], [48.8, 10.5]]) ctx.glow(f.w(u, 26.2, v), { cd: 260, tone: 3, reach: 14 }); for (const u of [-3.6, 3.6]) ctx.glow(f.w(u, 29.6, -18.6), { cd: 240, tone: 1, reach: 13 });

  // hearts on blocks of warm granite; two blocks wait for theirs
  for (const [u, v, y] of PLINTHS) { G.use(WARM, { sty: STY.usStone, rough: 0.8, seed: floor(abs(u)) }); G.prism(rect(u, v, 1.86, 1.86, 0.785), y - 3.2, y, { cap: true, blank: STY.usStone, min: 0 }); }
  { const M = heart(near ? 0.042 : 0.23); for (const [u, v, turn, k] of HEARTS) { const y = PLINTHS.find(p => p[0] === u)[2]; G.use(0x55534e, { sty: STY.metal, rough: 0.5 }); G.cyl(u, v, 0.2, y - 0.02, y + 0.05, near ? 20 : 8); paint(G, M, u, y - 0.0, v, turn, PATTERN[k], !near); } }

  for (const t of TABLES) table(G, W, f, t, near);
  // closed parasols of the cafes, screens of dark glass along their terrace
  for (const [u, v] of [[46.2, -3.3], [46.6, -0.9], [44.6, -0.1], [46.9, 1.5], [43.8, 2.5], [48.5, 0.8], [49.3, -1.5]]) { G.use(0xb8ad96, { sty: STY.usStone, rough: 0.9 }); G.lathe(u, v, [[0.05, 25.1], [0.14, 25.3], [0.1, 26.4], [0.03, 27.1], [0, 27.2]], near ? 10 : 4, { smooth: true }); G.use(0x6f7270, { sty: STY.smooth, rough: 0.5 }); G.cyl(u, v, 0.03, 23.7, 25.2, near ? 8 : 4, false); if (near) G.box(u - 0.35, 23.6, v - 0.35, u + 0.35, 23.82, v + 0.35); }
  { const P = [[43.4, -20.3], [41, -20.5], [40.35, -14.5], [39.8, -8], [39.6, -2.8]]; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], n = near ? ceil(hypot(b[0] - a[0], b[1] - a[1]) / 1.4) : 1; for (let k = 0; k < n; k++) { const p = [mix(a[0], b[0], (k + 0.03) / n), mix(a[1], b[1], (k + 0.03) / n)], q = [mix(a[0], b[0], (k + 0.97) / n), mix(a[1], b[1], (k + 0.97) / n)]; G.use(0x39423f, { sty: STY.smooth, rough: 0.16 }); G.beam(p[0], 24.45, p[1], q[0], 24.45, q[1], 0.03, 0.95, 0, 1, 0, true); G.use(STEEL, { sty: STY.usPaint, rough: 0.5 }); G.box(p[0] - 0.035, 23.5, p[1] - 0.035, p[0] + 0.035, 25.02, p[1] + 0.035); } } }

  // seats of granite along the planters, bins of pierced steel under a cone
  G.use(0x7d7f80, { sty: STY.usStone, rough: 0.75, seed: 3 }); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const u = s * (6.9 + i * 3.45); if (abs(u) < 36) G.box(u - 0.65, walkway(u) - 1.0, 21.13, u + 0.65, walkway(u) + 0.46, 21.62); }
  for (const [u, v, y] of [[-37.6, 22, walkway(-37)], [-12.6, 22.2, walkway(-12)], [12.4, 22.2, walkway(12)], [33.6, 22.2, walkway(33)], [29.2, 14, 23.68], [-29.2, 14, 23.68], [-14.6, -13.2, 23.78], [38.6, -1.2, 23.75], [-38.8, 1, 23.8]]) { G.use(0x8f9593, { sty: STY.metal, rough: 0.5 }); G.lathe(u, v, near ? [[0.25, y - 0.05], [0.27, y + 0.06], [0.27, y + 0.84], [0.29, y + 0.86], [0.2, y + 0.87]] : [[0.27, y - 0.05], [0.28, y + 0.87]], near ? 18 : 6); G.lathe(u, v, near ? [[0.31, y + 1.03], [0.31, y + 1.06], [0.05, y + 1.2], [0, y + 1.2]] : [[0.31, y + 1.0], [0, y + 1.2]], near ? 18 : 6); if (near) { G.use(0x3d4241, { sty: STY.smooth, rough: 0.6 }); G.lathe(u, v, [[0.2, y + 0.87], [0, y + 0.8]], 18); for (let i = 0; i < 4; i++) W.use(0x8f9593).seg(...f.w(u + 0.25 * cos(i * PI / 2), y + 0.85, v + 0.25 * sin(i * PI / 2)), ...f.w(u + 0.25 * cos(i * PI / 2), y + 1.05, v + 0.25 * sin(i * PI / 2)), 0.012); for (let j = 0; j < 7; j++) for (let i = 0; i < 18; i++) { const a = (i + (j % 2) / 2) / 18 * 2 * PI, h = y + 0.13 + j * 0.105, c = cos(a), s = sin(a), r = 0.2712 * cos(PI / 18); F.use(0x2b2f2e, { sty: STY.smooth, rough: 0.8 }); F.quad(u + r * c + 0.022 * s, h, v + r * s - 0.022 * c, u + r * c - 0.022 * s, h, v + r * s + 0.022 * c, u + r * c - 0.022 * s, h + 0.05, v + r * s + 0.022 * c, u + r * c + 0.022 * s, h + 0.05, v + r * s - 0.022 * c); } } }

  // walls beside the ramps of the garage and its three mouths on Geary Street
  G.use(BLACK, { sty: STY.usStone, rough: 0.4, seed: 2 }); for (const [a, b, c, d, y0, y1] of [[-18.72, -38.6, -18.42, -25.3, 24.9, 25.95], [-10.4, -38.6, -10.1, -25.3, 24.6, 25.9], [10.5, -38.6, 10.8, -25.3, 24.2, 25.75], [18.7, -38.6, 19, -25.3, 23.6, 25.3], [-18.72, -25.32, -10.1, -25.02, 24, 26.1], [10.5, -25.32, 19, -25.02, 24, 26], [-2.4, -38.4, -2.1, -29.8, 24, 25.7], [3.6, -38.4, 3.9, -29.8, 24, 25.7], [-2.4, -30.1, 3.9, -29.8, 24, 25.95]]) G.box(a, y0 - 2.5, b, c, y1, d);
  G.use(0x15181a, { sty: STY.usStone, rough: 0.9, ex: 3 }); G.quad(-10.6, 22, -25.36, -18.2, 22, -25.36, -18.2, 24.75, -25.36, -10.6, 24.75, -25.36); G.quad(18.5, 21.2, -25.36, 11, 21.2, -25.36, 11, 24.2, -25.36, 18.5, 24.2, -25.36);
  garage(G, F, near);
  for (const u of [-11.4, 11.14]) { G.use(BLACK, { sty: STY.usStone, rough: 0.4 }); G.box(u, 19, 25.3, u + 0.27, u < 0 ? 23.65 : 23.15, 29.2); G.box(u, 19, 29.2, u + 0.27, 22.75, 32.6); G.box(u, 18.6, 32.6, u + 0.27, 22.1, 37.4); }
  if (near) { F.use(0xd8d5cb, { sty: STY.smooth, rough: 0.5, ex: 30 }); letters(F, 'UNION SQUARE GARAGE', 0.1, 22.07, 25.64, 0.24, { t: 0.17, d: 0.03, gap: 0.22 }); }
  { const P = (u, h) => f.w(u, 22.57 - u * 0.0112 + h, 25.11); W.use(0x9ca2a0); for (const h of near ? [0.16, 0.33, 0.5, 0.67, 0.84, 1.06] : [0.5, 1.06]) W.seg(...P(-11.1, h), ...P(11.3, h), h > 1 ? 0.027 : 0.013); if (near) for (let i = 0; i <= 12; i++) { const u = -11.1 + 22.4 * i / 12; W.seg(...P(u, -0.05), ...P(u, 1.06), 0.022); } }

  // rails of bent tube beside steps and ramps: [u, v, floor] …; both ends curl down
  const rail = (P, two = true) => { W.use(0xa4a9a7); const Q = (p, h) => f.w(p[0], p[2] + h, p[1]), n = P.length - 1; for (let i = 0; i < n; i++) { const a = P[i], b = P[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]), m = max(1, Math.round(l / 1.7)); W.seg(...Q(a, 0.93), ...Q(b, 0.93), 0.022); if (!near) continue; if (two) W.seg(...Q(a, 0.52), ...Q(b, 0.52), 0.016); for (let k = i ? 1 : 0; k <= m; k++) { const p = [0, 1, 2].map(q => mix(a[q], b[q], k / m)); W.seg(...Q(p, -0.03), ...Q(p, 0.93), 0.018); } } if (!near) return;
    for (const [a, b] of [[P[0], P[1]], [P[n], P[n - 1]]]) { const l = hypot(a[0] - b[0], a[1] - b[1]) || 1, d = [(a[0] - b[0]) / l, (a[1] - b[1]) / l], c = [[0, 0.93], [0.15, 0.895], [0.27, 0.77], [0.26, 0.61], [0.13, 0.52], [0, 0.52]].map(([o, h]) => f.w(a[0] + d[0] * o, a[2] + h, a[1] + d[1] * o)); for (let i = 0; i + 1 < c.length; i++) W.seg(...c[i], ...c[i + 1], 0.02); } };
  const fan = ([a, b], deg, list) => list.map(([r, y]) => [a + r * cos(deg * PI / 180), b + r * sin(deg * PI / 180), y]), [h0, h1, h2, h3] = SE.h, great = [[4.3, h0], [6.3, h1], [7.3, h1], [9.8, h2], [10.7, h2], [13.1, h3]]; for (const a of [3, 24, 45, 66, 87]) rail(fan(FAN.se, a, great));
  for (const a of [98, 118, 136]) rail(fan(FAN.sw, a, [[10, 22.62], [13, 21.15]])); for (const a of [320, 340, 357]) rail(fan(FAN.ne, a, [[9.8, 23.42], [13.1, a > 350 ? 21.75 : 22.1]])); for (const a of [222, 262]) rail(fan(FAN.nw, a, [[6.6, 25.35], [4.7, 24.92]]));
  for (const v of [-2.6, 0, 2.6]) rail([[49.4, v, 23.75], [53.3, v, 22.12], [55.8, v, 22.02], [59.3, v, 20.66]]); for (const u of [-12.2, -6.6, 6.8, 12.4]) rail([[u, -11.8, 24.87], [u, -9.2, 23.78]]); for (const u of [-36.4, -32.8, -28.6]) rail([[u, -15.8, 24.72], [u, -13.6, 23.77]]);
  for (const u of [-4.4, 0, 4.5]) rail([[u, 15.73, 23.66], [u, 16.99, 23.16], [u, 19.54, 23.11], [u, 20.83, 22.64]]);
  for (const u of [37.4, 41.65]) rail([[u, 15.8, 23.72], [u, 17.12, 23.25], [u, 18.38, 22.8], [u, 20.3, 22.2]]);
  rail([[-37.1, 15.3, 23.7], [-37.1, 21.1, 23.05]], false); rail([[-42.8, 15.3, 23.72], [-42.8, 21.1, 23.07]], false);
  rail([[-28.4, -12.55, 23.79], [-12.6, -12.55, 24.85]]); rail([[12.8, -12.55, 24.85], [30.3, -12.55, 23.8]]); rail([[12.8, -17.15, 24.87], [30.3, -17.15, 23.8]]); for (const u of [-49, -43.8]) rail([[u, -7.2, 24.66], [u, -5.1, 23.92]]); rail([[-43.4, -15.8, 24.76], [-41.7, -12, 24.45], [-40.6, -8, 24.15], [-39.9, -3.4, 23.86]]);
  for (const u of [-32.86, -31.34, -20.01, -18.49]) for (const [a, b, y, z] of [[28.4, 29.06, 22.67, 22.34], [31.55, 32.82, 22.28, 21.65]]) rail([[u, a, y], [u, b, z]], false);

  ctx.put('Union Square', G); if (near) ctx.put('Union Square, details', F, { feature: 0.03, shadow: false }); ctx.wires('Union Square, rails', W, { round: true }); ctx.wires('Union Square, slats', S, { round: false });
};
