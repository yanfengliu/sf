// Birds on foot: how a pigeon spends its time on a square, and how a flock of them goes up when somebody comes too near, circles once and comes down again a little further on. Plain arithmetic, no three.js.
//   const walk = new Stroll({ seed, home: [x, z], r, ground: (x, z) => y });  a.set(walk.at(t))      what it does at the moment t, the same whenever it is asked
//   walk.land(t, home, ahead, fly)                                                                   it came down there at the moment t, `fly` says how it sits; with its next walk it goes on from there, round the new home
//   const go = burst(birds, t, { from, homes, at, high, seed });                                    birds: [{ now: t => state, seed }]; go[i] = { start, end, home, ahead, fly: t => state, way }: how each of them gets from where it is to one of the `homes`
import { KINDS, kindOf } from './kinds.js';
import { LAST, LIFT, chance } from './moves.js';
import { pilot, track } from './pilot.js';

const { sin, cos, hypot, floor, round, sqrt, min, max, atan2, PI } = Math, UP = [0, 1, 0], N = 14, round_ = a => a - 2 * PI * round(a / (2 * PI)), smooth = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const FEET = 0.31 /* at this moment of its stride one foot stands under the body and the other passes it: here a walk begins and ends without a foot that slides */;

export class Stroll {
  constructor({ seed = 1, kind = 'pigeon', home, r = 0.36, ground = () => 0, size = 1 }) { const K = KINDS[kindOf(kind)], c = i => chance(seed, 701, i); Object.assign(this, { seed, home, r, ground, stride: K.stride * 0.001 * size, slot: 6 + 3.2 * c(1), late: c(2), looks: c(4) * 50 /* where in its looking about it is when the clock stands at 0 */, pace: 0.92 + 0.22 * c(3), spin: 6 * c(5), legs: new Map(), stay: null }); }
  // Where it is after its k-th walk
  point(k) { const { seed, r, home } = this, a = k * 2.4 + this.spin + (chance(seed, k, 702) - 0.5) /* never close to the last one */, q = r * (0.55 + 0.45 * chance(seed, k, 703)); return this.stay && k <= this.first ? [this.stay.at[0], this.stay.at[2]] : [home[0] + cos(a) * q, home[1] + sin(a) * q]; }
  way(k) { if (this.stay && k <= this.first) return [this.stay.ahead[0], this.stay.ahead[2]]; const a = this.point(k - 1), b = this.point(k + 1), l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }
  index(t) { return floor(t / this.slot + this.late); }
  // The k-th walk: a bend from one place to the next, measured in N pieces. It turns towards its goal first and at the end to where it will go on
  // from there: `turn` holds the angle at its start and the two turns
  leg(k) {
    let g = this.legs.get(k); if (g) return g; const a = this.point(k - 1), b = this.point(k), u = this.way(k - 1), v = this.way(k), d = hypot(b[0] - a[0], b[1] - a[1]), P = [], S = [0]; g = { a, b, u, v, P, S, start: (k - this.late) * this.slot }; const h = atan2(u[1], u[0]), c = atan2(b[1] - a[1], b[0] - a[0]); g.turn = [h, round_(c - h), round_(atan2(v[1], v[0]) - c)];
    const m = d * 0.6; for (let i = 0; i <= N; i++) { const s = i / N, q = s * s, w = q * s, h0 = 2 * w - 3 * q + 1, h1 = w - 2 * q + s, h2 = 3 * q - 2 * w, h3 = w - q; P.push([a[0] * h0 + u[0] * m * h1 + b[0] * h2 + v[0] * m * h3, a[1] * h0 + u[1] * m * h1 + b[1] * h2 + v[1] * m * h3]); if (i) S.push(S[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); }
    g.long = S[N]; g.steps = max(1, round(2 * g.long / this.stride)) / 2; g.time = g.steps * LAST.walk / this.pace + 0.35; g.loops = max(1, round((this.slot - g.time) / LAST.peck)); if (this.legs.size > 3) this.legs.delete(this.legs.keys().next().value); this.legs.set(k, g); return g;
  }
  at(t) {
    const k = this.index(t); if (this.stay && k <= this.first) return this.stay.sit(t); const g = this.leg(k), u = t - g.start, { seed } = this, look = t / LAST.sit + this.looks, W = g.time;
    let x = g.b[0], z = g.b[1], h = g.v, s = { move: 'sit', beat: look }; if (u < W) {
      const e = min(0.4, 0.35 / W), V = 1 / (1 - e), q = u / W, E = q < e ? V * q * q / (2 * e) : q > 1 - e ? 1 - V * (1 - q) ** 2 / (2 * e) : V * (q - e / 2), l = E * g.long; let i = 1; while (i < N && g.S[i] < l) i++; const f = (l - g.S[i - 1]) / (g.S[i] - g.S[i - 1] || 1), p = g.P[i - 1], n = g.P[i], w = g.turn[0] + g.turn[1] * smooth(0, 0.42, q) + g.turn[2] * smooth(0.55, 1, q);
      x = p[0] + (n[0] - p[0]) * f; z = p[1] + (n[1] - p[1]) * f; h = [cos(w), sin(w)]; s = { move: 'walk', beat: FEET + E * g.steps, ...(u < 0.22 ? { from: 'sit', was: look, blend: 1 - u / 0.22 } : null) };
    } else { // picking, or looking about for a while
      const L = (this.slot - W) / g.loops, j = min(g.loops - 1, floor((u - W) / L)), v = (u - W) / L - j, act = j => chance(seed, k * 7 + j, 704) < 0.70 ? { move: 'peck', beat: (k * 7 + j) % 4096 + min(v, 0.99999) } : { move: 'sit', beat: look }; s = act(j); const y = v * L / 0.25; if (y < 1) { const o = j ? act(j - 1) : { move: 'walk', beat: FEET + g.steps }; if (o.move === 'peck') o.beat = (k * 7 + j - 1) % 4096 + 0.99999; if (o.move !== s.move) Object.assign(s, { from: o.move, was: o.beat, blend: 1 - y }); }
    }
    return { at: [x, this.ground(x, z), z], ahead: [h[0], 0, h[1]], up: UP, perch: 0, along: [h[1], 0, -h[0]], t, seed, ...s };
  }
  land(t, home, ahead, fly) { this.legs.clear(); this.stay = { t, at: home, ahead, sit: fly }; this.first = this.index(t + 1.2); const r = this.r * 0.7; this.home = [home[0] + ahead[0] * r, home[2] + ahead[2] * r]; this.spin = atan2(ahead[2], ahead[0]) + 0.4 - (this.first + 1) * 2.4; /* a few steps straight on, then round as before */ this.looks = fly(t + 1).beat - (t + 1) / LAST.sit; }
}

// Places in rows from west to east and in each row from north to south: who keeps his rank from one arrangement to the next crosses nobody's way. → the numbers of the places in that order
const ranks = L => { const n = L.length, x = L.map((_, i) => i).sort((a, b) => L[a][0] - L[b][0]), w = Math.ceil(n / 3), o = []; for (let i = 0; i < n; i += w) o.push(...x.slice(i, i + w).sort((a, b) => L[a][2] - L[b][2])); return o; };
// Everybody up. birds: [{ now: t => state, seed }]; homes: as many places [x, y, z] to come down to; from: whom they flee, [x, z], or null; at: the middle of their round, high: how far above it; → one flight each
export function burst(birds, t, { from = null, homes, at, high = 14, wide = 17, seed = 1, kind = 'pigeon' }) {
  const n = birds.length, R = c => chance(seed, floor(t * 8), 720 + c), FAST = 12.5, STEP = 0.62, mid = [0, 0], goal = [0, 0]; for (const b of birds) { const p = b.now(t).at; b.p = p; mid[0] += p[0] / n; mid[1] += p[2] / n; } for (const h of homes) { goal[0] += h[0] / n; goal[1] += h[2] / n; }
  const off = from ?? [mid[0] + cos(R(1) * 6.28) * 3, mid[1] + sin(R(1) * 6.28) * 3], out = atan2(mid[1] - off[1], mid[0] - off[0]), t1 = t + 2.1;
  // The round all of them fly, each at its own place among the others: once about the square, then lower and slower until it ends where they come down
  const DOWN = 4, a0 = atan2(mid[1] + sin(out) * 10 - at[2], mid[0] + cos(out) * 10 - at[0]), a1 = atan2(goal[1] - at[2], goal[0] - at[0]), near = hypot(goal[0] - at[0], goal[1] - at[2]), way_ = (mid[0] + cos(out) * 10 - at[0]) * sin(out) - (mid[1] + sin(out) * 10 - at[2]) * cos(out) < 0 ? -1 : 1 /* round the way they are flying already */, arc = ((a1 - a0) * way_ % (2 * PI) + 2 * PI) % (2 * PI) + (((a1 - a0) * way_ % (2 * PI) + 2 * PI) % (2 * PI) < 4.2 ? 2 * PI : 0), many = round(arc / STEP), step = way_ * arc / many;
  const circle = j => { const a = a0 + step * j, up = min(1, (j + 1) / 3), d = max(0, (j - many + DOWN) / DOWN), q = d * d * (3 - 2 * d), r = wide + (near - wide) * q; return [at[0] + cos(a) * r, at[1] + high * (0.62 + 0.38 * up) * (1 - 0.88 * q), at[2] + sin(a) * r, d]; };
  const T = [t1]; for (let j = 1; j <= many; j++) { const p = circle(j - 1), q = circle(j); T.push(T[j - 1] + hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / (FAST - 6 * (p[3] + q[3]) / 2)); }
  const off_ = birds.map((_, i) => { const c = j => chance(seed + i * 13, floor(t * 8), 730 + j); return [(i % 3 - 1) * 2.4 + 0.9 * (c(2) - 0.5), (floor(i / 3) % 2 - 0.5) * 2.2 + 0.7 * (c(3) - 0.5), (floor(i / 6) - (n - 1) / 12) * 2.8 + 0.9 * (c(4) - 0.5)]; }), A = ranks(birds.map(({ p }) => { const l = hypot(p[0] - off[0], p[2] - off[1]) || 1; return [p[0] + (p[0] - off[0]) / l * 5, 0, p[2] + (p[2] - off[1]) / l * 5]; }) /* as they lie once they have scattered */), O = ranks(off_), Z = ranks(homes), slot = []; A.forEach((i, k) => { slot[i] = k; });
  return birds.map((b, i) => {
    const c = j => chance(seed + i * 13, floor(t * 8), 730 + j), late = from ? hypot(b.p[0] - off[0], b.p[2] - off[1]) / 14 + 0.10 * c(0) : 0.7 * c(0), start = t + late, s0 = b.now(start), up = start + LIFT * LAST.launch, p = s0.at, g = atan2(p[2] - off[1], p[0] - off[0]), h = atan2(s0.ahead[2], s0.ahead[0]), w = ((g - h) % (2 * PI) + 3 * PI) % (2 * PI) - PI, g0 = h + max(-1.7, min(1.7, w)) /* first more or less where it looks, then away */, o = off_[O[slot[i]]], H = homes[Z[slot[i]]];
    const P = [{ t: up, at: [p[0], p[1] + 0.14, p[2]] }, { t: up + 0.45, at: [p[0] + cos(g0) * 0.6, p[1] + 1.25, p[2] + sin(g0) * 0.6] }, { t: up + 1.05, at: [p[0] + cos(g0) * 0.8 + cos(g) * 2.4, p[1] + 3.6, p[2] + sin(g0) * 0.8 + sin(g) * 2.4] }]; let last = P[2]; const far = q => hypot(q[0] - last.at[0], q[1] - last.at[1], q[2] - last.at[2]), own = [H[0] - goal[0], H[1] - at[1], H[2] - goal[1]];
    for (let j = 0; j < many; j++) { const q = circle(j), k = q[3], a = [0, 1, 2].map(m => q[m] + o[m] + (own[m] - o[m]) * k); if (j < 4 && far(a) > (T[j] - last.t) * 11.5) continue; P.push(last = { t: T[j] + 0.5 * (c(5) - 0.5) * k, at: a }); }
    // The last metres
    const e0 = [H[0] - last.at[0], H[2] - last.at[2]], l = hypot(...e0) || 1, e = [e0[0] / l, e0[1] / l], put = (q, v) => P.push(last = { t: last.t + max(0.3, far(q) / v), at: q }); if (l > 4) put([H[0] - e[0] * 2.4, H[1] + 0.95, H[2] - e[1] * 2.4], 5.4); put([H[0], H[1] + 0.12, H[2]], 2.9); const end = last.t, ahead = [e[0], 0, e[1]], leave = { time: up, at: p, ahead: s0.ahead, along: s0.along, perch: 0 }, land = { time: end, at: H, ahead, along: [e[1], 0, -e[0]], perch: 0 };
    const way = track(P), fly = pilot(way, { seed: b.seed ?? seed + i, kind, leave, land });
    return { start, up, end, ahead, home: H, way: u => u < up ? p : u > end ? H : way(u), fly: u => { const s = fly(u), k = 1 - (u - start) / 0.16; if (k > 0 && s.move === 'launch') { s.from = s0.move; s.was = s0.beat; s.blend = k; } return s; } };
  });
}
