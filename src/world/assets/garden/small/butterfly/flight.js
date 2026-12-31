// Now and then a butterfly over the beds: where it is and how it holds its wings at any second of the city's clock. As in ../swarm.js only the place and the second count. Pure numbers, no three.js.
//   const f = new Flight(swarm)        after the swarm knows its plants: it uses the same flowers
//   f.at(t, eye, sure), f.ahead(ms)    as in ../swarm.js: [{ lane, trip, d, fade }]
//   f.pose(trip, t)                    { C, A, air, W }: the middle of its chest, its axes, 0 sitting .. 1 flying; W: how far the fore and the hind wings are raised (radians), how far their tips lag behind, how far they are swept forward
// It beats its wings nine or ten times a second for a few beats, glides, tumbles sideways, and sits on a flower for some seconds, where it opens and closes them.
import { add, cross, norm, rng } from '../../math.js';
import { flat, frameOn, slerp } from '../bee/axes.js';
import { chance, hash, leg, along, ramp, sat } from '../swarm.js';

const { sin, cos, min, max, floor, sqrt, abs, hypot, PI, atan2, ceil } = Math, TAU = 2 * PI, mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const VIEW = 38, HIGH = 0.0072, SIZE = 1.08; // metres it is seen from; metres from the flower to the middle of its chest; how much larger than ./shape.js it is
const CELL = 24, SLOT = [120, 80], FROM = 34, AXIS = [0.987, -0.160], SHUT = 86 * PI / 180, FEW = 8; // one piece of garden so many metres wide has one butterfly at most, if so many plants bloom in it
export const flies = ({ up, wind = 1, day = 172 }) => 0.20 * ramp(14, 32, up) * (1 - ramp(1.3, 2.2, wind)) * ramp(-0.25, 0.55, cos((day - 185) / 365 * TAU));
// A soft chance number that runs on with the time, -1 to 1
const drift = (seed, t) => { const i = floor(t), f = t - i, u = f * f * f * (f * (f * 6 - 15) + 10); return 2 * mix(chance(seed, i), chance(seed, i + 1), u) - 1; };

const heading = d => atan2(d[0], -d[2]);
// Which way it looks between two flowers: at every knot along the line from the one before to the one after, and from knot to knot the shorter way round
function ways(L) {
  const { T, P, a, b } = L, n = T.length - 1, H = P.map((_, i) => heading(add(P[min(n, i + 1)], P[max(0, i - 1)], -1))); if (a) H[0] = H[1] = heading(a.y); if (b) H[n] = H[n - 1] = heading(b.y); for (let i = 1; i <= n; i++) { let d = (H[i] - H[i - 1]) % TAU; d = d > PI ? d - TAU : d < -PI ? d + TAU : d; H[i] = H[i - 1] + d; } return H;
}

export class Flight {
  constructor(swarm) {
    this.swarm = swarm; const cells = new Map(); this.p = 0; this.todo = []; for (const p of swarm.plants) { if (p.name === 'stars') continue; const k = floor(p.at[0] / CELL) + ',' + floor(p.at[2] / CELL); let L = cells.get(k); if (!L) cells.set(k, L = []); L.push(p); }
    this.lanes = [...cells].filter(([, L]) => L.length >= FEW).map(([k, L]) => { const [x, z] = k.split(',').map(Number), seed = hash(x, z, 77), slot = SLOT[0] + SLOT[1] * chance(seed, 1), at = L.reduce((s, p) => add(s, p.at, 1 / L.length), [0, 0, 0]); return { plants: L, at, seed, slot, from: slot * chance(seed, 2), trips: new Map() }; });
  }
  light(o) { this.p = flies({ up: o.up, wind: o.wind?.z ?? 1, day: o.day }); if (this.key !== this.swarm.key) { this.key = this.swarm.key; for (const l of this.lanes) l.trips.clear(); this.job = null; } return this; }

