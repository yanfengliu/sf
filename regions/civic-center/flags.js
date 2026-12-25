import { STY } from '../../src/world/assets/landmarks/styles.js';

// The flags on the square in front of City Hall: old American flags, all of them long in the public domain, drawn with plain shapes.
// u runs along the cloth from the pole, v down from its upper edge, both from 0 to 1.
const WHITE = 0xe9e7e2, RED = 0xa5202f, BLUE = 0x27305c, GOLD = 0xd3a02b, GREEN = 0x2f5a36, EARTH = 0x5f452c;
const PI = Math.PI, ring = (n, u, v, r, a0 = -90) => Array.from({ length: n }, (_, i) => { const a = (a0 + i * 360 / n) * PI / 180; return [u + r * Math.cos(a) * 0.62, v + r * Math.sin(a)]; });
const star = (u, v, r = 0.026) => ({ col: WHITE, P: [[u, v - r * 1.35], [u + r * 0.3, v - r * 0.3], [u + r * 0.84, v], [u + r * 0.3, v + r * 0.3], [u, v + r * 1.35], [u - r * 0.3, v + r * 0.3], [u - r * 0.84, v], [u - r * 0.3, v - r * 0.3]] });
const stripes = (n, first, c0, c1, u0 = 0.4, rows = 7) => Array.from({ length: n }, (_, i) => [i < rows ? u0 : 0, 1, i / n, (i + 1) / n, i % 2 ? c1 : c0]);
const field = (c, u0 = 0) => [[u0, 1, 0, 1, c]], canton = (h, c = BLUE, u = 0.4) => [0, u, 0, h, c], rows = (R, h, r) => R.flatMap((n, j) => Array.from({ length: n[0] }, (_, i) => star(0.4 * (i + 0.5 + (n[1] ?? 0)) / (n[2] ?? n[0]), h * (j + 0.5) / R.length, r)));
const bar = (a, b, w, col) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x * 1.6, y), p = -y / l * w / 1.6, q = x * 1.6 / l * w; return { col, P: [[a[0] + p, a[1] + q], [b[0] + p, b[1] + q], [b[0] - p, b[1] - q], [a[0] - p, a[1] - q]] }; };
const union = h => [bar([0.015, 0.02], [0.385, h - 0.02], 0.03, WHITE), bar([0.385, 0.02], [0.015, h - 0.02], 0.03, WHITE), bar([0, h / 2], [0.4, h / 2], 0.065, WHITE), bar([0.2, 0], [0.2, h], 0.065, WHITE), bar([0, h / 2], [0.4, h / 2], 0.038, RED), bar([0.2, 0], [0.2, h], 0.038, RED)];
const tree = (u, v, k) => [{ col: EARTH, P: [[u - 0.015 * k, v], [u + 0.015 * k, v], [u + 0.012 * k, v + 0.22 * k], [u - 0.012 * k, v + 0.22 * k]] }, { col: GREEN, P: [[u, v - 0.34 * k], [u + 0.1 * k, v - 0.22 * k], [u + 0.15 * k, v - 0.06 * k], [u + 0.1 * k, v + 0.06 * k], [u, v + 0.03 * k], [u - 0.1 * k, v + 0.06 * k], [u - 0.15 * k, v - 0.06 * k], [u - 0.1 * k, v - 0.22 * k]] }];
const H7 = 7 / 13, us = (R, r) => ({ bars: [...stripes(13, 0, RED, WHITE), canton(H7)], marks: rows(R, H7, r) });
const snake = [bar([0.3, 0.7], [0.7, 0.7], 0.05, 0x4c4a26), bar([0.34, 0.6], [0.66, 0.6], 0.045, 0x5d5a30), bar([0.39, 0.5], [0.61, 0.5], 0.04, 0x4c4a26), bar([0.6, 0.5], [0.52, 0.27], 0.03, 0x5d5a30), bar([0.53, 0.29], [0.42, 0.24], 0.034, 0x4c4a26)];

