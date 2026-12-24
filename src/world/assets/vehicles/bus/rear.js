// The rear of an Xcelsior hybrid: corner columns with the lamp modules, louvres and the small sign above, the engine door below, bumper; and the flaps on both sides of the engine.
import { E, and, sub, bool, poly, rect, ring, outline, along, lift, flatFill, fill, plain, dress, label, face, sheet, range, ccw, mixd, smooth } from './mesh.js';
import { REAR } from './mask.js';
import { feature, creased, relief, bolt, padOn } from './front.js';
import { marker, spinAt } from './roof.js';
import { wall } from './shell.js';
import { L } from './look.js';
import { Y } from './plan.js';

const G = E.GAP, { bare, ofX, ofZ, surface } = REAR, sym = R => [...R, ...R.slice().reverse().map(p => [-p[0], ...p.slice(1)])], flat = L0 => L0.map(p => [p[0], p[1], p[2] ?? 0]);
const GAP0 = { [G]: [[0.0009, -0.0012, 0.55, 0.83, -1], [0.0040, -0.0095, 0.7, 0.7, L.dark]], 6: [[0.0022, -0.0030, 0.7, 0.7, -1], [0.0040, -0.0300, 1, 0.1, L.roofD]], 7: [[0.0012, -0.0060, 0.8, 0.6, L.dark]] };
const SPLIT = 1.690, JOIN = 2.555, g2 = 0.0035;
const MODULE = [[1.052, 1.662], [1.236, 1.662], [1.270, 1.645], [1.290, 1.60], [1.304, 1.48], [1.322, 1.05], [1.312, 0.89], [1.285, 0.815], [1.245, 0.790], [0.978, 0.768], [1.010, 1.20]];
const SCOOP = sym([[0.752, 1.560], [0.800, 1.572], [0.842, 1.604], [0.880, 1.660], [0.892, 1.72]]);
const LAMPS = [[1.179, 1.532, 'amber2'], [1.169, 1.320, 'ruby'], [1.154, 1.110, 'ruby'], [1.137, 0.900, 'white2']];
// Upper end of the rear, where it turns over into the roof.
const topY = s => { const a = Math.abs(s); return mixd(2.935, 2.82, smooth(0.62, 1.42, a)); };

