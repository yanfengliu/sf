import { STY, plain, win, shade, arc, arched, pierce, pane, ribbon } from '../../src/world/assets/landmarks/kit.js';
import { plate, oval, bump, ringlet, vine } from './kit.js';
import { GRANITE, PALE, DARK, LIT, quad, mould, casement, reveal } from './palace.js';
import { sculpt, place, melt, cut, limb, egg, body, once } from './sculpt.js';

// Parts of the Asian Art Museum (museum.js). Each is drawn once in a face, 0 on its own axis: x to the right, z out of the wall (0: the field between the pilasters), heights above the sea; the fronts then set it down as often as it is needed.
// e: the writers { G stone, F carving, L lattice, K windows as seen from afar }; far away only G.
export const AT = [276.632, 2360.4445, 0.16511 - Math.PI / 2]; // middle of the front on Larkin Street, turn
export const Y = { foot: 14.2, plinth: 20.73, low: 20.95, belt: 25.55, floor: 26.87, beam: 35.7, attic: 36.82, top: 38.62, eave: 39.66 }, PIL = 0.22, OUT = 0.32;
export const N = 11, H = (Y.belt - Y.low) / N, LEN = 1.05, WALL = { len: 1.3, h: 0.4204, y0: Y.floor, tone: 0.07 }, SHAFT = { len: 60, h: 0.4204, y0: Y.floor, tone: 0.06 };
const weather = [0.08, 0.22, 0.08, 0.1];
plain('mzWall', 'stone', { joint: [WALL.len, WALL.h, 0.012, 0.22], weather }); // upper storey, cut into blocks near by
plain('mzPil', 'stone', { joint: [0, WALL.h, 0.012, 0.22], weather }); // pilasters and jambs: a block to each course
plain('mzLow', 'stone', { joint: [LEN, H, 0.045, 0.42], weather: [0.08, 0.22, 0.05, 0.1] }); // the lower storey with its deep joints, from afar
plain('mzDent', 'stone', { joint: [0.2, 0, 0.08, 0.62], weather: [0.05, 0.1, 0.03, 0.1] }); // dentils from afar
plain('mzCarve', 'concrete', { weather: [0.14, 0.24, 0.12, 0.1] }); // everything carved: like the kit's concrete, but with a more golden light at night (the fourth value)
const glass = (name, panes, bar, frame) => win(name, { cell: [2.7, 5.2], open: [0, 0, 1, 1], depth: 0.02, panes, bar, glass: '#30363a', shine: 0.25, frame, blinds: 0.75, lit: 0.02, tilt: 0.008, rough: 0.12, kind: 'metal', weather: [0.05, 0.05, 0, 0] });
glass('mzGlass', [1, 1], [0, 0], '#3f4644'); glass('mzLatt', [6, 12], [0.19, 0.19], '#a4a7a1'); // the great windows: glass behind the lattice, and the lattice as it looks from afar
const LATTICE = 0xa7aaa3;

// ---- small ornament ----
const RIM = [[-1, 0], [0, -1], [1, 0], [0, 1]];
// Pointed stud: half axes a and b, turned by the angle with cosine c and sine s, raised by d.
export const stud = (G, x, y, z, a, b, d, c = 1, s = 0) => { const o = G.v(x, y, z + d, 0, 0, 1, 0, 0); for (const [p, q] of RIM) { const u = p * a, v = q * b, X = u * c - v * s, Q = u * s + v * c, l = Math.hypot(X, Q) || 1; G.v(x + X, y + Q, z, X / l * 0.8, Q / l * 0.8, 0.6, 0, 0); } G.t(o, o + 1, o + 2); G.t(o, o + 2, o + 3); G.t(o, o + 3, o + 4); G.t(o, o + 4, o + 1); };
export const row = (G, x0, x1, y, z, pitch, a, b, d) => { if (!G) return; const n = Math.max(1, Math.round((x1 - x0) / pitch)), p = (x1 - x0) / n; for (let i = 0; i < n; i++) stud(G, x0 + (i + 0.5) * p, y, z, a, b, d); };
// Flower of n petals round the point C in the plane of T and B, raised by d along M.
const flower = (G, C, T, B, M, r, d, n, dip = 0.6) => { const o = G.v(C[0] + M[0] * d, C[1] + M[1] * d, C[2] + M[2] * d, ...M, 0, 0); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, q = i & 1 ? r * dip : r, c = Math.cos(a), s = Math.sin(a), p = k => C[k] + (T[k] * c + B[k] * s) * q, m = k => M[k] * 0.6 + (T[k] * c + B[k] * s) * 0.8; G.v(p(0), p(1), p(2), m(0), m(1), m(2), 0, 0); } for (let i = 0; i < n * 2; i++) G.t(o, o + 1 + i, o + 1 + (i + 1) % (n * 2)); };
// Bands along a half circle round (0, y): prof [[R, z], …] from outside in.
const ring = (G, y, prof, seg) => { for (let k = 0; k + 1 < prof.length; k++) { const [R0, z0] = prof[k], [R1, z1] = prof[k + 1], A = arc(0, y, R0, R0, 180, 0, seg), B = arc(0, y, R1, R1, 180, 0, seg), w = Math.hypot(R1 - R0, z1 - z0), l = Math.PI * R0 / seg; for (let i = 0; i < seg; i++) G.quad(A[i][0], A[i][1], z0, B[i][0], B[i][1], z1, B[i + 1][0], B[i + 1][1], z1, A[i + 1][0], A[i + 1][1], z0, 0, i * l, w, i * l + l); } };

