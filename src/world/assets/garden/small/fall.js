// Petals that come loose from the hydrangeas. Now and then a flower lets one go: it rocks down through the air from side to side, as a card does, lies on the ground for some minutes and is blown away. Like the bees (./swarm.js) it follows from the place and the clock alone. Pure numbers, no three.js; ./town.js asks, ./fallen.js draws.
//   const f = new Fall(swarm, ground)      swarm: knows the plants, their flowers and the wind; ground(x, z): how high the ground lies there
//   f.at(t, eye, sure)                      the petals to be seen from there, the nearest first: [{ trip, d, fade }]; sure: work out at once what is missing, else f.ahead(ms) does it, a little in every picture
//   f.pose(trip, t)                         { C, A }: its middle and its axes, x across, y what was its upper side, z back towards its foot
import { add, norm, rng } from '../math.js';
import { aged } from '../hydrangea.js';
import { chance, hash } from './swarm.js';
import { flat, frameOn, slerp } from './bee/axes.js';

const { sin, cos, exp, max, min, floor, round, hypot, abs, PI } = Math, TAU = 2 * PI, sat = x => max(0, min(1, x)), soft = x => { const t = sat(x); return t * t * (3 - 2 * t); }, up = [0, 1, 0];
export const VIEW = 7, SLOT = 300, LOOSE = 0.45, THICK = 0.0035; // metres from which a petal of a centimetre is seen; seconds between two petals of one plant; how long one trembles before it lets go; its middle lies so high above the ground
// Way after a seconds of something that is set going against the air and has reached its speed after some k seconds
const glide = (a, k) => a - k * (1 - exp(-a / k));
export class Fall {
  constructor(swarm, ground) { this.swarm = swarm; this.ground = ground; this.todo = []; }
  light() {}
  // Petal number n of a plant: when it begins to tremble, and how long it lies there before it has gone
  plan(p, n) { const sd = p.number ??= hash(round(p.at[0] * 100), round(p.at[2] * 100)); p.slot ??= SLOT * (0.8 + 0.4 * chance(sd, 11)); return [p.slot * (n + chance(sd, 12) + 0.5 * chance(sd, n, 13)), 240 + 160 * chance(sd, n, 14)]; }
  trip(p, n) {
    const L = p.loose ??= new Map(); let T = L.get(n); if (T) return T; for (const k of L.keys()) if (abs(k - n) > 3) L.delete(k); const [begin, long] = this.plan(p, n), sd = p.number;
    const r = rng(hash(sd, n + 7001)), S = this.swarm, B = S.bloom(p); let s = null, b = null, best = -9; for (let i = 0; i < 5; i++) { const c = B[floor(r() * B.length)], q = c.seat(r), k = r() - 0.8 * q.n[1]; if (k > best) { best = k; s = q; b = c; } } // those at the side of a head and below let go first
    const w = S.wind, out = flat([s.n[0] + 1e-4, 0, s.n[2]], up), a = r() * TAU, D = [cos(a), 0, sin(a)], h = flat(add([0, 0, 0], frameOn(s.n, s.y).slice(6), -1), up), k = Math.atan2(h[0] * D[2] - h[2] * D[0], h[0] * D[0] + h[2] * D[2]), v = 0.80 + 0.30 * r(), T0 = { begin, long, s, b, plant: p, size: 0.0125 + 0.0045 * r(), tint: p.tint ?? [1, 1, 1], phase: b.phase, age: aged(b.head.age), seed: r(), out, turn: a, /* key: which way its foot points, seen from the way it swings: as on the flower, so that it turns no further than it must */ spin: 0.9 * (r() - 0.5) * 2, key: k, v, wide: 0.040 + 0.034 * r(), beat: TAU * (1.5 + 0.7 * r()), tilt: 0.62 + 0.28 * r(), drift: [w.x * w.z * 0.42, 0, w.y * w.z * 0.42], hit: Infinity };
    const g = q => { const y = this.ground(q[0], q[2]); return (abs(y - p.at[1]) < 0.4 ? y : p.at[1]) + THICK; }; T = T0; const down = u => { const C = this.air(T, u).C; return C[1] <= g(C); }; /* it only ever sinks, about v metres a second: looked for near the second one expects */ let t1 = max(0.01, LOOSE + (s.p[1] - g(s.p)) / v - 0.05); while (t1 > 0.01 && down(t1)) t1 = max(0.01, t1 - 0.08); let t0 = t1; while (t1 < 9 && !down(t1)) { t0 = t1; t1 += 1 / 60; } for (let i = 0; i < 11; i++) { const m = (t0 + t1) / 2; if (down(m)) t1 = m; else t0 = m; }
    const P = this.air(T, t0), Q = this.air(T, t0 - 0.01), e = 0.05, x = P.C, slope = norm([(g([x[0] - e, 0, x[2]]) - g([x[0] + e, 0, x[2]])) / (2 * e), 1, (g([x[0], 0, x[2] - e]) - g([x[0], 0, x[2] + e])) / (2 * e)]), lie = norm(add(slope, [r() - 0.5, 0, r() - 0.5], 0.30)), far = [0, 2].map(i => max(-0.03, min(0.03, (P.C[i] - Q.C[i]) / 0.01 * 0.035))), at = [x[0] + far[0], 0, x[2] + far[1]];
    T.fell = t0; T.last = P; T.rest = { C: [at[0], g(at), at[2]], A: frameOn(P.A[4] < 0 ? lie.map(z => -z) : lie, [-P.A[6], -P.A[7], -P.A[8]]) }; T.end = begin + t0 + long; L.set(n, T); return T;
  }
  // In the air, u seconds after it began to tremble
  air(T, u) {
    const { s } = T, foot = frameOn(s.n, s.y), a = max(0, u - LOOSE), shake = soft(u / LOOSE) * (1 - soft(a / 0.1)), tip = 0.34 * shake * (0.7 + 0.3 * sin(u * 57)), Y0 = norm(add(s.n, [foot[6], foot[7], foot[8]], tip)), A0 = frameOn(Y0, [-foot[6], -foot[7], -foot[8]]), C0 = add(s.p, s.n, 0.0012 + 0.002 * shake); if (a <= 0) return { C: C0, A: A0 };
    const f = glide(a, 0.13), g = 1 - exp(-a / 0.22), ph = T.beat * a, b = T.turn + T.spin * a, D = [cos(b), 0, sin(b)], x = T.wide * sin(ph) * g, th = T.tilt * sin(ph) * g, y = -T.v * (f + 0.55 * sin(2 * ph) / (2 * T.beat) * g), w = glide(a, 0.35), o = 0.075 * (1 - exp(-a / 0.2)), C = [0, 1, 2].map(i => C0[i] + D[i] * x + T.drift[i] * w + T.out[i] * o + (i === 1 ? y : 0));
    const N = [-D[0] * sin(th), cos(th), -D[2] * sin(th)], E = [D[0] * cos(th), sin(th), D[2] * cos(th)], F = [N[1] * E[2] - N[2] * E[1], N[2] * E[0] - N[0] * E[2], N[0] * E[1] - N[1] * E[0]], c = cos(T.key), z = sin(T.key); return { C, A: slerp(A0, frameOn(s.n[1] < -0.2 ? N.map(q => -q) : N, [0, 1, 2].map(i => E[i] * c + F[i] * z)), soft(a / 0.28)) };
  }
  pose(T, t) { const u = t - T.begin; if (u <= T.fell) return this.air(T, max(0, u)); const k = soft((u - T.fell) / 0.16), q = 1 - (1 - sat((u - T.fell) / 0.16)) ** 2; return { C: T.last.C.map((x, i) => x + (T.rest.C[i] - x) * q), A: slerp(T.last.A, T.rest.A, k) }; }
  at(t, eye, sure = false) {
    const out = [], todo = this.todo; todo.length = 0; for (const p of this.swarm.plants) {
      const x = p.at[0] - eye[0], z = p.at[2] - eye[2]; if (p.name !== 'hydrangea' || abs(x) > VIEW + 1.5 || abs(z) > VIEW + 1.5 || abs(p.at[1] - eye[1]) > VIEW) continue; this.plan(p, 0); const n = floor(t / p.slot);
      for (let i = n; i > n - 4; i--) { const [begin, long] = this.plan(p, i); if (t < begin || t > begin + long + 9) continue; const T = p.loose?.get(i) ?? (sure ? this.trip(p, i) : null); if (!T) { todo.push([x * x + z * z, p, i]); continue; } const u = t - begin; if (t >= T.end) continue; const C = u < T.fell ? T.s.p : T.rest.C, d = hypot(C[0] - eye[0], C[1] - eye[1], C[2] - eye[2]), fade = sat((VIEW - d) / 1.4) * sat((T.end - t) / 2); if (fade > 0) out.push({ trip: T, d, fade }); }
    } return out.sort((a, b) => a.d - b.d);
  }
  // Works for about so many milliseconds on the petals that are still missing, the nearest first
  ahead(ms) { const t0 = performance.now(); if (this.todo.length > 1) this.todo.sort((a, b) => a[0] - b[0]); for (const [, p, i] of this.todo) { this.trip(p, i); if (performance.now() - t0 > ms) return; } }
}