export function rear(b, P, lod, lab) {
  const lo = lod > 0, F = lo ? [] : [...[1, -1].map(g => feature(g > 0 ? ccw(flat(MODULE)) : ccw(MODULE.map(p => [-p[0], p[1], 0])), 0.009, 0.008)), feature(ccw(flat(SCOOP)), 0.010, -0.020)], S = surface(lo ? null : relief(F));
  const s0 = y => ofZ(y > 1.36 ? 6.019 : 6.3585, y), A = lo ? [-1.95, -1.36, -1.27, -1.17, 0, 1.17, 1.27, 1.36, 1.95] : [-1.95, -1.6, ...range(-1.375, -1.155, 0.055), ...range(-1.155, 1.155, 0.33).slice(1, -1), ...range(1.155, 1.375, 0.055), 1.6, 1.95], B = lo ? [0.7, 1.7, 2.5, 2.96] : [0.7, 1.1, 1.6, 2.0, 2.35, 2.6, 2.8, 2.96], grid = plain(A, B);
  const labels = lab.filter(l => l.on === 'rear'), holes = lo ? [] : labels.map(l => poly(rect(Math.min(l.a0, l.a1), Math.max(l.a0, l.a1), l.b0, l.b1)));
  const lay = (loops, m, styles = GAP0) => { b.use(m); const R = lo ? fill(b, S, loops, grid) : creased(b, S, loops, grid, F); if (!lo) dress(b, R, styles); };
  const lx = y => ofX(mixd(0.973, 1.049, (y - 0.76) / 0.92), y), ux = y => ofX(mixd(0.931, 0.982, (y - 1.69) / 0.86), y);
  // corner columns, below and above the split line
  for (const g of [1, -1]) {
    const low = [[lx(0.72) + g2, 0.72, 0], [s0(0.72), 0.72, G], [s0(1.0), 1.0, G], [s0(1.355), 1.355, G], [ofZ(6.019, 1.365), 1.365, G], [s0(SPLIT), SPLIT - g2, G], [lx(SPLIT) + g2, SPLIT - g2, G], [lx(1.2) + g2, 1.2, G]], up = [[ux(SPLIT) + g2, SPLIT + g2, G]]; for (const y of [SPLIT + g2, 2.0, 2.38, 2.42, 2.6, Y.top]) up.push([s0(y), y, G]); for (const t of [0, 0.25, 0.5, 0.75, 1]) { const s = mixd(s0(Y.top), ux(2.9) + g2, t); up.push([s, topY(s), t < 1 ? 0 : G]); } up.push([ux(2.3) + g2, 2.3, G]);
    const M = l => ccw(g > 0 ? l : l.map((p, i) => [-p[0], p[1], l[(i + l.length - 1) % l.length][2]]).reverse().map((p, i, o) => [p[0], p[1], p[2]])); const lampCut = lo ? [] : LAMPS.map(([x, y]) => disc(g * ofX(x, y), y, 0.0985, 20));
    lay(sub([M(low)], ...lampCut, ...holes), L.silver); let U = [M(up)]; if (!lo) U = g > 0 ? sub(U, grille()) : sub(U, ...louvres()); lay(U, L.silver); if (lod < 2) sideVents(b, S, g, lo);
    LAMPS.forEach(([x, y, m]) => lamp(b, S, g * ofX(x, y), y, L[m], lod)); if (lod < 2) { const sr = ofX(1.252, 1.0); padOn(b, S, Math.min(g * (sr - 0.021), g * (sr + 0.021)), Math.max(g * (sr - 0.021), g * (sr + 0.021)), 0.945, 1.055, L.reflR); const s = g * ofX(1.104, 2.73); lampBox(b, S, s - 0.062, s + 0.062, 2.708, 2.752, L.ruby); }
    if (!lo) for (const [x, y] of [[1.079, 2.648], [1.03, 1.808]]) bolt(b, S, g * ofX(x, y), y, 0.0125, -0.003);
  }
  // upper door and the panel with louvres and sign
  const U = sym([[ux(SPLIT) - g2, SPLIT + g2, G], [ux(2.0) - g2, 2.0, G], [ux(2.3) - g2, 2.3, G], [ux(JOIN) - g2, JOIN - g2, G]]), T = (() => { const e = [[ux(JOIN) - g2, JOIN + g2], [ux(2.75) - g2, 2.75], [ux(2.9) - g2, topY(ux(2.9))]], up = [0.6, 0.3, -0.3, -0.6].map(x => [x, topY(x), 0]); return [[...e[0], G], [...e[1], G], [...e[2], 0], ...up, ...e.reverse().map(p => [-p[0], p[1], G])]; })(), slots = [];
  for (const y of [2.665, 2.752, 2.839]) slots.push([-0.900, -0.274, y], [-0.237, 0.215, y]); slots.push([-0.885, -0.274, 2.920 - 0.0]); const SL = slots.map(([a, c, y]) => slot(a, c, y, y > 2.9 ? 0.036 : 0.058)), SIGN = rect(0.243, 0.868, 2.602, 2.915, 0.035);
  lay(sub([flat(U)], ...holes), L.silver); lay(lo ? [flat(T)] : sub([flat(T)], ...SL, outline(SIGN, 0.002, 3).map(p => [p[0], p[1], 7])), L.silver);
  if (lod === 1) { b.use(L.dark); label(b, lift(S, -0.030), -1.2, 1.2, 0.74, 2.86, null, { nu: 2, nv: 2 }); }
  if (lo) { b.use(L.black); for (const q of lod === 2 ? [rect(-0.90, 0.215, 2.665, 2.90)] : slots.map(([a, c, y]) => rect(a, c, y, y + 0.05))) flatFill(b, lift(S, 0.003), [flat(q)], 0.6, 0.2); }
  else { b.use(L.dark); flatFill(b, lift(S, -0.045), [flat(rect(-0.93, 0.235, 2.63, 2.95))], 0.3, 0.1); for (const [a, c, y] of slots) blade(b, S, a - 0.01, c + 0.01, y); }
  sign(b, S, SIGN, lo, lod); if (lod < 2) { for (const x of [-0.184, -0.022, 0.147]) lampBox(b, S, x - 0.063, x + 0.063, 2.884, 2.926, L.ruby); for (const g of [1, -1]) lampBox(b, S, Math.min(g * 0.241, g * 0.726), Math.max(g * 0.241, g * 0.726), 1.729, 1.753, L.brake); if (!lo) camera(b, S, 0, 2.376); } else { b.use(L.ruby); label(b, lift(S, 0.004), -0.25, 0.21, 2.885, 2.925, null); }
  // engine door: scoop, mesh louvres, black strip along the bottom
  const D = sym([[lx(0.715) - g2, 0.715, G], [lx(0.915) - g2, 0.915, G], [lx(1.2) - g2, 1.2, G], [lx(SPLIT) - g2, SPLIT - g2, G]]), rows = [[1.455, 1.507], [1.370, 1.430], [1.284, 1.350], [1.204, 1.270]], cols = [[-0.830, -0.340], [-0.300, 0.303], [0.339, 0.830]], mesh = []; for (const [y0, y1] of rows) for (const [x0, x1] of cols) mesh.push(outline(rect(x0, x1, y0, y1, 0.007), 0, 1).map(p => [p[0], p[1], 7]));
  const strip = poly(rect(-2, 2, 0, 0.912)); lay(sub(sub([flat(D)], strip), ...(lo ? [] : mesh), ...holes), L.silver); lay(sub(and([flat(D)], strip), ...holes), L.trim);
  if (lod < 2) { b.use(L.mesh2); for (const q of mesh) flatFill(b, lift(S, lo ? 0.003 : -0.0055), [q.map(p => [p[0], p[1], 0])], 0.7, 0.3); } else { b.use(L.mesh2); for (const [x0, x1] of cols) flatFill(b, lift(S, 0.004), [flat(rect(x0, x1, 1.204, 1.507))], 9, 9); }
  for (const l of labels) { b.use(l.m); label(b, lo ? lift(S, 0.004) : S, l.a0, l.a1, l.b0, l.b1, l.R, { nu: lo ? 1 : 2, nv: 1 }); }
  if (lod < 2) plate(b, S, P, lo); if (!lo) { for (const g of [1, -1]) bolt(b, S, g * 0.950, 0.985, 0.0125, -0.003); if (P.warn) { b.use(L.sticker); for (const [x, y] of [[0.700, 0.768], [0.990, 1.708]]) label(b, lift(S, 0.0012), x, x + (y > 1 ? 0.165 : 0.170), y, y + 0.068, P.warn); } }
  tailBumper(b, lod); if (!lo) stripes(b); roofEdge(b, lod); for (const sg of [1, -1]) flaps(b, sg, P, lod);
}
const disc = (s, y, r, n) => Array.from({ length: n }, (_, i) => { const w = i / n * Math.PI * 2; return [s + Math.cos(w) * r, y + Math.sin(w) * r, 0]; });
const slot = (a, c, y, h) => outline([[a, y, 0.020], [c, y, 0.020], [c, y + h, 0.012], [a, y + h, 0.012]], 0, 2).map(p => [p[0], p[1], 6]);
function blade(b, S, a, c, y) { b.use(L.silver); const A = range(a, c, 0.22), at = (s, v, h) => { const H = S.at(s, v); return [H[0] + H[3] * h, H[1] + H[4] * h, H[2] + H[5] * h]; }, id = A.map(s => { const p = at(s, y - 0.002, -0.004), q = at(s, y + 0.034, -0.040); return [b.v(...p, 0, 0.72, 0.69), b.v(...q, 0, 0.72, 0.69)]; }); for (let i = 0; i < id.length - 1; i++) { face(b, id[i][0], id[i + 1][0], id[i + 1][1]); face(b, id[i][0], id[i + 1][1], id[i][1]); } }
// Round lamp in its bowl.
function lamp(b, S, s, y, m, lod) {
  if (lod === 2) { b.use(m); label(b, lift(S, 0.004), s - 0.055, s + 0.055, y - 0.055, y + 0.055, null); return; } const n = lod ? 8 : 12, c = r => d => { const q = r - d, o = []; for (let i = 0; i < n; i++) { const w = i / n * Math.PI * 2; o.push([s + Math.cos(w) * q, y + Math.sin(w) * q, -Math.cos(w), -Math.sin(w)]); } return o; };
  if (lod) { ring(b, S, c(0.098), [[0, 0.002, -0.3, 0.95, L.trim], [0.034, 0.004, 0.2, 0.95, L.trim]]); b.use(m); flatFill(b, lift(S, 0.005), [c(0.064)(0).map(p => [p[0], p[1], 0])], 9, 9); return; }
  ring(b, S, c(0.0985), [[-0.0005, -0.001, 0.5, 0.85, L.silver], [0.0255, -0.0150, 0.35, 0.93, L.silver], [0.0300, -0.0105, -0.3, 0.95, L.trim], [0.0345, -0.0130, 0.8, 0.6, L.trim]]);
  ring(b, S, c(0.064), [[0, -0.0125, -0.6, 0.8, m], [0.009, -0.0066, -0.28, 0.95, m], [0.0635, -0.0035, 0, 1, m]]);
}
// Flat marker lamp with a rim.
function lampBox(b, S, a0, a1, y0, y1, m) { const T = { at(s, y) { return S.at(s, y); } }; marker(b, T, a0 - 0.006, a1 + 0.006, y0 - 0.005, y1 + 0.005, L.trim); marker(b, lift(S, 0.0035), a0, a1, y0, y1, m); }
function sign(b, S, R, lo, lod) { if (lod === 2) { b.use(L.black); flatFill(b, lift(S, 0.004), [flat(R)], 9, 9); } else { ring(b, S, R, lo ? [[0, 0, -0.5, 0.9, L.black], [0.004, 0.010, 0, 1, L.black], [0.074, 0.008, 0, 1, L.black]] : [[0.001, -0.006, -1, 0.1, L.black], [0.0015, 0.0060, -0.8, 0.6, L.black], [0.0050, 0.0110, -0.3, 1, L.black], [0.0300, 0.0110, 0.1, 1, L.black], [0.0330, 0.0070, 0.7, 0.7, L.black], [0.0700, 0.0065, 0.1, 1, L.black], [0.0720, 0.0020, 0.9, 0.4, L.black]], lo ? 1 : 3); if (!lo) { b.use(L.steel); for (let i = 0; i < 5; i++) for (const y of [2.6185, 2.8985]) { const H = S.at(0.300 + i * 0.128, y); spinAt(b, [H[0] + H[3] * 0.0108, H[1] + H[4] * 0.0108, H[2] + H[5] * 0.0108], [H[3], H[4], H[5]], 0.0045, 0.002, 6); } } }
  b.use(L.signN); label(b, lift(S, lod ? 0.006 : 0.0025), 0.312, 0.799, 2.669, 2.848, null, { nu: 1, nv: 1 }); }
