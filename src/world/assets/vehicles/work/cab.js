// The low cab of the box truck: skin with its gaps, windscreen, lamps, grille, bumper, roof, back wall, and what one sees inside. Outlines were read from the photograph in the chart of the skin (plan.js). The doors are leaves of their own (door.js).
import { ring, along, lift, flatFill, fill, plain, sub, label, box, tube, sheet, smooth, mixd } from '../bus/mesh.js';
import { lengthwise } from '../bus/front.js';
import { bend } from '../bus/gear.js';
import { CAB, BUMPER, FA, cabX, cabBack } from './plan.js';
import { L, W } from './look.js';
import { G, GAPS, dress, quad, wallX, across, loop, flag, flip, both, patch, pad, pocket, turnedAt } from './tools.js';

const J = 0.0026, YR = 2.17; // half a gap; upper edge of the skin, from there on the roof curves over
const S0 = CAB.surface(), SK = CAB.surface((s, y) => 0.0005 * Math.sin(s * 5.1 + y * 2.3) + 0.0003 * Math.sin(y * 13.0 - s * 7.7)), sz = (z, y) => CAB.ofZ(FA + z, y); // SK: the same with the faint waves of pressed sheet
const COLS = [[0, 0.3, 0.6, 0.72, 0.80, 0.87, 0.94, 1.01, 1.08, 1.16, 1.25, 1.62, 1.95, 2.32], [0, 0.5, 0.76, 0.90, 1.04, 1.20, 1.7, 2.32]], ROWS = [[0.50, 0.68, 0.97, 1.15, 1.30, 1.36, 1.42, 1.50, 1.60, 1.80, 2.0, 2.10, 2.18], [0.50, 0.97, 1.30, 1.42, 1.60, 2.0, 2.18]];
const wide = A => [...A.slice(1).map(s => -s).reverse(), ...A], GRID = [0, 1].map(l => plain(wide(COLS[l]), ROWS[l]));
export const HALF = [0, 1].map(l => plain(COLS[l].filter(s => s > 0.7), ROWS[l]));
export { S0, SK, sz, J, SB, WIND, LAMP, RO, YR };
// Where the wheel opening cuts the door, and its outline (right side), counter-clockwise.
export const ARCH = [[-0.505, 0.560], [-0.440, 0.665], [-0.362, 0.765], [-0.285, 0.837], [-0.204, 0.895], [-0.100, 0.932], [0.020, 0.947], [0.195, 0.950]];
export const DOOR = [[1.027, 0.560], ...ARCH.map(([z, y]) => [sz(z, y), y]), ...[[0.197, 1.30], [0.200, 1.65], [0.200, 1.95], [0.188, 2.040], [0.155, 2.108], [0.105, 2.143], [0.050, 2.154], [-0.300, 2.155]].map(([z, y]) => [sz(z, y), y]), [1.020, 2.152], [0.985, 2.138], [0.972, 2.100], [0.972, 1.980], [0.988, 1.660], [0.992, 1.530], [1.012, 1.300], [1.033, 0.970]];
const gate = (g, d) => flip(along(DOOR)(d).map(p => [p[0], p[1], G]), g);
const WIND = both([[0.55, 1.398, 3, 1, 2], [0.925, 1.450, 0.15, 1, 7], [0.915, 1.75, 3, 1, 2], [0.885, 2.158, 0.075, 1, 6], [0.45, 2.166, 3, 1, 2]]);
const LAMP = [[0.612, 0.698], [0.949, 0.696], [0.955, 0.90], [0.961, 1.03], [0.958, 1.168], [0.925, 1.180], [0.850, 1.176], [0.770, 1.112], [0.700, 1.032], [0.664, 1.008], [0.648, 0.90]].map(p => [p[0], p[1], 0]);

const LAMPCUT = [[0.58, 0.692, 0], [0.949, 0.692, 0], ...LAMP.slice(2, 9), [0.690, 1.012, 0], [0.664, 1.006, 0], [0.6500, 0.967, 0], [0.58, 0.960, 0]]; // reaches past the grille's edge, so that no sliver of paint stays there

