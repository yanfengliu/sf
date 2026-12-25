// People on wheels: at the steering wheel of a car, on a bicycle, standing on a scooter.
import { COUNT } from '../rig.js'; import * as K from '../pose.js'; import { bike, scooter, pedals, tread } from '../poses.js'; import { dice, drift } from './track.js'; import { Hand, Gaze, spot, finish } from './hand.js'; import { joint } from './posture.js'; import { Loose } from './ground.js'; import { Flesh } from './flesh.js'; import { turnOf } from './table.js'; import { ankle, ahead, W } from './solve.js';
const { I } = K, { sin, cos, min, max, sqrt, hypot, abs, PI } = Math, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = v => { const l = 1 / (hypot(v[0], v[1], v[2]) || 1); return [v[0] * l, v[1] * l, v[2] * l]; }, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;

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
    const eye = me.lips + .06 * k, road = () => [R(-1.2, 1.2), eye - R(.4, 1.4), R(22, 40)], G = st.gaze = new Gaze(road(), .8, .5); let c = R(2, 5);
    while (c < T - 6) { const what = R.pick('road', 'road', 'mid', 'left', 'right', 'sideL', 'sideR'), [p, share, stay] = { road: [road(), .8, 0], mid: [[-.36, eye + .10, .50], .45, R(.5, .9)], left: [[.62, eye - .20, .62], .45, R(.5, .9)], right: [[-1.05, eye - .20, .75], .5, R(.5, .9)], sideL: [[9, eye - .3, 5], .8, R(.9, 2)], sideR: [[-9, eye - .3, 6], .8, R(.9, 2)] }[what]; G.to(c, p, share, .5); if (stay) G.to(c + stay, road(), .8, .5); c += stay + R(2.6, 6); }
    return finish(st, T);
  },
  at(me, S, st, t, time) {
    const u = turnOf(t, st.T), s = me.p.seed, q = st.t, go = .055 * drift(s + 5, time * .35) + .025 * drift(s + 6, time * 1.1); S.work = 0; S.stay = .85; S.still = .15; S.help = 0; S.x = .004 * drift(s + 1, time * .5); S.z = q.z; S.pitch = q.pitch + .008 * drift(s + 2, time * .4); S.bend = q.bend; S.nod = q.nod; S.turn = q.turn + .06 * go; S.side = q.side + .014 * drift(s + 3, time * .45); feet(S, st, .05 * drift(s + 7, time * .3)); st.gaze.play(S, u);
    st.H.forEach((h, i) => { rolled(st.P[i], st.w, go, h.L[0].s); h.play(S, u); }); if (me.on.lean) S.done = tipped;
  },
};
const feet = (S, st, gas) => { for (let i = 0; i < 2; i++) { const [x, z, yaw, pitch] = st.feet[i], sd = i ? -1 : 1; S.foot[i].set(x, z, yaw, .002, pitch - (i ? gas : 0)).knee(sd * .22, .85, .5); } };
// A place on the rim, gone round with it by an angle.
const Q0 = new Float64Array(4), VO = new Float64Array(3), rolled = (P, w, a, o) => { K.about(Q0, w.N[0], w.N[1], w.N[2], a); K.rot(Q0, 0, P.p[0] - w.c[0], P.p[1] - w.c[1], P.p[2] - w.c[2], VO); for (let c = 0; c < 3; c++) o.p[c] = w.c[c] + VO[c]; K.mul(o.q, 0, Q0, 0, P.q, 0); };
// Who draws people in a car (src/world/life/distant.js) leans the finished body back by on.lean about the seat under the hips. Here it is tipped forward by as much, so that after that it sits as it was planned, with the hands on the rim.
const PV = [0, 0, 0], PX = [0, 0, 0], RT = new Float64Array(9), M4 = new Float64Array(12);
function tipped(me, S, out, o) {
  W(0, me.drop, 0, PV); W(1, me.drop, 0, PX); const x = PX[0] - PV[0], z = PX[2] - PV[2], a = me.on.lean, c = cos(a), s = sin(a), d = 1 - c; RT[0] = c + d * x * x; RT[1] = -s * z; RT[2] = d * x * z; RT[3] = s * z; RT[4] = c; RT[5] = -s * x; RT[6] = d * x * z; RT[7] = s * x; RT[8] = c + d * z * z;
  for (let n = 0; n < COUNT; n++) { const m = o + n * 12; for (let e = 0; e < 12; e++) M4[e] = out[m + e]; for (let r = 0; r < 3; r++) { const p = RT[r * 3], q = RT[r * 3 + 1], v = RT[r * 3 + 2]; for (let e = 0; e < 4; e++) out[m + r * 4 + e] = p * M4[e] + q * M4[4 + e] + v * M4[8 + e]; out[m + r * 4 + 3] += PV[r] - p * PV[0] - q * PV[1] - v * PV[2]; } }
}
// ---- on a bicycle, and standing on a scooter
// Hips sit on the saddle by the measured outline of the body, the balls of the feet stay on the pedals through the whole turn, the trunk leans as far forward as the arms need to reach the bar with the elbows a little bent. The hip whose leg is
// stretched sinks a little, the head stays quiet. Everything a hand or foot touches comes from on, or from bike(tall, sex) and scooter(tall) in ../poses.js.
const SOFT = .026; // how deep the seat of the trousers gives way to a saddle
class Rider extends Loose {
  constructor(me, R, b, legs) { super(me, R); this.b = b; this.legs = legs; }
  sit(t) { return this.me.probe(t, S => this.legs(S)); }
  // Hand i on its grip.
  grip(pr, i, u = 0) { const { me, b } = this, sd = i ? -1 : 1, [h, z, w, back, r] = b.bar, Y = [-sd * cos(back), .04, sin(back)]; return spot(me, i, { g: 'bar', r, at: [sd * w / 2, h, z], Y, F: unit([0, -.35 - u, 1]), sh: joint(pr, I.arm[i]), own: .5, pole: [sd * .5, -.4, -.1], loose: [[unit(Y), .6]], under: true }); }
  // Leans the trunk until both hands are at the bar with an arm's length less `share`; settle(t) puts the hips where they belong after every change.
  *lean(t, share, settle) { return yield* this.slowly(() => this.keep(() => { let pr = settle(t); const A = this.L1 + this.L2; for (let n = 0; n < 16; n++) { let e = -9; for (const i of [0, 1]) { const p = this.grip(pr, i).p, s = joint(pr, I.arm[i]); e = max(e, hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]) - A * share); } const sum = t.pitch + t.low + t.bend; if (abs(e) < .003 || e < 0 && sum < .10) break; const g = clamp(e, -.05, .08) * 1.2; t.pitch += g * .40; t.low += g * .20; t.bend += g * .55; t.nod -= g * .75; pr = settle(t); } return { t, pr }; })); }
  *hold(st, pr) { const f = new Flesh(this.me, pr); st.H = []; for (const i of [0, 1]) { const s = yield* this.slowly(() => this.best(pr, i, [-.2, 0, .2].map(u => [this.grip(pr, i, u), abs(u) * .3]), { up: 1 })); st.H[i] = new Hand(this.me, i, s); st.H[i].flesh = f; } st.P = st.H.map(h => ({ p: [...h.now.p], q: Float64Array.from(h.now.q) })); st.axis = { c: [0, this.b.bar[0], this.b.bar[1] + .04], N: [0, .94, -.34] }; }
}
// Looking where the way goes, over the shoulder, to the sides.
const road = (R, T, eye) => { const p = () => [R(-1.5, 1.5), eye - R(.8, 1.6), R(9, 22)], G = new Gaze(p(), .75, .6); let c = R(2, 5); while (c < T - 6) { const [q, share, stay] = R.pick([p(), .75, 0], [p(), .75, 0], [[R(-.3, .3), .2, R(3, 5)], .7, R(.7, 1.5)], [[8, eye - .3, 5], .8, R(.8, 1.8)], [[-8, eye - .3, 5], .8, R(.8, 1.8)], [[7, eye - .3, -5], .85, R(.7, 1.1)]); G.to(c, q, share, .6); if (stay) G.to(c + stay, p(), .75, .6); c += stay + R(2.5, 6); } return G; };
// Both feet on the pedals, the right crank at the angle a. b.dip: how much further the toes point down at the lowest point, where the leg is a little short for the saddle.
const tipOf = (b, A) => tread(A) + b.dip * (.5 - .5 * cos(A)) ** 2;
function pedalling(me, S, b, a) { for (let i = 0; i < 2; i++) { const A = a + (i ? 0 : PI), e = tipOf(b, A), g = me.b.foot[i], sd = i ? -1 : 1, up = b.pedal[1] + g.th, yaw = sd * .09; S.foot[i].set(sd * b.pedal[0] - g.ball * sin(yaw), b.axle[1] + b.crank * sin(A) + up * sin(e) - g.ball * cos(yaw), yaw, b.axle[0] + b.crank * cos(A) + up * cos(e) - g.th, -e, -e).knee(sd * b.out, .45, 1); } }
const cycle = {
  body: 'ride', *make(me) {
    const R = dice(me.p.seed * 157 + 47), T = R(60, 100), b = { ...bike(me.b.H, me.it.sex), ...me.on, dip: 0, sunk: 0, out: .05 + 2.5 * max(0, me.fit.belly - .15 * me.b.k) }, D = new Rider(me, R, b, S => pedalling(me, S, b, PI / 2)), st = { T, b, D }, t = { x: 0, y: b.saddle + .09 * me.b.k, z: 0, pitch: .10, low: .08, bend: .12, nod: -.06, turn: R(-.02, .02), side: 0, aheadL: .10, aheadR: .10 };
    const seat = t => { let pr = D.sit(t); for (let n = 0; n < 4; n++) { const e = t.y - clamp(t.y - D.O.lowest(pr, ['pelvis']).y - SOFT, .07 * me.b.k, .132 * me.b.k) - b.saddle + b.sunk; /* hems of long coats hang lower than what one sits on */ if (abs(e) < .001) break; t.y -= e; pr = D.sit(t); } return pr; }, L = me.b.limbs.leg[0].L1 + me.b.limbs.leg[0].L2;
    // Where the leg would be nearly straight at the lowest point, the heel comes up further.
    const short = pr => { const h = joint(pr, I.thigh[0]), g = me.b.foot[0]; let m = 0; for (const A of [2.6, 2.85, 3.1, 3.35, 3.6]) { const e = tipOf(b, A), up = b.pedal[1] + g.th, y = b.axle[0] + b.crank * cos(A) + up * cos(e) - g.th + ankle(g, -e), z = b.axle[1] + b.crank * sin(A) + up * sin(e) - g.ball + ahead(g, -e); m = max(m, hypot(b.pedal[0] - h[0], y - h[1], z - h[2])); } return m - .972 * L; }; const share = R(.925, .960); yield; let r = yield* D.lean(t, share, seat); for (let n = 0; n < 10; n++) { const e = short(r.pr); if (e < .001) break; if (b.dip < .38) b.dip = min(.38, b.dip + e * 8); else { b.sunk = min(.12, b.sunk + e * 1.05); r.pr = seat(r.t); } } /* a saddle too high for this rider: rather sit in it than miss the pedals */ if (b.sunk) r = yield* D.lean(r.t, share, seat); st.t = r.t; yield* D.hold(st, r.pr); st.gaze = road(R, T, r.pr.T[I.eye[0] * 3 + 1]);
    st.rests = pr => [0, 1].map(i => { const A = pedalAt(me) + (i ? 0 : PI), e = tipOf(b, A), g = me.b.foot[i], sd = i ? -1 : 1, up = b.pedal[1] + g.th, j = I.toe[i] * 3; W(sd * b.pedal[0], b.axle[0] + b.crank * cos(A) + up * cos(e), b.axle[1] + b.crank * sin(A) + up * sin(e), PV); return ['pedal ' + 'LR'[i], hypot(pr.T[j] - PV[0], pr.T[j + 1] - PV[1], pr.T[j + 2] - PV[2])]; }).concat([['saddle', max(0, abs(pr.T[1] - me.p.y - st.t.y) - .003)]]); return finish(st, T);
  },
  at(me, S, st, t, time) {
    const u = turnOf(t, st.T), s = me.p.seed, q = st.t, a = st.a = me.on.turn ? me.on.turn(time) : pedals(s, time), c = cos(a); S.stay = .8; S.still = 0; S.help = 0; S.x = .005 * c + .003 * drift(s + 1, time * .4); S.y = q.y; S.z = q.z; S.roll = -.020 * c; S.side = .014 * c + .010 * drift(s + 2, time * .5); S.pitch = q.pitch; S.low = q.low; S.bend = q.bend + .008 * drift(s + 3, time * .6); S.nod = q.nod; S.turn = q.turn; S.aheadL = q.aheadL; S.aheadR = q.aheadR; pedalling(me, S, st.b, a); st.gaze.play(S, u); steered(me, S, st, u, time);
    if (me.on.plain) { const { b } = st, n = [0, 1, 0]; for (let i = 0; i < 2; i++) { const A = a + (i ? 0 : PI), sd = i ? -1 : 1, d = [0, cos(A), sin(A)], e = tread(A); S.put('block3', [sd * .07, b.axle[0] + d[1] * b.crank / 2, b.axle[1] + d[2] * b.crank / 2], d, [0, -d[2], d[1]], 0, .5, b.crank / .02); S.put('block4', [sd * b.pedal[0], b.axle[0] + d[1] * b.crank, b.axle[1] + d[2] * b.crank], [0, cos(e), sin(e)], [0, -sin(e), cos(e)], 0, 2, .33); } S.put('block1', [0, b.saddle - .022, .02], n, [0, 0, 1], 0, 3.2, .34); S.put('block1', [0, b.bar[0], b.bar[1]], [1, 0, 0], [0, 0, 1], 0, .7, b.bar[2] / .028 * 1.25); }
  },
};
const pedalAt = me => me.st.a; // the crank's angle in the pose that was drawn last
// Both hands, gone round with the bar as it is steered.
function steered(me, S, st, u, time) { const d = me.on.steer ? me.on.steer(time) : 0; st.H.forEach((h, i) => { if (d || st.bent) rolled(st.P[i], st.axis, d, h.L[0].s); h.play(S, u); }); st.bent = d !== 0; }
// Standing on a scooter that rolls: one foot points ahead, the other stands behind it turned outwards; hips half sideways, knees soft, hands on the grips.
const scoot = {
  body: 'stand', *make(me) {
    const R = dice(me.p.seed * 163 + 53), T = R(60, 100), b = { ...scooter(me.b.H), ...me.on }, k = me.b.k, q = R.chance(.6) ? 0 : 1, sq = q ? -1 : 1, F = []; F[q] = [sq * .015, .045 * k, sq * R(.08, .26)]; F[1 - q] = [sq * .025, -.165 * k, -sq * R(.65, 1.0)];
    const D = new Rider(me, R, b, S => stands(S)), stands = S => F.forEach(([x, z, yaw], i) => S.foot[i].set(x, z, yaw, b.deck).knee(sin(yaw) * .8 + (i ? -.1 : .1), 0, cos(yaw) * .8 + .3)), st = { T, b, D, stands }, t = { x: 0, y: b.deck + me.b.pelvisY - R(.035, .055) * me.b.L, z: -.055 * k, yaw: -sq * R(.22, .40), pitch: .02, low: .03, bend: .06, nod: -.04, turn: 0, side: 0, aheadL: .06, aheadR: .06 }; t.turn = -t.yaw * .8;
    yield; const r = yield* D.lean(t, R(.86, .93), t => D.sit(t)); st.t = r.t; yield* D.hold(st, r.pr); st.gaze = road(R, T, b.deck + me.lips); st.rests = (pr, S) => S.foot.map((f, i) => ['foot ' + 'LR'[i], abs(f.miss)]); return finish(st, T);
  },
  at(me, S, st, t, time) {
    const u = turnOf(t, st.T), s = me.p.seed, q = st.t, w = drift(s + 1, time * .45); S.stay = .7; S.still = 0; S.help = 0; S.balance = 0; S.x = .010 * w; S.y = q.y - .006 - .006 * drift(s + 2, time * .9); S.z = q.z + .006 * drift(s + 3, time * .5); S.yaw = q.yaw; S.pitch = q.pitch; S.low = q.low; S.bend = q.bend; S.nod = q.nod; S.turn = q.turn; S.side = q.side - .012 * w; S.aheadL = q.aheadL; S.aheadR = q.aheadR; st.stands(S); st.gaze.play(S, u); steered(me, S, st, u, time);
    if (me.on.plain) { const { b } = st; S.put('block4', [0, b.deck - .02, 0], [0, 0, 1], [1, 0, 0], 0, 1, 14); S.put('block1', [0, b.bar[0], b.bar[1]], [1, 0, 0], [0, 0, 1], 0, .7, b.bar[2] / .028 * 1.25); S.put('block3', [0, (b.bar[0] + b.deck) / 2, b.bar[1] + .03], [0, 1, 0], [0, 0, 1], 0, .8, (b.bar[0] - b.deck) / .032); }
  },
};
export const ACTS = { drive, cycle, scoot };