// ---- the great window between two pilasters ----
const R1 = 2.05, R2 = 1.64, R3 = 1.42, RG = 1.32, SP = 33.1, SI = 29.08, HW = 2.11, X3 = [1, 0, 0], Y3 = [0, 1, 0], Z3 = [0, 0, 1];
export function bay(e, near, { lattice = true } = {}) {
  const { G, F, L } = e, K = e.K ?? G, seed = 0; G.use(GRANITE, { sty: STY.mzWall });
  if (!near) { pierce(G, -HW, HW, Y.floor, Y.beam, 0, [{ x: 0, w: 2.76, sill: SI, spring: SP, rise: 1.38, point: 0, seg: 6, depth: 0.7, back: pane(STY.mzLatt, LATTICE, { seed }) }]); G.use(PALE, { sty: STY.mzCarve }); ring(G, SP, [[R1, 0.12], [R2, 0.12]], 6); for (const s of [-1, 1]) quad(G, Math.min(s * R2, s * 2.1), SI, Math.max(s * R2, s * 2.1), SP, 0.12); quad(G, -2.1, 28.86, 2.1, SI, 0.16); return; }
  // Below the sill: flat panels and a narrow niche between them.
  pierce(G, -HW, HW, Y.floor, 28.84, 0, [{ x: 0, w: 0.5, sill: 27.46, spring: 28.72, rise: 0, depth: 0.13, back: (g, o, z) => quad(g, -0.25, 27.46, 0.25, 28.72, z) }]); arched(G, -HW, HW, SI, () => 35.2, 0, R2, SI, SP, 0, { depth: 0.3, seg: 20 });
  G.use(shade(GRANITE, 0.9), { sty: STY.mzCarve }); quad(G, -HW, 35.2, HW, Y.beam, 0); G.use(GRANITE, { sty: STY.mzCarve }); for (const y of [35.2, 35.63]) G.box(-HW, y, 0, HW, y + 0.045, 0.03, 'klr'); for (const s of [-1, 1]) G.box(Math.min(s * 0.32, s * HW), 27.46, 0, Math.max(s * 0.32, s * HW), 28.72, 0.03, 'k');
  if (F) { F.use(shade(PALE, 1.04), { sty: STY.mzCarve }); const n = 10, p = 4.17 / n; for (let i = 0; i < n; i++) { const x = -2.085 + i * p, h = 0.3, P = [[0.02, 0], [0.02, 1], [0.8, 1], [0.8, 0.3], [0.38, 0.3], [0.38, 0.64]].map(([a, b]) => [x + a * p, 35.29 + b * h]); ribbon(F, P, 0.05, 0.02); } F.use(PALE, { sty: STY.mzCarve }); row(F, -2.1, 2.1, 28.91, 0.05, 0.17, 0.062, 0.04, 0.06); }
  G.use(PALE, { sty: STY.mzCarve }); mould(G, [[-2.1, 0], [2.1, 0]], [[0, 28.8], [0.04, 28.84], [0.05, 28.93], [0.13, 28.96], [0.17, 29.0], [0.17, SI], [-0.9, 29.21]]);
  // Jambs with their imposts, the archivolt, the inner order.
  for (const s of [-1, 1]) { const a = s < 0 ? -2.1 : R2, b = s < 0 ? -R2 : 2.1; G.use(GRANITE, { sty: STY.mzPil }); mould(G, [[a, 0], [a, 0.08], [b, 0.08], [b, 0]], [[0, SI], [0, 32.62]]); G.use(PALE, { sty: STY.mzCarve }); mould(G, s < 0 ? [[a, 0], [a, 0.08], [b, 0.08], [b, -0.3]] : [[a, -0.3], [a, 0.08], [b, 0.08], [b, 0]], [[0, 32.6], [0.03, 32.63], [0.03, 32.86], [0.06, 32.9], [0.11, 33.0], [0.14, 33.02], [0.14, SP], [0, SP]]); if (F) { F.use(PALE, { sty: STY.mzCarve }); row(F, a, b, 32.955, 0.16, 0.115, 0.045, 0.045, 0.05); stud(F, (a + b) / 2, 32.745, 0.11, 0.09, 0.075, 0.03); } }
  G.use(PALE, { sty: STY.mzCarve }); ring(G, SP, [[R1, 0], [R1, 0.2], [1.985, 0.2], [1.89, 0.14], [1.87, 0.11], [R2, 0.11], [R2, 0]], 20); if (F) for (let i = 0; i < 44; i++) { const a = (i + 0.5) / 44 * Math.PI, c = Math.cos(a), s = Math.sin(a); stud(F, 1.935 * c, SP + 1.935 * s, 0.165, 0.055, 0.045, 0.045, -s, c); }
  G.use(shade(GRANITE, 0.97), { sty: STY.mzPil }); reveal(G, 0, SP, 29.13, [[R2, -0.3], [R3, -0.3]], 20); G.quad(-R3, 29.13, -0.3, -1.36, 29.18, -0.8, -1.36, SP, -0.8, -R3, SP, -0.3, 0, 29.13, 0.5, SP); G.quad(1.36, 29.18, -0.8, R3, 29.13, -0.3, R3, SP, -0.3, 1.36, SP, -0.8, 0, 29.13, 0.5, SP);
  // Coffers with a rose in each under the arch.
  G.use(PALE, { sty: STY.mzCarve }); ring(G, SP, [[R3, -0.3], [R3, -0.36]], 20); ring(G, SP, [[1.47, -0.76], [1.4, -0.76], [1.36, -0.8]], 20); G.use(shade(PALE, 0.72), { sty: STY.mzCarve }); ring(G, SP, [[1.47, -0.36], [1.47, -0.76]], 18); G.use(PALE, { sty: STY.mzCarve });
  for (let i = 0; i < 10; i++) { const t = i / 9 * Math.PI, d = 0.024, q = (a, R) => [R * Math.cos(a), SP + R * Math.sin(a)], a = q(t + d, R3), b = q(t - d, R3), c = q(t + d, 1.47), f = q(t - d, 1.47); G.quad(...a, -0.36, ...a, -0.76, ...b, -0.76, ...b, -0.36); G.quad(...c, -0.36, ...c, -0.76, ...a, -0.76, ...a, -0.36); G.quad(...b, -0.36, ...b, -0.76, ...f, -0.76, ...f, -0.36); }
  if (F) for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9 * Math.PI, c = Math.cos(t), s = Math.sin(t); flower(F, [1.465 * c, SP + 1.465 * s, -0.56], [s, -c, 0], Z3, [-c, -s, 0], 0.16, 0.03, 6, 0.84); flower(F, [1.44 * c, SP + 1.44 * s, -0.56], [s, -c, 0], Z3, [-c, -s, 0], 0.07, 0.04, 4, 0.8); }
  // Glass and lattice.
  const o = { x: 0, w: 2 * RG, sill: 29.19, spring: SP, rise: RG, point: 0, seg: 20 }; G.use(LATTICE, { sty: STY.metal, rough: 0.7 }); reveal(G, 0, SP, 29.18, [[1.36, -0.8], [RG, -0.8], [RG, -0.9]], 20); pane(STY.mzGlass, DARK, { seed })(G, o, -0.9);
  if (!lattice) return; pane(STY.mzLatt, LATTICE, { seed })(K, o, -0.82); if (L) stars(L);
}
// The lattice: upright and level bars, and slanting ones that meet in stars.
function stars(G) {
  const z1 = -0.8, z0 = -0.88, p = RG / 3, x = i => -RG + p * i, y = j => 29.55 + p * j, inside = (a, b, k = 0) => b >= 29.19 - k && (b <= SP ? Math.abs(a) <= RG + 1e-6 : a * a + (b - SP) ** 2 <= RG * RG + 1e-6), at = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; G.use(LATTICE, { sty: STY.metal, rough: 0.7 });
  const bar = (A, B, w) => { let [a, b] = [A, B]; if (!inside(...a) && !inside(...b)) return; for (const s of [0, 1]) { const [i, o] = s ? [a, b] : [b, a]; if (inside(...o)) continue; let l = 0, h = 1; for (let k = 0; k < 9; k++) { const m = (l + h) / 2; inside(...at(i, o, m)) ? l = m : h = m; } if (s) b = at(i, o, l); else a = at(i, o, l); } const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.06) return; const m = -(b[1] - a[1]) / l * w / 2, n = (b[0] - a[0]) / l * w / 2, q = (u, v, r, U, V, R) => G.quad(u[0] + r * m, u[1] + r * n, z0, v[0] + r * m, v[1] + r * n, z0, v[0] + R * m, v[1] + R * n, z1, u[0] + R * m, u[1] + R * n, z1); G.quad(a[0] - m, a[1] - n, z1, b[0] - m, b[1] - n, z1, b[0] + m, b[1] + n, z1, a[0] + m, a[1] + n, z1); q(a, b, -1, 0, 0, -1); q(b, a, 1, 0, 0, 1); };
  for (let i = 1; i < 6; i++) bar([x(i), 29.19], [x(i), SP + Math.sqrt(RG * RG - x(i) ** 2)], 0.055); for (let j = 0; j < 11; j++) { const h = y(j), w = h <= SP ? RG : Math.sqrt(RG * RG - (h - SP) ** 2); bar([-w, h], [w, h], 0.055); }
  for (let j = -1; j < 11; j++) for (let i = 0; i < 6; i++) (i + j) & 1 ? bar([x(i + 1), y(j)], [x(i), y(j + 1)], 0.045) : bar([x(i), y(j)], [x(i + 1), y(j + 1)], 0.045);
  for (let j = 0; j < 11; j++) for (let i = 0; i < 7; i++) if (!((i + j) & 1) && inside(x(i) * 1.02, y(j) + 0.02)) flower(G, [x(i), y(j), z1], X3, Y3, Z3, 0.08, 0.025, 4);
}