function skin(b, lod) {
  const lo = lod > 0, grid = GRID[lod], paint = (loops, m = W.coat) => { if (!loops.length) return; b.use(m); const R = fill(b, SK, loops, grid); if (!lo) dress(b, R, GAPS); }, seg = lo ? 2 : 4, wind = loop(WIND, 0.004, seg), e = y => sz(cabBack(y) - FA - 0.05, y);
  // pillars, the strip over the doors and the posts behind them, in one piece
  const up = (lo ? [0.952, 1.80, 2.05, YR] : [0.952, 1.4, 1.80, 1.95, 2.05, 2.12, YR]).map(y => [e(y), y, 0]), outer = [...up, ...up.slice().reverse().map(p => [-p[0], p[1], 0])];
  paint(sub([outer], gate(1, -J), gate(-1, -J), flag([[-1.2, 0.4], [1.2, 0.4], [1.2, 1.5145], [-1.2, 1.5145]]), wind));
  for (const g of [1, -1]) paint(sub([flip(flag([[0.605, 0.655], [1.2, 0.655], [1.2, 1.5095], [0.80, 1.5095], [0.768, 1.4465], [0.658, 1.3265], [0.6505, 0.967]]), g)], gate(g, -J), flip(LAMPCUT, g), wind));
  paint([flag([[-0.6455, 0.967 + J], [0.6455, 0.967 + J], [0.6530, 1.3235], [-0.6530, 1.3235]])]);
  paint(sub([flag([[-0.6560, 1.3285], [0.6560, 1.3285], [0.7650, 1.4490], [-0.7650, 1.4490]])], wind));
  if (lo) { b.use(L.dark); for (const g of [1, -1]) { const D = along(DOOR), P = [D(-0.003), D(0.003)].map(Q => Q.map(p => { const H = S0.at(g * p[0], p[1]); return b.v(H[0] + H[3] * 0.001, H[1], H[2] + H[5] * 0.001, H[3], H[4], H[5]); })), n = DOOR.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (g > 0) b.q(P[0][i], P[0][j], P[1][j], P[1][i]); else b.q(P[0][i], P[1][i], P[1][j], P[0][j]); } } patch(b, S0, -0.65, 0.65, 1.3245, 1.3295, L.dark, 0.0008, { nu: 4 }); }
  // jamb round each door: a rebate for its edge, then the painted return
  for (const g of [1, -1]) { const D = along(DOOR), C = g > 0 ? D : d => D(d).slice().reverse().map(p => [-p[0], p[1], -p[2], p[3]]); ring(b, S0, C, lo ? [[-0.004, -0.004, 0.2, 0.9, L.dark], [0.006, -0.050, 0.9, 0.2, W.coat, 90]] : [[-0.010, -0.0085, 0.1, 1, L.dark], [0.004, -0.0085, 0.4, 0.9, L.dark], [0.006, -0.018, 0.9, 0.3, W.coat, 100], [0.020, -0.020, 0.2, 1, W.coat, 100], [0.024, -0.024, 0.9, 0.3, L.rubber], [0.026, -0.075, 0.95, 0.1, W.trimG, 60]]); }
  // slot of the ventilation at the windscreen pillar
  for (const g of [1, -1]) if (!lo) pad(b, S0, [[0.918, 1.733, 0.010], [0.940, 1.731, 0.010], [0.944, 1.882, 0.010], [0.922, 1.884, 0.010]].map(p => [p[0] * g, p[1], p[2]])[g > 0 ? 'slice' : 'reverse'](), 0.003, W.plastic, { r: 0.004 }); else patch(b, S0, g * 0.931 - 0.011, g * 0.931 + 0.011, 1.733, 1.882, W.plastic);
  // windscreen: rubber, black print, glass
  ring(b, S0, WIND, lo ? [[0, -0.002, -0.6, 0.8, L.seal], [0.012, 0.005, 0, 1, L.seal], [0.018, 0.001, 0.6, 0.8, L.frit], [0.044, 0.0005, 0, 1, L.frit]] : [[0, -0.004, -0.9, 0.4, L.dark], [0.003, 0.003, -0.6, 0.8, L.seal], [0.010, 0.0055, 0, 1, L.seal], [0.0160, 0.0030, 0.6, 0.8, L.seal], [0.0175, 0.0004, 0, 1, L.frit], [0.034, 0.0004, 0, 1, L.frit], [0.047, 0.0002, 0, 1, L.frit]], seg);
  b.use(L.clear); fill(b, lift(S0, -0.0004), [loop(WIND, 0.0465, seg)], grid);
}

