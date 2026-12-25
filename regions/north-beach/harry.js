// Harry Bridges Plaza before the Ferry Building: the two light pylons, the striped roofs of the streetcar platforms, rails, stone balls, bollards, benches, bicycles and the information tower.
// Heights and outlines from raw laser points of 2023 (roofs within 5 cm), details from the photographs named in notes.md. The paving, the steps of the pylons and the platforms themselves are ground: harry-plan.js.
import { STY, letters, plain, shade } from '../../src/world/assets/landmarks/kit.js';
import { ccw } from '../../src/world/assets/landmarks/mesh.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { AT, BALLS, BENCHES, BIKES, BOLLARDS, COLUMNS, HOOPS, POSTS, PYLONS, RACKS, RAMP, ROOFS, TOTEM, TRACK, TURN, plaza, spin, strip } from './harry-plan.js';

plain('hbGranite', 'concrete', { joint: [5, 0.76, 0.016, 0.42], weather: [0.1, 0.14, 0.1, 0] });
plain('hbFlute', 'concrete', { joint: [0.196, 0.76, 0.014, 0.3], weather: [0.1, 0.14, 0.1, 0] });
plain('hbStone', 'concrete', { weather: [0.12, 0.16, 0.08, 0] });
plain('hbRoof', 'metal', { joint: [0.755, 9, 0.016, 0.34], weather: [0.05, 0.08, 0.05, 0] });
plain('hbSteel', 'metal', { weather: [0.06, 0.12, 0.05, 0] });
plain('hbPanel', 'concrete', { weather: [0.05, 0.1, 0.05, 0] });
const { PI, abs, cos, floor, hypot, max, min, sin, sqrt } = Math, GRANITE = 0x7f7a72, STEEL = 0xa09c97, SLATE = 0x716e69, PANEL = 0x948b80, BRONZE = 0x4a4442, GOLD = 0x6a5946, PLUM = 0x332d2f, BLACK = 0x24262a;
const oct = r => ccw(Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * PI / 4, R = r / cos(PI / 8); return [R * cos(a), R * sin(a)]; })), sq = r => ccw([[-r, r], [r, r], [r, -r], [-r, -r]]), low = (u, v) => v > 47 ? plaza(u, v) : strip(u, v);