// ---- pilasters, attic ----
export function pilaster({ G, F }, near, w = 1.08) {
  const h = w / 2, P = [[-h, 0], [-h, PIL], [h, PIL], [h, 0]]; G.use(GRANITE, { sty: STY.mzPil }); mould(G, P, [[0, near ? 27.36 : 27.3], [0, near ? 35.36 : 35.4]]); G.use(PALE, { sty: STY.mzCarve }); if (!near) { mould(G, P, [[0.12, Y.floor], [0, 27.3]]); mould(G, P, [[0, 35.4], [0.12, Y.beam]]); return; }
  mould(G, P, [[0.12, Y.floor], [0.12, 27.02], [0.085, 27.05], [0.115, 27.12], [0.085, 27.19], [0.03, 27.22], [0.055, 27.29], [0.02, 27.35], [0, 27.36]]); mould(G, P, [[0, 35.36], [0.03, 35.38], [0.03, 35.42], [0.01, 35.44], [0.05, 35.52], [0.11, 35.6], [0.13, 35.62], [0.13, Y.beam]]); if (F) { F.use(PALE, { sty: STY.mzCarve }); row(F, -h, h, 35.55, PIL + 0.07, 0.155, 0.06, 0.05, 0.05); }
}
// Carved block of the attic above a pilaster; z 0.1 is the wall beside it.
export function panel({ G, F }, near) {
  G.use(GRANITE, { sty: STY.mzCarve }); const P = [[-0.48, 0.1], [-0.48, 0.2], [0.48, 0.2], [0.48, 0.1]]; if (!near) { mould(G, P, [[0, Y.attic], [0.08, Y.top]]); return; } mould(G, P, [[0, Y.attic], [0, 38.36], [0.03, 38.38], [0.1, 38.5], [0.12, 38.53], [0.12, Y.top]]); if (!F) return;
  F.use(shade(GRANITE, 0.9), { sty: STY.mzCarve }); quad(F, -0.37, 36.95, 0.37, 38.3, 0.206); F.use(shade(GRANITE, 1.01), { sty: STY.mzCarve }); for (const s of [-1, 1]) { vine(F, s * 0.19, 37.86, 0.21, 0.17, s, { t: 0.05, d: 0.035, turns: 1.15, n: 8, leaves: 1 }); vine(F, s * 0.2, 37.33, 0.21, 0.13, -s, { t: 0.045, d: 0.03, turns: 1.1, n: 7, leaves: 1 }); }
  plate(F, [[-0.16, 36.98], [0.16, 36.98], [0.05, 37.1], [0.12, 37.3], [0.07, 37.62], [0, 37.7], [-0.07, 37.62], [-0.12, 37.3], [-0.05, 37.1]], 0.206, 0.05, 0.03); for (const a of [-0.7, 0, 0.7]) stud(F, Math.sin(a) * 0.12, 38.1 + Math.cos(a) * 0.09, 0.206, 0.045, 0.11, 0.05, Math.cos(a), -Math.sin(a));
}
// Palmette of the cresting, its foot at the height y, k times its size. near: true a shell of seven lobes, false a plain fan, null (the whole building from afar) a tooth.
const shell = t => 0.2 + 0.13 * Math.max(0, Math.cos(t)) ** 2;
export function palm(G, x, y, k = 1, near = true) {
  const c = y + 0.17 * k, p = (a, r = 1) => { const t = a * Math.PI / 180, q = r * shell(t) * k; return [x + Math.sin(t) * q, c + Math.cos(t) * q]; };
  if (near === null) { const a = [x - 0.25 * k, y], b = [x + 0.25 * k, y], e = [x, y + 0.56 * k]; G.tri(...a, 0.05, ...b, 0.05, ...e, 0.05); G.tri(...a, -0.05, ...e, -0.05, ...b, -0.05); return; }
  if (!near) { const P = [-120, -60, 0, 60, 120].map(a => p(a)); for (const s of [1, -1]) for (let i = 1; i < 4; i++) { const [a, b, e] = s > 0 ? [P[0], P[i + 1], P[i]] : [P[0], P[i], P[i + 1]]; G.tri(...a, s * 0.05, ...b, s * 0.05, ...e, s * 0.05); } return; }
  const B = [x, y + 0.03 * k], f = 0.065 * k, m = 0.08 * k; for (let a = -105; a < 106; a += 35) { const V = p(a - 17.5, 0.86), W = p(a + 17.5, 0.86), T = p(a, 1.03), M = p(a, 0.62); G.tri(...B, f, ...W, 0, ...M, m); G.tri(...W, 0, ...T, 0, ...M, m); G.tri(...T, 0, ...V, 0, ...M, m); G.tri(...V, 0, ...B, f, ...M, m); G.tri(...B, -f, ...V, 0, ...T, 0); G.tri(...B, -f, ...T, 0, ...W, 0); }
}
// Scroll in relief, wound inwards from its foot; s 1: against the clock.
export const curl = (G, x, y, z, r, d, s = 1, n = 6, t = 1.15) => { const P = Array.from({ length: n + 1 }, (_, i) => { const a = (i / n * t - 0.3) * 2 * Math.PI, R = r * (0.8 - 0.55 * i / n), w = r * (0.2 - 0.08 * i / n), c = Math.cos(a) * s, e = Math.sin(a); return [R + w, R, R - w].map((q, k) => [x + c * q, y + e * q, k === 1 ? z + d : z]); }); for (let i = 0; i < n; i++) for (const k of [0, 1]) { const q = [P[i][k], P[i + 1][k], P[i + 1][k + 1], P[i][k + 1]]; if (s < 0) q.reverse(); G.quad(...q[0], ...q[1], ...q[2], ...q[3]); } };
export const knob = (G, x, y, r) => G.lathe(x, 0, [[r * 0.62, y - r * 0.8], [r, y], [r * 0.66, y + r * 0.75], [0, y + r]], 6, { smooth: true });

