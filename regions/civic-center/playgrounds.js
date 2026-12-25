import { STY, win } from '../../src/world/assets/landmarks/styles.js';

// The two playgrounds on the square in front of City Hall, opened in 2018: clouds of blue net tethered in a forest of slender poles, white roofs like clouds, slides, mounds.
// In the axes of City Hall (u to the east, v to the south), heights above the sea. Shapes and heights come from the laser points of 2023; what the nets, posts and fences are made of in detail is guessed (notes.md).
const TAU = Math.PI * 2, DEG = Math.PI / 180, POST = 0x34383b, STEEL = 0x9a9d9c, PALE = 0xd9d7d0, SHELL = 0xd8d6cd, ROPE = 0x3a4650, DARK = 0x15181a, BAND = 0xb9b3aa, NET = 0x3f7fa3;
win('ccNet', { cell: [1, 1], open: [0, 0, 1, 1], depth: 0.02, panes: [8, 8], bar: [0.034, 0.034], glass: '#274b5e', frame: '#4f8bab', blinds: 0, lit: 0, tilt: 0, rough: 0.9, kind: 'metal', weather: [0.04, 0, 0, 0] });

// Height of the square's ground: a smooth surface through the laser points (half of them within 5 cm).
export const lie = (u, v) => { const x = (u - 143) / 60, z = v / 90; return 19.2747 - 0.3616 * x - 0.2254 * z - 0.0595 * x * x + 0.3909 * x * z - 0.3293 * z * z - 0.0907 * x * x * x + 0.0467 * x * x * z + 0.0584 * x * z * z - 0.0788 * z * z * z; };
const at = (u, v, r, a, y) => [u + r * Math.cos(a), y, v + r * Math.sin(a)]; // on a circle round u, v; angles from the east towards the south
const loop = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

