// The shape of the branch the parrots sleep on, ../perch.js: it leaves the northern limb of the blue gum beside Coit Tower and runs level towards the north.
// Everything is measured in metres from ORIGIN, x east, y up, z south, so that the numbers stay small: at x 1228 a 32-bit number steps by an eighth of a millimetre.
// No three.js in here: tools/smalltest.mjs builds the branch in Node.
import { rng, sat, mix, smooth, add, sub, mul, dot, cross, len, norm, lerp3, orth, rotAbout, noise } from '../util.js';

export const ORIGIN = [1228.35, 101, -87.4];
// The tree: number 48541 of trees.bin, a blue gum (kind 'eucalyptus', individual 2). foot: where it stands, seed: its chance number as the table of trees keeps it, phase: that of the limb.
export const TREE = { kind: 'eucalyptus', k: 2, foot: [1228.6875, 89.88013458251953, -86], wide: 1.2098662853240967, tall: 0.9033759236335754, yaw: 6.226715639425546, seed: 341 / 1023, limb: 1, phase: 158 / 255, thick: 188 / 255 };
// The bark of that limb where the branch leaves it: v of the bark picture, swing and eight corners round it, in tenths of a millimetre from ORIGIN. u of the picture goes up by an eighth from corner to corner.
export const LIMB = [
  [1.44, 8, [3001, -7620, 12838], [3570, -7509, 13085], [3770, -7328, 13639], [3487, -7183, 14176], [2884, -7159, 14381], [2317, -7271, 14133], [2117, -7452, 13580], [2400, -7597, 13044]],
  [1.68, 10, [2717, -5365, 11704], [3276, -5259, 11946], [3475, -5101, 12500], [3199, -4984, 13038], [2611, -4976, 13245], [2057, -5082, 13001], [1858, -5240, 12451], [2130, -5357, 11915]],
  [1.92, 11, [2354, -3054, 10790], [2898, -2955, 11028], [3097, -2827, 11577], [2834, -2744, 12114], [2264, -2756, 12325], [1722, -2855, 12086], [1524, -2983, 11540], [1785, -3066, 11003]],
  [2.16, 13, [1933, -731, 10050], [2456, -636, 10281], [2650, -523, 10812], [2401, -459, 11336], [1854, -481, 11545], [1327, -576, 11316], [1132, -689, 10781], [1384, -754, 10256]],
  [2.40, 15, [1456, 1605, 9433], [1965, 1698, 9661], [2156, 1793, 10182], [1920, 1837, 10698], [1388, 1804, 10908], [871, 1712, 10686], [675, 1614, 10157], [919, 1570, 9636]],
  [2.64, 16, [972, 3906, 8823], [1475, 4003, 9049], [1661, 4107, 9562], [1424, 4159, 10069], [899, 4129, 10276], [388, 4033, 10058], [195, 3927, 9538], [439, 3874, 9024]],
  [2.88, 18, [468, 6202, 8166], [961, 6296, 8384], [1141, 6404, 8885], [907, 6464, 9378], [392, 6441, 9578], [-106, 6347, 9364], [-291, 6238, 8859], [-52, 6177, 8361]],
].map(([v, w, ...c]) => { const ring = c.map(p => mul(p, 1e-4)), mid = mul(ring.reduce((a, p) => add(a, p), [0, 0, 0]), 1 / 8); return { v, w: w / 255, ring, mid }; });

// ---- Lines through space ---------------------------------------------------------------------------------------------------------------------------------------------
// A smooth curve through points, walked in even steps, with a frame that does not twist: at(s) -> { p, T, A, B }, A to begin with as near to `up` as can be.
export function curve(points, up = [0, 1, 0], step = 0.004) {
  const fine = [], n = points.length;
  for (let i = 0; i + 1 < n; i++) {
    const a = points[Math.max(0, i - 1)], b = points[i], c = points[i + 1], d = points[Math.min(n - 1, i + 2)], m = Math.max(4, Math.ceil(len(sub(c, b)) / step * 2));
    for (let k = i ? 1 : 0; k <= m; k++) { const t = k / m, t2 = t * t, t3 = t2 * t; fine.push([0, 1, 2].map(q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); }
  }
  const S = [0]; for (let i = 1; i < fine.length; i++) S.push(S[i - 1] + len(sub(fine[i], fine[i - 1])));
  const L = S.at(-1), N = Math.max(2, Math.ceil(L / step)), P = []; for (let i = 0, k = 0; i <= N; i++) { const s = L * i / N; while (k < S.length - 2 && S[k + 1] < s) k++; P.push(lerp3(fine[k], fine[k + 1], sat((s - S[k]) / (S[k + 1] - S[k] || 1)))); }
  const T = P.map((_, i) => norm(sub(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)]))), A = []; let a = add(up, T[0], -dot(up, T[0])); a = len(a) < 1e-3 ? orth(T[0]) : norm(a);
  for (let i = 0; i <= N; i++) { a = norm(add(a, T[i], -dot(a, T[i]))); A.push(a); }
  return { L, at(s) { const x = sat(s / L) * N, i = Math.min(N - 1, Math.floor(x)), t = x - i, q = lerp3(T[i], T[i + 1], t), d = norm(q), e = lerp3(A[i], A[i + 1], t), f = norm(add(e, d, -dot(e, d))); return { p: lerp3(P[i], P[i + 1], t), T: d, A: f, B: cross(d, f) }; } };
}

