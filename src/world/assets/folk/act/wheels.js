// People on wheels: at the steering wheel of a car. (Bicycles and scooters: riding.js)
import { COUNT } from '../rig.js'; import * as K from '../pose.js'; import { dice, drift } from './track.js'; import { Hand, Gaze, spot, finish } from './hand.js'; import { joint } from './posture.js'; import { Loose } from './ground.js'; import { Flesh } from './flesh.js'; import { turnOf } from './table.js'; import { ankle, ahead, W } from './solve.js';
const { I } = K, { sin, cos, min, max, sqrt, hypot, abs } = Math, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = v => { const l = 1 / (hypot(v[0], v[1], v[2]) || 1); return [v[0] * l, v[1] * l, v[2] * l]; }, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;

// ---- driving a car
// Everything is planned as it stands in the car: seat, wheel, pedals. Hips lie as far forward as arms ask for (people move the seat), the trunk leans back as long as the elbows stay well bent, the heels are on the floor in front of the pedals.
// Eyes are on the road for some seconds at a time; then a look into a mirror, or to a side as at a crossing. Hands go a little to and fro with the rim and never let go.
const RIM = .0145, wheelOf = me => { const [h, z, w] = me.on.wheel, a = me.on.tilt ?? .42; return { c: [0, me.drop + h, z], R: w / 2, U: [0, cos(a), sin(a)], N: [0, sin(a), -cos(a)] }; }; // U: up along the wheel, whose upper edge leans away from the driver; N: towards the driver
// Hand i on the rim, a above the middle of its side (0: nine or three o'clock, .5: ten and two): the thumb up along it, the fingers round it from outside.
const onRim = (me, w, pr, i, a) => { const sd = i ? -1 : 1, out = plus([sd * cos(a), 0, 0], w.U, sin(a)), along = plus([-sd * sin(a), 0, 0], w.U, cos(a)); return spot(me, i, { g: 'wheel', r: RIM, at: plus(w.c, out, w.R), Y: along, F: unit(plus(out.map(x => -x * .45), w.N, -.9)), sh: joint(pr, I.arm[i]), own: .5, pole: [sd * .35, -.3, 0], loose: [[along, 1.3], [w.N, .20], [out, .20]], under: true }); };
const drive = {
  body: 'sit', *make(me) {
    const R = dice(me.p.seed * 151 + 43), T = R(70, 110), D = new Loose(me, R), w = wheelOf(me), k = me.b.k, l = me.b.limbs.leg[0], g = me.b.foot, H = me.drop + me.rise, A = me.b.limbs.A, st = { T, w }, tall = clamp((me.b.H - 1.6) / .3), base = R(.0, .28) + .25 * tall, up = [base + R(-.10, .10), base + R(-.10, .10)];
    // Feet: the right one on the gas, the left one beside the pedals.
    st.feet = [[R(.10, .15), R(.42, .54), .16], [-R(.07, .11), R(.55, .68), -.06]].map(([x, pitch, yaw], i) => { const y = ankle(g[i], pitch), far = (l.L1 + l.L2) * R(.84, .88); return [x * k, sqrt(max(.04, far * far - (H - y) ** 2)) - ahead(g[i], pitch), yaw, pitch]; }); D.sit = t => me.probe({ ...t, work: 0 }, S => feet(S, st, 0));
    const t = st.t = { pitch: -R(.10, .17), bend: R(.02, .08), nod: .06, turn: R(-.02, .02), side: R(-.03, .03), z: R(.01, .03) }; let pr = D.sit(t);
    for (let n = 0; n < 12; n++) { let e = 0; for (const i of [0, 1]) { const s = joint(pr, I.arm[i]), p = onRim(me, w, pr, i, up[i]).p; e = max(e, hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]) - A * .925); } if (e < .003) break; const z = min(e * .5, .075 - t.z); t.z += z; t.pitch += (e - z) * 1.1; t.bend += (e - z) * .7; t.nod -= (e - z) * .4; pr = D.sit(t); }
    yield; const f = new Flesh(me, pr); st.H = []; for (const i of [0, 1]) { const s = yield* D.slowly(() => D.best(pr, i, [-.12, 0, .12].map(d => [onRim(me, w, pr, i, up[i] + d), abs(d) * .3]), { up: .5 })); st.H[i] = new Hand(me, i, s); st.H[i].flesh = f; } st.P = st.H.map(h => ({ p: [...h.now.p], q: Float64Array.from(h.now.q) }));
    const eye = me.lips + .06 * k, road = () => [R(-1.2, 1.2), eye - R(.4, 1.4), R(22, 40)], G = st.gaze = new Gaze(road(), .93, .5); let c = R(2, 5); // what is left of the share is the head's own wandering: little of it at the wheel
    while (c < T - 6) { const what = R.pick('road', 'road', 'mid', 'left', 'right', 'sideL', 'sideR'), [p, share, stay] = { road: [road(), .93, 0], mid: [[-.36, eye + .10, .50], .45, R(.5, .9)], left: [[.62, eye - .20, .62], .45, R(.5, .9)], right: [[-1.05, eye - .20, .75], .5, R(.5, .9)], sideL: [[9, eye - .3, 5], .8, R(.9, 2)], sideR: [[-9, eye - .3, 6], .8, R(.9, 2)] }[what]; G.to(c, p, share, .5); if (stay) G.to(c + stay, road(), .93, .5); c += stay + R(2.6, 6); }
    return finish(st, T);
  },
  at(me, S, st, t, time) {
    const u = turnOf(t, st.T), s = me.p.seed, q = st.t, go = .055 * drift(s + 5, time * .35) + .025 * drift(s + 6, time * 1.1); S.work = 0; S.stay = .85; S.quiet = .8; S.still = .15; S.help = 0; S.x = .004 * drift(s + 1, time * .5); S.z = q.z; S.pitch = q.pitch + .008 * drift(s + 2, time * .4); S.bend = q.bend; S.nod = q.nod; S.turn = q.turn + .06 * go; S.side = q.side + .014 * drift(s + 3, time * .45); feet(S, st, .05 * drift(s + 7, time * .3)); st.gaze.play(S, u);
    st.H.forEach((h, i) => { rolled(st.P[i], st.w, go, h.L[0].s); h.play(S, u); }); if (me.on.lean) S.done = tipped;
  },
};
const feet = (S, st, gas) => { for (let i = 0; i < 2; i++) { const [x, z, yaw, pitch] = st.feet[i], sd = i ? -1 : 1; S.foot[i].set(x, z, yaw, .002, pitch - (i ? gas : 0)).knee(sd * .22, .85, .5); } };
// A place on the rim, gone round with it by an angle.
const Q0 = new Float64Array(4), VO = new Float64Array(3); export const rolled = (P, w, a, o) => { K.about(Q0, w.N[0], w.N[1], w.N[2], a); K.rot(Q0, 0, P.p[0] - w.c[0], P.p[1] - w.c[1], P.p[2] - w.c[2], VO); for (let c = 0; c < 3; c++) o.p[c] = w.c[c] + VO[c]; K.mul(o.q, 0, Q0, 0, P.q, 0); };
// Who draws people in a car (src/world/life/distant.js) leans the finished body back by on.lean about the seat under the hips. Here it is tipped forward by as much, so that after that it sits as it was planned, with the hands on the rim.
const PV = [0, 0, 0], PX = [0, 0, 0], RT = new Float64Array(9), M4 = new Float64Array(12);
function tipped(me, S, out, o) {
  W(0, me.drop, 0, PV); W(1, me.drop, 0, PX); const x = PX[0] - PV[0], z = PX[2] - PV[2], a = me.on.lean, c = cos(a), s = sin(a), d = 1 - c; RT[0] = c + d * x * x; RT[1] = -s * z; RT[2] = d * x * z; RT[3] = s * z; RT[4] = c; RT[5] = -s * x; RT[6] = d * x * z; RT[7] = s * x; RT[8] = c + d * z * z;
  for (let n = 0; n < COUNT; n++) { const m = o + n * 12; for (let e = 0; e < 12; e++) M4[e] = out[m + e]; for (let r = 0; r < 3; r++) { const p = RT[r * 3], q = RT[r * 3 + 1], v = RT[r * 3 + 2]; for (let e = 0; e < 4; e++) out[m + r * 4 + e] = p * M4[e] + q * M4[4 + e] + v * M4[8 + e]; out[m + r * 4 + 3] += PV[r] - p * PV[0] - q * PV[1] - v * PV[2]; } }
}
export const ACTS = { drive };
