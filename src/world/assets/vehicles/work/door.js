// Cab doors of the box truck, hinged in front. Built on the same skin as the cab, then moved into the frame of the hinge. The mirror hangs on the door and swings with it.
import { Buf, ring, along, lift, fill, plain, sub, label, box, tube, mixd } from '../bus/mesh.js';
import { bend } from '../bus/gear.js';
import { FA } from './plan.js';
import { L, W } from './look.js';
import { G, GAPS, dress, loop, pad, turnedAt, shift } from './tools.js';
import { S0, SK, sz, J, DOOR, HALF } from './cab.js';

export const HINGE = [0.965, 0, FA - 0.905];
export const LEAVES = [1, -1].map((sg, leaf) => ({ leaf, shut: [sg * HINGE[0], 0, HINGE[2], 0], open: [sg * (HINGE[0] + 0.035), 0, HINGE[2] - 0.020, sg * 1.13] }));
// Window with its black moulding: the sill drops towards the front.
export const PANE = [[-0.853, 1.314, 0.020], [-0.42, 1.488, 0.30], [-0.10, 1.572, 0.30], [0.085, 1.588, 0.040], [0.092, 2.108, 0.050], [-0.665, 2.106, 0.050], [-0.728, 1.92, 0.40]].map(([z, y, r]) => [sz(z, y), y, r]);