// ---- The branch ------------------------------------------------------------------------------------------------------------------------------------------------------
// q: distance along the level line from the middle of the limb. How high it runs, how far it strays to the right, how thick it is.
const HEIGHT = [[0, -0.155], [0.1, -0.118], [0.2, -0.082], [0.35, -0.038], [0.5, -0.006], [0.7, 0.018], [0.9, 0.028], [1.1, 0.030], [1.3, 0.028], [1.5, 0.028], [1.7, 0.032], [1.9, 0.045], [2.1, 0.075], [2.3, 0.13], [2.5, 0.215], [2.7, 0.33], [2.85, 0.43]];
const STRAY = [[0, 0], [0.35, 0.006], [0.62, -0.012], [0.9, 0.004], [1.2, 0.012], [1.5, 0.010], [1.8, -0.006], [2.1, -0.02], [2.4, 0], [2.85, 0.05]];
const THICK = [[0, 0.0225], [0.12, 0.0215], [0.35, 0.0185], [0.58, 0.0172], [0.68, 0.0142], [0.95, 0.0128], [1.08, 0.0106], [1.3, 0.0098], [1.5, 0.0090], [1.8, 0.0079], [2.0, 0.0072], [2.12, 0.0058], [2.45, 0.0040], [2.95, 0.0016]];
const through = (list, x) => { let i = 0; while (i < list.length - 2 && list[i + 1][0] < x) i++; const [a, p] = list[i], [b, q] = list[i + 1], t = sat((x - a) / (b - a)); return mix(p, q, t * t * (3 - 2 * t)); }, line = (list, x) => { let i = 0; while (i < list.length - 2 && list[i + 1][0] < x) i++; const [a, p] = list[i], [b, q] = list[i + 1]; return mix(p, q, sat((x - a) / (b - a))); };
const START = [0.2055, 0, 1.1093], AWAY = norm([-0.215, 0, -0.977]), RIGHT = norm([0.977, 0, -0.215]);
const spot = q => { const p = add(add(START, AWAY, q), RIGHT, through(STRAY, q)); p[1] = line(HEIGHT, q); return p; };
export const REACH = 2.85;
export const main = curve(Array.from({ length: 39 }, (_, i) => spot(i * REACH / 38)), [0, 1, 0], 0.004);
export const thick = s => line(THICK, s);
// Where the birds sit: the smooth stretch of the branch, distances along it.
export const SEATS = { from: 1.16, to: 1.86, best: 1.5 };
// How a held stick bends: 0 at the limb, 1 at the tip, by the distance along it.
export const bend = s => { const x = sat(s / main.L); return x * x * (3 - x) / 2; };

// ---- Distance to the limb, a pipe with eight flat sides just as the graphics card draws it -----------------------------------------------------------------------------
function onLimb(p) {
  let k = 0, t = 0; for (; k < LIMB.length - 2; k++) { const a = LIMB[k].mid, d = sub(LIMB[k + 1].mid, a); t = dot(sub(p, a), d) / dot(d, d); if (t < 1) break; }
  { const a = LIMB[k].mid, d = sub(LIMB[k + 1].mid, a); t = dot(sub(p, a), d) / dot(d, d); }
  const R = LIMB[k], Q = LIMB[k + 1], c = lerp3(R.mid, Q.mid, t), axis = norm(sub(Q.mid, R.mid)), v = R.ring.map((r, i) => lerp3(r, Q.ring[i], t)); let o = sub(p, c); o = add(o, axis, -dot(o, axis)); const dir = norm(o); let best = -1e9, at = 0, f = 0, r = 0;
  for (let i = 0; i < 8; i++) { const a = v[i], b = v[(i + 1) % 8], e = sub(b, a), out = norm(cross(axis, e)).map(x => -x), s = dot(out, sub(a, c)) < 0 ? mul(out, -1) : out, d = dot(s, sub(p, a)); if (d > best) { best = d; at = i; f = dot(sub(p, a), e) / dot(e, e); } r += len(sub(a, c)) / 8; }
  let u = (at + sat(f)) / 8; if (u > 0.5) u -= 1; /* the seam of the picture lies on the north side, right behind the branch */ return { d: best, n: dir, r: len(o) - r, u, v: mix(R.v, Q.v, t), w: mix(R.w, Q.w, t), axis };
}
function onBranch(p) { let best = 1e9, s = 0; for (let x = 0; x <= 0.5; x += 0.01) { const d = len(sub(p, main.at(x).p)); if (d < best) { best = d; s = x; } } for (let h = 0.005; h > 2e-4; h /= 2) for (const x of [s - h, s + h]) { if (x < 0) continue; const d = len(sub(p, main.at(x).p)); if (d < best) { best = d; s = x; } } const c = main.at(s).p; return { d: best - thick(s), n: norm(sub(p, c)), s }; }
const WELD = 0.07, blend = (a, b) => { const h = Math.max(WELD - Math.abs(a - b), 0) / WELD; return Math.min(a, b) - h * h * WELD / 4; };
const share = (a, b) => { const x = Math.max(WELD - Math.abs(a - b), 0) / WELD / 2; return a < b ? 1 - x : x; }; // of the limb in the slope there

