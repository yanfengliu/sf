// The body of a bird and all its feathers, worked out from the measurements in kinds.js. Runs in a helper (build.worker.js) and in Node.
//   build(kind) → { plumes, levels, bare, count }
//     plumes   one row of ROW * 4 numbers for each feather, read by the shader (look.js, `feather`)
//     levels   for each level of detail a list of vertices (number of the feather, place on it) and triangles
//     bare     what has no feathers: eyes, lids, beak, feet; and the whole body as one skin for the distance (bare.js)
// Feathers are not modelled one by one: a row says where a feather is rooted, how it lies, how long and wide it is, how it bends and what colours it has. Its outline, shaft and barbs are drawn by the shader.
import { KINDS } from './kinds.js';
import { rigOf, sheet, turnX, turnY, turnZ, mul, rot, facing, clamp, mix, smooth, inHead } from './rig.js';
import { onBeak, bare } from './bare.js';
import { PAINT } from './paint.js';
import { VANE_GLSL } from './vane.js';

const { sin, cos, sqrt, abs, sign, min, max, hypot, floor, round, PI, asin, atan2 } = Math, D = PI / 180, MM = 0.001;
// ---- one feather in texels of four numbers: 0 root and length, 1 turn (or, on a wing, the shares of the four joints), 2 half width, bend, camber, kind + 16 * where it hangs (0 body, 1 left wing, 2 right wing), 3 bones and share of the second (or place in the fan, then how long its neighbours towards the body and towards the tip are: thousandths of its own length, and a quarter of it behind the point), turn when the tail spreads, chance, 4 colour, how much is covered by others, 5 second colour, 32 * how far it lifts (whole part) + from which amount of red on a bird wears the second colour (the rest)
export const ROW = 6;
// Kinds of vanes; look.js has the same list.
export const VANE = { body: 0, face: 1, covert: 2, primary: 3, secondary: 4, tail: 5, down: 6, long: 7 };

// ---- chance, always the same
export function dice(seed) { let s = seed | 0 || 1; return () => { s = Math.imul(s ^ s >>> 15, 0x2C1B3C6D) + 0x9E3779B9 | 0; let t = s ^ s >>> 13; t = Math.imul(t, 0x297A2D39); return ((t ^ t >>> 16) >>> 0) / 4294967296; }; }
const ramp = (x, ...k) => { if (x <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return mix(k[i - 1][1], k[i][1], (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return k[k.length - 1][1]; };

// ---- the body as a smooth surface through the slices of kinds.js. u: millimetres along the middle line from the tail, a: angle round it, 0 the left side, 90° the back.
export class Body {
  constructor(kind) {
    const K = this.K = KINDS[kind]; this.R = rigOf(kind); const S = this.S = K.slices, n = S.length, U = this.U = [0]; for (let i = 1; i < n; i++) U[i] = U[i - 1] + hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]); this.end = U[n - 1]; this.big = K.big ?? 1; this.ball = K.head.eyeball ?? 1; this.face = K.head.span ?? 45 /* how far the head reaches back from the beak, along the middle line */; this.top = U[S.reduce((b, s, i) => s[0] > S[b][0] ? i : b, 0)]; /* as far as this the body goes ahead; the neck of some goes back again */
    this.M = S.map((s, i) => s.map((_, c) => { const a = max(0, i - 1), b = min(n - 1, i + 1); if (a === i || b === i) return (S[b][c] - S[a][c]) / (U[b] - U[a]); const h0 = U[i] - U[i - 1], h1 = U[i + 1] - U[i]; return ((S[i][c] - S[i - 1][c]) / h0 * h1 + (S[i + 1][c] - S[i][c]) / h1 * h0) / (h0 + h1); }));
    this.eyes = [1, -1].map(m => inHead(this.R, [m * K.head.eye[0] * MM, K.head.eye[1] * MM, K.head.eye[2] * MM]).map(v => v / MM)); const [g, h] = this.R.gaze, q = this.R.rest[4].q; this.axes = [1, -1].map(m => { const r = rot([], q, m * cos(g) * cos(h), sin(h), sin(g) * cos(h)); return [r[0], r[1], r[2]]; }); this.dent = [0, 0]; for (const e of [0, 1]) this.dent[e] = this.sink(e);
  }
  slice(u) { const { S, M, U } = this; let i = 0; while (i < U.length - 2 && u > U[i + 1]) i++; const h = U[i + 1] - U[i], t = clamp((u - U[i]) / h, 0, 1), t2 = t * t, t3 = t2 * t, a = 2 * t3 - 3 * t2 + 1, b = (t3 - 2 * t2 + t) * h, c = 3 * t2 - 2 * t3, d = (t3 - t2) * h, o = this.o ??= new Float64Array(7); for (let k = 0; k < 7; k++) o[k] = S[i][k] * a + M[i][k] * b + S[i + 1][k] * c + M[i + 1][k] * d; return o; }
  raw(u, a) { const [z, y, bend, w, up, down, sq] = this.slice(u), c = cos(a), s = sin(a), e = 2 / sq, t = bend * D, h = sign(s) * abs(s) ** e * (s > 0 ? up : down); return [sign(c) * abs(c) ** e * w, y + h * cos(t), z - h * sin(t)]; }
  // The sides of the head are flat round the eyes: how far the surface has to sink there to meet the lids.
  sink(e) { const E = this.eyes[e], A = this.axes[e]; let best = 1e9, d = 0; for (let u = this.end - this.face; u < this.end; u += 0.5) for (let a = -40; a <= 80; a += 2) { const p = this.raw(u, (e ? 180 - a : a) * D), x = p[0] - E[0], y = p[1] - E[1], z = p[2] - E[2], l = x * A[0] + y * A[1] + z * A[2], r = hypot(x - l * A[0], y - l * A[1], z - l * A[2]); if (r < best) { best = r; d = l; } } return d; }
  at(u, a) { const p = this.raw(u, a), g = this.ball; if (u > this.end - this.face) for (const e of [0, 1]) { const E = this.eyes[e], A = this.axes[e], x = p[0] - E[0], y = p[1] - E[1], z = p[2] - E[2], l = x * A[0] + y * A[1] + z * A[2]; if (l < -14 * g) continue; const r = hypot(x - l * A[0], y - l * A[1], z - l * A[2]), k = Math.exp(-((r / 8.5 / g) ** 2) * 0.8) * this.dent[e] * smooth(-14 * g, -4 * g, l); p[0] -= A[0] * k; p[1] -= A[1] * k; p[2] -= A[2] * k; } return p; }
  // The directions of an eye (0 the left one), all lengths 1: A out of it, U up, H ahead; E its middle in millimetres.
  eyeFrame(e) { const A = this.axes[e], up = rot([], this.R.rest[4].q, 0, 1, 0), H = unit(cross(up, A)).map(v => v * (e ? 1 : -1)), U = unit(sub(up, A.map(v => v * dot(up, A)))); return { E: this.eyes[e], A, U, H }; }
  // Place, outward normal and the way feathers lie (towards the tail) at a point of the surface.
  frame(u, a) { const p = this.at(u, a), h = 0.4, p1 = this.at(u - h, a), p0 = this.at(u + h, a), q1 = this.at(u, a + 0.01), q0 = this.at(u, a - 0.01), t = unit(sub(p1, p0)), b = unit(sub(q1, q0)); let n = unit(cross(b, t)); const m = this.slice(u), o = [p[0], p[1] - m[1], p[2] - m[0]]; if (dot(n, o) < 0) n = n.map(v => -v); return { p, n, t: unit(t.map((v, i) => v - n[i] * dot(t, n))) }; }
  // Which bones carry a place: the trunk, three in the neck, the head; the tail takes over behind.
  bones(u) { const z = this.slice(u)[0], K = this.K, g = 14 * this.big, h = K.hinge; if (u < this.top && z < K.tail[2] + g) { const w = smooth(K.tail[2] + g, K.tail[2] - g, z); return [0, 6, w]; } const t = clamp((u - (this.u0 ??= h ? this.U[h[0]] : this.along(K.neck[2] - 6))) / ((this.u1 ??= h ? this.U[h[1]] : this.along(K.head.at[2] + 2)) - this.u0), 0, 1) * 4, j = min(3, floor(t)), f = t - j; return [j, j + 1, f * f * (3 - 2 * f)]; }
  // Goes a way along the skin, setting out in a direction. → [u, a, direction there]
  walk(u, a, dir, way) { for (let i = 0; i < 3; i++) { const h = 0.4, g = 0.03, U = sub(this.at(min(this.end, u + h), a), this.at(u - h, a)).map(v => v / (2 * h)), A = sub(this.at(u, a + g), this.at(u, a - g)).map(v => v / (2 * g)), E = dot(U, U), F = dot(U, A), G = dot(A, A) + 1e-3, p = dot(dir, U), q = dot(dir, A), d = E * G - F * F || 1e-6, s = way / 3; u = clamp(u + clamp((p * G - q * F) / d * s, -way, way), 0, this.end); a += clamp((q * E - p * F) / d * s, -0.5, 0.5); const n = unit(cross(U, A)), k = dot(dir, n); dir = unit(dir.map((v, i) => v - n[i] * k)); } return [u, a, dir]; }
  // How many bones of the neck a feather that starts at u and ends at v reaches back over.
  reach(u, v) { const [a, b, f] = this.bones(u), [c, d, g] = this.bones(v); return b !== a + 1 ? 0 : max(0, a + f - (d === 6 ? 0 : c + g)); }
  // How much of the shut wing lies over a place of the skin, 0 … 1.
  under(p) { if (!this.K.wrap.under) return 0; const z = p[2], [r, t, x, y] = sheet(this.R, z * MM), d = (t - atan2(p[1] * MM - y + r * sin(t), abs(p[0]) * MM - x + r * cos(t))) * r / MM, low = ramp(z, [-140, 0], [-75, 7], [-50, 15], [-5, 27], [20, 27], [38, 22]), high = ramp(z, [-140, -12], [-75, -30], [-45, -28], [-10, -17], [36, -8]); return smooth(low + 1, low - 5, d) * smooth(high - 4, high + 3, d) * smooth(-95, -80, z) * smooth(36, 24, z); }
  along(z) { let a = 0, b = this.top; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (this.slice(m)[0] < z) a = m; else b = m; } return a; }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const n = 1 / (hypot(a[0], a[1], a[2]) || 1); return [a[0] * n, a[1] * n, a[2] * n]; };
