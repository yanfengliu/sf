import { plain } from '../../src/world/assets/landmarks/styles.js';
import { settle as calm, clump, cushion, dice, mix, pick } from '../marina/plants.js';
import { once, settle, squares, stamp } from './kit.js';
import { BASIN, BAY, BOW, START, walkY } from './legion-lines.js';
import { lions, riders } from './legion-riders.js';
import { noise } from './legion-sculpt.js';
import { C, PLACE, STY } from './legion-stone.js';

// Before the Legion of Honor (an entry of its own): balustrade round the two lawns, walk with its rails and lamps, clipped hedges, lions, El Cid and Joan of Arc on their pedestals, rim of the basin. Lines and heights: legion-lines.js; the ground itself: ground.js; panels, balusters, rails, lamps and beds: photographs of 2008 to 2021.
plain('lhCast', 'concrete', { weather: [0.16, 0.24, 0.16, 0] });
const { hypot, atan2, round, max, min, sqrt, floor, cos, sin, PI } = Math, FOOT = 113.95, UNDER = 114.53, TOP = 114.77;

// ---- balustrade ----
// Its pieces: P: line, n: panels between broad posts; ends: a post at both ends (the one at the lion is his pedestal).
const PIECES = [{ P: START, n: 1, first: true }, { P: BOW, n: 10, bow: true }, { P: [BAY[0], BAY[1]], n: 1, first: true }, { P: [BAY[1], BAY[2]], n: 3 }, { P: [BAY[2], BAY[3]], n: 1 }, { P: [BAY[3], BAY[4]], n: 2, open: true }];
const RAIL = [[0.15, UNDER], [0.17, 114.57], [0.225, 114.6], [0.225, 114.7], [0.2, TOP], [-0.2, TOP], [-0.225, 114.7], [-0.225, 114.6], [-0.17, 114.57], [-0.15, UNDER]], BASE = [[0.21, 112.1], [0.21, 113.9], [0.17, FOOT], [-0.17, FOOT], [-0.21, 113.9], [-0.21, 112.1]];
const RAIL0 = [[0.225, UNDER], [0.225, TOP], [-0.225, TOP], [-0.225, UNDER]], BASE0 = [[0.21, 112.1], [0.21, FOOT], [-0.21, FOOT], [-0.21, 112.1]];
const lengths = P => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return D; };
const along = (P, D) => s => { let i = 1; while (i < P.length - 1 && D[i] < s) i++; const l = D[i] - D[i - 1], t = (s - D[i - 1]) / l, a = P[i - 1], b = P[i]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
function balustrade(G, B, T, side, near) {
  for (const { P, n, bow, first, open } of PIECES) {
    const D = lengths(P), L = D.at(-1), at = along(P, D), X = x => x * side, q = (s, o, y) => [X(s[0] - s[3] * o), y, s[1] + s[2] * o];
    // rail and foot: profiles along the line, longer by half their width at corners
    const S = bow ? P.map((p, i) => { const a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [...p, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; }).filter((_, i) => near || i % 2 === 0) : [at(-0.225), at(L + 0.225)];
    for (const [prof, seed] of [[near ? RAIL : RAIL0, 21], [near ? BASE : BASE0, 22]]) { G.use(C.light, { sty: STY.lhStain, seed }); let u = 0; for (let i = 0; i + 1 < S.length; i++) { const v = u + hypot(S[i + 1][0] - S[i][0], S[i + 1][1] - S[i][1]); for (let k = 0; k + 1 < prof.length; k++) { const [o, y] = prof[k], [p, z] = prof[k + 1], a = q(S[i], o, y), b = q(S[i + 1], o, y), c = q(S[i + 1], p, z), d = q(S[i], p, z); side > 0 ? G.quad(...a, ...b, ...c, ...d, u, y, v, z) : G.quad(...b, ...a, ...d, ...c, v, y, u, z); } u = v; } if (!bow) for (const [s, e] of [[S[0], -1], [S[1], 1]]) { const m = prof.length; for (let k = 0; k + 1 < m - 1 - k; k++) { const a = q(s, ...prof[k]), b = q(s, ...prof[k + 1]), c = q(s, ...prof[m - 2 - k]), d = q(s, ...prof[m - 1 - k]); e * side > 0 ? G.quad(...a, ...d, ...c, ...b) : G.quad(...d, ...a, ...b, ...c); } } }
    // broad posts, each with a sunk field on both faces
    const wide = 0.5, posts = Array.from({ length: n + 1 }, (_, i) => L * i / n);
    posts.forEach((d, i) => { const corner = !bow && (i === 0 || i === n); if ((open && i === n) || (i === 0 && !bow && !first)) return; const s = at(d), h = corner ? 0.42 : wide; G.at(X(s[0]), 0, s[1], atan2(-s[3], X(s[2]))); G.use(C.light, { sty: STY.lhStain, seed: 23 + i }); G.box(-h, FOOT, -0.17, h, UNDER, 0.17, 'bt'); if (corner) G.box(-0.17, FOOT, -h, 0.17, UNDER, h, 'bt');
      if (near) { G.use(C.shade, { sty: STY.paint }); const f = (a, b, c, d) => { G.quad(a, c, 0.172, b, c, 0.172, b, d, 0.172, a, d, 0.172); G.quad(b, c, -0.172, a, c, -0.172, a, d, -0.172, b, d, -0.172); }, w = h - 0.09; f(-w, w, 114.05, 114.066); f(-w, w, 114.43, 114.446); f(-w, 0.016 - w, 114.05, 114.446); f(w - 0.016, w, 114.05, 114.446); } G.at(); });
    for (let i = 0; i < n; i++) { const a = posts[i] + (!bow && i === 0 ? 0.42 : wide), b = posts[i + 1] - (open && i === n - 1 ? 0.02 : !bow && i === n - 1 ? 0.42 : wide), m = round((b - a) / 0.212); if (m < 1) continue; if (near) { for (let k = 0; k < m; k++) { const s = at(a + (k + 0.5) * (b - a) / m); stamp(B, T(), X(s[0]), FOOT, s[1], 0.4 * k); } continue; }
      const k = bow ? 2 : 1, c = round((b - a) / k / 0.17); G.use(0xaca799, { sty: STY.lhBal, seed: 24 }); for (let j = 0; j < k; j++) { const s = at(a + (b - a) * j / k), t = at(a + (b - a) * (j + 1) / k); for (const [e, f] of [[s, t], [t, s]]) G.quad(X(e[0]), FOOT, e[1], X(f[0]), FOOT, f[1], X(f[0]), UNDER, f[1], X(e[0]), UNDER, e[1], 0, 0, c, 1); } }
  }
}

// ---- walk ----
const STEEL = 0x9b9d97, LAMPS = [57.6, 63.2, 68.8, 74.4, 80, 85.6];
const STEPS = [[-15.5, 0], [-9.35, 0], [9.35, 1], [15.6, 0]], FEET = [9.6, 11.7, 13.8, 15.85], LOW = [87.7, 92.6, 97.4]; // lamps at the head of the steps (one of them is amber), at their foot, and low at the rails: the photograph at night
const bar = (G, x, za, zb, w, h, a = walkY(za) + 0.91, b = walkY(zb) + 0.91) => { G.quad(x - w, a, za, x - w, b, zb, x - w, b + h, zb, x - w, a + h, za); G.quad(x + w, b, zb, x + w, a, za, x + w, a + h, za, x + w, b + h, zb); G.quad(x - w, b + h, zb, x + w, b + h, zb, x + w, a + h, za, x - w, a + h, za); };
function bollard(G, x, y, z, near) {
  G.at(x, y - 0.02, z); G.use(0xa9a9a3, { sty: STY.lhCast, rough: 0.8 }); if (!near) { G.box(-0.095, 0, -0.095, 0.095, 0.98, 0.095, 'b'); G.at(); return; }
  G.lathe(0, 0, [[0.105, 0], [0.105, 0.76], [0.08, 0.77]], 12, { smooth: true }); G.lathe(0, 0, [[0.08, 0.86], [0.108, 0.865], [0.108, 0.9], [0.085, 0.965], [0.045, 1], [0, 1.01]], 12, { smooth: true }); G.use(0xe9e4d2, { sty: STY.paint, rough: 0.4 }); G.lathe(0, 0, [[0.08, 0.77], [0.08, 0.86]], 12, { smooth: true }); G.at();
}
function walk(G, near) {
  for (const [x] of STEPS) bollard(G, x, 113.86, 90.2, near);
  for (const x of [-3.28, -1.64, 0, 1.64, 3.28]) { G.at(x, walkY(103.4) - 0.02, 103.4); G.use(0x8b8475, { sty: STY.lhCast, rough: 0.8 }); if (near) G.lathe(0, 0, [[0.07, 0], [0.07, 0.72], [0.055, 0.78], [0, 0.8]], 12, { smooth: true }); else G.box(-0.06, 0, -0.06, 0.06, 0.79, 0.06, 'bt'); G.at(); } // posts across the foot of the walk
  for (const [x, y] of [[-23.5, 115.42], [-11.4, 115.81], [11.4, 115.88], [23.5, 115.28]]) { // boxes on the lawn whose lamps light the front
    G.at(x, y, 60.25); G.use(0x30312e, { sty: STY.metal, rough: 0.6 }); if (!near) { G.box(-0.6, -0.15, -0.28, 0.6, 0.44, 0.28, 'b'); G.at(); continue; }
    G.quad(-0.62, -0.15, 0.3, 0.62, -0.15, 0.3, 0.56, 0.46, 0.2, -0.56, 0.46, 0.2); G.quad(0.62, -0.15, -0.3, -0.62, -0.15, -0.3, -0.62, 0.1, -0.3, 0.62, 0.1, -0.3); for (const k of [-1, 1]) { const q = [[0.62, -0.15, 0.3], [0.62, -0.15, -0.3], [0.62, 0.1, -0.3], [0.56, 0.46, 0.2]].map(p => [k * p[0], p[1], p[2]]); (k < 0 ? q.reverse() : q); G.quad(...q.flat()); }
    G.use(0xb9bdb6, { sty: STY.paint, rough: 0.25 }); G.quad(0.62, 0.1, -0.3, -0.62, 0.1, -0.3, -0.56, 0.46, 0.2, 0.56, 0.46, 0.2); G.at();
  }
  if (near) for (const s of [-1, 1]) { // short rails at both ends of the steps; small lamps in the first step and low at the rails of the walk
    for (const x of [8.62, 16.9]) { G.use(STEEL, { sty: STY.metal, rough: 0.5 }); const P = [[89.95, 114.75], [90.4, 114.75], [92.4, 114.02], [92.8, 114.02]]; for (let i = 0; i < 3; i++) bar(G, s * x, P[i][0], P[i + 1][0], 0.021, 0.042, P[i][1], P[i + 1][1]); for (const [z, a, b] of [[90.35, 113.8, 114.76], [92.45, 113.08, 114.03]]) G.box(s * x - 0.02, a, z - 0.02, s * x + 0.02, b, z + 0.02, 'bt'); }
    G.use(0xe9e4d2, { sty: STY.paint, rough: 0.4 }); for (const x of FEET) G.box(s * x - 0.055, 113.17, 92.2, s * x + 0.055, 113.23, 92.24, 'k'); for (const z of LOW) G.box(min(s * 4.9, s * 4.95), walkY(z) + 0.16, z - 0.05, max(s * 4.9, s * 4.95), walkY(z) + 0.24, z + 0.05, '');
  }
  for (const s of [-1, 1]) {
    const x = s * 4.8; for (const [a, b] of [[56, 89], [91, 104]]) { G.use(STEEL, { sty: STY.metal, rough: 0.5 }); bar(G, x, a, b, 0.03, 0.045); const n = round((b - a) / (near ? 1.5 : 4.5)); for (let i = 0; i <= n; i++) { const z = a + (b - a) * i / n, y = walkY(z); G.box(x - 0.02, y - 0.05, z - 0.03, x + 0.02, y + 0.92, z + 0.03, 'bt'); } }
    for (const z of LAMPS) bollard(G, s * 5.25, walkY(z), z, near);
    G.use(C.light, { sty: STY.lhStain, seed: 31 }); G.box(min(s * 5.2, s * 8.3), 112.8, 90.55, max(s * 5.2, s * 8.3), 114.24, 92); // block at the inner end of the steps
    for (const q of s < 0 ? [8.45, 12.75, 17.05] : [8.4, 12.65, 16.95]) { // signs of the parking places: yellow sleeve, post, plate
      G.at(s * q, 113.06, 94.42); G.use(0xc9a227, { sty: STY.paint, rough: 0.6 }); G.lathe(0, 0, [[0.075, -0.1], [0.075, 0.96], [0.03, 1]], near ? 10 : 4, { smooth: true }); G.use(STEEL, { sty: STY.metal, rough: 0.5 }); G.box(-0.025, 0.9, -0.02, 0.025, 2.88, 0.02); G.use(0xd8d8d2, { sty: STY.paint, rough: 0.5 }); G.box(-0.155, 2.38, 0.02, 0.155, 2.85, 0.03, ''); G.use(0x2f5b8f, { sty: STY.paint, rough: 0.5 }); G.quad(-0.14, 2.52, 0.0315, 0.14, 2.52, 0.0315, 0.14, 2.835, 0.0315, -0.14, 2.835, 0.0315); G.at();
    }
  }
}

// ---- beds: a clipped hedge on their outer side and across their lower end, bare earth inside, daisies and dark flax at the foot of the walk ----
const HEDGE = [[[8, 56.4], [8, 88.6], [5.35, 88.6]], [[8.6, 89.75], [13.5, 89.75]]], SECTION = [[-0.25, -0.1], [-0.275, 0.33], [-0.22, 0.45], [0, 0.475], [0.22, 0.45], [0.275, 0.33], [0.25, -0.1]];
const soil = z => walkY(z) - 0.06;
function leaf(G, R, p, n, l, col) { const w = R() * 6.28, h = hypot(...n) || 1, N = n.map(v => v / h), c = [cos(w), 0.2, sin(w)], u = [N[1] * c[2] - N[2] * c[1], N[2] * c[0] - N[0] * c[2], N[0] * c[1] - N[1] * c[0]], k = l * (0.7 + 0.6 * R()) / (hypot(...u) || 1), U = u.map(v => v * k), V = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]].map(v => v * 0.55), o = G.n; G.use(col, { sty: STY.pfaLeaf, rough: 0.86, ao: 0.95 }); for (const [a, b] of [[-0.5, 0], [0, -0.5], [0.5, 0], [0, 0.5]]) G.v(p[0] + U[0] * a + V[0] * b + N[0] * 0.012, p[1] + U[1] * a + V[1] * b + N[1] * 0.012, p[2] + U[2] * a + V[2] * b + N[2] * 0.012, ...N, 0, 0); G.t(o, o + 1, o + 2); G.t(o, o + 2, o + 3); }
function beds(G, L, near) {
  const R = dice(77), Q = near ? SECTION : [0, 2, 4, 6].map(k => SECTION[k]), out = k => { const a = Q[max(0, k - 1)], b = Q[min(Q.length - 1, k + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  for (const s of [-1, 1]) for (const P of near ? HEDGE : HEDGE.flatMap(l => l.slice(1).map((b, i) => { const a = l[i], d = hypot(b[0] - a[0], b[1] - a[1]), e = [0.22 * (b[0] - a[0]) / d, 0.22 * (b[1] - a[1]) / d]; return [i ? [a[0] - e[0], a[1] - e[1]] : a, i || l.length < 3 ? b : [b[0] + e[0], b[1] + e[1]]]; }))) {
    const D = lengths(P), at = along(P, D), n = near ? round(D.at(-1) / 0.42) : D.at(-1) > 9 ? 3 : 1, S = Array.from({ length: n + 1 }, (_, i) => at(D.at(-1) * i / n)), m = Q.length, o = G.n, point = (i, k) => { const [x, z, tx, tz] = S[i], [a, h] = Q[k], b = near ? 1 + 0.16 * (noise(x * 2.3 + 9, k * 1.3, z * 2.3) - 0.5) : 1.07; return [s * (x - tz * a * b), soil(z) + h * b, z + tx * a * b]; };
    for (let i = 0; i <= n; i++) for (let k = 0; k < m; k++) { const [x, z, tx, tz] = S[i], [no, up] = out(k); G.use(mix(0x33491f, 0x4d6a2b, min(1, 0.55 + 0.4 * noise(x * 3, k, z * 3))), { sty: STY.pfaLeaf, rough: 0.9, ao: k === 0 || k === m - 1 ? 0.45 : 0.9 }); G.v(...point(i, k), -s * tz * no, up, tx * no, x, z); }
    for (let i = 0; i < n; i++) for (let k = 0; k + 1 < m; k++) { const a = o + i * m + k, b = a + 1, c = a + m, d = c + 1; if (s < 0) { G.t(a, c, d); G.t(a, d, b); } else { G.t(a, d, c); G.t(a, b, d); } }
    if (near) for (let i = 0; i < D.at(-1) * 80; i++) { const e = R() * n, j = min(n - 1, floor(e)), t = e - j, k = min(m - 2, floor(0.5 + R() * (m - 1.5))), f = R(), a = point(j, k), b = point(j + 1, k), c = point(j, k + 1), [no, up] = out(k), [, , tx, tz] = S[j]; leaf(L, R, a.map((v, h) => v + (b[h] - v) * t + (c[h] - v) * f), [-s * tz * no, up, tx * no], 0.055, mix(0x44601f, 0x7a9a3c, R())); }
  }
  // flowers: their places are the same near by and far away
  const D = dice(78); for (const s of [-1, 1]) {
    const daisies = Array.from({ length: 15 }, () => [5.7 + 1.7 * D(), 83.4 + 4.6 * D(), 0.3 + 0.16 * D()]), flax = Array.from({ length: 5 }, (_, i) => [9 + 0.95 * i, 89.05 + 0.3 * D()]), weeds = Array.from({ length: 26 }, () => [5.6 + 1.9 * D(), 57 + 25 * D(), 0.12 + 0.1 * D()]);
    if (!near) { const cone = (x, z, r, h, col, n = 5) => { G.use(col, { sty: STY.pfaLeaf, rough: 0.9 }); G.lathe(s * x, z, [[r, soil(z)], [0, soil(z) + h * 1.15]], n); }; for (const [x, z, r] of daisies) cone(x, z, r, r * 1.2, 0x5f6c2d); for (const [x, z] of flax) cone(x, z, 0.36, 0.6, 0x5b4038); for (const [x, z, r] of weeds) cone(x, z, r * 1.5, r, 0x5f7234, 3); continue; }
    for (const [x, z, r] of daisies) { const y = soil(z); cushion(L, R, s * x, z, y, { r, h: r * 1.15, n: 46, leaf: 0.075, cols: [0x51672a, 0x7d8f3f] }); for (let k = 0; k < 16; k++) { const a = R() * 6.28, q = r * sqrt(R()) * 0.95; leaf(L, R, [s * x + q * cos(a), y + r * 1.15 * sqrt(max(0.05, 1 - (q / r) ** 2)) + 0.05, z + q * sin(a)], [0.3 * (R() - 0.5), 1, 0.3 * (R() - 0.5)], 0.06, pick(R, [0xf0c524, 0xf6d64a, 0xe2ad1a])); } }
    for (const [x, z] of flax) clump(L, R, s * x, z, soil(z), { high: 0.75, wide: 1, n: 34, thick: 0.02, bow: 0.4, cols: [0x4a3a30, 0x5b3d36, 0x6e4a41] });
    for (const [x, z, r] of weeds) cushion(L, R, s * x, z, soil(z), { r, h: r * 1.15, n: 18, leaf: 0.06, cols: [0x4b5f2b, 0x72833c] });
  }
}

// ---- rim of the basin: cast stone in 24 pieces, a step outside, the wall down into the water ----
function basin(G, near) {
  G.at(0, 0, BASIN.z); G.use(0xa39c8c, { sty: STY.lhCast, rough: 0.88 }); G.lathe(0, 0, near ? [[13.72, 112.6], [13.72, 112.98], [13.66, 113.01], [12.44, 113.03], [12.4, 113.05], [12.4, 113.2], [12.36, 113.235], [11.4, 113.235], [11.35, 113.2], [11.35, 111.9]] : [[13.76, 113], [12.44, 113.03], [12.44, 113.235], [11.39, 113.235], [11.39, 111.9]], near ? 96 : 32);
  if (near) { G.use(0x5e584c, { sty: STY.paint }); for (let i = 0; i < 24; i++) { const a = i / 12 * PI, c = cos(a), s = sin(a), p = (r, o) => [r * s + o * c, 113.238, r * c - o * s]; G.quad(...p(12.37, -0.006), ...p(12.37, 0.006), ...p(11.39, 0.006), ...p(11.39, -0.006)); } } G.at();
}

// ---- pedestals ----
function pedestals(G, near) {
  for (const s of [-1, 1]) { G.use(C.light, { sty: STY.lhCast, rough: 0.88, seed: 40 + s }); squares(G, s * 18.55, 91.65, [[1.38, 112.8], [1.38, 113.42], [1.3, 113.5], [1.22, 113.64], [1.2, 113.68], [1.2, 114.5], [1.24, 114.55], [1.31, 114.62], [1.31, 114.75]], { hz: 0.86, top: true }); }
  const block = (x, z, prof, hz, seed) => { G.use(0xb1ada4, { sty: STY.lhCast, rough: 0.85, seed }); squares(G, x, z, near ? prof : prof.filter((_, i) => [0, 1, 3, 5, 8, 10, 12].includes(i)), { hz, top: true }); };
  block(35.75, 78, [[1.42, 113.5], [1.42, 114.28], [1.4, 114.3], [1.08, 114.3], [1.07, 114.9], [1.04, 114.95], [0.93, 115.05], [0.82, 115.26], [0.78, 115.4], [0.74, 115.45], [0.705, 116.66], [0.7, 116.72], [0.66, 116.75]], 2.35, 51);
  block(-41.25, 78.1, [[2.08, 113.6], [2.08, 114.36], [2.06, 114.38], [1.78, 114.38], [1.77, 114.92], [1.74, 114.97], [1.63, 115.07], [1.52, 115.28], [1.48, 115.4], [1.44, 115.46], [1.405, 117.05], [1.4, 117.1], [1.36, 117.14]], 1.3, 52);
}

export default (ctx, near) => {
  const G = ctx.geo(), extra = () => near ? ctx.geo() : G, B = extra(), L = extra(), H = extra(), M = extra(), T = once(() => { const g = ctx.geo(); g.use(C.light, { sty: STY.paint, rough: 0.88 }); g.lathe(0, 0, [[0.07, 0], [0.05, 0.075], [0.08, 0.2], [0.036, 0.42], [0.062, 0.495], [0.07, 0.58]], 6, { smooth: true }); return g; });
  for (const s of [-1, 1]) balustrade(G, B, T, s, near); walk(G, near); basin(G, near); pedestals(G, near); beds(H, L, near); riders(M, near); lions(G, near); calm(H); if (near) calm(L);
  ctx.put('forecourt', settle(G, PLACE)); if (near) { ctx.put('balusters round the lawns', settle(B, PLACE)); ctx.put('El Cid and Joan of Arc', settle(M, PLACE)); ctx.put('hedges', settle(H, PLACE)); ctx.put('leaves and flowers', settle(L, PLACE), { feature: 0.04 }); }
  for (const s of [-1, 1]) for (const z of LAMPS) ctx.glow(PLACE.w(s * 5.25, walkY(z) + 0.8, z), { cd: 22, tone: 1, reach: 6 });
  for (const [x, amber] of STEPS) ctx.glow(PLACE.w(x, 114.66, 90.2), { cd: 26, tone: amber ? [1.5, 0.82, 0.36] : [0.96, 0.98, 1.16], reach: 7 });
  for (const s of [-1, 1]) { for (const x of FEET) ctx.glow(PLACE.w(s * x, 113.2, 92.36), { cd: 2.2, tone: 0, reach: 2.4 }); for (const z of LOW) ctx.glow(PLACE.w(s * 4.8, walkY(z) + 0.2, z), { cd: 2.2, tone: 0, reach: 2.4 }); }
};