// ---- Meshes ----------------------------------------------------------------------------------------------------------------------------------------------------------
// Wood: P place, N normal, S place as if the piece were straight (across, across, along) with its radius: the bark is worked out from these and so has no seam. W how it sways: share of the branch's own bend, of its twig's, phase of the twig, weight of the limb.
// K kind, light that reaches it, share of the limb's own bark, age (0 old wood, 1 this year's). L place in the picture of the limb's bark.
export const KIND = { BARK: 0, LICHEN: 1, STRIP: 2, BUD: 3, POD: 4, BREAK: 5 };
export class Pile {
  constructor(...keys) { this.keys = keys; for (const k of [...keys, 'I']) this[k] = []; this.n = 0; }
  put(o) { for (const k of this.keys) for (const x of o[k]) this[k].push(x); return this.n++; }
  quad(a, b, c, d) { this.I.push(a, b, c, a, c, d); }
}
const ring = (M, a, b, n) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; M.quad(a[i], a[j], b[j], b[i]); } };
// A round stick along a curve. r(s) -> radius, bump(s, angle) -> factor on it.
export function stick(M, c, { r, from = 0, to = c.L, step = 0.008, sides = 12, sway, kind = 0, age = () => 0, light = 1, offset = 0, bump = null, first = null, tip = 'point' }) {
  const n = Math.max(1, Math.ceil((to - from) / step)); let last = first;
  for (let j = first ? 1 : 0; j <= n; j++) {
    const s = mix(from, to, j / n), f = c.at(s), R = r(s), row = [], w = sway(s), slope = (r(Math.min(c.L, s + 0.002)) - r(Math.max(0, s - 0.002))) / 0.004;
    for (let i = 0; i < sides; i++) { const a = i / sides * Math.PI * 2, o = add(mul(f.A, Math.cos(a)), f.B, Math.sin(a)), k = R * (bump ? bump(s, a) : 1); row.push(M.put({ P: add(f.p, o, k), N: norm(add(o, f.T, -slope)), S: [Math.cos(a) * R, Math.sin(a) * R, s + offset, R], W: w, K: [kind, light, 0, age(s)], L: [0, 0] })); }
    if (last) ring(M, last, row, sides); last = row;
  }
  const f = c.at(to), R = r(to), w = sway(to);
  if (tip === 'point') { const e = M.put({ P: add(f.p, f.T, R), N: f.T, S: [0, 0, to + offset, R], W: w, K: [kind, light, 0, age(to)], L: [0, 0] }); for (let i = 0; i < sides; i++) M.I.push(last[i], last[(i + 1) % sides], e); }
  if (tip === 'break') { // torn off: splinters round a hollow
    let row = last; const q = rng(Math.round(offset * 977) + 5), teeth = Array.from({ length: sides }, () => q() ** 2 * R * 2.4 + R * 0.15);
    for (const [k, up] of [[0.93, 1], [0.66, 0.75], [0.3, 0.2]]) { const next = []; for (let i = 0; i < sides; i++) { const a = i / sides * Math.PI * 2, o = add(mul(f.A, Math.cos(a)), f.B, Math.sin(a)); next.push(M.put({ P: add(add(f.p, o, R * k), f.T, teeth[i] * up), N: norm(add(f.T, o, k > 0.9 ? 1.2 : 0.2)), S: [Math.cos(a) * R * k, Math.sin(a) * R * k, to + offset + teeth[i] * up, R], W: w, K: [KIND.BREAK, light * mix(0.6, 1, k), 0, 0], L: [0, 0] })); } ring(M, row, next, sides); row = next; }
    const e = M.put({ P: add(f.p, f.T, R * 0.05), N: f.T, S: [0, 0, to + offset, R], W: w, K: [KIND.BREAK, 0.5, 0, 0], L: [0, 0] }); for (let i = 0; i < sides; i++) M.I.push(row[i], row[(i + 1) % sides], e);
  }
  return last;
}
// The foot of the branch: lines run down its bark, round the hollow and out over the limb until nothing is left but the limb's own surface. A hair above it, so that they cover its flat sides; the last centimetres dissolve (perch/skin.js).
function collar(M, { sides, steps, reach }) {
  const F = p => blend(onLimb(p).d, onBranch(p).d), s0 = 0.24, f = main.at(s0), h = reach / steps, rows = [], e = 4e-4, w0 = LIMB_WEIGHT();
  const slope = p => norm([0, 1, 2].map(k => { const a = p.slice(), b = p.slice(); a[k] += e; b[k] -= e; return F(a) - F(b); }));
  let P = Array.from({ length: sides }, (_, i) => { const a = i / sides * Math.PI * 2; return add(f.p, add(mul(f.A, Math.cos(a)), f.B, Math.sin(a)), thick(s0)); }), D = P.map(() => mul(f.T, -1)), along = s0;
  for (let j = 0; j <= steps; j++) {
    const row = P.map((p, i) => {
      const a = onLimb(p), b = onBranch(p), k = share(a.d, b.d), n = norm(add(mul(a.n, k), b.n, 1 - k)), out = smooth(steps * 0.45, steps, j), g = i / sides * Math.PI * 2, R = thick(s0), far = j * h;
      return M.put({ P: add(p, n, 0.0006 * out), N: n, S: [Math.cos(g) * R, Math.sin(g) * R, s0 - far, R], W: [bend(Math.max(0, s0 - far)) * (1 - out), 0, 0, mix(w0, a.w, out)], K: [KIND.BARK, 1, smooth(0, steps * 0.62, j) * 0.999 + (j === steps ? 0.001 : 0), 0], L: [a.u, a.v] });
    }); rows.push(row);
    if (j === steps) break;
    P = P.map((p, i) => { const n = slope(p); let d = norm(add(D[i], n, -dot(D[i], n))), q = add(p, d, h); for (let k = 0; k < 5; k++) q = add(q, slope(q), -F(q)); D[i] = norm(sub(q, p)); return q; });
  }
  for (let j = 0; j < steps; j++) ring(M, rows[j + 1], rows[j], sides); return rows[0];
}
export const LIMB_WEIGHT = () => onLimb(START.map((x, i) => i === 1 ? HEIGHT[0][1] : x)).w;

