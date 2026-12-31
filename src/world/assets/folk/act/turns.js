// Work on one's feet that goes round and round: both hands on things that move along known ways and come back to where they began, or resting somewhere, the trunk with them.
// The hands are on their ways in every picture, whatever the clock says. How the trunk stands and how the elbows turn is worked out for an odd number of moments of one round, and runs on one closed curve through all of them (smooth.js), so slow motion shows no steps.
//   const W = new Turns(me, R, F, n)            F: the feet, [x, z, yaw, height, pitch] each (pitch < 0: heel up); n: moments that are looked at
//   yield* W.plan({ want, on, most, hang, hands: [left, right] })
//       want(u) → how the trunk would like to be at u (0 to 1 of a round), in the names of PARTS; on(u): share of the weight on the left foot; most(u): how long the two arms may be, as shares of themselves; hang(u): see Upright.poise
//       a hand is { way: (u, time) → [at, Y, Z], grips: [[grip, what it costs], …], near: [x, y, z], each: roll → cost, rolls, own }: something it holds, by the frame that has; near: roughly where the wrist is from there. time is only given when it is drawn.
//             or { rest: place }: it stays where it is, or on whatever the place goes along with
//   W.play(S, u, time)                          the trunk, the hips over the feet and both hands, at u; returns the frames of what the hands hold
import * as K from '../pose.js'; import { Hand } from './hand.js'; import { Stance, height, within, placed } from './work.js'; import { pick } from './garden.js'; import { together } from './flesh.js'; import { Ring } from './smooth.js'; import { drift } from './track.js';
const { max } = Math, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], Q0 = new Float64Array(4);
export const PARTS = ['x', 'z', 'yaw', 'roll', 'pitch', 'low', 'bend', 'turn', 'side', 'nod', 'aheadL', 'aheadR', 'share'];
const basis = ([, Y, Z], o) => { const d = Y[0] * Z[0] + Y[1] * Z[1] + Y[2] * Z[2], x = Z[0] - Y[0] * d, y = Z[1] - Y[1] * d, z = Z[2] - Y[2] * d, l = 1 / (Math.hypot(x, y, z) || 1); K.basis(o, Y[0], Y[1], Y[2], x * l, y * l, z * l); return o; };
export class Turns extends Stance {
  constructor(me, R, F, n = 13) { super(me, R, F); this.n = n; }
  *plan({ want, on = () => .5, most = () => [.95, .95], hang = () => 0, hands }) {
    const { me, n, k } = this, M = Array.from({ length: n }, (_, j) => ({ u: j / n })), stand = (q, W) => { q.t = this.settle({ x: 0, y: 0, z: 0, share: .975, ...want(q.u) }, on(q.u), W, most(q.u), hang(q.u)); q.pr = this.sit(q.t); }, few = M.filter((_, j) => j % Math.max(1, Math.round(n / 5)) === 0), rel = this.rel = [null, null]; this.hands = hands;
    for (const q of M) { yield; q.f = hands.map(h => h.way ? h.way(q.u) : null); stand(q, hands.map((h, i) => h.way ? plus(q.f[i][0], h.near ?? [i ? -.03 : .03, .01, -.08], k) : h.rest.p)); }
    // How each thing lies in its hand: chosen for the whole round.
    for (const i of [0, 1]) if (hands[i].way) { const h = hands[i]; let best = null; for (const [g, fee = 0] of h.grips) { yield; const b = pick(this, few.map(q => q.pr), i, g, few.map(q => q.f[i]), { rolls: h.rolls ?? 24, own: h.own ?? .4, fee, most: best ? best.sum : 1e9, each: h.each }); if (b) best = { ...b, g }; } if (!best) throw new Error('nothing to hold it by'); rel[i] = Object.assign(within(few[0].f[i], best.s), { s: best.s, roll: best.roll, sum: best.sum }); }
    const place = (q, i) => hands[i].way ? placed(q.f[i][0], basis(q.f[i], Q0), rel[i], { ...rel[i].s, q: new Float64Array(4), p: [0, 0, 0], el: null }) : hands[i].rest;
    for (const q of M) { yield; stand(q, [0, 1].map(i => place(q, i).p)); }
    const E = []; for (const i of [0, 1]) { yield; const e = together(me, i, M.map(q => ({ pr: q.pr, s: place(q, i) })), hands[i].arm); E[i] = e.map((x, j) => x * .5 + (e[(j + 1) % n] + e[(j + n - 1) % n]) * .25); }
    this.ring = new Ring(M.map((q, j) => [...PARTS.map(p => q.t[p] ?? 0), E[0][j], E[1][j]])); this.strain = E.map(e => e.cost);
    this.H = [0, 1].map(i => { const s = { ...place(M[0], i) }; if (hands[i].way) s.q = Float64Array.from(s.q); s.el = { bone: -1, at: [0, 0, 0], turn: E[i][0] }; return new Hand(me, i, s); }); return this;
  }
  play(S, u, time) {
    const { ring, me, hands } = this, r = ring.at(u), n = me.p.seed, f = this.f ??= []; let long = 0; PARTS.forEach((p, j) => { if (p === 'share') long = r[j]; else S[p] = r[j]; }); S.stay = .8; S.still = 0; S.help = 0; S.balance = 0;
    S.x += .004 * drift(n + 1, time * .33); S.z += .003 * drift(n + 2, time * .29); S.bend += .010 * drift(n + 3, time * .27); S.turn += .012 * drift(n + 4, time * .21); S.side += .008 * drift(n + 5, time * .17);
    this.F.forEach(([x, z, yaw, y = 0, pitch = 0], i) => S.foot[i].set(x, z, yaw, y, pitch)); S.y = height(me, S, S.foot, max(.8, long)); for (const i of [0, 1]) { const h = this.H[i], s = h.L[0].s; if (hands[i].way) { f[i] = hands[i].way(u, time); placed(f[i][0], basis(f[i], Q0), this.rel[i], s); } s.el.turn = r[PARTS.length + i]; h.play(S, u); } return f;
  }
}
