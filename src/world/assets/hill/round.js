// The round car park before Coit Tower and the stairs up to its door: what stands, grows and is painted there. Near by leaf for leaf, from afar the same places in a cheap form.
// Where things stand: places.js; the ground under them, its walls and steps: ground.js; how it was measured and what the photographs say: docs/work/hill.md.
import { GLYPH } from '../../ground/glyphs.js';
import { letters } from '../landmarks/kit.js';
import { shade } from '../landmarks/mesh.js';
import { STY } from '../landmarks/styles.js';
import { groundAt } from './level.js';
import { forms } from './forms.js';
import { dice, strew } from './litter.js';
import { AGAVES, PINS, SCOPES, SIGN, TALL } from './places.js';
import { DOORSTEPS, FRONT_CURB, LOWER, PARK as LOT, STAIR_NW, UPPER, arc, beside, noise, world } from './plan.js';
import { agave, BODY, hedge, lump, mound, pins, shrub, straps, yucca } from './plants.js';
import { bay, pipes, scope, stand } from './props.js';
import { E } from '../landmarks/coit/plan.js';
const { PI, abs, atan2, ceil, cos, floor, hypot, max, min, round, sin } = Math, on = ([a, b]) => { const [x, z] = world(a, b); return [x, groundAt(x, z)?.y ?? 0, z]; }, [CA, CB] = LOT.island, BED = 87.45, WALK = 86.87, POST = E.post, flat = { sty: STY.smooth };

// ---- the island: a rim in two tiers, painted, cut into pieces of four feet; a low railing; in the middle the empty plinth with six sides
const RIM = [[4.90, -0.02], [4.90, 0.155], [4.885, 0.17], [4.80, 0.178], [4.795, 0.25], [4.885, 0.254], [4.90, 0.268], [4.90, 0.43], [4.885, 0.445], [4.50, 0.558], [4.475, 0.553], [4.475, 0.4]].map(([r, y]) => [r, WALK + y]), PAINTED = 0xada588;
function rim(G, near) {
  const [x, z] = world(CA, CB), n = 26, w = 2 * PI / n; G.at(0, 0, 0, 0); if (!near) { G.use(PAINTED, { sty: STY.concrete ?? STY.smooth, rough: 0.85 }); return G.lathe(x, z, [RIM[0], RIM[7], RIM[9], [4.475, BED]], 28); }
  G.use(0x2e2a22, { ...flat, rough: 0.95, ao: 0.35 }); G.lathe(x, z, RIM.map(([r, y]) => [r - 0.014, y - 0.008]), 52); for (let i = 0; i < n; i++) { G.use(shade(PAINTED, 0.95 + 0.09 * noise(i * 0.9, 3)), { sty: STY.concrete ?? STY.smooth, rough: 0.82, seed: i }); G.lathe(x, z, RIM, 4, { a0: i * w + 0.001, a1: (i + 1) * w - 0.001 }); }
}
function guard(G, W) {
  const r = 4.53, y0 = WALK + 0.575, y1 = y0 + 0.31, at = (t, d = 0) => world(CA + (r + d) * cos(t), CB + (r + d) * sin(t)), n = 84; G.at(0, 0, 0, 0); G.use(0x2f4a3c, { ...flat, rough: 0.42 });
  for (let i = 0; i < n; i++) { const [x0, z0] = at(i / n * 2 * PI), [x1, z1] = at((i + 1) / n * 2 * PI); G.tube(x0, y0, z0, x1, y0, z1, 0.022, 0.022, 8); G.tube(x0, y1, z0, x1, y1, z1, 0.025, 0.025, 9); } for (let i = 0; i < 14; i++) { const [x, z] = at(i / 14 * 2 * PI + 0.1); G.lathe(x, z, [[0.03, y0 - 0.02], [0.03, y1 + 0.075], [0.02, y1 + 0.09], [0, y1 + 0.093]], 9); }
  W.use(0x2f4a3c, 1); for (let i = 0; i < 196; i++) { const [x, z] = at((i + 0.5) / 196 * 2 * PI); W.seg(x, y0, z, x, y1, z, 0.0065); }
}
function plinth(G, near) {
  const side = r => Array.from({ length: 6 }, (_, i) => { const t = PI / 6 + i * PI / 3, [x, z] = world(CA + r * cos(t), CB + r * sin(t)); return [x, z]; }), y0 = BED - 0.1, use = (c, seed, more) => G.use(c, { sty: STY.concrete ?? STY.smooth, seed, rough: 0.62, ...more }); G.at(0, 0, 0, 0);
  if (!near) { use(0x8f877b, 1); G.loft(side(1.7), y0, side(1.61), 88.8); return G.cap2(side(1.61), 88.8); } use(0x8b8478, 1); G.loft(side(1.70), y0, side(1.60), 88.585); use(0x3a352d, 2, { ao: 0.5 }); G.loft(side(1.592), 88.585, side(1.592), 88.6);
  use(0x9a9283, 3, { rough: 0.8 }); G.loft(side(1.612), 88.597, side(1.612), 88.782); G.loft(side(1.612), 88.782, side(1.594), 88.8); G.cap2(side(1.594), 88.8);
  // where the figure was taken away: broken mortar, pale and rough
  const D = dice(77), [x, z] = world(CA + 0.05, CB - 0.04), n = 30, R = i => 0.92 + 0.5 * (noise(i % n * 0.55, 5) - 0.5) + 0.2 * (noise(i % n * 1.7, 9) - 0.5), P = k => Array.from({ length: n }, (_, i) => { const t = -i / n * 2 * PI; return [x + cos(t) * R(i) * k, 88.801 + (k > 0.98 ? 0 : 0.012 + 0.02 * noise(i * 0.9 + k * 7, k * 11)), z + sin(t) * R(i) * k]; }), rings = [1, 0.93, 0.66, 0.36].map(P); G.use(0xc9c4b6, { sty: STY.concrete ?? STY.smooth, rough: 0.95, seed: 4 });
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = rings[k][i], b = rings[k][j], c = rings[k + 1][j], d = rings[k + 1][i]; G.tri(...a, ...c, ...b); G.tri(...a, ...d, ...c); } for (let i = 0; i < n; i++) G.tri(x, 88.822, z, ...rings[3][(i + 1) % n], ...rings[3][i]);
  for (let i = 0; i < 16; i++) { const t = D() * 6.28, r = 1.25 * D(), s = 0.012 + 0.03 * D(); G.use(shade(0xb5ae9e, 0.8 + 0.3 * D()), { ...flat, rough: 0.95 }); G.lathe(x + cos(t) * r, z + sin(t) * r, [[s, 88.8], [s * 0.7, 88.8 + s * 0.6], [0, 88.8 + s * 0.75]], 5); }
}
function island(G, near) {
  G.at(0, 0, 0, 0); if (!near) { PINS.forEach(([a, b, r, h], i) => { const [x, z] = world(a, b); mound(G, [x, BED, z, r, h], 40 + i, false, [], false, i % 3 ? [0x5d6b30, 0xa09a45] : [0x6a6a2c, 0xb99338]); }); return AGAVES.forEach(([a, b, R, k], i) => { const [x, z] = world(a, b); mound(G, [x, BED - 0.1, z, R * 0.7, R * 0.95], 60 + i, false, [], false, k ? [0x55692f, 0x7f8f4c] : [0x4c645c, 0x7f978f]); }); }
  PINS.forEach(([a, b, r, h], i) => { const [x, z] = world(a, b); pins(G, x, BED, z, r, h, 40 + i); }); AGAVES.forEach(([a, b, R, k], i) => { const [x, z] = world(a, b), o = k ? { foot: 0x4c5f2c, tip: 0x8ba04e, rim: 0xc3c070 } : i % 3 === 1 ? { foot: 0x4a625b, tip: 0x93aca3, rim: 0xb9c3a8 } : {}; agave(G, x, BED - 0.02, z, R * 1.12, 80 + i, { n: 24 + i % 5, wide: 0.24 + 0.03 * (i % 3), S: 4, bend: 0.62 + 0.12 * (i % 3), ...o }); });
  // small stiff rosettes behind the railing, dead leaves and bark between them
  for (let i = 0; i < 27; i++) { const t = i / 27 * 2 * PI + 0.12 * noise(i, 4), r = 3.98 + 0.2 * noise(i * 1.3, 8), a = CA + r * cos(t), b = CB + r * sin(t); if (PINS.some(q => hypot(a - q[0], b - q[1]) < q[2] * 0.72) || AGAVES.some(q => hypot(a - q[0], b - q[1]) < 0.36)) continue; const [x, z] = world(a, b); agave(G, x, BED - 0.01, z, 0.30 + 0.09 * noise(i * 2.1, 1), 120 + i, { n: 40, wide: 0.085, S: 2, bend: 0.16, foot: 0x2e3d35, tip: 0x5f7568, rim: 0x7e8f7c }); }
}

