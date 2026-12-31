// A cat of the city that somebody on foot comes near to: while they are still far off it looks for a way, a little before every picture; when it is time it gets up, goes there and sits down to watch them. Where there is no good way it stays and looks at them. No three.js.
//   const G = around(sf, [x, y, z], fences)          what a cat can walk on there
//   const A = new Away({ at, dir, up, pose, seed }, G)   at, dir, up, pose: how it lies there (places.js, pose.js); sat: true where it has sat down after a way
//   A.think(ms, who)      who: { x, z, vx, vz } or null as long as they are too far away to choose a way
//   A.good                there is a way, and all of it has been looked at
//   A.go(clock)           off it goes;  A.at(clock, row) fills a row (skel.js) in the frame of its place;  A.ends: the clock when it sits again;  A.next(): how it lies there
import { heightOf } from '../../interiors/ways.js';
import { B, BONES } from './bones.js';
import { RISE, ROWS, TURNS, middle, seated, tip, trip, washing } from './moves.js';
import { apart } from './places.js';
import { ALL, CHEST, CHESTQ, Frame, legAt, solve } from './skel.js';
import { Ways } from './ways.js';

const { hypot, cos, sin, atan2, min, max, PI } = Math, D = PI / 180, sat = x => max(0, min(1, x)), soft = x => { x = sat(x); return x * x * (3 - 2 * x); };
const NEAR = 2.5; // metres: when they are as near as that it is up and on its way
const ROAD = 0, WALK = 1, WALL = 0.14, FENCE = 0.1, HURRY = 0.65, FAST = 1.85, WAIT = 0.12; // kinds of ground (ground/facts.js); metres it keeps from house walls and fences; how quickly it gets up; m/s of its trot; seconds between the fright and the first movement
const SHORT = 25, HARD = 900, DEEP = 45, RATE = 120, PAWS = ['toesFL', 'toesFR', 'toesHL', 'toesHR'].map(n => B[n]); // what is still good: mm a paw misses its place, m/s2 of any joint, mm a paw is in the ground; looks a second

// look: see ways.js. high: how high the ground is (m), or null. fences: [x, z, x, z, ...] those no cat gets through (places.worker.js)
export function around(sf, at, fences = [], reach = 10.5) {
  const S = sf.sheets, [X, , Z] = at, F = [], O = new Set(), P = []; for (let i = 0; i < fences.length; i += 4) if (apart(X, Z, fences[i], fences[i + 1], fences[i + 2], fences[i + 3]) < reach) F.push(fences.slice(i, i + 4));
  if (sf.solids?.near) for (let x = X - reach; x < X + reach + 8; x += 8) for (let z = Z - reach; z < Z + reach + 8; z += 8) for (const o of sf.solids.near(x, z)) O.add(o);
  if (sf.inside?.houses) for (const [, { ways: W }] of sf.inside.houses) W?.porch?.forEach(m => { if (!m) return; const [x, z] = W.toWorld(m.x0 + m.w * 0.05, m.z0 + m.h * 0.05); if (hypot(x - X, z - Z) < reach + (m.w + m.h) * 0.05) P.push([W, m]); }); // the steps before street doors belong to the houses
  const steps = (x, z, y) => { for (const [W, m] of P) { const p = W.toPlan(x, z), h = heightOf(m, p[0], p[1]); if (h === h && W.foot + h > y) y = W.foot + h; } return y; };
  const shut = (x, z) => { for (const { b, p } of O) { if (x < b[0] - WALL || x > b[2] + WALL || z < b[1] - WALL || z > b[3] + WALL) continue; let inn = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[i], [bx, bz] = p[j]; if (apart(x, z, ax, az, bx, bz) < WALL) return true; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) inn = !inn; } if (inn) return true; } for (const f of F) if (apart(x, z, f[0], f[1], f[2], f[3]) < FENCE) return true; return false; };
  return { high: (x, z) => { const y = S.at(x, z); return y === null || y === undefined ? null : P.length ? steps(x, z, y) : y; }, look: (x, z, out) => { const L = S.of(x, z)?.lay; if (!L || L.find(x, z) < 0) return false; const { y, k } = L; if (k === ROAD || shut(x, z)) return false; out[0] = P.length ? steps(x, z, y) : y; out[1] = k === WALK ? 1 : 0; return true; } };
}