// ---- columns of the loggia ----
export function column(G, F, near, x, z) {
  const c = GRANITE; if (!near) { G.use(c, { sty: STY.mzPil }); G.lathe(x, z, [[0.6, Y.floor], [0.5, 27.4], [0.43, 35.15]], 7, { smooth: true }); G.use(PALE, { sty: STY.mzCarve }); G.box(x - 0.62, 35.15, z - 0.55, x + 0.62, Y.beam, z + 0.55, 'tk'); return; }
  G.use(PALE, { sty: STY.mzCarve }); G.box(x - 0.6, Y.floor, z - 0.6, x + 0.6, 27.03, z + 0.6); G.lathe(x, z, [[0.6, 27.03], [0.62, 27.09], [0.6, 27.15], [0.53, 27.17], [0.51, 27.22], [0.55, 27.25], [0.565, 27.3], [0.545, 27.35], [0.52, 27.37], [0.505, 27.42]], 20, { smooth: true });
  G.use(c, { sty: STY.plDrum }); G.lathe(x, z, [[0.505, 27.42], [0.503, 29], [0.49, 31], [0.465, 33.2], [0.43, 34.98]], 20, { smooth: true }); G.use(PALE, { sty: STY.mzCarve }); G.lathe(x, z, [[0.43, 34.98], [0.46, 35.0], [0.465, 35.04], [0.43, 35.07], [0.43, 35.14], [0.49, 35.24], [0.55, 35.33], [0.56, 35.4], [0.4, 35.5]], 20, { smooth: true });
  const o = [G.ox, G.oz, G.c, G.s], P = []; for (const [a, b] of [[-1, -1], [-1, 1], [1, 1], [1, -1]]) { const q = [[0.63 * a, 0.5 * b], [0.5 * a, 0.63 * b]]; P.push(...(a * b > 0 ? q.reverse() : q)); P.push(a === b ? (a < 0 ? [-0.47, 0] : [0.47, 0]) : (a < 0 ? [0, 0.47] : [0, -0.47])); }
  mould(G, P.map(([a, b]) => [x + a, z + b]), [[-0.14, 35.48], [-0.05, 35.52], [-0.01, 35.58], [0, 35.61], [0, Y.beam]], { closed: true });
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const r = k * Math.PI / 2, t = r - s * 0.44, lx = s * 0.43, lz = 0.33, wx = x + lx * Math.cos(r) + lz * Math.sin(r), wz = z - lx * Math.sin(r) + lz * Math.cos(r); for (const g of [G, F]) if (g) { g.ox = o[0] + wx * o[2] + wz * o[3]; g.oz = o[1] - wx * o[3] + wz * o[2]; const R = Math.atan2(o[3], o[2]) + t; g.c = Math.cos(R); g.s = Math.sin(R); }
    G.use(PALE, { sty: STY.mzCarve }); plate(G, oval(0, 35.31, 0.2, 0.2, 12), 0, 0.17, 0.02); if (F) { F.use(shade(PALE, 1.04), { sty: STY.mzCarve }); ribbon(F, Array.from({ length: 19 }, (_, i) => { const a = Math.PI / 2 - s * i * 0.72, q = 0.185 * (1 - i / 21); return [q * Math.cos(a), 35.31 + q * Math.sin(a)]; }), 0.03, 0.2, 0.03); stud(F, 0, 35.31, 0.17, 0.035, 0.035, 0.05); } }
  for (const g of [G, F]) if (g) { g.ox = o[0]; g.oz = o[1]; g.c = o[2]; g.s = o[3]; } if (F) { F.use(PALE, { sty: STY.mzCarve }); row(F, x - 0.21, x + 0.21, 35.35, z + 0.53, 0.14, 0.055, 0.07, 0.06); }
}