// ---- paint on the road, worn where wheels turn: nets of small pieces, some of them gone, their edges uneven
const LIFT = 0.007, WHITE = 0xc6c3b8, ROAD = 0x7c746c;
function patch(G, [p, q, r, s], seed, wear, cell = 0.085, loose = 0.3) {
  const m = max(1, round(max(hypot(q[0] - p[0], q[1] - p[1]), hypot(r[0] - s[0], r[1] - s[1])) / cell)), n = max(1, round(max(hypot(s[0] - p[0], s[1] - p[1]), hypot(r[0] - q[0], r[1] - q[1])) / cell)), shy = 0.36 * min(cell, min(hypot(q[0] - p[0], q[1] - p[1]), hypot(r[0] - s[0], r[1] - s[1])) / m, min(hypot(s[0] - p[0], s[1] - p[1]), hypot(r[0] - q[0], r[1] - q[1])) / n), ids = []; // shy: how far a corner may stray without turning its piece over
  for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const u = i / m, v = j / n, a = (p[0] * (1 - u) + q[0] * u) * (1 - v) + (s[0] * (1 - u) + r[0] * u) * v, b = (p[1] * (1 - u) + q[1] * u) * (1 - v) + (s[1] * (1 - u) + r[1] * u) * v, e = i && i < m && j && j < n ? 1 : loose, A = a + (noise(a * 23 + seed, b * 23) - 0.5) * 2 * shy * e, B = b + (noise(a * 23, b * 23 + seed + 50) - 0.5) * 2 * shy * e, o = on([A, B]), t = noise(a * 2.1 + 7, b * 2.1); G.use(shade(WHITE, 0.80 + 0.22 * t - 0.14 * wear), { sty: STY.concrete ?? STY.smooth, rough: 0.7 }); ids.push(o[1] ? G.v(o[0], o[1] + LIFT, o[2], 0, 1, 0, A, B) : -1); }
  // world() keeps the sense of rotation of (a, b) as seen from below, so the corners go round the other way
  const turn = (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]) > 0; for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const k = j * (m + 1) + i, F = [ids[k], ids[k + 1], ids[k + m + 2], ids[k + m + 1]]; if (F.includes(-1)) continue; const u = (i + 0.5) / m, v = (j + 0.5) / n, a = (p[0] * (1 - u) + q[0] * u) * (1 - v) + (s[0] * (1 - u) + r[0] * u) * v, b = (p[1] * (1 - u) + q[1] * u) * (1 - v) + (s[1] * (1 - u) + r[1] * u) * v; if (0.55 * noise(a * 1.1 + 31, b * 1.1 + 5) + 0.45 * noise(a * 9 + seed, b * 9) < wear) continue; const [A, B, C, E] = F; if (turn) { G.t(A, B, C); G.t(A, C, E); } else { G.t(A, C, B); G.t(A, E, C); } }
}
const stripe = (P, wide) => { const l = beside(P, wide / 2), r = beside(P, -wide / 2); return P.slice(1).map((_, i) => [r[i], r[i + 1], l[i + 1], l[i]]); };
// [line, width, how worn]
const K = LOT.at, BAYS = [[-16.7, 56.2, -12.9, 56.9], [-17.4, 59.4, -12.6, 59.9], [-16.1, 62.6, -11.9, 62.2], [-14, 65.5, -10.25, 64.4], [-11.75, 67.9, -8.5, 66.1], [-9.4, 70.2, -5.25, 67.2], [-6.1, 71.75, -3.1, 68.1], [-2.86, 72.6, -0.36, 67.8], [0.54, 73, 2, 68.6], [3.86, 72.6, 4.7, 68.1], [7.2, 71.6, 7.2, 66.6], [10.2, 70.1, 9.3, 65.3], [13, 68.1, 11.3, 63.5], [15, 65.1, 13.9, 63], [-17.3, 53.1, -15.1, 54], [-17.2, 49.4, -12.9, 52.1], [-16.1, 46.75, -12.2, 49.6], [-14.8, 44.4, -11.3, 47.4], [14, 56.2, 18.1, 58.9], [15.1, 54.25, 18.3, 55.9], [15.1, 50.1, 18.2, 52.6], [13.9, 47.3, 18, 49.6], [14.75, 44.1, 17.1, 46.2], [14.6, 41.2, 18.0, 42.8]];
export const LINES = [...BAYS.map(([a, b, c, d]) => [[[a, b], [c, d]], 0.1, 0.27]), [arc(0.5, 54.7, 9.1, 0, 360, 48), 0.1, 0.33], [arc(...K, 17.9, 180, 215, 8), 0.1, 0.3], [[[10, 50], [7.4, 49.1]], 0.1, 0.36], [[[7.4, 49.1], [9.6, 43]], 0.1, 0.34], [[[10.5, 41.75], [12.6, 36], [14.4, 31.6]], 0.1, 0.32], [[[8.7, 36.4], [10.2, 32.8], [11.2, 30.5]], 0.1, 0.34], [[[4.75, 37.6], [7.1, 38.7], [9.4, 33.7]], 0.1, 0.3], [[[-4, 46.75], [5.6, 41.9]], 0.1, 0.4], [[[-1.9, 49.35], [1.4, 48.2]], 0.1, 0.4], [[[-9.2, 38.9], [-6.4, 37.5], [-3.4, 37.0], [-0.4, 36.75]], 0.1, 0.28], ...[-8.3, -7.1, -5.9, -4.7, -3.5].map(a => [[[a, 38.35 - (a + 8.3) * 0.26], [a + 1.0, 39.9 - (a + 8.3) * 0.2]], 0.1, 0.3]), [[[-9.0, 40.6], [-2.0, 39.1]], 0.1, 0.3]];
const ZEBRA = Array.from({ length: 7 }, (_, i) => { const a = 12.35 + i * 1.06; return [[a, 27.55], [a + 0.5, 27.55], [a + 0.5, 30.1], [a, 30.1]]; });
// Words: [text, lower left corner of the word, which way it runs, width, height]
const WORDS = [['KEEP', [2.95, 60.35], [0, 1], 2.9, 1.25], ['CLEAR', [1.35, 60.35], [0, 1], 2.9, 1.25], ['KEEP', [2.85, 64.6], [0, 1], 2.85, 1.25], ['CLEAR', [1.3, 64.6], [0, 1], 2.85, 1.25], ['ONLY', [8.7, 52.6], [1, 0], 0.95, 0.42], ['EXIT', [8.7, 51.95], [1, 0], 0.95, 0.42]];
const LETTERS = { X: [[[0, 0], [0.3, 0], [1, 1], [0.7, 1]], [[0.7, 0], [1, 0], [0.3, 1], [0, 1]]], I: [[[0.36, 0], [0.64, 0], [0.64, 1], [0.36, 1]]], ...GLYPH };
const signs = () => WORDS.flatMap(([text, [a, b], [ux, uy], w, h]) => { const gap = 0.07 * w, W = (w - gap * (text.length - 1)) / text.length; return [...text].flatMap((c, i) => LETTERS[c].map(q => q.map(([u, v]) => { const s = i * (W + gap) + u * W, t = v * h; return [a + ux * s - uy * t, b + uy * s + ux * t]; }))); });
function paint(G, near) {
  G.at(0, 0, 0, 0); if (near) { for (const [i, [P, wide, wear]] of LINES.entries()) for (const q of stripe(P, wide)) patch(G, q, i * 3.1, wear, 0.075); ZEBRA.forEach((q, i) => patch(G, q, 200 + i, 0.3, 0.12)); signs().forEach((q, i) => patch(G, q, 300 + i, 0.27, 0.1, 0)); return; }
  // from afar three times as wide and a third as strong, which looks the same and does not flicker
  G.use(mixed(ROAD, WHITE, 0.3), { ...flat, rough: 0.8 }); const put = ([p, q, r, s]) => { const v = [p, q, r, s].map(k => { const [x, y, z] = on(k); return y ? G.v(x, y + 0.03, z, 0, 1, 0, 0, 0) : -1; }); if (!v.includes(-1)) { const turn = (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]) > 0; turn ? (G.t(v[0], v[1], v[2]), G.t(v[0], v[2], v[3])) : (G.t(v[0], v[2], v[1]), G.t(v[0], v[3], v[2])); } };
  for (const [P, wide] of LINES) for (const q of stripe(P, wide * 3)) put(q); G.use(mixed(ROAD, WHITE, 0.55), { ...flat, rough: 0.8 }); ZEBRA.forEach(put);
}
const mixed = (a, b, t) => [16, 8, 0].reduce((o, k) => o | round((a >> k & 255) * (1 - t) + (b >> k & 255) * t) << k, 0);
// cracks filled with tar, the red edge of the island's curb
function seams(G) {
  G.at(0, 0, 0, 0); const run = (P, wide, seed, col) => { let was = null, l = 0; const D = dice(seed); for (let i = 0; i + 1 < P.length; i++) { const [a, b] = P[i], [c, d] = P[i + 1], L = hypot(c - a, d - b), n = ceil(L / 0.16), nx = -(d - b) / L, ny = (c - a) / L; for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n, off = 0.16 * (noise(l * 1.4 + seed, 2) - 0.5) + 0.07 * (noise(l * 5 + seed, 7) - 0.5), w = wide * (0.5 + 0.8 * D()) / 2, u = a + (c - a) * t + nx * off, v = b + (d - b) * t + ny * off, A = on([u + nx * w, v + ny * w]), B = on([u - nx * w, v - ny * w]); l += L / n; G.use(shade(col, 0.85 + 0.3 * D()), { ...flat, rough: 0.55, ao: 0.9 }); const o = G.v(A[0], A[1] + 0.005, A[2], 0, 1, 0, 0, 0); G.v(B[0], B[1] + 0.005, B[2], 0, 1, 0, 0, 0); if (was !== null && A[1] && B[1]) { G.t(was, o + 1, o); G.t(was, was + 1, o + 1); } was = o; } } };
  run([[-10, 47], [-7.8, 48.9], [-5.5, 50.5]], 0.035, 3, 0x37322d); run([[1.2, 60.6], [3.5, 62.8], [4.4, 65.9], [7.8, 69.8]], 0.022, 5, 0x3a352f); run([[-3.6, 60.2], [-5.9, 62.9], [-9.6, 63.6]], 0.02, 8, 0x3a352f); run([[6.1, 52.6], [9.2, 50.6], [12.8, 51.4], [16.8, 48.6]], 0.026, 11, 0x37322d); run([[-1.5, 47.9], [-0.4, 44.6], [1.9, 41.6], [2.3, 37.6]], 0.024, 14, 0x3a352f); run([[9.5, 58.8], [13.2, 60.6], [15.4, 59.9]], 0.018, 17, 0x3d3832);
  const n = 144, [x, z] = world(CA, CB); let was = -1; for (let i = 0; i <= n; i++) { // the red edge of the island's curb: on top a hand wide, a little of it on the face
    const t = i / n * 2 * PI, [px, pz] = world(CA + cos(t), CB + sin(t)), c = px - x, d = pz - z, k = i % n, worn = 0.62 * noise(k * 0.33, 6) + 0.38 * noise(k * 1.1, 2), low = 0.03 + 0.05 * noise(k * 0.5, 3), P = [[5.285, WALK + 0.004, 0, 1], [5.4, WALK + 0.004, 0.2, 1], [5.407, WALK - 0.002, 1, 0.3], [5.407, WALK - low, 1, 0]]; G.use(shade(mixed(0x8f3f37, 0x84766c, max(0, 0.95 - 1.5 * worn)), 0.8 + 0.3 * noise(k * 0.7, 9)), { ...flat, rough: 0.6 }); const o = G.n; for (const [r, y, h, v] of P) { const l = hypot(h, v); G.v(x + c * r, y, z + d * r, c * h / l, v / l, d * h / l, 0, 0); }
    if (was >= 0) for (let m = 0; m < 3; m++) { G.t(was + m, was + m + 1, o + m + 1); G.t(was + m, o + m + 1, o + m); } was = o; }
}

