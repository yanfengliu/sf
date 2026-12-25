import { STY, arc, letters, plain, ribbon, width } from '../../../src/world/assets/landmarks/kit.js';
import { dice, mix } from '../../civic-center/hedge.js';
import { FACE, hand } from './bars.js';
import { E0, HALL, PASS, STEP, W0, Y, street } from './plan.js';

// Hallidie Plaza: the way into the station under Market Street, and the bridge of Cyril Magnin Street with the passage below it.
const weather = [0.12, 0.24, 0.1, 0.06]; plain('hpSlab', 'concrete', { joint: [1.6, 0, 0.016, 0.45], weather });
const rect = (u0, v0, u1, v1) => [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], WALK = 0x7a5145;

// Small letters for the sign: strokes in heights of a capital, [width, line, line…].
const O = (x, r) => arc(x, 0.34, r, 0.29, 0, 360, 12), SMALL = {
  o: [0.56, O(0.28, 0.22)], w: [0.9, [[0.06, 0.63], [0.25, 0.05], [0.44, 0.58], [0.63, 0.05], [0.82, 0.63]]], e: [0.56, [[0.07, 0.36], [0.49, 0.36], ...arc(0.28, 0.34, 0.22, 0.29, 12, 318, 9)]], l: [0.24, [[0.12, 0], [0.12, 1]]], i: [0.24, [[0.12, 0], [0.12, 0.63]], [[0.12, 0.82], [0.12, 0.95]]],
  t: [0.38, [[0.17, 0.86], [0.17, 0.16], [0.24, 0.06], [0.36, 0.06]], [[0.02, 0.61], [0.35, 0.61]]], r: [0.38, [[0.08, 0], [0.08, 0.63]], [[0.08, 0.4], [0.18, 0.57], [0.36, 0.61]]], a: [0.56, O(0.26, 0.2), [[0.48, 0.63], [0.48, 0.02]]], n: [0.54, [[0.08, 0], [0.08, 0.63]], [[0.08, 0.44], [0.18, 0.58], [0.3, 0.62], [0.42, 0.56], [0.46, 0.42], [0.46, 0]]],
};
function words(G, text, y, z, h, t = 0.13) {
  const wide = c => c === ' ' ? 0.4 : SMALL[c]?.[0] ?? width(c, 1) + 0.12; let x = -[...text].reduce((s, c) => s + wide(c), 0) * h / 2;
  for (const c of text) { if (SMALL[c]) for (const P of SMALL[c].slice(1)) ribbon(G, P.map(([a, b]) => [x + a * h, y + b * h]), t * h, z); else if (c !== ' ') letters(G, c, x, y, z, h, { a: 0, t, d: 0 }); x += wide(c) * h; }
}

