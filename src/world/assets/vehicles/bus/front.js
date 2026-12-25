// The front of an Xcelsior: mask with its creases, access door, windscreen and sign behind one black rubber, headlamps, bumper.
import { E, and, sub, bool, poly, rect, ring, frame, outline, spline, along, lift, flatFill, fill, plain, dress, label, face, sheet, range, ccw, inset, curve, mixd, clamp, smooth } from './mesh.js';
import { mask, bare, ofZ, edge } from './mask.js';
import { L } from './look.js';
import { Y, pillar, SEAM } from './plan.js';
import { frontBand, corners } from './shell.js';

const both = R => [...R, ...R.slice().reverse().map(p => [-p[0], ...p.slice(1)])]; // right half from bottom to top, then the left one: counter-clockwise
const flat = R => { const o = both(R), n = o.length; return o.filter((p, i) => { const q = o[(i + 1) % n]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; }).map(p => [p[0], p[1], 0]); };
// ---------------------------------------------------------------- outlines, measured on the chart (s, y)
export const OUTER = both([[0.72, 1.288, 3, 1, 2], [1.305, 1.335, 0.145, 1, 7], [1.325, 1.62, 2, 1, 2], [1.358, 2.2, 1.5, 1, 2], [1.325, 2.766, 0.255, 1, 9], [0.7, 2.770, 3, 1, 2]]);
const SHELF = flat([[0, 1.085], [0.476, 1.081], [0.80, 1.108], [0.89, 1.121], [1.07, 1.158], [1.165, 1.181], [1.208, 1.212], [1.237, 1.268], [1.262, 1.345], [1.15, 1.6], [0, 1.6]]);
const SMILE = spline([[0, 0.734], [0.30, 0.747], [0.46, 0.766], [0.565, 0.777], [0.612, 0.784], [0.624, 0.803], [0.605, 0.822], [0.5, 0.810], [0.27, 0.790], [0, 0.785], [-0.27, 0.790], [-0.5, 0.810], [-0.605, 0.822], [-0.624, 0.803], [-0.612, 0.784], [-0.565, 0.777], [-0.46, 0.766], [-0.30, 0.747]], 2);
const LAMP = [[0.788, 0.812], [0.806, 0.862], [0.865, 0.920], [0.96, 0.975], [1.12, 1.030], [1.245, 1.063], [1.285, 1.062], [1.302, 1.040], [1.300, 1.0], [1.285, 0.92], [1.262, 0.868], [1.222, 0.846], [1.13, 0.818], [1.0, 0.798], [0.88, 0.790], [0.815, 0.790]];
const DOOR = flat([[0, 0.60], [0.664, 0.60], [0.670, 0.64], [0.70, 0.73], [0.737, 0.828], [0.782, 0.947], [0.823, 1.032], [0.841, 1.082], [0.841, 1.099], [0.833, 1.108], [0.815, 1.111], [0.79, 1.108], [0.60, 1.096], [0.50, 1.092], [0.482, 1.096], [0.470, 1.105], [0.460, 1.125], [0.401, 1.236], [0.391, 1.248], [0.372, 1.253], [0, 1.254]]);
const G = E.GAP;

