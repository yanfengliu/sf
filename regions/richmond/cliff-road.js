import { STY, plain } from '../../src/world/assets/landmarks/styles.js';
import { mix } from '../marina/plants.js';
import { CH } from './cliff-plan.js';
import { face } from './cliff-heights.js';
import { clamp, noise } from './relief.js';

// The road's edge over the beach, south of the Cliff House (an entry of its own): seven flat arches that carry the sidewalk over the rock, after them the sloping sea wall, along all of it the parapet. Line and heights: laser scan of 2023 (axes: cliff-lines.js); arches, brackets and panels: photograph from Ocean Beach.
plain('chSlope', 'concrete', { joint: [3.05, 2.1, 0.02, 0.2], weather: [0.2, 0.5, 0.12, 0] });
const { hypot, atan2, max, min, abs, cos, sin, round, PI } = Math;
// Middle of the parapet every 5 m: [u, v, height of the sidewalk, how far out the wall's foot lies, height of the beach there, height of the wall half way].
const LINE = [
  [22, 95.5, 18.02, 5, 3.3, 9], [23.38, 98.82, 17.72, 5, 3.3, 9], [25.55, 103.31, 17.39, 5, 3.3, 9], [27.88, 107.73, 17.04, 5, 3.3, 9], [30.02, 112.15, 16.67, 5, 3.3, 9], [31.98, 116.75, 16.31, 5, 3.3, 9], [33.58, 121.33, 15.98, 5, 3.3, 9], [35.01, 126.12, 15.64, 5, 3.3, 9], [36.14, 130.98, 15.32, 5, 3.3, 8.4],
  [36.99, 135.81, 15.01, 5, 3.3, 8.3], [37.69, 140.77, 14.71, 5.3, 3.39, 8.35], [38.42, 145.72, 14.45, 5.6, 3.45, 8.7], [39.12, 150.67, 14.18, 5.58, 3.57, 9.4], [39.82, 155.63, 13.92, 5.5, 3.71, 9.8], [40.54, 160.58, 13.68, 5.62, 3.79, 9.8], [41.26, 165.54, 13.45, 5.75, 3.61, 9.4], [42.12, 170.53, 13.21, 5.62, 3.69, 9.5],
  [42.99, 175.47, 13, 5.5, 3.65, 9], [44.08, 180.36, 12.81, 5.5, 3.79, 8.87], [45.24, 185.22, 12.62, 5.38, 4.05, 8.7], [46.5, 190.06, 12.42, 5.12, 4.39, 8.8], [47.87, 194.87, 12.24, 4.88, 4.68, 8.6], [49.36, 199.65, 12.05, 4.5, 4.93, 8.6], [51.03, 204.53, 11.87, 4.12, 5.14, 8.7], [52.71, 209.24, 11.68, 4, 5.18, 8.74],
  [54.55, 213.89, 11.5, 4.12, 5.28, 8.8], [56.4, 218.53, 11.33, 4.5, 5.32, 8.75], [58.34, 223.14, 11.14, 4.88, 5.32, 8.77], [60.22, 227.78, 10.95, 5, 5.47, 8.9], [62.13, 232.36, 10.76, 4.88, 5.73, 8.94], [64, 237.01, 10.54, 4.5, 6.03, 8.9], [65.57, 241.76, 10.27, 4, 6.28, 8.7], [66.88, 246.6, 9.94, 3.55, 6.6, 8.6],
  [67.76, 251.17, 9.6, 3.12, 7.3, 8.7], [68.35, 256.14, 9.23, 2.65, 7.6, 8.55], [68.6, 261.14, 8.84, 2.25, 7.75, 8.4], [68.57, 265.87, 8.47, 2, 8, 8.3],
];
const RUN = [0]; for (let i = 1; i < LINE.length; i++) RUN.push(RUN[i - 1] + hypot(LINE[i][0] - LINE[i - 1][0], LINE[i][1] - LINE[i - 1][1]));
const END = RUN.at(-1), SPAN = 6.5, FIRST = 1.2, SPANS = 7, LAST = FIRST + SPAN * SPANS;
const at = s => { let i = 1; while (i < LINE.length - 1 && RUN[i] < s) i++; const t = (s - RUN[i - 1]) / (RUN[i] - RUN[i - 1]); return LINE[i].map((b, k) => LINE[i - 1][k] + (b - LINE[i - 1][k]) * t); };
// draw(l) works between two places of the line: x along it as seen from the sea, y up from the sidewalk, z out to the sea; afterwards everything leans with the road.
function piece(G, s0, s1, draw) {
  const a = at(s0), b = at(s1), l = hypot(b[0] - a[0], b[1] - a[1]), n = G.n, [ax, , az] = CH.w(a[0], 0, a[1]), [bx, , bz] = CH.w(b[0], 0, b[1]), dx = (bx - ax) / l, dz = (bz - az) / l;
  CH(G, a[0], a[1], atan2(a[1] - b[1], b[0] - a[0])); draw(l);
  for (let q = n; q < G.n; q++) G.P[q * 3 + 1] += a[2] + (b[2] - a[2]) * ((G.P[q * 3] - ax) * dx + (G.P[q * 3 + 2] - az) * dz) / l;
}
const WALL = 0xa79e8b, COPING = 0xb2a996, PIER = 0xa0937c, FENCE = 0xaaa595;
const arch = t => -2.3 + 1.2 * (1 - abs(t) ** 2.6) ** (1 / 2.6); // its underside, t from -1 to 1 between the piers
const EARTH = [[-0.1, 0x1f1a14], [-1.6, 0x33291d], [-3, 0x5d4830], [-4.6, 0x7d6140], [-9.5, 0x6d573b]]; // behind the arches, dark under the slab