// A thin sheet with two faces and an edge: leaves and strips of bark. mid[j][i]: places on its middle, th(j, i): its thickness, put(j, i, side, place, normal): writes a corner.
function sheet(M, mid, th, put) {
  const J = mid.length, I = mid[0].length, g = (j, i) => mid[Math.max(0, Math.min(J - 1, j))][Math.max(0, Math.min(I - 1, i))], N = mid.map((r, j) => r.map((_, i) => { const n = cross(sub(g(j, i + 1), g(j, i - 1)), sub(g(j + 1, i), g(j - 1, i))); return len(n) < 1e-14 ? null : norm(n); }));
  for (let j = J - 1; j >= 0; j--) for (let i = 0; i < I; i++) N[j][i] ??= N[Math.min(J - 1, j + 1)][i] ?? N[Math.max(0, j - 1)][i] ?? [0, 0, 1];
  const face = side => mid.map((r, j) => r.map((p, i) => put(j, i, side, add(p, N[j][i], side * th(j, i) / 2), mul(N[j][i], side)))), up = face(1), down = face(-1);
  for (let j = 0; j + 1 < J; j++) for (let i = 0; i + 1 < I; i++) { M.quad(up[j][i], up[j][i + 1], up[j + 1][i + 1], up[j + 1][i]); M.quad(down[j][i], down[j + 1][i], down[j + 1][i + 1], down[j][i + 1]); }
  for (const [i, k, s] of [[0, 1, -1], [I - 1, I - 2, 1]]) { // the edge, rounded by its normals
    const rim = mid.map((r, j) => { const o = norm(sub(r[i], len(sub(r[i], r[k])) < 1e-9 ? g(Math.max(0, j - 1), i) : r[k])), t = th(j, i) / 2; return [1, 0, -1].map(q => put(j, i, 0, add(add(r[i], N[j][i], q * t * 0.98), o, q ? 0 : t * 0.7), norm(add(o, N[j][i], q)))); });
    for (let j = 0; j + 1 < J; j++) for (let q = 0; q < 2; q++) { const a = rim[j][q], b = rim[j][q + 1], c = rim[j + 1][q + 1], d = rim[j + 1][q]; if (s > 0) M.quad(a, b, c, d); else M.quad(a, d, c, b); }
  }
}