// ---- a pylon; y counts from the platform on its steps
function pylon(G, F, W, f, [u, v, h], near) {
  const y0 = h + 0.6, seg = near ? 32 : 10, at = (g, r = 0) => f(g, u, v, r, y0), up = (x, y, z) => f.w(u + x, y0 + y, v + z), side = 2 * 1.18 * Math.tan(PI / 8), P = oct(1.18), k = 0.17; at(G);
  G.use(GRANITE, { sty: STY.hbStone, rough: 0.72, seed: 2 }); G.loft(oct(2.54), -1.1, oct(2.54), 0.39).loft(oct(2.62), 0.39, oct(2.62), 0.47); G.ring(oct(2.62), oct(2.54), 0.39, false); G.cap2(oct(2.62), 0.47); G.loft(oct(1.42), 0.4, oct(1.42), 0.89).loft(oct(1.42), 0.89, oct(1.3), 0.96); G.cap2(oct(1.3), 0.96);
  // the pedestal: six courses; each corner is one bent block, so a joint runs 17 cm beside it; the top course is fluted
  for (let i = 0; i < 8; i++) { const a = P[i], b = P[(i + 1) % 8], q = t => [a[0] + (b[0] - a[0]) * t / side, a[1] + (b[1] - a[1]) * t / side], put = (s, t, w, l, o, sty) => { const p = q(s), r = q(t); G.use(GRANITE, { sty, rough: 0.7, seed: 2 + i % 3 }); G.wall(p[0], p[1], r[0], r[1], w, l, o, w - 0.94, o + t - s, l - 0.94); };
    if (near) { put(0, k, 0.94, 4.74, -k, STY.hbGranite); put(k, side - k, 0.94, 4.74, 0, STY.hbGranite); put(side - k, side, 0.94, 4.74, 5, STY.hbGranite); put(0, side, 4.74, 5.5, 0, STY.hbFlute); } else put(0, side, 0.94, 5.5, 0, STY.hbGranite); }
  G.use(0xa8a49b, { sty: STY.hbSteel, rough: 0.5 }); G.loft(oct(1.2), 5.45, oct(1.2), 5.51); G.ring(oct(1.2), oct(1.17), 5.45, false); G.cap2(oct(1.2), 5.51);
  // round mouldings with four floodlights on them, eight shafts about a dark core, the collar
  G.use(STEEL, { sty: STY.hbSteel, rough: 0.42 }); G.lathe(0, 0, near ? [[0.98, 5.5], [1.04, 5.53], [1.06, 5.58], [1.04, 5.63], [0.95, 5.67], [0.93, 5.7], [0.86, 5.73], [0.84, 5.78], [0.79, 5.82], [0.72, 5.84], [0.7, 5.9], [0, 5.9]] : [[1.05, 5.5], [1.05, 5.64], [0.84, 5.74], [0.7, 5.9], [0, 5.9]], seg, { smooth: near });
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * PI / 4; G.cyl(0.49 * cos(a), 0.49 * sin(a), 0.155, 5.88, 9.34, near ? 18 : 5, false); }
  G.use(0x2b2b2d, { sty: STY.hbSteel, rough: 0.6 }); G.cyl(0, 0, 0.43, 5.88, 9.34, near ? 16 : 6, false); if (near) for (let i = 0; i < 4; i++) { const a = i * PI / 2; G.use(shade(STEEL, 0.8), { sty: STY.hbSteel, rough: 0.5 }); G.cyl(0.88 * cos(a), 0.88 * sin(a), 0.115, 5.66, 5.9, 14, false); G.use(0xf2ead6, { sty: STY.smooth, rough: 0.3, ex: 120 }); G.cyl(0.88 * cos(a), 0.88 * sin(a), 0.1, 5.7, 5.885, 12); }
  G.use(SLATE, { sty: STY.hbPanel, rough: 0.45 }); G.lathe(0, 0, near ? [[0.6, 9.28], [0.68, 9.3], [0.71, 9.36], [0.71, 9.42], [0.67, 9.48], [0.55, 9.5], [0.5, 9.54], [0.5, 9.78], [0.55, 9.8], [0.585, 9.85], [0.585, 9.92], [0.54, 9.97], [0, 9.98]] : [[0.6, 9.28], [0.71, 9.36], [0.67, 9.48], [0.5, 9.52], [0.5, 9.78], [0.585, 9.86], [0.54, 9.97], [0, 9.98]], seg, { smooth: near });
  // four blades rise to the middles of the plate's sides, between them the inner shaft
  for (let i = 0; i < 4; i++) { at(G, i * PI / 2); const O = [[0.52, 9.95], [0.93, 13.2]], I = [[0.17, 9.95], [0.17, 11.55], [0.76, 13.2]], t = 0.045, out = y => O[0][0] + (O[1][0] - O[0][0]) * (y - 9.95) / 3.25; G.use(SLATE, { sty: STY.hbPanel, rough: 0.45 });
    for (const [a, b] of [[I[0], I[1]], [I[1], I[2]]]) for (const s of [1, -1]) { const p = [a[0], a[1], s * t], q = [out(a[1]), a[1], s * t], r = [out(b[1]), b[1], s * t], w = [b[0], b[1], s * t]; s > 0 ? G.quad(...p, ...q, ...r, ...w) : G.quad(...q, ...p, ...w, ...r); }
    G.quad(O[0][0], 9.95, t, O[0][0], 9.95, -t, O[1][0], 13.2, -t, O[1][0], 13.2, t); G.quad(I[1][0], 11.55, -t, I[1][0], 11.55, t, I[2][0], 13.2, t, I[2][0], 13.2, -t); if (near) { G.use(0xa39d92, { sty: STY.hbSteel, rough: 0.5 }); G.cbox(0.845, 13.17, 0, 0.3, 0.05, 0.2); } }
  at(G); G.use(0x3f4246, { sty: STY.hbSteel, rough: 0.5 }); if (near) for (let i = 0; i < 8; i++) { const a = i * PI / 4; G.cyl(0.165 * cos(a), 0.165 * sin(a), 0.07, 9.95, 13.15, 8, false); } else G.cyl(0, 0, 0.23, 9.95, 13.2, 6, false);
  G.use(0x9c958a, { sty: STY.hbStone, rough: 0.8 }); if (near) G.lathe(0, 0, [[0.3, 13.02], [0.36, 13.06], [0.36, 13.12], [0.5, 13.14], [0.5, 13.205]], 28); G.loft(sq(1.2), 13.2, sq(1.27), 13.25).loft(sq(1.27), 13.25, sq(1.27), 13.4); G.cap2(sq(1.2), 13.2, false); G.ring(sq(1.27), sq(1.0), 13.4);
  // the open pyramid standing on its tip: panels with a seam, a dark rib in the middle of each side, louvres at its foot
  const R = y => 1.13 + (y - 13.4) / 1.7 * 0.97, slope = 0.97 / 1.7; G.use(PANEL, { sty: STY.hbPanel, rough: 0.46, seed: 3 }); G.loft(sq(R(13.4)), 13.4, sq(R(14.58)), 14.58); G.use(shade(PANEL, 1.05), { sty: STY.hbPanel, rough: 0.46, seed: 5 }); G.loft(sq(R(14.6)), 14.6, sq(R(15.1)), 15.1); G.use(BRONZE, { sty: STY.hbSteel, rough: 0.6 }); G.loft(sq(R(14.58) - 0.012), 14.57, sq(R(14.6) - 0.012), 14.61);
  G.use(0xaaa59b, { sty: STY.hbSteel, rough: 0.45 }); G.loft(sq(2.1), 15.1, sq(2.12), 15.12).loft(sq(2.12), 15.12, sq(2.12), 15.17); G.ring(sq(2.12), sq(2.02), 15.17); { const a = sq(2.02), b = sq(1.06); G.use(shade(PANEL, 0.9), { sty: STY.hbPanel, rough: 0.6 }); G.loft([...a].reverse(), 15.17, [...b].reverse(), 13.5); G.cap2(b, 13.5); }
  for (let i = 0; i < 4; i++) { at(G, i * PI / 2); const n = 1 / hypot(1, slope), q = (x, y, d) => [x, y - d * slope * n, R(y) + d * n]; G.use(0x26272a, { sty: STY.hbSteel, rough: 0.6 });
    { const a = 0.075, b = 0.03, A = q(-a, 13.42, 0.045), B = q(a, 13.42, 0.045), C = q(b, 15.09, 0.02), D = q(-b, 15.09, 0.02); G.quad(...A, ...B, ...C, ...D); G.quad(...q(a, 13.42, 0.045), ...q(a, 13.42, -0.02), ...q(b, 15.09, -0.02), ...C); G.quad(...q(-a, 13.42, -0.02), ...A, ...D, ...q(-b, 15.09, -0.02)); }
    for (const s of [-1, 1]) { const x0 = s > 0 ? 0.26 : -1.06, x1 = x0 + 0.8, L = (y, x) => q(x, y, 0.008); G.use(0x202124, { sty: STY.hbSteel, rough: 0.8 }); G.quad(...L(13.5, x0), ...L(13.5, x1), ...L(13.82, x1), ...L(13.82, x0)); if (near) { G.use(PANEL, { sty: STY.hbPanel, rough: 0.5 }); for (let j = 0; j < 3; j++) { const y = 13.56 + j * 0.1; G.quad(...q(x0, y, 0.012), ...q(x1, y, 0.012), ...q(x1, y + 0.05, 0.05), ...q(x0, y + 0.05, 0.05)); G.quad(...q(x0, y + 0.05, 0.05), ...q(x1, y + 0.05, 0.05), ...q(x1, y + 0.056, 0.012), ...q(x0, y + 0.056, 0.012)); } } } }
  at(G); W.use(0xc9c8c2); W.seg(...up(0, 13.4, 0), ...up(0, 17.6, 0), near ? 0.03 : 0.035); W.seg(...up(0, 17.6, 0), ...up(0, 20.6, 0), near ? 0.018 : 0.025);
}