function span(G, l, near) {
  const w = l / 2 - 0.3, n = near ? 14 : 6, X = Array.from({ length: n + 1 }, (_, i) => { const t = -cos(PI * i / n); return [l / 2 + w * t, arch(t)]; }), o = G.n;
  for (const [y, c] of EARTH) for (const x of [0, l]) { G.use(c, { sty: STY.chSoil, rough: 1 }); G.v(x, y, -0.32, 0, 0, 1, x, y); } for (let i = 0; i + 1 < EARTH.length; i++) { const p = o + i * 2; G.t(p + 2, p + 3, p + 1); G.t(p + 2, p + 1, p); }
  G.use(PIER, { sty: STY.chFin, rough: 0.95 }); for (let i = 0; i < n; i++) { const [a, p] = X[i], [b, q] = X[i + 1]; G.quad(a, p, 0.28, b, q, 0.28, b, -0.16, 0.28, a, -0.16, 0.28); G.quad(a, p, -0.32, b, q, -0.32, b, q, 0.28, a, p, 0.28); }
  G.box(-0.3, -9.5, -0.32, 0.3, -0.16, 0.28, 'kbt');
  // a valance of half discs under the slab
  const m = 6, r = l / m / 2 - 0.04, k = 7; if (near) for (let i = 0; i < m; i++) { const c = (i + 0.5) * l / m, P = Array.from({ length: k + 1 }, (_, j) => [c - r * cos(PI * j / k), -0.14 - 0.92 * r * sin(PI * j / k)]); G.use(WALL, { sty: STY.concrete, rough: 0.92 }); for (let j = 1; j < k; j++) G.tri(...P[0], 0.44, ...P[j], 0.44, ...P[j + 1], 0.44); for (let j = 0; j < k; j++) G.quad(...P[j], 0.28, ...P[j + 1], 0.28, ...P[j + 1], 0.44, ...P[j], 0.44); }
}
// Pipes of the wire fences that close the arches.
function fence(F, l) { F.use(FENCE, { sty: STY.metal, rough: 0.6 }); for (const q of [0.22, 0.5, 0.78]) F.box(l * q - 0.03, -7.5, -0.03, l * q + 0.03, arch(2 * q - 1), 0.03, 'tb'); for (const y of [-2.35, -4.1]) F.box(0.3, y - 0.02, -0.02, l - 0.3, y + 0.03, 0.02, 'lr'); }

