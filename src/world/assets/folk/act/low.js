// Down on the knees and in a squat: on the heels, on one knee, squatting flat-footed, on the balls of the feet or on one heel, and what people do down there.
// Nothing here was captured. What must be so: knees, shins and insteps lie on the ground by everybody's own outline (touch.js) and stay there; the hips move on an arc about the knees; who sits on the heels has knees bent by
// about 150 degrees (Hemmerich et al. 2006: Asian adults reach 157 kneeling, most Europeans 150), ankles stretched; in a squat the hips are where the weight is over the feet, the back is round.
import { B } from '../rig.js'; import * as K from '../pose.js'; import { Track, dice, drift } from './track.js'; import { Hand, Gaze, spot, finish } from './hand.js'; import { TR, joint, pointOn } from './posture.js'; import { hands } from './grips.js'; import { unit } from './limbs.js'; import { turnOf } from './table.js'; import { ahead, ankle } from './solve.js'; import { Loose, shift, down } from './ground.js'; import { Flesh, judge } from './flesh.js';
const { I } = K, { sin, cos, sqrt, asin, min, max, abs, hypot, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), trunk = o => TR.map(n => o[n] ?? (n === 'head' ? 1 : 0)), KNEE = 1.4;

// ---- on the knees. low: { knees: [[x, z] or null, …], feet: [flat foot or null, …], kr, ar: how high the joints of knee and ankle lie, z0, f0: how steep the thighs stand (radians) with the hips on the heels }
// The hips follow from how steep the thighs stand: slot y of the trunk (TR) says how much steeper than at rest.
function kneeLegs(me, S, low) {
  const { L1, L2 } = me.b.limbs.leg[0], q = low.on, hx = (i => (i ? -1 : 1) * me.b.hipX), k0 = low.knees[q], dx = k0[0] - hx(q), r = sqrt(L1 * L1 - dx * dx), f = low.f0 + (S.y ?? 0); S.y = low.kr + r * sin(f); S.z += k0[1] - r * cos(f); S.roll += low.roll ?? 0; S.knees = low.on3 ??= [null, null];
  for (let i = 0; i < 2; i++) { const g = S.foot[i], sd = i ? -1 : 1, kn = low.knees[i]; if (kn) { const j = low.on3[i] ??= [0, 0, 0]; j[0] = kn[0]; j[1] = low.kr; j[2] = kn[1]; } if (!kn) { const l = low.feet[i]; g.set(...l.at); g.knee(...l.pole); continue; } const a = kn[0] + sd * low.in, z = kn[1] - sqrt(max(.01, L2 * L2 - (low.kr - low.ar) ** 2 - low.in ** 2)); g.set(a, z, 0, low.ar); g.free = true; g.limp = low.limp; g.knee(kn[0] - S.x - hx(i), low.kr - S.y, kn[1] - S.z); }
}
// On both knees, sitting on the heels.
export function heels(me, R) { const k = me.b.k, w = me.it.skirt ? -.012 : me.it.sex === 'f' ? R(.0, .04) : R(.03, .09); return { kind: 'heels', on: 0, put: kneeLegs, knees: [0, 1].map(i => [(i ? -1 : 1) * (me.b.hipX + w * k), 0]), feet: [null, null], kr: .055 * k, ar: .065 * k, in: -w * k * .55, limp: [1.32, .06, -.10, 0], f0: .5 }; }
// On one knee (q), the other foot flat before it.
export function oneKnee(me, R, q = R.chance(.6) ? 1 : 0) { const k = me.b.k, u = me.b.limbs.L / .826, o = 1 - q, sd = o ? -1 : 1, low = { kind: 'one', on: q, up: o, put: kneeLegs, knees: [null, null], feet: [null, null], kr: .055 * k, ar: .075 * k, in: -.01 * k, limp: [1.20, .04, 0, 0], f0: .75 }; low.knees[q] = [-sd * (me.b.hipX + R(.01, .04) * k), 0]; low.feet[o] = { at: [sd * R(.11, .15) * k, 0, sd * R(.08, .25), 0, 0], pole: [sd * .16, .8, .45], ahead: R(.05, .11) * u }; return low; }

