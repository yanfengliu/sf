// Bigleaf hydrangea. One skeleton of shoots per seed, drawn at five levels: single petals and leaves; single leaves with photographed heads; whole shoots on cards; patches of leaves with a card per head; patches alone.
import { BLADE, DOME, PATCH, PETAL, STEM, Veg, YOUNG, gardenMaterial, petalHue } from './veg.js';
import { DOME as RIM, OVATE } from './sheet.js';
import { GOLD, TAU, add, apply, clamp, cross, dot, fan, frame, lerp, mix3, mul, noise2, norm, put, rng, smooth } from './math.js';

// One leaf of unit length, bent along its rows and folded along the midrib, wearing cell hl<i>.
function leafPiece(A, i, { rows, droop, fold = 0.32, wide = 1.22, cols = 2, tw = 0 }) {
  const g = new Veg(16), Y = []; const at = v => { let y = 0, z = 0; for (let k = 0; k < 12; k++) { const a = droop * (k + 0.5) / 12 * v; y += Math.cos(a) * v / 12; z -= Math.sin(a) * v / 12; } return [y, z, droop * v]; };
  rows.forEach((v, j) => { const [y, z, a] = at(v), end = v === 0 || v === 1, w = end ? 0 : Math.min(0.25, OVATE(v) * 0.238 * 1.10 + 0.012), row = []; const us = end ? [0] : cols === 2 ? [-1, 0, 1] : [-1, 1]; for (const u of us) { const x = u * w * wide, up = (cols === 2 ? fold : 0) * Math.abs(x), c = Math.cos(tw * v), s = Math.sin(tw * v), px = x * c - up * s, pu = x * s + up * c, [tu, tv] = A.uv('hl' + i, u * w, -0.485 + 0.965 * v); row.push(g.vert([px, y + Math.sin(a) * pu, z + Math.cos(a) * pu], [-u * fold * 0.9, Math.sin(a), Math.cos(a)].map((q, k) => q), tu, tv, BLADE, 0.62 + 0.38 * Math.min(1, v * 2.5), v * 0.35)); } Y.push(row); });
  for (let j = 0; j + 1 < Y.length; j++) { const a = Y[j], b = Y[j + 1]; if (a.length === 1) for (let k = 0; k + 1 < b.length; k++) g.tri(a[0], b[k + 1], b[k]); else if (b.length === 1) for (let k = 0; k + 1 < a.length; k++) g.tri(a[k], a[k + 1], b[0]); else for (let k = 0; k + 1 < a.length; k++) g.quad(a[k], a[k + 1], b[k + 1], b[k]); }
  for (let i = 0; i < g.n; i++) { const l = Math.hypot(g.N[i * 3], g.N[i * 3 + 1], g.N[i * 3 + 2]); for (let k = 0; k < 3; k++) g.N[i * 3 + k] /= l; } return g;
}
const headAt = (th, ph, r = 1) => { const c = Math.cos(th); return [Math.sin(th) * Math.cos(ph) * r, (c > 0 ? 0.80 : 0.52) * c * r, Math.sin(th) * Math.sin(ph) * r]; }, headN = (th, ph) => { const c = Math.cos(th), k = c > 0 ? 0.80 : 0.52; return norm([Math.sin(th) * Math.cos(ph) * k, c, Math.sin(th) * Math.sin(ph) * k]); };
// Where every petal of a mophead sits: 156 flowers of four petals each, on a head of radius 1 with its stalk at the origin and its crown towards +y. The drawn head, the head for the camera that goes right in (small/flower.js) and whoever walks on it (small/bee) take the petals from here.
// A flower: N the way out of the head there, lift how far it stands out (0..1), p its middle, F its frame (z out of the flower), s the size of its petals, low how much daylight it gets, h age and chance number. A petal: m its frame (y along it, x across), z how far its right side, its tip and its left side are bent up, c which of the four photographs it wears.
// lean: how far a flower turns away from straight out, open: how flat its four petals lie, in quarters of a turn, calm: how evenly they are bent.
export function florets({ seed, n, size, lean, open, calm }) {
  const r = rng(seed), out = []; for (let i = 0; i < n; i++) {
    const th = Math.acos(1 - (i + 0.5) / n * (1 - Math.cos(1.98))), ph = i * GOLD + (r() - 0.5) * 0.3, N = headN(th, ph), lift = r(), p = headAt(th, ph, 0.86 + 0.20 * lift), s = size * (0.80 + 0.36 * r()), tilt = [N[0] + (r() - 0.5) * lean, N[1] + (r() - 0.5) * lean, N[2] + (r() - 0.5) * lean], F = frame(p, cross(norm(tilt), [0.3, 0.9, 0.2]), tilt), low = (0.60 + 0.40 * smooth(1.95, 1.0, th)) * (0.55 + 0.45 * lift), h = petalHue(0, r()), a0 = r() * TAU, cup = open[0] + open[1] * r(), petals = [];
    for (let k = 0; k < 4; k++) { const t = cup + (r() - 0.5) * 0.7 * calm, c = Math.floor(r() * 4), m = mul(F, fan(a0 + k * TAU / 4 + (r() - 0.5) * 0.2, t, [0, 0, (k & 1) * 0.02 - 0.02], s)); petals.push({ m, c, z: [-0.16 + 0.34 * r(), -0.16 + 0.44 * (r() - 0.4), -0.16 + 0.34 * r()].map(x => x * calm) }); }
    out.push({ N, lift, p, F, s, low, h, petals });
  } return out;
}
// The three heads that all bushes share. In the first two each flower shows its four petals, side by side with gaps between them; in the third, which only the leafy bushes carry, large petals stand every way.
export const HEADS = [{ seed: 11, n: 122, size: 0.166, lean: 0.40, open: [0.00, 0.26], calm: 0.45 }, { seed: 18, n: 138, size: 0.152, lean: 0.46, open: [0.04, 0.34], calm: 0.60 }, { seed: 25, n: 156, size: 0.212, lean: 0.85, open: [0.1, 0.45], calm: 1 }];
// Mophead of separate petals, two triangles each.
export function mophead(A, o) {
  const g = new Veg(2700); for (const { N, s, low, h, petals } of florets(o)) for (const { m, c, z } of petals) {
    const q = [[0, -0.06, 0], [0.70, 0.60, z[0]], [0, 1.24, z[1]], [-0.70, 0.60, z[2]]], uv = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], b = g.n, P = q.map(v => apply(m, v)), fn = norm([m[6], m[7], m[8]]);
    P.forEach((p, i) => { const out = i === 0 ? 0 : 1, sd = i === 1 ? 0.42 : i === 3 ? -0.42 : 0, sl = i === 2 ? 0.38 : i === 0 ? -0.20 : 0.05, nn = norm(add(add(add(fn, [m[0] / s, m[1] / s, m[2] / s], sd), [m[3] / s, m[4] / s, m[5] / s], sl), N, 0.22)), [u, v] = A.uv('pt' + c, uv[i][0] * 0.985, uv[i][1] * 0.985); g.vert(p, nn, u, v, PETAL, (out ? 1 : 0.66) * low, 0, 0.5, h); }); g.quad(b, b + 1, b + 2, b + 3);
  }
  dome(A, g, 0, [0, 0.75, 1.4, 1.95], 8, 0.84, o.calm < 1 ? 0.38 : 0.52); return g;
}
// Photographed head wrapped on a dome.
function dome(A, g, cell, rings, seg, k = 1, ao = 1) {
  const c = A.by['hd' + cell], id = []; rings.forEach((th, j) => { const row = [], n = th ? seg : 1; for (let i = 0; i < n + (th ? 1 : 0); i++) { const ph = i / seg * TAU, q = th / RIM * 0.5; row.push(g.vert(headAt(th, ph, k), headN(th, ph), ...A.uv('hd' + cell, Math.cos(ph) * q, Math.sin(ph) * q), DOME, ao * (0.45 + 0.55 * smooth(1.95, 0.9, th)), 0, 0.5, 0.5)); } id.push(row); });
  for (let j = 0; j + 1 < id.length; j++) for (let i = 0; i < seg; i++) { const a = id[j], b = id[j + 1]; if (a.length === 1) g.tri(a[0], b[i + 1], b[i]); else g.quad(a[i], a[i + 1], b[i + 1], b[i]); } return g;
}
// The head for the second level: the same flowers in the same places, each one photograph on a card.
function headCards(A, c, o) {
  const g = new Veg(o.n * 4 + 60); dome(A, g, c, [0, 0.62, 1.22, 1.72, 1.95], 8, 0.84, 0.40); florets(o).forEach(({ N, p, F, s, low, h }, i) => { const n = [F[6], F[7], F[8]], w = s * 1.24 / 0.45; g.card(A.rect('fl' + (i & 1)), [...F.slice(0, 9), ...p], { w, h: w, kind: PETAL, crown: norm(add(n, N, 0.35)), ao: low, sway: 0, hue: h, bend: 0.12 }); }); return g;
}
function headNear(A, seed, n = 46) { const g = new Veg(280), r = rng(seed); dome(A, g, seed % 3, [0, 0.62, 1.22, 1.72, 1.95], 9, 0.92, 0.80); for (let i = 0; i < n; i++) { const th = Math.acos(1 - (i + 0.5) / n * (1 - Math.cos(1.92))), ph = i * GOLD + r() * 0.4, lift = r(), N = headN(th, ph), t = add(N, [r() - 0.5, r() - 0.5, r() - 0.5], 0.95), m = frame(headAt(th, ph, 0.93 + 0.11 * lift), cross(norm(t), [0.2, 0.9, 0.4]), t), w = 0.50 + 0.14 * r(); g.card(A.rect('fl' + (i & 1)), m, { w, h: w, kind: PETAL, crown: norm(add(N, norm(t), 0.9)), ao: (0.62 + 0.38 * smooth(1.95, 0.9, th)) * (0.72 + 0.28 * lift), sway: 0, hue: petalHue(0, r()), bend: 0.3 }); } return g; }