// ---- lower storey: windows, doors, lamps; z 0 is the face of its wall ----
const frame = (G, x, y0, z1 = 0.06) => { G.use(PALE, { sty: STY.mzCarve }); G.box(x - 1.02, y0, -0.04, x + 1.02, 24.36, z1, 'fkb'); };
export function lowWindow(G, near, x, seed) {
  if (!near) { G.use(PALE, { sty: STY.mzCarve }); quad(G, x - 1.02, 21.42, x + 1.02, 24.36, 0.1); casement(G, false, x, 1.5, 21.62, 24.14, 0.2, { sty: STY.plTall, seed }); return; }
  frame(G, x, 21.42); pierce(G, x - 1.02, x + 1.02, 21.42, 24.36, 0.06, [{ x, w: 1.5, sill: 21.62, spring: 24.14, rise: 0, depth: 0.42 }]); G.box(x - 1.08, 21.3, -0.04, x + 1.08, 21.46, 0.15, 'k'); for (const [a, b, c, d] of [[-0.86, 21.62, -0.75, 24.14], [0.75, 21.62, 0.86, 24.14], [-0.86, 24.14, 0.86, 24.25]]) G.box(x + a, b, 0.06, x + c, d, 0.095, 'kb'); casement(G, true, x, 1.5, 21.62, 24.14, -0.36, { leaves: 2, sty: STY.plTall, seed, t: 0.11, d: 0.08 });
}
// Plain door in the same frame. kind: 0 bronze, 1 glass, 2 louvres over a painted door.
export function lowDoor(G, near, x, ground, kind) {
  const top = kind === 0 ? 23.2 : 24.14, fill = z => { if (kind === 1) return casement(G, near, x, 1.5, ground, top, z, { leaves: 2, bars: near ? [22.3] : [], col: 0x2f3532, sty: STY.plDoor, seed: LIT, t: 0.09 }); G.use(kind ? 0x8d8573 : 0x574f43, { sty: STY.metal, rough: 0.55 }); quad(G, x - 0.75, ground, x + 0.75, kind ? 22.4 : top, z); if (kind) { G.use(0x8d8a80, { sty: STY.louvre }); quad(G, x - 0.75, 22.4, x + 0.75, top, z); } if (near) { G.use(0x2b2a27, { sty: STY.metal }); G.box(x - 0.012, ground, z, x + 0.012, kind ? 22.4 : top, z + 0.02, 'kbt'); } };
  G.use(PALE, { sty: STY.mzCarve }); if (!near) { quad(G, x - 1.02, ground - 1.2, x + 1.02, 24.36, 0.1); fill(0.2); return; }
  for (const s of [-1, 1]) G.box(Math.min(x + s * 0.75, x + s * 1.02), Y.foot + 3, -0.42, Math.max(x + s * 0.75, x + s * 1.02), 24.36, 0.06, 'kb'); G.box(x - 0.75, top, -0.42, x + 0.75, 24.36, 0.06, 'klr'); G.use(shade(GRANITE, 0.86), { sty: STY.mzCarve }); G.quad(x - 0.75, ground, 0.62, x + 0.75, ground, 0.62, x + 0.75, ground, -0.42, x - 0.75, ground, -0.42); G.wall(x - 0.75, 0.62, x + 0.75, 0.62, Y.foot + 3, ground); fill(-0.36);
}
// One of the great doors: stone frame, carved frieze, slab on top. wood: with coffered leaves instead of glass.
export function portal(G, F, near, x, { ground = 19.74, wood = false } = {}) {
  G.use(PALE, { sty: STY.mzCarve }); const w = 1.08, top = 24.26, zd = -0.55;
  if (!near) { G.box(x - 1.5, Y.foot, -0.1, x + 1.5, 25.1, 0.16, 'kbt'); G.box(x - 2, 25.12, -0.1, x + 2, 25.47, 0.55, 'k'); if (wood) { G.use(0x5a3527, { sty: STY.metal, rough: 0.6 }); quad(G, x - w, ground, x + w, top, 0.28); } else casement(G, false, x, 2 * w, ground, top, 0.28, { col: DARK, sty: STY.plDoor, seed: LIT }); return; }
  const o = (p, q, y0, y1, z0, z1, skip) => G.box(Math.min(x + p, x + q), y0, z0, Math.max(x + p, x + q), y1, z1, skip); for (const s of [-1, 1]) { o(s * w, s * 1.3, Y.foot + 3, top, -0.62, 0.15, 'kb'); o(s * 1.3, s * 1.5, Y.foot + 3, 24.72, -0.1, 0.21, 'kb'); } o(-1.3, 1.3, top, 24.48, -0.62, 0.15, 'klrt'); o(-1.3, 1.3, 24.48, 24.72, -0.1, 0.21, 'klr');
  o(-1.6, 1.6, 24.72, 25.08, -0.05, 0.16, 'kb'); mould(G, [[x - 1.6, -0.05], [x - 1.6, 0.16], [x + 1.6, 0.16], [x + 1.6, -0.05]], [[0, 25.06], [0.05, 25.09], [0.08, 25.15], [0.14, 25.18], [0.3, 25.2], [0.32, 25.3], [0.38, 25.36], [0.42, 25.45], [0, 25.5]]);
  if (F) {
    F.use(shade(PALE, 0.68), { sty: STY.mzCarve }); quad(F, x - 1.57, 24.75, x + 1.57, 25.05, 0.166); F.use(shade(PALE, 0.9), { sty: STY.mzCarve }); for (let i = -4; i < 5; i++) { const u = x + i * 0.35; for (const a of [-1.15, -0.6, 0, 0.6, 1.15]) stud(F, u + Math.sin(a) * 0.075, 24.86 + Math.cos(a) * 0.09, 0.166, 0.024, 0.075, 0.03, Math.cos(a), -Math.sin(a)); stud(F, u, 24.79, 0.166, 0.06, 0.03, 0.03); if (i < 4) { stud(F, u + 0.175, 24.93, 0.166, 0.03, 0.08, 0.035); for (const s of [-1, 1]) curl(F, u + 0.175 + s * 0.055, 24.82, 0.166, 0.055, 0.025, -s, 5, 0.9); } }
    F.use(PALE, { sty: STY.mzCarve }); row(F, x - 1.72, x + 1.72, 25.13, 0.23, 0.1, 0.036, 0.035, 0.05); for (let i = 0; i < 24; i++) F.box(x - 1.76 + i * 0.1502, 25.21, 0.4, x - 1.67 + i * 0.1502, 25.285, 0.5, 'kt'); plate(F, oval(x, 24.42, 0.21, 0.29, 14), 0.2, 0.13, 0.05, { dome: 0.04 }); F.use(shade(PALE, 0.94), { sty: STY.mzCarve }); for (const s of [-1, 1]) for (let y = 19.9; y < 24.66; y += 0.075) stud(F, x + s * 1.455, y, 0.208, 0.05, 0.027, 0.018, 0.72, 0.69); row(F, x - 1.42, x + 1.42, 24.682, 0.21, 0.085, 0.034, 0.03, 0.03);
  }
  G.use(shade(GRANITE, 0.86), { sty: STY.mzCarve }); G.quad(x - w, ground, 0.4, x + w, ground, 0.4, x + w, ground, zd, x - w, ground, zd); G.wall(x - 1.1, 0.4, x + 1.1, 0.4, Y.foot + 3, ground);
  if (wood) { const c = 0x5a3527; G.use(shade(c, 0.7), { sty: STY.metal, rough: 0.6 }); quad(G, x - w, ground, x + w, top, zd); G.use(c, { sty: STY.metal, rough: 0.55 }); for (let i = 0; i < 5; i++) { const u = x - w + i * w / 2; G.box(Math.max(x - w, u - 0.07), ground, zd, Math.min(x + w, u + 0.07), top, zd + 0.07, 'kbt'); } for (let j = 0; j < 8; j++) { const y = ground + j * (top - ground - 0.14) / 7; G.box(x - w, y, zd, x + w, y + 0.14, zd + 0.065, 'klr'); } return; }
  const c = 0x2a2622; casement(G, true, x, 2 * w, ground, top, zd, { leaves: 1, col: c, sty: STY.plDoor, seed: LIT, t: 0.12, d: 0.12 }); G.use(c, { sty: STY.metal, rough: 0.5 }); G.box(x - 0.07, ground, zd, x + 0.07, 22.75, zd + 0.1, 'kbt'); for (const s of [-1, 1]) G.box(x + s * 0.55 - 0.45, ground, zd, x + s * 0.55 + 0.45, ground + 0.42, zd + 0.07, 'kbt');
  ribbon(G, [[x - 1.0, 22.72], [x - 0.55, 22.76], [x - 0.24, 22.9], [x, 23.08], [x + 0.24, 22.9], [x + 0.55, 22.76], [x + 1.0, 22.72]], 0.13, zd + 0.11, 0.1); G.use(0xb98342, { sty: STY.smooth, rough: 0.3, ex: 235 }); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, s = i === 6 ? 0 : 1; bump(G, x + s * 0.24 * Math.cos(a), 23.62 + s * 0.13 * Math.sin(a), zd + 0.015, 0.045, 0.06, 0.02, { n: 5, m: 1 }); }
}
// Lamp on its post, foot at y: dark iron on a stepped foot, a dish gilded below, an urn of glass.
export function lamp(G, near, x, z, y) {
  const s = near ? 12 : 4, turn = (P, n = s) => G.lathe(x, z, P.map(([r, h]) => [r, y + h]), n, { smooth: near }), iron = () => G.use(0x20262c, { sty: STY.metal, rough: 0.45 }), glow = () => G.use(0xf3e6cc, { sty: STY.smooth, rough: 0.3, ex: 235 }); iron();
  if (!near) { turn([[0.26, 0], [0.1, 0.66], [0.065, 2.62], [0.25, 2.8], [0, 2.88]]); glow(); turn([[0.09, 2.88], [0.145, 3.22], [0, 3.55]]); return; }
  G.box(x - 0.29, y - 0.3, z - 0.29, x + 0.29, y + 0.1, z + 0.29); turn([[0.27, 0.1], [0.28, 0.16], [0.21, 0.23], [0.18, 0.42], [0.24, 0.52], [0.23, 0.58], [0.14, 0.63], [0.12, 0.84], [0.16, 0.88], [0.15, 0.93], [0.1, 0.97], [0.085, 1.24], [0.1, 1.27], [0.08, 1.31], [0.064, 2.52], [0.085, 2.56], [0.07, 2.61]]);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) G.box(x + a * 0.2 - 0.05, y + 0.1, z + b * 0.2 - 0.05, x + a * 0.2 + 0.05, y + 0.3, z + b * 0.2 + 0.05); G.use(0x7d6438, { sty: STY.metal, rough: 0.4 }); turn([[0.07, 2.61], [0.12, 2.67], [0.235, 2.74]]); iron(); turn([[0.235, 2.74], [0.262, 2.77], [0.25, 2.81], [0.12, 2.82], [0.07, 2.85], [0.1, 2.89]]);
  glow(); turn([[0.085, 2.89], [0.1, 2.98], [0.135, 3.14], [0.148, 3.24], [0.12, 3.29], [0.128, 3.32], [0.1, 3.42], [0.035, 3.46]], 10); iron(); turn([[0.04, 3.46], [0.03, 3.5], [0.034, 3.53], [0, 3.6]], 6);
}

