// Which bee is where at any second of the city's clock: the rule for everybody who walks past flowers. Only the place and the second count, so everybody who stands there sees the same bees. Pure numbers, no three.js; ./town.js wakes it, ./bee/specks.js draws it.
//   const s = new Swarm({ shoots, seats })     shoots(variant): the shoots of a hydrangea with their heads (../hydrangea.js, skeleton); seats: good places on the three heads (./seats.js)
//   s.plant(plants)                            [{ name, m, variant, flowers }], what blooms: see BLOOMS in ../store.js
//   s.light({ up, wind, day, sun })            how many fly: height of the sun in degrees, strength of the wind, day of the year; sun: the direction it shines from
//   s.at(t, eye, sure)                         the bees to be seen from there, nearest first: [{ lane, trip, kind, load, d, fade }]; sure: work out at once what is missing, else a little in every picture
//   s.pose(trip, t)                            { C, A, air }: the middle of its chest, its axes, 0 sitting .. 1 flying
// A plant in bloom keeps one bee busy, or none, or two. Such a lane is cut into slots of a minute and a half; in a slot one bee may come out of the height, go from flower to flower within three metres of its plant, and leave again.
import { add, apply, cross, dot, len, norm, rng } from '../math.js';
import { Head } from './petal.js';
import { ROW } from './seats.js';
import { windAt } from './air.js';
import { HIGH, flat, frameOn, hold, slerp } from './bee/axes.js';

const { sin, cos, min, max, floor, sqrt, abs, round, hypot, PI } = Math, TAU = 2 * PI, lerp = (a, b, t) => a + (b - a) * t, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const sat = x => max(0, min(1, x)), ease = x => { const t = sat(x); return t * t * (3 - 2 * t); }, ramp = (a, b, x) => ease((x - a) / (b - a));
export const hash = (...n) => { let h = 0x9747b28c; for (const x of n) { h = Math.imul(h ^ (x | 0), 0x5bd1e995); h ^= h >>> 15; } h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 1; }, chance = (...n) => hash(...n) / 2147483648;

export const LIMIT = 12, REACH = 14, ROAM = 3, CROWD = 7.5; // so many bees at most round one pair of eyes; metres they are seen from; metres a bee goes from its plant; and in no circle of this radius do more than LIMIT lanes begin
const IN = 5.7, OUT = 5.0, PACE = 0.017, AXIS = [0.987, -0.160]; // seconds for coming and leaving; metres a second on foot; the way the streets of the northern city run: bees come along them, not through houses
// lanes: how many bees a plant keeps busy; stay: seconds on one flower; on: chance that the next flower stands on the same plant
const SORTS = {
  hydrangea: { lanes: p => 0.04 * p.blossoms, stay: [4.5, 12], on: 0.72 }, lavender: { lanes: () => 1.1, stay: [1.6, 4.2], on: 0.90 }, agapanthus: { lanes: p => 0.18 * p.blossoms, stay: [3, 8], on: 0.75 }, rose: { lanes: () => 0.4, stay: [4, 9], on: 0.7 }, stars: { lanes: () => 0.14, stay: [2, 5], on: 0.6 },
};
export const BLOOMS = Object.keys(SORTS);
// How many of the lanes are busy, 0 to 1: bees fly when the sun has warmed the flowers, fewer in the dark half of the year, none in a strong wind
export const busy = ({ up, wind = 1, day = 172 }) => ramp(8, 22, up) * (1 - ramp(1.5, 2.6, wind)) * (0.30 + 0.70 * ramp(-0.55, 0.65, cos((day - 172) / 365 * TAU)));

