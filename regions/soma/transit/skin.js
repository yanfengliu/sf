// The Transit Center from the street: the white pierced skin that hangs in waves round the building, the ribbed ceiling below it, slanting legs, walls of glass, and the edge of the park above. Numbers in plan.js.
import { STY, plain, win } from '../../../src/world/assets/landmarks/styles.js';
import { letters } from '../../../src/world/assets/landmarks/kit.js';
import { BLOCKS, CRESTS, CUTS, ENDS, PROFILE, TURN, at, back, front, partOf, skinLine, streetAt } from './plan.js';

const HOLE = 0.172, R = 0.352; // holes 17 cm apart: eleven to a panel, counted in a photograph
win('tcSkin', { cell: [HOLE, HOLE], open: [0.5 - R, 0.5 - R, 0.5 + R, 0.5 + R], arch: -R, depth: 0.02, row: [0, 0], infill: 0.32, bar: [0, 0], blinds: 0, lit: 0, tilt: 0, kind: 'metal', weather: [0.03, 0.05, 0.03, 0] });
win('tcFront', { cell: [2.2, 3.9], open: [0.03, 0.03, 0.97, 0.97], depth: 0.1, panes: [1, 2], bar: [0.05, 0.05], glass: '#43524f', shine: 0.5, frame: '#a9aeac', blinds: 0, lit: 0.8, tilt: 0.01, rough: 0.05, kind: 'metal', weather: [0.03, 0.04, 0.02, 0] });
plain('tcSoffit', 'metal', { joint: [0.24, 0, 0.07, 0.45], weather: [0.05, 0.03, 0.04, 0] });
plain('tcEdge', 'concrete', { joint: [3.8, 0, 0.02, 0.2], weather: [0.1, 0.16, 0.08, 0] });

const JOINTS = [-171, -144, -120, -97, -67, -42, -15, 11, 39, 68, 93, 119, 144, 171]; // one gap in the skin at every wave, so that it can move
const WHITE = 0xd4d6d4, INSIDE = 0xa9aca9, LEG = 0xaeaca5, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), dice = n => { let h = Math.imul(n ^ 0x5bd1e995, 0x27d4eb2d); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); return ((h ^ h >>> 13) >>> 0) / 4294967296; };
// a four-sided face turned the way `w` points
export function face(G, a, b, c, d, w, uv) { const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], t = uv ?? [a, b, c, d].flatMap(p => [p[0], p[2]]); if (n[0] * w[0] + n[1] * w[1] + n[2] * w[2] >= 0) G.quad8(...a, ...b, ...c, ...d, ...t); else G.quad8(...a, ...d, ...c, ...b, t[0], t[1], t[6], t[7], t[4], t[5], t[2], t[3]); }

// a surface through rows of points, softly shaded and turned upwards; rows whose ends meet are closed
export function sheet(G, P) {
  const m = P.length, n = P[0].length, shut = P.every(r => Math.hypot(r[0][0] - r[n - 1][0], r[0][2] - r[n - 1][2]) < 1e-4), N = []; let up = 0;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = P[j][i ? i - 1 : shut ? n - 2 : 0], b = P[j][i + 1 < n ? i + 1 : shut ? 1 : n - 1], c = P[Math.max(0, j - 1)][i], d = P[Math.min(m - 1, j + 1)][i], x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], q = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...q); N.push(l > 1e-6 ? q.map(v => v / l) : null); if (l > 1e-6) up += q[1]; }
  const s = up < 0 ? -1 : 1, base = G.n; P.forEach((r, j) => r.forEach(([x, y, z], i) => { const q = N[j * n + i]; G.v(x, y, z, ...(q ? q.map(v => v * s) : [0, 1, 0]), x, z); }));
  for (let j = 0; j + 1 < m; j++) for (let i = 0; i + 1 < n; i++) { const a = base + j * n + i, b = a + 1, c = a + n, d = c + 1, one = N[(j + 1) * n + i] || N[(j + 1) * n + i + 1], two = N[j * n + i] || N[j * n + i + 1]; if (two) s > 0 ? G.t(a, b, d) : G.t(a, d, b); if (one) s > 0 ? G.t(a, d, c) : G.t(a, c, d); }
}