// ---- a platform's roof: a quarter barrel, high at the tracks; along it stripes of golden and dark metal. x along the platform from the crossing on, z from the middle between the tracks
const TIP = 16.75, END = 54.2, H = w => 8.1 - 1.55 * max(0, (w - 3.9) / 3.7) ** 2.51, dH = w => -1.0515 * max(0, (w - 3.9) / 3.7) ** 1.51, soft = t => t * t * (3 - 2 * t), clamp = x => min(1, max(0, x)), dip = x => sqrt(max(0, 1 - x * x));
const high = x => x < 17.9 ? 5.1 - 1.6 * dip((17.9 - x) / 1.15) : x > 52.2 ? 5.5 - 2 * dip((x - 52.2) / 2) : 3.5, deep = x => x < 17.9 ? 5.1 + 1.65 * dip((17.9 - x) / 1.15) : x > 52.2 ? 5.5 + 2.1 * dip((x - 52.2) / 2) : 6.75 + 0.85 * soft(clamp((x - 20) / 5));
function roof(G, W, f, { s, top, post }, near) {
  const turn = s > 0 ? 0 : PI, off = top - 8.1, N = near ? 16 : 6, m = near ? 9 : 3, E = x => 17.68 + 1.51 * x, X = [...Array.from({ length: m }, (_, i) => TIP + 1.15 * (1 - cos(i / m * PI / 2))), ...Array.from({ length: near ? 48 : 24 }, (_, i) => E(near ? i / 2 : i)).filter(x => x < 52.3 && x > 17.6), ...Array.from({ length: m }, (_, i) => 52.2 + 2 * sin((i + 1) / m * PI / 2)), 17.9].sort((a, b) => a - b).filter((x, i, l) => !i || x - l[i - 1] > 0.02), T = 0.13;
  f(G, 0, 46.4, turn, off); const w = (x, t) => high(x) + (deep(x) - high(x)) * t, name = STY.hbRoof;
  for (let i = 0; i + 1 < X.length; i++) { const a = X[i], b = X[i + 1], j = floor(((a + b) / 2 - 17.68) / 1.51);
    for (const under of [false, true]) { under ? G.use(0xaaa399, { sty: STY.hbPanel, rough: 0.7 }) : G.use(j >= 0 && j % 2 === 0 ? GOLD : PLUM, { sty: name, rough: 0.52, seed: 1 + abs(j) % 5 }); const n0 = G.n, M = under ? max(2, N >> 1) : N, d = under ? T : 0;
      for (const x of [a, b]) for (let q = 0; q <= M; q++) { const z = w(x, q / M), k = dH(z), l = hypot(1, k), g = under ? -1 : 1; G.v(x, H(z) - d, z, 0, g / l, -k * g / l, x - 17.68, z - 6.32); }
      for (let q = 0; q < M; q++) { const A = n0 + q, B = A + M + 1; under ? (G.t(A, B, B + 1), G.t(A, B + 1, A + 1)) : (G.t(A, B + 1, B), G.t(A, A + 1, B + 1)); } }
    G.use(BRONZE, { sty: STY.hbSteel, rough: 0.5 }); const y = H, p = [high(a), high(b), deep(a), deep(b)]; G.quad(b, y(p[1]) - T, p[1], a, y(p[0]) - T, p[0], a, y(p[0]), p[0], b, y(p[1]), p[1]); G.quad(a, y(p[2]) - T, p[2], b, y(p[3]) - T, p[3], b, y(p[3]), p[3], a, y(p[2]), p[2]); }
  // posts with a bent rib each, a beam along them, lamps under every other one
  for (const [i, x] of POSTS.entries()) { const y = low(...spin(s, x, post)) - off, K = near ? 7 : 2, z0 = high(x) + 0.15, z1 = deep(x) - 0.12; G.use(0x7f776d, { sty: STY.hbPanel, rough: 0.55 }); G.box(x - 0.17, y - 1, post - 0.1, x + 0.17, H(post) - T, post + 0.1, 'bt'); if (near) { G.use(0x8d877d, { sty: STY.hbSteel, rough: 0.55 }); G.box(x - 0.2, y - 0.1, post - 0.13, x + 0.2, y + 0.16, post + 0.13); }
    G.use(0x857d73, { sty: STY.hbPanel, rough: 0.6 }); for (let q = 0; q < K; q++) { const a = z0 + (z1 - z0) * q / K, b = z0 + (z1 - z0) * (q + 1) / K, d = z => 0.1 + 0.2 * (1 - abs(z - post) / 2.6), y0 = H(a) - T, y1 = H(b) - T; for (const e of [-1, 1]) { const c = [[x + e * 0.045, y0 - d(a), a], [x + e * 0.045, y1 - d(b), b], [x + e * 0.045, y1, b], [x + e * 0.045, y0, a]]; G.quad(...(e > 0 ? [c[1], c[0], c[3], c[2]] : c).flat()); } G.quad(x + 0.045, y0 - d(a), a, x + 0.045, y1 - d(b), b, x - 0.045, y1 - d(b), b, x - 0.045, y0 - d(a), a); }
    if (i % 2 === 1 || i === 0) { const z = post - 1.1; if (near) { G.use(0xf6efdd, { sty: STY.smooth, rough: 0.4, ex: 120 }); G.cbox(x + 0.7, H(z) - T - 0.03, z, 0.9, 0.05, 0.14); } } }
  G.use(0x857d73, { sty: STY.hbPanel, rough: 0.6 }); G.tube(18.2, H(post) - 0.3, post, 53, H(post) - 0.3, post, 0.08, 0.08, near ? 8 : 4, true);
}

