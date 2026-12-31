// What a bee does at any second of the city's clock: lands, works on a flower, walks, cleans itself, takes off, flies along a way. Everything follows from the second alone, in any order; what costs time to find (where a foot stands) is remembered.
//   const a = new Act(blooms, { kind, seed, load, path, sit: { at, normal, ahead, from, until }, from, to })     from, to: the seconds between which it is there at all
//   later: nothing of the flower is looked for yet; for (const _ of a.ready()) does it in small steps, and only then may it be shown
//   path: [x, y, z] of its chest at a second in the air; or sky: { C, A, nose, lean, push } for whoever knows how it holds itself there too. sit.from, sit.until: when it lands and when it leaves; without from it has always sat there. sit.wide: it sits on something that is no head of a hydrangea, as sky says, its feet so wide apart (1: as on flat ground)
//   a.at(t) -> { C, A, M, wings, load }     C: the middle of its chest in the city, A: its axes (x right, y up, z behind), M: its bones (./rig.js), all in full precision; null while it is not there
// On a flower the feet are spots of petals (../blooms.js, live), so they stay where they are put whatever the petal does under them.
import { add, cross, norm } from '../../math.js';
import { BEAT, CALM, HANG, HIGH, SIZE, bones, leg } from './rig.js';
import { KINDS } from './shape.js';
import { Walk } from './walk.js';
import { flat, frameOn, into, out, poise, slerp, turned } from './axes.js';

const { sin, cos, min, max, floor, exp, PI, sqrt } = Math, TAU = 2 * PI, MM = 0.001, sat = x => max(0, min(1, x)), mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], ease = x => { const t = sat(x); return t * t * (3 - 2 * t); }, ramp = (a, b, x) => ease((x - a) / (b - a)), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// Smooth chance: a number that wanders between -1 and 1, rate times a second
const wander = (t, seed, rate) => { const x = t * rate + seed * 17.31, i = floor(x), f = x - i, h = n => { const s = sin(n * 127.1 + seed * 311.7) * 43758.5453; return (s - floor(s)) * 2 - 1; }; return mix(h(i), h(i + 1), f * f * f * (f * (f * 6 - 15) + 10)); };
// The small turn o for which K o = M; K is symmetric: xx, yy, zz, xy, xz, yz; soft keeps it small where the feet stand almost in one line
const solve = ([a, b, c, d, e, f], M, soft) => { a += soft; b += soft; c += soft; const A = b * c - f * f, B = e * f - d * c, C = d * f - e * b, D = a * A + d * B + e * C; return [(A * M[0] + B * M[1] + C * M[2]) / D, (B * M[0] + (a * c - e * e) * M[1] + (d * e - a * f) * M[2]) / D, (C * M[0] + (d * e - a * f) * M[1] + (a * b - d * d) * M[2]) / D]; };
const TOUCH = [0.030, 0.012, 0], ORDER = [0, 3, 4, 1, 2, 5]; // seconds after the hind feet when front, middle and hind feet touch down; which leg goes first when they change places
export const PACE = 17, SINK = 0.0020; // millimetres a second it walks; metres a flower gives way under it