// ---- the stairs: in the middle of both broad flights a double handrail on single posts, its lower end bent down to a loop
function handrail(G, foot, head, far = 0.35) { // foot, head: [b, height]
  const steel = () => G.use(0x7d7a80, { ...flat, rough: 0.34 }), w = 0.22, R = 0.024, dy = (head[1] - foot[1]) / (foot[0] - head[0]), y = b => (b > foot[0] ? foot[1] : b < head[0] ? head[1] : foot[1] + (foot[0] - b) * dy), T = (p, q, r = R, n = 9, cap = false) => { const [x0, z0] = world(p[0], p[2]), [x1, z1] = world(q[0], q[2]); G.tube(x0, p[1], z0, x1, q[1], z1, r, r, n, cap); }, low = foot[0] + 0.12, up = head[0] - far, rail = b => y(b) + 0.9; G.at(0, 0, 0, 0); steel();
  for (const s of [-w, w]) { T([s, rail(low) - 0.25, low + 0.05], [s, rail(low) - 0.03, low + 0.03]); T([s, rail(low) - 0.03, low + 0.03], [s, rail(low) + 0.02, low - 0.05]); T([s, rail(low) + 0.02, low - 0.05], [s, rail(head[0]), head[0]]); T([s, rail(head[0]), head[0]], [s, rail(up), up]); T([s, rail(up), up], [s, rail(up) - 0.05, up - 0.05]); T([s, rail(up) - 0.05, up - 0.05], [s, rail(up) - 0.25, up - 0.05]); }
  T([-w, rail(low) - 0.25, low + 0.05], [w, rail(low) - 0.25, low + 0.05], R, 9, true); T([-w, rail(up) - 0.25, up - 0.05], [w, rail(up) - 0.25, up - 0.05], R, 9, true);
  for (const [b, k] of [[low + 0.02, 0.25], [head[0] + (foot[0] - head[0]) * 0.18, 0.02]]) { const top = rail(b) - k; T([0, y(b) - 0.05, b], [0, top, b]); T([0, top, b], [0, rail(b - 0.3) - 0.03, b - 0.02], R * 0.8); T([-w, rail(b - 0.02) - 0.005, b - 0.02], [w, rail(b - 0.02) - 0.005, b - 0.02], R * 0.8); const [x, z] = world(0, b); G.lathe(x, z, [[0.07, y(b) - 0.01], [0.07, y(b) + 0.012], [0.025, y(b) + 0.016]], 12); }
}
// Nosings of red cement with a dark strip against slipping, worn in the middle
function nosings(G, f) {
  G.at(0, 0, 0, 0); const rise = (f.y[1] - f.y[0]) / f.n, run = (f.foot[1] - f.head[1]) / f.n, N = 14; for (let i = 0; i < f.n; i++) { const b = f.foot[1] - run * i, y = f.y[0] + rise * (i + 1); for (let k = 0; k < N; k++) { const c = f.foot[0], a0 = c + (k / N - 0.5) * (f.wide - 0.06), a1 = c + ((k + 1) / N - 0.5) * (f.wide - 0.06), mid = 1 - min(1, abs(a0 + a1) / 2 / 1.6), g = shade(mixed(0x997d71, 0x8f857a, 0.5 * mid + 0.3 * noise(k * 0.8 + i * 5, i)), 0.9 + 0.16 * noise(k + 30, i * 3)), [x0, z0] = world(a0, b), [x1, z1] = world(a1, b), [ux, uz] = [(world(0, 1)[0] - world(0, 0)[0]), (world(0, 1)[1] - world(0, 0)[1])], P = (x, z, o, h) => [x + ux * o, y + h, z + uz * o], S = [[0.004, -0.052, 1, 0], [0.021, -0.04, 0.95, -0.3], [0.03, -0.024, 1, 0], [0.026, -0.006, 0.7, 0.7], [0.012, 0.003, 0.2, 0.98], [-0.05, 0.004, 0, 1]]; G.use(g, { sty: STY.concrete ?? STY.smooth, rough: 0.75, seed: i }); let was = -1; for (const [o, h, no, nh] of S) { const v = G.v(...P(x1, z1, o, h), ux * no, nh, uz * no, a1, o); G.v(...P(x0, z0, o, h), ux * no, nh, uz * no, a0, o); if (was >= 0) { G.t(was, v + 1, v); G.t(was, was + 1, v + 1); } was = v; } }
    const e = f.wide / 2 - 0.2; G.use(0x2c2b2c, { ...flat, rough: 0.95 }); for (let k = 0; k < 10; k++) { const a0 = f.foot[0] - e + 2 * e * k / 10, a1 = a0 + 2 * e / 10, [x0, z0] = world(a0, b - 0.075), [x1, z1] = world(a1, b - 0.075), [x2, z2] = world(a1, b - 0.115), [x3, z3] = world(a0, b - 0.115); if (noise(k * 2.3 + i * 7, 4) < 0.12) continue; const v = G.v(x0, y + 0.005, z0, 0, 1, 0, 0, 0); G.v(x1, y + 0.005, z1, 0, 1, 0, 0, 0); G.v(x2, y + 0.005, z2, 0, 1, 0, 0, 0); G.v(x3, y + 0.005, z3, 0, 1, 0, 0, 0); G.t(v, v + 2, v + 1); G.t(v, v + 3, v + 2); } }
}