// The sidewalk over the hall goes on as if nothing were below: herringbone like the ground's beside it. Brick by brick with its joints close by, without them further off, where they would only glitter, one even tone from afar. R: rectangles, which lie a hand's breadth over the edge of the ground and end with whole bricks.
function slab({ ctx, G, near, sheets }, name, R) {
  const W = 0.1015, y = (u, v) => street('east', u, v), warm = (c, [r, g, b]) => (Math.round((c >> 16) * r) << 16) | (Math.round((c >> 8 & 255) * g) << 8) | Math.round((c & 255) * b); // the ground's bricks are a little redder close by than from afar
  R = R.map(([a, b, c, d]) => [Math.floor(a / W) * W, Math.ceil(b / W) * W, c, d > 7 ? Math.ceil(d / W) * W : d]); const sheet = (M, up, col, rim = 0) => { M.use(col, { sty: STY.smooth, rough: 0.88 }); for (const [A, B, C, D] of R) { const u0 = A + rim, u1 = B - rim, v0 = C, v1 = D - rim, n = Math.ceil((u1 - u0) / (near ? 1.7 : 7)), m = near && v1 - v0 > 1 ? 2 : 1; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n, c = v0 + (v1 - v0) * j / m, d = v0 + (v1 - v0) * (j + 1) / m; M.quad(a, y(a, d) + up, d, b, y(b, d) + up, d, b, y(b, c) + up, c, a, y(a, c) + up, c); } } };
  if (!near) { sheet(G, 0.014, WALK); return; } const [joints, bricks, even] = [0, 0, 0].map(() => ctx.geo()), GROUT = 0x7c7067, r = dice(Math.round(R[0][0] * 10));
  sheets.push([`sidewalk ${name}, joints`, joints, { feature: 0.8 / 110 }], [`sidewalk ${name}, bricks`, bricks, { feature: 0.05, until: 110 }], [`sidewalk ${name}, from afar`, even, { until: 16 }]); sheet(even, 0.014, WALK); sheet(joints, 0.006, GROUT, 0.03);
  for (const [u0, u1, v0, v1] of R) for (let i = Math.floor(u0 / W) - 2; i * W < u1; i++) for (let j = Math.floor(v0 / W) - 2; j * W < v1; j++) {
    const k = ((i - j) % 4 + 4) % 4; if (k !== 0 && k !== 3) continue; const col = mix(r() < 0.4 ? 0x74493f : 0x7f5548, r() < 0.5 ? 0x5f3d35 : 0x96695a, r() * 0.45);
    for (const [M, g, tint] of [[joints, 0.0035, warm(col, [0.968, 0.903, 0.872])], [bricks, 0, mix(warm(col, [0.985, 0.955, 0.935]), GROUT, 0.13)]]) {
      const a = Math.max(u0, i * W + g), b = Math.min(u1, (i + (k ? 1 : 2)) * W - g), c = Math.max(v0, j * W + g), d = Math.min(v1, (j + (k ? 2 : 1)) * W - g); if (b - a < 0.01 || d - c < 0.01) continue;
      const p = y(a, c) + 0.014, q = y(b, d) + 0.014, m = (p + q) / 2; M.use(tint, { sty: STY.smooth, rough: 0.88 }); M.quad(a, m, d, b, q, d, b, m, c, a, p, c);
    }
  }
}

// Four kinds of own pictures for the frames: hills under a sun, a sail, waves, a street of houses. Seen from the north, x to the right.
function picture(g, u, z, w, y, h, [, A, B]) {
  const kind = Math.round(u * 10) % 4, on = (c, k) => { g.use(c, { sty: STY.smooth, ex: 92 }); return z - 0.005 * k; }, X = t => u + w / 2 - t * w, P = t => y + t * h, fan = (c, k, L, base = 0) => { const q = on(c, k); for (let i = 0; i + 1 < L.length; i++) g.quad(X(L[i][0]), P(base), q, X(L[i + 1][0]), P(base), q, X(L[i + 1][0]), P(L[i + 1][1]), q, X(L[i][0]), P(L[i][1]), q); }, wave = (c, k, a, b, n, s) => fan(c, k, Array.from({ length: 25 }, (_, i) => [i / 24, a + b * Math.sin(i / 24 * n + s)])), disc = (c, k, a, b, r) => { const q = on(c, k); for (let i = 0; i < 18; i++) { const s = i / 9 * Math.PI, t = (i + 1) / 9 * Math.PI; g.tri(X(a), P(b), q, X(a) - r * Math.cos(s), P(b) + r * Math.sin(s), q, X(a) - r * Math.cos(t), P(b) + r * Math.sin(t), q); } };
  if (kind === 1) { disc(B, 1, 0.68, 0.66, h * 0.17); wave(A, 2, 0.42, 0.1, 7, 0.5); wave(B, 3, 0.26, 0.06, 11, 2); wave(0x243240, 4, 0.12, 0.03, 15, 1); } else if (kind === 2) { wave(A, 1, 0.3, 0.02, 20, 0); const q = on(B, 2); g.tri(X(0.36), P(0.32), q, X(0.62), P(0.32), q, X(0.36), P(0.9), q); g.tri(X(0.2), P(0.32), q, X(0.34), P(0.32), q, X(0.34), P(0.74), q); wave(0x243240, 3, 0.18, 0.02, 26, 1); }
  else if (kind === 3) for (let i = 0; i < 6; i++) wave(i % 2 ? A : B, i + 1, 0.86 - i * 0.14, 0.035, 9, i * 0.8); else { for (let i = 0; i < 6; i++) { const a = 0.06 + i * 0.15, t = 0.46 + 0.14 * Math.sin(i * 2.3); fan([A, B, 0x243240][i % 3], 1, [[a, t], [a + 0.065, t + 0.13], [a + 0.13, t]], 0.14); } fan(0x243240, 2, [[0, 0.14], [1, 0.14]]); }
}

