// What has no feathers on it: eyes and lids, beak, legs and feet; a dark core under the plumage that closes the gaps between the feathers; and for the distance the whole body as one skin.
//   bare(body, paint) → one mesh for each level of detail and one with the two eyeballs alone: { p, n, b, c, u, i }: places in metres, normals, bones, colours, two free numbers, triangles
// What the place of a corner means depends on its part (look.js, `solid`): most lie on the resting bird, a lid in the directions of its eye, a leg along its bone, a toe along the toe, the core of the wing along the arm.
import { inHead, rot, clamp, mix, smooth } from './rig.js';
import { BEAKS } from './horn.js';

const { sin, cos, sqrt, abs, sign, min, max, hypot, floor, round, PI, atan2 } = Math, D = PI / 180, MM = 0.001;
export const PART = { skin: 0, horn: 1, lid: 2, ball: 3, leg: 5, toe: 6, wing: 7, mouth: 8 };
// The eye, in millimetres from the middle of the iris: the cornea is a ball of radius `bulge` whose middle lies `deep` below the iris, the white of the eye a larger one; `edge`: where the lids end when it is open; `roll`: as far as that their edge is a soft roll, which moves as one piece (eye.js draws it).
export const EYE = { bulge: 4.4, deep: 2.86, ball: 7, under: 6.15, iris: 3.34, edge: 3.50, roll: 4.30 };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const n = 1 / (hypot(a[0], a[1], a[2]) || 1); return [a[0] * n, a[1] * n, a[2] * n]; }, lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
// A smooth line through points, t from 0 to 1.
export const line = pts => t => { const n = pts.length - 1, f = clamp(t, 0, 1) * n, i = min(n - 1, floor(f)), u = f - i, a = pts[max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[min(n, i + 2)]; return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)); };

class Mesh {
  constructor() { Object.assign(this, { p: [], n: [], b: [], c: [], u: [], i: [] }); }
  get size() { return this.p.length / 3; }
  corner(p, n, b, c, u = [0, 0]) { this.p.push(p[0] * MM, p[1] * MM, p[2] * MM); this.n.push(...n); this.b.push(...b); this.c.push(c[0], c[1], c[2], c[3] ?? 1); this.u.push(u[0], u[1]); return this.size - 1; }
  // A sheet of nu × nv fields. at(s, t) → { p, c, u, b, n }; its normals follow from its shape, `out` is a point behind it (or 1 / -1 to say which side is out). round: the last column meets the first.
  sheet(nu, nv, at, { out = 1, round: loop = false, bones } = {}) {
    const g = [], v0 = this.size, w = nv + 1; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) g.push(at(i / nu, j / nv)); const P = (i, j) => { if (loop) j = (j % nv + nv) % nv; return g[clamp(i, 0, nu) * w + clamp(j, 0, nv)].p; };
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = g[i * w + j]; let n = q.n; if (!n) { const du = sub(P(i + 1, j), P(i - 1, j)), dv = sub(P(i, j + 1), P(i, j - 1)); n = cross(du, dv); if (hypot(...n) < 1e-9) { const e = i === 0 ? 1 : -1; n = cross(sub(P(i + e, j), P(i, j)).map(v => v * e), sub(P(i + e, j + 1), P(i + e, j - 1))); } n = unit(n); const s = typeof out === 'number' ? out : dot(n, sub(q.p, out)) < 0 ? -1 : 1; n = n.map(v => v * s); } this.corner(q.p, n, q.b ?? bones, q.c, q.u); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = v0 + i * w + j; this.i.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  }
  pack() { const n = this.size, N = new Int16Array(n * 2), byte = a => Uint8Array.from(a, v => round(clamp(v, 0, 1) * 255)); for (let i = 0; i < n; i++) { const [x, y, z] = [this.n[i * 3], this.n[i * 3 + 1], this.n[i * 3 + 2]], l = abs(x) + abs(y) + abs(z) || 1; let a = x / l, b = y / l; if (z < 0) { const t = a; a = (1 - abs(b)) * (t >= 0 ? 1 : -1); b = (1 - abs(t)) * (b >= 0 ? 1 : -1); } N[i * 2] = round(a * 32767); N[i * 2 + 1] = round(b * 32767); } return { p: Float32Array.from(this.p), n: N, b: Uint8Array.from(this.b), c: byte(this.c.map((v, k) => k % 4 < 3 ? sqrt(max(0, v)) : v)), u: Uint16Array.from(this.u, v => round(clamp(v, 0, 1) * 65535)), i: Uint32Array.from(this.i) }; }
}