// ---- Leaves ----------------------------------------------------------------------------------------------------------------------------------------------------------
// Leaves of the blue gum hang: a flat stalk, a sickle of a hand's length, the same on both faces. A: across and along the blade in metres, half its width there, its length. K: chance number, kind (0 blade, 1 stalk), bitten edge, age. V: the spot it swings about, how much it flutters.
const half = (v, W) => W * 2.02 * Math.max(0, v) ** 0.62 * Math.max(0, 1 - v) ** 0.95;
function leaf(M, r, { at, out, hang, side, L, W, stalk, sickle, curl, twist, sway, age, bites, fine }) {
  const seed = r(), R0 = 0.00105, kick = [...at, 1], S = 6; let p = at, T = out, X = side;
  // the stalk: flat, a little grooved
  { const rows = [], n = fine > 1 ? 7 : 2, m = fine > 1 ? 8 : 4; for (let j = 0; j <= n; j++) { const t = j / n; T = norm(lerp3(out, hang, smooth(0, 0.9, t))); X = norm(add(X, T, -dot(X, T))); const N = cross(T, X); if (j) p = add(p, T, stalk / n); rows.push(Array.from({ length: m }, (_, i) => { const a = i / m * Math.PI * 2, o = add(mul(X, Math.cos(a) * R0 * mix(1.25, 1.1, t)), N, Math.sin(a) * R0 * mix(1.15, 0.5, t)); return M.put({ P: add(p, o), N: norm(o), A: [Math.cos(a) * R0, t * stalk - stalk, R0, L], K: [seed, 1, 0, age], V: kick, W: sway }); })); } for (let j = 0; j < n; j++) ring(M, rows[j], rows[j + 1], m); }
  // rows along the blade, closer together where something has eaten of it
  const n = fine > 1 ? 40 : fine ? 9 : 4, ys = new Set(Array.from({ length: n + 1 }, (_, i) => (i / n) ** 1.12 * L)), eaten = fine > 1 ? bites : [];
  for (const b of eaten) for (const a of b.arcs) for (let y = a.y - a.r; y <= a.y + a.r; y += 0.0009) if (y > 0 && y < L) ys.add(y);
  const Y = [...ys].sort((a, b) => a - b).filter((y, i, l) => !i || y - l[i - 1] > 2e-4), limit = (y, s, w) => { let x = w; for (const b of eaten) if (b.side === s) for (const a of b.arcs) { const d = Math.abs(y - a.y); if (d < a.r) x = Math.min(x, Math.max(0.0012, a.x - Math.sqrt(a.r * a.r - d * d))); } return x; };
  const cols = fine > 1 ? [0, 0.0006, 0.0013, -0.3, -0.55, -0.78, -0.93, -1] : fine ? [0, -0.6, -1] : [0, -1], phase = r() * 6, wave = r.r(0.4, 1.3), mid = [], X0 = [], info = []; let y0 = 0, turn = 0;
  for (const y of Y) {
    const v = y / L, dv = v - y0 / L, dy = y - y0; y0 = y; let N = cross(T, X); const bow = sickle * dv * (0.45 + 1.4 * Math.sin(Math.PI * sat(v * 1.1))); T = rotAbout(T, N, bow); X = rotAbout(X, N, bow); T = rotAbout(T, X, curl * dv); N = cross(T, X); X = rotAbout(X, T, twist * dv); N = cross(T, X); T = norm(T); X = norm(add(X, T, -dot(X, T))); p = add(p, T, dy); turn += bow;
    const w = Math.max(half(v, W), v < 0.5 ? 0.0011 : 0.00025), row = [], a = [];
    for (const s of [-1, 1]) { const lim = limit(y, s, w), list = cols.map(c => c >= 0 ? Math.min(c, lim * 0.9) : -c * lim); for (const [i, x] of (s < 0 ? list.map((x, i) => [i, x]).reverse() : list.map((x, i) => [i, x]).slice(1))) { const u = x / Math.max(w, 1e-6), z = x * 0.13 + 0.0011 * wave * Math.sin(v * 21 + phase + s) * u * u * sat(w / 0.008) + 0.0018 * Math.sin(v * 9 + phase * 2 + s * 0.7) * u; row.push(add(add(p, X, x * s), N, z)); a.push([x * s, y, w, L, i === cols.length - 1 && lim < w - 1e-4 ? 1 : 0, u]); } }
    mid.push(row); info.push(a);
  }
  const th = (j, i) => { const [x, y, w] = info[j][i], u = Math.abs(x) / Math.max(w, 1e-6); return (0.00042 - 0.00012 * u + 0.0009 * Math.exp(-((x / 0.0009) ** 2)) * (1.1 - y / L)) * sat(0.25 + w / 0.004); };
  sheet(M, mid, th, (j, i, s, P, N) => { const [x, y, w, l, b] = info[j][i]; return M.put({ P, N, A: [x, y, w, l], K: [seed, s ? 0 : 0.25, b, age], V: kick, W: sway }); });
  return { end: p, mid: mid[mid.length >> 1][mid[0].length >> 1] };
}

