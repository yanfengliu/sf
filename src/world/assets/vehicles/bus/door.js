// Door leaves (each a mesh of its own, standing at the origin: outer face at x = 0, z = 0 where the two leaves meet) and the frames they shut in.
import { Buf, sub, and, poly, rect, outline, flatFill, dress, drawn, label, face, box, tube, sweep, range, mixd, lift } from './mesh.js';
import { L } from './look.js';
import { DOOR, Y, HALF, pillar } from './plan.js';
import { mask, ofZ } from './mask.js';
import { bolt } from './front.js';
import { wall } from './shell.js';

// A flat chart (z, y) at a place across; s: the way it faces along x. Sheet and glass swim a little.
export const plane = (x, s = 1, k = 0.004, q = 0) => { const H = new Float64Array(6); return { frame: () => [0, 0, 1, 0, 1, 0], at(z, y) { const a = k * Math.sin(y * 5.3 + z * 3 + q), b = k * Math.sin(z * 7.1 + y * 2.7 - q); H[0] = x; H[1] = y; H[2] = z; H[3] = s; H[4] = a; H[5] = b; return H; } }; };
const RIM = 8, SLOT = 7, EDGE = 1;
function leaf(D, l, kind, lod, cell, bare, slim) {
  const b = new Buf(lod ? 256 : 1536, lod ? 768 : 6144); b.slim = slim; const s = l.side, T = DOOR.thick, [y0, y1] = D.y, [p0, p1] = D.pane, far = y => mixd(l.far[0], l.far[1], (y - y0) / (y1 - y0)), pan = y => mixd(l.g1[0], l.g1[1], (y - p0) / (p1 - p0)), turn = C => s > 0 ? C : C.map(([d, ...r]) => [-d, ...r]).reverse(), F = plane(0), N = 0.0015;
  const body = turn([[l.seal, y0, 0.004], [far(y0), y0, 0.012], [far(y1), y1, kind === 'front' && s > 0 ? 0.045 : 0.010], [l.seal, y1, 0.004]]), hole = turn([[l.g0, p0, 0.006], [pan(p0), p0, 0.006], [pan(p1), p1, 0.006], [l.g0, p1, 0.006]]), loop = (C, d, n, f) => outline(C, d, n).map(p => [p[0], p[1], f]);
  if (lod === 2) { const flat = (C, m, h) => { b.use(m); flatFill(b, plane(h), [turn(C.map(p => [p[0], p[1], 0]))], 9, 9); }; flat([[l.seal, y0], [far(y0), y0], [far(Y.red), Y.red], [l.seal, Y.red]], L.red, 0); flat([[l.seal, Y.red], [far(Y.red), Y.red], [far(y1), y1], [l.seal, y1]], L.silver, 0); flat([[l.g0, p0], [pan(p0), p0], [pan(p1), p1], [l.g0, p1]], kind === 'front' ? L.farW : L.farSide, 0.004); flat([[0.001, y0 - 0.02], [l.seal, y0 - 0.02], [l.seal, y1], [0.001, y1]], L.trim, 0); return b; }
  if (lod) { const n = 1, O = loop(body, 0, n, 0), I = loop(hole, 0, n, 0); for (const [a, c, m] of [[-1, Y.red, L.red], [Y.red, 9, L.silver]]) { b.use(m); flatFill(b, F, and(sub([O], I), poly(rect(-2, 2, a, c))), 9, 9); } b.use(lod === 1 ? L.glass : L.farSide); flatFill(b, plane(-0.009), [I], 9, 9); b.use(L.trim); const q = [[0.001, y0 - 0.02], [l.seal, y0 - 0.02], [l.seal, y1], [0.001, y1]]; flatFill(b, F, [turn(q.map(p => [...p, 0]))], 9, 9);
    if (lod === 1) { b.use(L.dark); flatFill(b, plane(-T / 2), [turn([[0.001, 0.360, 0], [far(y0), 0.360, 0], [far(y0), y0 + 0.002, 0], [0.001, y0 + 0.002, 0]])], 9, 9); b.use(L.black); flatFill(b, plane(-T, -1), sub([O], I), 9, 9); flatFill(b, plane(-T, -1), [turn(q.map(p => [...p, 0]))], 9, 9); bar(b, l, kind, 3); } return b; }
  // outer face with its slots for the guide rollers, edges, black bead round the pane
  const ys = kind === 'front' ? [[0.437, 0.487]] : [[0.436, 0.486], [2.266, 2.314]], long = kind === 'front' ? 0.255 : 0.378, cuts = ys.map(([a, c]) => loop(turn([[far(a) - long, a, 0.004], [far(a) - 0.004, a, 0.004], [far(c) - 0.004, c, 0.004], [far(c) - long, c, 0.004]]), 0, 1, SLOT)), O = loop(body, 0, 2, EDGE), I = loop(hole, 0, 2, RIM), style = { [EDGE]: [[0.0015, -N, 0.6, 0.8, -1], [0.0018, -T, 1, 0.05, L.black]], [RIM]: [[0.0014, -0.0016, 0.6, 0.8, -1], [0.0024, -0.0046, 0.2, 1, L.seal], [0.0085, -0.0052, 0, 1, L.seal], [0.0095, -0.0095, 0.95, 0.3, L.seal]], [SLOT]: [[0.0012, -0.0150, 0.9, 0.3, L.dark]] };
  for (const [a, c, m] of [[-1, Y.red, L.red], [Y.red, 9, L.silver]]) { b.use(m); dress(b, flatFill(b, F, and(sub([O], I, ...cuts), poly(rect(-2, 2, a, c))), 0.6, 0.55), style); }
  for (const c of cuts) { b.use(L.dark); flatFill(b, plane(-0.0145), [c.map(p => [p[0], p[1], 0])], 9, 9); const m = c.reduce((q, p) => [q[0] + p[0] / c.length, q[1] + p[1] / c.length], [0, 0]); b.use(kind === 'front' ? L.steel : L.hub); box(b, -0.010, m[1], m[0] + s * 0.01, 0.007, 0.012, 0.055); }
  b.use(kind === 'front' ? L.clear : L.glass); flatFill(b, plane(-0.0090, 1, 0.007, s * 2 + D.m), [loop(hole, -0.009, 1, 0)], 0.5, 0.55);
  // black seal: hollow rubber with a nose, a groove along it
  const sec = [[0.001, -0.032], [0.001, -0.005], [0.006, 0.0012], [0.026, 0.0020], [0.028, -0.0008], [0.031, -0.0008], [0.033, 0.0020], [l.seal - 0.002, 0.0014], [l.seal, -0.002]]; upstand(b, sec, s, [y0 - 0.026, y1 + 0.006], L.trim); { b.use(L.trim); const q = turn([[0.001, y0 - 0.026, 0], [l.seal, y0 - 0.026, 0], [l.seal, y1 + 0.006, 0], [0.001, y1 + 0.006, 0]]); flatFill(b, plane(-0.032, -1), [q], 9, 9); }
  // inner face, black; brush along the lower edge
  b.use(L.black); dress(b, flatFill(b, plane(-T, -1, 0), sub([loop(body, 0.001, 2, 0)], loop(hole, -0.002, 1, RIM)), 9, 9), { [RIM]: [[0.0005, -0.026, 1, 0.1, L.black]] }); b.use(L.dark); box(b, -T / 2, (y0 + 0.361) / 2, s * (l.seal + far(y0)) / 2, 0.012, y0 - 0.359, far(y0) - l.seal - 0.03);
  bar(b, l, kind, 6); if (kind === 'rear') icons(b, l, s); notices(b, s, kind, cell, bare); return b;
}
// Strip of a cross section [[d, x], …] standing upright.
function upstand(b, sec, s, Yy, m) { b.use(m); for (let k = 0; k < sec.length - 1; k++) { const [a, c] = [sec[k], sec[k + 1]], nx = c[0] - a[0], nz = -(c[1] - a[1]), l = Math.hypot(nx, nz) || 1, id = [[a, Yy[0]], [c, Yy[0]], [c, Yy[1]], [a, Yy[1]]].map(([p, y]) => b.v(p[1], y, s * p[0], nx / l, 0, s * nz / l)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); } }
// Yellow grab bars on the inside: flat and slanting in front, bowed tubes behind.
function bar(b, l, kind, n) {
  const s = l.side, x = -DOOR.thick - 0.050; b.use(L.yellow); if (kind === 'front') { const top = l.g1[1] + 0.022, P = [[0.100, 0.815], [top, 0.815 + (top - 0.100) * 1.62]]; sweep(b, [[-0.006, -0.017], [0.006, -0.017], [0.006, 0.017], [-0.006, 0.017]], P.map(([d, y]) => [x, y, s * d]), [0, 0.52, -s * 0.85]); if (n < 5) return; b.use(L.black); for (const [d, y] of P) { const u = d < 0.2 ? 0.022 : -0.022; box(b, x + 0.026, y + u * 1.62 * 0.6, s * (d + u * 0.6), 0.048, 0.030, 0.030); } return; }
  const P = [[0.522, 1.700], [0.470, 1.625], [0.432, 1.545], [0.418, 1.470], [0.418, 1.080], [0.430, 1.010], [0.468, 0.935], [0.522, 0.860]]; tube(b, (n < 5 ? [0, 3, 4, 7].map(i => P[i]) : P).map(([d, y]) => [x + (d > 0.5 ? 0.042 : d > 0.46 ? 0.012 : 0), y, s * d]), 0.0155, n < 5 ? 3 : 6, [1, 0, 0]);
}
// Three small white signs at the top of the pane of a rear leaf: a triangle and two discs.
function icons(b, l, s) { b.use(L.sticker); const x = -0.0078, y = 2.132, c = (l.g0 + l.g1[0]) / 2, V = p => p.map(([d, h]) => b.v(x, y + h, s * c + d, 1, 0, 0)); const t = V([[0.128, 0.036], [0.052, 0.036], [0.090, -0.038]]); face(b, t[0], t[1], t[2]); for (const d of [0, -0.080]) { const q = V(Array.from({ length: 10 }, (_, i) => [d + Math.cos(i * 0.6283) * 0.034, Math.sin(i * 0.6283) * 0.038])); for (let i = 1; i < 9; i++) face(b, q[0], q[i], q[i + 1]); } }
// Notices behind the glass, read from outside; from inside one sees their backs. [picture, from, to (distance from where the leaves meet), below, above]
const NOTICES = { front1: [['strip', 0.112, 0.390, 2.160, 2.200], ['notice', 0.1285, 0.3975, 1.687, 1.874]], 'front-1': [['zero', 0.318, 0.410, 1.175, 1.386]], rear1: [['sheet', 0.122, 0.300, 1.410, 1.600]], 'rear-1': [] };
function notices(b, s, kind, cell, bare) { for (const [k, d0, d1, y0, y1] of bare ? [] : NOTICES[kind + s]) { const [p, q] = s > 0 ? [d1, d0] : [-d0, -d1]; b.use(L.sticker); label(b, plane(-0.0104, 1, 0), p, q, y0, y1, cell(k)); label(b, plane(-0.0112, -1, 0), q, p, y0, y1, null); } }
export const leaves = (P, lod, cell) => { const o = []; if (lod < 3) for (const d of P.right.doors) for (const l of DOOR[d.kind].leaves) o.push(leaf(DOOR[d.kind], l, d.kind, lod, cell, P.joins && d.kind === 'rear', !!P.joins)); return o; };