// ---- the trunk, neck and head as one skin. inside: millimetres below the surface; paint: null for the dark core
function trunk(M, B, nu, na, inside, tone) { const S = [0, 0, 0]; void S; M.sheet(nu, na, (s, t) => { const u = mix(0.2, B.end - 0.2, s), a = t * 2 * PI, f = B.frame(u, a), [j, k, w] = B.bones(u); return { p: add(f.p, f.n, -inside), n: f.n, c: tone(u, a, f), b: [j, k, round(w * 255), PART.skin], u: [u / B.end, t] }; }, { round: true }); }

// ---- the core of the wing: skin and bone between the coverts above and below. Its corners say where on the arm they are: x: how far behind the bones along the quills, y: how high, u: [along the arm, how far ahead of the bones]
export const ARM = { from: -1, to: 2.08, ahead: 1.15 }; // the range of the two numbers in u
function wing(M, B, nt, nc, { behind, thick, tone }) {
  for (const side of [0, 1]) for (const up of [1, -1]) M.sheet(nt, nc, (s, c) => { const t = mix(-0.35, 2.05, s), front = t < 0 ? 0 : t < 1 ? 1.02 : 0, q = c * 2 - 1, l = q < 0 ? front * -q : 0, d = q > 0 ? q * behind(t) : t >= 1 ? q * mix(3.4, 1.6, t - 1) : 0, y = up * thick * sqrt(max(0, 1 - (q < 0 && t < 1 ? (q * 1.0) ** 4 : q > 0 ? q ** 6 : q ** 4))) * mix(1, 0.55, clamp(t - 1, 0, 1)); return { p: [d, y + (up > 0 ? 0.1 : -0.1), 0], n: [0, up, 0], c: tone(t, l, up), b: [side, up > 0 ? 1 : 0, 0, PART.wing], u: [(t - ARM.from) / (ARM.to - ARM.from), l / ARM.ahead] }; });
}