// x along the feather, y out of its back, z to its side
const lying = (t, n) => { const z = unit(cross(t, n)), y = cross(z, t); return facing([0, 0, 0, 1], z, y); };

// ---- the list of feathers
export class Plumage {
  constructor(vanes = 0, big = 1) { this.big = big; this.a = []; this.n = 0; this.sets = []; this.vanes = vanes; /* which set of outlines, see vane.js */ }
  // f: { p: [x, y, z] mm, q, long, wide (mm), bend, camber (1/mm), vane, wing, w: joints, bones: [a, b, share], u, fan, seed, a, b: colours, cover, lift, flip, pitch, yaw }
  add(f, set) {
    const o = new Float32Array(ROW * 4), W = f.wide * 0.5 * MM * (f.flip ? -1 : 1), on = f.wing || 0; o[0] = f.p[0] * (on ? 1 : MM); o[1] = f.p[1] * MM; o[2] = f.p[2] * (on ? 1 : MM); o[3] = f.long * MM; o.set(on ? f.w : f.q, 4); o[8] = W; o[9] = f.bend; o[10] = f.camber / MM; o[11] = f.vane + this.vanes + 16 * on; if (on) { o[12] = f.u + (f.sink ? 2 * (64 + round(clamp(f.sink / 0.125 / this.big, -63, 63))) : 0); /* sink: how many millimetres it goes down when the wing is shut */ o[13] = round((f.next ?? 1) * 1000) + (f.after ?? 1) / 4; } else { o[12] = f.bones[0] + 32 * f.bones[1] + 1024 * round((f.reach ?? 0) * 400); o[13] = f.bones[2]; } o[14] = f.fan || 0; o[15] = f.seed;
    o.set(f.a, 16); o[19] = f.cover ?? 0; o.set(f.b, 20); o[23] = round(clamp(f.lift ?? 1, 0, 1.9) * 32) + (f.gloss ? 64 : 0) + (f.band ? 128 : 0) + clamp(f.red ?? 0, 0, 0.99); this.a.push(o); (this.sets[set] ??= []).push(this.n); return this.n++;
  }
  table() { const o = new Float32Array(this.n * ROW * 4); this.a.forEach((r, i) => o.set(r, i * ROW * 4)); return o; }
}