// No two heads of a full bush are alike: small green ones that have just opened, full ones, fading ones, some so heavy that they hang; and they press against each other instead of growing through each other.
function crowd(S, seed, { headR, old }) {
  const q = rng(seed * 101 + 7), H = S.filter(s => s.head), a0 = q(); H.forEach((s, i) => { // a: evenly spread over the bush, so that every bush has its share of each
    const a = (a0 + i * 0.618034) % 1, b = q(), young = a < 0.15, faded = a > 1 - old * 0.8, turning = !faded && a > 0.90 - old * 0.8, hang = q() < 0.20 && s.d[1] < 0.86;
    s.head = { r: headR * (young ? 0.44 + 0.24 * b : faded ? 0.66 + 0.24 * b : 0.66 + 0.50 * b), age: young ? YOUNG + 0.01 : faded ? 0.60 + 0.32 * q() : turning ? 0.26 + 0.30 * q() : 0.18 * q() * q(), nod: hang ? 1.1 + 0.9 * q() : 0.10 + 0.50 * q(), cell: Math.floor(q() * 2) }; s.p = add(s.p, s.axis, (young ? 0.030 : 0) + 0.05 * (q() - 0.6)); if (hang) s.p[1] -= 0.03 + 0.03 * q();
  });
  const mid = s => { const a = norm([s.axis[0] + s.d[0] * s.head.nod, s.axis[1], s.axis[2] + s.d[2] * s.head.nod]); return add(s.p, a, s.head.r * 0.55); };
  for (let k = 0; k < 14; k++) for (let i = 0; i < H.length; i++) for (let j = 0; j < i; j++) { const a = H[i], b = H[j], A = mid(a), B = mid(b), e = [A[0] - B[0], (A[1] - B[1]) * 1.1, A[2] - B[2]], l = Math.hypot(...e) || 1e-3, near = (a.head.r + b.head.r) * 0.94 - l; if (near <= 0) continue; const w = near * 0.5 / l; a.p = a.p.map((x, n) => x + e[n] * w * [1, 0.6, 1][n]); b.p = b.p.map((x, n) => x - e[n] * w * [1, 0.6, 1][n]); }
}