// ---- the eye. Places of its corners: ahead, up, out, seen from the middle of the iris.
const ball = r => max(r < EYE.bulge ? sqrt(EYE.bulge ** 2 - r * r) - EYE.deep : -9, sqrt(EYE.ball ** 2 - min(r, 6.9) ** 2) - EYE.under); // how far out the eyeball reaches at r from its middle
const tag = (e, part, k = 0) => [e, k, 0, part];
function eyeball(M, e, rings, spokes) { M.sheet(rings, spokes, (s, t) => { const r = s * (EYE.edge + 0.25), a = t * 2 * PI, x = r * cos(a), y = r * sin(a), R = r < 3.3 ? EYE.bulge : EYE.ball, z = ball(r); return { p: [x, y, z], n: unit([x, y, sqrt(max(0.01, R * R - r * r))]), c: [0.1, 0.05, 0.02], b: tag(e, PART.ball), u: [0, 0] }; }, { round: true }); }
// Fine bristles between the warts of the roll, longer on the upper lid. They go with it: the second number of u is 0 as on the edge, the fourth of the colour says what they are.
function bristles(M, e) {
  let s = 4711 + e * 977; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, n = 116; for (let i = 0; i < n; i++) {
    const a = (i + 0.9 * rnd()) / n * 2 * PI, top = 0.5 + 0.5 * sin(a), r = EYE.edge + 0.22 + 0.52 * rnd(), long = (0.13 + 0.30 * rnd() * (0.35 + 0.65 * top) + 0.16 * top * rnd()) * (0.8 + 0.4 * rnd()), w = 0.0065 + 0.0045 * rnd(), rise = (38 + 30 * rnd()) * D, side = (rnd() - 0.5) * 1.3, bend = 0.6 + 0.9 * rnd(), sway = (rnd() - 0.5) * 1.1, o = [cos(a), sin(a), 0], t = [-sin(a), cos(a), 0], z = ball(r) + 0.36; if (rnd() < 0.18) continue;
    M.sheet(6, 3, (u, v) => { const f = v * 2 * PI, l = u * long, lean = rise - bend * u * 0.6, g = side + sway * u * 0.5, d = [0, 1, 2].map(k => o[k] * cos(lean) * cos(g) + t[k] * cos(lean) * sin(g) + (k === 2 ? sin(lean) : 0)), x = unit(cross(d, [0, 0, 1])), y = cross(x, d), q = w * (1 - 0.90 * u ** 1.5), n = [0, 1, 2].map(k => x[k] * cos(f) + y[k] * sin(f)); return { p: [o[0] * r + d[0] * l + n[0] * q, o[1] * r + d[1] * l + n[1] * q, z + d[2] * l + n[2] * q], n, c: [0.055 + 0.05 * u, 0.043 + 0.035 * u, 0.040 + 0.03 * u, 0], b: tag(e, PART.lid), u: [u, 0] }; }, { round: true });
  }
}
// A soft cloth over points [x, y, height] within r of the middle: a polynomial of the fourth degree, so that the skin round an eye has no ripples of its own. -> (x, y) => height
function drape(points, r) {
  const n = 15, A = Array.from({ length: n }, () => new Float64Array(n + 1)), of = (x, y) => { const o = []; for (let k = 0; k <= 4; k++) for (let i = 0; i <= k; i++) o.push(x ** (k - i) * y ** i); return o; }; for (const [x, y, z] of points) { const d = (x * x + y * y) / (r * r); if (d > 1) continue; const w = (1 - d) ** 2 + 0.02, b = of(x / r, y / r); for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] += w * b[i] * b[j]; A[i][n] += w * b[i] * z; } }
  for (let i = 0; i < n; i++) { A[i][i] += 1e-6; let m = i; for (let j = i + 1; j < n; j++) if (abs(A[j][i]) > abs(A[m][i])) m = j; [A[i], A[m]] = [A[m], A[i]]; for (let j = 0; j < n; j++) if (j !== i) { const f = A[j][i] / A[i][i]; for (let k = i; k <= n; k++) A[j][k] -= f * A[i][k]; } } const c = A.map((a, i) => a[n] / a[i]); return (x, y) => of(x / r, y / r).reduce((s, b, i) => s + b * c[i], 0);
}
function eyes(M, B, { rings, spokes }) {
  const L = B.K.coat; for (const e of [0, 1]) {
    const F = B.eyeFrame(e); eyeball(M, e, max(3, round(rings * 0.35)), spokes);
    // the skin round it: from the edge of the lids to a little below the first feathers. How the head lies there is taken from its surface.
    const far = new Float64Array(spokes + 1), under = []; for (let j = 0; j <= spokes; j++) { const a = j / spokes * 2 * PI; let r = 4; while (r < 12 && L.bare(r * cos(a), r * sin(a)) < 1) r += 0.05; far[j] = r + 1.1; } for (let u = B.end - 45; u < B.end; u += 0.8) for (let k = -50; k <= 90; k += 2) { const d = sub(B.at(u, (e ? 180 - k : k) * D), F.E); under.push([dot(d, F.H), dot(d, F.U), dot(d, F.A)]); } const level = drape(under, 9.5);
    // It goes down under the feathers evenly, whatever little lobes its border has (they would stand as broad stripes on the lower lid), and before the eye, where the feathers lie over it with their tips, all at once.
    const even = far.map((_, j) => { const n = Math.ceil(spokes / 18); let sum = 0; for (let k = -n; k <= n; k++) sum += far[(j + k + spokes) % spokes]; return sum / (2 * n + 1); });
    M.sheet(rings, spokes, (s, t) => { const a = t * 2 * PI, j = round(t * spokes), q = s ** 1.35, r = mix(EYE.edge, far[j], q), Q = (r - EYE.edge) / (even[j] - EYE.edge), front = smooth(0.2, 0.75, cos(a)), x = r * cos(a), y = r * sin(a), hug = ball(r) + 0.10 + 0.32 * sqrt(1 - (1 - min(1, (r - EYE.edge) / 0.26)) ** 2) - 0.16 * smooth(4.12, 4.6, r), k = smooth(0.14, 0.88, Q), z = mix(hug, level(x, y) + 0.30 - mix((0.75 + 0.4 * smooth(0.3, 0.8, -cos(a))) * smooth(0.60, 1, Q), 2.1 * smooth(2.0, 1.1, far[j] - r), front), k); return { p: [x, y, z], c: [1, 1, 1], b: tag(e, PART.lid), u: [t, q] }; }, { round: true, out: 1 });
    if (rings > 20) bristles(M, e);
  }
}