// ---- contour feathers: laid over the body like tiles, each kept a feather's own distance from the next
function coat(B, P, paint, { fine = 1, set, seed }) {
  const { K, end } = B, rnd = dice(seed), L = K.coat, got = [], cell = 3 * fine * B.big, face = B.face, grid = new Map(), key = (x, y, z) => (floor(x / cell) + 500) * 1e6 + (floor(y / cell) + 500) * 1e3 + floor(z / cell) + 500;
  // How far a place is from the bare skin of an eye: 1 on its border. Round the eye the feathers are tiny.
  const frames = [B.eyeFrame(0), B.eyeFrame(1)], eye = (p, e) => { const F = frames[e], d = sub(p, F.E); return dot(d, F.A) < -6 * B.ball ? 99 : L.bare(dot(d, F.H), dot(d, F.U)); }, near = (u, a) => { if (u < end - face) return 99; const p = B.at(u, a); return min(eye(p, 0), eye(p, 1)); };
  const size = (u, a) => { const q = end - u, s = sin(a); return ramp(q, ...L.long) * (s < 0 ? mix(1, L.belly ?? 1, -s * smooth(30, 70, q)) : 1) * (fine > 1 ? 1 : mix(L.lash ?? 1, 1, smooth(1.0, 2.0, near(u, a)))) * fine; };
  // candidates evenly over the surface, by area
  const NU = 90, NA = 72, area = new Float64Array(NU * NA); let total = 0; for (let i = 0; i < NU; i++) for (let j = 0; j < NA; j++) { const u = (i + 0.5) / NU * end, a = (j + 0.5) / NA * 2 * PI, h = end / NU / 2, g = PI / NA, x = sub(B.at(u + h, a), B.at(u - h, a)), y = sub(B.at(u, a + g), B.at(u, a - g)), l = size(u, a); total += hypot(...cross(x, y)) / (l * l); area[i * NA + j] = total; }
  const want = round(total * 60); for (let k = 0; k < want; k++) {
    const r = (k + rnd()) / want * total; let lo = 0, hi = NU * NA - 1; while (lo < hi) { const m = lo + hi >> 1; if (area[m] < r) lo = m + 1; else hi = m; } got.push([(floor(lo / NA) + rnd()) / NU * end, (lo % NA + rnd()) / NA * 2 * PI]); }
  for (let i = got.length - 1; i > 0; i--) { const j = floor(rnd() * (i + 1)); [got[i], got[j]] = [got[j], got[i]]; }
  let n = 0; for (const [u, a] of got) {
    if (u < 3 || u > end - 0.6) continue; const p = B.at(u, a), l = size(u, a); if (u > end - face && min(eye(p, 0), eye(p, 1)) < 1) continue;
    const near_ = u > end - 50 ? mix(L.dense ?? 1, 1, smooth(26, 50, end - u)) : 1, ea = l * L.row * near_, el = l * L.side * near_; let ok = true; const c = Math.ceil(max(ea, el) / cell), f = B.frame(u, a), s = unit(cross(f.t, f.n)); seek: for (let x = -c; x <= c; x++) for (let y = -c; y <= c; y++) for (let z = -c; z <= c; z++) for (const o of grid.get(key(p[0] + x * cell, p[1] + y * cell, p[2] + z * cell)) ?? []) { const d = sub(o.p, p), k = 2 * l / (l + o.l) / l, q = hypot(dot(d, f.t) * k / L.row, dot(d, s) * k / L.side); if (q < near_) { ok = false; break seek; } }
    if (!ok) continue; const kk = key(...p); if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push({ p, l }); lay(B, P, paint, u, a, f, l, rnd, set, u > end - face ? p => min(eye(p, 0), eye(p, 1)) : null, { none: u < (L.from ?? 3) * fine }); n++; // the hindmost lie under the coverts of the tail: they keep their places, but are not made
  }
  return n;
}
// One contour feather, bent so that it follows the body from its root to its tip.
function lay(B, P, paint, u, a, f, l, rnd, set, eye, o = {}) {
  const { K, end } = B, L = K.coat, q = end - u, side = unit(cross(f.t, f.n)), to = g => unit(f.t.map((v, i) => v * cos(g) + side[i] * sin(g))); const wild = q < 50 ? mix(L.wild ?? 1, 1, smooth(26, 50, q)) : 1; let turn = (o.turn ?? 0) + (rnd() - 0.5) * 2 * L.jitter * wild * D, long = l * mix(1 - 0.1 * wild, 1 + 0.12 * wild, rnd());
  if (eye) { const free = (g, h) => { const d = to(g); return min(eye(f.p.map((v, i) => v + d[i] * h)), eye(f.p.map((v, i) => v + d[i] * h * 0.5))) > rim; }, rim = mix(0.84, 1.03, rnd()); for (let i = 0; i < 5 && !free(turn, long); i++) { let g = 0; for (let k = 1; k <= 4; k++) { if (free(turn + k * 0.16, long)) { g = k * 0.16; break; } if (free(turn - k * 0.16, long)) { g = -k * 0.16; break; } } if (g) { turn += g; break; } long *= 0.78; } } // the feathers of the face part round the eye
  const t = to(turn), face = q < L.face, vane = face ? VANE.face : sin(a) < -0.35 && q > L.down ? VANE.down : VANE.body, wide = long * ramp(q, ...L.wide) * mix(0.92, 1.08, rnd());
  // how far the body falls away below the straight line, at its middle and at its tip; the tip rests on the feathers of the next rows
const mid = B.walk(u, a, t, long * 0.5), far = B.walk(mid[0], mid[1], mid[2], long * 0.5), far_ = eye ? B.at(far[0], far[1]) : null, m = sub(B.at(mid[0], mid[1]), f.p), e = sub(B.at(far[0], far[1]), f.p), lap = ramp(q, ...L.lap) * long + (eye ? 0.42 * smooth(1.12, 0.92, eye(far_)) : o.up ?? 0) /* what reaches over the bare skin lies on it */, y5 = dot(m, f.n) + lap * 0.62, y1 = dot(e, f.n) + lap, pitch = clamp((4 * y5 - y1) / long, -0.25, 0.55), bend = clamp(2 * (pitch - y1 / long), -0.5, 1.5);
  const w = wide * 0.5, cl = dot(sub(B.at(u, a + w / 40), f.p), f.n) / ((w / 40 * 30) ** 2 || 1), k = clamp(-cl * 0.8, 0.004 / B.big, 0.11), roll = (cos(a) > 0 ? 1 : -1) * L.roll * D * (0.6 + 0.8 * rnd()) + (wild > 1 ? (rnd() - 0.5) * 9 * (wild - 1) * D : 0) * (abs(cos(a)) > 0.12 ? 1 : (rnd() - 0.5) * 2);
  const Q = lying(t, f.n); turnX(Q, Q, roll); turnZ(Q, Q, pitch); const p = f.p.map((v, i) => v - f.n[i] * (0.25 + 0.012 * long)), c = paint.coat(B, f.p, u, a, rnd, f), seed = rnd(); if (o.none) return; P.add({ p, q: Q, long, wide, bend, camber: k * (face ? 0.6 : 1), vane: c.vane ?? vane, bones: B.bones(u), reach: B.reach(u, far[0]), fan: -K.wrap.under * MM * B.under(f.p), seed, a: c.a, b: c.b, red: c.red, gloss: c.gloss, cover: o.cover ?? mix(1 - L.row * 1.15, -0.1, eye ? smooth(1.45, 1.05, eye(f.p)) : 0) /* on the border of the bare skin their roots are in the open */, lift: c.lift ?? 1 }, set);
}

