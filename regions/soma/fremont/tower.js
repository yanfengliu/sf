// 181 Fremont beside the Transit Center: a glass shaft folded along its white braces, a wing that leans in from the north-east and ends below an open terrace, a slanting crown with a spire.
// Every corner, belt, brace and floor is read out of the laser points of 2023 (twelve cuts and the four fronts unrolled, regions/soma/notes.md). Axes: x along Fremont Street to the south-east, z towards the street, y above the sea.
import { STY, win } from '../../../src/world/assets/landmarks/styles.js';

const LOW = 3.853, HIGH = 3.647, glass = { panes: [2, 1], bar: [0.05, 0.05], glass: '#3d6a73', shine: 0.6, frame: '#8a9fa2', blinds: 0.12, tilt: 0.012, rough: 0.05, kind: 'metal', weather: [0.02, 0.02, 0, 0] };
win('fmOffice', { ...glass, cell: [3.04, LOW], open: [0.012, 0.13, 0.988, 0.975], depth: 0.08 });
win('fmHome', { ...glass, lit: -0.28, cell: [1.52, HIGH], open: [0.025, 0.13, 0.975, 0.975], depth: 0.08, panes: [1, 1], glass: '#37646e' });
win('fmCrown', { ...glass, lit: 0, cell: [1.52, HIGH], open: [0.06, 0.1, 0.94, 0.96], depth: 0.3, panes: [1, 1], glass: '#6b8d93', shine: 0.3, blinds: 0 });
win('fmLobby', { ...glass, lit: 0.85, cell: [3.04, 5.5], open: [0.02, 0.02, 0.98, 0.98], depth: 0.12, panes: [2, 2], glass: '#46585a', shine: 0.4, blinds: 0 });

export const O = [2133.3, 1271.4], TURN = -0.773, WHITE = 0xc9d0d1;
export const at = (x, z) => [O[0] + 0.7158 * x - 0.6983 * z, O[1] + 0.6983 * x + 0.7158 * z];
// The corners by height: W and S at Fremont Street, E and N behind; M, K and J are those of the wing, which ends in N at the terrace.
const EDGE = {
  W: [[3, 1.45, 25.6], [84.5, 1.25, 25.6], [149.5, 3.1, 23.6], [157, 3.1, 23.6], [234, 2.75, 23.95]], S: [[3, 39.2, 25.9], [84.5, 37.05, 23.75], [149.5, 37.1, 23.8], [157, 37, 23.7], [219, 35.15, 22.1]],
  E: [[3, 39.3, -4.6], [84.5, 39.35, -4.1], [149.5, 37.2, -4.4], [157, 37.1, -4.2], [229, 34.55, -1.35]], N: [[149.5, 3.2, -4.9], [157, 3.3, -4.6], [219, 5.2, -3.4]],
  M: [[3, 1.7, -16.4], [84.5, 4, -11.4], [149.5, 3.2, -4.9]], K: [[3, 24, -16.4], [84.5, 23.2, -11.2], [149.5, 20.3, -4.7]], J: [[3, 24, -4.6], [84.5, 22.8, -4.15], [149.5, 20.3, -4.7]],
};
const TOP = { W: 234, S: 219, E: 229, N: 219 }, ROOF = 218.1, TERRACE = 149.5;
const P = (k, y) => { const T = EDGE[k]; let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const [a, b] = [T[i], T[i + 1]], q = (y - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * q, y, a[2] + (b[2] - a[2]) * q]; };
// The fronts, left to right as one sees them from outside, and which way the brace runs: 1 falls to the right, -1 rises to the right, 0 has none.
const FRONTS = [['W', 'S', 3, 84.5, 1], ['S', 'E', 3, 84.5, -1], ['M', 'W', 3, 84.5, -1], ['E', 'J', 3, 84.5, 0], ['K', 'M', 3, 84.5, 0], ['J', 'K', 3, 84.5, 0], ['W', 'S', 84.5, 149.5, -1], ['S', 'E', 84.5, 149.5, 1], ['M', 'W', 84.5, 149.5, 1], ['E', 'J', 84.5, 149.5, 0], ['K', 'M', 84.5, 149.5, 0], ['J', 'K', 84.5, 149.5, 0], ['W', 'S', 157, null, 1], ['S', 'E', 157, null, -1], ['E', 'N', 157, null, 1], ['N', 'W', 157, null, -1]];
const RINGS = [[14, 'WSEJKM'], [19, 'WSEJKM'], [84.5, 'WSEJKM'], [149.5, 'WSEN'], [157, 'WSEN']];

// What of a polygon lies above (or below) a height; the fourth number of a corner runs along the front.
const cut = (Q, y, up) => { const R = []; Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length], A = up ? a[1] >= y : a[1] <= y, B = up ? b[1] >= y : b[1] <= y; if (A) R.push(a); if (A !== B) { const q = (y - a[1]) / (b[1] - a[1]); R.push(a.map((v, k) => v + (b[k] - v) * q)); } }); return R; };
const fan = (G, Q, v0, h) => { if (Q.length < 3) return; let n = [0, 0, 0]; Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length]; n = [n[0] + (a[1] - b[1]) * (a[2] + b[2]), n[1] + (a[2] - b[2]) * (a[0] + b[0]), n[2] + (a[0] - b[0]) * (a[1] + b[1])]; }); const l = Math.hypot(...n); if (l < 0.02) return; const I = Q.map(a => G.v(a[0], a[1], a[2], n[0] / l, n[1] / l, n[2] / l, a[3], (a[1] - v0) / h)); for (let i = 1; i + 1 < I.length; i++) G.t(I[0], I[i], I[i + 1]); };