// Skeleton: where every shoot ends, which way it points and what it carries. Flowers sit side by side in a cap over the bush (cap: how far down its sides, in radians);
// below them the shoots carry only leaves, and a few of this year's stand above everything (spring).
export function skeleton(seed, { R = 0.50, H = 0.85, shoots = 58, heads = 22, cap = 1.12, old = 0.1, upright = 0.5, headR = 0.098, spring = 0 } = {}) {
  const r = rng(seed), S = [], y0 = H * 0.34, lump = (d, k) => 0.84 + 0.32 * noise2(d[0] * 1.6 + seed * 3.1 + d[1] * 1.6, d[2] * 1.6 + k);
  const grow = (d, q, up, o) => { const p = [d[0] * R * q, y0 + d[1] * (d[1] > 0 ? H - y0 : y0 * 0.75) * lerp(q, 1, o.inner ? 0 : 0.35), d[2] * R * q], k = 0.95 - 0.55 * up, axis = norm([d[0] * k + (r() - 0.5) * 0.30, 0.45 + 0.75 * up + 0.4 * d[1] + (r() - 0.5) * 0.16, d[2] * k + (r() - 0.5) * 0.30]); S.push({ p, d, axis, a0: r() * TAU, len: 0.20 + 0.12 * r(), size: 0.86 + 0.26 * r(), ao: lerp(0.55, 1, smooth(-0.35, 0.55, d[1])) * (o.inner ? 0.62 : 1), phase: r(), seed: r(), th: Math.acos(d[1]), inner: !!o.inner, ...o }); return S.at(-1); };
  const dir = (c, ph) => { const s = Math.sqrt(Math.max(0, 1 - c * c)); return [s * Math.cos(ph), c, s * Math.sin(ph)]; };
  for (let i = 0; i < heads; i++) { const c = 1 - (i + 0.5 + (r() - 0.5) * 0.8) / heads * (1 - Math.cos(cap)), d = dir(clamp(c, -1, 1), i * GOLD + (r() - 0.5) * 0.45 * Math.min(1, i / 4)), s = grow(d, lump(d, 5) * (0.96 + 0.10 * r()), upright, {}), a = r(); s.head = { r: headR * (0.80 + 0.36 * r()), age: a < 1 - old * 1.6 ? 0.18 * r() : a < 1 - old * 0.55 ? 0.25 + 0.30 * r() : 0.6 + 0.4 * r(), nod: 0.15 + 0.45 * r(), cell: Math.floor(r() * 3) }; }
  if (heads > 6) crowd(S, seed, { headR, old });
  const n = shoots - heads - spring, c0 = heads > 6 ? Math.cos(cap * 0.82) : 1; for (let i = 0; i < n; i++) { const inner = i % 4 === 3, c = lerp(c0, -0.16, (i + 0.5 + (r() - 0.5) * 3) / n), d = dir(clamp(inner ? lerp(c, 0.8, 0.5) : c, -1, 1), i * GOLD * 1.31 + (r() - 0.5) * 1.1); grow(d, lump(d, 5) * (0.90 + 0.14 * r()) * (inner ? 0.62 : 1), upright, { inner }); }
  for (let i = 0; i < spring; i++) { const d = dir(0.72 + 0.26 * r(), (i + 0.3 * r()) * TAU / spring), s = grow(d, lump(d, 5) * 0.9, 1.1, { young: true }); s.p[1] += 0.10 + 0.10 * r(); s.axis = norm([s.axis[0] * 0.6, 1, s.axis[2] * 0.6]); s.size = 0.92 + 0.2 * r(); }
  return { S, R, H, seed };
}
export const pairs = s => s.young ? [[0.0, 0.16, 0.085], [0.018, 0.34, 0.130], [0.060, 0.55, 0.160], [0.125, 0.78, 0.168], [0.200, 1.02, 0.160], [0.285, 1.25, 0.145]] : s.head ? [[0.012, 1.18, 0.135], [0.055, 1.38, 0.165], [0.125, 1.5, 0.165], [0.20, 1.6, 0.155]] : [[0.0, 0.34, 0.075], [0.022, 0.62, 0.118], [0.062, 0.92, 0.152], [0.118, 1.18, 0.168], [0.185, 1.42, 0.165], [0.265, 1.55, 0.150]];
// The leafy part of a shoot; how long it is where the ground cuts it short; and which way its first pair of leaves points.
export const TOP = 0.36, longOf = s => Math.min(TOP, Math.max(0.1, (s.p[1] - 0.06) / Math.max(s.axis[1], 0.2))), sideOf = s => { const x = norm(cross(s.axis, [0.21, 0.1, 0.97])); return add([x[0] * Math.cos(s.a0), x[1] * Math.cos(s.a0), x[2] * Math.cos(s.a0)], cross(x, s.axis), Math.sin(s.a0)); };
// A shoot is never quite straight: it bows a little and changes its direction at every pair of leaves. How far that of chance number c is out of the straight line so far below its tip, towards its first pair of leaves and across; n: which pair stands there, long: length of the leafy part. The same lines stand in the shader of small/foliage.js.
export function bowed(c, down, n, long = TOP) { const d = clamp(down, 0, long), a = (0.0070 + 0.0035 * Math.sin(c * 23)) * (0.5 - 0.5 * Math.cos(TAU * d / long)), z = (0.0013 + 0.0005 * Math.sin(c * 71)) * (n % 2 ? -1 : 1) * Math.min(1, d / 0.02, (long - d) / 0.02); return [a * Math.cos(c * 40) + z, a * Math.sin(c * 40)]; }
const onStem = (s, down, n) => { const D = sideOf(s), [x, y] = bowed(s.seed, down, n, longOf(s)); return add(add(add(s.p, s.axis, -down), D, x), cross(s.axis, D), y); };
// Calls fn(position, direction, upper side, length, order down the shoot 0..1, random) for every leaf.
export function leaves(sk, fn) { for (const s of sk.S) { const r = rng(Math.floor(s.seed * 1e6)), list = pairs(s); list.forEach(([down, e0, L], k) => { for (let j = 0; j < 2; j++) { const a = s.a0 + k * Math.PI / 2 + j * Math.PI + (r() - 0.5) * 0.5, e = e0 + (r() - 0.5) * 0.42, x = norm(cross(s.axis, [0.21, 0.1, 0.97])), z = cross(x, s.axis), rad = add([x[0] * Math.cos(a), x[1] * Math.cos(a), x[2] * Math.cos(a)], z, Math.sin(a)), u = norm(add([s.axis[0] * Math.cos(e), s.axis[1] * Math.cos(e), s.axis[2] * Math.cos(e)], rad, Math.sin(e))), f = add([s.axis[0] * Math.sin(e), s.axis[1] * Math.sin(e), s.axis[2] * Math.sin(e)], rad, -Math.cos(e)); const t = k / (list.length - 1), size = L * s.size * (0.86 + 0.26 * r()), look = { cell: pick(r(), r(), t), droop: r(), roll: (r() - 0.5) * 0.5, phase: r(), hue: s.young ? 0.60 + 0.24 * r() : leafHue(r(), r(), t) }; fn(s, onStem(s, down * 1.25, k), u, f, size, t, look); } }); } }
export const headFrame = s => { const a = norm([s.axis[0] + s.d[0] * s.head.nod, s.axis[1], s.axis[2] + s.d[2] * s.head.nod]); return frame(add(s.p, a, s.head.r * 0.42), a, [Math.cos(s.a0), 0, Math.sin(s.a0)], s.head.r); };
const leafHue = (x, y, k) => x < 0.010 + 0.045 * k * k ? 0.89 + 0.11 * y * y : clamp(0.44 + (k < 0.3 ? 0.18 : 0) + (y - 0.5) * 0.75, 0, 0.87), pick = (x, y, k) => k < 0.2 ? 3 : x < 0.05 + 0.10 * k ? 2 : y < 0.5 ? 0 : 1;

