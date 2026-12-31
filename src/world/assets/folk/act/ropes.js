// Up and down the main cable of a bridge, between the two hand ropes that run along it.
//   crowd.addWalker({ variant, path, ground: null, lane: 0, half: .01, pause: 0, carry: 'ropes', on: { ropes: [1.10, .42], r: .012, speed: .5, step: .41, sag } })
//     path    points on top of the round cable, as steep as it is; two points above one another are a step up or down, as at the edge of a cast band
//     ropes   how far straight above the top of the cable and how far to each side of it the ropes run, metres; r: half their thickness
//     speed   metres a second along the cable; step: metres from one foot to the next along it
//     sag     (x, z) → so many metres lower the ropes hang there; left out: they run along with the path
// One hand always holds. It stays where it is on its rope while the body goes by, and with the step of the leg on the other side it slides on ahead, loosely closed, without ever letting go. So arms and legs go crosswise, as they do when people walk.
// The knees stay soft, the trunk leans back a little on the way down, the eyes are on the cable four or five metres ahead.
import * as K from '../pose.js'; import { B, MOVED } from '../rig.js'; import { S, reach, inside, spin } from './solve.js'; import { grip } from './grips.js'; import { Hand, spot } from './hand.js'; import { scan, together } from './flesh.js'; import { drift, smooth } from './track.js'; import { joint } from './posture.js'; import { Load } from './carry.js'; import { unit } from './limbs.js';
const { I } = K, { sin, cos, hypot, PI, max } = Math, D = PI / 180, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, NODES = [-1, -.5, 0, .5, 1], AT = {}, QF = new Float64Array(4), Q1 = new Float64Array(4), V = new Float64Array(3), ON = f => f.turning ? 0 : 1;
// How much each of NODES counts at x, for the curve of the fourth degree through what is known there.
const PART = new Float64Array(5), weigh = x => { const a = x + 1, b = x + .5, c = x - .5, d = x - 1; PART[0] = b * x * c * d / 1.5; PART[1] = -a * x * c * d / .375; PART[2] = a * b * c * d / .25; PART[3] = -a * b * x * d / .375; PART[4] = a * b * x * c / 1.5; };
const frame = v => { const Y = unit(v), Z = unit([0, 1, 0].map((u, c) => u - Y[c] * Y[1])); return [Y, Z]; };
class Ropes extends Load {
  constructor(C, p, q) {
    super(C, p, q); const { R, me } = this, { on } = me, b = p.b, k = b.k, w = p.w; [this.high, this.aside] = on.ropes ?? [1.10, .42]; this.sag = on.sag ?? null; const st = w.st = { ...w.st, steep: 1, speed: on.speed ?? .5, width: R(.12, .15) * k, toe: w.st.toe * .8, lane: 0, half: .01 }; w.L0 = (on.step ?? .41) * R(.97, 1.03); void st; this.lead = R(.145, .175) * k; this.back = R(2, 4) * D; this.eye = { v: 1, head: [0, 0, 0] };
    // How steep it is in the middle of the way, how long a step is there as the map has it, and a body with soft knees over it.
    const { Y: H, S: s0, n } = w.routes[0], g = (H[n - 1] - H[0]) / (s0 * (n - 1)), c = 1 / hypot(1, g), half = this.half = w.L0 * c / 2, pr = this.stoop(clamp(Math.abs(g)) * .13 + .02), G = grip(b, 0, 'bar', on.r ?? .012), steep = [0, g, 1], [Y, Z] = frame(steep); this.rel = [];
    { const sh = joint(pr, I.arm[0]), far = z => hypot(this.aside - sh[0], this.high + g * z - sh[1], z - sh[2]) - .050 * k; while (this.lead > -.10 && far(this.lead + half) > .90 * this.A[0]) this.lead -= .015; } // as far ahead as the arm is long: less for small people and where the way is flatter
    for (const i of [0, 1]) {
      const s = i ? -1 : 1, gr = i ? grip(b, 1, 'bar', on.r ?? .012) : G, sh = joint(pr, I.arm[i]), at = NODES.map(x => { const z = this.lead + x * half; return [s * this.aside, this.high + g * z, z]; }), place = (j, a, loose) => spot(me, i, { g: gr, at: at[j], Y, Z, roll: a, sh, own: .4, under: true, loose: loose ? [[Y, .5], [Z, .32], [unit([Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]]), .22]] : [] });
      let a0 = 0, c0 = 1e9; for (let a = -PI; a < PI; a += PI / 12) { let c = 0; for (const j of [0, 2, 4]) c += scan(me, pr, i, place(j, a), { steps: 16 }).low; if (c < c0) { c0 = c; a0 = a; } } // one way to lie on the rope that suits the whole stretch; from there every moment turns a little as its wrist likes it
      const L = NODES.map((_, j) => place(j, a0, true)), E = together(me, i, L.map(s => ({ pr, s })), { free: .5, up: 2 }), f = K.basis(QF, ...Y, ...Z) ?? QF, inv = [-f[0], -f[1], -f[2], f[3]]; this.rel[i] = { E: [...E], q: L.map(({ q }) => { const o = new Float64Array(4); K.mul(o, 0, inv, 0, q, 0); return o; }) }; const Q = this.rel[i].q; for (let j = 1; j < Q.length; j++) if (Q[j].reduce((d, x, c) => d + x * Q[j - 1][c], 0) < 0) for (let c = 0; c < 4; c++) Q[j][c] *= -1;
      this.H[i] = new Hand(me, i, { ...L[2], q: new Float64Array(4), p: [0, 0, 0], el: { bone: -1, at: [0, 0, 0], turn: E[2] } });
    }
  }
  stoop(low) { const { b } = this.me, L = new Float64Array(MOVED * 4); for (let i = 3; i < L.length; i += 4) L[i] = 1; this.hold(L); K.forward(b, L, 0, b.pelvisY - low * b.k, 0, 0); return { T: Float64Array.from(K.T), Q: Float64Array.from(K.Q) }; }
  hold(L) { const a = -this.back; for (const [i, m] of [[B.spine, .4], [B.spine1, .35], [B.spine2, .25]]) spin(L, i, 1, 0, 0, a * m); }
  before(C, p, L, s, time) {
    this.hold(L); spin(L, B.spine1, 0, 0, 1, 1.0 * D * drift(this.s + 3, time * .4)); if (p.look && p.look !== this.eye) return;
    const [, , A] = s.F, R = A.way; if (!R) return; R.at(A.d + (s.p - .5) * 2 * this.half + 4.4 + .5 * drift(this.s + 5, time * .21), AT); const e = this.eye.head, a = .35 * drift(this.s + 6, time * .17); e[0] = AT.x + cos(AT.w) * a; e[1] = AT.y + .1; e[2] = AT.z - sin(AT.w) * a; p.look = this.eye;
  }
  after(C, p, b, L, s) {
    const [, P, A, N] = s.F, u = s.p, on = ON(P) * (1 - u) * (1 - u) * .5 + ON(A) * (.5 + u - u * u) + ON(N) * u * u * .5; this.miss = 0; if (on < .002 || !A.way) return; S.reset(); const R = A.way, f = smooth(clamp((u - .14) / .80)), here = A.d + (u - .5) * (u < .5 ? A.d - P.d : N.d - A.d), cy = cos(p.yaw), sy = sin(p.yaw);
    for (const i of [0, 1]) {
      const d = (A.side === i ? lerp(ON(P) ? P.d : A.d, ON(N) ? N.d : A.d, f) : A.d) + this.lead, x = clamp((d - this.lead - here) / this.half, -1.25, 1.25), h = this.H[i], o = h.L[0].s, r = this.rel[i], a = i ? -1 : 1; R.at(d, AT); const t = [sin(AT.w), AT.g, cos(AT.w)], [Y, Z] = frame([cy * t[0] - sy * t[2], t[1], sy * t[0] + cy * t[2]]), X = AT.x + cos(AT.w) * a * this.aside, W = AT.z - sin(AT.w) * a * this.aside, at = inside(X, AT.y + this.high - (this.sag?.(X, W) ?? 0), W); K.basis(QF, ...Y, ...Z);
      Q1.fill(0); weigh(x); let turn = 0; for (let j = 0; j < 5; j++) { const w = PART[j], q = r.q[j]; for (let c = 0; c < 4; c++) Q1[c] += q[c] * w; turn += r.E[j] * w; } const n = 1 / hypot(...Q1); for (let c = 0; c < 4; c++) Q1[c] *= n; K.mul(o.q, 0, QF, 0, Q1, 0); o.el.turn = turn; const v = o.g.at3 ?? o.g.lp; K.rot(o.q, 0, v[0], v[1], v[2], V); for (let c = 0; c < 3; c++) o.p[c] = at[c] - V[c]; h.play(S, 0, on); reach(p, b, S, L, i); this.miss = max(this.miss, S.arm[i].miss * on);
    }
  }
}
export const LOADS = { ropes: (C, p, q) => new Ropes(C, p, q) };