// ---------------------------------------------------------------- lamps: a clear cover over three chambers
function lamps(b, lod) {
  const lo = lod > 0; for (const g of [1, -1]) {
    const C = g > 0 ? along(LAMP) : d => along(LAMP)(d).slice().reverse().map(p => [-p[0], p[1], -p[2], p[3]]), P = (s, y, h) => { const H = S0.at(g * s, y); return [H[0] + H[3] * h, H[1] + H[4] * h, H[2] + H[5] * h]; }, N = (s, y) => { const H = S0.at(g * s, y); return [H[3], H[4], H[5]]; }, F = d => flip(along(LAMP)(d).map(p => [p[0], p[1], 0]), g);
    if (lo) { b.use(W.bezelG, 105); fill(b, lift(S0, -0.004), [F(0.001)], GRID[1]); const [a, c] = g > 0 ? [0.70, 0.92] : [-0.92, -0.70]; patch(b, S0, a, c, 0.725, 0.885, W.beamT, 0.001); patch(b, S0, a, c, 0.915, 0.995, W.bowlG, 0.001); patch(b, S0, g * 0.82 - 0.02, g * 0.82 + 0.02, 0.935, 0.975, L.amberC, 0.003); continue; }
    ring(b, S0, C, [[-0.003, -0.0085, 0.2, 0.9, L.dark], [0.001, -0.0085, -1, 0.1, L.dark], [0.0012, 0.0000, -0.8, 0.6, W.bezelG], [0.0040, 0.0010, 0, 1, W.bezelG], [0.0055, -0.001, 0.8, 0.5, W.bezelG], [0.010, -0.046, 0.95, 0.2, W.bezelG, 90]]); b.use(W.bowlG, 80); fill(b, lift(S0, -0.045), [F(0.009)], GRID[0]);
    const bar = (y, s0, s1, w = 0.007) => lengthwise(b, S0, g > 0 ? s0 : -s1, g > 0 ? s1 : -s0, [[y - w, -0.045], [y - w * 0.8, -0.006], [y - w * 0.4, -0.003], [y + w * 0.4, -0.003], [y + w * 0.8, -0.006], [y + w, -0.045]], W.bezelG, [0.72, 0.80, 0.87].map(s => s * g).sort((x, y) => x - y)); bar(0.899, 0.660, 0.945); bar(1.012, 0.690, 0.950);
    // low beam: a lens in a dark cup, framed by the light guide
    const c = P(0.785, 0.833, -0.020), n = [N(0.70, 0.83)[0] * 0.5, 0, -1]; turnedAt(b, c, n, [[-0.020, 0.052], [0.004, 0.050], [0.006, 0.046], [-0.004, 0.037]], 16, L.chrome2); turnedAt(b, c, n, [[-0.004, 0.037], [-0.006, 0.034]], 16, L.dark); turnedAt(b, c, n, [[-0.006, 0.034], [0.004, 0.030], [0.011, 0.020], [0.014, 0]], 16, W.beamT);
    b.use(W.guide); tube(b, bend([[0.690, 0.790], [0.700, 0.736], [0.890, 0.732], [0.915, 0.872]].map(([s, y]) => P(s, y, -0.016)), 0.022, 3), 0.0085, 6, [0, 1, 0]); b.use(L.chrome2, 110); label(b, lift(S0, -0.040), g > 0 ? 0.640 : -0.735, g > 0 ? 0.735 : -0.640, 0.712, 0.888, null, { nu: 2 });
    // turn signal in its bowl
    const q = P(0.815, 0.955, -0.006), m = [N(0.80, 0.95)[0] * 0.7, 0, -1]; turnedAt(b, q, m, [[0.000, 0.046], [-0.014, 0.036], [-0.026, 0.020], [-0.030, 0.012]], 14, L.chrome2); turnedAt(b, q, m, [[-0.030, 0.011], [-0.010, 0.011], [-0.002, 0.007], [0, 0]], 8, L.amberC); for (const [s0, s1] of [[0.672, 0.762], [0.868, 0.940]]) { b.use(L.chrome2, 118); label(b, lift(S0, -0.030), g > 0 ? s0 : -s1, g > 0 ? s1 : -s0, 0.914, 0.998, null); }
    // upper chamber: matt panel under a ribbed arc
    b.use(W.bezelG, 122); fill(b, lift(S0, -0.026), [flip([[0.700, 1.020, 0], [0.950, 1.020, 0], [0.950, 1.128, 0], [0.862, 1.126, 0], [0.790, 1.080, 0], [0.735, 1.030, 0]], g)], GRID[0]); b.use(W.guide); tube(b, [[0.682, 1.024], [0.735, 1.075], [0.790, 1.118], [0.850, 1.150], [0.905, 1.157], [0.944, 1.153]].map(([s, y]) => P(s, y, -0.013)), 0.010, 6, [0, 1, 0]);
    b.use(L.lens); fill(b, lift(S0, 0.0008), [F(0.0045)], GRID[0]);
  }
}

// ---------------------------------------------------------------- grille: two bright bars that spread into forks at their ends, dark behind
const SLOTS = [[[-0.300, 0.901], [0.305, 0.901], [0.405, 0.958], [-0.395, 0.958]], [[-0.292, 0.774], [0.297, 0.774], [0.362, 0.834], [-0.352, 0.834]]], FORK = [[[0.500, 0.891], [0.614, 0.922], [0.614, 0.955], [0.535, 0.955]], [[0.478, 0.801], [0.612, 0.786], [0.614, 0.862], [0.510, 0.853]]];
function grille(b, lod) {
  const lo = lod > 0, H = [...SLOTS, ...FORK, ...FORK.map(P => P.map(p => [-p[0], p[1]]).reverse())], hole = H.map(P => loop(P.map(p => [p[0], p[1], 0.007]), 0, lo ? 1 : 2)), grid = GRID[lod], face = [[-0.622, 0.744, 0], [0.622, 0.744, 0], [0.646, 0.961, 0], [-0.646, 0.961, 0]];
  b.use(W.slot); fill(b, lift(S0, -0.055), [[[-0.66, 0.655, 0], [0.66, 0.655, 0], [0.66, 0.975, 0], [-0.66, 0.975, 0]]], grid); b.use(W.chromeG); const R = fill(b, lift(S0, 0.004), sub([lo ? face : flag(face)], ...hole.map(h => lo ? h : flag(h))), grid); if (!lo) dress(b, R, { [G]: [[0.0010, -0.0015, 0.7, 0.7, W.chromeG], [0.0045, -0.030, 0.95, 0.2, W.chromeG]] });
  if (lo) return; b.use(W.plasticL); for (let i = 0; i < 13; i++) { const s = -0.33 + i * 0.055; label(b, lift(S0, -0.030), s - 0.004, s + 0.004, 0.778, 0.832, null); } for (let i = 0; i < 4; i++) label(b, lift(S0, -0.026), -0.385, 0.385, 0.906 + i * 0.013, 0.911 + i * 0.013, null, { nu: 4 });
}