// The border at the beak: two rows of the shortest feathers, on the forehead straight back, further down more and more along the edge of the beak, so that no bare rim shows between horn and plumage.
function brow(B, P, paint, { set, seed }) {
  const rnd = dice(seed), n = B.K.coat.brow; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = (i + rnd()) / n * 2 * PI, u = B.end - 0.35 - 0.6 * k - 0.35 * rnd(), f = B.frame(u, a), side = cross(f.t, f.n); lay(B, P, paint, u, a, f, mix(1.9, 2.7, rnd()), rnd, set, null, { turn: (side[1] < 0 ? 1 : -1) * mix(0.1, 1.25, smooth(0.1, 0.5, abs(cos(a)))), up: 0.18, cover: -0.1 }); }
}

// Tiny feathers on the border of the bare skin round an eye: in front of it their tips lie on the skin, behind it they grow out of it.
function fringe(B, P, paint, { set, seed }) {
  const { K, end } = B, rnd = dice(seed), L = K.coat; for (const e of [0, 1]) {
    const F = B.eyeFrame(e), flat = (u, a) => { const d = sub(B.at(u, a), F.E); return [dot(d, F.H), dot(d, F.U)]; }, known = []; for (let u = end - 45; u < end - 1; u += 1) for (let k = -60; k <= 90; k += 4) { const a = (e ? 180 - k : k) * D, p = flat(u, a); known.push([p[0], p[1], u, a]); }
    const find = (h, v) => { let best = null, m = 1e9; for (const p of known) { const d = (p[0] - h) ** 2 + (p[1] - v) ** 2; if (d < m) { m = d; best = p; } } let [, , u, a] = best; for (let i = 0; i < 4; i++) { const p = flat(u, a), x = flat(u + 0.2, a), y = flat(u, a + 0.01), a1 = (x[0] - p[0]) / 0.2, b1 = (y[0] - p[0]) / 0.01, a2 = (x[1] - p[1]) / 0.2, b2 = (y[1] - p[1]) / 0.01, det = a1 * b2 - a2 * b1 || 1e-6, dh = h - p[0], dv = v - p[1]; u = clamp(u + clamp((dh * b2 - dv * b1) / det, -2, 2), end - 45, end - 1); a += clamp((dv * a1 - dh * a2) / det, -0.2, 0.2); } return [u, a]; };
    for (let k = 0; k < 4; k++) { const n = 88 + 8 * k; for (let i = 0; i < n; i++) {
      const g = (i + rnd()) / n * 2 * PI, c = cos(g), s = sin(g); const place = b => { let lo = 2, hi = 14; for (let j = 0; j < 18; j++) { const m = (lo + hi) / 2; if (L.bare(m * c, m * s) < b) lo = m; else hi = m; } return find(lo * c, lo * s); };
      let [u, a] = place(1), f = B.frame(u, a); const out = unit(F.H.map((v, j) => v * c + F.U[j] * s)), side = unit(cross(f.t, f.n)), back = dot(out, f.t), turn = Math.atan2(0.5 * dot(out, side), 1 + 0.5 * back); [u, a] = place(1 + 0.085 * k - 0.06 * max(0, back) + 0.20 * max(0, -back) + 0.05 * (rnd() - 0.5)); f = B.frame(u, a);
      lay(B, P, paint, u, a, f, mix(1.35, 2.0, k / 3) * mix(0.8, 1.2, rnd()), rnd, set, null, { turn, up: 0.44 * smooth(0.25, -0.15, back), cover: mix(-0.15, 0.5, k / 3) } /* in the first rows the roots are in the open */); } }
  }
}