// ---------------------------------------------------------------- relief
const side = (P, x, y) => { let d = 1e9, c = false; for (let i = 0, n = P.length, j = n - 1; i < n; j = i++) { const a = P[j], b = P[i], ux = b[0] - a[0], uy = b[1] - a[1], px = x - a[0], py = y - a[1], t = clamp((px * ux + py * uy) / (ux * ux + uy * uy)), ex = px - ux * t, ey = py - uy * t, q = ex * ex + ey * ey; if (q < d) d = q; if ((b[1] > y) !== (a[1] > y) && x < (a[0] - b[0]) * (y - b[1]) / (a[1] - b[1]) + b[0]) c = !c; } return c ? Math.sqrt(d) : -Math.sqrt(d); }; // distance to a loop, positive inside
export const feature = (P, w, h) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } return { P, w, h, x0: x0 - w, x1: x1 + w, y0: y0 - w, y1: y1 + w }; };
// Scoop over the lamp: steep above and at its inner end, the floor runs out towards the lamp. Corners seen on 5852, checked on 8942; the last two lie deep inside.
const SCOOP = [[0.860, 1.002], [0.928, 1.030], [1.098, 1.083], [1.133, 1.099], [1.166, 1.137], [1.174, 1.153], [1.169, 1.160], [1.155, 1.160], [0.945, 1.110], [0.930, 1.105], [0.888, 1.058]], DEEP = [[0.955, 1.095], [1.151, 1.143], [0.923, 1.072]], deep = -0.0165;
function scoops(b, S) { // [corners of a face; numbers from 20 on are the deep ones]
  const F = [[0, 1, 2, 3, 4, 21, 20, 22], [4, 5, 6, 7, 21], [7, 8, 20, 21], [8, 9, 10, 0, 22, 20]]; b.use(L.silver);
  for (const g of [1, -1]) { const at = i => { const [s, y] = i < 20 ? SCOOP[i] : DEEP[i - 20], H = S.at(g * s, y), h = i < 20 ? 0 : deep; return [H[0] + H[3] * h, H[1] + H[4] * h, H[2] + H[5] * h]; }; for (const c of F) { const p = c.map(at); let n = [0, 0, 0]; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length]; n[0] += (u[1] - v[1]) * (u[2] + v[2]); n[1] += (u[2] - v[2]) * (u[0] + v[0]); n[2] += (u[0] - v[0]) * (u[1] + v[1]); } const l = Math.hypot(...n) * (n[2] > 0 ? -1 : 1); n = n.map(v => v / l); const id = p.map(v => b.v(...v, ...n)); for (let i = 1; i < id.length - 1; i++) face(b, id[0], id[i], id[i + 1]); } }
}
const FEAT = [feature(SHELF, 0.011, 0.0115), feature(SMILE, 0.009, -0.0135)];
export const relief = FEAT => (s, y) => { let h = 0; for (const f of FEAT) { if (s < f.x0 || s > f.x1 || y < f.y0 || y > f.y1) continue; const d = side(f.P, s, y); if (d > -f.w) h += f.h * smooth(-f.w, f.w, d); } return h + 0.0006 * Math.sin(s * 7 + y * 9); };
const LINES = (f, slim) => (slim > 1 ? [-1, 0, 1] : [-1, -0.36, 0.36, 1]).map(k => inset(f.P, () => k * f.w));

// Fill loops so that every crease has vertices on both of its sides.
export function creased(b, S, loops, grid, F) {
  let parts = [loops]; for (const f of F) { const cut = LINES(f, b.slim), next = []; for (const P of parts) { let rest = P; for (const c of cut) { const out = bool(rest, c, 'sub'); if (out.length) next.push(out); rest = and(rest, c); if (!rest.length) break; } if (rest.length) next.push(rest); } parts = next; }
  const R = []; for (const P of parts) R.push(...fill(b, S, P, grid)); return R;
}
const GAP0 = { [G]: [[0.0006, -0.0010, 0.5, 0.86, -1], [0.0045, -0.0095, 0.7, 0.7, L.dark]], [E.SOFT]: [[0.0022, -0.0012, 0.6, 0.8, -1]] };

// Seam between mask and pillar (right) or side wall (left), as s for a height.
const seam = y => ofZ(pillar(y), y) - 0.0035;
function maskLoop(g) { // one half from the lower edge up to the roof cap: along the pillar beside the door, or round the driver's window. The flag belongs to the edge that follows.
  const o = [[1.352, 0.60, 0], [1.352, 0.297, 0]]; if (g > 0) { for (const y of [0.297, 0.6, 0.9, 1.21, 1.42, 1.62, 1.8, 2.0, 2.19, 2.33]) o.push([seam(y), y, G]); o.push([ofZ(-5.262, 2.40), 2.40, G]); }
  else { for (const y of [0.297, 0.6, 0.9, 1.21, Y.drive - 0.002]) o.push([ofZ(SEAM, y) - 0.0035, y, G]); for (const [z, y] of [[-5.25, Y.drive - 0.002], [-5.25, 2.40]]) o.push([ofZ(z, y), y, 0]); }
  for (const [z, y] of frontBand()) o.push([ofZ(z, y) - 0.0025, y, G]); o.at(-1)[2] = 0; return o;
}
// Lower edge of the roof cap on this chart: just over the sign in front, over the gutter at the sides.
export const capBase = s => mixd(2.795, Y.top, smooth(1.30, 1.42, Math.abs(s)));