function camera(b, S, s, y) { const c = d => outline(rect(s - 0.040, s + 0.040, y - 0.050, y + 0.050, 0.022), d, 4); ring(b, S, c, [[0, 0, -1, 0.2, L.white], [0.002, 0.016, -0.7, 0.7, L.white], [0.012, 0.024, -0.2, 1, L.white], [0.0395, 0.026, 0, 1, L.white]]); const H = S.at(s - 0.005, y - 0.008); const o = [H[0] + H[3] * 0.024, H[1] + H[4] * 0.024, H[2] + H[5] * 0.024], n = [H[3], H[4] - 0.3, H[5]]; spinAt(b, o, n, 0.022, 0.006, 12, L.trim); spinAt(b, o.map((v, i) => v + n[i] * 0.006), n, 0.013, 0.006, 10, L.frit); }
function plate(b, S, P, lo) {
  const x0 = -0.158, x1 = 0.148, y0 = 0.900, y1 = 1.050, T = lift(S, 0.010); ring(b, S, rect(x0 - 0.008, x1 + 0.008, y0 - 0.008, y1 + 0.008, 0.006), [[0, 0, -1, 0.1, L.trim], [0.001, 0.0085, -0.5, 0.85, L.trim], [0.012, 0.0085, 0, 1, L.trim]], 1); if (P.plate) { b.use(L.white); label(b, T, x0, x1, y0, y1, P.plate); } else { b.use(L.white); label(b, T, x0, x1, y0, y1, null); }
  if (lo) return; b.use(L.trim); const n = 9, R = [[0, 0.070], [0.012, 0.068], [0.030, 0.056], [0.042, 0.030], [0.045, 0.0]], id = R.map(([h, r]) => Array.from({ length: n }, (_, i) => { const w = i / (n - 1) * Math.PI, H = S.at(-0.005 + Math.cos(w) * r * 0.86, 1.064 + Math.sin(w) * r * 0.62); const k = r / 0.07; return b.v(H[0] + H[3] * h, H[1] + H[4] * h, H[2] + H[5] * h, Math.cos(w) * k, Math.sin(w) * k, 0.3 + (1 - k)); })); for (let k = 0; k < 4; k++) for (let i = 0; i < n - 1; i++) { face(b, id[k][i], id[k][i + 1], id[k + 1][i + 1]); face(b, id[k][i], id[k + 1][i + 1], id[k + 1][i]); }
  { const c = id.map(r => [r[0], r[n - 1]]); for (let k = 0; k < 4; k++) { const q = [c[k][0], c[k][1], c[k + 1][1], c[k + 1][0]].map(i => b.v(b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2], 0, -1, 0)); face(b, q[0], q[1], q[2]); face(b, q[0], q[2], q[3]); } }
}
// Right column: mesh pane high up; left column: three groups of four upright slots.
const grille = () => outline([[ofZ(6.378, 2.63), 2.500, 0.010], [ofZ(6.125, 2.63), 2.515, 0.010], [ofZ(6.125, 2.63), 2.762, 0.010], [ofZ(6.378, 2.63), 2.750, 0.010]], 0, 2).map(p => [p[0], p[1], 7]);
const louvres = () => { const o = []; for (const [y0, y1] of [[1.750, 2.075], [2.093, 2.418], [2.436, 2.758]]) for (let i = 0; i < 4; i++) { const s = -(ofZ(6.392, 2.2) + i * 0.0465); o.push(outline(rect(s - 0.030, s, y0, y1, 0.008), 0, 1).map(p => [p[0], p[1], 6])); } return o; };
function sideVents(b, S, g, lo) { if (g > 0) { b.use(L.mesh2); flatFill(b, lift(S, lo ? 0.002 : -0.0055), [grille().map(p => [p[0], p[1], 0])], 0.05, 9); return; } b.use(L.roofD); for (const q of louvres()) flatFill(b, lift(S, lo ? 0.002 : -0.014), [q.map(p => [p[0], p[1], 0])], 9, 9); }