// ---- A way through the air: knots with a second each, between them curves of the fifth degree that start and end unpushed, so speed and lean never jump. It keeps still at a seat.
export function leg(T, P, r, { a = null, b = null }) {
  const n = T.length, D = []; for (let i = 0; i + 1 < n; i++) D.push(P[i + 1].map((x, k) => (x - P[i][k]) / (T[i + 1] - T[i])));
  const V = P.map((_, i) => { if (i === 0) return a ? [0, 0, 0] : D[0]; if (i === n - 1) return b ? [0, 0, 0] : D[n - 2]; const h0 = T[i] - T[i - 1], h1 = T[i + 1] - T[i], v = D[i - 1].map((x, k) => (x * h1 + D[i][k] * h0) / (h0 + h1)), most = 1.6 * min(len(D[i - 1]), len(D[i])), l = len(v); return l > most ? v.map(x => x * most / l) : v; });
  return { T, P, V, a, b, S: Array.from({ length: 6 }, () => [0.7 + 0.8 * r(), TAU * r(), 2.4 + 2.2 * r(), TAU * r()]) };
}
export function along(L, t, much = 1) {
  const { T, P, V } = L; let i = 0; while (i < T.length - 2 && t > T[i + 1]) i++; const h = T[i + 1] - T[i], s = sat((t - T[i]) / h), s3 = s * s * s, p = P[i], q = P[i + 1], v = V[i], w = V[i + 1], o = [0, 0, 0];
  for (let k = 0; k < 3; k++) { const d = q[k] - p[k] - v[k] * h, e = (w[k] - v[k]) * h; o[k] = p[k] + v[k] * h * s + s3 * (10 * d - 4 * e + s * (-15 * d + 7 * e + s * (6 * d - 3 * e))); }
  // it never flies quite straight: it wavers by a hand's breadth on the way and by a few millimetres before a flower
  const u0 = t - T[0], u1 = T[T.length - 1] - t, k = much * (L.a ? ease(u0 / 0.3) : 1) * (L.b ? ease(u1 / 0.25) : 1), wide = 0.003 + 0.035 * ramp(0.8, 2.6, L.a && L.b ? 0 : L.a ? u0 : u1); for (let i = 0; i < 3; i++) { const [f, x, g, y] = L.S[i]; o[i] += k * (wide * sin(TAU * f * t + x) + 0.0022 * sin(TAU * g * t + y)) * (i === 1 ? 0.7 : 1); } return o;
}

const heading = d => Math.atan2(d[0], -d[2]), around = (a, b) => { const d = (b - a) % TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d; };