export const BUMP = { z: 5.864, y0: 0.298 };
export function front(b, P, lod, lab) {
  const lo = lod > 0, S = mask(lo ? null : relief(FEAT)), seg = lo ? 2 : 4, O = outline(OUTER, 0.0015, seg).map(p => [p[0], p[1], 0]);
  // silver
  const R = maskLoop(1), Q = maskLoop(-1), sT = R.at(-1)[0], nT = lo ? 12 : 40, top = []; for (let i = 1; i < nT; i++) { const s = sT * (1 - 2 * i / nT); top.push([s, capBase(s), 0]); } const M = [...R, ...top, ...Q.map((p, i) => [-p[0], p[1], i ? Q[i - 1][2] : 0]).reverse()], pane = ccw(outline(corners(P.left.windows[0]), 0.004, lo ? 2 : 4).map(p => [-ofZ(p[0], p[1]), p[1], 0]));
  const lamps = [1, -1].map(g => ccw(spline(LAMP, lo ? 1 : 2).map(p => [p[0] * g, p[1], 0]))), A = lod === 2 && b.slim ? [-1.46, -1.32, -1.19, 0, 1.19, 1.32, 1.46] : lo ? [-1.46, -1.36, -1.27, -1.18, -0.6, 0, 0.6, 1.18, 1.27, 1.36, 1.46] : [...range(-1.46, -1.16, b.slim ? 0.075 : 0.05), ...range(-1.16, 1.16, b.slim ? 0.29 : 0.2).slice(1, -1), ...range(1.16, 1.46, b.slim ? 0.075 : 0.05)], B = lo ? [0.29, 1.2, 2.0, 2.45, 2.65, 2.85] : [0.29, 0.6, ...range(0.72, 1.3, b.slim ? 0.18 : 0.12), ...range(1.3, 2.4, 0.36).slice(1), ...range(2.4, 2.86, 0.092).slice(1)], grid = plain(A, B);
  b.use(L.silver); const labels = lab.filter(l => l.on === 'mask'), holes = lo ? [] : labels.map(l => poly(rect(Math.min(l.a0, l.a1), Math.max(l.a0, l.a1), l.b0, l.b1))), D = lo ? null : DOOR.map(p => [p[0], p[1], p[1] < 0.62 ? 0 : G]);
  let skin = [M]; skin = sub(skin, O, pane, ...lamps, ...holes); if (!lo) skin = sub(skin, ...[1, -1].map(g => ccw(SCOOP.map(p => [p[0] * g, p[1], E.SOFT])))); if (D) skin = sub(skin, D); dress(b, creased(b, S, skin, grid, lo ? [] : FEAT), lo ? {} : GAP0);
  if (D) { b.use(L.silver); dress(b, creased(b, S, sub([ccw(DOOR.map(p => [p[0] * (1 - 0.0065 / 0.8), p[1] > 1.2 ? p[1] - 0.0065 : p[1] > 1.05 ? p[1] - 0.006 : p[1], p[1] < 0.62 ? 0 : G]))], ...holes), grid, FEAT), GAP0); }
  if (!lo) scoops(b, S);
  for (const l of labels) { b.use(l.m); label(b, lo ? lift(S, 0.004) : S, l.a0, l.a1, l.b0, l.b1, l.R, { nu: lo ? 1 : 2, nv: 1 }); }
  if (lod < 2 && P.plate) { b.use(L.trim); label(b, lift(S, 0.0022), -0.331, -0.642, 0.841, 1.002, null, { nu: 2 }); b.use(L.white); label(b, lift(S, 0.0040), -0.335, -0.638, 0.845, 0.998, P.plate, { nu: 2 }); }
  glazing(b, P, lod, S, seg); lamps.forEach((l, i) => headlamp(b, lod, l, i ? -1 : 1)); bumper(b, lod);
  if (!lo) { // reflectors, fasteners of the access door, number plate
    const pad = (...a) => padOn(b, S, ...a);
    for (const g of [1, -1]) { pad(Math.min(g * 1.124, g * 1.239), Math.max(g * 1.124, g * 1.239), 0.732, 0.768, L.reflA); const z = ofZ(-5.433, 0.772); pad(Math.min(g * (z - 0.018), g * (z + 0.018)), Math.max(g * (z - 0.018), g * (z + 0.018)), 0.712, 0.83, L.reflA); bolt(b, S, g * 0.594, 0.802, 0.0135, -0.006); }
  }
}
// Thin plate on the surface: reflectors, notices.
export function padOn(b, S, s0, s1, y0, y1, m, h = 0.0016) { b.use(m); dress(b, flatFill(b, lift(S, h), [outline(rect(s0, s1, y0, y1, 0.004), 0.0008, 1).map(p => [p[0], p[1], 0])], Math.min(Math.abs(s0), Math.abs(s1)) > 1.13 ? 0.034 : 1, 1), { 0: [[0.0008, -0.0006, 0.7, 0.7, -1], [0.0010, -0.0022, 1, 0.1, -1]] }); }
// A round fastener in the surface: dark rim, bright head whose edge catches the light.
export function bolt(b, S, s, y, r) { const f = frame(S, s, y), n = 8; for (const [q, h, m, t] of [[r, 0.0012, L.black, 0], [r * 0.66, 0.0036, L.steel, 0.35]]) { b.use(m); const T = lift(S, h), id = Array.from({ length: n }, (_, i) => { const w = i / n * Math.PI * 2, c = Math.cos(w), d = Math.sin(w), H = T.at(s + c * q, y + d * q); return b.v(H[0], H[1], H[2], H[3] + (f[0] * c + f[3] * d) * t, H[4] + (f[1] * c + f[4] * d) * t, H[5] + (f[2] * c + f[5] * d) * t); }); for (let i = 1; i < n - 1; i++) face(b, id[0], id[i], id[i + 1]); } }