// The sloping wall: a net of places from the parapet down into the sand.
function slope(G, near) {
  const m = round((END - LAST) / (near ? 2 : 9)), n = near ? 7 : 2, H = [], o = G.n; CH(G);
  for (let i = 0; i <= m; i++) {
    const s = LAST - 0.3 + (END - LAST + 0.3) * i / m, p = at(s), a = at(max(0, s - 1)), b = at(min(END, s + 1)), l = hypot(b[0] - a[0], b[1] - a[1]), nu = -(b[1] - a[1]) / l, nv = (b[0] - a[0]) / l, top = p[2] - 0.08;
    H.push(Array.from({ length: n + 1 }, (_, j) => { const t = j / n * 1.22, d = 0.3 + (p[3] - 0.3) * t + (near ? 0.09 * (noise(s * 0.35, t * 5, 3) - 0.5) : 0), y = top + (p[4] - top) * t + (t < 1 ? 4 * (p[5] - (top + p[4]) / 2) * t * (1 - t) : 0); return [p[0] + nu * d, y, p[1] + nv * d, s]; }));
  }
  const g = (i, j) => H[clamp(i, 0, m)][clamp(j, 0, n)];
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
    const e = g(i + 1, j), w = g(i - 1, j), a = g(i, j - 1), b = g(i, j + 1), p = [e[0] - w[0], e[1] - w[1], e[2] - w[2]], q = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], N = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], l = hypot(...N) || 1, P = g(i, j), wet = 1 - clamp((P[1] - at(P[3])[4] - 0.2) / 2.2);
    G.use(mix(mix(0x9c927e, 0x857c6a, clamp(noise(P[3] * 0.12, j * 0.5, 9) * 1.7 - 0.35)), 0x6f6a58, wet * 0.6), { sty: STY.chSlope, rough: 0.95 }); G.v(P[0], P[1], P[2], N[0] / l, N[1] / l, N[2] / l, P[3], P[1]);
  }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = o + i * (n + 1) + j, b = a + n + 1; G.t(a + 1, b + 1, b); G.t(a + 1, b, a); }
}

export default (ctx, near) => {
  const G = ctx.geo(), F = near ? ctx.geo() : null;
  for (let k = 0; k < SPANS; k++) { const s = FIRST + k * SPAN; piece(G, s, s + SPAN, l => span(G, l, near)); if (F) piece(F, s, s + SPAN, l => fence(F, l)); }
  piece(G, 0, FIRST, l => { G.use(WALL, { sty: STY.chFin, rough: 0.95 }); G.box(-1.2, -9.5, -0.32, l, -0.16, 0.3, 'kbt'); });
  piece(G, LAST - 0.01, LAST + 1, () => { G.use(PIER, { sty: STY.chFin, rough: 0.95 }); G.box(-0.3, -9.5, -0.32, 0.45, -0.16, 0.3, 'kbt'); }); slope(G, near);
  // slab and parapet: three panels a span, the same rhythm beyond the arches
  const N = round(END / (near ? SPAN / 3 : 5)); for (let i = 0; i < N; i++) piece(G, END * i / N, END * (i + 1) / N, l => {
    G.use(WALL, { sty: STY.chFin, rough: 0.92 }); G.box(0, -0.16, -0.5, l, 0, 0.45, 'lr'); if (!near) { G.box(0, 0, -0.17, l, 1.14, 0.17, 'lrb'); return; }
    G.use(WALL, { sty: STY.concrete, rough: 0.92 }); G.box(0, 0, -0.11, l, 1.02, 0.11, 'lrbt'); G.box(0, 0, -0.17, l, 0.16, 0.17, 'lrb'); G.use(COPING, { sty: STY.concrete, rough: 0.92 }); G.box(-0.15, 0.16, -0.17, 0.15, 1.02, 0.17, 'bt'); G.box(0, 1.02, -0.25, l, 1.14, 0.25, 'lr');
  });
  piece(G, END - 0.3, END, l => { G.use(COPING, { sty: STY.concrete, rough: 0.92 }); G.box(l - 0.2, -0.6, -0.27, l + 0.2, 1.2, 0.27, 'b'); });
  const R = ctx.geo(); face(R, 2, near); ctx.put('viaduct and sea wall', G); ctx.put('rock above the road', R); if (F) ctx.put('fences under the arches', F, { feature: 0.05 });
};
