// A child on a seat who sees something wonderful in the air before it, a bee in the car: the face opens and one hand comes up from the thigh.
//   on.glad   0 … 1, a number or a function of the clock: brows up, eyes wide, the mouth a third open, the beginning of a smile
//   on.rise   the same: how far the hand has come on its way towards what p.look names. It starts and stops softly by itself, ends with its fingertips 15 cm before that place or with the wrist three quarters of an arm away, whichever is nearer, and goes along when the place moves
//   on.hand   'left' (also if nothing is said) or 'right'
// Both may change from picture to picture as they like. While they are 0 this is a child that sits, a hand on each thigh.
import * as K from '../pose.js'; import { Hand } from './hand.js'; import { course, sitting, joint } from './posture.js'; import { together, placed } from './flesh.js'; import { grip, hands } from './grips.js'; import { smooth, dice, drift } from './track.js'; import { W, inside, palm, turnBy, round } from './solve.js'; import { turnOf } from './table.js'; import { unit, ease } from './limbs.js';
const { I } = K, { max, hypot } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, value = (x, time) => clamp(typeof x === 'function' ? x(time) : x ?? 0), O = new Float64Array(3), Q = new Float64Array(4), GAP = .15, FAR = .75, LIFT = .60;
// A hand that rests somewhere and is taken from there by f (0 … 1) to the place `up` = { p, q } of body space, given anew in every picture; its fingers take the grip `g2` on the way, its elbow turns with it.
class Rising extends Hand {
  constructor(me, i, rest, g2) { super(me, i, { ...rest, el: { bone: -1, at: [0, 0, 0], turn: 0 } }); this.f = 0; this.g2 = g2; this.up = { p: [0, 0, 0], q: new Float64Array([0, 0, 0, 1]) }; }
  solve(t, o, q, mate) {
    super.solve(t, o, q, mate); const { f, up, me } = this; if (f < 1e-6) return this; const b = 16 * f * f * (1 - f) * (1 - f), s = this.i ? -1 : 1, k = me.b.k; W(up.p[0] + s * .015 * k * b, up.p[1] + .050 * k * b, up.p[2] - .020 * k * b, O); // up first, then ahead: the bulge is counted from the place it goes to and fades with it
    W(up.p[0], up.p[1], up.p[2], V); for (let c = 0; c < 3; c++) o[c] += (V[c] - o[c]) * f + O[c] - V[c]; turnBy(up.q, Q); if (Q[0] * q[0] + Q[1] * q[1] + Q[2] * q[2] + Q[3] * q[3] < 0) for (let c = 0; c < 4; c++) Q[c] = -Q[c]; round(q, Q, f); this.held *= 1 - f; this.shapes.push(this.g2, ease(.04, .75, f)); return this;
  }
}
const V = new Float64Array(3);
// Where the wrist and the hand are when it is all the way up. at: what it reaches for, body space; sh: the shoulder.
function aim(me, i, g, sh, at, o) { // the forearm comes up from an elbow that hangs, so the hand points a good deal higher than the line from the shoulder: LIFT, and then its wrist is straight
  const s = i ? -1 : 1, h = hands(me.b)[i], l = me.b.limbs.arm[i], A = l.L1 + l.L2, tip = .172 * h.size, d = [0, 1, 2].map(c => at[c] - sh[c]), far = hypot(...d) || 1, n = d.map(x => x / far); n[0] = s * clamp(s * n[0], -.50, .42); n[1] = clamp(n[1], -.32, .36); n[2] = max(n[2], .55); const w = unit([lerp(-s * .10, n[0], .85), lerp(0, n[1], .85) - .05, lerp(1, n[2], .85)]), R = clamp(far - GAP - tip, .30 * A, FAR * A); // not behind the shoulder, not above the head
  for (let c = 0; c < 3; c++) o.p[c] = sh[c] + w[c] * R; const F = unit([0, 1, 2].map(c => at[c] - o.p[c])); F[1] = clamp(F[1], -.35, .55); F[2] = max(F[2], .5); const f = unit([lerp(F[0], -s * .12, .3), lerp(F[1], .10, .3) + LIFT, lerp(F[2], .97, .3)]), N = [-s * .50, -.86, 0], e = N[0] * f[0] + N[1] * f[1] + N[2] * f[2]; palm(g, f, unit(N.map((x, c) => x - f[c] * e)), o.q); return o;
}
const marvel = {
  body: 'sit', calm: [[/^sit_chair_breathe_01$/, 1]],
  *make(me) {
    const R = dice(me.p.seed * 59 + 8), i = me.on.hand === 'right' || me.on.hand === 1 ? 1 : 0, T = 60, st = yield* course(me, R, T, { thighs: 1 }, { calm: [900, 900], first: 'thighs' }), a = st.line[0][1], pr = st.P.sit(a.trunk, a.feet), g = grip(me.b, i, 'loose'), sh = joint(pr, I.arm[i]), low = placed(pr, a.hands[i]), up = aim(me, i, g, sh, [0, sh[1] + .10 * me.b.k, sh[2] + .75], { p: [0, 0, 0], q: new Float64Array(4) }); yield;
    // How the elbow turns: worked out for the hand below, half-way and up, for something straight ahead.
    const half = { p: [0, 1, 2].map(c => (low[0][c] + up.p[c]) / 2 + [i ? -.015 : .015, .05, -.02][c] * me.b.k), q: Float64Array.from(low[1]) }, to = Float64Array.from(up.q); if (to.reduce((d, x, c) => d + x * half.q[c], 0) < 0) for (let c = 0; c < 4; c++) to[c] = -to[c]; round(half.q, to, .5); const base = { g, bone: -1, pole: [0, 0, 0], own: .5, el: null, under: 1 }; st.E = together(me, i, [{ pr, s: { ...base, p: low[0], q: low[1], g: a.hands[i].g } }, { pr, s: { ...base, ...half } }, { pr, s: { ...base, ...up } }], { free: .9 }); st.sh = sh; st.i = i; st.H[i] = new Rising(me, i, a.hands[i], g); return st;
  },
  at(me, S, st, t, time) {
    const { on, p } = me, { i, E, sh } = st, s = p.seed, r = value(on.rise, time), g = value(on.glad, time), f = smooth(r), h = st.H[i], l = p.look, v = l?.head ?? (Array.isArray(l) ? l : null), at = v ? inside(v[0], v[1], v[2]) : [0, sh[1] + .10 * me.b.k, sh[2] + .75];
    aim(me, i, h.g2, [sh[0], sh[1] + .012 * f, sh[2] + .030 * f], at, h.up); h.f = f; for (const [c, n] of [[0, 1], [1, 2], [2, 3]]) h.up.p[c] += .004 * drift(s + 60 + n, time * .8); h.L[0].s.el.turn = E[0] * (1 - f) * (1 - 2 * f) + E[1] * 4 * f * (1 - f) + E[2] * f * (2 * f - 1);
    sitting(me, S, st, turnOf(t, st.T), time); S.pitch += .035 * f + .015 * g; S.bend -= .03 * g; S.nod -= .03 * g; S[i ? 'aheadR' : 'aheadL'] = .16 * f; const a = S.arm[i]; if (f > .001) { a.keys = true; for (let n = 0; n < 4; n++) { a.fing[n] = .07 * f * drift(s + 70 + n, time * .55 + n * .2); a.fing[n + 4] = .08 * f * drift(s + 75 + n, time * .5); } a.fing[8] = .05 * f * drift(s + 80, time * .5); }
    if (g > .001) { S.wide = g; S.add = { browUpL: .85 * g, browUpR: .80 * g, browIn: .20 * g, jaw: .24 * g, lowerDown: .15 * g, upperUp: .14 * g, smileL: .46 * g, smileR: .42 * g, cheeks: .24 * g }; }
  },
};
export const ACTS = { marvel };
