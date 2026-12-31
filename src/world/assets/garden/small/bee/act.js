// What a bee does at any second of the city's clock: works on a flower, walks, cleans itself, takes off, flies along a way. Everything follows from the second alone, in any order; what costs time to find (where a foot stands) is remembered.
//   const a = new Act(blooms, { kind, seed, load, path, sit: { at, normal, ahead, until } })
//   a.at(t) -> { C, A, M, wings, load }     C: the middle of its chest in the city, A: its axes (x right, y up, z behind), M: its bones (./rig.js), all in full precision; null while it is not there
// On a flower the feet are spots of petals (../blooms.js, live), so they stay where they are put whatever the petal does under them.
import { add, cross, dot, len, norm, rng } from '../../math.js';
import { BEAT, CALM, HANG, HIGH, SIZE, axes, bones, quat } from './rig.js';

const { sin, cos, min, max, floor, exp, PI, abs, atan2, asin, sqrt, round, hypot } = Math, TAU = 2 * PI, MM = 0.001, sat = x => max(0, min(1, x)), mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], ease = x => { const t = sat(x); return t * t * (3 - 2 * t); }, ramp = (a, b, x) => ease((x - a) / (b - a)), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// Smooth chance: a number that wanders between -1 and 1, rate times a second
const wander = (t, seed, rate) => { const x = t * rate + seed * 17.31, i = floor(x), f = x - i, h = n => { const s = sin(n * 127.1 + seed * 311.7) * 43758.5453; return (s - floor(s)) * 2 - 1; }; return mix(h(i), h(i + 1), f * f * f * (f * (f * 6 - 15) + 10)); };
const flat = (d, n) => norm(add(d, n, -dot(d, n))), frameOn = (n, ahead) => { const Y = norm(n), Z = flat(ahead, Y).map(x => -x), X = cross(Y, Z); return [...X, ...Y, ...Z]; }, out = (A, v) => [0, 1, 2].map(i => A[i] * v[0] + A[3 + i] * v[1] + A[6 + i] * v[2]), into = (A, v) => [dot([A[0], A[1], A[2]], v), dot([A[3], A[4], A[5]], v), dot([A[6], A[7], A[8]], v)];
const slerp = (A, B, t) => { if (t <= 0) return A; if (t >= 1) return B; const p = quat(A), q = quat(B); let k = p.reduce((s, x, i) => s + x * q[i], 0); const g = k < 0 ? -1 : 1; k = abs(k); let u = 1 - t, v = t; if (k < 0.9995) { const o = Math.acos(min(1, k)), z = sin(o); u = sin(u * o) / z; v = sin(v * o) / z; } const m = p.map((x, i) => x * u + g * q[i] * v), l = hypot(...m); return axes(m.map(x => x / l)); };
const STRIDE = 4.6, DOWN = 0.65, TRI = [0, 0.5, 0.5, 0, 0, 0.5]; // millimetres from step to step of one leg, the share of it that the foot stands, and which three legs go together
export const PACE = 17, SINK = 0.0020; // millimetres a second it walks; metres a flower gives way under it