// ---- the beak, drawn in the plane of the head (ahead, up, from the middle of the eye) with half its width; `top` the ridge, `rim` the cutting edge
const BEAK = {
  parrot: {
    top: line([[10, -7], [16.8, -11.6], [19.3, -16.0], [19.7, -19.6], [18.7, -23.5], [16.4, -27.2], [13.1, -30.0], [9.1, -32.2], [5.1, -33.8], [1.9, -34.8], [-0.9, -35.2]]), rim: line([[-3, -11.5], [0.2, -13.6], [1.7, -15.8], [2.2, -18.8], [2.0, -22.0], [3.0, -24.0], [4.0, -25.8], [3.7, -28.4], [2.3, -31.0], [0.6, -33.4], [-0.9, -35.1]]), wide: line([[7.4], [7.8], [7.8], [7.5], [7.0], [6.4], [5.4], [4.2], [2.9], [1.6], [0.25]]),
    low: line([[-17, -24], [-13.6, -28.4], [-10.6, -31.5], [-6.4, -33.0], [-2.0, -32.6], [1.0, -31.0], [2.9, -28.6]]), lip: line([[-8, -13], [-3.2, -14.6], [-0.2, -16.6], [0.7, -20.4], [1.6, -23.6], [2.6, -25.6], [3.1, -27.8]]), broad: line([[6.6], [7.1], [7.0], [6.6], [5.9], [4.6], [0.4]]), tongue: { at: [-3, -21.5], size: [3.6, 2.6, 6.2], tilt: -52 },
  },
};
function beak(M, B, along, across, inner) {
  const K = B.K, S = BEAK[K.paint], [, ey, ez] = K.head.eye, put = (x, z, y) => inHead(B.R, [x * MM, (y + ey) * MM, (z + ez) * MM]).map(v => v / MM), bones = [4, 4, 0, PART.horn], jaw = [5, 5, 0, PART.horn], pale = [0.62, 0.47, 0.38], rose = [0.56, 0.36, 0.30], dim = [0.30, 0.24, 0.20];
  // From very near the root is a soft swollen band with two nostrils in it (horn.js draws the rest): more rows and columns where they are.
  const fine = along > 20, [ns, nt] = BEAKS.nostril, [hs, ht] = BEAKS.hole, rows = fine ? [...Array.from({ length: 19 }, (_, i) => i / 19 * 0.13), ...Array.from({ length: along - 6 }, (_, i) => 0.13 + 0.87 * i / (along - 7))] : Array.from({ length: along + 1 }, (_, i) => i / along), cols = Array.from({ length: across + 1 }, (_, i) => i / across); if (fine) for (const m of [nt, 1 - nt]) { for (let i = cols.length; i--;) if (abs(cols[i] - m) < ht * 1.9) cols.splice(i, 1); for (let i = -6; i <= 6; i++) cols.push(m + i / 6 * ht * 1.7); cols.sort((a, b) => a - b); }
  M.sheet(rows.length - 1, cols.length - 1, (i, j) => {
    const s = rows[round(i * (rows.length - 1))], t = cols[round(j * (cols.length - 1))], a = t * PI, C = S.top(s), E = S.rim(s), w = S.wide(s)[0], c = cos(a), f = sin(a) ** 0.92, q = [sign(c) * abs(c) ** 0.72 * w * (0.90 + 0.10 * sin(2 * min(a, PI - a))), mix(E[0], C[0], f), mix(E[1], C[1], f)];
    if (fine) { const o = [q[0], q[1] - (E[0] + C[0]) / 2, q[2] - (E[1] + C[1]) / 2], l = hypot(...o) || 1, r = hypot((s - ns) / hs, (min(t, 1 - t) - nt) / ht), k = (0.42 * smooth(0, 0.03, s) * (1 - smooth(0.095, 0.125, s)) + 0.30 * (1 - smooth(1, 2.1, r)) - 1.5 * (1 - smooth(0.55, 1.05, r))) * smooth(0, 0.08, min(t, 1 - t)); for (let n = 0; n < 3; n++) q[n] += o[n] / l * k; }
    return { p: put(...q), c: lerp(lerp(rose, pale, smooth(0.1, 0.5, s)), dim, 0.5 * smooth(0.86, 1, s)), b: bones, u: [s, t] }; }, { out: put(0, 4, -18) });
  M.sheet(along, across, (s, t) => { const a = t * PI, C = S.low(s), E = S.lip(s), w = S.broad(s)[0], c = cos(a), f = sin(a) ** 0.8, x = sign(c) * abs(c) ** 0.62 * w; return { p: put(x, mix(E[0], C[0], f), mix(E[1], C[1], f)), c: [...lerp(rose, pale, 0.5 + 0.4 * f), 0], b: jaw, u: [s, t] }; }, { out: put(0, -6, -20) });
  if (!inner) return; const dark = [0.10, 0.055, 0.055]; // the inside of both halves, seen when the beak opens
  M.sheet(8, 6, (s, t) => { const q = mix(0.05, 0.97, s), C = S.top(q), E = S.rim(q), w = S.wide(q)[0] * 0.88, c = t * 2 - 1, f = 0.05 + 0.42 * (1 - c * c); return { p: put(-c * w, mix(E[0], C[0], f), mix(E[1], C[1], f)), c: dark, b: [4, 4, 0, PART.mouth], u: [s, t] }; }, { out: put(0, 20, -14) }); M.sheet(8, 6, (s, t) => { const q = mix(0.05, 0.97, s), C = S.low(q), E = S.lip(q), w = S.broad(q)[0] * 0.90, c = t * 2 - 1, f = 0.04 + 0.45 * (1 - c * c); return { p: put(-c * w, mix(E[0], C[0], f), mix(E[1], C[1], f)), c: dark, b: [5, 5, 0, PART.mouth], u: [s, t] }; }, { out: put(0, -14, -34) });
  const T = S.tongue, ct = cos(T.tilt * D), st = sin(T.tilt * D); M.sheet(8, 10, (s, t) => { const g = s * PI, f = t * 2 * PI, x = sin(g) * cos(f) * T.size[0], y = sin(g) * sin(f) * T.size[1], z = -cos(g) * T.size[2]; return { p: put(x, T.at[0] + z * ct - y * st, T.at[1] + z * st + y * ct), c: [0.09, 0.06, 0.06], b: [5, 5, 0, PART.mouth], u: [s, t] }; }, { round: true, out: put(0, T.at[0], T.at[1]) });
}