// The way of every stem from the ground to the tip of its shoot: four points, of which the last two lie on the axis the leaves sit on.
export function stemPaths(sk, share = 1) { const r = rng(sk.seed + 77), out = []; sk.S.forEach((s, i) => { if (i % share) return; const b = [s.d[0] * 0.10 + (r() - 0.5) * 0.06, 0, s.d[2] * 0.10 + (r() - 0.5) * 0.06], low = add(s.p, s.axis, -longOf(s)), mid = [lerp(b[0], low[0], 0.62), Math.max(0.05, low[1] * 0.45), lerp(b[2], low[2], 0.62)]; out.push({ s, P: [b, mid, low, s.p] }); }); return out; }
function stems(g, sk, seg, share) { for (const { s, P } of stemPaths(sk, share)) g.limb([...P.slice(0, 3), onStem(s, longOf(s) / 2, 0), P[3]], 0.0068, 0.0034, seg, { ao: 0.30, ao1: 0.75 * s.ao, sway: 0, sway1: 0.35, phase: s.phase, hue: 0.9, hue1: 0.0 }); }
export function hydrangeaLods(A, opts, seed) {
  const sk = skeleton(seed, opts), near4 = [0, 0.15, 0.42, 0.74, 1], hero = [0, 1, 2, 3].flatMap(i => [0.35, 0.95, 1.6].map((droop, j) => leafPiece(A, i, { rows: near4, droop, tw: (j - 1) * 0.25 }))), slim = [0, 1, 2, 3].flatMap(i => [0.45, 1.15].map(droop => leafPiece(A, i, { rows: [0, 0.22, 0.66, 1], droop, cols: 1, fold: 0.22 })));
  const shade = (s, k) => s.ao * lerp(1, 0.52, k), H0 = heroHeads(A), H1 = nearHeads(A);
  const g0 = new Veg(24000); leaves(sk, (s, p, u, f, L, k, q) => { const dr = k < 0.3 ? 0 : q.droop < 0.6 ? 1 : 2; g0.add(hero[q.cell * 3 + dr], frame(p, u, f, L, q.roll), { ao: shade(s, k), sway: 0.35, flex: 0.6, phase: (s.phase + 0.13 * q.phase) % 1, hue: q.hue, crown: s.d, soft: 0.10 }); }); stems(g0, sk, 4, 1);
  for (const s of sk.S) if (s.head) { const b = g0.n; g0.add(H0[s.head.cell], headFrame(s), { ao: 0.55 + 0.45 * s.ao, sway: 0.35, phase: s.phase, hue: s.head.age, spread: 0 }); repack(g0, b, H0[s.head.cell], s.head.age); }
  const g1 = new Veg(5000); leaves(sk, (s, p, u, f, L, k, q) => { g1.add(slim[q.cell * 2 + (k < 0.3 || q.droop < 0.6 ? 0 : 1)], frame(p, u, f, L, q.roll), { ao: shade(s, k), sway: 0.35, flex: 0.6, phase: (s.phase + 0.13 * q.phase) % 1, hue: q.hue, crown: s.d, soft: 0.16 }); }); stems(g1, sk, 3, 2);
  for (const s of sk.S) if (s.head) { const b = g1.n; g1.add(H1[s.head.cell], headFrame(s), { ao: 0.55 + 0.45 * s.ao, sway: 0.35, phase: s.phase }); repack(g1, b, H1[s.head.cell], s.head.age); }
  (hydrangeaLods.last ??= []).push(sk); return { sk, g0, g1, g2: mid(A, sk), g3: sparse(A, sk), g4: far(A, sk) };
}
// The head's age is only known when it is placed: write it into each floret's packed byte.
// Every corner of a petal must carry the same byte: age and random number share it, and a blend of two values would read as stripes.
// How old a flower is that sits at a height of its head: towards the crown they are further on, k 0.72 to 1.14. What has withered stays withered, and what has just opened (YOUNG) is green all over.
export const aged = (age, k = 0.92) => age > YOUNG ? age : Math.min(0.95, age * k);
function repack(g, b, piece, age) { let seen = 0, first = 0; for (let i = 0; i < piece.n; i++) { const k = piece.U[i * 3 + 2]; let y = piece.P[i * 3 + 1]; if (k === PETAL) { if (seen++ % 4 === 0) first = y; y = first; } const a = aged(age, 0.72 + 0.42 * clamp(y * 1.25)); g.D[(b + i) * 4 + 3] = k === PETAL ? petalHue(a, (piece.D[i * 4 + 3] * 63.75 % 1) * 1.34) : a; } }
const memo = new WeakMap(), once = (A, k, f) => { let m = memo.get(A); if (!m) memo.set(A, m = {}); return m[k] ??= f(); };
const heroHeads = A => once(A, 'h0', () => HEADS.map(o => mophead(A, o))), nearHeads = A => once(A, 'h1', () => HEADS.map((o, i) => o.calm < 1 ? headCards(A, i, o) : headNear(A, 3 + i))), midHeads = A => once(A, 'h2', () => [0, 1, 2].map(i => dome(A, new Veg(32), i, [0, 0.95, 1.8], 6)));