export const FLAGS = {
  us50: us([[6], [5, 0.5, 6], [6], [5, 0.5, 6], [6], [5, 0.5, 6], [6]], 0.021), us48: us([[8], [8], [8], [8], [8], [8]], 0.02),
  betsy: { bars: [...stripes(13, 0, RED, WHITE), canton(H7)], marks: ring(13, 0.2, H7 / 2, 0.19).map(p => star(...p, 0.027)) },
  first: us([[3], [2, 0.5, 3], [3], [2, 0.5, 3], [3]], 0.03), civil: { bars: [...stripes(13, 0, RED, WHITE), canton(H7)], marks: [...ring(12, 0.2, H7 / 2, 0.21), ...ring(6, 0.2, H7 / 2, 0.11), [0.2, H7 / 2], [0.035, 0.05], [0.365, 0.05], [0.035, H7 - 0.05], [0.365, H7 - 0.05]].map(p => star(...p, 0.021)) },
  fifteen: { bars: [...stripes(15, 0, RED, WHITE, 0.4, 8), canton(8 / 15)], marks: rows([[3], [3], [3], [3], [3]], 8 / 15, 0.027) },
  bennington: { bars: [...stripes(13, 0, WHITE, RED, 0.4, 9), canton(9 / 13)], marks: [...Array.from({ length: 11 }, (_, i) => { const a = PI * (1 + i / 10); return star(0.2 + 0.155 * Math.cos(a), 0.36 + 0.27 * Math.sin(a), 0.026); }), bar([0.09, 0.4], [0.17, 0.4], 0.016, WHITE), bar([0.17, 0.4], [0.115, 0.6], 0.016, WHITE), bar([0.27, 0.38], [0.23, 0.52], 0.016, WHITE), bar([0.23, 0.58], [0.3, 0.58], 0.016, WHITE), bar([0.23, 0.49], [0.3, 0.49], 0.016, WHITE), bar([0.232, 0.49], [0.232, 0.58], 0.016, WHITE), bar([0.298, 0.49], [0.298, 0.58], 0.016, WHITE)] },
  union: { bars: [...stripes(13, 0, RED, WHITE), canton(H7)], marks: union(H7) }, taunton: { bars: [[0.4, 1, 0, 0.5, RED], [0, 1, 0.5, 1, RED], canton(0.5)], marks: [...union(0.5), ...[0.12, 0.27, 0.42, 0.57, 0.72, 0.87].map(u => bar([u - 0.04, 0.72], [u + 0.04, 0.72], 0.045, WHITE)) ] },
  california: { bars: [[0, 1, 0, 0.83, 0xeeebe3], [0, 1, 0.83, 1, 0xa8283a]], marks: [{ col: 0x6b4a30, P: [[0.29, 0.62], [0.27, 0.44], [0.36, 0.34], [0.52, 0.32], [0.66, 0.36], [0.74, 0.46], [0.7, 0.56], [0.68, 0.68], [0.62, 0.68], [0.58, 0.55], [0.44, 0.55], [0.4, 0.68], [0.32, 0.68]] }, { col: 0x55713c, P: [[0.24, 0.7], [0.76, 0.7], [0.72, 0.75], [0.28, 0.75]] }, { ...star(0.1, 0.17, 0.07), col: 0xa8283a }] },
  gadsden: { bars: field(GOLD), marks: [...snake, ...[0.2, 0.32, 0.44, 0.56, 0.68, 0.8].map(u => bar([u - 0.035, 0.87], [u + 0.035, 0.87], 0.03, 0x33321e))] },
  moultrie: { bars: field(0x24386b), marks: [{ col: WHITE, P: [[0.1, 0.14], [0.13, 0.3], [0.21, 0.36], [0.29, 0.3], [0.32, 0.14], [0.27, 0.25], [0.21, 0.28], [0.15, 0.25]] }] },
  liberty: { bars: field(0xe7e5dc), marks: [...tree(0.5, 0.56, 1.25), bar([0.16, 0.14], [0.84, 0.14], 0.03, 0x2b2b2b)] }, continental: { bars: [[0.36, 1, 0, 0.46, 0x9c2430], [0, 1, 0.46, 1, 0x9c2430], [0, 0.36, 0, 0.46, WHITE]], marks: tree(0.18, 0.27, 0.62) },
  perry: { bars: field(0x1f2a4a), marks: [...[0.16, 0.27, 0.38, 0.55, 0.66, 0.8].map(u => bar([u - 0.035, 0.3], [u + 0.035, 0.3], 0.07, WHITE)), ...[0.2, 0.32, 0.5, 0.62, 0.74, 0.85].map(u => bar([u - 0.035, 0.68], [u + 0.035, 0.68], 0.07, WHITE))] },
  texas: { bars: [[0, 1 / 3, 0, 1, 0x20315f], [1 / 3, 1, 0, 0.5, WHITE], [1 / 3, 1, 0.5, 1, 0xa82336]], marks: [star(1 / 6, 0.5, 0.12)] }, headquarters: { bars: field(0x587fae), marks: [[0.2, 0.2], [0.5, 0.2], [0.8, 0.2], [0.35, 0.35], [0.65, 0.35], [0.2, 0.5], [0.5, 0.5], [0.8, 0.5], [0.35, 0.65], [0.65, 0.65], [0.2, 0.8], [0.5, 0.8], [0.8, 0.8]].map(p => star(...p, 0.05)) },
  rainbow: { bars: [0xc22a2f, 0xd97a26, 0xe3c33a, 0x2f7f48, 0x2c4f97, 0x67327c].map((c, i) => [0, 1, i / 6, (i + 1) / 6, c]) },
};

