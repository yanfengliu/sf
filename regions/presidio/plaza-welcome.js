import { letters } from '../../src/world/assets/landmarks/kit.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { STY } from '../../src/world/assets/landmarks/styles.js';
import { C, hypot, pane } from './plaza-kit.js';
import { CENTRE, TURN } from './plaza-lines.js';

// The Welcome Center of 2012 on the visitor plaza of the Golden Gate Bridge. Outline, both roofs and ground: laser scan of 2023;
// front, panels (1.86 m wide, four rows), doors, letters, medallion: worked out of a photograph of the Presidio Trust, whose camera was found from the four corners of the front (notes.md).
// Axes: x along the front to the right (south-east, to the street), z out of the front (south-west, to the cafe).
const H = frame(...CENTRE, TURN), U = 6.2, V = 13.87, LOW = 52.62, TOP = 54.3, ROW = 0.42, FOOT = 46.8, FLOOR = 49.5, BACK = 1.05, SIDE = 0.2, GLASS = 5.96;
const X = U - SIDE, ZG = V - BACK, ZW = V - GLASS;

export default (ctx, near) => {
  const G = ctx.geo(), T = near ? ctx.thin() : null; H(G);
  const red = () => G.use(C.orange, { sty: STY.gpPanel, rough: 0.55, seed: 5 }), black = () => G.use(C.black, { sty: STY.metal, rough: 0.45 });
  // red panels from A to B, left to right as seen from outside; the joints of all sides meet in the same four rows
  const field = (A, B, y0, y1, u = 0) => G.quad(A[0], y0, A[1], B[0], y0, B[1], B[0], y1, B[1], A[0], y1, A[1], u, y0 - LOW + 100 * ROW, u + hypot(B[0] - A[0], B[1] - A[1]), y1 - LOW + 100 * ROW);
  red(); field([-U, V], [U, V], LOW, TOP, 0.31); field([U, V], [U, ZW], LOW, TOP, 0.4); field([U, ZW], [U, -V], FOOT, TOP, 0.4 + GLASS); field([U, -V], [-U, -V], FOOT, TOP, 0.9); field([-U, -V], [-U, ZW], FOOT, TOP, 0.2); field([-U, ZW], [-U, V], LOW, TOP, 0.2 + 2 * V - GLASS);
  field([X - 0.05, ZW], [U, ZW], FOOT, LOW); field([-U, ZW], [-X + 0.05, ZW], FOOT, LOW);
  G.use(C.dark, { sty: STY.metal, rough: 0.7, ao: 0.7 }); for (const P of [[[-U, ZG], [-U, V], [U, V], [U, ZG]], [[X, ZW], [X, ZG], [U, ZG], [U, ZW]], [[-U, ZW], [-U, ZG], [-X, ZG], [-X, ZW]]]) G.cap2(P, LOW, false);
  // roof behind its edge, upper roof along the street side with a band of glass below it
  const out = d => [[-U - d, V + d], [U + d, V + d], [U + d, -V - d], [-U - d, -V - d]]; red(); G.loft(out(0), TOP, out(-0.22), TOP); G.loft(out(-0.22), TOP, out(-0.22), 53.95); G.use(C.grey, { sty: STY.roof, rough: 0.95 }); G.cap2(out(-0.2), 54);
  const R = [0.66, 6.36, -7.9, 10.4], g = 1, r = (d, e = 0) => [[R[0] + d, R[3] - d], [R[1] - d + e, R[3] - d], [R[1] - d + e, R[2] + d], [R[0] + d, R[2] + d]];
  G.use(C.orange, { sty: STY.metal, rough: 0.55 }); G.loft(r(0), 55.2, r(0), 55.66); G.loft(r(0), 55.66, r(0.12), 55.66); G.use(C.grey, { sty: STY.roof, rough: 0.95 }); G.cap2(r(0.1), 55.63); G.use(C.steel, { sty: STY.gpRib, rough: 0.6, ao: 0.8 }); G.cap2(r(0), 55.2, false);
  G.use(C.black, { sty: STY.gpBlack, rough: 0.5 }); { const q = r(g); q.forEach((a, i) => { const b = q[(i + 1) % 4], n = Math.max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 1.55)); G.quad(a[0], 53.9, a[1], b[0], 53.9, b[1], b[0], 55.21, b[1], a[0], 55.21, a[1], 0, 0, n, 1); }); }
  // glass front with its two double doors, glass round both corners
  const sheet = (A, B, y0 = FOOT + 2, y1 = LOW) => pane(G, A, B, y0, y1, 'gpBlack', C.black), HEAD = 51.86;
  for (const [a, b, door] of [[-X, -5.39], [-5.39, -3.93], [-3.93, -1.99, 1], [-1.99, -0.53], [-0.53, 0.93], [0.93, 2.39], [2.39, 4.33, 1], [4.33, 5.6], [5.6, X]]) {
    if (door) { const m = (a + b) / 2; sheet([a, ZG], [b, ZG], HEAD); sheet([a, ZG], [m, ZG], FLOOR - 0.3, HEAD); sheet([m, ZG], [b, ZG], FLOOR - 0.3, HEAD); if (near) for (const s of [-0.09, 0.09]) { T.use(C.steel); T.seg(...H.w(m + s, 50.2, ZG + 0.07), ...H.w(m + s, 51.4, ZG + 0.07), 0.014); } } else sheet([a, ZG], [b, ZG]);
    if (near) { black(); G.box(a - 0.035, FLOOR - 0.3, ZG - 0.02, a + 0.035, LOW, ZG + 0.06, 'btk'); if (door) G.box(a, HEAD - 0.05, ZG, b, HEAD + 0.05, ZG + 0.05, 'klr'); }
  }
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const p = ZG - (ZG - ZW) * i / 3, q = ZG - (ZG - ZW) * (i + 1) / 3; s > 0 ? sheet([X, p], [X, q]) : sheet([-X, q], [-X, p]); }
  if (near) for (const x of [-X, X]) { black(); G.box(x - 0.05, FLOOR - 0.3, ZG - 0.05, x + 0.05, LOW, ZG + 0.05, 'bt'); }
  // tall window to the street, back door
  sheet([U + 0.012, -6.1], [U + 0.012, -7.4], FLOOR - 0.6, 52.5); sheet([U + 0.012, -7.4], [U + 0.012, -8.7], FLOOR - 0.6, 52.5);
  if (near) {
    // posters behind the glass, name on the roof's edge and on the street side, medallion
    [[-1.26, [0xa04a24, 0xb08a2c, 0x2d6b45, 0x9c3a28]], [0.2, [0x1f4c72, 0x2a6088, 0x1f4c72, 0x18405f]], [1.66, [0xb5922e, 0x9c4a26, 0x2f7a4c, 0xb5922e]]].forEach(([x, cs]) => { G.use(0x182238, { sty: STY.smooth, rough: 0.35 }); G.box(x - 0.5, 50.95, ZG - 0.01, x + 0.5, 52.45, ZG + 0.004, 'bk'); cs.forEach((c, i) => { G.use(c, { sty: STY.smooth, rough: 0.35 }); G.quad(x - 0.4, 51.02 + i * 0.35, ZG + 0.007, x + 0.4, 51.02 + i * 0.35, ZG + 0.007, x + 0.4, 51.3 + i * 0.35, ZG + 0.007, x - 0.4, 51.3 + i * 0.35, ZG + 0.007); }); });
    const L = ctx.geo(); H(L); const text = (s, w, x, y, z, h, opt) => { const step = w / (s.length - 1); [...s].forEach((c, i) => c === ' ' || letters(L, c, x + i * step, y, z, h, opt)); };
    L.use(0xe6e4dc, { sty: STY.smooth, rough: 0.5 }); text('WELCOME CENTER', 5.75, -2.88, TOP + 0.05, V - 0.12, 0.39, { t: 0.17, d: 0.12, back: true });
    H(L, U, 0, Math.PI / 2); L.use(0xb9bab6, { sty: STY.metal, rough: 0.4 }); text('WELCOME CENTER', 6.6, -7.3, 52.2, 0.09, 0.4, { t: 0.17, d: 0.07 }); text('INFORMATION AND STORE', 6.6, -7.3, 51.86, 0.09, 0.19, { t: 0.16, d: 0.06 });
    // a slice of the main cable, 0.92 m across, in its ring
    const cx = -3.7, cy = 50.95; for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18, b = a + Math.PI / 36, p = (r, t) => [cx + r * Math.cos(t), cy + r * Math.sin(t)], [ax, ay] = p(0.69, a), [bx, by] = p(0.69, b), [dx, dy] = p(0.64, b), [ex, ey] = p(0.64, a + Math.PI / 18); L.quad(ax, ay, 0.02, bx, by, 0.02, bx, by, 0.2, ax, ay, 0.2); L.quad(dx, dy, 0.02, ex, ey, 0.02, ex, ey, 0.2, dx, dy, 0.2); L.tri(cx, cy, 0.2, ax, ay, 0.2, bx, by, 0.2); L.tri(cx, cy, 0.2, dx, dy, 0.2, ex, ey, 0.2); }
    ctx.put('letters', L, { feature: 0.05 }); ctx.wires('handles', T, { round: true });
  }
  ctx.put('welcome center', G);
  for (const x of [-4.4, -1.4, 1.4, 4.4]) ctx.glow(H.w(x, LOW - 0.05, V - 0.5), { cd: 30, tone: 0, reach: 6 }); // round lamps in the soffit
};