  // One visit: from far down or up the street over the beds, to three to six flowers, and away
  *making(l, n) {
    const r = rng(hash(l.seed, n, 5)), S = this.swarm, need = r(), begin = l.from + n * l.slot + 5 * r(), last = begin + l.slot - 22, T = { lane: l, n, need, kind: 'swallowtail', begin, stops: [], legs: [], seed: hash(l.seed, n, 6), beat: TAU * (8.8 + 1.4 * r()), many: 3 + floor(4 * r()) };
    const place = at => { let best = null, least = 1e9; for (let i = 0; i < 5; i++) { const p = l.plants[floor(r() * l.plants.length)], d = far(p.at, at) * (0.5 + r()); if (d < least && d > 0.4) { least = d; best = p; } } return best ?? l.plants[0]; };
    const sit = (p, from, old) => { const B = S.bloom(p); let b = null, s = null, most = -9; for (let i = 0; i < 6; i++) { const c = B[floor(r() * B.length)], q = c.seat(r), k = q.n[1] + 0.5 * c.up[1] + 0.8 * (c.mid[1] - p.at[1]) + 0.3 * r(); if (k > most) { most = k; b = c; s = q; } } const n = norm(add(s.n, [0, 1, 0], 0.8)), a = heading(add(s.p, old, -1)) + 1.7 * (r() - 0.5); return { b, p: s.p, n, y: flat([sin(a), 0.1, -cos(a)], n), from, until: from + 5 + 10 * r(), slow: 0.22 + 0.22 * r(), ph: r() * TAU, open: r(), high: HIGH }; };
    const k = r() < 0.5 ? 1 : -1, away = (h, far, turn) => { const a = (r() - 0.5) * 0.8 + turn; return [l.at[0] + far * k * (AXIS[0] * cos(a) - AXIS[1] * sin(a)), l.at[1] + h, l.at[2] + far * k * (AXIS[0] * sin(a) + AXIS[1] * cos(a))]; };
    const A = away(5 + 3 * r(), FROM, 0), Z = away(6 + 4 * r(), FROM + 4, r() < 0.5 ? 0 : PI), p0 = place(add(l.at, [0, 1, 0])); if (!p0.bloom) { S.bloom(p0); yield; } let s = sit(p0, begin + 11 + 3 * r(), A); T.stops.push(s); T.legs.push(this.way(A, null, s, begin, s.from, r)); yield;
    while (T.stops.length < T.many) { const p = place(s.p); if (!p.bloom) { S.bloom(p); yield; } const d = far(p.at, s.p), z = sit(p, s.until + 1.7 + 1.1 * sqrt(d) + 0.45 * d + 2.5 * r(), s.p); if (z.until > last) break; T.legs.push(this.way(null, s, z, s.until, z.from, r)); T.stops.push(s = z); yield; }
    T.legs.push(this.way(Z, s, null, s.until, s.until + 12, r)); T.end = s.until + 12; return T;
  }
  chest(s) { return add(s.p, s.n, s.high); }
  // Knots about half a second apart, each thrown off the straight line by a hand's breadth or two
  way(open, a, b, t0, t1, r) {
    const A = a ? this.chest(a) : open, B = b ? this.chest(b) : open, n = max(3, ceil((t1 - t0) / 0.55)), d = far(A, B), T = [t0], P = [A], side = norm([B[2] - A[2], 0, A[0] - B[0]]); if (a) { T.push(t0 + 0.28); P.push(add(add(A, a.n, 0.05), a.y, -0.02)); } const u0 = T[T.length - 1], u1 = b ? t1 - 0.5 : t1, p0 = P[P.length - 1], p1 = b ? add(add(B, b.n, 0.07), b.y, -0.03) : B;
    for (let i = 1; i < n; i++) { const f = i / n, e = min(1, (a ? 3.2 * f : 1), (b ? 3.2 * (1 - f) : 1)), q = mix3(p0, p1, f), w = (0.22 + 0.05 * min(d, 8)) * e; T.push(mix(u0, u1, f)); P.push([q[0] + side[0] * w * (2 * r() - 1) + w * 0.6 * (r() - 0.5), q[1] + (a && b ? (0.32 + 0.10 * min(d, 8)) * sin(PI * f) : a ? 0 : b ? 0.6 * sin(PI * f) : 0) + 0.30 * e * (r() - 0.45), q[2] + side[2] * w * (2 * r() - 1) + w * 0.6 * (r() - 0.5)]); }
    T.push(u1); P.push(p1); if (b) { T.push(t1); P.push(B); } return leg(T, P, r, { a, b });
  }