// ---------------------------------------------------------------- frames in the wall
export function doorways(b, P, lod) { for (const d of P.right.doors) (d.kind === 'front' ? frontWay : rearWay)(b, d, lod); if (P.front && lod < 2) pillarStrip(b, lod); }
const quad = (b, p, n) => { const id = p.map(q => b.v(...q, ...n)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); };
// Lining of an opening from the wall inwards, seen when the leaves are open and round the edges when they are shut. A(y), B(y): its front and rear edge.
function lining(b, A, B, y0, y1, deep, m) { b.use(m); const x0 = HALF - 0.001, x1 = HALF - deep; quad(b, [[x0, y0, A(y0)], [x1, y0, A(y0)], [x1, y1, A(y1)], [x0, y1, A(y1)]], [0, 0, 1]); quad(b, [[x0, y0, B(y0)], [x1, y0, B(y0)], [x1, y1, B(y1)], [x0, y1, B(y1)]], [0, 0, -1]); quad(b, [[x0, y1, A(y1)], [x1, y1, A(y1)], [x1, y1, B(y1)], [x0, y1, B(y1)]], [0, -1, 0]); }
const strip = (b, x, z0, z1, y0, y1, m, n = [1, 0, 0]) => { b.use(m); quad(b, [[x, y0, z0(y0)], [x, y0, z1(y0)], [x, y1, z1(y1)], [x, y1, z0(y1)]], n); };
function sill(b, z0, z1, y0, lod, plateAt, [s0, s1]) { // step edge: worn yellow nosing over a black sill
  const x = HALF - 0.004, y1 = 0.3235, front = !!plateAt; if (!front) { b.use(L.black); quad(b, [[x, y1, s0], [x, y1, s1], [x, 0.3380, s1], [x, 0.3380, s0]], [1, 0, 0]); }
  for (const [p, q, m] of front && lod < 1 ? [[0, 0.17, L.step], [0.17, 0.25, L.stepW], [0.25, 0.60, L.step], [0.60, 0.66, L.stepW], [0.66, 1, L.step]] : [[0, 1, front ? L.step : L.stepR]]) { const a = mixd(s0, s1, p), c = mixd(s0, s1, q); b.use(m); quad(b, [[x, front ? y1 : 0.3380, a], [x, front ? y1 : 0.3380, c], [x, 0.3505, c], [x, 0.3505, a]], [1, 0, 0]); quad(b, [[x, 0.3505, a], [x, 0.3505, c], [x - 0.006, 0.3575, c], [x - 0.006, 0.3575, a]], [0.6, 0.8, 0]); quad(b, [[x - 0.006, 0.3575, a], [x - 0.006, 0.3575, c], [x - 0.060, 0.3575, c], [x - 0.060, 0.3575, a]], [0, 1, 0]); }
  b.use(L.black); for (const [p, q, n] of [[z0, s0, 1], [s1, z1, -1]]) { quad(b, [[x - 0.006, 0.3165, p], [x - 0.006, 0.3165, q], [x - 0.006, 0.352, q], [x - 0.006, 0.352, p]], [1, 0, 0]); quad(b, [[x - 0.006, 0.352, p], [x - 0.006, 0.352, q], [x - 0.060, 0.352, q], [x - 0.060, 0.352, p]], [0, 1, 0]); void n; }
  b.use(plateAt ? L.black : L.red); const w = HALF - 0.001; quad(b, [[w, y0, z0 - 0.02], [w, y0, z1 + 0.02], [w, 0.3165, z1 + 0.02], [w, 0.3165, z0 - 0.02]], [1, 0, 0]); quad(b, [[w, 0.3165, z0], [w, 0.3165, z1], [x - 0.02, 0.3165, z1], [x - 0.02, 0.3165, z0]], [0, 1, 0]); quad(b, [[w, y0, z0 - 0.02], [w, y0, z1 + 0.02], [w - 0.3, y0, z1 + 0.02], [w - 0.3, y0, z0 - 0.02]], [0, -1, 0]); if (plateAt && lod < 1) { b.use(L.steel); quad(b, [[w + 0.0015, y0 + 0.010, plateAt[0]], [w + 0.0015, y0 + 0.010, plateAt[1]], [w + 0.0015, y0 + 0.034, plateAt[1]], [w + 0.0015, y0 + 0.034, plateAt[0]]], [1, 0, 0]); }
}
function frontWay(b, d, lod) {
  const back = -4.252, B = () => back, A = y => pillar(y) + 0.006, yt = Y.head + 0.002, F = DOOR.front, fz = y => F.m - mixd(F.leaves[0].far[0], F.leaves[0].far[1], (y - F.y[0]) / (F.y[1] - F.y[0])); if (lod === 2) { strip(b, HALF - 0.09, A, B, 0.28, yt, L.black); return; }
  lining(b, A, B, 0.355, yt, 0.13, L.black); strip(b, HALF - 0.0315, A, y => fz(y) + 0.010, 0.355, yt, L.trim); strip(b, HALF - 0.0315, () => F.m + F.leaves[1].far[0] - 0.010, B, 0.355, yt, L.trim); strip(b, HALF - 0.022, A, B, 2.322, yt, L.black); sill(b, -5.385, -4.315, 0.272, lod, [-5.00, -4.745], [-5.268, -4.372]);
  // silver post behind the door, standing out of the wall, down to the skirt
  b.use(L.silver); const x = HALF, post = (y0, y1, m) => { b.use(m); quad(b, [[x + 0.007, y0, -4.288], [x + 0.007, y0, -4.238], [x + 0.007, y1, -4.238], [x + 0.007, y1, -4.288]], [1, 0, 0]); quad(b, [[x + 0.007, y0, -4.238], [x - 0.002, y0, -4.234], [x - 0.002, y1, -4.234], [x + 0.007, y1, -4.238]], [0.4, 0, 0.9]); quad(b, [[x + 0.007, y0, -4.288], [x - 0.035, y0, -4.292], [x - 0.035, y1, -4.292], [x + 0.007, y1, -4.288]], [0.1, 0, -1]); }; post(Y.line + 0.004, Y.head + 0.002, L.silver); void post;
  if (lod < 1) { const S = plane(HALF - 0.008); for (let i = 0; i < 5; i++) { const z = -5.20 + i * 0.205; b.use(L.steel); quad(b, [[HALF - 0.0205, 2.3385, z - 0.0045], [HALF - 0.0205, 2.3385, z + 0.0045], [HALF - 0.0205, 2.3475, z + 0.0045], [HALF - 0.0205, 2.3475, z - 0.0045]], [1, 0.2, 0]); } void S; void bolt; }
}
function rearWay(b, d, lod) {
  const D = DOOR.rear, m = D.m + d.a - 0.747, A = () => d.a, B = () => d.b, yt = Y.head + 0.004, f = D.leaves[0].far[0]; if (lod === 2) { strip(b, HALF - 0.09, A, B, 0.28, yt, L.black); return; }
  lining(b, A, B, 0.355, yt, 0.13, L.black); strip(b, HALF - 0.0315, A, () => m - f + 0.010, 0.355, yt, L.trim); strip(b, HALF - 0.0315, () => m + f - 0.010, B, 0.355, yt, L.trim); strip(b, HALF - 0.022, A, B, 2.327, yt, L.black); sill(b, d.a + 0.012, d.b - 0.012, 0.281, lod, null, [d.a + 0.020, d.b - 0.020]);
}
// Silver strip along the leaning edge between front door and windscreen, with a groove.
function pillarStrip(b, lod) {
  const S = mask(), sec = lod ? [[-0.046, -0.002], [-0.043, 0.005], [-0.001, 0.005], [0.004, -0.030]] : [[-0.046, -0.002], [-0.0435, 0.0048], [-0.027, 0.0052], [-0.0255, 0.0015], [-0.0205, 0.0015], [-0.019, 0.0052], [-0.002, 0.0050], [0.003, -0.001], [0.004, -0.032]], V = lod ? [Y.low, 2.0, 2.41] : [Y.low, 1.0, 1.6, 2.1, 2.41];
  b.use(L.silver); for (let k = 0; k < sec.length - 1; k++) { let prev = null; for (const y of V) { const p = [sec[k], sec[k + 1]].map(([dz, h]) => { const H = S.at(ofZ(pillar(y) + dz, y), y); return [H[0] + H[3] * h, H[1] + H[4] * h, H[2] + H[5] * h, H[3], H[4], H[5]]; }), t = [p[1][0] - p[0][0], 0, p[1][2] - p[0][2]], l = Math.hypot(t[0], t[2]), n = [t[2] / l, 0, -t[0] / l], sg = 1, id = p.map(q => b.v(q[0], q[1], q[2], n[0] * sg, 0, n[2] * sg)); if (prev) { face(b, prev[0], prev[1], id[1]); face(b, prev[0], id[1], id[0]); } prev = id; } }
}
void Buf; void drawn; void label; void range; void lift; void wall;