// ---- guardian lion, striding to the left with a paw on a ball, its head turned to the visitor: 2.2 m long, 1.3 m high to the mane ----
const curls = (f, h, n) => (x, y, z) => f(x, y, z) - h * Math.sin(x * n + 1.3 * Math.sin(y * n * 0.7)) * Math.sin(y * n + 0.8) * Math.sin(z * n + 0.5);
const beast = cell => {
  const leg = (dx, z) => [[limb([0.52 + dx, 0.62, z], [0.44 + dx, 0.38, z * 1.15], 0.18, 0.11), 0.1], [limb([0.44 + dx, 0.38, z * 1.15], [0.6 + dx, 0.25, z * 1.15], 0.1, 0.075), 0.05], [limb([0.6 + dx, 0.25, z * 1.15], [0.55 + dx, 0.07, z * 1.15], 0.075, 0.07), 0.04], [egg([0.47 + dx, 0.06, z * 1.15], [0.15, 0.07, 0.1]), 0.04], [limb([0.63 + dx, 0.27, z * 1.15], [0.72 + dx, 0.36, z * 1.15], 0.05, 0.015), 0.04]];
  const B = body([egg([0.14, 0.68, 0], [0.56, 0.2, 0.2])], [egg([-0.3, 0.72, 0], [0.28, 0.31, 0.25]), 0.12], [egg([0.52, 0.7, 0], [0.26, 0.26, 0.24]), 0.12], ...leg(0, 0.14), ...leg(-0.24, -0.14), // trunk, breast, haunch, hind legs
    [limb([-0.36, 0.6, -0.15], [-0.36, 0.32, -0.16], 0.13, 0.09), 0.08], [limb([-0.36, 0.32, -0.16], [-0.42, 0.08, -0.16], 0.085, 0.075), 0.05], [egg([-0.49, 0.06, -0.16], [0.15, 0.07, 0.1]), 0.04]);
  const mane = curls(body([egg([-0.44, 1.0, 0], [0.29, 0.31, 0.28])], [egg([-0.4, 0.76, 0.05], [0.26, 0.28, 0.26]), 0.1], [egg([-0.16, 0.9, 0], [0.18, 0.15, 0.2]), 0.08]), 0.034, 25);
  const skull = body([egg([-0.52, 1.05, 0.17], [0.22, 0.2, 0.2])], [egg([-0.55, 0.96, 0.33], [0.17, 0.105, 0.13]), 0.05], [egg([-0.54, 0.85, 0.3], [0.14, 0.05, 0.13]), 0.03], [egg([-0.56, 1.04, 0.44], [0.065, 0.05, 0.05]), 0.03], [egg([-0.65, 1.12, 0.33], [0.085, 0.05, 0.06]), 0.02], [egg([-0.45, 1.12, 0.33], [0.085, 0.05, 0.06]), 0.02],
    [limb([-0.68, 1.16, 0.14], [-0.9, 1.08, 0.2], 0.06, 0.03), 0.04], [limb([-0.36, 1.16, 0.14], [-0.16, 1.1, 0.2], 0.06, 0.03), 0.04]), mouth = egg([-0.55, 0.9, 0.43], [0.135, 0.032, 0.14]), head = (x, y, z) => cut(skull(x, y, z), mouth(x, y, z), 0.02);
  const tail = curls(body([limb([0.7, 0.82, 0], [0.8, 0.98, 0], 0.1, 0.14)], [egg([0.92, 1.0, 0], [0.17, 0.16, 0.13]), 0.05], [egg([0.98, 1.16, 0.02], [0.14, 0.13, 0.12]), 0.05], [egg([0.8, 1.14, 0], [0.12, 0.12, 0.11]), 0.05]), 0.028, 27), flame = body([limb([1.0, 1.2, 0.03], [1.22, 1.24, 0.04], 0.08, 0.06), 0.03], [limb([1.22, 1.24, 0.04], [1.46, 1.08, 0.04], 0.06, 0.015), 0.05], [limb([0.94, 1.26, -0.03], [1.12, 1.36, -0.04], 0.07, 0.05), 0.03], [limb([1.12, 1.36, -0.04], [1.36, 1.26, -0.04], 0.05, 0.015), 0.05]);
  const f = (x, y, z) => { let d = B(x, y, z); if (x < 0.3) d = melt(melt(d, mane(x, y, z), 0.03), head(x, y, z), 0.02); if (x > 0.35) d = melt(melt(d, tail(x, y, z), 0.04), flame(x, y, z), 0.03); return d; }; return sculpt(f, [-1.02, -0.06, -0.46, 1.56, 1.5, 0.6], cell); };