// ---- below the stairs a clipped hedge, over it the long bronze plate with the name of the tower and lines about its history; at the door low railings with plants behind them
const FRONT = 30.78, HEDGE = [[-2.75, 31.52], [3.15, 31.52]].map(p => world(...p)), level = y => () => y;
function plate(G) {
  const [x, z] = world(0, FRONT); stand(G, [x, 0, z], 345.14); const use = (c, rough) => G.use(c, { sty: STY.smooth, rough }), y0 = 88.2, y1 = 88.8, w = 2.54, D = dice(9); use(0x4a3d2c, 0.42); G.box(-w, y0, 0, w, y1, 0.02, 'k'); use(0x6f5d3e, 0.36); for (const [a, b, c, d] of [[-w, y0, w, y0 + 0.022], [-w, y1 - 0.022, w, y1], [-w, y0 + 0.022, -w + 0.022, y1 - 0.022], [w - 0.022, y0 + 0.022, w, y1 - 0.022]]) G.box(a, b, 0.016, c, d, 0.034, 'k');
  use(0x8a764f, 0.32); letters(G, 'COIT TOWER', 0, 88.585, 0.032, 0.13, { d: 0.013, t: 0.15, gap: 0.3, wide: 1.1 }); for (const c of [-1.72, 0, 1.72]) for (let i = 0; i < 6; i++) { let u = c - 0.68; const e = c + 0.68 - (i % 3 === 2 ? 0.4 : 0.04); while (u < e) { const l = min(e - u, 0.03 + 0.10 * D()); if (l > 0.015) G.box(u, 88.505 - i * 0.045, 0.018, u + l, 88.505 - i * 0.045 + 0.017, 0.026, 'k'); u += l + 0.018; } }
}
const DOOR = 91.12, SLIM = [0x34472a, 0x5b7038];
function door(G, W) {
  const y = DOOR, at = (a, b, h) => { const [x, z] = world(a, b); return [x, y + h, z]; }; for (const s of [-1, 1]) { const A = [s * 2.72, 11.22], B = [s * 2.72, 12.14], C = [s * 4.84, 12.14]; G.at(0, 0, 0, 0); G.use(0x96999c, { ...flat, rough: 0.42 }); for (const h of [0.05, 0.54]) for (const [p, q] of [[A, B], [B, C]]) G.tube(...at(...p, h), ...at(...q, h), 0.014, 0.014, 7, true); for (const p of [A, B, C]) G.tube(...at(...p, -0.04), ...at(...p, 0.555), 0.019, 0.019, 8, true);
    W.use(0x96999c, 1); for (const [p, q, n] of [[A, B, 5], [B, C, 12]]) for (let i = 1; i < n; i++) { const t = i / n, a = p[0] + (q[0] - p[0]) * t, b = p[1] + (q[1] - p[1]) * t; W.seg(...at(a, b, 0.05), ...at(a, b, 0.54), 0.0065); } }
}
// What grows in one of the beds and boxes, in either form: strap leaves, a bush, a stiff rosette
const STRAP = [0x3a4a26, 0x73843f], BUSH = [0x2f4120, 0x475d30], small = (G, fine) => ({
  tuft: (x, y, z, R, size, bloom) => fine ? straps(G, x, y, z, R, size, bloom) : lump(G, x, y, z, size * BODY.straps[0], size * BODY.straps[1], STRAP, x * 9),
  bush: (x, y, z, r, h, seed, tones = BUSH) => fine ? mound(G, [x, y, z, r, h], seed, true, [], false, tones) : lump(G, x, y, z, r * BODY.mound[0], h * BODY.mound[1], tones, x * 9),
  rosette: (x, y, z, R, seed, o) => fine ? agave(G, x, y, z, R, seed, o) : lump(G, x, y, z, R * BODY.agave[0], R * BODY.agave[1], [o.foot ?? 0x3f5a50, o.tip ?? 0x86a196], x * 9),
});
// behind the low railings beside the door, and a slim shrub against the wall behind them
function doorBeds(G, fine) {
  const P = small(G, fine), at = (a, b, h) => { const [x, z] = world(a, b); return [x, DOOR + h, z]; }; for (const s of [-1, 1]) { [[3.1, 11.75, 0.34], [3.55, 11.6, 0.52], [3.85, 11.8, 0.46], [4.2, 11.62, 0.4], [4.55, 11.8, 0.3]].forEach(([a, b, k], i) => P.tuft(...at(s * a, b, -0.03), dice(210 + s * 20 + i), k * (s > 0 ? 1 : 0.85), 0)); P.bush(...at(s * 4.3, 11.45, -0.03), 0.19, 1.35, 90 + s, SLIM); const [x, y, z] = at(s * 4.3, 11.45, 0.95); P.bush(x + 0.05, y, z, 0.14, 0.6, 95 + s, SLIM); }
}
// ---- in the beds between the stairs and the round terraces, in the boxes beside the lower flight and on the two corner posts beside the door: strap leaves, low bushes, a stiff rosette that has been up there for years
const PALE = [0x4d5a35, 0x8a9a55], GREEN = { foot: 0x4c5f2c, tip: 0x8ba04e, rim: 0xc3c070 };
function boxes(G, fine) {
  const P = small(G, fine), D = dice(37); let i = 0; const put = (a, b, y, k) => { const [x, z] = world(a, b), big = D(), tall = D(); i++; if (k > 0.72) P.rosette(x, y - 0.02, z, 0.34 + 0.2 * big, 400 + i, { n: 22, wide: 0.24, S: 3, bend: 0.6, ...(k > 0.86 ? GREEN : {}) }); else if (k > 0.3) P.tuft(x, y - 0.02, z, dice(3700 + i), 0.34 + 0.26 * big, k > 0.62 ? 1 : 0); else { const r = 0.18 + 0.16 * big; P.bush(x, y - 0.04, z, r, r * (1 + 0.5 * tall), 430 + i, k < 0.12 ? PALE : undefined); } };
  for (const s of [-1, 1]) { const m = a => s > 0 ? a : 0.12 - a; for (let q = 0; q < 13; q++) { const t = -1 + 2 * (q + 0.5) / 13; put(m(5.25 + 0.55 * (D() - 0.5) * 2), 19.85 + 1.75 * t, 90.27, D()); } for (let q = 0; q < 6; q++) put(m(3.65 + 1.15 * D()), 23.62 + 1.6 * (q + 0.5) / 6, 88.95, 0.7 * D()); for (let q = 0; q < 3; q++) put(m(5.5 + 0.55 * D()), 24.5 + 1.1 * (q + 0.5) / 3, 88.56, 0.6 * D()); }
  { const [x, z] = world(-5.75, 20.95); if (fine) yucca(G, x, 90.27, z, 2.45, 0.86, 480); else { G.use(0x6b5d4c, { ...flat, rough: 0.95 }); G.tube(x, 90.2, z, x + 0.14, 92.3, z - 0.12, 0.08, 0.07, 4); lump(G, x + 0.15, 91.95, z - 0.12, 0.62, 1.35, [0x7a7350, 0x8c9a5e]); } }
  const { x: [x0, x1], z: [z0, z1], earth } = POST, u = (x0 + x1) / 2, v = (z0 + z1) / 2; { const [x, z] = world(-u + 0.1, v - 0.1); P.rosette(x, earth, z, 0.95, 470, { n: 34, wide: 0.13, S: 4, bend: 0.5, foot: 0x46582f, tip: 0x7f9458, rim: 0xa9b070 }); } { const [x, z] = world(u, v); P.bush(x, earth - 0.05, z, 0.42, 0.5, 471, PALE); P.bush(x - 0.3, earth - 0.05, z + 0.35, 0.27, 0.3, 472); } for (const s of [-1, 1]) for (let q = 0; q < 5; q++) { const [x, z] = world(s * (x0 + 0.38 + (x1 - x0 - 0.76) * D()), z0 + 0.38 + (z1 - z0 - 0.76) * D()); P.tuft(x, earth - 0.03, z, dice(4700 + q + s * 10), 0.25 + 0.15 * D(), 0); }
}
// ---- on the low wall a black pipe that keeps people from sitting on it, in the north-west a fence of wire between black posts
function fence(G, W) {
  const p = (r, t, y) => { const [x, z] = world(...arc(...LOT.at, r, t, t, 1)[0]); return [x, y, z]; }, pipe = (r, t0, t1, top) => { const n = ceil((t1 - t0) / 4), y = top + 0.075; for (let i = 0; i < n; i++) { const a = t0 + (t1 - t0) * i / n, b = t0 + (t1 - t0) * (i + 1) / n; G.tube(...p(r, a, y), ...p(r, b, y), 0.022, 0.022, 8, i === n - 1 || !i); if (i % 2 === 0) G.tube(...p(r, a + 0.4, top - 0.02), ...p(r, a + 0.4, y), 0.011, 0.011, 6); } }; G.at(0, 0, 0, 0); G.use(0x1c1e1f, { ...flat, rough: 0.42 });
  pipe(LOT.wall - 0.06, 17, 53.6, 87.4); pipe(LOT.wall - 0.06, 58, 93, 87.4); pipe(LOT.wall + 0.13, 142, 213.5, 87.34);
  const r = LOT.wall + 0.15, t0 = 98.4, t1 = 141, n = 7, y0 = 87.34, y1 = y0 + 0.75, d = (t1 - t0) / n; for (let i = 0; i <= n; i++) { const [x, , z] = p(r, t0 + d * i, 0), [u, , v] = p(r + 1, t0 + d * i, 0); G.beam(x, y0 - 0.12, z, x, y1 + 0.05, z, 0.085, 0.085, u - x, 0, v - z, true); if (i === n) break; const a = t0 + d * i, b = a + d; G.beam(...p(r, a, y1), ...p(r, b, y1), 0.05, 0.09, 0, 1, 0); G.beam(...p(r, a, y0 + 0.06), ...p(r, b, y0 + 0.06), 0.04, 0.05, 0, 1, 0); }
  W.use(0x55595a, 1); for (let i = 0; i < n; i++) { const [ax, , az] = p(r, t0 + d * i, 0), [bx, , bz] = p(r, t0 + d * (i + 1), 0), m = 34; for (let k = 1; k < m; k++) { const t = k / m, x = ax + (bx - ax) * t, z = az + (bz - az) * t; W.seg(x, y0 + 0.07, z, x, y1 - 0.04, z, 0.0016); } for (let k = 1; k < 10; k++) { const y = y0 + 0.07 + 0.064 * k; W.seg(ax, y, az, bx, y, bz, 0.0016); } }
}
// ---- leaves that the wind has left in the gutters, behind the island and in the corners of the landings
function drifts(G) {
  G.at(0, 0, 0, 0); const sty = STY['hill-leaf'], lay = (a, b, up = 0.004) => { const [x, y, z] = on([a, b]); return y ? [x, y + up, z] : null; }, line = (P, off, wide) => (u, v) => { const k = u * (P.length - 1.001), i = floor(k), f = k - i, [a, b] = P[i], [c, d] = P[i + 1], L = hypot(c - a, d - b) || 1, o = off + wide * v * v; return lay(a + (c - a) * f - (d - b) / L * o, b + (d - b) * f + (c - a) / L * o); };
  strew(G, 420, line([...FRONT_CURB].reverse(), 0.05, 1.1), { seed: 61, sty, drift: 0.5 }); strew(G, 420, line(arc(...LOT.at, LOT.curb - 0.02, 98, 226, 40), 0.03, 1.2), { seed: 62, sty, drift: 0.52 }); strew(G, 160, line(arc(CA, CB, 5.43, 360, 0, 40), 0.03, 0.6), { seed: 63, sty, drift: 0.6 }); strew(G, 200, line(arc(...LOT.at, LOT.wall - 0.24, 97, 213, 40), 0.02, 1.4), { seed: 64, sty, drift: 0.55 });
  strew(G, 150, (u, v) => lay(-6 + 12 * u, 32 + 3.4 * v), { seed: 65, sty, drift: 0.5 }); for (const s of [-1, 1]) { strew(G, 70, (u, v) => lay(s * (2.72 - 1.6 * v * v), 17.95 + 5.2 * u), { seed: 66 + s, sty, drift: 0.45 }); strew(G, 60, (u, v) => lay(s * (4.75 - 2 * v * v), 12.25 + 2.3 * u), { seed: 69 + s, sty, drift: 0.45 }); strew(G, 50, (u, v) => lay(s * (3 - 2.4 * v * v), 26.1 + 4 * u), { seed: 72 + s, sty, drift: 0.45 }); }
}

