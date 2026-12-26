import { hex, shade } from '../../src/world/assets/landmarks/mesh.js';
import { noise } from '../../src/world/assets/landmarks/kit.js';
import { STY, plain } from '../../src/world/assets/landmarks/styles.js';

// What the two windmills of the park share: sails that twist along their stocks, the wheel at the tail that turned the cap into the wind, the gallery with its struts.
// Points are written in the frame of the mill (stand() in japan.js): y above the sea, z to the front, where the sails are, x to the right as seen from the front.
const { hypot, cos, sin, PI } = Math;
plain('wmShingle', 'stone', { joint: [0.17, 0.165, 0.012, 0.3], weather: [0.3, 0.16, 0.2, 0] });    // split cedar from further away
plain('wmSplit', 'concrete', { weather: [0.1, 0.14, 0.3, 0] });                                     // one shingle
plain('wmSlate', 'stone', { joint: [0.2, 0.17, 0.008, 0.26], weather: [0.13, 0.1, 0.08, 0] });      // sawn shingles in even courses
plain('wmPlank', 'concrete', { joint: [0.24, 0, 0.01, 0.42], weather: [0.24, 0.26, 0.24, 0] });     // grey planks, joints across u
plain('wmBeam', 'concrete', { weather: [0.18, 0.22, 0.26, 0] });
plain('wmCast', 'concrete', { joint: [0, 0.2, 0.016, 0.2], weather: [0.12, 0.42, 0.24, 0] });       // rough concrete with the marks of its boards
plain('wmPour', 'concrete', { weather: [0.16, 0.34, 0.42, 0] });                                      // concrete poured in layers, its pebbles showing
plain('wmCopper', 'metal', { joint: [0.57, 0.57, 0.016, 0.34], weather: [0.12, 0.16, 0.08, 0] });   // sheets laid as diamonds
plain('wmRoof', 'ribbed', { joint: [0.5, 0, 0.04, 0.24], weather: [0.14, 0.2, 0.08, 0] });              // sheets of copper with standing seams
plain('wmPaint', 'concrete', { weather: [0.07, 0.12, 0.05, 0] });
plain('wmIron', 'metal', { weather: [0.16, 0.2, 0.2, 0] });
export { STY };

export const mix = (a, b, t) => { const f = s => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return f(16) | f(8) | f(0); };
export const go = (p, ...T) => { const q = [p[0], p[1], p[2]]; for (let i = 0; i < T.length; i += 2) for (let k = 0; k < 3; k++) q[k] += T[i] * T[i + 1][k]; return q; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], quad = (G, a, b, c, d, u0 = 0, v0 = 0, u1 = 1, v1 = 1) => G.quad(...a, ...b, ...c, ...d, u0, v0, u1, v1);

