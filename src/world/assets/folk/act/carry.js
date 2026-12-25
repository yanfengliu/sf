// What walkers have in both hands: a crate before the belly. (What they push: push.js)
// Each load is thought out once for its bearer, on a body that stands as it will while it carries: where the thing is, which way each hand lies on it (the one that costs the wrist least) and how the elbow is turned. On the way the
// thing goes with the trunk as one piece and the hands go with it, so nothing slips in the grip; legs and hips stay those of the walk (walk.js).
import * as K from '../pose.js'; import { B, MOVED } from '../rig.js'; import { S, stand, reach, things, spin, pointAt, heading } from './solve.js'; import { grip } from './grips.js'; import { Hand, spot } from './hand.js'; import { Flesh, scan, settle } from './flesh.js'; import { dice, drift } from './track.js'; import { joint } from './posture.js'; import { within, placed } from './work.js'; import { CRATE } from './goods.work.js';
const { I } = K, { sin, cos, max, asin, atan2, sqrt, hypot, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, D = PI / 180, NONE = Float64Array.of(0, 0, 0, 1), V = new Float64Array(3), up = (L, i, a) => spin(L, i, 1, 0, 0, a);
// Who carries goes a little slower, with somewhat shorter steps set a little wider.
export const going = (p, s) => { const [, a, b, c] = s.F; return ease(.15, .75, (hypot(b.x - a.x, b.z - a.z) * (1 - s.p) + hypot(c.x - b.x, c.z - b.z) * s.p) / p.w.L0); }; // how much somebody walks (1) or stands (0): by the length of the step
export const slower = (p, v, l, wide) => { const w = p.w, st = w.st = { ...w.st }; st.speed *= v; st.width += wide * p.b.k; w.L0 *= sqrt(v) * l; };
export class Load {
  constructor(C, p, q) { const b = p.b; this.me = { p, b, C, on: { ...q?.on }, it: p.v.it, fit: C.acts.fits(p), def: {} }; this.R = dice(p.seed * 173 + 61); this.s = p.seed; this.H = []; this.rel = []; this.miss = 0; this.arms = [0, 1]; this.A = b.limbs.arm.map(l => l.L1 + l.L2); }
  // The body that everything is thought out with; raised: both thighs come forward so far.
  probe(raised = 0) { const { b } = this.me, L = new Float64Array(MOVED * 4); for (let i = 3; i < L.length; i += 4) L[i] = 1; this.hold(L); for (const i of I.thigh) up(L, i, -raised); K.forward(b, L, 0, b.pelvisY - .02 * b.k, 0, 0); stand(0, 0, 0, 0); return { T: Float64Array.from(K.T), Q: Float64Array.from(K.Q) }; }
  // Hand i round a bar at `at`; L: the ways it may lie, [where the thumb points, a direction across, what that costs]. f: the frame of the thing.
  take(pr, i, f, g, at, L) {
    const { me } = this, sh = joint(pr, I.arm[i]); let best = null, c = 1e9; for (const [Y, Z, fee] of L) for (let n = 0; n < 24; n++) { const s = spot(me, i, { g, at, Y, Z, roll: n / 12 * PI, sh, own: .4, under: true, loose: [] }), h = scan(me, pr, i, s, { steps: 16 }), v = h.low + fee + (max(0, h.D0 - this.A[i] * .95) / .01) ** 2; if (v < c) { c = v; best = s; } }
    const s = settle(new Flesh(me, pr), scan(me, pr, i, best)); this.rel[i] = within(f, s); this.H[i] = new Hand(me, i, { ...s, q: new Float64Array(4), p: [0, 0, 0] }); return s;
  }
  // Both hands on the thing, which has the attitude q and its middle at `at`.
  hands(p, b, L, at, q) { this.miss = 0; for (let i = 0; i < 2; i++) { const h = this.H[i]; placed(at, q, this.rel[i], h.L[0].s); h.play(S, 0); reach(p, b, S, L, i); this.miss = max(this.miss, S.arm[i].miss); } }
}

// ---- a crate, held by its two ends against the belly
// Whoever has 14 kg before the belly leans back, standing more than walking (Anderson et al. 2007, A biomechanical analysis of anterior load carriage, Ergonomics 50). By how much follows from the balance: some 8 kg, .30 m ahead of the body,
// are weighed up by a trunk leaning back by about 5 degrees and hips that stay 2 cm behind. Hips and shoulders turn less against each other, and the crate rises and falls with the hips, a little less than they do.
const QF = new Float64Array(4), Q1 = new Float64Array(4), Q2 = new Float64Array(4), P0 = [0, 0, 0], AT = [0, 0, 0], AHEAD = new Float64Array(12), SOFT = 700;
class Crate extends Load {
  constructor(C, p, q) {
    super(C, p, q); const { R, me } = this, b = p.b, z = this.size = clamp(b.H / 1.75, .74, 1); this.back = R(4, 6.5) * D; this.set = .018 * b.k; slower(p, .96, .95, .012); const full = R.pick('fruit', 'greens', 'loaves'), id = R.chance(.6) ? 'crate' : 'bin'; this.full = me.on.full ?? full; this.id = me.on.box ?? id; this.tint = me.on.tint ?? 0;
    // Its handles a hand below the elbows. The thighs come up by 26 to 29 degrees at every step (measured on these bodies) and need their room: whoever is built that way holds it higher, then with its bottom farther off than the rim, and at last away from the body as long as they walk.
    const pr = this.probe(), f = new Flesh(me, pr), f2 = new Flesh(me, this.probe(28 * D)), y0 = R(.574, .590), t0 = R(2, 4) * D; let y, t, H, front, short = 1, tan; for (let n = 0; n < 6 && short > .001; n++) {
      y = b.H * (y0 + n * .006); H = [0, .33, .67, 1].map(u => y - u * CRATE.deep * z); front = H.map(h => [-.06, 0, .06].map(x => f.front(x * b.k, h))); const legs = H.map(h => max(...[.05, .09, .13].map(x => f2.front(x * b.k, h, 0, 'legs')))), touch = L => max(...H.map((h, j) => max(...[L[j]].flat()) + (h - y) * tan)); for (t = t0; ; t += .75 * D) { tan = sin(t) / cos(t); short = touch(legs) - touch(front); this.far = touch(front); if (short < .001 || t > 7 * D) break; }
    } const at = [0, y, this.far + (this.off = clamp(short, 0, .03)) + CRATE.z * z / cos(t) + .001]; this.y = y; this.tip = t; this.low = y - CRATE.deep * z / 2; this.block = [[0, (CRATE.x + .012) * z], [(CRATE.top - CRATE.deep) / 2 * z, (CRATE.top + CRATE.deep) / 2 * z], [0, CRATE.z * z]];
    // What it rests against: twelve points of the belly, each fixed to the bone that moves it there.
    const J = [B.pelvis, B.spine, B.spine1].map(c => [c, pr.T[c * 3 + 1]]); this.belly = H.flatMap((h, j) => { const c = (J.findLast(e => e[1] <= h + .02) ?? J[0])[0], q = pr.Q.slice(c * 4, c * 4 + 4); q[0] *= -1; q[1] *= -1; q[2] *= -1; return [-1, 0, 1].map((e, n) => { K.rot(q, 0, e * .06 * b.k, h - pr.T[c * 3 + 1], front[j][n] - pr.T[c * 3 + 2], V); return [c, V[0], V[1], V[2]]; }); });
    const F = [at, [0, cos(t), -sin(t)], [0, sin(t), cos(t)]]; for (const i of [0, 1]) this.take(pr, i, F, grip(b, i, 'rim', CRATE.r * z), [(i ? -1 : 1) * CRATE.x * z, y, at[2] - .03 * z + R(-.015, .015)], [[[0, 0, 1], [0, 1, 0], 0], [[0, 0, -1], [0, 1, 0], .8]]);
  }
  // go: how much of it is walking.
  hold(L, go = 1) { const a = this.back * (1.35 - .35 * go); up(L, B.spine, -a * .45); up(L, B.spine1, -a * .35); up(L, B.spine2, -a * .20); up(L, B.neck, a * .45); up(L, B.head, a * .35); }
  before(C, p, L, s, time) { for (const i of [B.spine, B.spine1, B.spine2]) K.mix(L, i * 4, L, i * 4, NONE, 0, .45); this.hold(L, going(p, s)); up(L, B.spine1, .6 * D * drift(this.s + 3, time * .3)); }
  after(C, p, b, L, s, time) {
    S.reset(); const q = B.spine * 4; K.rot(K.Q, q, 0, 0, 1, V); const h = heading(V[0], V[1], V[2]), w = .6 * atan2(h[0], h[2]), sw = sin(w), cw = cos(w), st = sin(this.tip), ct = cos(this.tip), half = CRATE.z * this.size + .001; K.rot(K.Q, B.spine1 * 4, 1, 0, 0, V); const r = .4 * asin(clamp(V[1], -1, 1)) + .4 * D * drift(this.s + 8, time * .5);
    // It turns less than the belly does, and lies against whatever stands out most just then.
    let x = 0, y = 0, far = -9; for (let n = 0; n < 12; n++) { const [c, u, v, e] = this.belly[n]; pointAt(c, u, v, e, P0); x += P0[0] / 12; y += P0[1] / 12; const d = AHEAD[n] = P0[2] + (P0[0] * sw * ct + (P0[1] - this.y) * st + half) / (ct * cw); if (d > far) far = d; } let e = 0; for (let n = 0; n < 12; n++) e += Math.exp(SOFT * (AHEAD[n] - far)); AT[0] = x * .7; AT[1] = this.y + (y - this.low) * .85; AT[2] = far + Math.log(e) / SOFT - .001 + this.off * going(p, s);
    K.about(QF, 0, 1, 0, w); K.about(Q1, 1, 0, 0, -this.tip); K.mul(Q2, 0, QF, 0, Q1, 0); K.about(Q1, 0, 0, 1, r); K.mul(QF, 0, Q2, 0, Q1, 0); K.rot(QF, 0, 0, 1, 0, V); const Y = [V[0], V[1], V[2]]; K.rot(QF, 0, 0, 0, 1, V); const Z = [V[0], V[1], V[2]]; K.basis(QF, ...Y, ...Z); this.hands(p, b, L, AT, QF); this.frame = [AT, Y, Z]; S.put(this.id, AT, Y, Z, this.tint, this.size); if (this.full !== 'none') S.put(this.full, AT, Y, Z, 0, this.size); things(p, S);
  }
}
export const LOADS = { box: (C, p, q) => new Crate(C, p, q) };