function right(lod) {
  const lo = lod > 0, b = new Buf(lo ? 2048 : 8192, lo ? 6144 : 24576), grid = HALF[lod], seg = lo ? 1 : 3, D = along(DOOR), at = (s, y, h) => { const H = S0.at(s, y); return [H[0] + H[3] * h, H[1] + H[4] * h, H[2] + H[5] * h]; };
  // skin, edge all round, lining
  const z = v => sz(v, 1.18), H0 = [[z(-0.006), 1.070, 0.022], [z(0.132), 1.070, 0.022], [z(0.132), 1.298, 0.022], [z(-0.006), 1.298, 0.022]];
  b.use(W.coat); const R = fill(b, SK, sub([D(J).map(p => [p[0], p[1], G])], loop(PANE, 0.004, seg), ...(lo ? [] : [loop(H0, 0.010, 3)])), grid); if (!lo) dress(b, R, GAPS); ring(b, S0, D, lo ? [[J, -0.002, -1, 0, W.coat], [J + 0.004, -0.045, -0.5, -0.8, W.coat]] : [[J + 0.004, -0.007, -1, 0, W.coat], [J + 0.004, -0.044, -1, 0, W.coat], [J + 0.010, -0.050, -0.3, -0.9, W.coat]]);
  const I = { at(s, y) { const H = S0.at(s, y), o = [0, 1, 2].map(i => H[i] - H[i + 3] * 0.050); return [...o, -H[3], -H[4], -H[5]]; } }, hole = loop(PANE, 0.012, seg); b.use(W.trimG, 74); fill(b, I, sub([D(J + 0.008).map(p => [p[0], p[1], 0])], hole), grid);
  // moulding of the window, glass
  ring(b, S0, PANE, lo ? [[-0.004, 0.002, -0.4, 0.9, L.seal], [0.020, 0.003, 0.2, 1, L.seal], [0.026, -0.014, 0.9, 0.3, L.seal]] : [[-0.002, -0.002, -0.9, 0.4, L.seal], [0.0005, 0.0045, -0.5, 0.85, L.seal], [0.010, 0.0060, 0, 1, L.seal], [0.022, 0.0040, 0.3, 0.95, L.seal], [0.026, -0.004, 0.8, 0.5, L.rubber], [0.029, -0.012, 0.9, 0.4, L.rubber], [0.022, -0.050, 0.95, -0.2, L.seal]], seg);
  b.use(L.clear); fill(b, lift(S0, -0.011), [loop(PANE, 0.026, seg)], grid);
  // handle in its dished plate, side lamp
  if (lo) { b.use(W.plastic); label(b, lift(S0, 0.004), H0[0][0], H0[1][0], 1.070, 1.298, null); } else { ring(b, S0, H0, [[-0.001, -0.002, -0.9, 0.3, W.plastic], [0.001, 0.0040, -0.6, 0.8, W.plastic], [0.008, 0.0055, 0, 1, W.plastic], [0.014, 0.0030, 0.8, 0.5, W.plastic], [0.024, -0.012, 0.6, 0.8, L.dark]], 3); b.use(L.dark); fill(b, lift(S0, -0.012), [loop(H0, 0.023, 3)], grid); const a = z(0.055); b.use(W.plastic); box(b, ...at(a, 1.170, 0.006), 0.020, 0.200, 0.058, 0.009, 2); turnedAt(b, at(a, 1.092, 0.003), [1, 0, 0], [[0, 0.011], [0.003, 0.010], [0.0035, 0]], 8, L.steel); }
  const s = v => sz(v, 0.72), F = [[s(-0.873), 0.680, 0.008], [s(-0.651), 0.673, 0.008], [s(-0.651), 0.757, 0.008], [s(-0.873), 0.765, 0.008]]; if (lo) { b.use(W.plastic); label(b, lift(S0, 0.012), F[0][0], F[1][0], 0.676, 0.761, null); b.use(L.amberC2); label(b, lift(S0, 0.018), s(-0.84), s(-0.68), 0.690, 0.748, null); } else { ring(b, S0, F, [[-0.001, -0.001, -1, 0.1, W.plastic], [0.002, 0.020, -0.7, 0.7, W.plastic], [0.007, 0.024, 0, 1, W.plastic], [0.011, 0.020, 0.8, 0.5, W.plastic], [0.014, 0.014, 0.7, 0.7, L.chrome2]], 2); b.use(L.chrome2, 110); fill(b, lift(S0, 0.014), [loop(F, 0.0145, 2)], grid); b.use(L.amberC); box(b, ...at(s(-0.715), 0.718, 0.022), 0.012, 0.030, 0.030, 0.005); b.use(L.lens); fill(b, lift(S0, 0.0245), [loop(F, 0.010, 2)], grid); }
  mirror(b, lod, at);
  // inside: armrest with its pull, a pocket, the winder
  if (!lo) { const p = (v, y, d) => { const H = I.at(sz(v, y), y); return [H[0] + H[3] * d, H[1], H[2] + H[5] * d]; }; b.use(W.trimG, 88); box(b, ...p(-0.24, 1.195, 0.028), 0.062, 0.055, 0.50, 0.018, 2); b.use(W.plastic, 88); tube(b, bend([p(-0.02, 1.36, 0), p(-0.03, 1.355, 0.045), p(-0.18, 1.335, 0.045), p(-0.19, 1.33, 0)], 0.018, 2), 0.010, 5); box(b, ...p(-0.42, 0.86, 0.030), 0.060, 0.150, 0.46, 0.015, 1); for (const v of [0.10]) box(b, ...p(v, 1.36, 0.010), 0.018, 0.050, 0.085, 0.006); }
  return shift(b, -HINGE[0], 0, -HINGE[2]);
}
// Big mirror on a bow of tube from the upper corner of the door round to a foot at the sill.
function mirror(b, lod, at) {
  // The head stands turned by 30 degrees on its tube, so that the driver sees back along the side.
  const lo = lod > 0, z = v => FA + v, S = { at: (x, y) => [x, y, z(-0.578), 0, 0, 1] }, turned = k => { const c = Math.cos(0.52), s = Math.sin(0.52); for (let i = k * 3; i < b.nv * 3; i += 3) { const x = b.P[i] - 1.276, q = b.P[i + 2] - z(-0.700), u = b.N[i], w = b.N[i + 2]; b.P[i] = 1.270 + x * c - q * s; b.P[i + 2] = z(-0.700) + q * c + x * s; b.N[i] = u * c - w * s; b.N[i + 2] = w * c + u * s; } }; b.use(W.plastic);
  if (lo) { tube(b, [[0.975, 2.06, z(-0.68)], [1.262, 2.03, z(-0.725)], [1.276, 1.40, z(-0.728)], [1.030, 1.23, z(-0.790)]], 0.012, 3, null, { caps: false }); const k = b.nv; box(b, 1.276, 1.763, z(-0.628), 0.200, 0.415, 0.092); b.use(L.mirror); label(b, S, 1.186, 1.366, 1.565, 1.962, null); turned(k); return; }
  tube(b, bend([[0.965, 2.075, z(-0.665)], [1.262, 2.045, z(-0.725)], [1.276, 1.90, z(-0.728)], [1.276, 1.345, z(-0.728)], [1.030, 1.235, z(-0.790)]], 0.060, 4), 0.0118, 7); tube(b, [[1.276, 1.795, z(-0.728)], [1.276, 1.720, z(-0.728)]], 0.0165, 7); box(b, 1.276, 1.758, z(-0.700), 0.030, 0.062, 0.060, 0.008);
  // upper bracket over the corner of the door, lower foot
  const U = (s0, s1, y0, y1, h, r) => pad(b, S0, [[s0, y0, r], [s1, y0, r], [s1, y1, r], [s0, y1, r]], h, W.plastic, { r: 0.010, seg: 2, da: 0.06 }); U(0.968, 1.090, 2.010, 2.128, 0.022, 0.030); tube(b, [at(1.03, 2.068, 0.010), at(1.03, 2.068, 0.050)], 0.022, 7); U(sz(-0.853, 1.2), sz(-0.735, 1.2), 1.122, 1.272, 0.024, 0.026); box(b, ...at(sz(-0.79, 1.2), 1.235, 0.030), 0.045, 0.058, 0.062, 0.012, 2);
  // head: rounded shell, two glasses in its back
  const k = b.nv, n = 5, C = [[1.158, 1.556, 0.045], [1.386, 1.556, 0.045], [1.386, 1.970, 0.045], [1.158, 1.970, 0.045]], Q = { at: (x, y) => [x, y, z(-0.578), 0, 0, 1] }, T = { at: (x, y) => [x, y, z(-0.578), 0, 0, -1] }; ring(b, Q, C, [[0.012, -0.004, 0.6, 0.8, L.dark], [0.007, 0.002, 0, 1, W.plastic], [0, -0.004, -0.9, 0.4, W.plastic], [0.001, -0.040, -1, -0.1, W.plastic], [0.012, -0.072, -0.75, -0.65, W.plastic], [0.034, -0.090, -0.35, -0.95, W.plastic], [0.060, -0.095, 0, -1, W.plastic]], n); b.use(W.plastic); fill(b, lift(T, 0.095), [loop(C, 0.060, n)], plain([1.1, 1.264, 1.45], [1.5, 1.76, 2.0])); b.use(L.dark); fill(b, lift(S, -0.005), [loop(C, 0.010, n)], plain([1.1, 1.264, 1.45], [1.5, 1.76, 2.0])); b.use(L.mirror); const g = (y0, y1) => fill(b, lift(S, -0.0035), [loop([[1.174, y0, 0.030], [1.370, y0, 0.030], [1.370, y1, 0.030], [1.174, y1, 0.030]], 0, 3)], plain([1.1, 1.264, 1.45], [1.5, mixd(y0, y1, 0.5), 2.0])); g(1.686, 1.952); g(1.574, 1.674); turned(k);
}
// Owner's number and weight in small letters, the right way round on both doors.
function words(b, sg, R) { const S = { at(s, y) { const H = S0.at(s, y); return [H[0] + H[3] * 0.0014 - sg * HINGE[0], H[1] + H[4] * 0.0014, H[2] + H[5] * 0.0014 - HINGE[2], H[3], H[4], H[5]]; } }, e = [sz(-0.16, 1.0), sz(-0.55, 1.0)].map(v => sg * v).sort((p, q) => q - p); b.use(W.coat); label(b, S, e[0], e[1], 0.958, 1.046, R); return b; }
export function leaves(lod, at) { const a = right(lod), c = new Buf(a.nv + 40, a.ni + 90).mirror(a); if (!lod) { words(a, 1, at('dot')); words(c, -1, at('dot')); } return [a, c]; }