// ---- wings
function wings(B, P, paint, { set, seed, coarse = false }) {
  const { K, R } = B, rnd = dice(seed), W = K.coverts, list = [], next = (q, d) => (R.quills.reduce((a, o) => { const x = (o.u - q.u) * d; return x > 1e-4 && (!a || x < (a.u - q.u) * d) ? o : a; }, null) ?? q).long / q.long; for (const q of R.quills) { const v = q.what === 'p' ? VANE.primary : VANE.secondary, c = paint.quill(q, rnd); list.push({ p: [0, 0, 0], w: q.w, u: q.u, long: q.long / MM, wide: q.wide / MM, bend: K.curve * D * (q.what === 'p' ? 1 : 1.25), camber: 0.010 / (K.deep ?? 1), vane: v, seed: rnd(), a: c.a, b: c.b, red: c.red, cover: c.cover ?? 0.3, lift: 0.04, quill: true, next: next(q, -1), after: next(q, 1) }); }
  if (!coarse) alula(B, list, paint, rnd); for (const r of W) row(B, list, r, paint, rnd, coarse); for (const f of list) for (const wing of [1, 2]) P.add({ ...f, wing, seed: (f.seed + (wing === 2 ? 0.37 : 0)) % 1 }, f.quill ? set.quills : set.coverts);
}
// A row of coverts. from, to: where it runs along the arm (0 at the shoulder or elbow, 1 at the wrist, up to 2 at the end of the hand); ahead: 0 on the bones, 1 on the front edge of the wing; high: above (below: under) the wing.
// How far the coverts stand off the quills, c millimetres behind the front edge of the open wing: above and below the arm, above and below the hand. For a parrot; wider and thicker wings by K.deep and K.thick.
const THICK = { arm: [[0, 0.2], [2.5, 2.3], [7, 4.1], [13, 4.6], [22, 3.8], [34, 2.3], [48, 1.2], [64, 0.7], [90, 0.4]], armLow: [[0, 0.1], [3, 1.6], [8, 2.5], [16, 2.5], [26, 1.9], [40, 1.1], [60, 0.6], [90, 0.4]], hand: [[0, 0.2], [2, 1.4], [6, 2.2], [15, 1.9], [30, 1.3], [50, 0.7], [90, 0.4]], handLow: [[0, 0.1], [2, 1.0], [6, 1.5], [15, 1.2], [30, 0.8], [90, 0.4]] };
function row(B, list, r, paint, rnd, coarse) {
  const { K } = B, deep = K.deep ?? 1, thick = K.thick ?? 1, whole = K.rows === 'shoulder', n = coarse ? Math.ceil(r.n * (r.thin ?? 0.6)) : r.n, grow = coarse ? r.n / n * 0.85 : 1; for (let i = 0; i < n; i++) {
    const t = (i + 0.5 + (rnd() - 0.5) * (r.loose ?? 0.25)) / n, x = mix(r.from, r.to, t), l = (r.ahead ?? 0) + (rnd() - 0.5) * (r.loose ?? 0.25) * 0.12, w = x > 1 ? [0, 0, 2 - x, x - 1] : whole ? [l * (1 - x) / 2 + (1 - l) * max(0, -x), (1 - l) * (1 - abs(x)), l * (1 + x) / 2 + (1 - l) * max(0, x), 0] /* between the bones and the straight line from shoulder to wrist */ : [l * (1 - x), (1 - l) * (1 - x), x, 0], u = x > 1 ? mix(0.53, 1, x - 1) : whole ? x < 0 ? 0.09 * (1 + x) : mix(0.09, 0.47, x) : mix(0.02, 0.47, x), long = ramp(t, ...r.long) * mix(0.94, 1.06, rnd()) * (coarse ? 1.12 : 1), wide = ramp(t, ...r.wide) * mix(0.94, 1.06, rnd()) * grow, c = paint.covert(r, t, x, l, rnd);
    const T = THICK[(x <= 1 ? 'arm' : 'hand') + (r.under ? 'Low' : '')], c0 = x > 1 ? (4 - 30 * r.ahead) * deep : whole ? behind(B, w) : (1 - min(l, 1)) * (18 * (1 - x) ** 0.8 + 4), root = K.settle && x <= 1 ? behind(B, [max(0, -x), 1 - abs(x), max(0, x), 0]) : 0, H = c => thick * ramp(max(c / deep, 0), ...T) + (K.settle && x <= 1 ? (r.under ? 0.8 : -0.8) * K.settle * 0.5 * K.curve * 1.25 * D * max(0, c - root) ** 2 / K.secondaries.long[0] : 0) /* the quills below hang down towards their ends, and the coverts with them */, lap = 0.014 * long + 0.12 * thick * rnd(), m = H(c0 + long / 2) - H(c0) + 0.62 * lap, e = H(c0 + long) - H(c0) + lap, pitch = clamp((4 * m - e) / long, -0.2, 0.95), bend = clamp(2 * (pitch - e / long), -0.3, 1.4); // so that its tip rests on the rows behind it
    const sink = x > 1 ? 0 : 4.5 * thick * (whole ? max(clamp(-x * 3, 0, 1) * clamp(1.5 - 2 * l, 0, 1), clamp((-x - 0.3) * 4, 0, 1)) /* on the front edge only those by the shoulder */ : clamp((0.155 - x) * 15, 0, 1)); list.push({ sink, p: [pitch, (r.under ? -1 : 1) * H(c0), ((r.turn ?? 0) + (rnd() - 0.5) * (r.jitter ?? 5)) * D], w, u, long, wide, bend, camber: r.camber ?? 0.012 / deep, vane: r.vane ?? VANE.covert, seed: rnd(), a: c.a, b: c.b, red: c.red, band: c.band, cover: r.cover ?? 0.5, lift: r.lift ?? 0.35 });
  }
}
// How far a place on the arm (shares of shoulder, elbow, wrist) lies behind the front edge of the open wing, in millimetres
function behind(B, w) { const { K } = B, o = B.flat ??= (() => { const p = [[K.shoulder[0], K.shoulder[2]]]; for (let i = 0; i < 2; i++) { const a = K.open.arm[i] * D, q = p[i]; p.push([q[0] + K.arm[i] * cos(a), q[1] - K.arm[i] * sin(a)]); } return p; })(), x = w[0] * o[0][0] + w[1] * o[1][0] + w[2] * o[2][0], z = w[0] * o[0][1] + w[1] * o[1][1] + w[2] * o[2][1]; return max(0, mix(o[0][1], o[2][1], (x - o[0][0]) / (o[2][0] - o[0][0])) - z); }
// The thumb: three small stiff feathers on the front edge of the hand.
function alula(B, list, paint, rnd) { const K = B.K.alula, T = B.K.thick ?? 1; K.long.forEach((long, i) => { const c = paint.quill({ what: 'a', i }, rnd); list.push({ p: [1.5 * D, (0.9 - 0.4 * i) * T, (-5 + 3 * i) * D], w: [0, -0.04, 0.99 - 0.03 * i, 0.05 + 0.03 * i], u: 0.90 - 0.03 * i, fan: 0.5 - 0.1 * i, long, wide: K.wide[i], bend: 6 * D, camber: 0.014 / (B.K.deep ?? 1), vane: VANE.primary, seed: rnd(), a: c.a, b: c.b, red: 0, cover: 0.2, lift: 0.9 }); }); }

