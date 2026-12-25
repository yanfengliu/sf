// A city taxi: the sedan of the car fleet (../../cars/) in the frame of the vehicles, with a lamp on its roof, lettering of a company that does not exist, two stripes and plates of its own.
import { KIND } from '../../../kit.js';
import { SPECS } from '../../cars/specs.js';
import { build } from '../../cars/model.js';
import { Buf, mat, label } from '../bus/mesh.js';
import { L, W } from './look.js';

const SEDAN = SPECS.find(s => s.name === 'sedan'), CAR = { ...SEDAN, name: 'taxi', plates: {} }, HALF = SEDAN.L / 2, DZ = HALF - SEDAN.fa - SEDAN.wb / 2; // the car's origin lies in the middle of its length, ours midway between the axles
const Z = s => s - HALF + DZ, KINDS = Object.fromEntries(Object.entries(KIND).map(([k, v]) => [v, k])), paint = mat({ color: '#ffffff', rough: 0.4, metal: 0.22, kind: 'PAINT', tint: 1 }), band = mat({ color: '#16171a', rough: 0.4, metal: 0.22, kind: 'PAINT', tint: 0.72 }), ink = mat({ color: '#16171a', rough: 0.34 }), shade = mat({ color: '#ebe7db', rough: 0.34, kind: 'LAMP', metal: 7 / 255, cd: 45 }), foot = mat({ color: '#d5d4ce', rough: 0.42 });

// The fleet's lamps are lit by whoever drives the cars; here they glow by themselves from dusk: tail lamps near and far, the lenses in front.
const GLOW = { '168,22,25': 420, '122,21,24': 420, '176,39,42': 420, '226,50,53': 700, '72,84,92': 14000 };
// Copies a buffer of the car fleet: the same surfaces under the numbers of this family.
function taken(b, o, z) {
  const g = o.geometry(), C = g.attributes.aCol.array, A = g.attributes.aMat.array, ids = new Map(), n0 = b.nv, { P, N } = o;
  for (let i = 0; i < o.nv; i++) {
    const k = i * 4, j = i * 3, key = `${C[k]},${C[k + 1]},${C[k + 2]},${C[k + 3]},${A[k]},${A[k + 1]},${A[k + 2]},${A[k + 3]}`; let m = ids.get(key);
    if (m === undefined) { const cd = GLOW[`${C[k]},${C[k + 1]},${C[k + 2]}`]; ids.set(key, m = mat({ color: '#' + [0, 1, 2].map(q => C[k + q].toString(16).padStart(2, '0')).join(''), rough: A[k] / 255, metal: cd ? 0 : A[k + 1] / 255, kind: cd ? 'LAMP' : KINDS[A[k + 2]], aux: A[k + 3] / 255, tint: C[k + 3] / 255, cd })); }
    b.use(m); b.v(P[j], P[j + 1], P[j + 2] + z, N[j], N[j + 1], N[j + 2]);
  }
  for (let i = 0; i < o.ni; i += 3) b.t(o.I[i] + n0, o.I[i + 1] + n0, o.I[i + 2] + n0); return b;
}

// Side of the car: s metres from the front, y up; h stands off the paint.
const flank = (sh, g, h) => ({ at(s, y) { const H = sh.wrap.at(s, y); return [g * (H[0] + H[3] * h), H[1] + H[4] * h, Z(H[2]) + H[5] * h, g * H[3], H[4], H[5]]; } });
const tail = (sh, h) => ({ at(x, y) { const H = sh.skin.fromRear(Math.abs(x), y), q = x < 0 ? -1 : 1; return [q * (H[0] + H[3] * h), H[1] + H[4] * h, Z(H[2]) + H[5] * h, q * H[3], H[4], H[5]]; } });
// Text from s0 to s1, read from the left on either side, cut where a shut line runs through it.
function text(b, sh, g, s0, s1, y0, y1, R, cuts, opt, h = 0.0012) {
  const S = flank(sh, g, h), E = [s0]; for (const c of cuts) if (c > s0 && c < s1) E.push(c - 0.0075, c + 0.0075); E.push(s1);
  for (let i = 0; i < E.length; i += 2) { const f = s => g < 0 ? (s - s0) / (s1 - s0) : (s1 - s) / (s1 - s0), [a, c] = g < 0 ? [E[i], E[i + 1]] : [E[i + 1], E[i]], u = q => R.u0 + (R.u1 - R.u0) * q; label(b, S, a, c, y0, y1, R && { u0: u(f(a)), u1: u(f(c)), v0: R.v0, v1: R.v1, layer: R.layer }, { nu: Math.max(1, Math.round(Math.abs(c - a) / opt.d)), nv: opt.nv }); }
}