export function station(T) {
  const { G, near, fine } = T, { u: [a, b], front, back, west, solid: [m, n] } = HALL, lip = 9.5, low = 7.15, F = 4.95, W = 33.4, INE = 7.5, INW = 7.1, foot = Y.hall - 0.1, face = { sty: STY.hpSlab, rough: 0.85 };
  slab(T, 'east', [[n - 0.12, b + 0.12, front - 0.02, back + 0.12]]); slab(T, 'west', [[a - 0.12, m + 0.12, front - 0.02, west + 0.12], [a - 0.12, W, 4.3, front - 0.02]]);
  // fascia from end to end, slanting undersides behind it, down to a lintel three metres further in
  const N = near ? 8 : 3, top = u => street('east', u, 5) + 0.05; G.use(FACE, face); for (let i = 0; i < N; i++) { const p = b - (b - W) * i / N, q = b - (b - W) * (i + 1) / N; G.quad8(p, lip, F, q, lip, F, q, top(q), F, p, top(p), F, b - p, lip, b - q, lip, b - q, top(q), b - p, top(p)); } G.quad(b, lip, 5.25, W, lip, 5.25, W, lip, F, b, lip, F, 0, 0, b - W, 0.3);
  const soffit = (oe, ow, ie, iw, v) => { G.use(0x9c978c, face); G.quad8(ie, low, v, iw, low, v, ow, lip, 5.25, oe, lip, 5.25, b - ie, 0, b - iw, 0, b - ow, 3.6, b - oe, 3.6); }; soffit(b, n, b, 45.4, INE); soffit(m, a, 38.4, a, INW);
  G.use(FACE, face); G.quad8(45.4, foot, INE, n, foot, front, n, lip + 0.1, front, 45.4, low, INE, 0, foot, 3.6, foot, 3.6, lip + 0.1, 0, low); G.quad8(m, foot, front, 38.4, foot, INW, 38.4, low, INW, m, lip + 0.1, front, 0, foot, 2.5, foot, 2.5, low, 0, lip + 0.1);
  // the wall between the two ways in
  G.use(0xa09b90, face); G.quad8(51.02, foot, front, 51.02, foot, INE, 51.02, low, INE, 51.02, lip + 0.15, front, 0, foot, 3, foot, 3, low, 0, lip + 0.15); G.quad8(51.38, foot, INE, 51.38, foot, front, 51.38, lip + 0.15, front, 51.38, low, INE, 0, foot, 3, foot, 3, lip + 0.15, 0, low); G.wall(51.38, front, 51.02, front, foot, lip + 0.1);
  // the bright hall as far as one can see into it
  const room = (e, w, v0, v1) => {
    G.use(0xd6d1c0, { sty: STY.smooth, rough: 0.6, ex: 66 }); G.wall(e, v1, w, v1, foot, low + 0.05, e, foot, e + (e - w), low); G.wall(w, v1, w, v0, foot, low + 0.05); G.wall(e, v0, e, v1, foot, low + 0.05); G.use(0xc9c5b6, { sty: STY.smooth, ex: 60 }); G.quad(e, low, v1, w, low, v1, w, low, v0, e, low, v0);
    G.use(0xfffaf0, { sty: STY.smooth, ex: 176 }); const k = Math.max(1, Math.round((e - w) / 3.4)), s = (e - w) / k; for (let i = 0; i < k; i++) { const u = w + (i + 0.5) * s, v = (v0 + v1) / 2; G.quad(u + 1.05, low - 0.012, v + 0.09, u - 1.05, low - 0.012, v + 0.09, u - 1.05, low - 0.012, v - 0.09, u + 1.05, low - 0.012, v - 0.09); }
    G.use(0x55534d, { sty: STY.smooth, rough: 0.6 }); G.wall(e, v1 - 0.02, w, v1 - 0.02, foot, Y.hall + 0.16);
  }; room(b - 0.02, 45.4, INE, back - 0.04); room(38.4, a + 0.02, INW, 8.16);
  // posters in dark frames (own pictures), housings of the gates, a roller grille half way across the western opening
  const poster = (u, v, C, w = 1.9, h = 1.36) => { G.use(0x232527, { sty: STY.metal, rough: 0.5 }); G.box(u - w / 2 - 0.12, 5.05, v - 0.1, u + w / 2 + 0.12, 5.29 + h, v, 'b'); const g = near ? fine : G, x = [w / 2, w * 0.14, -w * 0.2, -w / 2], y = 5.17, f = v - 0.112; g.use(C[0], { sty: STY.smooth, ex: 92 }); g.wall(u + x[0], f, u + x[3], f, y, y + h); if (near) picture(g, u, f, w, y, h, C); };
  for (const [u, C] of [[47.1, [0xe9dcc2, 0x2f6f86, 0xc9532f]], [49.7, [0xd9e3df, 0xd99a2b, 0x33506b]], [53.6, [0xe6d6d0, 0x7d3a4a, 0x2f6b55]]]) poster(u, back - 0.06, C); poster(34.6, 8.14, [0xdfe3e6, 0x3f7a4e, 0xb8482f], 1.5);
  G.use(0x34373a, { sty: STY.metal, rough: 0.35 }); for (const u of [45.95, 48.4, 50.75, 52.2, 55.2]) G.box(u - 0.14, foot, 7.7, u + 0.14, Y.hall + 1.02, 8.5, 'b');
  G.use(0x7d7f7d, { sty: STY.louvre, rough: 0.4 }); G.wall(38.4, INW + 0.14, 36.1, INW + 0.14, foot, low); G.use(0x4a4b49, { sty: STY.metal }); G.box(36.0, foot, INW + 0.08, 36.1, low, INW + 0.2, 'b');
  // the sign over the wide opening
  G.use(0xe9e8e2, { sty: STY.smooth, rough: 0.4, ex: 48 }); G.box(45.7, 7.16, 6.98, 50.75, 7.66, 7.04, ''); if (near) { fine.at(48.22, 0, 6.974, Math.PI); fine.use(0x1c1d1f, { sty: STY.smooth, rough: 0.5 }); words(fine, 'Powell Street Station', 7.29, 0, 0.27); fine.at(); }
  // rails on the broad steps
  hand(T, [[50, -0.3, Y.floor], [50, 0.45, Y.floor], [50, 3.1, Y.hall], [50, 3.6, Y.hall]], { high: 0.88, pitch: 4 }); hand(T, [[29.6, 4.13, Y.floor], [30.2, 4.13, Y.floor], [32.9, 4.13, Y.hall + 0.1]], { high: 0.88, pitch: 3 });
}