// ---- the tail: six pairs or more, the middle ones on top, and the coverts over and under its root
function tail(B, P, paint, { set, seed }) {
  const { K, big } = B, T = K.tailFeathers, rnd = dice(seed), n = T.long.length, drop = T.drop ?? 0.9, X = i => T.root ? T.root * (1 - (1 - (i + 0.5) / n) ** 1.3) : 0.7 + 0.95 * i - 0.08 * i * i; for (let i = n - 1; i >= 0; i--) for (const m of [1, -1]) {
    const c = paint.quill({ what: 'r', i }, rnd), q = lying([0, 0, -1], [0, 1, 0]) /* x back, y up, z to the left */, g = (i + 0.5) * T.shut * D; turnY(q, q, -m * g); turnX(q, q, m * (1 + T.roof * i) * D); turnZ(q, q, -1.2 * D);
    P.add({ p: [m * X(i), K.tail[1] - drop * i, K.tail[2] + 4 * big], q, long: T.long[i], wide: T.wide[i], bend: 3 * D, camber: 0.010 / big, vane: VANE.tail, flip: m < 0, bones: [6, 6, 0], fan: -m * (i + 0.5) * (T.open - T.shut) * D, seed: rnd(), a: c.a, b: c.b, red: c.red, cover: 0.12, lift: 0.03 }, set);
  }
  // The coverts: from the skin of the rump down on to the tail. over(x, z): how high body or tail reach there, above (up 1) or below (-1)
  const over = (x, z, up) => { const [, y, , w, u, d, sq] = B.slice(B.along(z)), h = z < K.slices[0][0] ? 0 : (up > 0 ? u : d) * max(0, 1 - min(1, abs(x) / w) ** sq) ** (1 / sq), far = max(0, K.tail[2] + 4 * big - z), t = K.tail[1] - far * 0.021 - far * far / T.long[0] * 0.026 /* the tail hangs a little */ + (T.root ? (up > 0 ? 0.5 : -0.5) * big - drop * n * min(1.2, abs(x) / (T.root + far * sin(n * T.shut * D))) : up > 0 ? 1.1 - 0.05 * abs(x) - 0.25 * max(0, abs(x) - 8) : -(0.9 * n - 0.6) - 0.40 * max(0, abs(x) - 4)) /* its feathers lie like a roof */; return up > 0 ? max(y + h, t) : min(y - h, t); };
  K.tailCoverts.forEach((r, k) => { for (let i = 0; i < r.n; i++) {
    const t = (i + 0.5 + (rnd() - 0.5) * 0.25) / r.n, g = mix(r.from, r.to, t) * D, up = sin(g) > 0 ? 1 : -1, u = B.along(r.z + (rnd() - 0.5) * 2.5 * big), f = B.frame(u, g), long = r.long * mix(0.94, 1.06, rnd()), x = (1 - 2 * t) * r.across, tip = [x, 0, f.p[2] - long * 0.985], mid = [mix(f.p[0], x, 0.58), 0, f.p[2] - long * 0.5], lap = (0.15 + 0.15 * (k % 4) + 0.12 * rnd()) * big, c = paint.covert(r, t, 0, 0, rnd); tip[1] = over(tip[0], tip[2], up) + up * lap; mid[1] = over(mid[0], mid[2], up) + up * lap * 0.9;
    const dir = unit([tip[0] - f.p[0], (tip[1] - f.p[1]) * 0.6, tip[2] - f.p[2]]), q = lying(dir, f.n), y = rot([], q, 0, 1, 0), y5 = dot(sub(mid, f.p), y), y1 = dot(sub(tip, f.p), y), pitch = clamp((4 * y5 - y1) / long, -0.4, 0.6), bend = clamp(2 * (pitch - y1 / long), -0.6, 1.2); turnZ(q, q, pitch);
    P.add({ p: f.p.map((v, i) => v - f.n[i] * 0.4 * big), q, long, wide: r.wide, bend, camber: 0.020 / big, vane: VANE.long, bones: [0, 6, smooth(K.tail[2] + 14 * big, K.tail[2] - 14 * big, f.p[2])], fan: -(2 * t - 1) * (r.from < r.to ? 1 : 1) * r.open * D, seed: rnd(), a: c.a, b: c.b, red: c.red, cover: 0.42, lift: 0.4 }, set);
  } });
}
// For the distance: five broad cards for each wing and three for the tail.
function cards(B, P, paint, set) {
  const { R, K } = B, Q = R.quills, half = () => 0.5, n = 5; for (let i = 0; i < n; i++) { const q = Q[round((i + 0.5) / n * (Q.length - 1))], c = paint.quill(q, half); for (const wing of [1, 2]) P.add({ p: [0, 0, 0], w: q.w, u: q.u, long: q.long / MM, wide: q.wide / MM * 0.1348 * Q.length, bend: K.curve * D, camber: 0, vane: VANE.secondary, wing, seed: 0.5, a: c.a, b: c.b, red: c.red, cover: 0.2, lift: 0 }, set); }
  const T = K.tailFeathers, c = paint.quill({ what: 'r', i: 1 }, half); for (const m of [-1, 0, 1]) { const q = lying([0, 0, -1], [0, 1, 0]); turnY(q, q, -m * T.shut * 0.42 * T.long.length * D); P.add({ p: [m * 4 * B.big, K.tail[1], K.tail[2] + 4 * B.big], q, long: T.long[m ? T.long.length >> 1 : 0], wide: T.wide[0] * 0.217 * T.long.length, bend: 0.05, camber: 0, vane: VANE.tail, bones: [6, 6, 0], fan: -m * 0.5 * T.long.length * (T.open - T.shut) * D, seed: 0.5, a: c.a, b: c.b, red: 0, cover: 0.1, lift: 0 }, set); }
}
// ---- the feathers beside the wing, laid on the body like the rest of the coat but longer; they give way when the wing is shut under them
// The tuft over the root of the beak: the foremost feathers of the forehead stand forwards and hang down over the ridge, dark, narrow and uneven, so that plumage and horn have no gap between them. Row 0 lies on the horn itself, the others on those before them.
function tuft(B, P, paint, { set, seed, coarse = false }) {
  const rnd = dice(seed), n = coarse ? 11 : 28; for (let k = 0; k < 5; k++) for (let i = 0; i < n; i++) {
    const g = ((i + rnd()) / n - 0.5) * 116, a = (90 + g) * D, w = smooth(56, 12, abs(g)), t = clamp(0.5 + g / 180, 0.08, 0.92), u = B.end - [0.1, 0.3, 1.2, 2.3, 3.6][k] - [0.1, 0.5, 0.9, 1.2, 1.6][k] * rnd(), f = B.frame(u, a), rim = B.at(B.end, a), root = onBeak(B, 0.05, t), tip = onBeak(B, mix(0.07, 0.30, w) * mix(0.72, 1.12, rnd()), clamp(t + (rnd() - 0.5) * 0.10, 0.05, 0.95)), far = [1, 0.95, 0.60, 0.30, 0.02][k], p = f.p.map((v, c) => k ? v - f.n[c] * 0.25 : mix(rim[c], root[c], 0.45)), e = tip.map((v, c) => mix(rim[c], v, far) + f.n[c] * [0.15, 0.5, 0.8, 0.9, 0.7][k]), d = sub(e, p), long = hypot(...d); if (long < 1.2) continue;
    const bow = mix(0.25, 0.55, rnd()) * (k ? 1 : 0.7), Q = lying(unit(d), f.n), c = paint.coat(B, f.p, u, a, rnd, f), dark = mix(0.32, 0.80, rnd()) + mix(-0.05, 0.34, k / 4), red = v => [v[0] * dark, v[1] * dark * 0.8, v[2] * dark * 0.85]; turnX(Q, Q, (rnd() - 0.5) * 30 * D); turnZ(Q, Q, bow / 2); P.add({ p, q: Q, long, wide: clamp(long * 0.34, 0.8, 2.2) * (coarse ? 1.7 : 1), bend: bow, camber: 0.05, vane: VANE.face, bones: B.bones(u), fan: 0, seed: rnd(), a: red(c.a), b: red(c.b), red: c.red, cover: -0.1, lift: 0.9 }, set); }
}