// ---------------------------------------------------------------- bumper, step and the black parts under the door
const SB = BUMPER.surface(), BC = [[0, 0.5, 0.82, 0.88, 0.94, 1.00, 1.06, 1.13], [0, 0.82, 0.94, 1.06, 1.13]];
function bumper(b, lod, at) {
  const lo = lod > 0, e = 1.112, grid = plain(wide(BC[lod]), [0.44, 0.56, 0.70]), hole = [-1, 1].map(g => [[g * 0.4605 - 0.0845, 0.525, 0.010], [g * 0.4605 + 0.0845, 0.525, 0.010], [g * 0.4605 + 0.0845, 0.622, 0.010], [g * 0.4605 - 0.0845, 0.622, 0.010]]); b.use(W.coat); fill(b, SB, sub([[[-e, 0.472, 0], [e, 0.472, 0], [e, 0.657, 0], [-e, 0.657, 0]]], ...hole.map(h => loop(h, 0, lo ? 1 : 3))), grid);
  const A = wide(BC[lod]); lengthwise(b, SB, -e, e, lo ? [[0.657, 0], [0.678, -0.018], [0.686, -0.115]] : [[0.657, 0], [0.668, -0.003], [0.6755, -0.011], [0.6790, -0.024], [0.6850, -0.115]], W.coat, A); lengthwise(b, SB, -e, e, lo ? [[0.452, -0.030], [0.472, 0]] : [[0.4540, -0.045], [0.4520, -0.014], [0.4600, -0.003], [0.472, 0]], W.coat, A);
  for (const h of hole) pocket(b, SB, h, lo ? 0.03 : 0.075, W.slot, W.slot, { seg: lo ? 1 : 3, r: 0.006 }); for (const g of [1, -1]) { quad(b, [[g * 1.0105, 0.456, FA - 0.985], [g * 1.0105, 0.677, FA - 0.985], [g * 0.86, 0.677, FA - 0.985], [g * 0.86, 0.456, FA - 0.985]], [0, 0, 1]);
    if (!lo) { const C = [[g * 0.727 - 0.085, 0.541, 0.012], [g * 0.727 + 0.085, 0.541, 0.012], [g * 0.727 + 0.085, 0.624, 0.012], [g * 0.727 - 0.085, 0.624, 0.012]]; ring(b, SB, C, [[-0.002, 0.0004, 0.5, 0.86, W.coat, 104], [0.004, -0.004, 0.8, 0.6, W.coat, 84], [0.007, -0.012, 0.8, 0.6, W.coat, 84]], 3); b.use(W.coat, 92); flatFill(b, lift(SB, -0.012), [loop(C, 0.006, 3)], 9, 9); b.s = 118; lengthwise(b, SB, g * 0.727 - 0.076, g * 0.727 + 0.076, [0, 1, 2].flatMap(i => [[0.5480 + i * 0.024, -0.012], [0.5520 + i * 0.024, -0.0010], [0.5650 + i * 0.024, -0.0010], [0.5700 + i * 0.024, -0.012]]), W.coat, []); b.s = 128; }
    // step under the door, with a reflector
    const x = 0.955; if (lo) { b.use(W.plastic); box(b, g * x, 0.521, FA - 0.755, 0.10, 0.066, 0.43); } else { b.use(W.plastic); box(b, g * x, 0.521, FA - 0.755, 0.10, 0.066, 0.43, 0.010); pad(b, wallX(g, 1.005), [[FA - 0.895, 0.519, 0.003], [FA - 0.720, 0.519, 0.003], [FA - 0.720, 0.547, 0.003], [FA - 0.895, 0.547, 0.003]], 0.004, L.reflA, { r: 0.002, seg: 1 }); } }
  if (lo) { patch(b, SB, 0.302, -0.003, 0.472, 0.624, W.tapeW, 0.004, { nu: 1 }); return; } b.use(W.plastic); label(b, lift(SB, 0.0025), 0.312, -0.013, 0.464, 0.632, null, { nu: 2 }); b.use(L.white); label(b, lift(SB, 0.0065), 0.302, -0.003, 0.472, 0.624, at('plate'), { nu: 2 });
}
// Lip and housing of the wheel opening, the guard behind the wheel.
function arches(b, lod) {
  const lo = lod > 0, P = (lo ? ARCH.filter((_, i) => i % 2 === 0 || i === ARCH.length - 1) : ARCH).map(([z, y]) => [z, y]); P.push([0.330, 0.950]); const n = P.length, N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(n - 1, i + 1)], x = c[0] - a[0], y = c[1] - a[1], l = Math.hypot(x, y); return [y / l, -x / l]; });
  const rows = lo ? [[-0.003, 0.004, L.arch], [0.017, 0.012, L.arch], [0.021, -0.02, L.arch], [0.014, -0.50, W.dirt]] : [[-0.003, -0.002, W.plastic], [-0.001, 0.009, W.plastic], [0.008, 0.0135, W.plastic], [0.017, 0.010, W.plastic], [0.021, 0.000, W.plastic], [0.014, -0.006, L.arch], [0.012, -0.50, W.dirt]];
  for (const g of [1, -1]) { for (let k = 0; k < rows.length - 1; k++) { const [d0, h0] = rows[k], [d1, h1, m] = rows[k + 1], l = Math.hypot(d1 - d0, h1 - h0) || 1, nh = (d1 - d0) / l, nd = -(h1 - h0) / l; b.use(m, h1 < -0.1 ? 70 : 128); const id = [rows[k], rows[k + 1]].map(([d, h]) => P.map((p, i) => { const y = p[1] + N[i][1] * d, z = p[0] + N[i][0] * d; return b.v(g * (cabX(y) - (i === 0 ? 0.018 : 0) + h), y, FA + z, g * nh, N[i][1] * -nd, N[i][0] * -nd); })); for (let i = 0; i < n - 1; i++) { const q = [id[0][i], id[0][i + 1], id[1][i + 1], id[1][i]]; if (g > 0) b.q(...q); else b.q(q[0], q[3], q[2], q[1]); } }
    b.use(W.dirt, 90); box(b, g * 0.50, 0.75, FA - 0.10, 0.02, 0.42, 0.86); quad(b, [[g * 0.99, 0.560, FA - 0.52], [g * 0.50, 0.560, FA - 0.52], [g * 0.50, 0.95, FA - 0.40], [g * 0.99, 0.95, FA - 0.40]], [0, -0.2, 1]);
    b.use(W.plastic, 90); const T = [[0.330, 0.950], [0.395, 0.86], [0.435, 0.70], [0.445, 0.48], [0.440, 0.215]].map(([z, y]) => [FA + z, y]); for (const s of [1, -1]) { const Q = s > 0 ? T : T.map(([z, y]) => [z - 0.012, y]).reverse(); across(b, Q.slice().reverse(), g > 0 ? 0.68 : -1.005, g > 0 ? 1.005 : -0.68, W.plastic); } }
}