// ---- legs: a scaly shank with the joint above and the pad below, and toes. A corner of a toe: across, up from its middle line, along it; which toe says the second number of its bones, u: how far along, how far round.
function legs(M, B, n, long) {
  const K = B.K, F = K.foot, [, tibia, tarsus] = K.leg, grey = [0.235, 0.215, 0.205], pink = [0.40, 0.30, 0.265], tube = (side, j, from, to, shape, c) => M.sheet(long, n, (s, t) => { const y = mix(from, to, s), a = t * 2 * PI, [rx, rz, z0] = shape(s); return { p: [cos(a) * rx, y, sin(a) * rz + (z0 ?? 0)], c, b: [side, j, 0, PART.leg], u: [abs(y) / 64, t] }; }, { round: true, out: [0, (from + to) / 2, 0] });
  for (const side of [0, 1]) {
    tube(side, 0, -tibia * 0.45, -tibia - 1, s => { const r = mix(3.3, 2.2, smooth(0, 0.7, s)) + 0.5 * smooth(0.8, 1, s); return [r, r * 1.08]; }, grey); tube(side, 1, 1.6, -tarsus - 0.6, s => { const knee = 0.8 * (1 - smooth(0, 0.22, s)), pad = 1.0 * smooth(0.72, 1, s), end = s < 0.04 ? 0.6 : 1; return [(F.shank * 0.92 + knee * 0.6 + pad) * end, (F.shank * 1.12 + knee + pad) * end]; }, grey);
    // The first rows are the toe, the others its claw; both have a row where they meet. u of a toe: millimetres along it in 1/64, how far round; of a claw: how far along and round. The fourth number of the colour says which it is.
    F.toes.forEach((T, k) => { const [, , , len, r0, claw] = T, j = T[6] ?? 2.6, m = long * 2 + 2, e = max(3, round(long * 0.6)), row = Array.from({ length: m + e + 2 }, (_, i) => i <= m ? [i / m * len, false] : [len + (i - m - 1) / e * claw, true]); M.sheet(row.length - 1, n, (s, t) => { const i = round(s * (row.length - 1)), [q, nail] = row[i], a = t * 2 * PI, w = q / len * j, bulge = 0.20 * cos(2 * PI * (w - 0.5)) + 0.05, r = nail ? r0 * 0.52 * (1 - (q - len) / claw) ** 0.72 + 0.05 : r0 * (mix(1, 0.72, q / len) + bulge * 0.62) * (q > len - 1.2 ? 1 - 0.22 * (q - len + 1.2) / 1.2 : 1) * (i === 0 ? 0.5 : 1), under = sin(a) < 0 ? nail ? 0.8 : 1.12 : nail ? 1.25 : 0.96; return { p: [cos(a) * r * (nail ? 0.78 : 1.04), sin(a) * r * under, q], c: nail ? [0.10, 0.083, 0.072, 0] : lerp(grey, pink, sin(a) < -0.2 ? 0.75 : 0.1), b: [side, k, nail ? 255 : 0, PART.toe], u: nail ? [(q - len) / claw, t] : [q / 64, t] }; }, { round: true, out: -1 }); });
  }
}