  sway(s, t) { return this.swarm.sway(s.b, t); }
  where(T, t) { const S = T.stops; let i = 0; while (i < S.length && t > S[i].until) i++; return S[i] && t >= S[i].from ? { s: S[i], i } : { L: T.legs[i], i }; }
  // The way without the beat of the wings
  path(T, t) {
    const { s, L } = this.where(T, t); if (s) return add(this.chest(s), this.sway(s, t)); const p = along(L, t, 0.4), k = ramp(L.T[0], L.T[L.T.length - 1], t), w = L.a && k < 1 ? this.sway(L.a, t) : null, z = L.b && k > 0 ? this.sway(L.b, t) : null; for (let j = 0; j < 3; j++) p[j] += (w ? w[j] * (1 - k) : 0) + (z ? z[j] * k : 0); return p;
  }
  // How hard it beats its wings (0 gliding .. 1), and the angle of the wings that follows
  force(T, L, t) { const u = t - L.T[0], v = L.T[L.T.length - 1] - t; return max(ramp(-0.42, 0.02, drift(T.seed, t * 1.7)), L.a ? 1 - ramp(0.5, 1.1, u) : 0, L.b ? 1 - ramp(0.3, 0.9, v) : 0); }
  flap(T, L, t) { const p = T.beat * t + T.seed % 7, f = this.force(T, L, t); return mix(0.17 + 0.05 * drift(T.seed + 3, t * 0.8), 0.26 + 1.02 * cos(p + 0.28 * sin(p)), f); }
  fold(s, t) { const u = t - s.from, q = 0.5 + 0.5 * sin(TAU * s.slow * u + s.ph), o = ramp(0.25, 0.75, q + 0.35 * drift(floor(s.ph * 1e6), t * 0.5) + 0.3 * (s.open - 0.4)); return mix(SHUT, 0.10, o); }
  wings(T, t) { const { s, L } = this.where(T, t); if (s) { const k = ramp(0, 0.22, t - s.from), z = ramp(0, 0.12, s.until - t), a = this.fold(s, t); return mix(1.25, mix(1.25, a, z), k); } let a = this.flap(T, L, t); if (L.a) a = mix(1.25, a, ramp(0, 0.10, t - L.T[0])); if (L.b) a = mix(a, 1.25, ramp(-0.10, 0, t - L.T[L.T.length - 1])); return a; }
  pose(T, t) {
    const { s, L, i } = this.where(T, t), h = 0.004, a = this.wings(T, t), rate = (this.wings(T, t + h) - this.wings(T, t - h)) / (2 * h), late = this.wings(T, t - 0.007), W = [min(SHUT, a), min(SHUT, late * 0.94 - 0.02), max(-0.45, min(0.45, -0.0055 * rate)), s ? -0.20 * ramp(0.6, 1.4, a) : 0.10 - 0.13 * a], C = this.path(T, t);
    if (s) return { C, A: frameOn(s.n, s.y), air: 0, W, stop: i };
    const H = 0.10, t0 = L.T[0], t1 = L.T[L.T.length - 1], P = u => this.path(T, max(T.legs[0].T[0], min(T.end, u))), p0 = P(t - H), p1 = P(t + H), v = p1.map((x, k) => (x - p0[k]) / 2 / H), acc = p0.map((x, k) => (x + p1[k] - 2 * C[k]) / H / H), f = this.force(T, L, t), beat = T.beat * t + T.seed % 7, slow = Math.exp(-((hypot(v[0], v[2]) / 0.5) ** 2)), G = L.h ??= ways(L); let j = 0; while (j < L.T.length - 2 && t > L.T[j + 1]) j++; const g = mix(G[j], G[j + 1], ramp(L.T[j], L.T[j + 1], t)), way = [sin(g), 0, -cos(g)];
    // each beat lifts it by some millimetres and rocks its body, heavy wings on a light body
    const e = (L.a ? ramp(0, 0.35, t - t0) : 1) * (L.b ? ramp(0, 0.35, t1 - t) : 1); C[1] += -0.0065 * f * e * sin(beat + 0.4); const right = [-way[2], 0, way[0]], lean = max(-0.9, min(0.9, atan2(acc[0] * right[0] + acc[2] * right[2], 9.81) * 0.8 + 0.16 * drift(T.seed + 9, t * 2.3))), nose = 0.20 + 0.25 * slow + 0.35 * atan2(v[1], 1.2 + hypot(v[0], v[2])) + 0.17 * f * e * cos(beat + 1.0);
    const fw = norm([way[0] * cos(nose), sin(nose), way[2] * cos(nose)]), Y0 = cross(right, fw), c = cos(lean), q = sin(lean), X = add(right.map(x => x * c), Y0, -q), Y = add(Y0.map(x => x * c), right, q); let A = [...X, ...Y, ...fw.map(x => -x)]; if (L.a && t < t0 + 0.2) A = slerp(frameOn(L.a.n, L.a.y), A, ramp(0, 0.2, t - t0)); if (L.b && t > t1 - 0.25) A = slerp(A, frameOn(L.b.n, L.b.y), ramp(-0.25, 0, t - t1));
    return { C, A, air: min(L.a ? ramp(0, 0.18, t - t0) : 1, L.b ? ramp(0.02, 0.30, t1 - t) : 1), W, stop: i };
  }