const R = new Float64Array(ALL), S = new Frame();
export class Away {
  constructor({ at, dir, up = null, pose, seed = 1, sat = false }, { look, high }) {
    const c = cos(dir), s = sin(dir), place = (x, z) => [at[0] + (x * c + z * s) / 1000, at[2] + (z * c - x * s) / 1000], ground = (x, z) => { const y = high(...place(x, z)); return y === null ? -1e4 : (y - at[1]) * 1000; }; Object.assign(this, { base: { at, dir }, pose, place, ground, trip: null, plan: null, good: false, t0: null, ends: Infinity, wait: 0, tried: 0, k: 0, seen: [] });
    this.from = sat ? seated(ground) : Float64Array.from(ROWS[pose]); if (pose === 'wash') washing(0, this.from, seed, 1); if (up) tip(this.from, [0, 0, 0], [up[0] * c - up[2] * s, up[1], up[0] * s + up[2] * c]);
    this.rise = this.soon = RISE[pose].long * HURRY * 1.25; this.ways = new Ways(at, look, { dir, mid: place(...middle(this.from)), turns: TURNS[pose].map(a => a * D) });
  }
  own([x, y, z]) { const { at, dir } = this.base, c = cos(dir), s = sin(dir), a = x - at[0], b = z - at[2]; return [(a * c - b * s) * 1000, (y - at[1]) * 1000, (a * s + b * c) * 1000]; }
  think(ms, who) {
    const { ways, base: { at } } = this, how = { rise: this.rise, fast: FAST }; if (this.t0 !== null || !ways.step(ms) || !who || this.wait-- > 0) return;
    { const x = who.x - at[0], z = who.z - at[2], d = hypot(x, z), v = -(x * who.vx + z * who.vz) / (d || 1), t = v > 0.2 ? max(0, (d - NEAR) / v - this.rise - WAIT - 0.35) : 0; if (t) who = { ...who, x: who.x + who.vx * t, z: who.z + who.vz * t }; } // where they will be when it is time
    if (!this.plan) { const q = ways.offer(who, how); if (!q) this.wait = 30; /* nothing for now, somebody who walks on may leave a way free */ else if (q.way) this.plan = { ...q.way, place: q.place }; return; }
    if (!this.trip) { const { turn, back, hop: h, line } = this.plan; this.trip = trip({ pose: this.pose, from: this.from, hurry: HURRY, ground: this.ground, plan: { turn, back, line: line.map(p => this.own(p)), hop: h && { dir: h.dir - this.base.dir, ahead: h.ahead * 1000, edge: h.edge * 1000, down: h.down * 1000, far: h.far * 1000 } } }); this.k = 0; this.seen = []; this.rise = this.trip.parts[back ? 2 : 1].t; return; }
    if (!ways.keeps(this.plan, who, how)) { this.forget(); return; } if (!this.good) { const g = this.judge(ms); if (g) this.good = true; else if (g === false) { ways.bad.push(this.plan.place); if (this.plan.hop && this.k / RATE < this.trip.parts.at(-1).t) ways.shut[ways.via[this.plan.place]] = 1; /* the jump itself is no good, wherever it goes on to */ this.forget(); } }
  }
  forget() { this.plan = this.trip = null; this.good = false; this.rise = this.soon; }
  // Looks at the whole movement before anybody sees it, a little at a time: true, false, or null as long as it is not through
  judge(ms) {
    const t0 = performance.now(), { trip: J, ground, seen: L, rate = RATE } = this; for (; this.k <= J.long * rate; this.k++) {
      J.at(this.k / rate, R); solve(R, S, -1e9); const { P } = S; for (let i = 0; i < 4; i++) { const b = PAWS[i] * 3, a = legAt(i); if (hypot(P[b] - R[a], P[b + 1] - R[a + 1], P[b + 2] - R[a + 2]) > SHORT || ground(P[b], P[b + 2]) - P[b + 1] > DEEP) return false; }
      const N = L.length === 3 ? L.shift() : new Float64Array(BONES * 3); N.set(P); L.push(N); if (L.length === 3) { const [x, y, z] = L, most = (HARD * 1000 / rate / rate) ** 2; for (let b = 0; b < BONES * 3; b += 3) { const p = x[b] - 2 * y[b] + z[b], q = x[b + 1] - 2 * y[b + 1] + z[b + 1], r = x[b + 2] - 2 * y[b + 2] + z[b + 2]; if (p * p + q * q + r * r > most) return false; } }
      if (!(this.k & 3) && performance.now() - t0 > ms) { this.k++; return null; } } this.seen = []; return true;
  }
  // d: how far away they are (m), v: how fast they come nearer. Is it time?
  due(d, v) { return d < NEAR || d - NEAR < v * (this.rise + WAIT + 0.35); }
  go(clock) { this.t0 = clock + WAIT; this.ends = this.t0 + this.trip.long; const { m } = this.trip.parts.at(-1); this.down = this.trip.long - (m.long - m.sits); /* seconds until it begins to sit down */ return this; }
  // Fills the row; -> { floor: how high the ground is that the tail may lie on, calm: how much it cares for whoever comes, and not for its way (0 .. 1) }
  at(t, row) { if (this.t0 === null) { row.set(this.from); return { floor: -1e9, calm: 1 }; } const x = max(0, t - this.t0), J = this.trip; J.at(min(x, J.long), row); return { floor: x > this.down ? this.rests()[1] : -1e9, calm: 1 - soft((x - 0.05) / 0.4) * (1 - soft((x - this.down) / 0.7)) }; }
  rests() { return this.trip.parts.at(-1).m.rests; }
  // How it sits at the end of its way, for the next one
  next() { const [x, y, z, a] = this.rests(), [X, Z] = this.place(x, z), { at, dir } = this.base; return { at: [X, at[1] + y / 1000, Z], dir: dir + a, up: null, pose: 'sit', sat: true }; }
  // Where its chest is in the city and which way that looks
  where(row) { const [x, z] = this.place(row[CHEST], row[CHEST + 2]), [a, b, c, d] = row.subarray(CHESTQ, CHESTQ + 4), { at, dir } = this.base; return { at: [x, at[1] + (row[CHEST + 1] - 180) / 1000, z], dir: dir + atan2(2 * (a * c + d * b), 1 - 2 * (a * a + b * b)) }; }
}