export class Act {
  constructor(blooms, { kind = 'honey', seed = 1, load = 1, path = null, sky = null, sit = null, from = -Infinity, to = Infinity, later = false } = {}) { Object.assign(this, { blooms, kind, seed, load, path, sky, from, to }); this.k = SIZE[kind]; this.high = HIGH[kind]; this.landed = -Infinity; if (sit) this.settle(sit); if (!later) this.push(); }
  // From now on its flower feels it
  push() { if (this.seat && !this.rests) this.blooms.press(this, this.seat, t => this.how(t)); }
  *ready() { for (const w of this.rests ? [] : [this.down, this.up]) if (w) yield* w.ready(); this.push(); }
  // ---- On the flower. The way it walks there: from its seat down to the middle of the flower, where it drinks, and up the petal again to the seat, everything for the flower at rest.
  settle({ at, normal = null, ahead = [0, 1, 0], from = -Infinity, until = Infinity, wide = 0 }) {
    if (wide) { this.seat = { p: at, n: normal }; this.until = until; this.landed = from; this.down = { began: from + 0.5, walked: from + 0.5 }; this.up = { began: until - 0.9, walked: until - 0.9 }; this.rests = [0, 1, 2, 3, 4, 5].map(k => { const h = HANG.stand[k >> 1]; return [h[0] * (k & 1 ? 1 : -1) * wide * this.k * MM, -this.high * MM, h[2] * this.k * MM]; }); return; }
    const b = this.blooms, seat = this.seat = b.seat(at, normal); if (!seat) return; const h = seat.head; this.until = until;
    const deep = SINK * this.k ** 2, whole = b.yields(seat, deep); this.gives = f => { const y = b.yields({ head: h, petal: f.petal, u: f.u, v: f.v }, deep); return [f.p.map((x, i) => x + y[i] - whole[i]), sub(f.p, whole)]; };
    // from where it drank, turned about, and up: spots between, every one put on the petal
    const up = flat(ahead, seat.n), low = seat.v - 0.40 > 0.24 ? seat.v - 0.40 : 0.24, start = h.spot(seat.petal, seat.u * 0.4, low), n0 = start.n.map(x => x * seat.side), back = up.map((x, i) => -x + 0.35 * (this.seed % 2 ? 1 : -1) * cross(seat.n, up)[i]);
    const mid = mix3(start.p, seat.p, 0.5), between = norm(add(n0, seat.n)), pace = PACE * this.k ** 0.5; this.up = new Walk(this, seat, [{ p: start.p, n: n0, d: flat(back, n0) }, { p: start.p, n: n0, d: flat(cross(n0, back), n0) }, { p: start.p, n: n0, d: flat(sub(seat.p, start.p), n0) }, { p: mid, n: between, d: flat(sub(seat.p, start.p), seat.n) }, { p: seat.p, n: seat.n, d: up }]); this.up.go(until - 0.70 - this.up.end / PACE / this.k ** 0.5, until - 0.70);
    if (from > -Infinity) { this.landed = from; const inwards = sub(start.p, seat.p); this.down = new Walk(this, seat, [{ p: seat.p, n: seat.n, d: flat(inwards, seat.n) }, { p: mid, n: between, d: flat(inwards, between) }, { p: start.p, n: n0, d: flat(back, n0) }]); this.down.go(from + 0.40, from + 0.40 + this.down.end / pace); const free = this.up.began - this.down.walked; this.turn = this.down.walked + free / 2; this.half = max(0.03, min(0.33, free / 2 - 0.03)); }
  }
  // How many metres it presses the petals down at that second, and how they swing back when it has gone
  weight(t) {
    const u = t - this.until, l = t - this.landed, deep = SINK * this.k ** 2; if (u < 0) { const near = ramp(-0.014, -0.001, u); let k = 1; if (l < 2) { const w = TAU * 8, z = 0.20, wd = w * sqrt(1 - z * z); k = 1 - exp(-z * w * l) * (cos(wd * l) - 0.55 * sin(wd * l)); } return deep * k * (1 + 0.05 * wander(t, 3, 7) + 0.45 * near); }
    const w = TAU * 12, z = 0.13, wd = w * sqrt(1 - z * z), e = exp(-z * w * u), v0 = 0.10; return deep * 1.45 * e * (cos(wd * u) + z * w / wd * sin(wd * u)) + v0 / wd * e * sin(wd * u) * this.k;
  }
  // The same for ../blooms.js: every foot presses with what it carries, from the moment it touches down
  how(t) { const l = t - this.landed; if (l < 0) return null; const down = this.weight(t), out = []; for (let k = 0; k < 6; k++) { const q = this.leg(k, min(t, this.until)), at = TOUCH[k >> 1]; if (!q.a.free) out.push({ spot: q.a, w: q.w * ramp(at, at + 0.02, l), down }); } return out; }
  // What leg k does, as in ./walk.js: down to the middle, up again, and between the two one small step of its own from where the one way ended to where the other begins
  leg(k, t) {
    if (!this.down) return this.up.leg(k, t); const own = (t - this.turn + this.half) / (this.half / 3) - ORDER[k]; if (own <= -0.2) return this.down.leg(k, t); if (own >= 1.2) return this.up.leg(k, t);
    const a = this.down.leg(k, this.down.walked).a, b = this.up.leg(k, this.up.began).a; return own <= 0 ? { a, b: null, u: 0, w: ramp(0, -0.2, own) } : own < 1 ? { a, b, u: own, w: 0 } : { a: b, b: null, u: 0, w: ramp(1, 1.2, own) };
  }
  // Where the body and the six feet are while it is on the flower. The feet stand on their spots, and the body goes with what they stand on: moved by the mean way of those that carry, turned as they turn
  standing(t) {
    if (this.rests) { const { C, A } = this.sky(max(this.landed, min(t, this.until))); return { C, A, feet: this.rests.map(f => ({ p: add(C, out(A, f)), n: [A[3], A[4], A[5]], up: 0 })) }; }
    const b = this.blooms, W = this.down && t < this.turn ? this.down : this.up, q = W.body(W.along(t)), L = [0, 1, 2, 3, 4, 5].map(k => this.leg(k, t)), live = new Map(), now = s => { let p = live.get(s); if (!p) live.set(s, p = b.live(s, t)); return p; }, F = L.filter(l => l.w > 0 && !l.a.free); const home = sub(now(this.seat).p, this.seat.p), HOLD = 0.25; /* the petal of its seat holds it a little too, so that nothing jumps when hardly a foot stands */ let all = HOLD, mid = this.seat.p.map(x => x * HOLD), way = home.map(x => x * HOLD); for (const { a, w } of F) { all += w; mid = add(mid, a.p, w); way = add(way, sub(now(a).p, a.p), w); }
    mid = mid.map(x => x / all); way = way.map(x => x / all); const K = [0, 0, 0, 0, 0, 0], M = [0, 0, 0]; for (const { a, w } of F) { const r = sub(a.p, mid), d = sub(sub(now(a).p, a.p), way), x = cross(r, d), rr = r[0] * r[0] + r[1] * r[1] + r[2] * r[2]; K[0] += w * (rr - r[0] * r[0]); K[1] += w * (rr - r[1] * r[1]); K[2] += w * (rr - r[2] * r[2]); K[3] -= w * r[0] * r[1]; K[4] -= w * r[0] * r[2]; K[5] -= w * r[1] * r[2]; for (let i = 0; i < 3; i++) M[i] += w * x[i]; }
    const o = solve(K, M, (0.002 * this.k) ** 2 * all), turn = v => add(v, cross(o, v)), A = frameOn(turn([q.A[3], q.A[4], q.A[5]]), turn([-q.A[6], -q.A[7], -q.A[8]])), spot = s => s.free ? { p: add(C, out(A, s.free)), n: [A[3], A[4], A[5]] } : now(s); let C = add(add(mid, way), turn(sub(q.C, mid)));
    // where a leg is too short for its spot the body comes after it: while the foot stands there, and a little before and after
    const holds = []; L.forEach(({ a, b: z, u }, k) => { if (!a.free) holds.push([k, a, z ? 1 - ramp(0, 0.4, u) : 1]); if (z && !z.free && u > 0.6) holds.push([k, z, ramp(0.6, 1, u)]); });
    for (let j = 0; j < 4; j++) { let v = null, all = 1; for (const [k, s, m] of holds) { if (!(m > 0)) continue; const { p, n } = now(s), T = into(A, sub(p, C)).map(x => x / MM), l = leg(KINDS[this.kind], k, T, into(A, n)); if (l.miss < 1e-3) continue; all = v ? all + m : max(1, m); v = add(v ?? [0, 0, 0], sub(T, l.joints[5]), m); } if (!v) break; C = add(C, out(A, v), MM / all); }
    return { C, A, feet: L.map(({ a, b: z, u }) => { const x = spot(a); if (!z) return { p: x.p, n: x.n, up: a.free ? 2 : 0 }; const y = spot(z), e = ease(u); return { p: add(mix3(x.p, y.p, e), [A[3], A[4], A[5]], 0.0009 * this.k * sin(PI * e)), n: norm(mix3(x.n, y.n, e)), up: 1 }; }) };
  }
  // ---- In the air. Along the way: nose up while it hovers, level when it is fast, leaning into bends, and the head level throughout
  flying(t) {
    if (this.sky) return this.sky(t);
    const P = u => this.path(max(u, this.until ?? -Infinity)), h = 0.005, p = P(t), a = P(t - h), b = P(t + h), gap = (this.until !== undefined ? min(h, max(0, t - this.until)) : h) + h, v = sub(b, a).map(x => x / gap), H = 0.014, p0 = P(t - H), p2 = P(t + H), acc = t - H > (this.until ?? -Infinity) ? add(add(p0, p2), p, -2).map(x => x / H / H) : [0, 0, 0];
    return { C: p, ...poise(v, acc, this.seat ? this.face ??= (() => { const q = this.up.body(this.up.end); return [-q.A[6], -q.A[7], -q.A[8]]; })() : [0, 0, -1]) };
  }
  // Its wings alone, for the places they pass while one picture is open
  wings(t, more = 0) { const s = !!this.seat, T = s ? this.until - t : -1, l = t - this.landed; return { beat: (t - (s && this.until < 1e12 ? this.until - 0.0195 : 0)) * BEAT, k: s ? max(ramp(0.019, -0.004, T), 1 - ramp(0.015, 0.080, l)) : 1, open: s ? max(ramp(0.047, 0.017, T), 1 - ramp(0.080, 0.26, l)) : 1, more, low: s ? ramp(-0.110, -0.065, l) * (1 - ramp(0.014, 0.045, -T)) : 0 }; }
  at(t) {
    if (t < this.from || t > this.to) return null; const sits = this.seat, left = sits ? this.until - t : -1, k = this.k, sd = this.seed, up = sits ? -left : 1, l = t - this.landed, flies = this.path || this.sky; if (!sits && !flies) return null;
    const st = sits && up < 0.09 && l > -0.06 ? this.standing(max(this.landed, min(t, this.until + 0.02))) : null, fl = (up > 0 || l < 0.10) && flies ? this.flying(t) : null, go = fl ? (st ? max(ramp(0, 0.080, up), 1 - ramp(-0.05, 0.09, l)) : 1) : 0, air = fl ? (st ? max(ramp(0.012, 0.050, up), 1 - ramp(-0.02, 0.05, l)) : 1) : 0, reach = l < 0.1 ? ramp(-0.30, -0.08, l) : 0; let C, A;
    // ---- what it does while it sits: seconds before it leaves
    const T = left, wash = sits ? ramp(0.66, 0.60, T) * ramp(0.38, 0.43, T) : 0, rub = sits ? ramp(0.37, 0.29, T) * ramp(0.010, 0.030, T) : 0, drink = sits ? ramp(this.until - this.up.began + 0.05, this.until - this.up.began + 0.35, T) * (this.down ? ramp(0.10, 0.45, t - this.down.walked) : 1) : 0, ready = sits ? max(ramp(0.022, 0.005, T) * (1 - ramp(0, 0.040, up)), ramp(-0.05, 0, l) * (1 - ramp(0.03, 0.11, l))) : 0 /* high on its legs while its wings beat over the petal */, walks = sits && (t > this.up.began && t < this.up.walked || this.down && t > this.down.began && t < this.down.walked) ? 1 : 0;
    if (st) { const d = out(st.A, [0.05 * wander(t, sd + 1, 1.7), 0.75 * rub + 0.70 * ready + 0.05 * wander(t, sd + 2, 2.3) + 0.30 * wash, 0.06 * wander(t, sd + 4, 1.9) - 0.35 * rub]); C = add(st.C, d, k * MM); const tilt = -0.11 * rub + 0.10 * wash + 0.05 * ready + 0.012 * wander(t, sd + 5, 1.3), roll = 0.02 * wander(t, sd + 6, 0.9); A = turned(st.A, tilt, roll); }
    if (fl) { if (st) { C = mix3(up > 0 ? add(C, [A[3], A[4], A[5]], 0.0052 * k * ramp(0, 0.03, up)) : C, fl.C, go); A = slerp(A, fl.A, go); } else { C = fl.C; A = fl.A; } }
    const w = (i, r) => wander(t, sd * 3.7 + i, r);
    // ---- legs: on their spots, in the air, or busy
    const legs = [0, 1, 2, 3, 4, 5].map(i => {
      const s = i & 1 ? 1 : -1, pair = i >> 1; let at, n; const hang = reach ? mix3(HANG.fly[pair], HANG.land[pair], reach) : HANG.fly[pair], held = fl && st ? (up > 0 ? air : 1 - ramp(TOUCH[pair] - 0.045, TOUCH[pair], l)) : 0, lag = fl ? fl.push * 0.7 : 0, free = [(hang[0] + 0.12 * w(20 + i, 5)) * s * k, (hang[1] + 0.12 * w(30 + i, 6)) * k, (hang[2] + lag + 0.15 * w(40 + i, 5)) * k];
      if (st) { const f = st.feet[i]; at = into(A, sub(f.p, C)).map(x => x / MM); n = into(A, f.n); } else { at = free; n = [0, 1, 0]; }
      if (held > 0) { at = mix3(at, free, held); n = norm(mix3(n, [0, 1, 0.001], held)); }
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
  leave() { if (this.seat && !this.rests) this.blooms.press(this, null); }
}