// ---------------------------------------------------------------- roof with its five lamps, back wall
const frontAt = x => FA - 0.850 + 0.13 * x * x + (Math.abs(x) > 0.70 ? 1.1 * (Math.abs(x) - 0.70) ** 2 : 0), rearAt = cabBack(YR); // where the skin's upper edge lies in front and behind: there the crown has run out
const crown = (x, z) => (0.026 * Math.max(0, 1 - (x / 0.92) ** 2) + 0.016 * smooth(0.73, 0.62, Math.abs(x))) * smooth(0.0, 0.26, Math.min(z - frontAt(x), rearAt - z)), RO = { at(x, z) { const e = 0.01, nx = (crown(x - e, z) - crown(x + e, z)) / (2 * e), nz = (crown(x, z - e) - crown(x, z + e)) / (2 * e), l = 1 / Math.hypot(nx, 1, nz); return [x, YR + crown(x, z), z, nx * l, l, nz * l]; } };
function roof(b, lod) {
  const lo = lod > 0, o = [0, 0, 0], X = cabX(YR), zb = cabBack(YR), S = (lo ? [0, 0.5, 0.78, 0.95, 1.10] : [0, 0.35, 0.62, 0.76, 0.84, 0.92, 1.00, 1.08, 1.16]).map(s => { CAB.bare(s, YR, o); return [o[0], o[2]]; }), side = [...S, [X, zb - 0.05], ...(lo ? [] : [[X - 0.015, zb - 0.015]]), [X - 0.05, zb]], P = [...side, ...side.slice(1).reverse().map(([x, z]) => [-x, z])].map(p => [p[0], p[1], 0]), C = along(P);
  ring(b, RO, C, lo ? [[0, 0, -1, 0.1, W.coat], [0.022, 0.034, -0.55, 0.84, W.coat], [0.085, 0.050, -0.05, 1, W.coat]] : [[0, 0, -1, 0.05, W.coat], [0.006, 0.018, -0.85, 0.50, W.coat], [0.022, 0.034, -0.55, 0.84, W.coat], [0.050, 0.045, -0.25, 0.97, W.coat], [0.090, 0.050, -0.05, 1, W.coat]]);
  b.use(W.coat); const T = lift(RO, 0.050), z1 = zb - 0.05, Xs = lo ? [-0.90, -0.67, 0, 0.67, 0.90] : [-0.90, -0.80, -0.73, -0.675, -0.62, -0.3, 0, 0.3, 0.62, 0.675, 0.73, 0.80, 0.90]; fill(b, T, [C(lo ? 0.085 : 0.090).map(p => [p[0], p[1], 0])], plain(Xs, lo ? [FA - 0.95, FA - 0.62, z1 - 0.2, FA + 0.4] : [FA - 0.95, FA - 0.74, FA - 0.68, FA - 0.60, FA - 0.54, FA - 0.30, z1 - 0.22, z1 - 0.10, FA + 0.4]));
  for (const x of [-0.86, -0.18, 0, 0.18, 0.86]) { const y = T.at(x, FA - 0.585)[1], c = [x, y - 0.002, FA - 0.585]; if (lo) { b.use(L.amberC); box(b, c[0], c[1] + 0.022, c[2], 0.044, 0.044, 0.05); continue; } turnedAt(b, c, [0, 1, 0], [[0, 0.031], [0.010, 0.030], [0.012, 0.027]], 9, W.plastic); turnedAt(b, c, [0, 1, -0.1], [[0.010, 0.0275], [0.028, 0.026], [0.042, 0.018], [0.047, 0]], 9, W.amberB); }
  // back wall with its window, rounded posts beside it
  const BK = { at(x, y) { const e = 0.004, d = (cabBack(y + e) - cabBack(y - e)) / (2 * e), l = 1 / Math.hypot(1, d); return [x, y, cabBack(y), 0, -d * l, l]; } }, ys = lo ? [0.952, 1.80, 2.05, YR] : [0.952, 1.4, 1.80, 1.92, 2.02, 2.10, YR], R = ys.map(y => [cabX(y) - 0.05, y, 0]), win = [[-0.62, 1.745, 0.05], [0.62, 1.745, 0.05], [0.62, 2.035, 0.05], [-0.62, 2.035, 0.05]];
  b.use(W.coat, 110); fill(b, BK, sub([[...R, ...R.slice().reverse().map(p => [-p[0], p[1], 0])]], loop(win, 0, 2)), plain([-1, 0.01, 1], ys.map((y, i) => i ? i === ys.length - 1 ? y + 0.01 : y : y - 0.01))); if (!lo) ring(b, BK, win, [[-0.004, 0, 0, 1, L.seal], [0.006, 0.006, 0, 1, L.seal], [0.020, 0.001, 0.6, 0.8, L.seal]], 2); b.use(L.clear); flatFill(b, lift(BK, -0.002), [loop(win, lo ? 0 : 0.016, 2)], 9, 0.1);
  const n = lo ? 2 : 4; for (const g of [1, -1]) { b.use(W.coat, 118); sheet(b, n + 1, ys.length, (i, j) => { const w = i / n * Math.PI / 2, y = ys[j]; return [g * (cabX(y) - 0.05 + 0.05 * Math.cos(w)), y, cabBack(y) - 0.05 + 0.05 * Math.sin(w)]; }, { flip: g > 0 }); }
  b.use(W.dirt); quad(b, [[-0.95, 0.952, cabBack(1)], [0.95, 0.952, cabBack(1)], [0.95, 0.952, FA - 0.40], [-0.95, 0.952, FA - 0.40]], [0, -1, 0]); quad(b, [[-0.98, 0.70, FA - 0.52], [0.98, 0.70, FA - 0.52], [0.80, 0.70, FA - 1.06], [-0.80, 0.70, FA - 1.06]], [0, -1, 0]);
  b.use(W.plastic); if (!lo) { box(b, 0.86, 1.48, FA + 0.400, 0.13, 1.02, 0.115, 0.02); box(b, 0.86, 2.02, FA + 0.395, 0.17, 0.14, 0.135, 0.02); } else box(b, 0.86, 1.52, FA + 0.400, 0.14, 1.12, 0.12); // air intake behind the cab
}