// ---------------------------------------------------------------- windscreen and sign
const STRIP = [2.366, 2.394];
function glazing(b, P, lod, S0, seg) {
  const lo = lod > 0, S = mask(), K = L.seal, T = L.trim; void S0;
  const rows = lod === 2 ? [[0, 0.003, -0.3, 1, T], [0.050, 0.003, 0.3, 1, T]] : lo ? [[-0.002, -0.004, -0.8, 0.6, T], [0.004, 0.008, -0.3, 1, T], [0.040, 0.006, 0.2, 1, T], [0.050, -0.003, 0.6, 0.8, T]] : [[-0.0025, -0.0070, -1, 0.1, L.dark], [0.0010, 0.0060, -0.8, 0.6, T], [0.0162, 0.0088, 0.2, 0.98, T], [0.0206, 0.0084, -0.2, 0.98, K], [0.0352, 0.0084, 0.2, 0.98, T], [0.0398, 0.0066, 0.1, 1, K], [0.0498, -0.0025, 0.75, 0.65, T]];
  ring(b, S, OUTER, rows, seg);
  const inner = d => outline(OUTER, d, seg).map(p => [p[0], p[1], 0]), glass = lift(S, -0.0018), IN = inner(0.0492), W = and([IN], poly(rect(-2, 2, 0, STRIP[0] + 0.001))), N = and([IN], poly(rect(-2, 2, STRIP[1] - 0.001, 4)));
  // black print along the edges of the panes; the clear part has rounder corners and a deeper upper border
  const clear = both([[0.7, 1.318 + 0.028, 3, 1, 1], [1.245, 1.385, 0.13, 1, 6], [1.262, 1.64, 2, 1, 1], [1.287, 2.1, 1.5, 1, 1], [1.262, 2.262, 0.135, 1, 6], [0.7, 2.272, 3, 1, 1]]), CL = outline(clear, 0, seg).map(p => [p[0], p[1], 0]);
  const A = lod === 2 ? [-1.33, -1.2, 0, 1.2, 1.33] : lo ? [-1.33, -1.26, -1.18, -0.6, 0, 0.6, 1.18, 1.26, 1.33] : [...range(-1.33, -1.15, 0.036), ...range(-1.15, 1.15, 0.1643).slice(1, -1), ...range(1.15, 1.33, 0.036)], B = lod === 2 ? [1.28, 2.39, 2.8] : lo ? [1.28, 1.8, 2.39, 2.8] : range(1.28, 2.8, 0.152), grid = plain(A, B);
  if (lod === 2) { b.use(L.far); fill(b, glass, W, grid); fill(b, glass, N, grid); flatSign(b, mask()); }
  else {
    b.use(L.frit); fill(b, glass, sub(W, CL), grid); b.use(L.clear); for (const g of [1, -1]) fill(b, glass, and([CL], poly(rect(g > 0 ? 0.004 : -2, g > 0 ? 2 : -0.004, 0, 4))), grid);
    b.use(L.tinted); fill(b, glass, N, grid);
    // black post where the two halves of the windscreen meet
    const post = [[-0.019, -0.001, -0.8, 0.6], [-0.0165, 0.0045, -0.4, 0.9], [-0.004, 0.0060, 0, 1], [0.004, 0.0060, 0, 1], [0.0165, 0.0045, 0.4, 0.9], [0.019, -0.001, 0.8, 0.6]]; upright(b, S, 0, 1.336, STRIP[0] + 0.004, lo ? post.filter((_, i) => i % 5 === 0 || i === 2) : post, L.trim, lo ? 2 : 5);
  }
  // strip between sign and windscreen, with a groove along its middle
  const strip = lod === 2 ? [[2.360, 0.002], [2.400, 0.002]] : lo ? [[2.362, -0.003], [2.368, 0.008], [2.392, 0.008], [2.398, -0.003]] : [[2.3595, -0.0030], [2.3625, 0.0080], [2.3745, 0.0094], [2.3780, 0.0060], [2.3815, 0.0094], [2.3955, 0.0070], [2.3985, -0.0030]]; lengthwise(b, S, -1.317, 1.317, strip, L.trim, A);
  if (lod < 2) signBox(b, P, lod);
}
// Raised strip across the chart: section [[y, height], …] from bottom to top, along s.
export function lengthwise(b, S, s0, s1, sec, m, A) { b.use(m); const at = (s, y, h) => { const H = S.at(s, y); return [H[0] + H[3] * h, H[1] + H[4] * h, H[2] + H[5] * h]; }, X = A.filter(s => s > s0 && s < s1); X.unshift(s0); X.push(s1); for (let k = 0; k < sec.length - 1; k++) quadstrip(b, X.map(s => at(s, ...sec[k])), X.map(s => at(s, ...sec[k + 1])), X.map(s => { const H = S.at(s, (sec[k][0] + sec[k + 1][0]) / 2), F = [H[3], H[4], H[5]]; return F; }), S, sec[k], sec[k + 1]); }
export function upright(b, S, s, y0, y1, sec, m, n) { b.use(m); const V = range(y0, y1, (y1 - y0) / n), id = sec.map(([d, h, nu, nv]) => V.map(y => { const H = S.at(s + d, y); return b.v(H[0] + H[3] * h, H[1] + H[4] * h, H[2] + H[5] * h, H[3] * nv - H[5] * nu, H[4] * nv, H[5] * nv + H[3] * nu); })); for (let k = 0; k < sec.length - 1; k++) for (let j = 0; j < n; j++) { face(b, id[k][j], id[k + 1][j], id[k + 1][j + 1]); face(b, id[k][j], id[k + 1][j + 1], id[k][j + 1]); } }
// Two rows of points joined by quads; normals square to the strip, turned outwards.
function quadstrip(b, P, Q, U, S, a, c) { const n = P.length, id = []; void S; void a; void c; for (let i = 0; i < n; i++) { const p = P[Math.max(0, i - 1)], q = P[Math.min(n - 1, i + 1)], t = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], w = [Q[i][0] - P[i][0], Q[i][1] - P[i][1], Q[i][2] - P[i][2]]; let x = t[1] * w[2] - t[2] * w[1], y = t[2] * w[0] - t[0] * w[2], z = t[0] * w[1] - t[1] * w[0]; const l = (Math.hypot(x, y, z) || 1) * (x * U[i][0] + y * U[i][1] + z * U[i][2] < 0 ? -1 : 1); x /= l; y /= l; z /= l; id.push([b.v(...P[i], x, y, z), b.v(...Q[i], x, y, z)]); } for (let i = 0; i < n - 1; i++) { face(b, id[i][0], id[i + 1][0], id[i + 1][1]); face(b, id[i][0], id[i + 1][1], id[i][1]); } }
// From afar the sign is one lit field on the pane.
export function flatSign(b, S) { b.use(L.sign); const id = [[0.86, 0], [0, 0.5], [-0.86, 1]].map(([s, u]) => [2.46, 2.70].map((y, w) => { const H = S.at(s, y); return b.uv(b.v(H[0] + H[3] * 0.012, H[1] + H[4] * 0.012, H[2] + H[5] * 0.012, 0, H[4], H[5]), u, w, -1); })); for (const i of [0, 1]) { face(b, id[i][0], id[i + 1][0], id[i + 1][1]); face(b, id[i][0], id[i + 1][1], id[i][1]); } } // two pieces, for the pane is bent
// The destination sign stands in a dark box behind its pane.
function signBox(b, P, lod) {
  const z = -5.302, x = 0.90, y0 = 2.505, y1 = 2.690; b.use(L.sign); const k = [[x, y0], [-x, y0], [-x, y1], [x, y1]].map(([X, Yy], i) => b.uv(b.v(X, Yy, z - (Yy < 2.6 ? 0.085 : 0), 0, -0.38, -0.92), [0, 1, 1, 0][i], [0, 0, 1, 1][i], -1)); face(b, k[0], k[1], k[2]); face(b, k[0], k[2], k[3]);
  b.use(L.dark); const f = (p, n) => { const id = p.map(q => b.v(...q, ...n)); face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); }; f([[1.17, 2.40, -5.40], [-1.17, 2.40, -5.40], [-1.17, 2.40, -5.05], [1.17, 2.40, -5.05]], [0, 1, 0]); f([[1.2, 2.40, -5.43], [-1.2, 2.40, -5.43], [-1.2, 2.76, -5.28], [1.2, 2.76, -5.28]].map(p => [p[0], p[1], p[2] + 0.085]), [0, -0.38, -0.92]); void lod; void P;
  for (const g of [1, -1]) f([[g * 1.10, 2.40, -5.40], [g * 1.10, 2.74, -5.26], [g * 1.17, 2.74, -5.02], [g * 1.19, 2.40, -5.06]], [-g, 0, -0.3]);
}