// ---- small things
const pipe = (W, f, P, r) => { for (let i = 0; i + 1 < P.length; i++) W.seg(...f.w(...P[i]), ...f.w(...P[i + 1]), r); };
function bicycle(G, W, f, u, v, near, i) { // stands across the row, front wheel in its dock
  const y = plaza(u, v), col = i % 5 === 2 ? 0x2f3336 : 0x3c5d74, n = near ? 14 : 5, z = d => v + d, wheel = d => { G.use(0x1d1e20, { sty: STY.smooth, rough: 0.7 }); for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + 1) / n * 2 * PI, p = (q, r) => [u + s * 0.02, y + 0.33 + r * sin(q), z(d + r * cos(q))], Q = [p(a, 0.29), p(b, 0.29), p(b, 0.335), p(a, 0.335)]; G.quad(...(s > 0 ? Q : Q.reverse()).flat()); } }; wheel(-0.52); wheel(0.52);
  G.use(0x7d8287, { sty: STY.hbSteel, rough: 0.5 }); G.box(u - 0.09, y - 0.2, z(-0.98), u + 0.09, y + 0.82, z(-0.84)); G.use(col, { sty: STY.hbSteel, rough: 0.4 }); G.box(u - 0.13, y + 0.72, z(-0.7), u + 0.13, y + 0.92, z(-0.45)); if (!near) { G.beam(u, y + 0.55, z(-0.42), u, y + 0.6, z(0.4), 0.09, 0.3); return; } G.box(u - 0.07, y + 0.88, z(0.26), u + 0.07, y + 0.95, z(0.5));
  W.use(col); pipe(W, f, [[u, y + 0.84, z(-0.42)], [u, y + 0.42, z(-0.12)], [u, y + 0.3, z(0.06)], [u, y + 0.88, z(0.36)]], 0.028); pipe(W, f, [[u, y + 0.3, z(0.06)], [u, y + 0.33, z(0.52)], [u, y + 0.62, z(0.25)]], 0.014); W.use(0x8b9095); pipe(W, f, [[u, y + 0.33, z(-0.52)], [u, y + 1.02, z(-0.36)]], 0.02); W.use(0x1d1e20); pipe(W, f, [[u - 0.28, y + 1.05, z(-0.3)], [u, y + 1.04, z(-0.38)], [u + 0.28, y + 1.05, z(-0.3)]], 0.015);
}
function tower(G, F, f, near) { // three-sided, 4.5 m high, a dark screen on each side
  const y = strip(...TOTEM) , P = r => ccw([90, 210, 330].flatMap(a => [-1, 1].map(s => { const b = (a + 60) * PI / 180, c = 0.98 * r, t = b + s * 0.2; return [c * cos(t), c * sin(t)]; }))); f(G, ...TOTEM, 0, y); G.use(0x68605b, { sty: STY.hbSteel, rough: 0.5 }); G.loft(P(1), -1, P(1), 3.72).loft(P(1), 3.72, P(0.86), 4.5); G.use(0x8f8780, { sty: STY.hbSteel, rough: 0.5 }); G.cap2(P(0.86), 4.5); if (near) { G.loft(P(1.02), 3.7, P(1.02), 3.76); G.ring(P(1.02), P(0.9), 3.76); G.ring(P(1.02), P(0.98), 3.7, false); }
  for (let i = 0; i < 3; i++) { f(G, ...TOTEM, i * 2 * PI / 3, y); const z = 0.98 * cos(PI / 3 - 0.2) + 0.012; G.use(0x15181b, { sty: STY.smooth, rough: 0.22, ex: 12 }); G.quad(-0.62, 0.95, z, 0.62, 0.95, z, 0.62, 3.5, z, -0.62, 3.5, z); if (!near) continue; f(F, ...TOTEM, i * 2 * PI / 3, y);
    F.use(0xc9d94a, { sty: STY.smooth, rough: 0.5, ex: 60 }); const c = Array.from({ length: 13 }, (_, k) => [-0.56 + k * 1.12 / 12, 3.12 + 0.17 * sin(k / 12 * 2 * PI + 0.4)]); for (let k = 0; k < 12; k++) F.quad(c[k][0], c[k][1] - 0.035, z + 0.007, c[k + 1][0], c[k + 1][1] - 0.035, z + 0.007, c[k + 1][0], c[k + 1][1] + 0.035, z + 0.007, c[k][0], c[k][1] + 0.035, z + 0.007);
    F.use(0xe9e7dd, { sty: STY.smooth, rough: 0.5, ex: 60 }); ['FERRIES', 'STREETCARS', 'MARKET STREET', 'WATERFRONT'].forEach((t, k) => { letters(F, t, -0.5, 2.62 - k * 0.27, z + 0.007, 0.115, { t: 0.15, d: 0.004, a: 0 }); F.quad(-0.5, 2.545 - k * 0.27, z + 0.007, 0.5, 2.545 - k * 0.27, z + 0.007, 0.5, 2.553 - k * 0.27, z + 0.007, -0.5, 2.553 - k * 0.27, z + 0.007); }); }
}