// ---------------------------------------------------------------- wipers, aerial
function wipers(b, lod) {
  const P = (s, y, h) => { const H = S0.at(s, y); return [H[0] + H[3] * h, H[1] + H[4] * h, H[2] + H[5] * h]; }; for (const [p, e, q, r] of [[[-0.688, 1.385], [-0.400, 1.450], [0.055, 1.432], [-0.500, 1.470]], [[0.122, 1.378], [0.430, 1.462], [0.735, 1.525], [0.235, 1.455]]]) {
    b.use(W.plastic); if (lod) { tube(b, [P(...p, 0.03), P(...e, 0.034)], 0.007, 3, null, { caps: false }); tube(b, [P(...r, 0.022), P(...e, 0.022), P(...q, 0.022)], 0.007, 3, null, { caps: false }); continue; }
    turnedAt(b, P(...p, -0.002), [0, 0.35, -1], [[0, 0.021], [0.030, 0.019], [0.036, 0.012], [0.037, 0]], 9, W.plastic); tube(b, [P(...p, 0.028), P(mixd(p[0], e[0], 0.35), mixd(p[1], e[1], 0.35), 0.040), P(...e, 0.034)], 0.0065, 5, null, { scale: [1.4, 1.2, 0.8] }); const n = 7, B = Array.from({ length: n }, (_, i) => { const t = i / (n - 1), s = mixd(r[0], q[0], t), k = 4 * t * (1 - t); return P(s, mixd(r[1], q[1], t) + 0.012 * k, 0.016 + 0.004 * k); }); tube(b, B, 0.0060, 4, [0, 1, 0], { scale: B.map((_, i) => i === 0 || i === n - 1 ? 0.5 : 1) }); b.use(L.rubber); tube(b, B.map(([x, y, z]) => [x, y - 0.002, z + 0.009]), 0.0042, 3);
  } if (!lod) { b.use(W.plastic); const a = P(-1.03, 2.128, 0.004); turnedAt(b, a, [-0.6, 0.7, 0], [[0, 0.016], [0.018, 0.013], [0.022, 0]], 8, W.plastic); tube(b, [[a[0] - 0.008, a[1] + 0.016, a[2] - 0.03], [a[0] - 0.012, a[1] + 0.022, a[2] + 0.10], [a[0] - 0.006, a[1] + 0.030, a[2] + 0.44]], 0.0065, 5, null, { scale: [1.4, 1, 0.6] }); }
}