export class Swarm {
  constructor({ shoots, seats }) { this.shoots = shoots; this.seats = seats; this.plants = []; this.lanes = []; this.p = 1; this.sun = [0, 1, 0]; this.wind = { x: 0.86, y: 0.5, z: 1 }; this.todo = []; }
  // ---- What stands there, and which plants keep a bee
  plant(list) { for (const _ of this.planting(list)); return this; }
  // The same in small steps, for a page that has to draw pictures meanwhile
  *planting(list) {
    const heads = {}, plants = [], all = [], many = o => o.name === 'hydrangea' ? heads[o.variant] ??= this.shoots(o.variant).filter(s => s.head).length : o.flowers?.length ?? 0;
    for (const [i, o] of list.entries()) {
      if (i % 60 === 59) yield; const m = o.m, blossoms = many(o); if (!blossoms || !SORTS[o.name]) continue; const p = { ...o, blossoms, at: [m[12], m[13], m[14]], M: [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10], m[12], m[13], m[14]] }; plants.push(p);
      const sd = hash(round(p.at[0] * 100), round(p.at[1] * 100), round(p.at[2] * 100)), n = floor(SORTS[p.name].lanes(p) + chance(sd, 1)); for (let k = 0; k < n; k++) { const seed = hash(sd, k + 2), slot = 78 + 24 * chance(seed, 3); all.push({ plant: p, at: p.at, seed, rank: chance(seed, 4), slot, from: slot * chance(seed, 5), trips: new Map() }); }
    }
    // Where plants stand close together some lanes stay empty: one is left out if twelve before it already lie in a circle with it. All of them count, the empty ones too, so what is planted further away changes nothing here.
    yield; all.sort((a, b) => a.rank - b.rank || a.seed - b.seed); const count = new Map(), C = 2, k = Math.ceil(CROWD / C), lanes = [];
    for (const [i, l] of all.entries()) { if (i % 16 === 15) yield; const x0 = round(l.at[0] / C), z0 = round(l.at[2] / C), here = []; let most = 0; for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) { if (hypot((x0 + i) * C - l.at[0], (z0 + j) * C - l.at[2]) > CROWD) continue; const key = (x0 + i + 8192) * 16384 + z0 + j + 8192; here.push(key); most = max(most, count.get(key) ?? 0); } for (const key of here) count.set(key, (count.get(key) ?? 0) + 1); if (most < LIMIT) lanes.push(l); }
    this.plants = plants; this.lanes = lanes; this.todo.length = 0;
  }
  light({ up, wind, day, sun }) { this.p = busy({ up, wind: wind?.z ?? 1, day }); if (wind) this.wind = wind; if (sun) { const a = round(Math.atan2(sun[2], sun[0]) / (PI / 6)) * PI / 6, key = round(a * 100); if (key !== this.key) { this.key = key; this.sun = norm([cos(a), 0.45, sin(a)]); for (const l of this.lanes) l.trips.clear(); } } return this; }

  // ---- The flowers of a plant in the metres of the city: where they are, how the wind moves them, and where one can sit on them
  bloom(p) {
    if (p.bloom) return p.bloom; const M = p.M, root = p.at, byte = x => round(x * 255) / 255, way = d => norm([M[0] * d[0] + M[3] * d[1] + M[6] * d[2], M[1] * d[0] + M[4] * d[1] + M[7] * d[2], M[2] * d[0] + M[5] * d[1] + M[8] * d[2]]);
    if (p.name === 'hydrangea') return p.bloom = this.shoots(p.variant).flatMap((s, j) => { if (!s.head) return []; const h = new Head(p, s, j), T = this.seats[h.c]; return [{ plant: p, head: h, mid: h.mid, up: h.up, root, weight: h.weight, phase: h.phase, leaf: 0, seat: r => { let best = null, most = -9; for (let i = 0; i < 4; i++) { const q = floor(r() * T.length / ROW) * ROW, n = h.normal([T[q + 3], T[q + 4], T[q + 5]]), k = dot(n, this.sun) + 0.6 * dot(n, norm(add(h.mid, root, -1))) + 0.8 * n[1] + r(); if (k > most) { most = k; best = { q, n }; } } const { q, n } = best, v = i => [T[q + i], T[q + i + 1], T[q + i + 2]]; return { p: h.place(v(0)), n, y: norm(h.way(v(6))), low: h.place(v(9)), m: h.normal(v(12)) }; } }]; });
    // others: a spike stands along `up` (a bee clings to its side, head up), a ball or a cup is sat upon
    return p.bloom = p.flowers.map(f => { const mid = apply(M, f.p), up = way(f.n), b = { plant: p, mid, up, root, weight: byte(f.sway), phase: byte(f.phase), leaf: f.leaf ?? 0 }; const side = norm(cross(up, abs(up[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), back = cross(side, up), size = hypot(M[3], M[4], M[5]);
      b.seat = r => { const a = r() * TAU, d = side.map((x, i) => x * cos(a) + back[i] * sin(a)); if (f.spike) return { p: add(add(mid, up, -f.spike * size * r()), d, 0.004), n: d, y: up }; const e = (f.wide ?? 1.1) * sqrt(r()), n = norm(add(up.map(x => x * cos(e)), d, sin(e))), w = f.r * size; return { p: add(add(mid, up, (f.tall ?? f.r) * size * cos(e)), d, w * sin(e)), n, y: flat(add(d, [r() - 0.5, r() - 0.5, r() - 0.5], 2), n) }; }; return b; });
  }
  around(l) { return l.near ??= this.plants.filter(q => hypot(q.at[0] - l.at[0], q.at[2] - l.at[2]) < ROAM && abs(q.at[1] - l.at[1]) < 2.5).sort((a, b) => far(a.at, l.at) - far(b.at, l.at)); }

  // ---- One visit of one bee to the gardens: slot n of lane l
  *making(l, n) {
    const r = rng(hash(l.seed, n, 7)), need = r(), kind = r() < 0.2 ? 'bumble' : 'honey', load = r() < 0.65 ? 0.25 + 0.75 * r() : 0, high = HIGH[kind] / 1000, begin = l.from + n * l.slot + 4 * r(), last = l.from + (n + 1) * l.slot - OUT - 0.5, most = 2 + floor(r() * 9), T = { lane: l, n, need, kind, load, seed: hash(l.seed, n, 9), begin, stops: [], legs: [] };
    const near = this.around(l), seen = new Set(), sit = (b, from) => { const s = b.seat(r), S = SORTS[b.plant.name].stay, o = { b, ...s, from, until: from + lerp(S[0], S[1], r()) * (s.low ? 1 : 0.9), turn: r() < 0.5 ? 1 : -1, ph: r() * TAU, high }; if (s.low) { o.in = flat(add(s.low, s.p, -1), s.n); o.walk = far(s.low, s.p) / PACE; } seen.add(b); return o; };
    const pick = (q, at) => { const B = this.bloom(q); let best = null, least = 1e9; for (let i = 0; i < 6; i++) { const b = B[floor(r() * B.length)], d = far(b.mid, at) * (0.6 + 0.8 * r()) + (seen.has(b) ? 2 : 0) - 0.12 * dot(b.up, this.sun); if (d < least) { least = d; best = b; } } return best; };
    if (!l.plant.bloom) { this.bloom(l.plant); yield; }
    let s = sit(pick(l.plant, add(l.at, [0, 1, 0])), begin + IN); T.stops.push(s); T.legs.push(this.come(s, begin, r));
    while (T.stops.length < most) {
      yield; const p = s.b.plant, on = r() < SORTS[p.name].on && this.bloom(p).some(b => !seen.has(b)), q = on || near.length < 2 ? p : near[floor(r() ** 1.4 * near.length)]; if (!q.bloom) { this.bloom(q); yield; } const b = pick(q, s.p); if (b === s.b && !b.head) break; const d = far(b.mid, s.b.mid), fly = 0.5 + 1.5 * sqrt(max(d, 0.02)) + 0.2 + 0.7 * r(), z = sit(b, s.until + fly); if (z.until > last) break; T.legs.push(this.hop(s, z, r)); T.stops.push(s = z);
    }
    T.legs.push(this.go(s, s.until + OUT, r)); T.begin += 0.05; T.end = s.until + OUT - 0.05; return T;
  }
  chest(s, q) { return add(q.p, q.n, s.high); }
  // Where it looks on the way: from where it looked on one flower round to where it is going, and round again to where it will look on the next
  look(L, t) { const { T, P, a, b } = L, n = T.length - 1; if (!L.h) { const to = heading(add(P[n], P[0], -1)), h0 = a ? heading(this.sits(a, a.until).y) : to; L.h = [h0, a ? around(h0, to) : 0, b ? around(to, heading(this.sits(b, b.from).y)) : 0]; } const [h, x, z] = L.h, g = h + x * ramp(0.03, 0.50, t - T[0]) + z * ramp(-0.72, -0.10, t - T[n]); return [sin(g), 0, -cos(g)]; }
  hop(a, b, r) {
    const A = this.chest(a, this.sits(a, a.until)), B = this.chest(b, this.sits(b, b.from)), d = far(A, B), wait = 0.2 + 0.5 * r(), t0 = a.until, t1 = b.from, side = norm([A[0] - B[0] + 1e-4, 0, A[2] - B[2]]), a1 = add(add(A, a.n, 0.022), [0, 1, 0], 0.012), b1 = add(add(add(B, b.n, 0.017), side, 0.012 + 0.02 * r()), [0, 1, 0], 0.006), b2 = add(b1, [r() - 0.5, r() - 0.3, r() - 0.5], 0.010), m = add(mix(a1, b1, 0.45 + 0.1 * r()), [0, 1, 0], 0.02 + 0.22 * d), t2 = t1 - 0.18 - wait;
    m[0] += (r() - 0.5) * 0.25 * d; m[2] += (r() - 0.5) * 0.25 * d; return leg([t0, t0 + 0.22, (t0 + 0.22 + t2) / 2, t2, t1 - 0.18, t1], [A, a1, m, b1, b2, B], r, { a, b });
  }
  // Far ends lie 17 metres above the flowers, where nobody sees a bee begin
  sky(s, r) { const a = (r() - 0.5) * 0.9, k = r() < 0.5 ? 1 : -1, x = k * (AXIS[0] * cos(a) - AXIS[1] * sin(a)), z = k * (AXIS[0] * sin(a) + AXIS[1] * cos(a)), at = (w, h) => { const c = 0.07 * w * (r() - 0.5) * 2; return [s.p[0] + x * w - z * c, s.p[1] + h * (0.92 + 0.16 * r()), s.p[2] + z * w + x * c]; }; return [at(11, 17), at(7.5, 9), at(4.2, 3.2), at(1.6, 0.85), at(0.34, 0.18)]; }
  come(s, t0, r) { const B = this.chest(s, this.sits(s, s.from)), K = this.sky(s, r), h = add(add(B, s.n, 0.018), norm([K[4][0] - B[0], 0, K[4][2] - B[2]]), 0.02), T = [0, 1.34, 2.44, 3.44, 4.32, 4.98, 5.45, IN]; return leg(T.map(x => t0 + x), [...K, h, add(h, [r() - 0.5, r() - 0.4, r() - 0.5], 0.008), B], r, { b: s }); }
  go(s, t1, r) { const A = this.chest(s, this.sits(s, s.until)), K = this.sky(s, r).reverse(), T = [0, 0.22, 0.62, 1.22, 2.02, 3.06, 4.4]; return leg([...T, OUT].map(x => t1 - OUT + x), [A, add(add(A, s.n, 0.022), [0, 1, 0], 0.012), ...K, add(K[4], add(K[4], K[3], -1), 0.45)], r, { a: s }); }

  // ---- Where it is
  sway(b, t) { return windAt(b.mid, b.root, b.weight, b.phase, b.leaf, max(0, b.mid[1] - b.root[1]), t, this.wind); }
  // On a flower: it lands facing inwards, walks to the middle, drinks, turns, walks out again, cleans itself and goes: the same seconds as in ./bee/act.js. On a spike it climbs a little up and down.
  sits(s, t) {
    if (!s.low) { const c = 0.0035 * sin(1.3 * (t - s.from) + s.ph), a = 0.5 * sin(0.7 * (t - s.from) + s.ph), x = cross(s.n, s.y); return { p: add(s.p, s.y, c), n: s.n, y: s.y.map((v, i) => v * cos(a) + x[i] * sin(a)) }; }
    const u = t - s.from, v = s.until - t, w = s.walk, k = max(0, min(1, (u - 0.40) / w, (v - 0.70) / w)), n = norm(mix(s.n, s.m, k)), a = PI * s.turn * ramp(0.70 + w + 0.9, 0.70 + w + 0.05, v), y = flat(s.in, n), x = cross(n, y); return { p: mix(s.p, s.low, k), n, y: y.map((e, i) => e * cos(a) + x[i] * sin(a)) };
  }
  path(T, t) {
    const S = T.stops; let i = 0; while (i < S.length && t > S[i].until) i++; const s = S[i]; if (s && t >= s.from) return add(this.chest(s, this.sits(s, t)), this.sway(s.b, t));
    const L = T.legs[i], p = along(L, t), k = ramp(L.T[0], L.T[L.T.length - 1], t), w = L.a && k < 1 ? this.sway(L.a.b, t) : null, z = L.b && k > 0 ? this.sway(L.b.b, t) : null; for (let j = 0; j < 3; j++) p[j] += (w ? w[j] * (1 - k) : 0) + (z ? z[j] * k : 0); return p;
  }
  pose(T, t) {
    const S = T.stops; let i = 0; while (i < S.length && t > S[i].until) i++; const s = S[i], C = this.path(T, t), on = (z, u) => { const q = this.sits(z, u); return frameOn(q.n, q.y); }; if (s && t >= s.from) return { C, A: on(s, t), air: 0, stop: i, nose: 0, lean: 0, push: 0 };
    const L = T.legs[i], h = 0.005, H = 0.014, P = u => this.path(T, max(T.legs[0].T[0], min(T.legs.at(-1).T.at(-1), u))), a = P(t - h), b = P(t + h), p0 = P(t - H), p2 = P(t + H), q = hold(this.look(L, t), b.map((x, k) => (x - a[k]) / 2 / h), p0.map((x, k) => (x + p2[k] - 2 * C[k]) / H / H));
    let A = q.A; if (L.a && t < L.T[0] + 0.16) A = slerp(on(L.a, L.a.until), A, ramp(0, 0.16, t - L.T[0])); if (L.b && t > L.b.from - 0.16) A = slerp(A, on(L.b, L.b.from), ramp(-0.16, 0, t - L.b.from)); return { C, A, air: 1, stop: i, nose: q.nose, lean: q.lean, push: q.push };
  }

  // ---- Who is seen from one place
  trip(l, n, sure) { let T = l.trips.get(n); if (T || !sure) return T; const job = this.making(l, n); let q; while (!(q = job.next()).done); return this.keep(l, n, q.value); }
  keep(l, n, T) { for (const k of l.trips.keys()) if (abs(k - n) > 1) l.trips.delete(k); l.trips.set(n, T); return T; }
  at(t, eye, sure = false) {
    const out = [], todo = this.todo; todo.length = 0; if (this.p <= 0) return out;
    for (const l of this.lanes) {
      const x = l.at[0] - eye[0], y = l.at[1] - eye[1], z = l.at[2] - eye[2], q = x * x + z * z; if (q > 900 || abs(y) > 30) continue; const n = floor((t - l.from) / l.slot), T = this.trip(l, n, sure); if (!T) { todo.push([q, l, n]); continue; } if (!sure && !l.trips.has(n + 1) && t > T.end - 8) todo.push([q + 900, l, n + 1]);
      if (T.need >= this.p || t <= T.begin || t >= T.end) continue; const C = this.path(T, t), d = far(C, eye); if (d < REACH) out.push({ lane: l, trip: T, kind: T.kind, load: T.load, d, C });
    }
    out.sort((a, b) => a.d - b.d); const R = min(REACH, out[LIMIT]?.d ?? REACH); if (out.length > LIMIT) out.length = LIMIT; for (const b of out) b.fade = (1 - ramp(0.82 * R, R, b.d)) * sat((this.p - b.trip.need) / 0.05) * sat((t - b.trip.begin) / 0.8) * sat((b.trip.end - t) / 0.8); this.R = R; return out.filter(b => b.fade > 0);
  }
  // Works for about so many milliseconds on the visits that are still missing, the nearest first, a flower at a time
  ahead(ms) {
    const t0 = performance.now(); do { let J = this.job; if (!J) { let q = null; for (const x of this.todo) if ((!q || x[0] < q[0]) && !x[1].trips.has(x[2])) q = x; if (!q) return; J = this.job = { l: q[1], n: q[2], turn: this.key, run: this.making(q[1], q[2]) }; } const { done, value } = J.run.next(); if (done) { this.job = null; if (J.turn === this.key) this.keep(J.l, J.n, value); } } while (performance.now() - t0 < ms);
  }
}