// Its near foreleg by itself: the paw on a ball, or down in a stride.
const paw = (cell, playing) => { const f = body(...(playing ? [[limb([-0.32, 0.64, 0.15], [-0.42, 0.45, 0.2], 0.13, 0.095)], [limb([-0.42, 0.45, 0.2], [-0.64, 0.45, 0.17], 0.09, 0.075), 0.05], [egg([-0.71, 0.45, 0.17], [0.13, 0.07, 0.1]), 0.04], [limb([-0.4, 0.44, 0.22], [-0.3, 0.36, 0.24], 0.05, 0.015), 0.04], [curls(egg([-0.71, 0.2, 0.17], [0.2, 0.2, 0.2]), 0.02, 34)]]
  : [[limb([-0.34, 0.64, 0.15], [-0.5, 0.36, 0.19], 0.13, 0.09)], [limb([-0.5, 0.36, 0.19], [-0.6, 0.08, 0.19], 0.085, 0.075), 0.05], [egg([-0.68, 0.06, 0.19], [0.15, 0.07, 0.1]), 0.04], [limb([-0.5, 0.38, 0.21], [-0.4, 0.44, 0.24], 0.05, 0.015), 0.04]])); return sculpt(f, [-0.98, -0.06, -0.08, -0.12, 0.84, 0.46], cell); };
