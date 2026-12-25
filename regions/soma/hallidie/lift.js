import { STY, plain, win } from '../../../src/world/assets/landmarks/kit.js';
import { dice, mix } from '../../civic-center/hedge.js';
import { bar, moved, railing, strip } from './bars.js';
import { MOVING, P, Y, street } from './plan.js';

// Hallidie Plaza: the lift of 1997 between its two bent screens of perforated steel, and the four escalators.
win('hpMesh', { cell: [0.022, 0.022], open: [0.25, 0.25, 0.75, 0.75], depth: 0.004, glass: '#37322b', shine: 0.05, frame: '#7f7a70', blinds: 0, lit: 0, tilt: 0, rough: 0.45, kind: 'metal', weather: [0.12, 0.2, 0.04, 0.1] }); plain('hpStep', 'ribbed', { joint: [0, 0.45, 0.07, 0.55], weather: [0.1, 0, 0.06, 0] });
const FRAME = 0x726f68, SHAFT = 0x87837a, DARK = 0x26282a, TOP = 19.8, FOOT = 4.4, HOLE = 0.022;
// Both screens in plan; the frame that holds them stands on their right hand, the hollow side.
const WEST = [[37.6, 3.7], [38.1, 1.9], [38.5, 0.6], [38.95, -0.45], [39.6, -1.5], [40.3, -2.12], [41.1, -2.36], [41.72, -2.05], [42, -1.3]], EAST = [[45.4, -2.6], [45.22, -1.9], [45.05, -1.2], [44.88, -0.35], [44.58, 0.7], [44.02, 1.85], [43.25, 2.85], [42.35, 3.45], [41.45, 3.42], [40.8, 3.1]];
const rows = [5.82, 7.8, 9.8, 11.8, 13.8, 15.8, 17.8, TOP];

// A smooth line through the points, in steps of about `d`.
function curve(Q, d) { const out = []; for (let i = 0; i + 1 < Q.length; i++) { const a = Q[Math.max(0, i - 1)], b = Q[i], c = Q[i + 1], e = Q[Math.min(Q.length - 1, i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / d)); for (let k = 0; k < n; k++) { const t = k / n; out.push([0, 1].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t ** 3))); } } out.push(Q.at(-1)); return out; }