export default function tower(ctx, near) {
  const G = ctx.geo(), F = near ? ctx.geo() : null; for (const g of [G, F]) g?.at(O[0], 0, O[1], TURN);
  const mid = y => { const L = 'WSEN'.split('').map(k => P(k === 'N' && y < TERRACE ? 'M' : k, y)); return [L.reduce((q, p) => q + p[0], 0) / 4, L.reduce((q, p) => q + p[2], 0) / 4]; };
  const bar = (g, a, b, w, d) => { const m = mid(Math.min(a[1], b[1])), x = (a[0] + b[0]) / 2 - m[0], z = (a[2] + b[2]) / 2 - m[1], l = Math.hypot(x, z) || 1; g.beam(...a, ...b, w, d, x / l, 0, z / l); };
  // ---- the glass, folded along the braces
  for (const [l, r, y0, y1, dir] of FRONTS) {
    const a = P(l, y0), b = P(r, y0), c = P(r, y1 ?? TOP[r]), d = P(l, y1 ?? TOP[l]), home = y1 === null, w = Math.hypot(a[0] - b[0], a[2] - b[2]), n = Math.max(1, Math.round(w / (home ? 1.52 : 3.04))); a.push(0); b.push(n); c.push(n); d.push(0);
    const T = dir < 0 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]], L = home ? [[157, 219, 'fmHome', 157, HIGH], [219, 240, 'fmCrown', 157, HIGH]] : y0 < 10 ? [[3, 14.2, 'fmLobby', 3, 5.6], [14.2, 84.5, 'fmOffice', 19 - 2 * LOW, LOW]] : [[84.5, 149.5, 'fmOffice', 84.5, 65 / 17]];
    for (const t of T) for (const [lo, hi, sty, v0, h] of L) { G.use(sty === 'fmCrown' ? 0xb9c6c8 : 0xb4c3c5, { sty: STY[sty], rough: 0.3, seed: y0 + l.charCodeAt(0) }); fan(G, cut(cut(t, lo, true), hi, false), v0, h); }
    // slim white sills at every floor
    if (near) { F.use(0xb3bfc1, { sty: STY.plate, rough: 0.4 }); const h = home ? HIGH : y0 < 10 ? LOW : 65 / 17; for (let y = home ? 157 + h : y0 < 10 ? 19 + h : 84.5 + h; y < (y1 ?? 219) - 0.5; y += h) for (const t of T) { const X = []; t.forEach((p, i) => { const q = t[(i + 1) % 3]; if ((p[1] - y) * (q[1] - y) < 0) { const e = (y - p[1]) / (q[1] - p[1]); X.push(p.map((v, k) => v + (q[k] - v) * e)); } }); if (X.length === 2 && Math.hypot(X[0][0] - X[1][0], X[0][2] - X[1][2]) > 0.3) bar(F, X[0].slice(0, 3), X[1].slice(0, 3), 0.11, 0.3); } }
    if (home) { G.use(0x9fabad, { sty: STY.plate, rough: 0.5 }); const m = mid(219), i = p => [m[0] + (p[0] - m[0]) * 0.982, p[1], m[1] + (p[2] - m[1]) * 0.982, 0], q = [P(r, ROOF - 0.1), P(l, ROOF - 0.1), P(l, TOP[l]), P(r, TOP[r])].map(i); fan(G, q, 0, 1); const o = [d, c].map(p => p.slice(0, 3)), e = [q[3], q[2]]; G.quad(...o[0], ...o[1], ...e[0].slice(0, 3), ...e[1].slice(0, 3)); }
  }
  // ---- the white frame: corners, belts, one brace to a front, a storey of trusses above the lobby, V-shaped struts round the terrace
  G.use(WHITE, { sty: STY.plate, rough: 0.42, seed: 8 });
  for (const [k, w] of [['W', 1.4], ['S', 1.4], ['E', 1.4], ['N', 1.4], ['M', 1.4], ['K', 0.8]]) { const T = EDGE[k]; for (let i = 0; i + 1 < T.length; i++) bar(G, P(k, T[i][0]), P(k, i + 2 === T.length ? TOP[k] ?? T[i + 1][0] : T[i + 1][0]), w, w); }
  for (const [y, R] of RINGS) for (let i = 0; i < R.length; i++) bar(G, P(R[i], y), P(R[(i + 1) % R.length], y), 1, 1.1);
  for (const [l, r, y0, y1, dir] of FRONTS) { if (dir) bar(G, dir > 0 ? P(l, y1 ?? TOP[l] - 1) : P(l, Math.max(y0, 7)), dir > 0 ? P(r, Math.max(y0, 7)) : P(r, y1 ?? TOP[r] - 1), 0.9, 1.25); if (y1 === null) { bar(G, P(l, TOP[l]), P(r, TOP[r]), 0.9, 1); const a = P(l, 157), b = P(r, 157), m = P(l, TERRACE).map((v, i) => (v + P(r, TERRACE)[i]) / 2); bar(G, a, m, 0.7, 0.8); bar(G, b, m, 0.7, 0.8); } }
  for (const [l, r, y0, , dir] of FRONTS) if (y0 === 3 && (dir || l === 'K')) { const a = P(l, 14), b = P(r, 14), w = Math.hypot(a[0] - b[0], a[2] - b[2]), n = 2 * Math.round(w / 9); for (let i = 0; i < n; i++) { const p = (j, y) => { const A = P(l, y), B = P(r, y), q = 0.03 + 0.94 * j / n; return [A[0] + (B[0] - A[0]) * q, y, A[2] + (B[2] - A[2]) * q]; }; bar(G, p(i, i % 2 ? 14 : 19), p(i + 1, i % 2 ? 19 : 14), 0.4, 0.7); } }
  // ---- the terrace: floor, ceiling and the glass set back between them; the top of the wing
  const ring = (y, s) => { const m = mid(y); return 'NWSE'.split('').map(k => P(k, y)).map(p => [m[0] + (p[0] - m[0]) * s, m[1] + (p[2] - m[1]) * s]); }, R = ring(TERRACE, 1), I = ring(TERRACE, 0.8);
  const up = (Q, y, u) => { const A = Q.reduce((s, p, i) => { const q = Q[(i + 1) % Q.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0); return G.cap2(A < 0 ? Q : [...Q].reverse(), y, u); };
  G.use(0x8b8d89, { sty: STY.concrete }); up(R, TERRACE + 0.06, true); G.use(0xb9bfbe, { sty: STY.plate, ex: 14 }); up(ring(157, 1), 156.95, false);
  G.use(0xb4c3c5, { sty: STY.fmLobby, rough: 0.3 }); for (let i = 0; i < 4; i++) { const a = I[i], b = I[(i + 1) % 4], w = Math.hypot(a[0] - b[0], a[1] - b[1]); G.wall(a[0], a[1], b[0], b[1], TERRACE, 157, 0, 0, Math.round(w / 3.04), 1); }
  // ---- roof and machines
  G.use(0x86898a, { sty: STY.roof, rough: 0.9 }); up(ring(ROOF, 1), ROOF, true); G.use(0x9aa2a3, { sty: STY.plate, rough: 0.6 }); for (const [x0, z0, x1, z1, y] of [[10, 9, 21, 18, 229.6], [24, 0.6, 32, 9, 226.6], [22, 12, 32.5, 19.5, 223]]) G.box(x0, ROOF - 0.1, z0, x1, y, z1);
  { const a = P('W', 230), b = P('W', 236); G.use(WHITE, { sty: STY.plate, rough: 0.42 }); G.tube(a[0], 230, a[2], b[0], 238.4, b[2], 0.75, 0.55, 8); G.tube(b[0], 238.4, b[2], b[0], 248.8, b[2], 0.55, 0.09, 8); }
  // ---- the bridge into the park, the doors at the street
  G.use(0xb9bfbe, { sty: STY.plate, rough: 0.5 }); G.box(-4.2, 25.5, 1.4, 1.9, 26.42, 10.6, ''); G.box(-3.4, 29.1, 1.2, 1.9, 29.5, 10.8, ''); G.use(0x9db4b5, { sty: STY.smooth, rough: 0.15 }); for (const z of [1.5, 10.44]) G.box(-4.2, 26.42, z, 1.9, z < 5 ? 29.1 : 27.6, z + 0.05, 'b');
  G.use(0x4b5254, { sty: STY.smooth, rough: 0.4 }); G.box(16.4, 7.5, 25.6, 25.6, 7.75, 28, ''); for (const x of [16.6, 19.4, 22.2, 25]) G.box(x, 3.4, 25.75, x + 0.24, 7.5, 26.05, 'bt'); G.use(0xcfd4d2, { sty: STY.smooth, rough: 0.12, ex: 70 }); G.box(16.8, 3.4, 25.72, 25.1, 7.5, 25.8, 'bt');
  // ---- after dark
  for (const x of [6, 13, 21, 29, 35]) ctx.glow(G.place(x, 11.5, 24.4), { cd: 320, tone: 0, reach: 12 }); for (const [x, z] of [[20, 21], [6, 9], [34, 9], [20, -2]]) ctx.glow(G.place(x, 155.6, z), { cd: 500, tone: 0, reach: 11 });
  { const b = P('W', 236); ctx.beacon(G.place(b[0], 249, b[2]), { cd: 2000, every: 2, size: 0.2 }); for (const k of 'SEN') { const q = P(k, TOP[k]); ctx.beacon(G.place(q[0], TOP[k] + 0.6, q[2])); } }
  ctx.put('181 fremont', G); if (near) ctx.put('181 fremont, sills', F, { feature: 0.11 });
}