// ---- in a squat. low: { feet: [[x, z, yaw, y, pitch], …], poles, on: the leg the hips sit on, d: from its ankle to the hip }
function squatLegs(me, S, low) {
  const c = low.on, l = low.feet[c], g = me.b.foot[c], e = ahead(g, l[4]), a = [l[0] + sin(l[2]) * e, ankle(g, l[4]), l[1] + cos(l[2]) * e], hx = S.x + (c ? -1 : 1) * me.b.hipX, h = S.y ?? 0; S.y = a[1] + sqrt(max(.0025, low.d ** 2 - (hx - a[0]) ** 2 - (S.z - a[2]) ** 2)) + h; S.roll += low.roll ?? 0; for (let i = 0; i < 2; i++) { S.foot[i].set(...low.feet[i]); S.foot[i].knee(...low.poles[i]); }
}
const folded = (me, deg) => { const { L1, L2 } = me.b.limbs.leg[0], a = PI - deg * PI / 180; return sqrt(L1 * L1 + L2 * L2 - 2 * L1 * L2 * cos(a)); };
export function squatting(me, R, how) {
  const k = me.b.k, q = R.chance(.5) ? 1 : 0, sd = q ? -1 : 1, g = me.b.foot[0]; void g; // q: the foot behind
  if (how === 'flat') { const w = R(.13, .18) * k, y = R(.32, .5); return { kind: 'flat', on: 0, put: squatLegs, up: null, feet: [0, 1].map(i => { const s = i ? -1 : 1; return [s * w, R(-.02, .02), s * y * R(.8, 1.2), 0, 0]; }), poles: [0, 1].map(i => [(i ? -1 : 1) * .62, .55, .75]), d: folded(me, 136) }; }
  if (how === 'balls') { const w = (me.it.skirt ? .055 : R(.07, .11)) * k, t = me.it.skirt ? sd * R(.10, .22) : 0; return { kind: 'balls', on: q, put: squatLegs, up: null, feet: [0, 1].map(i => { const s = i ? -1 : 1; return [s * w, (i === q ? -.04 : .05) * k, t + s * (me.it.skirt ? .04 : .22), 0, i === q ? -.95 : -.70]; }), poles: [0, 1].map(i => { const s = i ? -1 : 1; return [t * 1.4 + s * (me.it.skirt ? .02 : .34), .42, .9]; }), d: folded(me, 147) }; }
  return { kind: 'half', on: q, up: 1 - q, put: squatLegs, feet: [0, 1].map(i => { const s = i ? -1 : 1; return i === q ? [s * R(.07, .10) * k, -.17 * k, s * R(.0, .15), 0, -1.0] : [s * R(.10, .14) * k, R(.10, .15) * k, s * R(.1, .3), 0, 0]; }), poles: [0, 1].map(i => { const s = i ? -1 : 1; return i === q ? [s * .34, .20, .95] : [s * .26, .62, .75]; }), d: folded(me, 146) };
}