export function bridge(T) {
  const { G, near, fine } = T, low = 9.3, [n, s] = PASS, face = { sty: STY.hpSlab, rough: 0.85 };
  // the beams along both edges, seen from outside from left to right
  const beam = (side, u, edge, v0, v1) => { const N = near ? 9 : 4, top = v => street(side, edge, v) + 0.05, l = Math.abs(v1 - v0); G.use(FACE, face); for (let i = 0; i < N; i++) { const p = v0 + (v1 - v0) * i / N, q = v0 + (v1 - v0) * (i + 1) / N; G.quad8(u, low, p, u, low, q, u, top(q), q, u, top(p), p, l * i / N, low, l * (i + 1) / N, low, l * (i + 1) / N, top(q), l * i / N, top(p)); } G.cap2(rect(Math.min(u, edge) - 0.3, Math.min(v0, v1), Math.max(u, edge) + 0.3, Math.max(v0, v1)), low, false); };
  beam('east', E0 + 0.3, E0, 4.24, -27.36); beam('west', W0 - 0.42, W0, -30.16, 4.24);
  // jambs of the passage, flush with the walls of the bridge
  G.use(0x9a958a, face); for (const [u0, u1] of [[E0 - 0.1, E0 + 0.28], [W0 - 0.4, W0 + 0.1]]) for (const [v0, v1] of [[n - 1.6, n + 0.02], [s - 0.02, s + 2.2]]) G.box(u0, Y.floor - 0.2, v0, u1, low + 0.02, v1, 'tb');
  // the ceiling: concrete beams both ways, white between them, a lamp in every third field
  const u0 = W0 - 0.1, u1 = E0 + 0.05, nx = 11, nz = 4, dx = (u1 - u0) / nx, dz = (s - n) / nz, B = 0.16, up = 10.12;
  if (!near) { G.use(0xb9b5a9, { sty: STY.smooth, rough: 0.9, ex: 34 }); G.cap2(rect(u0, n, u1, s), low + 0.05, false); }
  else for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const a = u0 + i * dx, b = a + dx, c = n + j * dz, d = c + dz, lamp = (i + j * 2) % 5 === 1; G.use(0xb1ada1, { sty: STY.concrete, rough: 0.9 }); G.cap2(rect(a, c, b, c + B), low + 0.05, false); G.cap2(rect(a, d - B, b, d), low + 0.05, false); G.cap2(rect(a, c + B, a + B, d - B), low + 0.05, false); G.cap2(rect(b - B, c + B, b, d - B), low + 0.05, false);
    G.use(0xc6c2b7, { sty: STY.smooth, rough: 0.9, ex: 30 }); const p = a + B, q = b - B, r = c + B, t = d - B, y = low + 0.05; G.wall(p, t, p, r, y, up); G.wall(q, r, q, t, y, up); G.wall(p, r, q, r, y, up); G.wall(q, t, p, t, y, up); G.cap2(rect(p, r, q, t), up, false); if (lamp) { G.use(0xf6f4ea, { sty: STY.smooth, ex: 170 }); G.box((p + q) / 2 - 0.42, up - 0.1, (r + t) / 2 - 0.42, (p + q) / 2 + 0.42, up, (r + t) / 2 + 0.42, 't'); }
  }
  // the names on both faces, in bronze
  if (near) for (const [u, r] of [[E0 + 0.302, Math.PI / 2], [W0 - 0.422, -Math.PI / 2]]) { fine.at(u, 0, (n + s) / 2, r); fine.use(0x4b453a, { sty: STY.metal, rough: 0.5 }); letters(fine, 'SAN FRANCISCO VISITOR INFORMATION CENTER', 0, 10.04, 0, 0.26, { t: 0.14, d: 0.03, gap: 0.24 }); fine.at(); }
  // north wall of the passage, painted, with three doors
  G.use(0xc9c6bb, { sty: STY.smooth, rough: 0.8 }); G.wall(STEP[1] + 0.1, n + 0.03, E0 - 0.2, n + 0.03, Y.floor - 0.1, low + 0.04); G.use(0xb7b4a9, { sty: STY.panel, rough: 0.6 }); for (const u of [4, 10.4, 16.8]) { G.box(u - 0.98, Y.floor - 0.1, n, u + 0.98, Y.floor + 2.2, n + 0.09, 'bk'); if (near) { fine.use(0x55544f, { sty: STY.metal }); fine.box(u - 0.01, Y.floor, n + 0.09, u + 0.01, Y.floor + 2.14, n + 0.096, 'bk'); for (const e of [-0.1, 0.1]) fine.box(u + e - 0.02, Y.floor + 0.95, n + 0.09, u + e + 0.02, Y.floor + 1.15, n + 0.13, 'k'); } }
  mural(T, E0 - 0.6, s - 0.03);
}