export function skin(ctx, near, k, setup) {
  const G = setup(ctx.geo()), F = setup(ctx.geo()), K = setup(ctx.geo()), W = ctx.thin(), L = skinLine(near ? 1.9 : 5.4), n = L.length, mine = []; for (let i = 0; i < n; i++) if (partOf((L[i][0] + L[(i + 1) % n][0]) / 2) === k) mine.push(i);
  const pt = (i, y, o) => { const q = L[(i + n) % n]; return [q[0] + q[2] * o, y, q[1] + q[3] * o]; }, wide = i => { const a = L[i], b = L[(i + 1) % n]; return Math.hypot(b[0] - a[0], b[1] - a[1]); };
  const rows = near ? PROFILE : [0, 3, 5, 7].map(i => PROFILE[i]), bent = rows.map((_, j) => { const a = rows[Math.max(0, j - 1)], b = rows[Math.min(rows.length - 1, j + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, -(b[1] - a[1]) / l]; }), up = [0]; for (let j = 1; j < rows.length; j++) up.push(up[j - 1] + Math.hypot(rows[j][0] - rows[j - 1][0], rows[j][1] - rows[j - 1][1]));
  const spot = (i, j, side, o, u, v) => { const q = L[(i + n) % n], [y, x] = rows[j], [h, t] = bent[j]; return G.v(q[0] + q[2] * (x + o), y, q[1] + q[3] * (x + o), q[2] * h * side, t * side, q[3] * h * side, u, v); };
  // the outer face, every panel's holes turned a little further than those of its neighbour, as in the pattern of five-pointed stars they stand for; the inner face, seen from the park and the towers
  G.use(WHITE, { sty: STY.tcSkin, rough: 0.5 });
  for (const i of mine) for (let j = 0; j + 1 < rows.length; j++) { const w = wide(i), h = up[j + 1] - up[j], z = near ? Math.floor(dice(i * 31 + j) * 10) * Math.PI / 5 : 0, c = Math.cos(z) / HOLE, s = Math.sin(z) / HOLE, U = near ? dice(i + 7 * j) * 9 : L[i][4] / HOLE, V = near ? dice(i * 5 + j) * 9 : up[j] / HOLE, m = (x, y) => [U + x * c - y * s, V + x * s + y * c]; const q = [spot(i, j, 1, 0, ...m(0, 0)), spot(i + 1, j, 1, 0, ...m(w, 0)), spot(i + 1, j + 1, 1, 0, ...m(w, h)), spot(i, j + 1, 1, 0, ...m(0, h))]; G.t(q[0], q[1], q[2]); G.t(q[0], q[2], q[3]); }
  G.use(INSIDE, { sty: STY.tcSkin, rough: 0.6 });
  for (const i of mine) for (let j = near ? 1 : 0; j + 1 < rows.length; j += near ? 2 : 1) { const J = Math.min(rows.length - 1, j + (near ? 2 : 1)), w = wide(i) / HOLE, a = up[j] / HOLE, b = up[J] / HOLE, q = [spot(i, j, -1, -0.07, 0, a), spot(i + 1, j, -1, -0.07, w, a), spot(i + 1, J, -1, -0.07, w, b), spot(i, J, -1, -0.07, 0, b)]; G.t(q[0], q[2], q[1]); G.t(q[0], q[3], q[2]); }
  G.use(0x24282a, { sty: STY.smooth, rough: 0.8 }); for (const c of JOINTS) for (const s of [-1, 1]) for (const i of mine) { const a = L[i], b = L[(i + 1) % n]; if (Math.sign(a[1]) !== s || (a[0] - c) * (b[0] - c) > 0 || a[0] === b[0] || Math.abs(a[1]) < 15) continue; const t = (c - a[0]) / (b[0] - a[0]), l = wide(i); for (let j = 0; j + 1 < rows.length; j++) { const e = near ? 0.09 * (dice(j * 13 + Math.round(c)) - 0.5) / l * 4 : 0, P = (t, J) => { const x = pt(i, rows[J][0], rows[J][1] + 0.02), y = pt(i + 1, rows[J][0], rows[J][1] + 0.02); return x.map((q, m) => q + (y[m] - q) * t); }, h = 0.07 / l; face(G, P(t + e - h, j), P(t + e + h, j), P(t + e + h, j + 1), P(t + e - h, j + 1), [a[2], 0, a[3]]); } }
  if (near) { // joints between the panels, white knobs where four of them meet, the tubes along both edges
    F.use(0x7f8382, { sty: STY.smooth, rough: 0.6 }); K.use(0xe0e1de, { sty: STY.smooth, rough: 0.45 });
    for (const i of mine) for (let j = 0; j < rows.length; j++) {
      const q = L[i], g = 0.02 / wide(i), P = (t, J, o) => { const a = pt(i, rows[J][0], rows[J][1] + o), b = pt(i + 1, rows[J][0], rows[J][1] + o); return a.map((x, m) => x + (b[m] - x) * t); }, out = [q[2], 0, q[3]];
      if (j + 1 < rows.length) face(F, P(-g, j, 0.012), P(g, j, 0.012), P(g, j + 1, 0.012), P(-g, j + 1, 0.012), out);
      const a = P(0, j, 0.013), b = P(1, j, 0.013), up1 = [0, 0.02, 0]; if (j && j + 1 < rows.length) face(F, a.map((x, m) => x - up1[m]), b.map((x, m) => x - up1[m]), b.map((x, m) => x + up1[m]), a.map((x, m) => x + up1[m]), out);
      const c = P(0, j, 0.05), e = [-q[3], q[2]], ringed = Array.from({ length: 6 }, (_, m) => { const w = m * Math.PI / 3; return [c[0] + e[0] * 0.13 * Math.cos(w), c[1] + 0.13 * Math.sin(w), c[2] + e[1] * 0.13 * Math.cos(w)]; }), base = ringed.map(p => K.v(...p, ...out, 0, 0)); for (let m = 1; m < 5; m++) K.t(base[0], base[m], base[m + 1]);
    }
    F.use(0xc9ccca, { sty: STY.smooth, rough: 0.5 }); for (const i of mine) for (const j of [0, 7]) F.tube(...pt(i, rows[j][0], rows[j][1] - 0.05), ...pt(i + 1, rows[j][0], rows[j][1] - 0.05), 0.08, 0.08, 5);
  }
  // ---- the ceiling from the lower edge of the skin to the glass, and across the two streets
  const inner = i => { const q = L[(i + n) % n], u = clamp(q[0], ENDS[0], ENDS[1]), v = clamp(q[1], front(u, -1), front(u, 1)); return [u, 13, v]; }, down = [0, -1, 0], A = CUTS[k], B = CUTS[k + 1];
  G.use(0xb7b8b3, { sty: STY.tcSoffit, rough: 0.6 }); for (const i of mine) { const a = pt(i, 12.52, -2.1), b = pt(i + 1, 12.52, -2.1), c = inner(i + 1), d = inner(i); if (Math.hypot(c[0] - d[0], c[2] - d[2]) > 0.02) face(G, a, b, c, d, down); else G.tri(...a, ...d, ...b); }
  for (const [p, q] of [[BLOCKS[0][1], BLOCKS[1][0]], [BLOCKS[1][1], BLOCKS[2][0]]]) { const a = Math.max(A, p), b = Math.min(B, q); if (b > a) { G.cap2([[a, front(a, -1)], [b, front(b, -1)], [b, front(b, 1)], [a, front(a, 1)]], 13, false); G.use(0xa9aaa5, { sty: STY.tcSoffit }); for (let u = Math.ceil(a / 6) * 6; u < b - 1; u += 6) if (near) G.box(u, 12.5, front(u, -1), u + 0.5, 13.01, front(u, 1), 't'); G.use(0xb7b8b3, { sty: STY.tcSoffit, rough: 0.6 }); } }
  // ---- walls of glass on the ground floor, two storeys, with openings for the two streets
  for (const [p, q] of BLOCKS) { const a = Math.max(A, p), b = Math.min(B, q); if (b - a < 0.5) continue; const Y = 2.4, v0 = (Y - 5.2) / 3.9, wall = (u0, w0, u1, w1) => { const m = Math.max(1, Math.round(Math.hypot(u1 - u0, w1 - w0) / 2.2)); G.wall(u0, w0, u1, w1, Y, 13, 0, v0, m, 2); };
    G.use(0xb9bcb8, { sty: STY.tcFront, rough: 0.5 }); wall(b, front(b, -1), a, front(a, -1)); wall(a, front(a, 1), b, front(b, 1)); if (a === p) wall(a, front(a, -1), a, front(a, 1)); if (b === q) wall(b, front(b, 1), b, front(b, -1));
    if (near) for (const s of [-1, 1]) { F.use(0xc6c7c2, { sty: STY.smooth, rough: 0.55 }); const v = u => front(u, s), o = s * 0.22; for (const [y0, y1] of [[8.95, 9.35], [12.75, 13]]) F.box(a, y0, Math.min(v(a), v(b)) + Math.min(o, 0), b, y1, Math.max(v(a), v(b)) + Math.max(o, 0), 'b'); F.use(0x4d4f4c, { sty: STY.stone, rough: 0.7 }); F.box(a, 2.4, Math.min(v(a), v(b)) + Math.min(o, 0) * 0.6, b, streetAt((a + b) / 2) + 0.35, Math.max(v(a), v(b)) + Math.max(o, 0) * 0.6, 'b'); }
  }
  // ---- legs: at every wave two that lean out to the skin and an upright one behind them, one upright between two waves unless a roadway runs there
  const seg = near ? 14 : 6, road = u => (u > -1.5 && u < 17.5) || (u > 106.5 && u < 125), leg = (a, b, r0, r1) => { if (!near) return G.tube(...a, ...b, (r0 + r1) / 2 + 0.03, (r0 + r1) / 2 + 0.03, seg); const m = a.map((x, i) => x + (b[i] - x) * 0.45); G.tube(...a, ...m, r0, r1 + 0.1, seg); G.tube(...m, ...b, r1 + 0.1, r1, seg); };
  G.use(LEG, { sty: STY.smooth, rough: 0.55 });
  for (const [i, u] of CRESTS.entries()) for (const s of [-1, 1]) {
    const g = streetAt(u) - 1; if (partOf(u) === k) { const v = front(u, s); leg([u, g, v + s * 1.9], [u, 13, v + s * 1.9], 0.6, 0.56); for (const d of [-6.2, 6.2]) leg([u + d * 0.04, g + 0.6, v + s * 3.3], [clamp(u + d, -207, 207), 12.7, front(u + d, s) + s * 5.9], 0.42, 0.38); }
    const m = (u + (CRESTS[i + 1] ?? 1e9)) / 2; if (m < 300 && !road(m) && partOf(m) === k) leg([m, streetAt(m) - 1, front(m, s) + s * 1.9], [m, 13, front(m, s) + s * 1.9], 0.55, 0.5);
  }
  for (const u of [-3.9, 18.4, 104.4, 127.4]) if (partOf(u) === k) for (const v of [-8.5, 0, 8.5]) leg([u, streetAt(u) - 1, v], [u, 13, v], 0.5, 0.5);
  // ---- behind the skin: the wall that holds the park, its coping, the floor one sees through the bracing
  const D = i => back(L[(i + n) % n][0]);
  for (const i of mine) { const a = i, b = i + 1, da = D(a), db = D(b), o = [L[i][2], 0, L[i][3]], ni = [-o[0], 0, -o[2]], l = wide(i), s = L[i][4];
    G.use(0xa5a49d, { sty: STY.tcEdge, rough: 0.85 }); face(G, pt(a, 17.6, -da), pt(b, 17.6, -db), pt(b, 27.3, -db), pt(a, 27.3, -da), o, [s, 17.6, s + l, 17.6, s + l, 27.3, s, 27.3]); face(G, pt(a, 27.3, -da), pt(b, 27.3, -db), pt(b, 27.3, -db - 0.32), pt(a, 27.3, -da - 0.32), [0, 1, 0]); face(G, pt(a, 26.1, -da - 0.32), pt(b, 26.1, -db - 0.32), pt(b, 27.3, -db - 0.32), pt(a, 27.3, -da - 0.32), ni, [s, 0, s + l, 0, s + l, 1.2, s, 1.2]);
    G.use(0x595c5b, { sty: STY.concrete }); face(G, pt(a, 17.6, -da), pt(b, 17.6, -db), pt(b, 17.6, -0.3), pt(a, 17.6, -0.3), [0, 1, 0]); }
  if (near) {
    F.use(0xc4c8c6, { sty: STY.smooth, rough: 0.5 }); for (const i of mine) if (D(i) > 1.9) { const e = i % 2 ? 1 : -1; F.tube(...pt(i, 24.95, -0.12), ...pt(i + e, 25.7, -D(i + e)), 0.065, 0.065, 5); F.tube(...pt(i, 24.95, -0.12), ...pt(i, 23, -D(i)), 0.065, 0.065, 5); F.tube(...pt(i, 19.75, 0), ...pt(i + e, 23, -D(i + e)), 0.075, 0.075, 5); }
    W.use(0x3c4142); for (const i of mine) { const a = pt(i, 27.3, -D(i) - 0.16), b = pt(i + 1, 27.3, -D(i + 1) - 0.16), v = (p, y) => [p[0], y, p[2]], w = (p, y) => G.place(...v(p, y)); W.seg(...w(a, 27.3), ...w(a, 28.35), 0.025); W.seg(...w(a, 28.35), ...w(b, 28.35), 0.03); for (const y of [27.6, 27.85, 28.1]) W.seg(...w(a, y), ...w(b, y), 0.008); }
  }
  // the doors to the hall at the plaza on the north side: bronze frames under a band with the name
  if (near) for (const u of [83.9, 94.8]) if (partOf(u) === k) { const v = front(u, -1), g = streetAt(u); F.use(0x5b5147, { sty: STY.smooth, rough: 0.45 }); F.box(u - 4.4, 7.95, v - 1.1, u + 4.4, 8.9, v + 0.1); for (let i = 0; i <= 4; i++) F.box(u - 4.4 + i * 2.13, g - 0.5, v - 0.95, u - 4.4 + i * 2.13 + 0.28, 7.95, v + 0.1, 'bt'); F.use(0x4a4436, { sty: STY.smooth, rough: 0.1, ex: 46 }); F.box(u - 4.2, g - 0.5, v - 0.55, u + 4.2, 7.95, v - 0.5, 'btew'); F.use(0xe9e6da, { sty: STY.smooth, rough: 0.5, ex: 60 }); const o = at(u, v - 1.1); F.at(o[0], 0, o[1], TURN + Math.PI); letters(F, 'TRANSIT CENTER', 0, 8.2, 0.06, 0.45, { d: 0.08 }); setup(F); }
  // ---- after dark: white light rises along the skin, lamps shine down from the ceiling
  for (const [i, u] of CRESTS.entries()) if (partOf(u) === k) for (const s of [-1, 1]) { const g = streetAt(u), o = G.place(u, g + 0.4, front(u, s) + s * 7.6), t = G.place(u, 20.5, front(u, s) + s * 8.4); ctx.flood(o, t, { cd: 2600, tone: 4, wide: 0.75 }); if (!road(u + 7)) ctx.glow(G.place(u + 7, 12.3, front(u, s) + s * 3.6), { cd: 260, tone: 0, reach: 13 }); }
  ctx.put('transit center', G); if (near) { ctx.put('transit center, joints', F, { feature: 0.09 }); ctx.put('transit center, knobs', K, { feature: 0.16 }); ctx.wires('transit center, rails', W, { round: true }); }
}