// ---------------------------------------------------------------- bumper: black, wraps to the sides
const TAIL = [[0, 6.644], [0.40, 6.643], [0.777, 6.640], [0.98, 6.634], [1.10, 6.622], [1.185, 6.597], [1.245, 6.556], [1.282, 6.505], [1.300, 6.445], [1.306, 6.375]];
const PRO = [[-0.6, 0.770], [0.30, 0.768], [0.66, 0.755], [0.90, 0.728], [0.993, 0.685], [1.0, 0.570], [0.965, 0.554], [0.96, 0.500], [0.91, 0.455], [-0.6, 0.442]];
function tailBumper(b, lod) {
  const lo = lod > 0, pr = lod === 2 ? [0, 3, 5, 9].map(i => PRO[i]) : lo ? [0, 2, 4, 5, 6, 8, 9].map(i => PRO[i]) : PRO, o = [0, 0, 0], at = t => { const k = Math.min(TAIL.length - 2, Math.floor(t)), f = t - k, q = j => mixd(TAIL[k][j], TAIL[k + 1][j], f); return [q(0), q(1)]; };
  const piece = (g, t0, t1, n) => { const W = range(t0, t1, (t1 - t0) / n).map(t => { const [x, z] = at(t); bare(Math.min(x, 1.12) + Math.max(0, t - 4) * 0.075, 0.76, o); return { x, z, ix: Math.min(o[0], x - 0.035), iz: Math.min(o[2], z - (t > 7 ? 0 : 0.03)) }; }); b.use(L.bumper); sheet(b, W.length, pr.length, (i, j) => { const w = W[i], k = pr[j][0]; return [g * mixd(w.ix, w.x, k), pr[j][1], mixd(w.iz, w.z, k)]; }, { flip: g > 0 }); for (const [i, m] of [[0, L.dark], [W.length - 1, L.bumper]]) { if (lo && !i) continue; b.use(m); const w = W[i], d = i ? [0, 0, -1] : [-g, 0, 0], id = pr.map(([k, y]) => b.v(g * mixd(w.ix, w.x, k), y, mixd(w.iz, w.z, k), ...d)), c = b.v(g * w.ix, 0.6, w.iz, ...d); for (let j = 0; j < id.length - 1; j++) face(b, c, id[j], id[j + 1]); } };
  for (const g of [1, -1]) if (lo) piece(g, 0, 9, lod === 2 ? 4 : 7); else { piece(g, 2.006, 9, 14); piece(g, 0, 1.994, 2); }
}
// Yellow slants on the black strip along the upper half of the bumper.
function stripes(b) { b.use(L.stripe); const at = (x, k) => { const a = Math.abs(x); let i = 0; while (i < TAIL.length - 2 && a > TAIL[i + 1][0]) i++; const f = (a - TAIL[i][0]) / (TAIL[i + 1][0] - TAIL[i][0]), z = mixd(TAIL[i][1], TAIL[i + 1][1], f), n = (TAIL[i + 1][1] - TAIL[i][1]) / (TAIL[i + 1][0] - TAIL[i][0]), l = Math.hypot(1, n); return b.v(x, mixd(0.573, 0.676, k), z + 0.0022, -n * Math.sign(x || 1) / l, 0, 1 / l); }; for (let i = 0; i < 17; i++) { const x = -1.07 + i * 0.128, id = [at(x + 0.052, 0), at(x + 0.108, 0), at(x + 0.056, 1), at(x, 1)]; face(b, id[0], id[1], id[2]); face(b, id[0], id[2], id[3]); } }
// Where the rear turns over into the roof.
function roofEdge(b, lod) {
  const lo = lod > 0, S1 = ofZ(6.019, 2.82), U = lod === 2 ? [-S1, -1.25, 0, 1.25, S1] : lo ? [-S1, -1.4, -1.2, -0.6, 0, 0.6, 1.2, 1.4, S1] : [-S1, -1.62, ...range(-1.5, -1.0, 0.0833), ...range(-1.0, 1.0, 0.4).slice(1, -1), ...range(1.0, 1.5, 0.0833), 1.62, S1], n = lo ? 3 : 6, p = [0, 0, 0], q = [0, 0, 0]; b.use(L.silver);
  sheet(b, U.length, n, (i, j) => { const s = U[i], a = Math.abs(s), g = Math.sign(s), y0 = topY(s), t = smooth(1.05, S1, a), T = [g * Math.min(a * 0.93, 0.98), mixd(3.000, 2.905, smooth(0.5, 1.5, a)), mixd(6.30, 5.98, t)]; bare(s, y0, p); bare(s, y0 + 0.02, q); const u = q.map((v, k) => (v - p[k]) / 0.02), d = Math.hypot(T[0] - p[0], T[1] - p[1], T[2] - p[2]), h = [T[0] - p[0], 0, T[2] - p[2]], l = Math.hypot(h[0], h[2]) || 1, v = j / (n - 1), k0 = Math.max(0.03, (T[1] - y0) * 0.75), k1 = d * 0.62, A = p.map((w, k) => w + u[k] * k0), B = [T[0] - h[0] / l * k1, T[1], T[2] - h[2] / l * k1], w0 = (1 - v) ** 3, w1 = 3 * (1 - v) ** 2 * v, w2 = 3 * (1 - v) * v * v, w3 = v ** 3; return [0, 1, 2].map(k => w0 * p[k] + w1 * A[k] + w2 * B[k] + w3 * T[k]); }, { flip: true });
  const id = [[-0.98, 2.905, 5.9], [0.98, 2.905, 5.9], [0.98, 2.905, 6.30], [-0.98, 2.905, 6.30]]; b.use(L.silver); const mid = [[-0.98, 2.905, 5.98], [-0.6, 2.985, 6.30], [0, 3.000, 6.30], [0.6, 2.985, 6.30], [0.98, 2.905, 5.98]], fr = [[-0.98, 2.90, 5.9], [-0.6, 2.965, 5.9], [0, 2.975, 5.9], [0.6, 2.965, 5.9], [0.98, 2.90, 5.9]]; void id; for (let i = 0; i < 4; i++) { const k = [mid[i], mid[i + 1], fr[i + 1], fr[i]].map(v => b.v(...v, 0, 1, 0)); face(b, k[0], k[1], k[2]); face(b, k[0], k[2], k[3]); }
}