// A painting along the south wall of the passage, an own one: sky, sun, hills with houses, the bay with sails.
function mural({ G, near }, u, v) {
  const X = 21.4, y0 = 6.15, y1 = 8.95, paint = c => G.use(c, { sty: STY.smooth, rough: 0.75 }); G.at(u, 0, v, Math.PI); const layer = (c, z, f, base = y0, n = near ? 40 : 12) => { paint(c); for (let i = 0; i < n; i++) { const a = X * i / n, b = X * (i + 1) / n; G.quad8(a, base, z, b, base, z, b, f(b), z, a, f(a), z, a, base, b, base, b, f(b), a, f(a)); } };
  layer(0xc7a27a, 0, () => y1, y0, 1); layer(0x7fa3ad, 0.008, x => 8.5 + 0.12 * Math.sin(x * 0.9)); if (near) { paint(0xe0b24a); const C = arc(15.2, 7.72, 0.62, 0.62, 0, 360, 20); for (let i = 0; i < 20; i++) G.tri(15.2, 7.72, 0.014, ...C[i], 0.014, ...C[i + 1], 0.014); }
  layer(0x4f7f6c, 0.02, x => 7.3 + 0.55 * Math.sin(x * 0.42 + 0.6) + 0.2 * Math.sin(x * 1.1)); layer(0x9c5a3c, 0.028, x => 6.98 + 0.42 * Math.sin(x * 0.55 + 2.4) + 0.14 * Math.sin(x * 1.7)); if (!near) { G.at(); return; }
  const C = [0xd9c9a5, 0xb8573f, 0x6f8fa0, 0xe3d9c4, 0xc98b3a, 0x7a9a72]; for (let i = 0; i < 30; i++) { const x = 0.5 + i * 0.7 + 0.14 * Math.sin(i * 7.3), w = 0.42 + 0.1 * Math.sin(i * 3.1), y = 6.8 + 0.4 * Math.sin(x * 0.55 + 2.4) + 0.12 * Math.sin(x * 1.7), h = 0.5 + 0.2 * Math.sin(i * 5.7), z = 0.036 + (i % 2) * 0.006; paint(C[i * 5 % 6]); G.quad(x, y - 0.35, z, x + w, y - 0.35, z, x + w, y + h, z, x, y + h, z); G.tri(x - 0.04, y + h, z, x + w + 0.04, y + h, z, x + w / 2, y + h + 0.24, z); paint(0x2f3a44); for (const [p, q] of [[0.16, 0.1], [0.58, 0.1], [0.16, 0.42], [0.58, 0.42]]) if (q + 0.2 < h) G.quad(x + w * p, y + q, z + 0.005, x + w * (p + 0.24), y + q, z + 0.005, x + w * (p + 0.24), y + q + 0.17, z + 0.005, x + w * p, y + q + 0.17, z + 0.005); }
  layer(0x2f6076, 0.052, x => 6.5 + 0.07 * Math.sin(x * 2.6)); layer(0x23495e, 0.06, x => 6.32 + 0.05 * Math.sin(x * 3.4 + 1)); paint(0xe9e2d0); for (const x of [2.6, 7.9, 12.2, 17.5]) { G.tri(x, 6.42, 0.066, x + 0.5, 6.42, 0.066, x, 7.1, 0.066); G.tri(x - 0.34, 6.42, 0.066, x - 0.04, 6.42, 0.066, x - 0.04, 6.95, 0.066); } G.at();
}