// A body through rings of four or more points, each ring counter-clockwise as seen from the far end; flat faces, u round the ring, v along the body. caps: 1 at the start, 2 at the end.
export function body(G, R, { caps = 3 } = {}) {
  const n = R[0].length; let v = 0; for (let i = 0; i + 1 < R.length; i++) { const l = hypot(R[i + 1][0][0] - R[i][0][0], R[i + 1][0][1] - R[i][0][1], R[i + 1][0][2] - R[i][0][2]); let u = 0; for (let j = 0; j < n; j++) { const k = (j + 1) % n, a = R[i][j], b = R[i][k], w = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); quad(G, a, b, R[i + 1][k], R[i + 1][j], u, v, u + w, v + l); u += w; } v += l; }
  if (n === 4) { const a = R[0], b = R.at(-1); if (caps & 1) quad(G, a[3], a[2], a[1], a[0]); if (caps & 2) quad(G, ...b); } return G;
}
// Shingles laid one by one in courses from y0 to y1, each with its own width, colour and a slight tilt; a dark wall has to stand behind them.
// at(f, y, out): a point of the wall, f from 0 to 1 along the course; span(y): the length of a course; facing(f, y): where the wall looks. cols: the two ends of the usual colours, then a rare light one and a rare dark one.
export function shingles(G, { y0, y1, step, wide: [a, b], at, span, facing, cols, seed = 1, thick = 0.018, rough = 0.94, loose = 1, under = 48 }) { // under: into how many pieces the shaded lower edge of a course is cut
  let q = seed * 7919 + 13; const R = () => { q = q * 48271 % 2147483647; return q / 2147483647; }, rows = Math.round((y1 - y0) / step), h = (y1 - y0) / rows; G.use(cols[0], { sty: STY.wmSplit, rough });
  for (let j = 0; j < rows; j++) { const y = y0 + j * h, L = span(y), W = []; let sum = 0; while (sum < L) { const w = a + (b - a) * R(); W.push(w); sum += w; } let f = 0; for (const w of W) { const g = 0.0028 / L, f0 = f + g, f1 = f + w / sum - g; f += w / sum; if (f1 <= f0) continue;
    const drop = 0.014 * R() * loose, out = thick * (0.8 + 0.5 * R()), v = R(), col = v > 0.965 ? cols[2] : v < 0.05 ? cols[3] : mix(cols[0], cols[1], R()), m = (f0 + f1) / 2, n = facing(m, y), t = (R() - 0.5) * 0.12 * loose, k = (R() - 0.35) * 0.12 * loose, N = unit([n[0] - n[2] * t, n[1] + k, n[2] + n[0] * t]), lit = hex(col, 1), dim = hex(shade(col, 0.82), 0.72), o = G.n, top = y + h * 1.1;
    const A = at(f0, y - drop, out), B = at(f1, y - drop, out), C = at(f1, top, 0.003), D = at(f0, top, 0.003); G.C = lit; G.v(...A, ...N, f0 * L, y); G.v(...B, ...N, f1 * L, y); G.C = dim; G.v(...C, ...N, f1 * L, top); G.v(...D, ...N, f0 * L, top); G.t(o, o + 1, o + 2); G.t(o, o + 2, o + 3);
  }
    const n = under, o = G.n; G.C = hex(shade(cols[1], 0.42), 0.5); for (let i = 0; i <= n; i++) { G.v(...at(i / n, y - 0.004, -0.004), 0, -1, 0, i, 0); G.v(...at(i / n, y - 0.004, thick * 1.02), 0, -1, 0, i, 0.02); } for (let i = 0; i < n; i++) { const a = o + 2 * i; G.t(a, a + 2, a + 3); G.t(a, a + 3, a + 1); } } return G;
}
// A wall of rough concrete with stains: at(f, y) → point, facing(f) → where it looks. Lighter where it was mended, streaks running down.
export function cast(G, { y0, y1, nu, nv, us, vs, holes = [], at, facing, span, col, seed = 1, pour = 0 }) { // us, vs: the lines of the net, if they shall not lie evenly; holes [[f0, f1, y0, y1], …] between such lines stay open; pour: height of the layers it was poured in, their seams washed pale here and there
  const layer = (p, y, s) => { const t = y / pour + 0.16 * (noise(p[0] * 0.7, s, p[2] * 0.7) - 0.5), n = Math.floor(t + 0.5), d = Math.abs(t - n), e = noise(p[0] * 0.9 + n * 7.3, n * 3.1, p[2] * 0.9); return 0.34 * (noise(n * 5.7, s * 0.31, Math.floor(t) * 2.3) - 0.5) + (d < 0.14 ? (e > 0.58 ? 1.5 * (e - 0.58) + 0.12 : -0.3) : 0); };
  us ??= Array.from({ length: nu + 1 }, (_, i) => i / nu); vs ??= Array.from({ length: nv + 1 }, (_, j) => y0 + (y1 - y0) * j / nv); nu = us.length - 1; nv = vs.length - 1;
  G.use(col, { sty: pour ? STY.wmPour : STY.wmCast, rough: 0.96 }); const o = G.n, W = nu + 1; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const f = us[i], y = vs[j], p = at(f, y), k = 1 + 0.55 * (noise(p[0] * 0.55 + seed, y * 0.6, p[2] * 0.55) - 0.5) + 0.4 * (noise(p[0] * 1.9, y * 0.22 + seed, p[2] * 1.9) - 0.5) + 0.12 * (y - y0) / (y1 - y0) + (pour ? layer(p, y, seed) : 0); G.C = hex(shade(col, k), 1); G.v(...p, ...facing(f, y), f * span, y); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * W + i, b = a + W, f = (us[i] + us[i + 1]) / 2, y = (vs[j] + vs[j + 1]) / 2; if (holes.some(h => f > h[0] && f < h[1] && y > h[2] && y < h[3])) continue; G.t(a, a + 1, b + 1); G.t(a, b + 1, b); } return G;
}
// A square timber from p to q, w across and h along `up`.
export const timber = (G, p, q, w, h = w, up = [0, 1, 0]) => G.beam(...p, ...q, w, h, ...up, true);