// ---------------------------------------------------------------- flaps beside the engine, on the side walls
function flaps(b, sg, P, lod) { // behind `bend` the lower edge climbs
  const lo = lod > 0, S = wall(sg, lo), z0 = sg > 0 ? 5.31 : P.grille, z1 = 6.355, bend = sg > 0 ? z0 : 5.415, yb = z => mixd(0.302, sg > 0 ? 0.473 : 0.457, Math.max(0, z - bend) / (z1 - bend)),  low = [z0 + g2, ...(sg > 0 ? [] : [bend]), z1 - g2].map(z => [z, yb(z), 0]), all = [...low, [z1 - g2, 1.355, G], [z0 + g2, 1.355, G]]; all[low.length - 1][2] = G; const cut = [], G1 = sg < 0 ? outline([[5.227, 0.388, 0.012], [6.264, 0.530, 0.012], [6.264, 1.288, 0.012], [5.227, 1.288, 0.012]], 0, 2) : null; if (G1) cut.push(G1.map(p => [p[0], p[1], 7]));
  const small = sg > 0 ? [[5.51, 5.79, 0.636, 0.909, 5.772, 0.79], [5.40, 5.68, 1.018, 1.294, 5.660, 1.16]] : [], gapLoop = (R, d) => outline(rect(...R.slice(0, 4), 0.012), d, 2).map(p => [p[0], p[1], G]); if (!lo) for (const R of small) cut.push(gapLoop(R, -0.0030));
  const put = (loops, styles) => { for (const [lo0, hi, m] of [[-1, Y.red, L.red], [Y.red, 9, L.silver]]) { const q = and(loops, poly(rect(-99, 99, lo0, hi))); if (!q.length) continue; b.use(m); const R = flatFill(b, S, q, lo ? 9 : 0.26, lo ? 9 : 0.24); if (!lo) dress(b, R, styles); } };
  put(sub([ccw(all)], ...cut), GAP0); if (!lo) for (const R of small) { put([gapLoop(R, 0.0002)], GAP0); const c = [R[4], R[5]]; ring(b, S, rect(c[0] - 0.012, c[0] + 0.012, c[1] - 0.030, c[1] + 0.030, 0.010), [[0, 0, -0.5, 0.9, L.black], [0.003, 0.002, 0, 1, L.black], [0.0115, 0.001, 0, 1, L.black]], 2); }
  if (G1) { const T = lift(S, lo ? 0.002 : -0.020), Q = G1.map(p => [p[0], p[1], 0]); if (lo) { for (const [lo0, hi, m] of [[-1, Y.red, L.meshR], [Y.red, 9, L.mesh2]]) { b.use(m); flatFill(b, T, and([Q], poly(rect(-99, 99, lo0, hi))), 9, 9); } }
    else { ring(b, S, d => G1.map((p, i, o) => { const a = o[(i + o.length - 1) % o.length], c = o[(i + 1) % o.length], x = c[0] - a[0], y = c[1] - a[1], l = Math.hypot(x, y) || 1; return [p[0] - y / l * d, p[1] + x / l * d, -y / l, x / l]; }), [[0, -0.003, 1, 0.1, L.dark], [0, -0.046, 1, 0.1, L.dark]]); b.use(L.dark); flatFill(b, lift(S, -0.045), [Q], 9, 9); const n = 9; for (let i = 0; i < n; i++) { const y0 = 0.392 + i * 0.1, m = y0 < 0.70 ? L.slatR : L.slat, to = Math.min(6.260, y0 < 0.53 ? 5.227 + (y0 - 0.388 + 0.05) / 0.137 : 6.260); b.use(m); const Z = [5.231, to], sec = [[y0, -0.016], [y0 + 0.038, -0.006], [y0 + 0.058, -0.010], [y0 + 0.080, -0.034]]; for (let k = 0; k < 3; k++) { const id = Z.map(z => [sec[k], sec[k + 1]].map(([y, h]) => { const nx = 1, ny = k === 0 ? -0.35 : k === 1 ? 0.3 : 1; return b.v(sg * (1.295 + h), y, z, sg * nx, ny, 0); })); for (let j = 0; j < id.length - 1; j++) { face(b, id[j][0], id[j + 1][0], id[j + 1][1]); face(b, id[j][0], id[j + 1][1], id[j][1]); } } } }
    if (!lo) for (const [z, y] of [[5.155, 0.345], [6.30, 0.52], [5.155, 1.31], [6.30, 1.31]]) bolt(b, S, z, y, 0.011, -0.003); }
  else if (!lo) { for (const [z, y] of [[5.36, 0.42], [6.28, 0.57], [6.31, 1.31]]) bolt(b, S, z, y, 0.011, -0.003); if (P.warn) { b.use(L.sticker); label(b, lift(S, 0.0012), 5.610, 5.400, 0.382, 0.460, P.warn); } }
}
void bool; void along; void spinAt;