// ---------------------------------------------------------------- inside
export const SEATS = { y: 1.230, z: -0.17, x: [-0.53, 0.53], floor: 0.785 };
function inside(b, lod) {
  const lo = lod > 0, z = v => FA + v, skinZ = (x, y) => S0.at(CAB.ofX(x, y), y)[2]; b.use(W.mat, 60); quad(b, [[-0.96, SEATS.floor, z(-0.90)], [0.96, SEATS.floor, z(-0.90)], [0.96, SEATS.floor, z(-0.42)], [-0.96, SEATS.floor, z(-0.42)]], [0, 1, 0]); quad(b, [[-0.96, SEATS.floor, z(-0.42)], [0.96, SEATS.floor, z(-0.42)], [0.96, 1.02, z(-0.40)], [-0.96, 1.02, z(-0.40)]], [0, 0, -1]); quad(b, [[-0.96, 1.02, z(-0.40)], [0.96, 1.02, z(-0.40)], [0.96, 1.02, z(0.30)], [-0.96, 1.02, z(0.30)]], [0, 1, 0]);
  // dashboard: its front edge follows the windscreen
  const xs = lo ? [-0.93, -0.75, 0, 0.75, 0.93] : [-0.93, -0.84, -0.72, -0.4, 0, 0.4, 0.72, 0.84, 0.93], sec = [[-1.10, 1.415], [-0.95, 1.440], [-0.80, 1.462], [-0.745, 1.452], [-0.720, 1.410], [-0.735, 1.300], [-0.745, 1.120], [-0.800, 1.050], [-0.95, 1.030]]; b.use(W.dash, 100); sheet(b, xs.length, sec.length, (i, j) => { const x = xs[i], [q, y] = sec[j]; return [x, y, Math.max(z(q), skinZ(x, y) + 0.02)]; });
  if (!lo) { b.use(W.dash, 96); box(b, -0.53, 1.468, z(-0.815), 0.46, 0.090, 0.17, 0.035, 2); const F = { at: (x, y) => [x, y, z(-0.7295) - (1.468 - y) * 0.1, 0, 0.1, 0.995] }; b.use(W.dialG); label(b, F, -0.715, -0.345, 1.436, 1.500, null); b.use(W.trimL, 90); for (const x of [-0.62, -0.44]) turnedAt(b, F.at(x, 1.468).slice(0, 3), [0, 0.1, 1], [[0.0015, 0.030], [0.0025, 0.026], [0.0015, 0.024]], 12, W.trimL); b.use(W.dialG); quad(b, [[-0.15, 1.27, z(-0.728)], [0.15, 1.27, z(-0.728)], [0.15, 1.385, z(-0.717)], [-0.15, 1.385, z(-0.717)]], [0, 0, 1]); b.use(W.trimG, 90); for (const x of [-0.24, 0.24, -0.86, 0.86]) { pocket(b, { at: (u, v) => [u, v, z(-0.7305) + (v - 1.30) * 0.09, 0, 0, 1] }, [[x - 0.055, 1.300, 0.010], [x + 0.055, 1.300, 0.010], [x + 0.055, 1.370, 0.010], [x - 0.055, 1.370, 0.010]], 0.02, W.trimG, W.slot, { seg: 1, s: 90 }); } }
  // steering wheel, flat as in every cab over the engine
  const c = [-0.53, 1.500, z(-0.645)], t = 30 * Math.PI / 180, u = [0, Math.sin(t), -Math.cos(t)], on = (w, r, h = 0) => [c[0] + Math.cos(w) * r, c[1] + Math.sin(w) * r * u[1] + h * Math.cos(t), c[2] + Math.sin(w) * r * u[2] + h * Math.sin(t)], n = lo ? 10 : 22; b.use(L.trim, 100); tube(b, Array.from({ length: n }, (_, i) => on(i / n * 6.28319, 0.205)), 0.0145, lo ? 3 : 6, [0, 1, 0.5], { loop: true }); for (const w of [0.12, 3.02, 4.71]) tube(b, [on(w, 0.200), on(w, 0.10, -0.018), on(w, 0.03, -0.025)], 0.013, lo ? 3 : 4); if (!lo) turnedAt(b, on(0, 0, -0.045), [0, Math.cos(t), Math.sin(t)], [[0, 0.060], [0.030, 0.062], [0.036, 0.050], [0.038, 0]], 12, L.trim); tube(b, [on(0, 0, -0.04), [-0.53, 1.12, z(-0.86)], [-0.53, 0.80, z(-0.95)]], 0.035, lo ? 4 : 8);
  // seats: a driver's seat, a bench of two beside it
  const lean = 0.27, back = (x, w, h, y0, d, m) => { const q = lo ? 0 : 0.045, k = b.nv; b.use(m, 84); box(b, 0, 0, 0, w, h, d, q, 2); for (let i = k; i < b.nv; i++) { const j = i * 3, y = b.P[j + 1], zz = b.P[j + 2], ny = b.N[j + 1], nz = b.N[j + 2], cs = Math.cos(lean), sn = Math.sin(lean); b.P[j] += x; b.P[j + 1] = y0 + (y * cs - zz * sn); b.P[j + 2] = z(-0.005) + (y0 - 1.24) * Math.tan(lean) + 0.055 + (zz * cs + y * sn); b.N[j + 1] = ny * cs - nz * sn; b.N[j + 2] = nz * cs + ny * sn; } };
  for (const [x, w] of [[-0.53, 0.50], [0.10, 0.42], [0.62, 0.50]]) { b.use(W.seat, 92); box(b, x, 1.155, z(-0.245), w, 0.150, 0.500, lo ? 0 : 0.045, 2); b.use(W.seatS, 60); box(b, x, 1.05, z(-0.22), w * 0.8, 0.09, 0.42); back(x, w * 0.94, 0.56, 1.505, 0.115, W.seat); if (w > 0.45) back(x, 0.27, 0.165, 1.895, 0.085, W.seat); }
  // lining: ceiling, back wall below the window
  b.use(W.trimL, 52); quad(b, [[-0.70, 2.162, z(-0.750)], [0.70, 2.162, z(-0.750)], [0.90, 2.162, z(-0.50)], [-0.90, 2.162, z(-0.50)]], [0, -1, 0]); quad(b, [[-0.90, 2.162, z(-0.50)], [0.90, 2.162, z(-0.50)], [0.90, 2.162, z(0.10)], [-0.90, 2.162, z(0.10)]], [0, -1, 0]); b.use(W.trimG, 62); quad(b, [[-0.96, 1.02, z(0.300)], [0.96, 1.02, z(0.300)], [0.96, 1.735, z(0.300)], [-0.96, 1.735, z(0.300)]], [0, 0, -1]); if (!lo) for (const g of [1, -1]) quad(b, [[g * 0.63, 1.735, z(0.300)], [g * 0.96, 1.735, z(0.300)], [g * 0.94, 2.10, z(0.205)], [g * 0.63, 2.10, z(0.205)]], [0, 0, -1]);
  if (!lo) { b.use(W.plastic, 90); box(b, 0, 2.075, z(-0.735), 0.24, 0.065, 0.022, 0.008); b.use(W.trimL, 70); for (const x of [-0.50, 0.50]) box(b, x, 2.128, z(-0.655), 0.60, 0.014, 0.15, 0.005); for (const g of [1, -1]) { b.use(W.trimG, 90); tube(b, bend([[g * 0.93, 1.60, z(-0.80)], [g * 0.875, 1.61, z(-0.79)], [g * 0.870, 1.87, z(-0.715)], [g * 0.925, 1.88, z(-0.72)]], 0.03, 2), 0.011, 5); } }
}
export function cab(b, lod, at) { skin(b, lod); lamps(b, lod); grille(b, lod); bumper(b, lod, at); arches(b, lod); roof(b, lod); wipers(b, lod); inside(b, lod); }