// One sail. H: its root on the shaft; e along it, s square to it on the side of the lattice, n to the front. The planes of board and lattice lean by twist [distance, degrees, distance, degrees]: the edge of the lattice lies nearer to the tower.
// o: { length, stock: [wide, wide at the tip, deep, deep at the tip], board: { from, to, w, thick }, lattice: { from, w, n, out }, laths: [share of the width …], thick: half a bar }. Returns the place of a point: (along, across, to the front).
export function sail(G, wire, H, e, s, n, o, near, col) {
  const hand = dot(cross(n, s), e) > 0, [r0, a0, r1, a1] = o.twist, lean = r => (a0 + (a1 - a0) * (r - r0) / (r1 - r0)) * PI / 180, L = o.length;
  const P = (r, q, d = 0, t = lean(r)) => go(H, r, e, q * cos(t) + d * sin(t), s, d * cos(t) - q * sin(t), n), ring = (r, q0, q1, d0, d1, t) => { const R = [P(r, q1, d1, t), P(r, q1, d0, t), P(r, q0, d0, t), P(r, q0, d1, t)]; return hand ? R : R.reverse(); };
  const [w0, w1, d0, d1] = o.stock, wide = r => w0 + (w1 - w0) * r / L, deep = r => d0 + (d1 - d0) * r / L; G.use(col.stock, { sty: STY.wmBeam, rough: 0.9 }); body(G, [0, L].map(r => ring(r, -wide(r) / 2, wide(r) / 2, -deep(r) / 2, deep(r) / 2, 0)));
  const b = o.board, k = near ? 6 : 3, to = b.to ?? L; G.use(col.board, { sty: STY.wmPlank, rough: 0.9 }); body(G, Array.from({ length: k + 1 }, (_, i) => { const r = b.from + (to - b.from) * i / k; return ring(r, -wide(r) / 2 - b.w, -wide(r) / 2 + 0.05, deep(r) / 2 - b.thick - 0.02, deep(r) / 2 + 0.012, lean(r) * (b.lean ?? 1)); }));
  if (b.open) { G.use(col.board, { sty: STY.wmPaint, rough: 0.85 }); const e = r => ring(r, -wide(r) / 2 - b.w, -wide(r) / 2 - b.w + 0.1, deep(r) / 2 - b.thick - 0.02, deep(r) / 2 + 0.012, lean(r) * (b.lean ?? 1)); body(G, [e(to), e(L)]); body(G, [ring(L - 0.06, -wide(L) / 2 - b.w, wide(L) / 2, -deep(L) / 2, deep(L) / 2 + 0.02, 0), ring(L + 0.02, -wide(L) / 2 - b.w, wide(L) / 2, -deep(L) / 2, deep(L) / 2 + 0.02, 0)]); }
  // wedges that stiffen the board, on the front of the stock; the furled cloth, wound round stock and board
  if (near && o.ribs) { G.use(col.rib ?? col.stock, { sty: STY.wmPaint, rough: 0.8 }); for (let r = o.ribs.from; r < o.ribs.to; r += o.ribs.step) { const a = -wide(r) / 2 - b.w * 0.96, c = wide(r) * 0.42, d = deep(r) / 2, f = [[a, d + 0.012], [c, d + 0.004], [c - 0.06, d + o.ribs.high]], A = f.map(([q, e]) => P(r - 0.02, q, e, lean(r) * (b.lean ?? 1) * (q < 0 ? 1 : 0))), B = f.map(([q, e]) => P(r + 0.02, q, e, lean(r) * (b.lean ?? 1) * (q < 0 ? 1 : 0))); if (!hand) { A.reverse(); B.reverse(); } G.tri(...A[0], ...A[1], ...A[2]); G.tri(...B[2], ...B[1], ...B[0]); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; quad(G, A[j], A[i], B[i], B[j]); } } }
  if (o.cloth) { const { from: f0, to: f1, turns, r: q0 } = o.cloth, m = near ? 40 : 9, at = i => { const t = i / m, r = f0 + (f1 - f0) * t, a = turns * 2 * PI * t + (o.cloth.start ?? 0), w = wide(r) / 2; return P(r, Math.max(-1, Math.min(1, 1.25 * cos(a))) * (w + 0.05) - (cos(a) < 0 ? b.w * 0.5 : 0), Math.max(-1, Math.min(1, 1.25 * sin(a))) * (deep(r) / 2 + 0.07), 0); }; G.use(col.cloth, { sty: STY.wmBeam, rough: 0.95 }); for (let i = 0; i < m; i++) { const t = i / m, k = q0 * (1 - 0.6 * t); G.tube(...at(i), ...at(i + 1), k, k * 0.98, near ? 6 : 4); } }
  const { from, w, n: count, out } = o.lattice, step = (L - 0.12 - from) / (count - 1); for (let i = 0; i < count; i++) { const r = from + step * i, q = w * (i < (o.lattice.short ?? 0) ? 0.45 + 0.2 * i : 1) + out; wire(P(r, -wide(r) / 2 - b.w * 0.94, deep(r) / 2 - b.thick - 0.05, lean(r) * (b.lean ?? 1)), P(r, q), o.thick, col.bar); }
  const m = near ? 5 : 2, first = from + step * (o.lattice.short ?? 0); for (const f of o.laths) wire.path(Array.from({ length: m + 1 }, (_, i) => { const a = f > 0.7 ? first : from, r = a + (L - 0.04 - a) * i / m; return P(r, w * f, o.thick * 1.8); }), o.thick, col.lath ?? col.bar);
  return P;
}