// ---- tools ----
// A smooth skin over a grid of places, seen from both sides: f(s, t) gives [x, y, z] for s, t from 0 to 1; U, V: metres across, for the pattern.
function cloak(G, f, n, m, U, V) {
  const e = 0.004, W = n + 1, c = q => Math.max(0, Math.min(1, q)), k = q => Math.max(0.03, Math.min(0.97, q)), P = [];
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const s0 = i / n, t0 = j / m, s = k(s0), t = k(t0), a = f(c(s + e), t), b = f(c(s - e), t), p = f(s, c(t + e)), q = f(s, c(t - e)), x = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], y = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], N = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...N) || 1; P.push([...f(s0, t0), N[0] / l, N[1] / l, N[2] / l, s0 * U, t0 * V]); }
  for (const k of [1, -1]) { const o = G.n; for (const p of P) G.v(p[0] + p[3] * k * 0.006, p[1] + p[4] * k * 0.006, p[2] + p[5] * k * 0.006, p[3] * k, p[4] * k, p[5] * k, p[6], p[7]); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = o + j * W + i, b = a + 1, d = a + W, g = d + 1; if (k > 0) { G.t(a, b, g); G.t(a, g, d); } else { G.t(a, g, b); G.t(a, d, g); } } }
}
// A pipe through places, bent smoothly with k pieces from one to the next; closed: the last place is the first.
function hose(G, P, r, seg = 8, k = 1, closed = false) {
  const n = P.length - (closed ? 1 : 0), g = i => P[closed ? (i % n + n) % n : Math.max(0, Math.min(n - 1, i))], Q = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let j = 0; j < k; j++) { const t = j / k; Q.push([0, 1, 2].map(q => { const a = g(i - 1)[q], b = g(i)[q], c = g(i + 1)[q], d = g(i + 2)[q]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); })); } Q.push(closed ? Q[0] : P[n - 1]);
  const o = G.n, m = Q.length;
  for (let i = 0; i < m; i++) { const a = Q[closed ? (i + m - 2) % (m - 1) : Math.max(0, i - 1)], b = Q[closed ? (i + 1) % (m - 1) : Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, t = [0, 1, 2].map(q => (b[q] - a[q]) / l), up = Math.abs(t[1]) > 0.97 ? [1, 0, 0] : [0, 1, 0]; let s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]]; const w = Math.hypot(...s) || 1; s = s.map(q => q / w); const h = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
    for (let j = 0; j <= seg; j++) { const c = Math.cos(j / seg * TAU), d = Math.sin(j / seg * TAU), x = s[0] * c + h[0] * d, y = s[1] * c + h[1] * d, z = s[2] * c + h[2] * d; G.v(Q[i][0] + x * r, Q[i][1] + y * r, Q[i][2] + z * r, x, y, z, j / seg * TAU * r, i * 0.2); } }
  for (let i = 0; i + 1 < m; i++) for (let j = 0; j < seg; j++) { const a = o + i * (seg + 1) + j, b = a + 1, c = a + seg + 1, d = c + 1; G.t(a, c, d); G.t(a, d, b); } return Q;
}
function slide(G, P, r, near) {
  G.use(SHELL, { sty: STY.smooth, rough: 0.35 }); const Q = hose(G, P, r, near ? 14 : 5, near ? 5 : 1); if (!near) return;
  G.use(DARK, { sty: STY.smooth }); for (const [i, j] of [[0, 1], [Q.length - 1, Q.length - 2]]) { const a = Q[i], b = Q[j], l = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), d = a.map((q, k) => (q - b[k]) / l); G.tube(...a.map((q, k) => q - d[k] * 0.03), ...a.map((q, k) => q + d[k] * 0.004), r * 0.93, r * 0.93, 12, true); }
}
const dome = (G, u, v, r, h, near) => { const y = lie(u, v); G.use(0xcfcdc5, { sty: STY.smooth, rough: 0.5 }); G.lathe(u, v, [[r, y - 0.1], [r * 0.97, y + h * 0.3], [r * 0.8, y + h * 0.66], [r * 0.45, y + h * 0.92], [0, y + h]], near ? 18 : 7, { smooth: true }); };
// A mound of the soft floor along an arc: w wide, h high in its middle.
const mound = (G, u, v, r, a0, a1, w, h, near) => { const y = lie(u, v); G.use(0x4a6c72, { sty: STY.smooth, rough: 0.95 }); cloak(G, (s, t) => { const k = Math.sin(Math.PI * s) ** 0.6, q = 2 * t - 1; return at(u, v, r + w / 2 * q * k, (a0 + (a1 - a0) * s) * DEG, y - 0.06 + h * k * (1 - q * q)); }, near ? 22 : 8, near ? 8 : 2, 4, 1); };
const oval = (u, v, a, b, n) => Array.from({ length: n }, (_, i) => { const t = -i / n * TAU; return [u + a * Math.cos(t), v + b * Math.sin(t)]; });
// A cloud: a flat white roof on slender posts, matt in its middle.
function cloud(G, L, u, v, a, b, y, h, posts, near) {
  const n = near ? 40 : 14, A = oval(u, v, a, b, n), B = oval(u, v, a - 0.13, b - 0.13, n), C = oval(u, v, a * 0.58, b * 0.36, n); G.use(0xe6e4dc, { sty: STY.smooth, rough: 0.45 }); G.loft(B, y + h - 0.2, A, y + h - 0.1); G.loft(A, y + h - 0.1, B, y + h); G.ring(B, C, y + h, true); G.cap2(B, y + h - 0.2, false); G.use(0xc3c1ba, { sty: STY.smooth, rough: 0.8 }); G.cap2(C, y + h - 0.004, true);
  L.use(PALE); for (let i = 0; i < posts; i++) { const t = (i + 0.5) / posts * TAU, x = u + a * 0.8 * Math.cos(t), z = v + b * 0.72 * Math.sin(t); L.seg(x, y - 0.1, z, x, y + h - 0.15, z, 0.045); }
}
function swings(G, L, u, v0, v1, h, bays, near) {
  const y = lie(u, (v0 + v1) / 2), s = (v1 - v0) / bays; L.use(STEEL); L.seg(u, y + h, v0, u, y + h, v1, 0.055); for (let i = 0; i <= bays; i++) for (const e of [-1, 1]) L.seg(u + e * 0.95, y - 0.1, v0 + i * s, u, y + h, v0 + i * s, 0.042);
  if (near) for (let i = 0; i < bays; i++) for (const k of [0.3, 0.7]) { const v = v0 + (i + k) * s; L.use(0x8b8f90); for (const e of [-0.22, 0.22]) L.seg(u, y + h, v + e, u, y + 0.52, v + e, 0.011); G.use(0x22282c, { sty: STY.smooth }); G.box(u - 0.09, y + 0.48, v - 0.25, u + 0.09, y + 0.52, v + 0.25, ''); }
}
// A rail of rope at the height of a hand along a walk f(t), with a second one below it; open: parts of it left out for the ways on and off.
function rope(L, f, n, open = () => false) { L.use(ROPE); for (let i = 0; i < n; i++) { const p = f(i / n), q = f((i + 1) / n); if (open(i / n)) continue; L.seg(...p, p[0], p[1] + 0.92, p[2], 0.012); for (const [h, r] of [[0.92, 0.02], [0.46, 0.011]]) L.seg(p[0], p[1] + h, p[2], q[0], q[1] + h, q[2], r); } }