// ---------------------------------------------------------------- headlamps: black rim, clear cover, flat mirror, satin frame round a fluted wedge, a row of nine amber diodes
const WEDGE = [[0.842, 0.896, 0.022], [1.216, 1.004, 0.012], [1.219, 0.927, 0.016], [1.150, 0.878, 0.12], [1.022, 0.851, 0.3], [0.925, 0.844, 0.3], [0.808, 0.846, 0.022]], WEDGE_IN = [[0.858, 0.886, 0.014], [1.186, 0.984, 0.008], [1.192, 0.922, 0.022], [1.133, 0.888, 0.1], [1.022, 0.866, 0.3], [0.913, 0.856, 0.3], [0.838, 0.857, 0.012]];
function headlamp(b, lod, loop, g) {
  const S = mask(), C = along(loop), lo = lod > 0; if (lod === 2) { b.use(L.lampFar); flatFill(b, S, [loop], 9, 9); b.use(L.beamFar); label(b, lift(S, 0.005), Math.min(g * 0.87, g * 1.19), Math.max(g * 0.87, g * 1.19), 0.868, 0.972, null); return; }
  ring(b, S, C, lo ? [[-0.001, -0.002, -0.5, 0.9, L.black], [0.002, 0.003, 0, 1, L.black], [0.018, 0.001, 0.4, 0.9, L.black]] : [[-0.0030, -0.006, -1, 0.1, L.dark], [0.0008, 0.0022, -0.7, 0.7, L.black], [0.0135, 0.0042, 0.15, 1, L.black], [0.0165, 0.0010, 0.8, 0.6, L.black]]);
  const inn = d => C(d).map(p => [p[0], p[1], 0]), at = (h, m) => { b.use(m); return lift(S, h); }, D = -0.040, T = (R, d, seg) => { const o = outline(g > 0 ? turned(R) : R.map(p => [-p[0], ...p.slice(1)]), d, seg); return o.map(p => [p[0], p[1], 0]); }; // WEDGE runs clockwise on the right side
  b.use(L.lens); flatFill(b, S, [inn(0.0160)], 0.12, 0.09);
  ring(b, S, C, lo ? [[0.017, -0.003, 0.7, 0.7, L.chrome2], [0.030, D, 0.7, 0.7, L.chrome2]] : [[0.0160, -0.0020, 0.9, 0.4, L.chrome], [0.0178, -0.0105, 0.8, 0.6, L.chrome], [0.0235, -0.0120, 0.3, 0.95, L.satinL], [0.0265, D, 0.95, 0.3, L.chrome]]);
  // the mirror behind it all; bands of uneven brightness stand for what it reflects
  if (lo) flatFill(b, at(D, L.chrome2), [inn(0.0255)], 0.14, 0.12); else for (const [a, c, k] of [[0.70, 0.905, 95], [0.905, 1.010, 48], [1.010, 1.075, 74], [1.075, 1.130, 150], [1.130, 1.160, 90], [1.160, 1.60, 205]]) { b.use(L.chrome2, k); const x = (s, y) => g * (s + 0.25 * (y - 0.9)); flatFill(b, lift(S, D), and([inn(0.0255)], ccw([[x(a, 0.7), 0.7, 0], [x(c, 0.7), 0.7, 0], [x(c, 1.2), 1.2, 0], [x(a, 1.2), 1.2, 0]])), 0.14, 0.12); } b.s = 128; if (lo) { flatFill(b, at(D + 0.006, L.beam), [T(WEDGE_IN, 0, 1)], 9, 9); flatFill(b, at(D + 0.008, L.diode), [T([[0.93, 0.836, 0], [1.03, 0.843, 0], [1.14, 0.866, 0], [1.225, 0.896, 0], [1.228, 0.872, 0], [1.15, 0.845, 0], [1.03, 0.818, 0], [0.94, 0.812, 0]], 0, 1)], 9, 9); return; }
  // frame round the wedge, standing in front of the mirror
  const W = d => outline(g > 0 ? turned(WEDGE) : WEDGE.map(p => [-p[0], ...p.slice(1)]), d, 3), I = d => outline(g > 0 ? turned(WEDGE_IN) : WEDGE_IN.map(p => [-p[0], ...p.slice(1)]), d, 3), F = lift(S, -0.016); ring(b, F, W, [[0, D + 0.016, -1, 0, L.satinL], [0.0006, -0.0005, -0.8, 0.6, L.satinL], [0.0025, 0.0006, 0, 1, L.satinL]]); { b.use(L.satinL); flatFill(b, lift(F, 0.0006), [W(0.0020).map(p => [p[0], p[1], 0]), rev(I(-0.0015))], 0.12, 0.12); } ring(b, F, I, [[-0.0015, 0.0006, 0, 1, L.satinL], [0.0006, -0.0006, 0.8, 0.6, L.satinL], [0.0010, D + 0.018, 1, 0.1, L.chrome]]);
  // flutes: leaning ribs of clear plastic, no two alike, lit at night
  const base = lift(S, D + 0.003), lean = y => 0.30 * (y - 0.86) + 1.3 * (y - 0.86) ** 2, IN = [I(0.0005).map(p => [p[0], p[1], 0])]; let s = 0.80, k = 0; while (s < 1.24) { const w = [0.024, 0.016, 0.031, 0.019, 0.027, 0.014, 0.034][k % 7], strip = [], n = 4; for (let i = 0; i <= n; i++) { const y = 0.84 + 0.17 * i / n; strip.push([g * (s + lean(y)), y, 0]); } for (let i = n; i >= 0; i--) { const y = 0.84 + 0.17 * i / n; strip.push([g * (s + w + lean(y)), y, 0]); } const tilt = [-0.55, 0.40, -0.2, 0.65, 0.15, -0.7, 0.3][k % 7] * g, v0 = b.nv, S2 = { at(a, c) { const H = base.at(a, c), nx = H[3], nz = H[5], l = Math.hypot(1, tilt); H[3] = (nx - nz * tilt) / l; H[5] = (nz + nx * tilt) / l; H[4] += 0.15 * Math.sin(c * 90 + k); return H; } }; b.use(k % 3 === 1 ? L.flute : k % 2 ? L.beam : L.beam2); const P = and(IN, ccw(strip)); if (P.length) flatFill(b, S2, P, 9, 0.034); for (let i = v0; i < b.nv; i++) b.S[i] = 128 * clamp(0.72 + 0.34 * Math.sin(b.P[i * 3 + 1] * 74 + k * 2.1) + 0.24 * Math.sin(k * 1.7), 0.28, 1.12); s += w; k++; }
  // diodes, each a small faceted cup
  for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, s0 = mixd(0.936, 1.222, u), y0 = mixd(0.8245, 0.8825, u ** 1.35), r = 0.0148, q = []; for (let j = 0; j < 6; j++) { const w = j / 6 * Math.PI * 2 + 0.3, H = S.at(g * (s0 + Math.cos(w) * r), y0 + Math.sin(w) * r); q.push([H[0] - H[3] * 0.022, H[1] - H[4] * 0.022, H[2] - H[5] * 0.022]); } const H = S.at(g * s0, y0), c = [H[0] - H[3] * 0.016, H[1] - H[4] * 0.016, H[2] - H[5] * 0.016], n = [H[3], H[4], H[5]]; for (let j = 0; j < 6; j++) { b.use(j % 2 ? L.diode : L.diode2); const p = q[j], e = q[(j + 1) % 6], m = [(p[0] + e[0]) / 2 - c[0], (p[1] + e[1]) / 2 - c[1], (p[2] + e[2]) / 2 - c[2]], l = Math.hypot(...m), N = n.map((v, d) => v + m[d] / l * 0.8), id = [c, p, e].map(v => b.v(...v, ...N)); face(b, id[0], id[1], id[2]); } }
  // ribbed filler at the inner end
  { const R = [[0.822, 0.838, 0.004], [0.927, 0.838, 0.004], [0.927, 0.806, 0.004], [0.840, 0.808, 0.004]], q = g > 0 ? turned(R) : R.map(p => [-p[0], ...p.slice(1)]); b.use(L.satinL); flatFill(b, lift(S, -0.024), [outline(q, 0, 1).map(p => [p[0], p[1], 0])], 9, 9); b.use(L.chrome); for (const y of [0.831, 0.816]) label(b, lift(S, -0.0232), g * 0.835, g * 0.922, y - 0.0022, y + 0.0022, null); }
}
const turned = R => R.slice().reverse(), rev = L => L.map(p => [p[0], p[1], 0]).reverse();