function mid(A, sk) {
  const g = new Veg(900), r = rng(sk.seed + 5), H = midHeads(A); for (const s of sk.S) {
    const c = Math.floor(r() * 3), R = 0.31 * s.size, hue = leafHue(r(), r(), 0.5); if (!s.head || r() < 0.7) g.card(A.rect('rs' + c), frame(add(s.p, s.axis, s.head ? -0.05 : -0.02), cross(s.axis, [Math.cos(s.a0), 0.2, Math.sin(s.a0)]), s.axis), { w: R, h: R, bend: 0.5, nx: 2, ny: 1, crown: norm(add(s.d, [0, 0.35, 0])), ao: s.ao * 0.94, sway: 0.4, phase: s.phase, hue });
    if (s.head) { const a = headFrame(s), e = [a[9], a[10], a[11]], b = add(s.p, s.axis, -0.16), x = norm(cross(s.axis, [s.d[2], 0.2, -s.d[0]])), i = [0, 1].map(j => { const p = j ? e : b; return [-1, 1].map(k => g.vert(add(p, x, 0.0045 * k), norm([s.d[0], 0.2, s.d[2]]), j, k, STEM, 0.45 + 0.35 * j, 0.3 + 0.1 * j, s.phase, 0)); }); g.quad(i[0][0], i[0][1], i[1][1], i[1][0]); }
    if (s.d[1] < 0.62 || s.head) { const out = s.d[1] < 0.62 ? norm([s.d[0], 0.12, s.d[2]]) : [Math.cos(s.a0), 0.1, Math.sin(s.a0)]; g.card(A.rect('ss' + (c & 1)), frame(add(s.p, s.axis, -0.30), add(s.axis, [0, 0.4, 0]), out), { w: 0.40, h: 0.40, foot: 0.12, bend: 0.2, crown: norm(add(s.d, [0, 0.1, 0])), ao: s.ao * 0.72, ao0: s.ao * 0.4, sway: 0.4, phase: s.phase, hue: 0.4 }); }
    if (s.head) { const b = g.n; g.add(H[s.head.cell], headFrame(s), { ao: 0.6 + 0.4 * s.ao, sway: 0.4, phase: s.phase }); for (let i = b; i < g.n; i++) g.D[i * 4 + 3] = s.head.age; }
  } return g;
}
function sparse(A, sk) {
  const g = new Veg(200), r = rng(sk.seed + 6); sk.S.forEach((s, i) => { if (i % 5 > 1) return; const o = norm([s.d[0] * 0.75 + (r() - 0.5) * 0.7, 0.75 + (r() - 0.5) * 0.5, s.d[2] * 0.75 + (r() - 0.5) * 0.7]), k = 0.43 * s.size; g.card(A.rect('hf0'), frame(add(s.p, s.axis, -0.07), cross(o, [Math.cos(s.a0), 0.2, Math.sin(s.a0)]), o), { w: k, h: k, bend: 0.55, kind: PATCH, crown: norm(add(s.d, [0, 0.35, 0])), ao: s.ao * 0.96, sway: 0.3, phase: s.phase, hue: 0.25 + 0.4 * r() }); });
  const H = once(A, 'h3', () => [0, 1, 2].map(i => dome(A, new Veg(12), i, [0, 1.55], 4, 1.12))); for (const s of sk.S) if (s.head) { const b = g.n; g.add(H[s.head.cell], headFrame(s), { ao: 0.6 + 0.4 * s.ao, sway: 0.3, phase: s.phase }); for (let i = b; i < g.n; i++) g.D[i * 4 + 3] = s.head.age; } return g;
}
// A quarter of the shoots as larger patches, each showing about as much flower as really stands around it (the heads in the picture are a third smaller), so that lumps and drifts stay where they were.
function far(A, sk) {
  const g = new Veg(120), r = rng(sk.seed + 9), H = sk.S.filter(s => s.head); sk.S.forEach((s, i) => { if (i % 4 !== 1) return; const near = H.filter(h => Math.hypot(h.p[0] - s.p[0], h.p[1] - s.p[1], h.p[2] - s.p[2]) < 0.34).length, q = Math.min(3, Math.ceil(near * 0.85)), o = norm([s.d[0] * 0.75 + (r() - 0.5) * 0.7, 0.75 + (r() - 0.5) * 0.5, s.d[2] * 0.75 + (r() - 0.5) * 0.7]), k = 0.62 * s.size; g.card(A.rect('hf' + q), frame(add(s.p, s.axis, -0.05), cross(o, [Math.cos(s.a0), 0.2, Math.sin(s.a0)]), o), { w: k, h: k, bend: 0.5, kind: PATCH, crown: norm(add(s.d, [0, 0.35, 0])), ao: s.ao * 0.90, sway: 0.3, phase: s.phase, hue: 0.12 + 0.4 * r() }); }); return g;
}
// Flower colours, linear. Names are what a gardener would call them.
export const FLOWERS = { rose: [0.50, 0.060, 0.155], pink: [0.60, 0.215, 0.30], blush: [0.70, 0.50, 0.49], lavender: [0.46, 0.310, 0.50], violet: [0.25, 0.155, 0.43], blue: [0.26, 0.320, 0.55], white: [0.735, 0.705, 0.665], green: [0.50, 0.53, 0.22], crimson: [0.38, 0.018, 0.06], dusty: [0.56, 0.385, 0.325], cream: [0.72, 0.68, 0.47], magenta: [0.45, 0.040, 0.23], salmon: [0.60, 0.20, 0.165], pearl: [0.74, 0.665, 0.715], shell: [0.72, 0.52, 0.61], hot: [0.62, 0.080, 0.215], purple: [0.32, 0.105, 0.40], yellow: [0.74, 0.60, 0.12] };