// Fence of upright bars, a metre high; B takes the bars, which show only near by.
const FENCES = [[[166, -40.6], [166, -65.5], [188.8, -65.5], [188.8, -28.1], [166, -28.1], [166, -38.2]], [[166, 43], [166, 27.7], [189, 27.7], [189, 64.5], [166, 64.5], [166, 45.4]]];
function fence(L, B, P, near) {
  for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = near ? Math.max(1, Math.round(l / 4.4)) : 1, f = (t, h) => { const u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; return [u, lie(u, v) + h, v]; };
    L.use(POST); for (const h of near ? [0.14, 1] : [1]) for (let k = 0; k < n; k++) L.seg(...f(k / n, h), ...f((k + 1) / n, h), 0.02); if (!near) continue; for (let k = 0; k <= 2 * n; k++) L.seg(...f(k / 2 / n, -0.05), ...f(k / 2 / n, 1.05), 0.026); const m = Math.round(l / 0.27); B.use(POST); for (let k = 1; k < m; k++) B.seg(...f(k / m, 0.14), ...f(k / m, 1), 0.009); }
}

// The forest: place and height of each pole, as the laser found their tips.
const FOREST = [[178.85, -64.63, 5.24], [180.12, -64.25, 4.35], [179.61, -63.79, 3.65], [185.53, -64.06, 5.9], [186.65, -64.64, 6.6], [187.82, -64.51, 4.1], [187.47, -61.04, 5.1], [187.71, -60.08, 6], [187.11, -55.98, 5.92], [187.78, -55.45, 6.62], [187.54, -53.34, 5], [186.96, -52.22, 4], [187.37, -51.72, 3.5], [187.37, -42.35, 5.1], [187.83, -41.43, 3.57], [187.62, -40.86, 4.15], [187.95, -38.72, 5.24], [187.1, -38.32, 4.3], [188.1, -37.4, 5.2], [187.81, -36.45, 6.79], [186.97, -33.03, 5.17], [188, -32.57, 6.14], [187.48, -31.42, 6.73], [187.85, -30.88, 5.22],
  [187.87, 28.73, 6.74], [186.57, 29.18, 4.3], [186.06, 29.31, 3.57], [187.42, 29.77, 6.14], [187.74, 30.92, 4.3], [187.21, 31.23, 5.22], [187.89, 32.89, 6.74], [187.87, 40.21, 3.57], [187.95, 41.22, 4.2], [187.13, 49.28, 4.96], [187.83, 50.52, 4.1], [187.92, 51.54, 3.6], [187.36, 52.7, 5.97], [187.54, 60.08, 6.03], [187, 60.44, 3.46], [187.25, 61.75, 6.6], [187.63, 62.29, 4.15], [186.58, 62.85, 6], [187.86, 63.01, 5.16], [181.1, 63.63, 6.74], [179.4, 63.89, 5.16], [180.45, 64.25, 6.02]];