// Perforated steel: with its holes within some eight metres, where one hole and its neighbour are at least two and a half pixels apart; from further off as plain brushed steel of the same tone, since the shader takes holes it cannot resolve for window glass. SEEN: pixels a metre, reckoned from the ball round the whole piece. Pairs of a mesh and the style to draw it in.
const SEEN = 500, PIERCED = [0x958f85, 0x9f9a8f], BRUSHED = [0x827e75, 0x8a867d];
function dotted(T, name) {
  if (!T.near) return [[T.G, STY.metal, BRUSHED]]; const a = T.ctx.geo(), b = T.ctx.geo(); T.sheets.push([`plaza, ${name}, dotted`, a, { feature: 0.8 / SEEN }], [`plaza, ${name}, from afar`, b, { until: SEEN }]); return [[a, STY.hpMesh, PIERCED], [b, STY.metal, BRUSHED]];
}
// A bent sheet standing on the line P, seen from the right hand side of the way, in `m` plates of slightly different tone and `m * k` pieces. Its holes lie in rows turned by 45 degrees, each between two of the next row.
function sheet([G, sty, [dark, light]], P, m, k, rough, shade = 1) {
  const S = [0]; P.forEach((p, j) => { if (j) S.push(S[j - 1] + Math.hypot(p[0] - P[j - 1][0], p[1] - P[j - 1][1])); }); const all = S.at(-1), q = 1 / (HOLE * Math.SQRT2), r = dice(Math.round(P[0][0] * 10)), black = c => mix(0, c, shade); let i = 1;
  const Q = Array.from({ length: m * k + 1 }, (_, n) => { const s = all * n / (m * k); while (i + 1 < P.length && S[i] < s) i++; const t = (s - S[i - 1]) / (S[i] - S[i - 1]); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, s]; }), N = Q.map((_, n) => { const a = Q[Math.max(0, n - 1)], b = Q[Math.min(m * k, n + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  const Y = m > 1 ? [FOOT, ...rows] : [FOOT, TOP]; for (let y = 0; y + 1 < Y.length; y++) for (let n = 0; n < m; n++) {
    G.use(black(m > 1 ? mix(dark, light, r()) : mix(dark, light, 0.5)), { sty, rough }); for (let j = n * k, p = -1; j <= n * k + k; j++) { const [x, z, s] = Q[j], [a, c] = N[j], lo = G.v(x, Y[y], z, a, 0, c, (s + Y[y]) * q, (Y[y] - s) * q), hi = G.v(x, Y[y + 1], z, a, 0, c, (s + Y[y + 1]) * q, (Y[y + 1] - s) * q); if (p >= 0) { G.t(p, lo, hi); G.t(p, hi, p + 1); } p = lo; }
  }
}
export function lift(T) {
  const { G, near, fine, L } = T, at = (P, y) => P.map(p => [p[0], p[1], y]);
  const skin = dotted(T, 'lift'); for (const Q of [WEST, EAST]) {
    const C = curve(Q, near ? 0.3 : 0.9), l = C.reduce((s, p, i) => i ? s + Math.hypot(p[0] - C[i - 1][0], p[1] - C[i - 1][1]) : 0, 0), I = moved(C, -0.05), m = near ? Math.round(l / 0.92) : 1, k = near ? 3 : C.length - 1;
    for (const M of skin) { sheet(M, C.slice().reverse(), m, k, 0.4); sheet(M, I, m, k, 0.5, 0.9); }
    // bands across, seams upright: raised a finger's breadth
    G.use(0x958d7e, { sty: STY.metal, rough: 0.35 }); const O = moved(C, 0.012); for (const y of near ? rows : [rows[0], rows[2], rows[4], rows[6], TOP]) strip(near && y !== TOP ? fine : G, at(O, y), y === TOP ? bar(0.1, -0.09, 0.02) : near ? bar(0.026, -0.03, 0.03) : [[0.06, -0.05], [0.06, 0.05]], { ends: false }); if (near) fine.use(0x958d7e, { sty: STY.metal, rough: 0.35 });
    const S = spaced(C, l, near ? 0.92 : 2.8); for (const [u, v, r] of S) { const g = near ? fine : G; if (near) { g.at(u, 0, v, r); g.box(-0.022, FOOT, -0.026, 0.022, TOP - 0.05, 0, 'btf'); g.at(); } }
    // the frame on the hollow side: an upright at every other seam, a rail at every band
    G.use(FRAME, { sty: STY.metal, rough: 0.5 }); S.forEach(([u, v, r], i) => { if (!near && i % 2) return; G.at(u, 0, v, r); G.box(-0.05, FOOT, 0.06, 0.05, TOP - 0.35, 0.17, 'bt'); }); G.at(); if (near) for (const y of rows) strip(G, at(moved(C, -0.115), Math.min(y, TOP - 0.4)), bar(0.07, -0.05, 0.05), { shut: true });
  }
  // beams across the two gaps
  G.use(FRAME, { sty: STY.metal, rough: 0.5 }); for (const [a, b, c, d] of [[42, -1.3, 45.05, -1.2], [37.95, 2.8, 40.9, 3.1]]) for (const y of near ? [8.35, 13.6, 15.1, 17.75] : [8.35, 15.1]) if (c > 41 || y > 13.4) strip(G, [[a, b, y], [c, d, y]], bar(0.09, -0.08, 0.08), { shut: true });
  // the shaft, square to the streets north of Market
  const R = -35.54 * Math.PI / 180, [cx, cz] = P(34.05, 23.6), door = (z, s, y, w = 1.24) => { G.use(0x5d5e5b, { sty: STY.metal, rough: 0.45 }); G.box(-w / 2 - 0.12, y, Math.min(z, z + s * 0.05), w / 2 + 0.12, y + 2.36, Math.max(z, z + s * 0.05), 'b'); G.use(0x3c3e3e, { sty: STY.metal, rough: 0.35 }); G.box(-w / 2, y, Math.min(z, z + s * 0.075), w / 2, y + 2.18, Math.max(z, z + s * 0.075), 'b'); if (near) { fine.at(cx, 0, cz, R); fine.use(0x191a1a, { sty: STY.metal }); fine.box(-0.008, y, Math.min(z, z + s * 0.082), 0.008, y + 2.16, Math.max(z, z + s * 0.082), 'b'); fine.use(0xd9d6cb, { sty: STY.smooth, rough: 0.5 }); fine.box(w / 2 + 0.24, y + 1.0, Math.min(z, z + s * 0.03), w / 2 + 0.4, y + 1.28, Math.max(z, z + s * 0.03), 'b'); fine.at(); } };
  G.at(cx, 0, cz, R); G.use(SHAFT, { sty: STY.panel, rough: 0.55 }); G.box(-1.85, FOOT, -1.6, 1.85, 15.4, 1.6, 'b'); G.use(0x8f8c81, { sty: STY.metal, rough: 0.6 }); G.box(-1.92, 15.4, -1.67, 1.92, 15.56, 1.67, 'b'); G.use(0xa8a596, { sty: STY.smooth, rough: 0.6 }); for (const x of [-1.05, 0.95]) G.box(x - 0.13, 15.5, -1.45, x + 0.13, 18.7, -1.2, 'b'); door(-1.6, -1, Y.floor); door(1.6, 1, 11.03); G.at();
  // from the upper door to Market Street
  const D = [[39.25, 1.55], [37.98, 3], [37.9, 5.02], [39.6, 5.02], [39.5, 3.85], [40.95, 2.25]], y = 11.07; G.use(0x5a5955, { sty: STY.metal, rough: 0.6 }); G.cap2(D.slice().reverse(), y, true); G.cap2(D.slice().reverse(), y - 0.24, false); for (let i = 0; i < D.length; i++) { const a = D[(i + 1) % D.length], b = D[i]; G.wall(...a, ...b, y - 0.24, y); }
  for (const Q of [[[37.9, 4.85], [37.98, 3], [39.1, 1.7]], [[40.85, 2.35], [39.5, 3.85], [39.6, 4.85]]]) railing(T, 'east', Q, { up: 0.03 }); if (near) { L.use(0x6b6a64); for (const [a, b] of [[WEST[4], 13.8], [EAST[6], 11.8]]) L.seg(a[0], b, a[1], cx, b - 0.1, cz, 0.03); const r = Math.atan2(-1.4, -1.2); fine.use(0x3f3e3b, { sty: STY.metal, rough: 0.6 }); for (let i = 0; i < 7; i++) { fine.at(39.9 - i * 0.2, 0, 2.1 + i * 0.235, r); fine.box(-0.02, y, -0.85, 0.02, y + 0.012, 0.85, 'b'); } fine.at(); }
}
// places every d along the line: [u, v, direction], both ends included
function spaced(C, l, d) { const n = Math.round(l / d), out = []; let i = 1, s = 0; for (let k = 0; k <= n; k++) { const want = l * k / n; let g = Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]); while (s + g < want - 1e-6 && i + 1 < C.length) { s += g; i++; g = Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]); } const t = Math.min(1, (want - s) / g), a = C[i - 1], b = C[i]; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(a[1] - b[1], b[0] - a[0])]); } return out; }