  trip(l, n, sure) { const T = l.trips.get(n); if (T || !sure) return T; const job = this.making(l, n); let q; while (!(q = job.next()).done); return this.keep(l, n, q.value); }
  keep(l, n, T) { for (const k of l.trips.keys()) if (abs(k - n) > 1) l.trips.delete(k); l.trips.set(n, T); return T; }
  at(t, eye, sure = false) {
    const out = [], todo = this.todo; todo.length = 0; if (this.p <= 0) return out;
    for (const l of this.lanes) {
      const q = hypot(l.at[0] - eye[0], l.at[2] - eye[2]); if (q > VIEW + 30 || abs(l.at[1] - eye[1]) > 40) continue; const n = floor((t - l.from) / l.slot), T = this.trip(l, n, sure); if (!T) { todo.push([q, l, n]); continue; } if (!sure && !l.trips.has(n + 1) && t > T.end - 8) todo.push([q + 100, l, n + 1]); if (T.need >= this.p || t <= T.begin || t >= T.end) continue;
      const C = this.path(T, t), d = far(C, eye); if (d < VIEW) out.push({ lane: l, trip: T, kind: T.kind, d, C, fade: (1 - ramp(0.8 * VIEW, VIEW, d)) * sat((this.p - T.need) / 0.05) * sat(t - T.begin) * sat(T.end - t) });
    } return out.sort((a, b) => a.d - b.d).filter(b => b.fade > 0);
  }
  ahead(ms) { const t0 = performance.now(); do { let J = this.job; if (!J) { const q = this.todo.find(x => !x[1].trips.has(x[2])); if (!q) return; J = this.job = { l: q[1], n: q[2], turn: this.key, run: this.making(q[1], q[2]) }; } const { done, value } = J.run.next(); if (done) { this.job = null; if (J.turn === this.key) this.keep(J.l, J.n, value); } } while (performance.now() - t0 < ms); }
}