// ---- north: a great bowl of net, a carousel under a round cloud, an oval cloud, mounds, swings ----
function north(G, L, near) {
  const u = 176.7, v = -45.9, y = 19.11, W = 325 * DEG, n = near ? 48 : 14, lean = a => y + 3 + 0.5 * Math.cos(a - W), ring = (r, h, m) => loop(m, t => at(u, v, r, t * TAU, h(t * TAU)));
  G.use(NET, { sty: STY.ccNet, rough: 0.9 }); cloak(G, (s, t) => { const a = s * TAU, k = 1 - t; return at(u, v, 5.12 * k, a, y + 2.28 + 0.5 * k * Math.cos(a - W) + 0.72 * k ** 3); }, n, near ? 8 : 3, 30, 5);
  if (near) cloak(G, (s, t) => { const a = s * TAU; return at(u, v, 1.2 + 2 * t, a, y + 1.25 + 0.3 * t * t + 0.12 * t * Math.cos(a - W)); }, 32, 3, 14, 2); // a second, smaller net below it
  G.use(BAND, { sty: STY.smooth, rough: 0.7 }); cloak(G, (s, t) => at(u, v, 5.12 + 0.86 * t, s * TAU, lean(s * TAU)), n, 1, 34, 1);
  L.use(PALE); for (let i = 0; i < 14; i++) { const a = (i + 0.5) / 14 * TAU; L.seg(...at(u, v, 5.55, a, y - 0.1), ...at(u, v, 5.55, a, lean(a) + 0.95), 0.05); }
  if (near) { for (const r of [5.1, 6]) hose(G, ring(r, lean, 40), 0.06, 7, 1, true); G.use(PALE, { sty: STY.smooth, rough: 0.5 }); hose(G, ring(3.2, a => y + 1.55 + 0.12 * Math.cos(a - W), 32), 0.04, 6, 1, true); hose(G, ring(1.2, () => y + 1.25, 24), 0.035, 6, 1, true); rope(L, t => at(u, v, 5.98, t * TAU, lean(t * TAU)), 42, t => Math.cos(t * TAU - 312 * DEG) > 0.93); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; L.seg(...at(u, v, 3.2, a, y + 1.55), ...at(u, v, 4.3, a, y + 2.2 + 0.4 * Math.cos(a - W)), 0.011); } }
  slide(G, [[181.3, y + 4, -50.7], [182.8, y + 3.95, -50], [183.75, y + 3.2, -48.6], [184.1, y + 2, -46.9], [183.8, y + 0.85, -45.2], [183.3, y + 0.42, -43.9]], 0.42, near);
  const p = 170.7, q = -58.3; cloud(G, L, p, q, 1.66, 1.66, 19.07, 3.18, 3, near); cloud(G, L, 182, -35.3, 3.5, 2.46, 19.02, 3.2, 6, near);
  if (near) { L.use(ROPE); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; L.seg(...at(p, q, 1.35, a, 22.05), ...at(p, q, 0.6, a, 20.4), 0.012); L.seg(...at(p, q, 0.6, a, 20.4), ...at(p, q, 1.05, a, 19.2), 0.012); } G.use(BAND, { sty: STY.smooth }); hose(G, loop(20, t => at(p, q, 0.6, t * TAU, 20.4)), 0.03, 6, 1, true); }
  mound(G, 182, -35.3, 3.6, 12, 168, 1.5, 0.82, near); mound(G, p, q, 3.3, -62, 42, 1, 0.42, near); mound(G, p, q, 5.85, -28, 142, 1.35, 0.72, near);
  swings(G, L, 182.25, -61, -54, 2.3, 2, near); swings(G, L, 173.4, -36, -32.8, 2.5, 1, near); for (const d of [[184.4, -30.2, 0.42, 0.4], [185.6, -29.6, 0.36, 0.32], [183.6, -29.4, 0.34, 0.3], [185.2, -31.4, 0.4, 0.36]]) dome(G, ...d, near);
}