export default (ctx, near) => {
  const f = frame(...AT, TURN), G = ctx.geo(0, near ? 1 << 16 : 1 << 13), F = ctx.geo(), W = ctx.thin(); f(G); f(F);
  for (const p of PYLONS) pylon(G, F, W, f, p, near); for (const r of ROOFS) roof(G, W, f, r, near); f(G);

  // stone balls along the curb, bollards of pale concrete
  for (const [u, v, r] of BALLS) { G.use(0x8d877d, { sty: STY.hbStone, rough: 0.8, seed: floor(abs(u)) % 7 }); const y = plaza(u, v) + r - 0.05; G.lathe(u, v, (near ? Array.from({ length: 15 }, (_, i) => -84 + i * 12.43) : [-80, -30, 10, 50, 90]).map(a => [r * (near ? 1 : 1.02) * max(0, cos(a * PI / 180)), y + r * sin(a * PI / 180)]), near ? 32 : 8, { smooth: true }); }
  for (const [u, v] of BOLLARDS) { const y = v > 80 ? 2.86 : plaza(u, v); G.use(0x9b9588, { sty: STY.hbStone, rough: 0.85, seed: floor(u) % 7 }); G.lathe(u, v, near ? [[0.15, y - 0.3], [0.15, y + 0.72], [0.138, y + 0.73], [0.138, y + 0.755], [0.15, y + 0.765], [0.15, y + 0.93], [0.13, y + 0.965], [0, y + 0.975]] : [[0.15, y - 0.3], [0.15, y + 0.95], [0, y + 0.975]], near ? 20 : 5); }

  // black rails: frames with round corners, a second bar below; along the ramps and round the raised ends of the platforms
  W.use(BLACK); for (const [a, b] of HOOPS) { const l = hypot(b[0] - a[0], b[1] - a[1]), q = (d, y) => { const u = a[0] + (b[0] - a[0]) * d / l, v = a[1] + (b[1] - a[1]) * d / l; return [u, low(u, v) + y, v]; }; pipe(W, f, near ? [q(0, -0.1), q(0, 0.9), q(0.05, 1.02), q(0.17, 1.07), q(l - 0.17, 1.07), q(l - 0.05, 1.02), q(l, 0.9), q(l, -0.1)] : [q(0, 0), q(0.03, 1.05), q(l - 0.03, 1.05), q(l, 0)], 0.028); if (near) pipe(W, f, [q(0, 0.78), q(l, 0.78)], 0.02); }
  for (const s of [-1, 1]) { const top = low(...spin(s, RAMP.head, 5.4)) + RAMP.rise, at = (x, w, h) => { const [u, v] = spin(s, x, w), t = clamp((x - RAMP.foot) / (RAMP.head - RAMP.foot)), y = low(...spin(s, RAMP.foot, w)); return [u, y + (top - y) * t + h, v]; }, rail = (x0, w0, x1, w1, n) => { for (const h of near ? [0.45, 0.75, 1.07] : [1.07]) pipe(W, f, [at(x0, w0, h), at(x1, w1, h)], 0.024); for (let i = 0; i <= n; i += near ? 1 : n) pipe(W, f, [at(x0 + (x1 - x0) * i / n, w0 + (w1 - w0) * i / n, -0.1), at(x0 + (x1 - x0) * i / n, w0 + (w1 - w0) * i / n, 1.07)], 0.026); };
    W.use(BLACK); for (const w of RAMP.v) rail(RAMP.foot, w + (w < 7 ? 0.05 : -0.05), RAMP.head, w + (w < 7 ? 0.05 : -0.05), 7); rail(RAMP.head, RAMP.v[1] - 0.05, RAMP.end - 0.05, RAMP.v[1] - 0.05, 3); rail(RAMP.end - 0.05, RAMP.v[1] - 0.05, RAMP.end - 0.05, RAMP.deck[0] + 0.05, 3); rail(RAMP.head + 0.05, RAMP.deck[0] + 0.05, RAMP.head + 0.05, RAMP.v[0], 2); }

  // benches of perforated steel under the roofs, bicycle racks, the row of bicycles for hire
  for (const [u, v, s] of BENCHES) { const y = low(u, v); G.use(0x35363a, { sty: STY.hbSteel, rough: 0.5 }); G.box(u - 0.68, y + 0.42, v - 0.23, u + 0.68, y + 0.46, v + 0.23, ''); if (near) { const b = v + s * 0.25; G.box(u - 0.68, y + 0.56, b - 0.015, u + 0.68, y + 0.84, b + 0.015, ''); for (const e of [-0.52, 0.52]) { G.box(u + e - 0.03, y - 0.1, v - 0.03, u + e + 0.03, y + 0.42, v + 0.03); G.box(u + e - 0.02, y + 0.44, b - 0.03, u + e + 0.02, y + 0.8, b - 0.005); } } }
  W.use(0x6d7073); for (const [u, v] of RACKS) { const y = plaza(u, v), a = near ? 6 : 2; pipe(W, f, [[u, y - 0.1, v - 0.35], ...Array.from({ length: a + 1 }, (_, i) => [u, y + 0.52 + 0.35 * sin(i / a * PI), v - 0.35 * cos(i / a * PI)]), [u, y - 0.1, v + 0.35]], 0.025); }
  for (let i = 0; i < BIKES.n; i++) { if (i % 7 === 4 || i === 12 || i === 23) continue; bicycle(G, W, f, BIKES.u[0] + (BIKES.u[1] - BIKES.u[0]) * i / (BIKES.n - 1), BIKES.v, near, i); }

  // the information tower on the platform, two round columns for posters before the building
  tower(G, F, f, near); f(G); f(F); for (const [u, v] of COLUMNS) { const y = 2.92, n = near ? 28 : 9; G.use(0x777a7b, { sty: STY.hbSteel, rough: 0.5 }); G.lathe(u, v, [[0.52, y - 1], [0.52, y + 0.5], [0.48, y + 0.53]], n); G.lathe(u, v, [[0.48, y + 3.5], [0.54, y + 3.53], [0.54, y + 3.72], [0.45, y + 3.86], [0.45, y + 4.02], [0, y + 4.1]], n); G.use(0x35698c, { sty: STY.hbSteel, rough: 0.4, ex: 20 }); G.cyl(u, v, 0.48, y + 0.53, y + 3.5, n, false);
    if (near) for (let k = 0; k < 3; k++) { f(F, u, v, k * 2 * PI / 3 + 0.3); F.use(0xe6e4da, { sty: STY.smooth, rough: 0.5, ex: 20 }); [...'WATERFRONT'].forEach((c, i) => letters(F, c, 0, y + 3.1 - i * 0.24, 0.486, 0.17, { t: 0.16, d: 0.006 })); } } f(F);

  // evening, as in the photograph c170724910: one ring of lamps on the moulding shines up the shafts, a second one on the collar at blades and plate, the pyramid above stays dark; lamps under the roofs
  for (const [u, v, h] of PYLONS) for (let i = 0; i < 4; i++) { const a = i * PI / 2, c = cos(a), s = sin(a), y = h + 0.6; ctx.flood(f.w(u + 0.95 * c, y + 5.92, v + 0.95 * s), f.w(u + 0.78 * c, y + 9.4, v + 0.78 * s), { cd: 110, tone: 0, wide: 0.62, reach: 6.5 }); ctx.flood(f.w(u + 0.6 * c, y + 10.02, v + 0.6 * s), f.w(u + 0.8 * c, y + 13.2, v + 0.8 * s), { cd: 300, tone: 0, wide: 1.1, reach: 5.6 }); }
  for (const { s, top, post } of ROOFS) for (const i of [0, 1, 3, 5, 7]) ctx.glow(f.w(...(([u, v]) => [u, top - 0.75, v])(spin(s, POSTS[i] + 0.7, post - 1.1))), { cd: 210, tone: 0, reach: 11 });

  ctx.put('Harry Bridges Plaza', G); if (near) ctx.put('Harry Bridges Plaza, lettering', F, { feature: 0.03, shadow: false }); ctx.wires('Harry Bridges Plaza, rails', W, { round: true });
};