export class Act {
  constructor(blooms, { kind = 'honey', seed = 1, load = 1, path = null, sit = null, from = -Infinity } = {}) { Object.assign(this, { blooms, kind, seed, load, path, from }); this.k = SIZE[kind]; this.high = HIGH[kind]; this.feet = new Map(); this.bodies = new Map(); if (sit) this.settle(sit); }
  // ---- On the flower. The way it has walked there: up the petal from the middle of the flower to its seat, everything for the flower at rest.
  settle({ at, normal = null, ahead = [0, 1, 0], until = Infinity }) {
    const b = this.blooms, seat = this.seat = b.seat(at, normal); if (!seat) return; const h = seat.head; this.until = until; this.rest = this.petalFrame(h.spot(seat.petal, seat.u, seat.v), seat.side, h.way([seat.petal.m[3], seat.petal.m[4], seat.petal.m[5]]));
    // from where it drank, turned about, and up: spots between, every one put on the petal
    const up = flat(ahead, seat.n), low = seat.v - 0.40 > 0.24 ? seat.v - 0.40 : 0.24, start = h.spot(seat.petal, seat.u * 0.4, low), n0 = start.n.map(x => x * seat.side), back = up.map((x, i) => -x + 0.35 * (this.seed % 2 ? 1 : -1) * cross(seat.n, up)[i]);
    this.way = [{ p: start.p, n: n0, d: flat(back, n0) }, { p: start.p, n: n0, d: flat(cross(n0, back), n0) }, { p: start.p, n: n0, d: flat(sub(seat.p, start.p), n0) }, { p: mix3(start.p, seat.p, 0.5), n: norm(add(n0, seat.n)), d: flat(sub(seat.p, start.p), seat.n) }, { p: seat.p, n: seat.n, d: up }];
    this.long = [0]; for (let i = 1; i < this.way.length; i++) { const a = this.way[i - 1], c = this.way[i], turn = Math.acos(max(-1, min(1, dot(a.d, c.d)))); this.long.push(this.long[i - 1] + hypot(len(sub(c.p, a.p)) / MM, turn * 2.6 * this.k)); }
    const S = this.long.at(-1), m = max(1, round(S / STRIDE / this.k - 0.07)); this.stride = S / (m + 0.07); this.end = S; this.walked = until - 0.70; this.began = this.walked - S / PACE / this.k ** 0.5; this.how = t => this.weight(t); b.press(this, seat, this.how);
  }
  petalFrame({ p, n }, side, y) { const N = n.map(x => x * side), Y = flat(y, N), X = cross(Y, N); return { p, A: [...X, ...Y, ...N] }; }
  // How far the petal gives way under it at that second, and how it swings back when it has gone
  weight(t) { const u = t - this.until; if (u < 0) { const near = ramp(-0.014, -0.001, u); return { down: SINK * this.k ** 2 * (1 + 0.05 * wander(t, 3, 7) + 0.45 * near), kick: 0 }; } const w = TAU * 12, z = 0.13, wd = w * sqrt(1 - z * z), e = exp(-z * w * u), v0 = 0.10; return { down: SINK * this.k ** 2 * 1.45 * e * (cos(wd * u) + z * w / wd * sin(wd * u)) + v0 / wd * e * sin(wd * u) * this.k, kick: 0 }; }
  along(t) { if (t >= this.walked) return this.end; if (t <= this.began) return 0; const f = (t - this.began) / (this.walked - this.began), e = 0.12; return this.end * (f < e ? f * f / (2 * e) : f > 1 - e ? 1 - e - (1 - f) ** 2 / (2 * e) : f - e / 2) / (1 - e); }
  // Its body at a place of the way, standing on what is under its feet
  body(s) {
    const key = round(max(0, min(this.end, s)) * 50); let q = this.bodies.get(key); if (q) return q; s = key / 50; let i = 0; while (i < this.way.length - 2 && s > this.long[i + 1]) i++; const a = this.way[i], b = this.way[i + 1], f = (s - this.long[i]) / max(1e-6, this.long[i + 1] - this.long[i]), n = norm(mix3(a.n, b.n, f)), d = flat(mix3(a.d, b.d, f), n); let p = mix3(a.p, b.p, f), A = frameOn(n, d);
    const hit = this.seat.head.ray(add(p, n, 0.004), n.map(x => -x), 0.010); if (hit) p = hit.p; const F = [0, 1, 2, 3, 4, 5].map(k => this.stand(k, p, A)), H = F.map(f => into(A, sub(f.p, p))), sx = [0, 1, 2].reduce((v, k) => v + (H[2 * k + 1][1] - H[2 * k][1]) / max(MM, H[2 * k + 1][0] - H[2 * k][0]), 0) / 3, sz = ((H[4][1] + H[5][1]) - (H[0][1] + H[1][1])) / max(MM, H[4][2] + H[5][2] - H[0][2] - H[1][2]);
    const N = norm(out(A, [-sx * 0.8, 1, -sz * 0.8])), A2 = frameOn(N, d), mean = F.reduce((v, f) => v + dot(sub(f.p, p), N), 0) / 6; q = { C: add(p, N, this.high * MM + mean * 0.85), A: A2 }; this.bodies.set(key, q); return q;
  }
  // The spot of a petal under leg k of a body at p with axes A; nearer to the body where there is none
  stand(k, p, A) { const s = k & 1 ? 1 : -1, h = HANG.stand[k >> 1], r = rng(this.seed * 31 + k * 7 + 1), x = (h[0] + (r() - 0.5) * 0.7) * s * this.k, z = (h[2] + (r() - 0.5) * 0.8) * this.k; for (let f = 1; f > 0.3; f -= 0.1) { const o = add(add(add(p, [A[0], A[1], A[2]], x * f * MM), [A[6], A[7], A[8]], z * f * MM), [A[3], A[4], A[5]], 0.0045), q = this.seat.head.ray(o, [-A[3], -A[4], -A[5]], 0.0105); if (q) return { petal: q.petal, u: q.u, v: q.v, side: q.front ? 1 : -1, head: this.seat.head, p: q.p, n: q.n }; } return { ...this.seat }; }
  foothold(k, i) { const key = k * 1000 + i; let f = this.feet.get(key); if (!f) { const s = (i + TRI[k] + DOWN / 2) * this.stride, b = this.body(s); f = this.stand(k, add(b.C, [b.A[3], b.A[4], b.A[5]], -this.high * MM), b.A); this.feet.set(key, f); } return f; }
  // Where the body and the six feet are while it is on the flower: everything goes with the petal
  standing(t) {
    const b = this.blooms, s = this.along(t), q = this.body(s), now = b.live(this.seat, t), E = this.petalFrame({ p: now.p, n: now.n }, 1, now.y), R = this.rest, move = v => out(E.A, into(R.A, v)), C = add(E.p, move(sub(q.C, R.p))), A = [...move([q.A[0], q.A[1], q.A[2]]), ...move([q.A[3], q.A[4], q.A[5]]), ...move([q.A[6], q.A[7], q.A[8]])];
    const feet = [0, 1, 2, 3, 4, 5].map(k => { const c = s / this.stride - TRI[k], i = floor(c), f = c - i, a = b.live(this.foothold(k, i), t); if (f < DOWN) return { p: a.p, n: a.n, up: 0 }; const z = b.live(this.foothold(k, i + 1), t), u = ease((f - DOWN) / (1 - DOWN)); return { p: add(mix3(a.p, z.p, u), [A[3], A[4], A[5]], 0.0009 * this.k * sin(PI * u)), n: norm(mix3(a.n, z.n, u)), up: 1 }; }); return { C, A, feet };
  }
  // ---- In the air. Along the way: nose up while it hovers, level when it is fast, leaning into bends, and the head level throughout
  flying(t) {
    const P = u => this.path(max(u, this.until ?? -Infinity)), h = 0.005, p = P(t), a = P(t - h), b = P(t + h), gap = (this.until !== undefined ? min(h, max(0, t - this.until)) : h) + h, v = sub(b, a).map(x => x / gap), H = 0.014, p0 = P(t - H), p2 = P(t + H), acc = t - H > (this.until ?? -Infinity) ? add(add(p0, p2), p, -2).map(x => x / H / H) : [0, 0, 0];
    const fast = len(v), old = this.seat ? this.face ??= (() => { const q = this.body(this.end); return [-q.A[6], -q.A[7], -q.A[8]]; })() : [0, 0, -1], slow = exp(-((fast / 0.5) ** 2)), way = norm([v[0] + old[0] * (0.35 * slow + 1e-4), 0, v[2] + old[2] * (0.35 * slow + 1e-4)]), climb = asin(max(-1, min(1, v[1] / max(fast, 0.3)))), right = [-way[2], 0, way[0]], lean = max(-1.05, min(1.05, atan2(dot(acc, right), 9.81 + max(-6, acc[1])) * 0.85)), push = max(-1, min(1, dot(acc, way) / 14)), nose = mix(0.80, 0.16, ramp(0.2, 4.5, fast)) + climb * 0.55 - push * 0.16;
    const fw = norm([way[0] * cos(nose), sin(nose), way[2] * cos(nose)]), X0 = right, Y0 = cross(X0, fw).map(x => x), c = cos(lean), s = sin(lean), X = add(X0.map(x => x * c), Y0, -s), Y = add(Y0.map(x => x * c), X0, s); return { C: p, A: [...X, ...Y, ...fw.map(x => -x)], nose, lean, fast, push };
  }
  // Its wings alone, for the places they pass while one picture is open
  wings(t, more = 0) { const s = !!this.seat, T = s ? this.until - t : -1; return { beat: (t - (s && this.until < 1e12 ? this.until - 0.0195 : 0)) * BEAT, k: s ? ramp(0.019, -0.004, T) : 1, open: s ? ramp(0.047, 0.017, T) : 1, more }; }
  at(t) {
    if (t < this.from) return null; const sits = this.seat, left = sits ? this.until - t : -1, k = this.k, sd = this.seed, up = sits ? -left : 1; if (!sits && !this.path) return null;
    const st = sits && up < 0.09 ? this.standing(min(t, this.until + 0.02)) : null, fl = up > 0 && this.path ? this.flying(t) : null, go = fl ? (st ? ramp(0, 0.080, up) : 1) : 0, air = fl ? (st ? ramp(0.012, 0.050, up) : 1) : 0; let C, A;
    // ---- what it does while it sits: seconds before it leaves
    const T = left, wash = sits ? ramp(0.66, 0.60, T) * ramp(0.38, 0.43, T) : 0, rub = sits ? ramp(0.37, 0.29, T) * ramp(0.010, 0.030, T) : 0, drink = sits ? ramp(this.until - this.began + 0.05, this.until - this.began + 0.35, T) : 0, ready = sits ? ramp(0.014, 0.002, T) * (1 - ramp(0, 0.012, up)) : 0, walks = sits && t > this.began && t < this.walked ? 1 : 0;
    if (st) { const d = out(st.A, [0.05 * wander(t, sd + 1, 1.7), 0.75 * rub - 0.42 * ready + 0.05 * wander(t, sd + 2, 2.3) + 0.30 * wash, 0.06 * wander(t, sd + 4, 1.9) - 0.35 * rub]); C = add(st.C, d, k * MM); const tilt = -0.11 * rub + 0.10 * wash + 0.05 * ready + 0.012 * wander(t, sd + 5, 1.3), roll = 0.02 * wander(t, sd + 6, 0.9); A = turned(st.A, tilt, roll); }
    if (fl) { if (st) { C = mix3(add(C, [A[3], A[4], A[5]], 0.0052 * k * ramp(0, 0.03, up)), fl.C, go); A = slerp(A, fl.A, go); } else { C = fl.C; A = fl.A; } }
    const w = (i, r) => wander(t, sd * 3.7 + i, r);
    // ---- legs: on their spots, in the air, or busy
    const legs = [0, 1, 2, 3, 4, 5].map(i => {
      const s = i & 1 ? 1 : -1, pair = i >> 1; let at, n; const hang = HANG.fly[pair], lag = fl ? fl.push * 0.7 : 0, free = [(hang[0] + 0.12 * w(20 + i, 5)) * s * k, (hang[1] + 0.12 * w(30 + i, 6)) * k, (hang[2] + lag + 0.15 * w(40 + i, 5)) * k];
      if (st) { const f = st.feet[i]; at = into(A, sub(f.p, C)).map(x => x / MM); n = into(A, f.n); } else { at = free; n = [0, 1, 0]; }
      if (st && air > 0) { at = mix3(at, free, air); n = norm(mix3(n, [0, 1, 0.001], air)); }
      if (pair === 0 && wash > 0) { const f = T / 0.125 + (i ? 0.12 : 0), g = f - floor(f), low = g < 0.62 ? ease(g / 0.62) : 1 - ease((g - 0.62) / 0.38), busy = [(0.95 + 0.25 * low) * s * k, mix(-0.55, -2.35, 1 - low) * k, mix(-4.35, -3.35, 1 - low) * k]; at = mix3(at, busy, wash); n = norm(mix3(n, [0, 0.4, 1], wash)); } // draws the feeler through the notch of its front leg
      if (pair === 2 && rub > 0) { const f = sin(TAU * T * 8.4 + (i & 1) * PI), busy = [(0.42 + 0.10 * cos(TAU * T * 8.4)) * s * k, (-3.35 + 0.42 * f) * k, (7.25 + 0.75 * f) * k]; at = mix3(at, busy, rub); n = norm(mix3(n, [s * 0.5, 0.9, 0.1], rub)); } // rubs one heel down the other, load past load
      return { at, n };
    });
    const thirst = drink * (0.5 + 0.5 * sin(TAU * t * 2.6)), sniff = 1 - 0.6 * air, feelers = [0, 1].map(s => { const pull = wash; return [mix(0.22 * w(50 + s, 2.6 * sniff + 1) - 0.18 * drink, -0.95, pull * 0.85) + 0.12 * air, 0.20 * w(54 + s, 2.1) * sniff + 0.05, 0.16 * w(58 + s, 3.1) * sniff + 0.30 * air]; });
    const pant = sin(TAU * (t * 2.7 + 0.15 * w(61, 0.8))) * (1 - air) + air * 0.4 * sin(TAU * t * 5.1), nose = fl ? fl.nose : 0, head = [mix(0.10 + 0.07 * w(62, 0.9) + 0.22 * wash + 0.34 * drink + 0.06 * thirst - 0.12 * ready, nose * 0.82, go) + 0.03 * w(63, 1.7), 0.10 * w(64, 0.7) * (1 - 0.7 * air), fl ? fl.lean * 0.80 * go : 0.05 * w(65, 0.6)];
    const belly = [mix(0.10 - 0.24 * rub + 0.05 * walks * sin(t * 11), 0.20 + 0.10 * nose - (fl?.push ?? 0) * 0.12, go) + 0.012 * w(66, 1.1), mix(0.045 - 0.015 * rub, 0.055, go) + 0.006 * pant, 0.03 * w(67, 0.8)];
    const pose = { ...CALM, head, belly, breath: pant, feelers, jaw: 0.15 * thirst, tongue: [ramp(0, 0.6, drink), drink * (0.55 + 0.45 * thirst)], legs, wings: this.wings(t, fl ? 0.4 * fl.push : 0) };
    return { C, A, M: bones(this.kind, pose), wings: pose.wings, load: this.load, on: st, air: go };
  }
  leave() { if (this.seat) this.blooms.press(this, null); }
}
// The axes of a body, tipped nose down by a and rolled by r about itself
function turned(A, a, r) { const c = cos(a), s = sin(a), X = [A[0], A[1], A[2]], Y = [A[3], A[4], A[5]], Z = [A[6], A[7], A[8]], Y1 = add(Y.map(x => x * c), Z, -s), Z1 = add(Z.map(x => x * c), Y, s), k = cos(r), q = sin(r); return [...add(X.map(x => x * k), Y1, q), ...add(Y1.map(x => x * k), X, -q), ...Z1]; }