const NAME = [1.70, 3.20, 0.574, 0.774], CALL = [1.70, 2.54, 0.448, 0.578], NO = [2.78, 3.14, 0.443, 0.603], SPLIT = 2.6505; // the gap between the doors at the height of the name
function lettering(b, sh, lod, at) {
  const o = lod ? { d: 0.25, nv: 2 } : { d: 0.10, nv: 3 }, h = [0.0012, 0.0055, 0.014, 0.022][lod]; // the coarser the skin, the further off it the lettering stands
  for (const g of [1, -1]) {
    b.use(paint); if (lod < 2) { text(b, sh, g, ...NAME, at('name'), [SPLIT], o, h); text(b, sh, g, ...CALL, at('call'), [], o, h); text(b, sh, g, ...NO, at('cab'), [], o, h); text(b, sh, g, 3.70, 4.26, 0.925, 0.972, at('city'), [], o, h); }
    else { b.use(band); label(b, flank(sh, g, h), 1.72, 3.18, 0.600, 0.745, null, { nu: lod > 2 ? 1 : 2 }); if (lod > 2) continue; }
    b.use(ink); for (const [y0, y1] of lod > 1 ? [[0.352, 0.392]] : [[0.347, 0.372], [0.382, 0.390]]) for (const [s0, s1] of lod > 1 ? [[1.36, 3.30]] : [[1.350, 1.562], [1.5815, 2.630], [2.6495, 3.294]]) { const k = s => 0.028 * (s - 1.35) / 1.95, S = flank(sh, g, lod ? h : 0.0016), n = lod ? 2 : Math.max(2, Math.round((s1 - s0) / 0.07)); label(b, { at: (s, y) => S.at(s, y + k(s)) }, s0, s1, y0, y1, null, { nu: n }); }
  }
  if (lod < 2) { const T = tail(sh, lod ? 0.006 : 0.0022); b.use(paint); label(b, T, -0.440, -0.215, 0.958, 1.022, at('cab'), { nu: 3 }); label(b, T, 0.010, 0.480, 0.968, 1.008, at('city'), { nu: 5 }); }
}

// The lamp on the roof: a drawn plastic hood on a flange, black letters before and behind.
function roofLamp(b, sh, lod, at) {
  const s = 2.44, y = sh.skin.fromTop(0, s)[1], z = Z(s), loop = (w, d, r, n) => { const P = []; for (const [cx, cz, a] of [[w - r, d - r, 0], [r - w, d - r, 1], [r - w, r - d, 2], [w - r, r - d, 3]]) for (let i = 0; i <= n; i++) { const q = (a + i / n) * Math.PI / 2; P.push([cx + Math.cos(q) * r, cz + Math.sin(q) * r]); } return P; };
  const n = lod ? 1 : 4, rows = lod > 1 ? [[0.205, 0.075, 0.010, 0.000], [0.158, 0.036, 0.010, 0.118]] : lod ? [[0.212, 0.080, 0.012, 0.004], [0.158, 0.040, 0.015, 0.112], [0.115, 0.022, 0.010, 0.127]] : [[0.232, 0.096, 0.030, -0.002], [0.232, 0.096, 0.030, 0.003], [0.212, 0.079, 0.028, 0.004], [0.206, 0.075, 0.028, 0.010], [0.165, 0.043, 0.028, 0.104], [0.160, 0.039, 0.027, 0.112], [0.148, 0.031, 0.022, 0.119], [0.105, 0.018, 0.012, 0.126]];
  const L0 = rows.map(([w, d, r, h]) => loop(w, d, r, n).map(([x, q]) => [x, y + h, z + q])), m = L0[0].length, ids = L0.map((P, j) => P.map((p, i) => { const a = L0[Math.max(0, j - 1)][i], c = L0[Math.min(rows.length - 1, j + 1)][i], e = P[(i + 1) % m], f = P[(i + m - 1) % m], u = c.map((v, k) => v - a[k]), v = f.map((t, k) => t - e[k]), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N) || 1; b.use(!lod && j < 2 ? foot : shade); return b.v(p[0], p[1], p[2], N[0] / l, N[1] / l, N[2] / l); }));
  for (let j = 0; j + 1 < ids.length; j++) for (let i = 0; i < m; i++) { const k = (i + 1) % m; b.q(ids[j][i], ids[j + 1][i], ids[j + 1][k], ids[j][k]); }
  b.use(shade); const T = L0.at(-1).map(p => b.v(p[0], p[1] + (lod ? 0 : 0.0005), p[2], 0, 1, 0)), c = b.v(0, y + rows.at(-1)[3] + (lod ? 0 : 0.002), z, 0, 1, 0); for (let i = 0; i < m; i++) b.t(c, T[(i + 1) % m], T[i]);
  if (lod < 2) for (const q of [1, -1]) { const [lo, hi] = lod ? [rows[0], rows[1]] : [rows[3], rows[4]], F = { at(x, h) { const f = (h - lo[3]) / (hi[3] - lo[3]), d = lo[1] + (hi[1] - lo[1]) * f, l = Math.hypot(hi[3] - lo[3], lo[1] - hi[1]); return [x, y + h + 0.0006, z + q * (d + 0.0010), 0, (lo[1] - hi[1]) / l, q * (hi[3] - lo[3]) / l]; } }; label(b, F, -q * 0.140, q * 0.140, 0.010, 0.104, at('taxi')); }
}