// ---- south: a net that climbs a full turn from the ground in its middle to a walk that ends three metres up, above its own beginning; a curl to climb on, domes, swings ----
function south(G, L, near) {
  const u = 175.95, v = 37.35, y = 19.06, walk = f => y + 2.15 + 0.85 * Math.min(1, (f - 315) / 185), low = (f, r) => 1 + 0.7 * (f - 180) / 180 + 0.06 * (r - 0.95) ** 2, inner = f => f < 420 ? 0.6 : 0.6 + 3.5 * ((f - 420) / 85) ** 1.3;
  G.use(NET, { sty: STY.ccNet, rough: 0.9 }); cloak(G, (s, t) => { const f = 128 + 377 * s, r0 = inner(f), r = r0 + (4.36 - r0) * t; return at(u, v, r, f * DEG, y + low(f, r) * (0.55 + 0.45 * Math.min(1, (f - 128) / 40))); }, near ? 60 : 16, near ? 5 : 2, 18, 4);
  G.use(BAND, { sty: STY.smooth, rough: 0.7 }); cloak(G, (s, t) => { const f = 315 + 350 * s; return at(u, v, 4.36 + 0.92 * t, f * DEG, walk(f)); }, near ? 60 : 18, 1, 30, 1);
  L.use(PALE); for (let i = 0; i < 13; i++) { const f = 322 + 338 * i / 12; L.seg(...at(u, v, 4.85, f * DEG, y - 0.1), ...at(u, v, 4.85, f * DEG, walk(f) + 0.95), 0.05); }
  if (near) { for (const r of [4.34, 5.3]) hose(G, loop(55, t => at(u, v, r, (315 + 350 * t) * DEG, walk(315 + 350 * t))), 0.055, 7); rope(L, t => at(u, v, 5.28, (318 + 344 * t) * DEG, walk(318 + 344 * t)), 50, t => t > 0.465 && t < 0.53); }
  slide(G, [[171.6, y + 3.75, 39.9], [172.4, y + 3.5, 41.5], [173.4, y + 2.4, 42.8], [174.4, y + 1.2, 43.6], [175.4, y + 0.6, 43.9], [176.4, y + 0.42, 44]], 0.42, near);
  { // the curl: a ramp round a hoop, a second bow outside it
    const p = 180.9, q = 46.5, g = 19.09, up = a => g + Math.max(0.25, 0.62 + 0.0095 * a), hoop = t => 0.35 + 1.8 * Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.62, turn = t => (20 + 360 * t) * DEG, m = near ? 20 : 6;
    G.use(BAND, { sty: STY.smooth, rough: 0.7 }); cloak(G, (s, t) => at(p, q, 1.76 + 0.8 * t, (-35 + 157 * s) * DEG, up(-35 + 157 * s)), m, 1, 6, 1);
    for (const r of [1.76, 2.56]) for (let k = 0; k < m; k++) { const a = -35 + 157 * k / m, b = -35 + 157 * (k + 1) / m, A = at(p, q, r, a * DEG, 0), B = at(p, q, r, b * DEG, 0), [c, d, hc, hd] = r > 2 ? [B, A, up(b), up(a)] : [A, B, up(a), up(b)]; G.quad(c[0], g - 0.1, c[2], d[0], g - 0.1, d[2], d[0], hd, d[2], c[0], hc, c[2]); }
    G.use(PALE, { sty: STY.smooth, rough: 0.45 }); const bow = (r, a0, a1, h, n) => hose(G, loop(n, t => at(p, q, r, (a0 + (a1 - a0) * t) * DEG, g + h(t))), 0.045, near ? 8 : 4); bow(1.7, 20, 380, hoop, near ? 40 : 14); bow(3.35, -62, 24, t => 0.1 + 1.3 * Math.sin(Math.PI * t) ** 0.8, near ? 16 : 6);
    if (near) { L.use(ROPE); for (let i = 0; i < 22; i++) { const t = 0.3 + 0.5 * i / 21; L.seg(...at(p, q, 1.7, turn(t), g), ...at(p, q, 1.7, turn(t), g + hoop(t)), 0.011); } for (const h of [0.45, 0.85, 1.25, 1.65]) for (let i = 0; i < 12; i++) L.seg(...at(p, q, 1.7, turn(0.3 + 0.5 * i / 12), g + h), ...at(p, q, 1.7, turn(0.3 + 0.5 * (i + 1) / 12), g + h), 0.011); }
  }
  swings(G, L, 173.3, 47.3, 60.3, 2.45, 3, near);
  for (const d of [[182.1, 53.5, 0.9, 0.75], [180.7, 57.2, 0.95, 0.8], [183.3, 59.3, 0.95, 0.8], [180.8, 55, 0.6, 0.45], [183.6, 55, 0.55, 0.45], [182.6, 56.6, 0.55, 0.4], [184.7, 30.7, 0.4, 0.36], [185.3, 32.4, 0.42, 0.38], [184.3, 32.9, 0.34, 0.3]]) dome(G, ...d, near);
}

// G: solids, L: thin members of both versions, B: the bars of the fences (near version only)
export function playgrounds(G, L, B, near) {
  north(G, L, near); south(G, L, near); for (const P of FENCES) fence(L, B, P, near);
  for (const [u, v, h] of FOREST) { const y = lie(u, v); L.use(PALE); L.seg(u, y - 0.1, v, u, y + h - 0.16, v, 0.032); if (near) { G.use(0xf3eee0, { sty: STY.smooth, rough: 0.4, ex: 110 }); G.lathe(u, v, [[0.034, y + h - 0.17], [0.036, y + h - 0.01], [0, y + h]], 7); } }
}