// The rest of the body over such legs. Shares of the body: de Leva 1996.
export class Low extends Loose {
  constructor(me, R, low) { super(me, R); this.low = low; this.hang = 6; this.own = { bend: R(-.03, .05), turn: R(-.06, .06), side: R(-.03, .03), nod: R(-.03, .05) }; if (low.knees) this.rest(); else { const pr = this.sit(this.easy()); low.feet.forEach((f, i) => { f[3] -= this.O.lowest(pr, ['foot' + 'LR'[i], 'toe' + 'LR'[i]]).y; }); } }
  sit(t) { return this.sat(t, () => this.sitting(t)); }
  sitting(t) { const go = () => this.me.probe({ ...t, work: 0 }, S => this.low.put(this.me, S, this.low)); if (this.low.knees) return go(); let pr = go(); for (let n = 0; n < 4; n++) { const e = this.weight(pr); if (abs(e) < .004) break; t.z = clamp((t.z ?? 0) - e * 1.2, -.34, .06); pr = go(); } return pr; }
  // How far the weight is ahead of the middle of the feet that carry it.
  weight(pr) { const z = n => pr.T[n * 3 + 2], F = this.low.feet, g = this.me.b.foot[0], mid = i => F[i][1] + cos(F[i][2]) * (F[i][4] < -.3 ? g.ball : .045 * this.k); let m = (z(B.head) + .02) * .069 + (z(B.spine2) + z(0)) * .2175; for (let i = 0; i < 2; i++) m += (z(I.arm[i]) + .13 * this.k) * .049 + (z(I.thigh[i]) + z(I.shin[i])) / 2 * .142 + (z(I.shin[i]) + z(I.foot[i])) / 2 * .057; return m / 1.002 - (mid(0) + mid(1)) / 2; }
  // Knees, shins and insteps on the ground, the hips on the heels.
  rest() {
    const { low, O, me } = this, k = this.k, S = i => 'LR'[i], on = [0, 1].filter(i => low.knees[i]); low.knees.forEach((q, i) => { if (q) q[1] = 0; });
    for (let n = 0; n < 6; n++) { const pr = this.sit(this.easy()), hi = this.sit(this.easy({ y: .35 })); let a = .02, b = .02; for (const i of on) { const kz = joint(pr, I.shin[i])[2], az = joint(pr, I.foot[i])[2]; for (const n of ['foot', 'toe', 'shin']) for (const q of O.by[n + S(i)] ?? []) { const p = O.at(pr, q), s = clamp((kz - p[2]) / (kz - az)); if (n !== 'shin' || s > .5) a = min(a, p[1]); if (n === 'shin' && s < .5) b = min(b, p[1], O.at(hi, q)[1] + .004); } } a += .004; b += .006; low.ar = max(.03 * k, low.ar - a); low.kr = max(.03 * k, low.kr - b); let m = max(abs(a), abs(b)); if (low.kind === 'heels') { const top = max(...on.map(i => O.farthest(pr, [0, 1, 0], ['foot' + S(i)]).d)), e = O.lowest(pr, ['pelvis']).y - (top - .026 * k); low.f0 = clamp(low.f0 - e / me.b.limbs.leg[0].L1, .30, .85); m = max(m, abs(e)); } if (m < .002) break; }
    // The hips at rest are where the caller put the person.
    const { L1 } = me.b.limbs.leg[0], z = L1 * cos(low.f0); for (const q of low.knees) if (q) q[1] = z; for (const f of low.feet) if (f) f.at[1] = z + f.ahead - me.b.foot[0].ball * .3; return this;
  }
  easy(more = {}) { const o = this.own, kind = this.low.kind, [p, l, b] = { heels: [.02, .04, .10], one: [.10, .06, .12], flat: [.30, .38, .40], half: [.16, .22, .30], balls: [.12, .20, .28] }[kind]; return { pitch: p, low: l, bend: b + o.bend, turn: o.turn, side: o.side, nod: o.nod - (p + l + b) * .55, z: this.z0 ?? 0, y: 0, ...more }; }
  // The trunk goes along with hands that go far down or ahead: it bends at the hips first, then in the back; kneeling the hips come up off the heels in the end.
  reach(t, L, share = .92) {
    const A = (this.L1 + this.L2) * share, kneel = !!this.low.knees; let pr = this.sit(t); for (let n = 0; n < 16; n++) {
      const D = [null, null], m = [0, 0]; for (const [i, w] of L) { const v = minus(w.q ? w.p : w, joint(pr, I.arm[i])), e = hypot(...v) - A; if (e > m[i]) { m[i] = e; D[i] = v; } } const g = max(...m) * 1.5; if (g < .0045) break; let sd = 0, tn = 0; for (const i of [0, 1]) if (D[i]) { const h = hypot(D[i][0], D[i][2]) || 1; sd -= D[i][0] / h * m[i]; tn += (i ? 1 : -1) * D[i][2] / h * m[i]; } // what both arms ask for together
      const lean = t.pitch + t.low; if (lean < 1.25) { t.pitch += g * .75; t.low = min(t.low + g * .38, .45); } t.bend = min(t.bend + g * .50, .66); if (kneel && lean > .95) t.y = min(t.y + g * .7, KNEE - this.low.f0); t.side = clamp(t.side + sd * 1.3, -.35, .35); t.turn = clamp(t.turn + tn * .75, -.45, .45); t.nod -= g * .55; pr = this.sit(t);
    } return pr;
  }
  // Bends down until arm i, nearly straight, stands on the ground ahead.
  stand_(t, i, { steep = .25, share = .955 } = {}) { const want = (this.L1 + this.L2) * share * cos(steep) + .034 * hands(this.me.b)[i].size, sd = i ? -1 : 1; let pr = this.sit(t); for (let n = 0; n < 14; n++) { const e = joint(pr, I.arm[i])[1] - want; if (e < .003) break; const g = e * 1.2; t.pitch += g * .8; t.low += g * .4; t.bend = min(t.bend + g * .3, .7); if (this.low.knees && t.pitch + t.low > .8) t.y = min(t.y + g * .4, KNEE - this.low.f0); t.side -= sd * g * .5; t.nod -= g * .6; pr = this.sit(t); } return pr; }