// Plates in a black frame, a shade less upright than the bumper.
function plates(b, sh, lod, at) {
  const { front, rear } = SEDAN.plates; for (const [H, q] of [[sh.skin.fromFront(0, front), -1], [sh.skin.fromRear(0, rear), 1]]) {
    const l = Math.hypot(H[4] * 0.6, H[5]), n = [0, H[4] * 0.6 / l, H[5] / l], up = [0, Math.abs(n[2]), -n[1] * Math.sign(n[2])], S = d => ({ at: (x, v) => [x, H[1] + up[1] * v + n[1] * d, Z(H[2]) + up[2] * v + n[2] * d, 0, n[1], n[2]] });
    if (lod > 1) { b.use(W.tapeW); label(b, S(0.018), -q * 0.150, q * 0.150, -0.074, 0.074, null); continue; }
    b.use(L.dark); const A = S(0.004), C = S(0.0145), e = [[-0.160, -0.083], [0.160, -0.083], [0.160, 0.083], [-0.160, 0.083]]; label(b, C, -q * 0.160, q * 0.160, -0.083, 0.083, null); for (let i = 0; i < 4; i++) { const [p, r] = [e[i], e[(i + 1) % 4]], N = i & 1 ? [i === 1 ? 1 : -1, 0, 0] : [0, (i ? 1 : -1) * up[1], (i ? 1 : -1) * up[2]], V = [A.at(...p), A.at(...r), C.at(...r), C.at(...p)].map(v => b.v(v[0], v[1], v[2], ...N)); b.q(V[0], V[1], V[2], V[3]); }
    b.use(W.tapeW); label(b, S(0.0155), -q * 0.1525, q * 0.1525, -0.076, 0.076, at('plateD'));
  }
}

export function taxi(lod, b, at) {
  const B = build(CAR, lod, { wheels: false }), sh = B.sh; taken(b, B.solid, DZ); const a = b.ni; if (B.glass) taken(b, B.glass, DZ); const c = b.ni;
  roofLamp(b, sh, lod, at); lettering(b, sh, lod, at); if (lod < 3) plates(b, sh, lod, at);
  b.parts = () => { const I = b.I, S = new Uint32Array(b.ni - c + a); S.set(I.subarray(0, a)); S.set(I.subarray(c, b.ni), a); return { solid: b.geometry(S), glass: c > a ? b.geometry(I.subarray(a, c)) : null }; }; // the fleet's far panes are glass that is not seen through: they stay with the body
  return { sections: [b], wheel: B.wheel ? taken(new Buf(B.wheel.nv + 8, B.wheel.ni + 8), B.wheel, 0) : null };
}