function scapulars(B, P, paint, { set, seed, coarse = false }) {
  const rnd = dice(seed), K = B.K; for (const r of K.scapulars) { const n = coarse ? ceil_(r.n * 0.6) : r.n; for (let i = 0; i < n; i++) for (const m of [1, -1]) { const t = (i + 0.5 + (rnd() - 0.5) * 0.4) / n, u = B.along(mix(r.from, r.to, t)), a = (r.at + (rnd() - 0.5) * 5) * D, f = B.frame(u, m > 0 ? a : PI - a), long = ramp(t, ...r.long) * mix(0.94, 1.06, rnd()), wide = ramp(t, ...r.wide) * (coarse ? 1.3 : 1), side = unit(cross(f.t, f.n)), o = (r.out + (rnd() - 0.5) * 8) * D * (dot(side, [m, 0, 0]) > 0 ? 1 : -1), dir = unit(f.t.map((v, k) => v * cos(o) + side[k] * sin(o))), Q = lying(dir, f.n), c = paint.covert(r, t, 0, 0, rnd); turnX(Q, Q, (rnd() - 0.5) * 8 * D); turnZ(Q, Q, 6 * D);
    P.add({ p: f.p.map((v, k) => v - f.n[k] * 0.3 * B.big), q: Q, long, wide, bend: 14 * D, camber: 0.012 / B.big, vane: VANE.covert, bones: [0, 0, 0], fan: r.rise * MM * (r.rise > 0 ? smooth(38, 8, f.p[2]) : 1), seed: rnd(), a: c.a, b: c.b, red: c.red, cover: 0.45, lift: 0.8 }, set); } }
}
const ceil_ = Math.ceil;
// ---- trousers: feathers round the shank, closed on top like a knee
function legs(B, P, paint, { set, seed, fine = 1 }) {
  const { K } = B, T = K.thigh, rnd = dice(seed), tib = K.leg[1]; for (const m of [0, 1]) for (let r = -3; r < T.rows; r++) { const top = r < 0 ? (r === -3 ? 72 : r === -2 ? 45 : 20) * D : 0, R0 = T.round[0][1], y = r < 0 ? -T.from * tib + R0 * sin(top) : -mix(T.from, T.to, r / (T.rows - 1)) * tib, rad = r < 0 ? R0 * cos(top) : ramp(-y / tib, ...T.round), n = max(5, round(2 * PI * rad / (T.wide * 0.5 * fine))); for (let i = 0; i < n; i++) { const a = (i + (r & 1) * 0.5 + (rnd() - 0.5) * 0.4) / n * 2 * PI, nn = [cos(a), 0, sin(a)], q = lying([nn[0] * sin(top), -cos(top), nn[2] * sin(top)], [nn[0] * cos(top), sin(top), nn[2] * cos(top)]), c = paint.leg(max(0, r) / (T.rows - 1), a, m, rnd); turnZ(q, q, (9 + 5 * rnd()) * D); turnX(q, q, (rnd() - 0.5) * 12 * D); const j = 7 + m * 3; P.add({ p: [nn[0] * rad, y, nn[2] * rad], q, long: T.long * mix(0.85, 1.1, rnd()), wide: T.wide * fine, bend: 0.5, camber: 0.05 / B.big, vane: VANE.down, bones: [j, j, 0], seed: rnd(), a: c.a, b: c.b, red: c.red, cover: 0.45, lift: 0.8 }, set); } }
}

// ---- grids: how many steps along and across a feather of each level
function grid(o, f, along, across, cut = 0) { const v0 = o.v.length / 2; for (let i = 0; i <= along; i++) { const s = i / along; for (let j = 0; j <= across; j++) o.v.push(f, (round(mix(cut, 1, s) * 4095) | round(j / across * 4095) << 12 | along << 24) >>> 0); } for (let i = 0; i < along; i++) for (let j = 0; j < across; j++) { const a = v0 + i * (across + 1) + j, b = a + across + 1; o.i.push(a, b, a + 1, a + 1, b, b + 1); } }
const pack = o => ({ v: new Uint32Array(o.v), i: new Uint32Array(o.i) });

