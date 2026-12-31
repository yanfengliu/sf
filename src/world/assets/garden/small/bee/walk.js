// A bee on foot over the petals of a flower head: a line of places, its body at every spot of that line standing on what is under its feet, and the feet from step to step on spots of petals. All of it for the flower at rest; what costs time to find is remembered.
//   const w = new Walk({ kind, seed, k, high }, seat, [{ p, n, d }, …])     k: how large the bee is, high: millimetres from the ground to its chest, gives(spot): where the spot is against the others when it bears its share, and when it bears nothing; seat: a spot (../blooms.js), its head is the ground, and a foot goes there where nothing else is; p, n, d: a place, what is up there, and ahead
//   w.go(began, walked)      when it sets out and when it is there (seconds of the city's clock)
//   w.body(s)                its chest and its axes at a place of the way, 0 to w.end millimetres; w.along(t): which place that is
//   w.leg(k, t)              what leg k does: { a: the spot it stands on or comes from, b: the one it goes to, null while it stands, u: 0 to 1 on the way there, w: how much it carries }
import { add, dot, len, norm, rng } from '../../math.js';
import { HANG, leg } from './rig.js';
import { KINDS } from './shape.js';
import { flat, frameOn, into, out } from './axes.js';

const { floor, max, min, round, hypot } = Math, MM = 0.001, KNOT = 0.5, mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const ROOM = 0.25; // millimetres a leg would like to have left either way before it is stretched or folded up
const STRIDE = 4.6, DOWN = 0.65, SHIFT = 0.13, LEAD = 0.07, TRI = [0, 0.5, 0.5, 0, 0, 0.5]; // millimetres from step to step of one leg, the share of it that the foot stands, and the share in which it takes over its load, how far into their steps the legs are when it sets out and when it arrives (all six stand then), and which three legs go together
const GRID = [0.28, 0.42, 0.56, 0.70, 0.82, 0.93].flatMap((v, j) => [-0.86, -0.52, -0.17, 0.17, 0.52, 0.86].map(u => [u + (j & 1 ? 0.07 : -0.07), v])); // the spots of a petal a foot tries: also its rim, where a bee likes to hold on
const ROUND = [[0, 0, 0]]; for (const [R, n] of [[0.8, 6], [1.6, 11], [2.5, 15]]) for (let i = 0; i < n; i++) ROUND.push([R * Math.cos(i / n * 6.2832 + R), R * Math.sin(i / n * 6.2832 + R), R * R]); // what it tries first: millimetres from the place it likes best
export class Walk {
  constructor(bee, seat, way) {
    Object.assign(this, { seat, way, kind: bee.kind, seed: bee.seed, k: bee.k, high: bee.high, gives: bee.gives, feet: new Map(), bodies: new Map() }); this.long = [0]; for (let i = 1; i < way.length; i++) { const a = way[i - 1], c = way[i], turn = Math.acos(max(-1, min(1, dot(a.d, c.d)))); this.long.push(this.long[i - 1] + hypot(len(sub(c.p, a.p)) / MM, turn * 2.6 * this.k)); }
    const S = this.end = this.long.at(-1), m = max(1, round(S / STRIDE / this.k)); this.stride = S / m; this.among = seat.head.around(way.map(w => w.p), 0.026);
  }
  go(began, walked) { this.began = began; this.walked = walked; return this; }
  along(t) { if (t >= this.walked) return this.end; if (t <= this.began) return 0; const f = (t - this.began) / (this.walked - this.began), e = 0.12; return this.end * (f < e ? f * f / (2 * e) : f > 1 - e ? 1 - e - (1 - f) ** 2 / (2 * e) : f - e / 2) / (1 - e); }
  // Its body at a place of the way, standing on what is under its feet: looked for every half millimetre and smooth between, or it would jerk wherever a foot finds another petal
  body(s) {
    const last = max(1, round(this.end / KNOT)), x = max(0, min(1, s / this.end)) * last, i = min(floor(x), last), f = x - i, g = 1 - f, W = [g * g * g / 6, (3 * f * f * f - 6 * f * f + 4) / 6, (3 * g * g * g - 6 * g * g + 4) / 6, f * f * f / 6], C = [0, 0, 0], A = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    const put = (j, k) => { const q = this.knot(j); for (let n = 0; n < 3; n++) C[n] += q.C[n] * k; for (let n = 0; n < 9; n++) A[n] += q.A[n] * k; }; W.forEach((k, n) => { const j = i - 1 + n; if (j < 0) { put(0, 2 * k); put(1, -k); } else if (j > last) { put(last, k * (1 + j - last)); put(last - 1, -k * (j - last)); } else put(j, k); }); return { C, A: frameOn([A[3], A[4], A[5]], [-A[6], -A[7], -A[8]]) };
  }
  knot(j) {
    let q = this.bodies.get(j); if (q) return q; const s = this.end * j / max(1, round(this.end / KNOT)); let i = 0; while (i < this.way.length - 2 && s > this.long[i + 1]) i++; const a = this.way[i], b = this.way[i + 1], f = (s - this.long[i]) / max(1e-6, this.long[i + 1] - this.long[i]), n = norm(mix3(a.n, b.n, f)), d = flat(mix3(a.d, b.d, f), n); let p = mix3(a.p, b.p, f), A = frameOn(n, d);
    const hit = this.seat.head.ray(add(p, n, 0.004), n.map(x => -x), 0.010, this.among); if (hit) p = hit.p; const F = [0, 1, 2, 3, 4, 5].map(k => this.stand(k, p, A) ?? { p: add(p, [A[6], A[7], A[8]], HANG.stand[k >> 1][2] * this.k * MM).map((x, i) => x + A[i] * HANG.stand[k >> 1][0] * (k & 1 ? 1 : -1) * this.k * MM) }), H = F.map(f => into(A, sub(f.p, p))), sx = [0, 1, 2].reduce((v, k) => v + (H[2 * k + 1][1] - H[2 * k][1]) / max(MM, H[2 * k + 1][0] - H[2 * k][0]), 0) / 3, sz = ((H[4][1] + H[5][1]) - (H[0][1] + H[1][1])) / max(MM, H[4][2] + H[5][2] - H[0][2] - H[1][2]);
    const N = norm(out(A, [-sx * 0.8, 1, -sz * 0.8])), mean = F.reduce((v, f) => v + dot(sub(f.p, p), N), 0) / 6; q = { C: add(p, N, this.high * MM + mean * 0.85), A: frameOn(N, d) }; this.bodies.set(j, q); return q;
  }
  // The spot of a petal under leg k of a body at p with axes A; nearer to the body where there is none. wide, on: how far out it steps, and how far on, against what it likes best
  stand(k, p, A, wide = 1, on = 0) { const s = k & 1 ? 1 : -1, h = HANG.stand[k >> 1], r = rng(this.seed * 31 + k * 7 + 1), x = (h[0] + (r() - 0.5) * 0.7) * s * this.k * wide, z = (h[2] + (r() - 0.5) * 0.8 - on) * this.k; for (let f = 1; f > 0.3; f -= 0.1) { const o = add(add(add(p, [A[0], A[1], A[2]], x * f * MM), [A[6], A[7], A[8]], z * f * MM), [A[3], A[4], A[5]], 0.0045), q = this.seat.head.ray(o, [-A[3], -A[4], -A[5]], 0.0105, this.among); if (q) return { petal: q.petal, u: q.u, v: q.v, side: q.front ? 1 : -1, head: this.seat.head, p: q.p, n: q.n }; } return null; }
  // Spots on the petals round its way
  *ground() { if (this.spots) return this.spots; const head = this.seat.head, L = []; for (const petal of this.among) { for (const [u, v] of GRID) L.push({ petal, u, v, head, ...head.spot(petal, u, v) }); yield; } return this.spots = L; }
  // Where leg k stands in its step number i: as near as it can to the place it likes best, on something that bears it, with no petal between, and so that it can reach it as long as it stands there. Where there is no such spot it is held in the air: { free: place in the axes of the body, metres }
  foothold(k, i) { let q = this.feet.get(k * 1000 + i); if (q) return q; const job = this.seek(k, i); while (!(q = job.next()).done); return q.value; }
  // The same one candidate after the other, for a page that has to draw pictures meanwhile
  *seek(k, i) {
    let best = null; const c0 = i + TRI[k] - LEAD, at = c => this.body(c * this.stride), rests = c0 <= 0 ? 0 : c0 + DOWN >= this.end / this.stride ? c0 + DOWN : c0 + DOWN / 2, Q = [at(rests), at(c0), at(c0 + DOWN)], /* where it stands long, before it sets out and when it has come, its feet are right for that */ { C, A } = Q[0], [X, Y, Z] = [[A[0], A[1], A[2]], [A[3], A[4], A[5]], [A[6], A[7], A[8]]], q = this.k, s = k & 1 ? 1 : -1, h = HANG.stand[k >> 1], r = rng(this.seed * 31 + k * 7 + 1), x0 = h[0] + (r() - 0.5) * 0.7, z0 = h[2] + (r() - 0.5) * 0.8, look = this.seat.head; let most = -0.6;
    // how well it reaches a spot at worst while the body passes over it: below nothing it has to stretch or to fold itself up, below -1 it does not get there. Both at rest and with the weight on, for one petal gives way more than another
    const ease = (f, n) => { const [low, high] = this.gives?.(f) ?? [f.p, f.p]; let least = ROOM; for (const b of Q) for (const p of b === Q[0] ? [f.p, low] : [f.p, low, high]) { const l = leg(KINDS[this.kind], k, into(b.A, sub(p, b.C)).map(x => x / MM), into(b.A, n)); least = min(least, l.miss > 0 ? -1 - l.miss : l.spare < 0 ? 0.3 * l.spare : l.spare); if (least < -0.9) return least; } return least; };
    const open = (f, n) => { const a = add(f.p, n, 0.00025), knee = add(mix3(f.p, C, 0.35), Y, 0.0012 * q); return !look.ray(a, sub(knee, a), 1, this.among) && !look.ray(knee, sub(C, knee), 0.8, this.among); };
    const try1 = (f, far) => { const up = dot(f.n, Y), side = up < 0 ? -1 : 1, n = f.n.map(x => x * side), g = ease(f, n) - 0.07 * far - 0.9 * max(0, 0.45 - up * side); if (g > most && open(f, n)) { most = g; best = { petal: f.petal, u: f.u, v: f.v, head: look, side: f.side === undefined ? side : f.side, p: f.p, n }; } };
    const low = add(C, Y, -(this.high - 4.5) * MM), down = Y.map(x => -x); for (const [dx, dz, d2] of ROUND) { if (ROOM - 0.07 * d2 <= most) break; if (x0 + dx < 0.8) continue; yield; const f = look.ray(add(add(low, X, (x0 + dx) * s * q * MM), Z, (z0 + dz) * q * MM), down, 0.0105, this.among); if (f) try1({ ...f, side: f.front ? 1 : -1 }, d2); }
    // nothing right below: perhaps the rim or the flank of a petal
    if (most < -0.2) { const near = [], ground = yield* this.ground(); for (const f of ground) { const d = sub(f.p, C), y = dot(d, Y) / MM + this.high, x = s * dot(d, X) / MM / q - x0, z = dot(d, Z) / MM / q - z0, far = x * x + z * z + 0.5 * y * y / q / q; if (y < 1.8 * q && y > -3.4 * q && x + x0 > 0.7 && far < 12) near.push([far, f]); } near.sort((a, b) => a[0] - b[0]); for (const [far, f] of near.slice(0, 20)) { if (ROOM - 0.07 * far <= most) break; yield; try1(f, far); } }
    best ??= { free: [h[0] * 0.80 * s * q * MM, -this.high * 0.80 * MM, h[2] * 0.95 * q * MM] }; this.feet.set(k * 1000 + i, best); return best;
  }
  // Finds every place of its body and every spot for its feet beforehand, one at a time
  *ready() { for (let j = 0, last = max(1, round(this.end / KNOT)); j <= last; j++) { this.knot(j); yield; } for (let k = 0; k < 6; k++) for (let i = floor(LEAD - TRI[k]), last = floor(this.end / this.stride + LEAD - TRI[k]) + 1; i <= last; i++) if (!this.feet.has(k * 1000 + i)) yield* this.seek(k, i); }
  leg(k, t) { const c = this.along(t) / this.stride + LEAD - TRI[k], i = floor(c), f = c - i, r = (a, b) => { const x = max(0, min(1, (f - a) / (b - a))); return x * x * (3 - 2 * x); }; return f < DOWN ? { a: this.foothold(k, i), b: null, u: 0, w: r(0, SHIFT) * r(DOWN, DOWN - SHIFT) } : { a: this.foothold(k, i), b: this.foothold(k, i + 1), u: r(DOWN, 1), w: 0 }; }
}
