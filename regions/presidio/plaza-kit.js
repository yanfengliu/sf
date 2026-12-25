import { STY, plain, win } from '../../src/world/assets/landmarks/styles.js';

// Tools and surfaces that the small houses of the bridge's visitor plaza share. G is a Geo writer; T thin members.
export const { cos, sin, atan2, hypot, max, min, round, PI } = Math, rad = PI / 180;
export const C = { red: 0x843a33, dark: 0x57251f, beige: 0xb89b80, tan: 0xa58d70, roof: 0x98907f, soffit: 0x6a3029, black: 0x1c1d1d, steel: 0x9b9d9a, slab: 0x8a857b, orange: 0xb2563f, grey: 0x8f908c };
win('gpPane', { cell: [1, 1], open: [0.03, 0.02, 0.97, 0.98], depth: 0.05, panes: [1, 1], glass: '#565d5e', shine: 0.3, frame: '#7d352d', blinds: 0, lit: 0, tilt: 0.01, rough: 0.06, kind: 'metal', weather: [0.03, 0.03, 0, 0] });
win('gpThree', { cell: [1, 1], open: [0.03, 0.02, 0.97, 0.98], depth: 0.05, panes: [1, 3], bar: [0.03, 0.03], glass: '#565d5e', shine: 0.3, frame: '#7d352d', blinds: 0, lit: 0, tilt: 0.02, rough: 0.06, kind: 'metal', weather: [0.03, 0.03, 0, 0] });
win('gpBlack', { cell: [1, 1], open: [0.022, 0.012, 0.978, 0.988], depth: 0.05, panes: [1, 1], glass: '#2b3131', shine: 0.3, frame: '#1c1d1d', blinds: 0, lit: 0, tilt: 0.008, rough: 0.05, kind: 'metal', weather: [0.03, 0.03, 0, 0] });
plain('gpPanel', 'metal', { joint: [1.86, 0.42, 0.014, 0.3], weather: [0.05, 0.07, 0.03, 0] });
plain('gpBronze', 'metal', { weather: [0.22, 0.3, 0.1, 0] });
plain('gpRib', 'ribbed', { joint: [0.2, 0, 0.05, 0.3], weather: [0.05, 0.05, 0.03, 0] });

// One pane as one cell of a window style: from A to B (left to right as seen from outside), y0 to y1.
export const pane = (G, A, B, y0, y1, sty = 'gpPane', col = C.red) => { G.use(col, { sty: STY[sty], rough: 0.5 }); G.quad(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y1, A[1], 0, 0, 1, 1); };
// Rectangle with round corners: r = radius at the corners [front right, front left, back left, back right] (front is +z), d: wider by so much all round; m pieces a corner.
export function rounded(x0, x1, z0, z1, r, d = 0, m = 6) {
  const P = [], put = (cx, cz, q, a) => { const k = q > 0.02 ? m : 0; for (let i = 0; i <= k; i++) { const t = (a + (k ? 90 * i / k : 45)) * rad, R = k ? q + d : (q + d) * Math.SQRT2; P.push([cx + R * sin(t), cz + R * cos(t)]); } };
  put(x0 + r[1], z1 - r[1], r[1], -90); put(x1 - r[0], z1 - r[0], r[0], 0); put(x1 - r[3], z0 + r[3], r[3], 90); put(x0 + r[2], z0 + r[2], r[2], 180); return P;
}
// Convex shape [[z, y], …] (against the clock as seen from +x) drawn out from x0 to x1.
export function plate(G, P, x0, x1) {
  const n = P.length, face = (x, Q) => { for (let i = 1; i + 1 < n; i++) G.tri(x, Q[0][1], Q[0][0], x, Q[i][1], Q[i][0], x, Q[i + 1][1], Q[i + 1][0]); }; face(x1, P); face(x0, P.slice().reverse());
  P.forEach(([z, y], i) => { const [w, v] = P[(i + 1) % n]; G.quad(x0, y, z, x0, v, w, x1, v, w, x1, y, z); });
}
// Edge of a canopy as this plaza's old houses have it: two red bands with a dark hollow between them. out(d): the outline, d metres wider.
export function edge(G, out, y0, y1, near) {
  const h = y1 - y0, a = y0 + h * 0.3, b = y0 + h * 0.72; G.use(C.red, { sty: STY.metal, rough: 0.55 });
  if (!near) { G.loft(out(0), y0, out(0), a); G.use(C.dark, { sty: STY.metal }); G.loft(out(0), a, out(0), b); G.use(C.red, { sty: STY.metal, rough: 0.55 }); G.loft(out(0), b, out(0), y1); G.loft(out(0), y1, out(-0.1), y1); return; }
  G.loft(out(0), y0, out(0.02), y0 + 0.03); G.loft(out(0.02), y0 + 0.03, out(0.02), a - 0.03); G.loft(out(0.02), a - 0.03, out(0), a); G.loft(out(0), a, out(-0.13), a); G.loft(out(-0.13), b, out(0.03), b); G.loft(out(0.03), b, out(0.05), b + 0.03); G.loft(out(0.05), b + 0.03, out(0.05), y1 - 0.03); G.loft(out(0.05), y1 - 0.03, out(0.02), y1); G.loft(out(0.02), y1, out(-0.1), y1); G.loft(out(-0.1), y1, out(-0.1), y1 - 0.06);
  G.use(C.dark, { sty: STY.metal }); G.loft(out(-0.13), a, out(-0.13), b);
}
// Railing along the places Q ([x, y, z] in the world, y on the floor): rail h above it, a lower one, posts at every place, bars about s apart.
export function railing(T, Q, h = 1.1, s = 0.15, col = C.red) {
  T.use(col); for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[i + 1]; T.seg(a[0], a[1] - 0.05, a[2], a[0], a[1] + h, a[2], 0.02); if (!b) break; T.seg(a[0], a[1] + h, a[2], b[0], b[1] + h, b[2], 0.022); if (!s) continue; T.seg(a[0], a[1] + 0.12, a[2], b[0], b[1] + 0.12, b[2], 0.014); const n = max(1, round(hypot(b[0] - a[0], b[2] - a[2]) / s)); for (let k = 1; k < n; k++) { const t = k / n, p = a.map((v, j) => v + (b[j] - v) * t); T.seg(p[0], p[1] + 0.12, p[2], p[0], p[1] + h, p[2], 0.008); } }
}