// ---- Putting it together --------------------------------------------------------------------------------------------------------------------------------------------
// fine: 2 for the lens, 1 from three metres on, 0 for a distance where a leaf is a stroke.
export function branch(fine = 2) {
  const wood = new Pile('P', 'N', 'S', 'W', 'K', 'L'), green = new Pile('P', 'N', 'A', 'K', 'V', 'W'), wl = LIMB_WEIGHT(), leaves = [], hooks = [];
  const lumps = (s, a) => 1 + 0.045 * noise(s * 14, Math.cos(a) * 0.9, Math.sin(a) * 0.9 + 3) + 0.022 * noise(s * 47, Math.cos(a) * 1.8 + 7, Math.sin(a) * 1.8), knots = [[0.62, 0.16, 0.035], [0.93, 0.13, 0.022], [1.05, 0.12, 0.02], [1.93, 0.16, 0.018], [2.09, 0.2, 0.02]];
  const swell = s => { let k = 1; for (const [a, h, w] of knots) k += h * Math.exp(-(((s - a) / w) ** 2)); return k; }, D = [[0.012, 10, 0], [0.012, 12, 1], [0.0026, 56, 2]][fine];
  const own = s => [bend(s), 0, 0, wl];
  const base = fine ? collar(wood, { sides: D[1], steps: [0, 26, 60][fine], reach: 0.30 }) : null, S0 = fine ? 0.24 : 0.05, shape = { r: s => thick(s) * swell(s), sway: own, bump: fine ? lumps : null, age: s => smooth(2.1, 2.8, s) };
  // nearer rings where the birds sit
  if (fine > 1) { let last = stick(wood, main, { ...shape, from: S0, to: 1.02, step: 0.0045, sides: 56, first: base, tip: 'none' }); last = stick(wood, main, { ...shape, from: 1.02, to: 1.98, step: 0.0024, sides: 56, first: last, tip: 'none' }); stick(wood, main, { ...shape, from: 1.98, step: 0.005, sides: 56, first: last }); }
  else stick(wood, main, { ...shape, from: S0, step: fine ? 0.02 : 0.09, sides: D[1], first: base });

  // Twigs: they start inside the wood and widen towards it.
  let part = 3.1; const twig = (from, s, angle, rise, long, r0, r1, seed, { droop = 0, up = 0, tip = 'point', zig = 0.10, grow = 1, old = 0.35 } = {}) => {
    const q = rng(seed), f = from.c.at(s), R = from.r(s), T0 = norm(add(add(mul(f.A, Math.cos(angle)), f.B, Math.sin(angle)), f.T, rise)), pts = [f.p, add(f.p, T0, R * 1.6)], n = Math.max(3, Math.round(long / 0.045)); let d = T0, p = pts[1];
    for (let i = 0; i < n; i++) { const side = orth(d), z = i % 2 ? zig : -zig; d = norm(add(add(add(d, rotAbout(side, d, q() * 6), zig * 0.5), side, z), [0, up - droop, 0], 0.2)); p = add(p, d, long / n); pts.push(p); }
    const c = curve(pts, f.T, 0.004), foot = from.sway(s), ph = from.phase ?? q(), t0 = foot[1], out = { c, phase: ph, r: x => mix(r0, r1, sat(x / c.L) ** 0.85) * (1 + 0.75 * Math.exp(-Math.max(0, x - R) / (r0 * 1.4))), sway: x => [foot[0], t0 + grow * (long / 0.5) ** 1.3 * sat(x / c.L) ** 2, ph, wl], long }; const here = part; part += c.L + 0.1;
    stick(wood, c, { r: out.r, from: fine ? R * 0.35 : 0, step: [0.12, 0.03, 0.006][fine], sides: [4, 6, r0 > 0.004 ? 24 : 16][fine], sway: out.sway, age: x => mix(old, 1, smooth(0.1, 0.9, x / c.L)), offset: here, bump: fine > 1 ? (x, a) => (1 + 0.03 * noise(x * 60 + here, Math.cos(a), Math.sin(a))) * (1 + 0.05 * smooth(0.3, 0.9, x / c.L) * Math.cos(4 * a)) : null, tip: fine > 1 || tip !== 'break' ? tip : 'point' }); return out;
  };
  const stem = { c: main, r: s => thick(s) * swell(s), sway: own };
  const hang = (on, s, seed, o = {}) => {
    const q = rng(seed), f = on.c.at(Math.min(s, on.c.L - 1e-3)), a = o.angle ?? q() * 6.28, R = on.r(s), dir = norm(add(add(mul(f.A, Math.cos(a)), f.B, Math.sin(a)), f.T, 0.7)), at = add(f.p, dir, R * 0.7), sw = on.sway(s), az = q() * 6.28, L = o.L ?? q.r(0.135, 0.225);
    const down = norm([Math.cos(az) * q.r(0.1, 0.55) + dir[0] * 0.35, -1, Math.sin(az) * q.r(0.1, 0.55) + dir[2] * 0.35]), W = o.W ?? 0.0165 * q.r(0.82, 1.2) * (L / 0.18) ** 0.5, bites = [], nb = o.whole ? 0 : [0, 0, 1, 1, 2, 3][q.i(6)];
    for (let k = 0; k < nb; k++) { const sd = q() < 0.5 ? -1 : 1, y = L * q.r(0.2, 0.8), w = half(y / L, W), n = 1 + q.i(4), arcs = []; let yy = y; for (let i = 0; i < n; i++) { const rr = q.r(0.0022, 0.0055); arcs.push({ x: w * q.r(0.92, 1.12), y: yy, r: Math.min(rr, w * 0.75) }); yy += rr * q.r(0.9, 1.5); } bites.push({ side: sd, arcs }); }
    const e = leaf(green, q, { at, out: dir, hang: down, side: norm(cross(down, [Math.cos(az + 1.3), 0.1, Math.sin(az + 1.3)])), L, W, stalk: q.r(0.02, 0.034), sickle: (q() < 0.5 ? -1 : 1) * q.r(0.35, 1.05), curl: q.s(0.5), twist: q.s(1.3), sway: sw, age: o.age ?? (q() < 0.12 ? q.r(0.5, 0.9) : q.r(0, 0.35)), bites, fine });
    leaves.push({ at, ...e, L, W, sway: sw });
  };
  const along = (on, from, to, n, seed) => { for (let i = 0; i < n; i++) hang(on, mix(from, to, n > 1 ? i / (n - 1) : 0) * on.c.L, seed + i * 7, { angle: i * 2.6 + seed }); };

  // the fork near the limb: rises east of the birds and hangs its leaves behind them
  const fork = twig(stem, 0.62, 1.25, 0.95, 1.05, 0.0082, 0.0022, 31, { up: 0.55, zig: 0.12 }), f1 = twig(fork, 0.52, 0.6, 0.9, 0.36, 0.0033, 0.0014, 32, { droop: 0.2 }), f2 = twig(fork, 0.8, 3.4, 0.8, 0.30, 0.0028, 0.0013, 33, { droop: 0.35 }); along(fork, 0.72, 0.99, 4, 101); along(f1, 0.4, 0.98, 4, 131); along(f2, 0.4, 0.98, 3, 161);
  // torn off years ago, before the smooth stretch
  const stub = twig(stem, 0.93, -0.75, 0.55, 0.062, 0.0036, 0.0031, 41, { tip: 'break', zig: 0.02, grow: 0, old: 0 });
  // hangs down on the west side, with buds and pods
  const low = twig(stem, 1.05, -2.2, 0.75, 0.27, 0.0031, 0.0013, 51, { droop: 0.75, zig: 0.13 }); along(low, 0.45, 0.98, 4, 201);
  // behind the smooth stretch: up, and the two shoots the branch ends in
  const rise = twig(stem, 1.93, 0.5, 0.9, 0.42, 0.0036, 0.0014, 61, { up: 0.5, zig: 0.13 }); along(rise, 0.5, 0.98, 4, 231);
  const tail = twig(stem, 2.09, 1.9, 1.3, 0.62, 0.0042, 0.0015, 71, { up: 0.25, zig: 0.12 }), t1 = twig(tail, 0.3, 4.0, 1.0, 0.24, 0.0022, 0.0012, 72, { droop: 0.3 }); along(tail, 0.45, 0.98, 5, 261); along(t1, 0.45, 0.98, 3, 291);
  for (let i = 0; i < 7; i++) hang(stem, 2.2 + i * 0.105, 321 + i * 7, { angle: i * 2.5 });

  if (fine) { // buds, blue with wax, and the woody pods of last year
    const lathe = (on, s, angle, seed, kind, size, profile) => {
      const q = rng(seed), f = on.c.at(s), T = norm(add(add(add(mul(f.A, Math.cos(angle)), f.B, Math.sin(angle)), f.T, 0.5), [0, -1, 0], 0.25)), X = orth(T), Y = cross(T, X), p = add(f.p, T, on.r(s) * 0.6), m = fine > 1 ? 40 : 8, sw = on.sway(s), rows = profile.filter((_, i) => fine > 1 || i % 2 === 0).map(([h, r, rib = 0, light = 1], j, l) => Array.from({ length: m }, (_, i) => { const a = i / m * Math.PI * 2, R = Math.max(r, 1e-3) * (1 + rib * Math.cos(4 * a) + (fine > 1 ? 0.025 * noise(h * 9 + seed, Math.cos(a) * 3, Math.sin(a) * 3) : 0)) * size, o = add(mul(X, Math.cos(a)), Y, Math.sin(a)), [h1, r1] = l[Math.min(l.length - 1, j + 1)], [h0, r0] = l[Math.max(0, j - 1)]; return wood.put({ P: add(add(p, T, h * size), o, R), N: norm(add(mul(o, h1 - h0), T, -(r1 - r0))), S: [Math.cos(a) * R, Math.sin(a) * R, h * size + 9 + seed % 10 * 0.1, size], W: sw, K: [kind, light, 0, h], L: [0, 0] }); })); for (let j = 0; j + 1 < rows.length; j++) ring(wood, rows[j], rows[j + 1], m);
    };
    // [height, radius, how much the four ribs stand out, light]
    const BUD = [[0, 0.13], [0.06, 0.19, 0.06], [0.16, 0.25, 0.12], [0.28, 0.31, 0.16], [0.40, 0.365, 0.17], [0.52, 0.41, 0.16], [0.62, 0.435, 0.12], [0.67, 0.44, 0.08], [0.695, 0.43, 0.05], [0.705, 0.395, 0.03, 0.45], [0.715, 0.40, 0.03, 0.6], [0.735, 0.415, 0.05], [0.775, 0.385, 0.09], [0.82, 0.31, 0.10], [0.855, 0.22, 0.08], [0.88, 0.14, 0.05], [0.90, 0.105], [0.94, 0.095], [0.985, 0.08], [1.0, 0.045], [1.003, 0]];
    const POD = [[0, 0.15], [0.05, 0.22, 0.05], [0.14, 0.30, 0.10], [0.26, 0.38, 0.13], [0.38, 0.45, 0.13], [0.48, 0.49, 0.10], [0.54, 0.505, 0.07], [0.575, 0.50, 0.04], [0.60, 0.475, 0.02], [0.615, 0.44, 0.01], [0.625, 0.38, 0], [0.63, 0.31, 0], [0.625, 0.26, 0.05, 0.9], [0.60, 0.225, 0.22, 0.55], [0.54, 0.185, 0.30, 0.25], [0.46, 0.12, 0.30, 0.1], [0.42, 0, 0, 0.04]];
    for (const [on, s, a, k] of [[low, 0.16, 0.8, 1], [low, 0.205, 3.7, 0.86], [t1, 0.15, 1.2, 0.9], [rise, 0.28, 2.2, 0.8]]) lathe(on, s, a, 401 + s * 100, KIND.BUD, 0.023 * k, BUD);
    for (const [on, s, a, k] of [[low, 0.075, 2.2, 1], [low, 0.105, 5.2, 0.9], [tail, 0.16, 5.0, 1]]) lathe(on, s, a, 431 + s * 100, KIND.POD, 0.021 * k, POD);
  }
  if (fine > 1) { // strips of old bark, half come off
    for (const [s, a, dir, long, wide, seed] of [[0.44, 2.6, 1, 0.15, 0.009, 1], [0.50, -1.9, -1, 0.11, 0.0075, 2], [0.76, 3.0, 1, 0.13, 0.008, 3], [0.83, -2.5, 1, 0.075, 0.006, 4], [1.0, 2.7, -1, 0.09, 0.0065, 5], [1.125, -2.9, -1, 0.05, 0.005, 6], [1.90, 2.9, 1, 0.085, 0.0055, 7], [2.02, -2.4, 1, 0.10, 0.005, 8], [0.36, -2.8, -1, 0.17, 0.011, 9], [0.70, 1.9, 1, 0.055, 0.006, 10]]) {
      const q = rng(500 + seed), n = 30, m = 6, mid = [], lie = 0.22, f0 = main.at(s), R = thick(s) * swell(s); let o = add(mul(f0.A, Math.cos(a)), f0.B, Math.sin(a)), T = mul(f0.T, dir), p = add(f0.p, o, R + 0.0002), X = cross(o, T); const kink = q.r(0.5, 1.4), tw = q.s(2.4), roll = q.r(0.6, 1.6);
      for (let j = 0; j <= n; j++) { const t = j / n, free = smooth(lie, 0.55, t); if (j) { let N = cross(T, X); T = norm(add(add(T, N, free * 0.02 * kink), [0, -1, 0], free * 0.085)); X = norm(add(X, T, -dot(X, T))); X = rotAbout(X, T, free * tw / n); if (t > 0.8) { N = cross(T, X); T = rotAbout(T, X, 0.18 * kink); } p = add(p, T, long / n); } const N = cross(T, X), w = wide * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.9))) * (1 + 0.25 * noise(t * 7, seed, 0)); mid.push(Array.from({ length: m + 1 }, (_, i) => { const u = i / m * 2 - 1, b = free * roll; const ang = u * (0.35 + b), rr = w / 2 / (0.35 + b); return add(add(p, X, Math.sin(ang) * rr), N, -(1 - Math.cos(ang)) * rr * (free > 0.02 ? 1 : 0.6) + 0.0004 * noise(t * 30, u * 3, seed)); })); }
      const w = own(s); sheet(wood, mid, () => 0.0006, (j, i, sd, P, N) => wood.put({ P, N, S: [(i / m - 0.5) * wide, sd * 0.004, j / n * long + 10 + seed * 0.2, wide], W: [w[0], 0.02 * (j / n) ** 2, seed * 0.37 % 1, wl], K: [KIND.STRIP, 0.8, 0, sd < 0 ? 1 : 0], L: [0, 0] }));
    }
    // tufts of lichen, soft little bushes
    for (const [s, a, big, seed] of [[0.30, 2.0, 1.3, 1], [0.41, -2.2, 1, 2], [0.545, 2.9, 1.2, 3], [0.69, -1.3, 0.8, 4], [0.79, 2.4, 1.1, 5], [0.88, -2.9, 1.2, 6], [1.0, 1.7, 0.7, 7], [1.13, 3.0, 0.75, 8], [1.905, -2.7, 0.8, 9], [1.96, 2.2, 0.7, 10], [2.17, 2.9, 0.6, 11], [0.985, -2.4, 0.9, 12]]) {
      const q = rng(600 + seed), f = main.at(s), o0 = add(mul(f.A, Math.cos(a)), f.B, Math.sin(a)), R = thick(s) * swell(s), w = own(s);
      for (let k = 0, n = Math.round(15 + 9 * big); k < n; k++) { let d = norm(add(add(o0, f.T, q.s(0.9)), cross(f.T, o0), q.s(0.9))), p = add(add(add(f.p, o0, R * 0.96), f.T, q.s(0.0022)), cross(f.T, o0), q.s(0.0022)); const long = big * q.r(0.006, 0.019), pts = [p], m = 5; for (let i = 0; i < m; i++) { d = norm(add(add(d, [q.s(1), q.s(1), q.s(1)], 0.42), [0, -1, 0], 0.16)); p = add(p, d, long / m); pts.push(p); } const c = curve(pts, orth(d), 0.0015), thin = q.r(0.00016, 0.00034); stick(wood, c, { r: x => thin * (1.15 - 0.8 * x / c.L), step: long / 9, sides: 4, sway: () => w, kind: KIND.LICHEN, offset: 12.2 + seed * 0.05, light: 0.85 }); }
    }
  }
  return { wood, green, leaves, twigs: { fork, f1, f2, stub, low, rise, tail, t1 }, hooks };
}
// A spider has spun from the upright twig behind the birds to the outer part of the branch (./thread.js). The two spots of bark where its thread is fixed, with the sway of the wood there
export function thread({ rise }) { const on = [[rise, 0.27], [{ c: main, r: thick, sway: s => [bend(s), 0, 0, LIMB_WEIGHT()] }, 2.27]].map(([o, s]) => ({ p: o.c.at(s).p, T: o.c.at(s).T, r: o.r(s), W: o.sway(s) })); return on.map(({ p, T, r, W }, i) => { const d = sub(on[1 - i].p, p), side = norm(add(d, T, -dot(d, T))); return { p: add(p, side, r), W }; }); }
// A place where a bird sits, by the distance along the branch: the top of the bark in the middle between its feet.
export function seat(s) { const f = main.at(s), r = thick(s); return { at: add(f.p, f.A, r), along: f.T, up: f.A, radius: r, axis: f.p, bend: bend(s) }; }