// Which small feathers lie over which: for each the four that cover most of it. The shader asks them how deep a place lies under them and how near their rims are (look.js, shelter). → four numbers of feathers for each, -1: none
const FORM = [...VANE_GLSL.match(/FORM\[16\] = vec4\[16\]\(([\s\S]*?)\);/)[1].matchAll(/vec4\(([^)]*)\)/g)].map(m => m[1].split(',').map(Number)), broad = (k, s) => { const g = FORM[k]; if (s < g[0]) return mix(g[1], 1, sin(1.5708 * max(s, 0) / g[0])); const t = min((s - g[0]) / (1 - g[0]), 1); return max(1 - t ** g[2], 0) ** g[3]; };
function overs(P, list, big) {
  const out = new Float32Array(P.n * 4).fill(-1), cell = 2.5 * MM * big, grid = new Map(), key = (x, y, z) => (floor(x / cell) + 500) * 1e6 + (floor(y / cell) + 500) * 1e3 + floor(z / cell) + 500, S = [0.22, 0.4, 0.58, 0.76, 0.94], Z = [-0.75, 0, 0.75], at = new Map(), v = [0, 0, 0];
  const spot = (r, s, z) => { const L = r[3], b = r[9]; rot(v, [r[4], r[5], r[6], r[7]], L * s * (1 - (b * s) ** 2 / 6), -L * b * s * s / 2 - r[10] * z * z, z); return [v[0] + r[0], v[1] + r[1], v[2] + r[2]]; };
  for (const i of list) { const r = P.a[i], k = r[11] & 15, W = abs(r[8]), own = new Set(), n = max(4, Math.ceil(r[3] / cell * 1.6)), m = max(1, Math.ceil(W / cell * 1.6)); for (let a = 0; a <= n; a++) for (let b = -m; b <= m; b++) { const s = 0.08 + 0.92 * a / n, p = spot(r, s, W * broad(k, s) * b / m), q = key(...p); if (!own.has(q)) { own.add(q); let c = grid.get(q); if (!c) grid.set(q, c = []); c.push(i); } } at.set(i, S.flatMap(s => Z.map(z => spot(r, s, W * broad(k, s) * z)))); }
  for (const i of list) {
    const pts = at.get(i), near = new Set(); for (const p of pts) for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const c = grid.get(key(p[0] + x * cell, p[1] + y * cell, p[2] + z * cell)); if (c) for (const j of c) if (j !== i) near.add(j); }
    const best = []; for (const j of near) { const r = P.a[j], k = r[11] & 15, L = r[3], W = abs(r[8]), qx = -r[4], qy = -r[5], qz = -r[6], qw = r[7]; let n = 0; for (let g = 0; g < pts.length; g++) { const p = pts[g], x = p[0] - r[0], y = p[1] - r[1], z = p[2] - r[2], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x), lx = x + qw * tx + qy * tz - qz * ty, s = lx / L; if (s < 0.06 || s > 1.12) continue; const lz = z + qw * tz + qx * ty - qy * tx, w = W * broad(k, s) + 0.12 * W; if (abs(lz) > w) continue; const ly = y + qw * ty + qz * tx - qx * tz, h = -L * r[9] * s * s / 2 - r[10] * lz * lz - ly; if (h > 0) n += (g / 3 | 0) > 1 ? 1.5 : 1; } if (n) best.push([n, j]); }
    best.sort((a, b) => b[0] - a[0] || a[1] - b[1]); for (let g = 0; g < 4 && g < best.length; g++) out[i * 4 + g] = best[g][1]; } return out;
}
export function build(kind) {
  const t0 = performance.now(), K = KINDS[kind], B = new Body(kind), P = new Plumage(K.vanes ?? 0, K.big ?? 1), paint = PAINT[K.paint](B), SET = { coat: 0, quills: 1, coverts: 2, tail: 3, legs: 4, coat2: 5, quills2: 6, coverts2: 7, tail2: 8, legs2: 9, cards: 10, scap: 11, scap2: 12 };
  coat(B, P, paint, { set: SET.coat, seed: 11 }); if (K.coat.lash && K.coat.fringe !== false) fringe(B, P, paint, { set: SET.coat, seed: 16 }); if (K.coat.brow) { brow(B, P, paint, { set: SET.coat, seed: 18 }); tuft(B, P, paint, { set: SET.coat, seed: 19 }); tuft(B, P, paint, { set: SET.coat2, seed: 19, coarse: true }); } wings(B, P, paint, { set: { quills: SET.quills, coverts: SET.coverts }, seed: 12 }); tail(B, P, paint, { set: SET.tail, seed: 13 }); legs(B, P, paint, { set: SET.legs, seed: 14 }); scapulars(B, P, paint, { set: SET.scap, seed: 15 });
  coat(B, P, paint, { fine: 2.1, set: SET.coat2, seed: 21 }); wings(B, P, paint, { set: { quills: SET.quills2, coverts: SET.coverts2 }, seed: 12, coarse: true }); legs(B, P, paint, { set: SET.legs2, seed: 24, fine: 1.9 }); scapulars(B, P, paint, { set: SET.scap2, seed: 15, coarse: true });
  cards(B, P, paint, SET.cards);
  const long = i => P.a[i][3] / MM / B.big, quill = i => (P.a[i][11] & 7) === VANE.tail, level = () => ({ v: [], i: [] }), near = level(), mid = level(), far = level(), tiny = level(), F = SET;
  for (const i of P.sets[F.coat]) { const l = long(i); if (l < 10) grid(near, i, l < 7 ? 4 : 5, l < 7 && l > 2.6 ? 4 : 2); else grid(near, i, 6, 4); } for (const i of P.sets[F.quills]) grid(near, i, 18, 6); for (const i of P.sets[F.coverts]) grid(near, i, long(i) > 24 ? 9 : 6, 4); for (const i of P.sets[F.tail]) grid(near, i, quill(i) ? 18 : 7, quill(i) ? 6 : 4); for (const i of P.sets[F.legs]) grid(near, i, 4, 2); for (const i of P.sets[F.scap]) grid(near, i, 8, 4);
  for (const i of P.sets[F.coat2]) grid(mid, i, long(i) < 14 ? 2 : 3, 2); for (const i of P.sets[F.quills2]) grid(mid, i, 6, 2); for (const i of P.sets[F.coverts2]) grid(mid, i, 3, 2); for (const i of P.sets[F.tail]) grid(mid, i, quill(i) ? 6 : 3, 2); for (const i of P.sets[F.legs2]) grid(mid, i, 2, 2); for (const i of P.sets[F.scap2]) grid(mid, i, 3, 2);
  for (const i of P.sets[F.quills2]) grid(far, i, 3, 1); for (const i of P.sets[F.tail]) if (quill(i)) grid(far, i, 2, 1); for (const i of P.sets[F.cards]) grid(tiny, i, 2, 1);
  return { kind, plumes: P.table(), over: K.near ? overs(P, P.sets[SET.coat], P.big ?? 1) : null, levels: [near, mid, far, tiny].map(pack), bare: bare(B, paint), eye: (F => ({ E: F.E.map(v => v * MM), A: F.A, U: F.U, H: F.H }))(B.eyeFrame(0)), count: P.n, sets: P.sets.map(s => s.length), ms: performance.now() - t0 };
}