// Narrow stripes run into one another from far away: neighbours become one band in the colour that the eye mixes from them.
const lin = c => [16, 8, 0].map(k => ((c >> k & 255) / 255) ** 2.2), melt = L => { const m = [0, 1, 2].map(k => L.reduce((a, c) => a + lin(c)[k], 0) / L.length); return m.reduce((a, q) => a * 256 + Math.round(255 * q ** (1 / 2.2)), 0); };
const merged = bars => { const Q = []; for (const [u0, u1, v0, v1, c] of bars) { const q = Q.at(-1); if (q && v1 - v0 < 0.1 && q.thin && q.u0 === u0) { q.v1 = v1; q.L.push(c); } else Q.push({ u0, u1, v0, v1, L: [c], thin: v1 - v0 < 0.1 }); } return Q.map(q => [q.u0, q.u1, q.v0, q.v1, melt(q.L)]); };

// The cloth at the upper end of a pole at x, z: top edge at height y, w long, h high, blowing towards +x. bare: only its large parts, for the version seen from far away.
export function cloth(G, x, y, z, w, h, { bars, marks = [] }, { n = 8, seed = 0, ex = 0, bare = false } = {}) {
  const at = (u, v, e = 0) => { const a = u * 5.4 + seed; return [x + 0.05 + u * w * 0.95, y - v * h - 0.17 * w * u * u + 0.03 * h * Math.sin(a * 1.7) * u, z + Math.sin(a) * 0.12 * w * u + e]; }, o = { sty: STY.paint, rough: 0.9, ex };
  for (const [u0, u1, v0, v1, c] of bare ? merged(bars) : bars) { G.use(c, o); const k = Math.max(1, Math.round((u1 - u0) * n)); for (let i = 0; i < k; i++) { const a = u0 + (u1 - u0) * i / k, b = u0 + (u1 - u0) * (i + 1) / k, A = at(a, v1), B = at(b, v1), C = at(b, v0), D = at(a, v0); G.quad(...A, ...B, ...C, ...D); G.quad(...B, ...A, ...D, ...C); } }
  if (!bare) for (const { col, P } of marks) { G.use(col, o); const m = P.length, c = [P.reduce((a, p) => a + p[0], 0) / m, P.reduce((a, p) => a + p[1], 0) / m]; for (const e of [0.008, -0.008]) for (let i = 0; i < m; i++) { const a = P[i], b = P[(i + 1) % m], A = at(...a, e), B = at(...b, e), C = at(...c, e); (e > 0) === ((a[0] - c[0]) * (b[1] - c[1]) - (a[1] - c[1]) * (b[0] - c[0]) < 0) ? G.tri(...C, ...A, ...B) : G.tri(...C, ...B, ...A); } }
}