// The telescopes, the plate and the sign as one sees them from fifty metres and more
function plainScope(G) { G.use(0x2a2d2e, { ...flat, rough: 0.5 }); G.box(-0.045, 0, -0.045, 0.045, 0.8, 0.045, 'b'); G.use(0x9fa4a5, { ...flat, rough: 0.4 }); G.box(-0.17, 0.78, -0.12, 0.17, 1.24, 0.15, ''); }
function plainPlate(G) { const [x, z] = world(0, FRONT); stand(G, [x, 0, z], 345.14); G.use(0x54462f, { ...flat, rough: 0.4 }); G.box(-2.54, 88.2, 0, 2.54, 88.8, 0.03, 'k'); }
function plainBay(G) { G.use(0x9aa0a2, { ...flat, rough: 0.5 }); G.box(-0.03, 0, -0.03, 0.03, 3.9, 0.025, 'b'); G.use(0x9a9d9c, { ...flat, rough: 0.45 }); G.box(-0.1525, 3.22, 0.024, 0.1525, 3.88, 0.028, 'f'); G.use(0x35609f, { ...flat, rough: 0.4 }); G.quad(-0.1525, 3.22, 0.029, 0.1525, 3.22, 0.029, 0.1525, 3.88, 0.029, -0.1525, 3.88, 0.029); }