  // ---- postures
  // The forearm over the raised knee, if elbow and wrist can do that; or the hand on the thigh; or the arm hangs down between the knees.
  onKnee(pr, i, o) { const a = super.onKnee(pr, i, o), c = a.el && a.bone < 0 ? judge(this.me, new Flesh(this.me, pr), pr, i, a) : a.cost ?? 1e9; if (c < 1.8) return a; const L = [[c, a]]; if (a.bone < 0) { const b = this.lay(pr, i, this.R(.55, .8), { turn: this.R(.2, .7) }); L.push([b.cost + .1, b]); } const d = this.dangle(pr, i); L.push([d.cost + .3, d]); return L.sort((x, y) => x[0] - y[0])[0][1]; }
  dangle(pr, i) { return this.keep(() => this.dangling(pr, i)); }
  dangling(pr, i) { const sd = i ? -1 : 1, sh = joint(pr, I.arm[i]), A = this.L1 + this.L2, L = []; for (const x of [0, .10, .20, .30]) for (const z of [0, .15, .30, .45]) for (const r of [.80, .90]) for (const turn of [-.6, .3, 1.2]) { const d = unit([-sd * x, -1, z]), w = plus(sh, d, A * r); if (w[1] < .13 * this.k) continue; const s = spot(this.me, i, { g: 'rest', at: [0, 0, 0], F: unit([-sd * x * .5, -1, z * .5 + .12]), N: [-sd * cos(turn), 0, -sin(turn)], sh, own: .3, under: true, loose: [] }); s.p = w; L.push([s, abs(x - .15) + abs(z - .25)]); } return this.best(pr, i, L, { up: 6 }); }
  // Hands on the thighs.
  thighs() { const { R } = this, t = this.easy({ prop: .3 }), u = [R(.45, .8), R(.45, .8)], v = [R(.15, .7), R(.15, .7)], up = this.low.up; return this.nearer(t, () => { const pr = this.sit(t); return { kind: 'thighs', trunk: t, hands: [0, 1].map(i => i === up ? this.onKnee(pr, i) : this.lay(pr, i, u[i], { turn: v[i] })) }; }); }
  // Forearms over the raised knees, hands hanging before them.
  over() { return { ...this.overKnees(), kind: 'over' }; }
  overKnees() { const { R } = this, t = this.easy({ prop: .7 }), up = this.low.up == null ? [0, 1] : [this.low.up]; let pr = this.sit(t); for (let n = 0; n < 9; n++) { const e = max(...up.map(i => far(joint(pr, I.arm[i]), plus(joint(pr, I.shin[i]), [0, .09 * this.k, -.09 * this.k])))) - this.L1; if (e < .004) break; t.pitch += e * .5; t.low += e * .4; t.bend += e * .5; t.nod -= e * .8; pr = this.sit(t); } return { kind: 'over', trunk: t, hands: [0, 1].map(i => up.includes(i) ? this.onKnee(pr, i) : this.lay(pr, i, R(.5, .75), { turn: R(.2, .7) })) }; }
  // Elbows on the knees, hands folded.
  clasped() { const a = this.elbows('clasp'), pr = this.sit(a.trunk), [l, r] = a.hands.map(h => pointOn(pr, h.el.bone, h.el.at)); return far(l, r) > this.L2 * 1.45 ? this.over() : a; } // knees too far apart for hands to meet before them
  // Fingertips of one hand on the ground, the other arm on its knee.
  touch(i = this.low.kind === 'half' || this.low.kind === 'one' ? 1 - this.low.up : this.R.chance(.6) ? 1 : 0) {
    const { R, me } = this, sd = i ? -1 : 1, t = this.easy({ prop: .8 }), at = [sd * R(.10, .20) * this.k, .012, R(.34, .44) * this.k + (this.low.knees ? .12 : 0)], { pr, s } = this.get(t, i, plus(at, [0, .10, -.02]), sh => { const L = []; for (const turn of [-.5, 0, .5, 1.0, 1.5]) for (const b of [.15, .5, .9]) { const h = [-sd * sin(turn), 0, cos(turn)], one = loose => spot(me, i, { g: 'claw', at, F: unit(plus([0, -1, 0], h, b)), N: unit(plus([0, -b, 0], h, -1)), sh, own: .3, under: true, loose }); L.push([one([]), abs(turn - .4) * .2, () => one([[[0, 1, 0], .3]])]); } return L; }, { share: .95 }); const o = 1 - i, H = []; H[i] = s; H[o] = this.low.up === o || this.low.up == null ? this.onKnee(pr, o) : this.lay(pr, o, R(.5, .8), { turn: .4 }); return { kind: 'touch', trunk: this.last, hands: H, look: at };
  }
  // Something small and low before the knees, worked at with both hands: one holds, the other does. on.work: how high it is, on.reach: how far ahead.
  work() {
    const { R, me } = this, k = this.k, { knees, up } = this.low, y = me.on.work ?? R(.08, .16) * k, z = me.on.reach ?? (knees ? me.b.limbs.leg[0].L1 * cos(this.low.f0) + R(.16, .22) * k : R(.36, .42) * k), x = up == null ? 0 : (up ? 1 : -1) * .07 * k, w = [x, y, z], t = this.easy({ prop: .6 }), q = R.chance(.2) ? 0 : 1, at = i => [x + (i ? -1 : 1) * (i === q ? .016 : .030) * k, y + (i === q ? .012 : 0), z + (i === q ? -.006 : .004)];
    const list = (i, sh) => { const sd = i ? -1 : 1, L = []; for (const turn of [.2, .7, 1.2]) for (const dip of [.35, .8, 1.4]) for (const roll of [-.5, 0, .6]) { const F = unit([-sd * sin(turn), -dip, cos(turn)]), N = unit([-sd * (.35 + roll), -1, -.25]), one = loose => spot(me, i, { g: 'pinch', at: at(i), F, N, sh, own: .4, under: true, loose }); L.push([one([]), abs(roll) * .3, () => one([[[0, 1, 0], .3], [F, .3]])]); } return L; };
    let pr, s = [0, 1].map(i => plus(at(i), [(i ? -1 : 1) * .05, .11, -.07])); for (let n = 0; n < 3; n++) { pr = this.reach(t, s.map((p, i) => [i, p]), .93); if (n < 2) s = [0, 1].map(i => this.keep(() => this.rank(pr, i, list(i, joint(pr, I.arm[i])), 1)[0][0])); } const hands = [0, 1].map(i => this.keep(() => this.best(pr, i, list(i, joint(pr, I.arm[i])))));
    // A thing is turned, tried, looked at: small strokes of a third to two thirds of a second with pauses between them.
    const vary = (i, far_) => { const a = at(i), h = hands[i], c = new Float64Array(4), g = new Float64Array(4); K.about(c, 0, 1, 0, R(-.4, .4) * far_); K.mul(g, 0, c, 0, h.q, 0); return spot(me, i, { g: h.g, q: g, at: [a[0] + R(-.030, .030) * far_ * k, a[1] + R(0, .030) * far_, a[2] + R(-.022, .022) * far_ * k], own: h.own, pole: h.pole, under: true }); };
    const play = (st, t0, t1) => { for (const i of [0, 1]) { let u = t0 + R(.1, .6); const d = () => i === q ? R(.32, .62) : R(.5, .9); while (u < t1 - 1.7) { st.H[i].to(u, d(), vary(i, i === q ? 1 : .4)); u += i === q ? (R.chance(.25) ? R(1.2, 2.6) : R(.5, 1.1)) : R(1.4, 4); } st.H[i].to(t1 - .75, .55, hands[i]); } };
    return { kind: 'work', trunk: { ...t }, hands, look: w, play };
  }
  get(t0, i, w, places, o) { const r = super.get(t0, i, w, places, o); this.last = r.t; return r; }
}
const calm = (me, S, st, t, time) => { const u = turnOf(t, st.T); down(me, S, st, u, time); st.gaze.play(S, u); };
const rounds = (pick, menu, look) => ({ body: 'ground', *make(me) { const R = dice(me.p.seed * 103 + 11), T = R(130, 200), kind = me.on.posture ?? pick(me, R), low = kind === 'heels' ? heels(me, R) : kind === 'one' ? oneKnee(me, R) : squatting(me, R, kind), D = new Low(me, R, low); yield; const st = yield* course(me, R, T, D, menu(D, me)); if (look) look(me, R, st); return finish(st, st.T); }, at: calm });
// A round through postures of D.
function* course(me, R, T, D, menu, calm = [12, 34]) {
  const names = Object.keys(menu), pick = not => { const L = names.filter(n => n !== not || names.length < 2); let r = R() * L.reduce((s, n) => s + menu[n], 0); for (const n of L) if ((r -= menu[n]) <= 0) return n; return L[0]; }; let a = yield* D.choose(() => names.find(n => n !== 'work') ?? names[0]); const gz = new Gaze(null), st = { T, D, low: D.low, tr: new Track(trunk(a.trunk)), H: [0, 1].map(i => new Hand(me, i, a.hands[i])), line: [[0, a]], gaze: gz }, a0 = a; let t = R(.4, .9) * calm[0];
  while (t < T - calm[0] * .8) { yield; const b = yield* D.choose(() => pick(a.name)), stay = R(...calm); st.line.push([t, b]); if (b.look) gz.to(t - .2, b.look, .75, 1.2); const e = shift(R, st, t, a, b); b.play?.(st, e, e + stay); if (b.look) gz.to(e + stay * (b.play ? 1 : R(.2, .8)), null); t = e + stay; a = b; }
  if (a !== a0) { const s = max(t - calm[0] * .5 * (a.play ? 0 : 1), T - 4); st.line.push([s, a0]); const e = shift(R, st, s, a, a0); st.T = max(T, e + .2); } return st;
}
const kneel = rounds((me, R) => me.it.skirt ? 'heels' : R.pick('heels', 'heels', 'one'), D => D.low.kind === 'heels' ? { thighs: 3, work: 4, touch: 1 } : { thighs: 1, over: 2, work: 3, touch: 1 });
const squat = rounds((me, R) => me.it.skirt ? 'balls' : me.it.child ? R.pick('flat', 'flat', 'half') : R.pick('half', 'half', 'balls', 'flat'), D => D.low.kind === 'balls' && D.s.skirt ? { thighs: 1 } : { over: 4, clasped: 2, touch: 1.5, work: 1.5 });
export const ACTS = { kneel, squat };
void Gaze; void drift; void asin;
