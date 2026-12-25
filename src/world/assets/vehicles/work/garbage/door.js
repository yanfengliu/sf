// Doors of the rear loader's cab, hinged in front, built on the skin of the cab and then moved into the frame of the hinge. The bright mirror with its two round ones hangs on the door and swings with it.
import { Buf, ring, along, lift, fill, flatFill, sub, label, box, tube, rect } from '../../bus/mesh.js';
import { bend } from '../../bus/gear.js';
import { L, W } from '../look.js';
import { G, GAPS, dress, loop, patch, turnedAt, turnY, shift } from '../tools.js';
import { S0, SK, J, HALF } from './cab.js';
import { DOOR, PANE, HINGE, sz } from './plan.js';

export const LEAVES = [1, -1].map((sg, leaf) => ({ leaf, shut: [sg * HINGE[0], 0, HINGE[2], 0], open: [sg * (HINGE[0] + 0.045), 0, HINGE[2] - 0.020, sg * 1.15] }));

function mirror(b, lo) {
  const a = 0.52, n = [-Math.sin(a), 0, Math.cos(a)], c = [1.450, 2.130, -3.680], path = [[1.168, 2.456, -3.700], [1.400, 2.462, -3.715], [1.478, 2.440, -3.735], [1.488, 1.850, -3.735], [1.420, 1.818, -3.735], [1.192, 1.815, -3.745]]; b.use(L.chrome2); tube(b, lo ? path : bend(path, 0.05, 3), 0.0105, lo ? 3 : 6, null, { caps: false }); if (!lo) for (const [x, y] of [[1.174, 2.462], [1.196, 1.812]]) { b.use(W.plastic); box(b, x, y, -3.715, 0.016, 0.034, 0.190, 0.004); b.use(L.steel); for (const z of [-3.785, -3.645]) turnedAt(b, [x + 0.008, y, z], [1, 0, 0], [[0, 0.011], [0.006, 0.010], [0.0065, 0]], 6, L.steel); }
  const k = b.nv; b.use(L.chrome2); if (lo) box(b, ...c, 0.185, 0.430, 0.044); else { const Q = { at: (x, y) => [c[0] + x, c[1] + y, c[2] + 0.014, 0, 0, 1] }, U = { at: (x, y) => [c[0] + x, c[1] + y, c[2] + 0.014, 0, 0, -1] }, C = rect(-0.0925, 0.0925, -0.215, 0.215, 0.022); ring(b, Q, C, [[0.008, -0.002, 0.5, 0.85, L.chrome2], [0.003, 0.002, 0, 1, L.chrome2], [0, -0.004, -0.95, 0.2, L.chrome2], [0.002, -0.016, -0.8, -0.5, L.chrome2], [0.034, -0.050, -0.55, -0.83, L.chrome2]], 3); flatFill(b, lift(U, 0.050), [loop(C, 0.034, 3)], 9, 9); }
  patch(b, { at: (x, y) => [c[0] + x, c[1] + y, c[2] + (lo ? 0.023 : 0.0125), 0, 0, 1] }, -0.085, 0.085, -0.207, 0.207, L.mirror, 0); turnY(b, k, c[0], c[2], -a);
  for (const y of [2.432, 1.880]) { const m = [1.462, y, -3.668]; if (lo) { turnedAt(b, m, n.map(v => -v), [[0, 0.100], [0.040, 0]], 7, L.chrome2); turnedAt(b, m, n, [[-0.002, 0.100], [0.004, 0]], 7, L.mirror); continue; } turnedAt(b, m, n.map(v => -v), [[-0.004, 0.100], [0.004, 0.102], [0.012, 0.096], [0.034, 0.034], [0.042, 0.022], [0.043, 0]], 18, L.chrome2); turnedAt(b, m, n, [[0.003, 0.099], [0.012, 0.068], [0.017, 0.030], [0.018, 0]], 16, L.mirror); b.use(L.chrome2); tube(b, [[1.482, y, -3.735], [1.470, y, -3.700]], 0.008, 5); }
  if (!lo) { b.use(L.dark); tube(b, bend([[1.192, 1.735, -3.905], [1.235, 1.590, -3.800], [1.340, 1.640, -3.690], [1.470, 1.840, -3.715]], 0.10, 4), 0.0045, 4); }
}
function right(lod) {
  const lo = lod > 0, b = new Buf(lo ? 2048 : 8192, lo ? 6144 : 24576), grid = HALF[lod], seg = lo ? 1 : 4, D = along(DOOR), z = v => sz(v, 1.41), H0 = [[z(-3.246), 1.352, 0.016], [z(-3.110), 1.352, 0.016], [z(-3.110), 1.474, 0.016], [z(-3.246), 1.474, 0.016]];
  b.use(W.coat); const R = fill(b, SK, sub([D(J).map(p => [p[0], p[1], G])], loop(PANE, 0.004, seg), ...(lo ? [] : [loop(H0, 0.006, 3)])), grid); if (!lo) dress(b, R, GAPS); ring(b, S0, D, lo ? [[J, -0.002, -1, 0, W.coat], [J + 0.004, -0.045, -0.5, -0.8, W.coat]] : [[J + 0.004, -0.007, -1, 0, W.coat], [J + 0.004, -0.044, -1, 0, W.coat], [J + 0.010, -0.050, -0.3, -0.9, W.coat]]);
  const I = { at(s, y) { const H = S0.at(s, y), o = [0, 1, 2].map(i => H[i] - H[i + 3] * 0.050); return [...o, -H[3], -H[4], -H[5]]; } }; b.use(W.trimG, 74); fill(b, I, sub([D(J + 0.008).map(p => [p[0], p[1], 0])], loop(PANE, 0.012, seg)), grid);
  // window in its rubber, handle in a bright frame, lock
  ring(b, S0, PANE, lo ? [[-0.004, 0.002, -0.4, 0.9, L.seal], [0.020, 0.003, 0.2, 1, L.seal], [0.026, -0.014, 0.9, 0.3, L.seal]] : [[-0.002, -0.002, -0.9, 0.4, L.seal], [0.0005, 0.0045, -0.5, 0.85, L.seal], [0.010, 0.0060, 0, 1, L.seal], [0.022, 0.0040, 0.3, 0.95, L.seal], [0.026, -0.004, 0.8, 0.5, L.rubber], [0.029, -0.012, 0.9, 0.4, L.rubber], [0.022, -0.050, 0.95, -0.2, L.seal]], seg); b.use(L.clear); fill(b, lift(S0, -0.011), [loop(PANE, 0.026, seg)], grid);
  if (lo) { patch(b, S0, H0[0][0], H0[1][0], 1.352, 1.474, L.dark, 0.003); mirror(b, lo); return shift(b, -HINGE[0], 0, -HINGE[2]); }
  ring(b, S0, H0, [[-0.002, -0.001, -0.9, 0.4, L.chrome2], [0.001, 0.0045, -0.5, 0.85, L.chrome2], [0.006, 0.0050, 0, 1, L.chrome2], [0.011, 0.0020, 0.8, 0.5, L.chrome2], [0.013, -0.024, 0.95, 0.2, L.dark]], 3); b.use(L.dark); flatFill(b, lift(S0, -0.024), [loop(H0, 0.013, 3)], 9, 9); const q = S0.at(z(-3.150), 1.413), qx = q[0]; b.use(L.chrome2); box(b, qx - 0.006, 1.413, -3.150, 0.010, 0.088, 0.044, 0.004); turnedAt(b, [S0.at(z(-3.15), 1.535)[0] - 0.001, 1.535, -3.150], [1, 0, 0], [[0, 0.0125], [0.003, 0.0115], [0.0035, 0]], 9, L.steel);
  mirror(b, lo);
  const p = (v, y, d) => { const H = I.at(sz(v, y), y); return [H[0] + H[3] * d, H[1], H[2] + H[5] * d]; }; b.use(W.trimG, 88); box(b, ...p(-3.45, 1.46, 0.030), 0.064, 0.055, 0.46, 0.018, 2); b.use(W.plastic, 88); box(b, ...p(-3.50, 1.16, 0.030), 0.060, 0.170, 0.52, 0.015, 1); tube(b, bend([p(-3.20, 1.60, 0), p(-3.20, 1.60, 0.040), p(-3.34, 1.62, 0.040), p(-3.34, 1.62, 0.070)], 0.014, 2), 0.010, 5);
  return shift(b, -HINGE[0], 0, -HINGE[2]);
}
// Owner's number and weight in small letters, the right way round on both doors.
function words(b, sg, R) { const S = { at(s, y) { const H = S0.at(s, y); return [H[0] + H[3] * 0.0014 - sg * HINGE[0], H[1] + H[4] * 0.0014, H[2] + H[5] * 0.0014 - HINGE[2], H[3], H[4], H[5]]; } }, e = [sz(-3.34, 1.2), sz(-3.76, 1.2)].map(v => sg * v).sort((p, q) => q - p); b.use(W.coat); label(b, S, e[0], e[1], 1.155, 1.250, R); return b; }
export function leaves(lod, at) { const a = right(lod), c = new Buf(a.nv + 40, a.ni + 90).mirror(a); if (!lod) { words(a, 1, at('dotC')); words(c, -1, at('dotC')); } return [a, c]; }
