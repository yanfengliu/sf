// One bee that comes to one flower at a second that is asked for: out of the height, a moment in the air before the flower, down on it, to the middle, drinking, up again, cleaning itself and away. It flies as all the others do (../swarm.js); on the flower ./act.js moves it.
//   visit(blooms, { flower: [x, y, z], seed, land, stay, kind, load, sun }) -> what Bees.add of ./draw.js wants to know, and from, until: the seconds in which it can be seen; null where no flower stands
import { GOLD, add, cross, len, norm, rng } from '../../math.js';
import { Swarm, hash } from '../swarm.js';
import { seatAt } from '../seats.js';
import { HIGH, flat } from './axes.js';

const { abs, cos, max, sin, sqrt } = Math;
// The best seat of the head that stands nearest to a place, as near to that place as one can sit well; for a place in the middle of the head on the side of the sun
export function seatNear(blooms, at, sun = [0.7, 0.4, -0.3], high = 0.125) {
  const h = blooms.round(at, 0.6)[0]?.[1]; if (!h) return null; const q = h.into(at), Z = len(q) > 0.5 ? norm(q) : norm(h.turn(add(norm(sun), [0, 1, 0]))), X = norm(cross(Z, abs(Z[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), Y = cross(X, Z);
  for (let i = 0; i < 700; i++) { const e = 0.055 * sqrt(i), a = i * GOLD, s = seatAt(h.c, X.map((x, k) => Z[k] * cos(e) + (x * cos(a) + Y[k] * sin(a)) * sin(e)), high); if (s) return { head: h, petal: s.petal, u: s.u, v: s.v, p: h.place(s.p), n: h.normal(s.n), low: h.place(s.low.p), m: h.normal(s.low.n) }; } return null;
}
export function visit(blooms, { flower, seed = 1, land, stay = null, kind = null, load = null, sun }) {
  const r = rng(hash(seed, 71)), k = kind ?? (r() < 0.2 ? 'bumble' : 'honey'), full = load ?? (r() < 0.65 ? 0.25 + 0.75 * r() : 0), w = new Swarm({ shoots: () => [], seats: [] }), q = seatNear(blooms, flower, sun, k === 'bumble' ? 0.16 : 0.125); if (!q) return null; const h = q.head, until = land + max(4.6, stay ?? 5 + 6 * r());
  const s = { b: { mid: h.mid, root: h.root, weight: h.weight, phase: h.phase, leaf: 0 }, p: q.p, n: q.n, y: norm(h.way([q.petal.m[3], q.petal.m[4], q.petal.m[5]])), low: q.low, m: q.m, from: land, until, turn: seed % 2 ? 1 : -1, ph: 0, high: HIGH[k] / 1000 }; s.in = flat(add(s.low, s.p, -1), s.n); s.walk = len(add(s.low, s.p, -1)) / 0.017;
  const T = { stops: [s], legs: [w.come(s, land - COME, r), w.go(s, until + GO, r)] }; return { kind: k, seed, load: full, sky: t => w.pose(T, t), sit: { at: q.p, normal: q.n, ahead: flat(add(s.p, s.low, -1), s.n), from: land, until }, from: land - COME, to: until + GO };
}
const COME = 5.7, GO = 5.0; // seconds of its way down and its way up, as in ../swarm.js