// The wheel at the tail. C: its middle; f: the direction in its plane that points to the front; its axle lies across. o: { r, blades, rings: [share of r …], spokes, wide, tilt, inner }. stick: draws a bar between two points.
export function wheel(G, stick, C, f, o, col) {
  const up = [0, 1, 0], x = cross(up, f), at = (a, r, d = 0) => go(C, r * cos(a), f, r * sin(a), up, d, x), K = o.spokes ?? 8, turn = o.turn ?? 0;
  G.use(col.blade, { sty: STY.wmBeam, rough: 0.9 }); for (let i = 0; i < o.blades; i++) { const a = turn + (i + 0.5) / o.blades * 2 * PI, t = o.tilt, c = go([0, 0, 0], -sin(a) * cos(t), f, cos(a) * cos(t), up, sin(t), x), w0 = o.wide * 0.17, w1 = o.wide / 2, p = at(a, o.r * o.inner), q = at(a, o.r), A = go(p, -w0, c), B = go(p, w0, c), D = go(q, w1, c), E = go(q, -w1, c); quad(G, A, B, D, E); quad(G, B, A, E, D); }
  for (const [k, w] of o.rings) for (let i = 0; i < K; i++) for (const d of [-w * 0.9, w * 0.9]) stick(at(turn + i / K * 2 * PI, o.r * k, d), at(turn + (i + 1) / K * 2 * PI, o.r * k, d), w, col.ring); for (let i = 0; i < K; i++) stick(at(turn + i / K * 2 * PI, 0.1), at(turn + i / K * 2 * PI, o.r * o.rings.at(-1)[0]), 0.09, col.ring);
  return at;
}

// A flat round or cornered floor: P its outline counter-clockwise from above, planks on top, a band round its edge, its shaded underside.
export function floor(G, P, y0, y1, { top, edge, under, inside }) {
  G.use(top, { sty: STY.wmPlank, rough: 0.92 }); let b = G.n; for (const [x, z] of P) G.v(x, y1, z, 0, 1, 0, x, z); for (const [x, z] of inside) G.v(x, y1, z, 0, 1, 0, x, z); const n = P.length, T = (a, c, d) => G.t(b + a, b + c, b + d); for (let i = 0; i < n; i++) { const j = (i + 1) % n; T(i, j, n + j); T(i, n + j, n + i); }
  G.use(edge, { sty: STY.wmBeam, rough: 0.85 }); G.prism(P, y0, y1, { cap: false });
  G.use(under, { sty: STY.wmPlank, rough: 0.95, ao: 0.5 }); b = G.n; for (const [x, z] of [...P, ...inside]) G.v(x, y0 + 0.2, z, 0, -1, 0, x, z); for (let i = 0; i < n; i++) { const j = (i + 1) % n; T(j, i, n + i); T(j, n + i, n + j); } G.use(edge, { sty: STY.wmBeam, rough: 0.9, ao: 0.6 }); G.prism([...P].reverse().map(([x, z]) => [x * 0.992, z * 0.992]), y0, y0 + 0.2, { cap: false });
  return G;
}