export function bare(B, paint) {
  const K = B.K, tone = (u, a, f) => { let s = 1; const r = () => { s = (s * 16807) % 2147483647; return 0.5 + (s / 2147483647 - 0.5) * 0.2; }, c = paint.coat(B, f.p, u, a, r, f), far = B.end - u; return [...(c.red < 0.5 ? c.b : c.a).map(v => v * (far < 30 ? 0.8 : 0.72)), 1]; }, up = (t, l) => { const c = paint.covert({ id: t > 1 ? (l > 0 ? 'margin' : 'primary') : l > 0.8 ? 'margin' : l > 0.3 ? 'lesser' : 'median', ahead: l }, 0.5, clamp(t, 0, 2), l, () => 0.5); return (c.red < 0.4 ? c.b : c.a).map(v => v * 0.8); }, low = (t, l) => { const c = paint.covert({ id: t > 1 ? 'under-hand' : l > 0.3 ? 'under-lesser' : 'under-median', ahead: l }, 0.5, clamp(t, 0, 2), l, () => 0.5); return (c.red < 0.45 ? c.b : c.a).map(v => v * 0.8); }, arm = (t, l, side) => [...(side > 0 ? up(t, l) : low(t, l)), 1], thin = { behind: t => t < 0 ? 10 : 8, thick: 0.75, tone: (t, l, side) => { const edge = l > 0.5 && t > 0 && t < 1.15; return [...arm(t, l, side).slice(0, 3).map(v => v * (edge ? 0.7 : 0.5)), edge ? 0.8 : 0.65]; } /* its front edge shows between the feathers above and below */ }, dark = (u, a, f) => [...tone(u, a, f).slice(0, 3).map(v => v * 0.62), 0.72], full = { behind: t => t < 0 ? 24 : t < 1 ? 36 : mix(40, 26, t - 1), thick: 1.9, tone: arm };
  const M = Array.from({ length: 6 }, () => new Mesh()); trunk(M[0], B, 44, 28, 2.6, dark); wing(M[0], B, 26, 8, thin); eyes(M[0], B, { rings: 34, spokes: 128 }); beak(M[0], B, 40, 44, true); legs(M[0], B, 18, 12);
  trunk(M[1], B, 26, 18, 2.2, dark); wing(M[1], B, 16, 6, thin); eyes(M[1], B, { rings: 6, spokes: 24 }); beak(M[1], B, 14, 12, true); legs(M[1], B, 8, 5);
  trunk(M[2], B, 24, 16, -0.6, tone); wing(M[2], B, 12, 6, full); eyes(M[2], B, { rings: 3, spokes: 10 }); beak(M[2], B, 7, 6, false); legs(M[2], B, 5, 2);
  trunk(M[3], B, 11, 8, -0.4, tone); wing(M[3], B, 7, 3, full); beak(M[3], B, 4, 4, false); trunk(M[4], B, 6, 5, 0, tone); for (const e of [0, 1]) eyeball(M[5], e, 12, 128); /* once more, for the finer drawing of eyes that are very near, see draw.js */ void K; void abs; void atan2; void rot;
  return M.map(m => m.pack());
}