export default (ctx, near) => {
  const F = forms(ctx, near, 'car park'), bars = ctx.thin();
  F.two('rim and plinth', 12, (G, fine) => { rim(G, fine); plinth(G, fine); }); F.two('island', 18, island); F.two('paint', 10, (G, fine) => { paint(G, fine); if (fine) seams(G); });
  TALL.forEach(([a, b, r, h], i) => F.two(`shrub ${i}`, 14, (G, fine) => shrub(G, on([a, b]), r, h, 34 + i, fine, 1.5))); F.two('hedge', 16, (G, fine) => hedge(G, HEDGE, level(87.17), 1.0, 0.93, 5, fine)); F.two('beds beside the stairs', 16, boxes); F.two('beds beside the door', 16, doorBeds);
  F.two('telescopes', 16, (G, fine) => SCOPES.forEach((q, i) => { const [x, z] = world(...q.at); stand(G, [x, q.y, z], q.face + 3 * (i % 3) - 3); fine ? scope(G, -3 - 2 * (i % 3)) : plainScope(G); }));
  F.two('plate and sign', 16, (G, fine) => { fine ? plate(G) : plainPlate(G); stand(G, on(SIGN.at), SIGN.face); fine ? bay(G) : plainBay(G); });
  F.small('rails', 19, G => { guard(G, bars); fence(G, bars); door(G, bars); for (const f of [UPPER, LOWER]) handrail(G, [f.foot[1], f.y[0]], [f.head[1], f.y[1]]); handrail(G, [DOORSTEPS[0][1], 91.1], [11.5, 91.7], 0.1); pipes(G, STAIR_NW, STAIR_NW.wide / 2 - 0.12); pipes(G, STAIR_NW, 0.12 - STAIR_NW.wide / 2); });
  F.small('edges of the steps', 26, G => { for (const f of [UPPER, LOWER]) nosings(G, f); }); F.small('leaves', 66, drifts); F.end();
  if (near) ctx.wires('car park pickets', bars, { round: true, feature: 0.04 });
};