// ---------------------------------------------------------------- bumper: three pieces of black plastic, swept round the corners
// Outer edge of the bumper seen from above, from the middle to the right end.
const OUT = [[0, -5.864], [0.30, -5.858], [0.594, -5.838], [0.85, -5.803], [1.02, -5.762], [1.13, -5.717], [1.209, -5.662], [1.259, -5.600], [1.289, -5.533], [1.301, -5.468], [1.304, -5.418]];
// Section [share of the way out, height above the lower edge (0), the groove (1) or the shoulder (2)]. The top slopes down to a hard shoulder, which climbs round the corner; all lines rise towards the middle of the lower edge. Measured on 5852 and 8942.
const PROF = [[0.035, 0, 3], [0.90, 0.0125, 2], [0.955, 0.0065, 2], [0.990, -0.0010, 2], [1.003, -0.0200, 2], [1.002, 0.008, 1], [0.985, 0.002, 1], [0.955, -0.003, 1], [0.990, -0.009, 1], [0.996, 0.020, 0], [0.980, 0.007, 0], [0.92, 0.000, 0], [0.30, 0.000, 0]];
const HIGH = curve([[0, 0.548], [2.1, 0.550], [3.4, 0.560], [4.7, 0.574], [5.3, 0.586], [5.9, 0.603], [6.5, 0.633], [7.2, 0.661], [7.8, 0.673], [8.8, 0.682], [10, 0.690]]), LINE = curve([[0, 0.422], [2.1, 0.420], [3.6, 0.410], [5.6, 0.391], [8, 0.391], [10, 0.391]]), LOW = curve([[0, 0.386], [2.1, 0.382], [4.1, 0.360], [5.9, 0.328], [8.4, 0.310], [10, 0.300]]), SEAT = curve([[0, 0.637], [2.1, 0.641], [3, 0.649], [4, 0.663], [5, 0.679], [6, 0.686], [8, 0.691], [10, 0.695]]), TOPS = [LOW, LINE, HIGH, SEAT]; // SEAT: where the silver ends on it
function bumper(b, lod) {
  const lo = lod > 0, path = (n0, n1, n) => { const C = OUT.map((p, i) => [i, ...p]), o = []; for (let i = 0; i <= n; i++) { const t = n0 + (n1 - n0) * i / n, k = Math.min(C.length - 2, Math.floor(t)), f = t - k, h = (j, q) => { const a = OUT[Math.max(0, j - 1)][q], c = OUT[Math.min(OUT.length - 1, j + 1)][q]; return j === 0 ? (q ? 0 : OUT[1][0]) : (c - a) / 2; }, at = q => { const p = OUT[k][q], r = OUT[k + 1][q], u = 1 - f; return u * u * (1 + 2 * f) * p + f * f * (3 - 2 * f) * r + f * u * u * h(k, q) - f * f * u * h(k + 1, q); }; o.push([at(0), at(1), t]); } return o; }; void range;
  const prof = lod === 2 ? [PROF[0], PROF[3], PROF[9], PROF[11]] : lo ? [0, 2, 4, 5, 7, 9, 11].map(i => PROF[i]) : PROF, end = OUT.length - 1, foot = [0, 0, 0];
  const piece = (g, t0, t1, n) => { const Q = path(Math.abs(t0), Math.abs(t1), n), W = Q.map(([x, z, t]) => { const y = 0.66, sI = Math.min(1.44, x < 1.10 ? x * 1.003 : 1.10 + (t - 5.0) * 0.072); bare(sI, y, foot); return { x, z, ix: foot[0] - (x > 1.2 ? 0.02 : 0), iz: foot[2] + 0.02, t }; }); const pt = (i, j) => { const w = W[i], [k, y, up] = prof[j], q = up === 1 ? mixd(k, 0.996, smooth(8.6, 9.6, w.t)) : k; return [g * mixd(w.ix, w.x, q), TOPS[up](w.t) + y, mixd(w.iz, w.z, q)]; }; b.use(L.bumper); sheet(b, W.length, prof.length, pt, { flip: g < 0 });
    for (const [i, sg] of [[0, -1], [W.length - 1, 1]]) { if (lo && i === 0) continue; b.use(i ? L.bumper : L.dark); const p = i ? W.length - 2 : 1, a = pt(i, 1), c = pt(p, 1), l = Math.hypot(a[0] - c[0], a[2] - c[2]), nx = (a[0] - c[0]) / l, nz = (a[2] - c[2]) / l, id = prof.map((_, j) => b.v(...pt(i, j), nx, 0, nz)), m = b.v(...pt(i, 0).map((v, q) => (v + pt(i, prof.length - 1)[q]) / 2), nx, 0, nz); void sg; for (let j = 0; j < id.length - 1; j++) face(b, m, id[j], id[j + 1]); } };
  if (lod === 2) { for (const g of [1, -1]) piece(g, 0, end, 5); return; } if (lo) { for (const g of [1, -1]) piece(g, 0, end, 9); return; }
  for (const g of [1, -1]) { piece(g, 2.012, end, b.slim ? 10 : 13); piece(g, 0, 1.99, 2); }
}