// A band across z from a to b along the line Q of [x, y], its light running smoothly round the bends; outside is to the left of the way.
function round(G, Q, a, b) { let p = -1; Q.forEach(([x, y], j) => { const A = Q[Math.max(0, j - 1)], B = Q[Math.min(Q.length - 1, j + 1)], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / l, ny = (B[0] - A[0]) / l, i = G.v(x, y, b, nx, ny, 0, j * 0.1, b), k = G.v(x, y, a, nx, ny, 0, j * 0.1, a); if (p >= 0) { G.t(p, i, k); G.t(p, k, p + 1); } p = i; }); }
// Two escalators side by side between three balustrades. Drawn from the lower end upwards (x), z across.
function moving(T, { low: [ul, yl], high: [uh, yh], v }, wall) {
  const { G, near, fine } = T, s = Math.sign(uh - ul), run = Math.abs(uh - ul), k = (yh - yl) / run, Z = v.map(q => q * s), seg = near ? 16 : 3, H = 0.92, r = 0.45; const gates = dotted(T, s > 0 ? 'east gates' : 'west gates'); for (const g of [G, fine, ...gates.map(q => q[0])]) g?.at(ul, 0, 0, s > 0 ? 0 : Math.PI); Z.sort((a, b) => a - b); const wallAt = wall.map(q => q * s).sort((a, b) => a - b);
  const half = (cx, cy, a0, a1) => Array.from({ length: seg + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / seg) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }), A = [-0.75, yl + H - r], B = [run + 0.65, yh + H - r], lo = half(...A, 270, 90), hi = half(...B, 90, -90), line = [...lo, [0, yl + H], [run, yh + H], ...hi];
  Z.forEach((z, i) => {
    const w = i === 1 ? 0.24 : 0.16, steel = { sty: STY.metal, rough: 0.36 }; G.use(0x74716a, steel);
    // along the outline: the deck; then both cheeks
    round(G, line, z - w, z + w);
    const T0 = [[-0.75, yl + H], [0, yl + H], [run, yh + H], [run + 0.65, yh + H]], B0 = [[-0.75, yl + H - 2 * r], [0, yl - 0.1], [run, yh - 0.3], [run + 0.65, yh + H - 2 * r]]; G.use(0x716e66, steel);
    for (let j = 0; j < 3; j++) { const [a, b] = B0[j], [c, d] = B0[j + 1], [e, f] = T0[j + 1], [g, h] = T0[j]; G.quad8(a, b, z + w, c, d, z + w, e, f, z + w, g, h, z + w, a, b, c, d, e, f, g, h); G.quad8(c, d, z - w, a, b, z - w, g, h, z - w, e, f, z - w, c, d, a, b, g, h, e, f); }
    for (const [c, E] of [[A, lo], [B, hi]]) for (let j = 0; j < seg; j++) { G.tri(...c, z + w, ...E[j + 1], z + w, ...E[j], z + w); G.tri(...c, z - w, ...E[j], z - w, ...E[j + 1], z - w); }
    // black handrails on the sides where people stand
    G.use(0x18191a, { sty: STY.smooth, rough: 0.55 }); const up = (p, j, d) => { const a = line[Math.max(0, j - 1)], b = line[Math.min(line.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; }, O = line.map((p, j) => up(p, j, 0.055)), I = line.map((p, j) => up(p, j, 0.004));
    for (const e of i === 0 ? [1] : i === 2 ? [-1] : [-1, 1]) { const m = z + e * (w - 0.015), h = near ? 0.042 : 0.07; round(G, O, m - h, m + h); if (near) for (let j = 0; j + 1 < line.length; j++) { const a = O[j], b = O[j + 1], c = I[j], d = I[j + 1]; G.quad(...c, m + h, ...d, m + h, ...b, m + h, ...a, m + h); G.quad(...d, m - h, ...c, m - h, ...a, m - h, ...b, m - h); } }
  });
  for (let i = 0; i < 2; i++) {
    const a = Z[i] + (i ? 0.24 : 0.16), b = Z[i + 1] - (i ? 0.16 : 0.24), n = Math.round(run / 0.405), p = run / n, y = x => yl + k * x;
    if (near) for (let j = 0; j < n; j++) { const x = j * p, e = x + p, t = y(e); G.use(0x2b2c2d, { sty: STY.hpStep, rough: 0.6 }); G.wall(x, a, x, b, y(x) - 0.02, t, a, 0, b, 0.24); G.use(0x353637, { sty: STY.metal, rough: 0.6 }); G.quad(x, t, b, e, t, b, e, t, a, x, t, a); fine.use(0xb89a34, { sty: STY.smooth, rough: 0.7 }); fine.quad(x + 0.004, t + 0.006, b, x + 0.04, t + 0.006, b, x + 0.04, t + 0.006, a, x + 0.004, t + 0.006, a); }
    else { G.use(0x2e2f30, { sty: STY.hpStep, rough: 0.6 }); G.quad(0, yl + 0.14, b, run, yh + 0.1, b, run, yh + 0.1, a, 0, yl + 0.14, a, a, 0, b, Math.hypot(run, yh - yl)); }
    for (const [x0, x1, h] of [[-2.1, 0, () => yl], [run, run + 2.3, (x, z) => street(s > 0 ? 'east' : 'west', ul + s * x, s * z) + 0.022]]) { G.use(0x5b5a56, { sty: STY.hpStep, rough: 0.5 }); G.quad8(x0, h(x0, b), b, x1, h(x1, b), b, x1, h(x1, a), a, x0, h(x0, a), a, x0, b * 7, x1, b * 7, x1, a * 7, x0, a * 7); G.use(0x4c4b48, { sty: STY.metal, rough: 0.5 }); const e = x0 < 0 ? x0 : x1, q = x0 < 0 ? [a, b] : [b, a]; G.quad(e, h(e, q[0]) - 0.12, q[0], e, h(e, q[1]) - 0.12, q[1], e, h(e, q[1]), q[1], e, h(e, q[0]), q[0]); if (near) { fine.use(0xb89a34, { sty: STY.smooth, rough: 0.7 }); const i = x0 < 0 ? x1 - 0.12 : x0 + 0.06, o = 0.006; fine.quad(i, h(i, b) + o, b, i + 0.05, h(i, b) + o, b, i + 0.05, h(i, a) + o, a, i, h(i, a) + o, a); } }
  }
  // the concrete parapet towards the stairs, blocks at its ends
  const [p, q] = wallAt, top = 1.06; G.use(0xb0aa9d, { sty: STY.hpCap, rough: 0.88 }); const S = [[-1.5, yl + 0.98], [0, yl + 0.98], [run, yh + top], [run + 1.35, yh + top]], F = [[-1.5, yl - 0.2], [0, yl - 0.3], [run, yh - 0.6], [run + 1.35, yh - 0.2]];
  for (let j = 0; j < 3; j++) { const [a, b] = F[j], [c, d] = F[j + 1], [e, f] = S[j + 1], [g, h] = S[j]; G.quad8(a, b, q, c, d, q, e, f, q, g, h, q, a, b, c, d, e, f, g, h); G.quad8(c, d, p, a, b, p, g, h, p, e, f, p, c, d, a, b, g, h, e, f); G.quad(g, h, q, e, f, q, e, f, p, g, h, p); } G.wall(-1.5, p, -1.5, q, F[0][1], S[0][1]); G.wall(run + 1.35, q, run + 1.35, p, F[3][1], S[3][1]);
  // gates of perforated steel, folded back
  for (const [z, x0, x1, y0] of [[Z[1], -2.55, -1.35, yl], [Z[s > 0 ? 2 : 0], -2.55, -1.35, yl], [Z[1], run + 1.25, run + 2.7, yh + 0.04], [Z[s > 0 ? 0 : 2], run + 1.25, run + 2.7, yh + 0.04]]) {
    for (const [M, sty, [dark, light]] of gates) { M.use(mix(dark, light, 0.4), { sty, rough: 0.4 }); for (const [a, b, c] of [[x0, x1, z + 0.012], [x1, x0, z - 0.012]]) M.quad(a, y0 + 0.12, c, b, y0 + 0.12, c, b, y0 + 1.08, c, a, y0 + 1.08, c, 0, 0, (x1 - x0) / 0.026, 0.96 / 0.026); } if (!near) continue;
    fine.use(0x8d8c86, { sty: STY.metal, rough: 0.3 }); const C = [[x0, y0 + 0.02], [x0, y0 + 0.98], [x0 + 0.1, y0 + 1.1], [x1 - 0.1, y0 + 1.1], [x1, y0 + 0.98], [x1, y0 + 0.02]]; for (let j = 0; j + 1 < C.length; j++) fine.tube(...C[j], z, ...C[j + 1], z, 0.026, 0.026, 6); fine.tube(x0, y0 + 0.12, z, x1, y0 + 0.12, z, 0.02, 0.02, 6);
  }
  for (const g of [G, fine, ...gates.map(q => q[0])]) g?.at();
}
export const escalators = T => { moving(T, MOVING.east, [-5.12, -4.79]); moving(T, MOVING.west, [-0.14, 0.19]); };