const fine = once(() => beast(0.056)), rough = once(() => beast(0.27)), PAWS = [false, true].map(p => once(() => paw(0.05, p)));
export function lion(G, near, x, z, y, s) { // on its stone; s 1: looking left
  G.use(0x9a9892, { sty: STY.mzCarve }); const P = (a, b) => [[x - a, z - b], [x - a, z + b], [x + a, z + b], [x + a, z - b]]; mould(G, P(1.18, 0.62), near ? [[0.35, 17.6], [0.35, y + 0.02], [0.2, y + 0.06], [0.08, y + 0.16], [0, y + 0.32], [0, y + 1.1], [0.05, y + 1.13], [0.05, y + 1.18], [0.1, y + 1.2], [0.1, y + 1.3], [-0.2, y + 1.33]] : [[0.3, 17.6], [0, y + 0.3], [0.08, y + 1.3], [-0.2, y + 1.33]], { closed: true });
  G.use(0x2b2724, { sty: STY.metal, rough: 0.7 }); G.box(x - 1.24, y + 1.3, z - 0.6, x + 1.24, y + 1.86, z + 0.6); if (near) mould(G, Array.from({ length: 16 }, (_, i) => { const a = -(i + 0.5) / 16 * Math.PI * 2, c = Math.cos(a), e = Math.sin(a); return [x + Math.sign(c) * Math.abs(c) ** 0.35 * 2, z + Math.sign(e) * Math.abs(e) ** 0.35 * 1.08]; }), [[0, 17.6], [0, y - 0.03], [-0.04, y + 0.02], [-0.7, y + 0.02]], { closed: true });
  for (const M of near ? [fine(), PAWS[s > 0 ? 1 : 0]()] : [rough()]) place(G, M, { x: x - s * 0.18, y: y + 1.86, z: z - 0.04, k: 0.94, flip: s < 0, col: 0x5a6b60, sty: STY.mzCarve, rough: 0.72, dark: 0.16 });
}
export { ring, flower, ringlet };
