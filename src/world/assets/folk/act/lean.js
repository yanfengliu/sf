// Leaning with the back against a wall, a phone in the hand.
//   addStanding({ clip: 'lean', x, y, z, heading, on: { back: .30 } })        heading: away from the wall; back: how far behind x, z the wall is
// The wall carries, so nobody balances here: the hips are as high as the leg one stands on lets them be, buttocks and shoulder blades touch the wall (measured on everybody's own outline, touch.js), the feet stand a foot's length ahead
// of it. One sole goes up on the wall, or one foot crosses over the other; before a foot leaves the ground the hips go over to the other one. How long people stay like that, and how they get from one to the other, is my own estimate.
// Of 780 people who touched the screen of their phone 49 per cent did it with the thumb of the one hand that held it, two thirds of them the right, and 36 per cent held it in one hand and touched it with the other (Hoober 2013,
// uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php). The head is bent forward by 33 to 45 degrees over it, standing less than sitting (Lee, Kang and Shin 2015, pubmed 25323467); messages are read from 36 cm on
// average (Bababekova et al. 2011, pubmed 21499163). Here three in five use one hand, almost every second of them
// with the other arm folded, and two in five a finger of the other hand; both thumbs are missing. Heads are bent by 39 to 53 degrees, the glass is 24 to 39 cm from the eyes, 32 on average.
import * as K from '../pose.js'; import { B } from '../rig.js'; import { Track, dice, drift } from './track.js'; import { Hand, Gaze, finish, spot, asClip, along2 } from './hand.js'; import { joint, dirOn, pin } from './posture.js'; import { Loose } from './ground.js'; import { Flesh, judge, placed, turnOn } from './flesh.js'; import { grip } from './grips.js'; import { turnOf } from './table.js'; import { ankle, ahead, ready, wield } from './solve.js'; import { bend, unit, cross } from './limbs.js';
const { I, Q, T } = K, { sin, cos, min, max, abs, sqrt, atan2, PI } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

// ---- feet, on the ground or with the sole on the wall. One foot: [x, z, which way it points, height, heel up (-), how far it has got to the wall (0 … 1), where it belongs there: x, height of the ankle]; w: the face of the wall.
const put = (o, g, w, f) => { const [x, z, yaw, y, pitch, up, wx, wy] = f, a = ahead(g, pitch), v = ease(0, .8, up); o.set(lerp(x + sin(yaw) * a, wx, up), lerp(z + cos(yaw) * a, w + g.h, up) + .16 * up * (1 - up), yaw * (1 - v), lerp(y + ankle(g, pitch), wy, up), lerp(pitch, -PI / 2, v), -PI / 2 * v); o.free = o.lies = true; o.knee(sin(yaw * .6) + .10 * wx / abs(wx) * up, 0, 1); return o; };

// ---- the body against the wall
const TRUNK = ['x', 'y', 'z', 'pitch', 'yaw', 'roll', 'bend', 'turn', 'side', 'aheadL', 'aheadR'], REAR = [0, 0, -1], SEAT = ['pelvis', 'thighL', 'thighR', 'spine'], BACK = ['spine1', 'spine2'], HEAD = ['head'], ARM = [['armL'], ['armR']], LIMBS = [...ARM.flat(), 'foreL', 'foreR', 'handL', 'handR', 'shinL', 'shinR', 'footL', 'footR'], FOOT = { set(x, z, yaw, y) { this.p = [x, y, z]; }, knee() {} };
class Backed extends Loose {
  constructor(me, R, w) { super(me, R); this.w = w; const l = me.b.limbs.leg[0]; this.leg = l.L1 + l.L2; this.u = this.leg / .826; } // u: legs against those of a woman of 1.70 m
  sit(t) { const b = this.me.b; return this.me.probe(t, S => this.F.forEach((f, i) => put(S.foot[i], b.foot[i], this.w, f))); }
  // Buttocks and shoulder blades come to lie so far ahead of the wall (0: they touch it), the hips so high that the leg one stands on is all but straight. Whoever wears a ponytail or a bun keeps the back off the wall as far as that needs.
  press(t, seat, back) {
    const { me, w, O } = this; let pr, p0 = 0, f0 = NaN; t.y = me.b.pelvisY - .02; for (let n = 0; n < 12; n++) {
      pr = this.sit(t); let y = 9; this.F.forEach((f, i) => { if (f[5] > .5) return; const h = joint(pr, I.thigh[i]), a = put(FOOT, me.b.foot[i], w, f).p, L = this.leg * .994; y = min(y, a[1] + sqrt(max(.01, L * L - (h[0] - a[0]) ** 2 - (h[2] - a[2]) ** 2)) - h[1]); });
      const A = O.farthest(pr, REAR, SEAT), U = O.farthest(pr, REAR, BACK), e = A.d + w + seat, f = max(U.d + w + back, O.farthest(pr, REAR, HEAD).d + w - .010) - e, x = [0, 1].map(i => max(0, O.farthest(pr, REAR, ARM[i]).d + w + e + .006)), p = t.pitch, s = (f - f0) / (p - p0); t.y += y; t.z += e; t.aheadL += x[0] / .2; t.aheadR += x[1] / .2; if (abs(y) + abs(e) + abs(f) + x[0] + x[1] < .0015) break; t.pitch = clamp(p - f / (s < -.12 && s > -1.2 ? s : -.42), p - .15, p + .15); p0 = p; f0 = f; /* a slope of its own, for backs are round */
    } return pr;
  }
  // The body with arm j as it holds what belongs at s.
  armed(t, j, s) { const pr = this.sit(t), S = joint(pr, I.arm[j]); K.Q.set(pr.Q); K.T.set(pr.T); bend(this.me.b.limbs.arm[j], ...placed(pr, s)[0], ...minus(s.el.at, S)); return { T: Float64Array.from(T), Q: Float64Array.from(Q) }; }
}
// One forearm lies across the belly and its hand holds the other arm at the elbow, from outside, palm towards the body (palm up, as if the elbow stood in it, costs wrist and shoulder ten times as much); the other arm holds the phone nearer
// to the face. Upper arm and forearm of arm j are tried in some thirty positions, with the glass towards the eyes E; then the other hand round forearm or upper arm next to the elbow. Returns [the phone's hand, the other one] or [null].
function folded(D, t, pr, j, g, E, high) {
  const { me } = D, i = 1 - j, s = j ? -1 : 1, S = joint(pr, I.arm[j]), sh = joint(pr, I.arm[i]), f = D.keep(() => new Flesh(me, pr)), A = me.fit.A, L = [], q = new Float64Array(4); ready(g);
  for (const fore of [.42, .58, .74]) L.push(...D.keep(() => { const L = []; for (const inn of [.02, .16]) for (const up of [.62, .82, 1.02]) for (const w of [.30, .60]) {
    const E0 = plus(S, [-s * sin(inn), -cos(fore) * cos(inn), sin(fore) * cos(inn)], D.L1), d = [-s * sin(w) * cos(up + high), sin(up + high), cos(w) * cos(up + high)], P = plus(E0, d, D.L2); let best = null; for (const roll of [0, .22, .44]) for (const flat of [-.05, .15, .35]) {
      let at = plus(P, [0, .03, .06]), c; for (let n = 0; n < 3; n++) { const Z0 = unit(minus(E, at)), X0 = unit([Z0[2], 0, -Z0[0]]), Y0 = cross(Z0, X0), Y1 = Y0.map((y, k) => y * cos(roll) - X0[k] * sin(roll) * s); wield(g, 0, Y1.map((y, k) => y * cos(flat) - Z0[k] * sin(flat)), Z0.map((z, k) => z * cos(flat) + Y1[k] * sin(flat)), q); K.rot(q, 0, ...g.at3, V); at = plus(P, V); }
      const p = { g, q: Float64Array.from(q), bone: -1, p: P, pole: [0, 0, 0], own: .4, clip: false, open: false, under: 1, strain: 0, el: { bone: -1, at: E0 } }; c = judge(me, f, pr, j, p) + roll * roll * 2 + flat * flat * 2; if (!best || c < best.c) best = { c, p, at, E: E0, d };
    } const v = minus(E, best.at), r = Math.hypot(...v), a = atan2(v[1], sqrt(v[0] * v[0] + v[2] * v[2])); best.c += (max(0, .24 * me.b.H / 1.7 - r) / .02) ** 2 + (max(0, r - .46) / .05) ** 2 + (max(0, .45 - a) / .1) ** 2 + (max(0, best.at[1] - E[1] + .16) / .04) ** 2; L.push(best);
  } return L; }));
  L.sort((x, y) => x.c - y.c); let win = null; for (const b of L.slice(0, 4)) {
    if (win && b.c > win.c) break; const M = [], up = unit(minus(S, b.E)); for (const [d, v, l] of [[b.d, .08, D.L2], [b.d, .20, D.L2], [up, .10, D.L1], [up, .22, D.L1]]) { const g = grip(me.b, i, 'cup', (d === up ? A[1] : lerp(A[1], A[3], v * 2)) * .96), X = unit(cross(d, [s, 0, 0])), Y = cross(d, X), at = plus(b.E, d, l * v); for (let n = 0; n < 16; n++) { const c = n / 8 * PI, F = X.map((x, k) => x * cos(c) + Y[k] * sin(c)); if (F[0] * s < .1) continue; M.push([spot(me, i, { g, at, Y: d, F, sh, own: .3, under: true }), abs(v - .1)]); } }
    const o = D.best(pr, i, M), c = b.c + o.cost; if (!win || c < win.c) win = { c, b, o };
  }
  if (win.c > 4) return [null]; const { p } = win.b, turn = turnOn(me, pr, j, p, win.b.E); p.el = { bone: -1, at: win.b.E, turn }; const e = win.o.el; return [p, { ...pin(D.keep(() => D.armed(t, j, p)), I.fore[j], win.o), el: { bone: -1, at: e.at, turn: e.turn } }];
}
// The phone in the hand that holds it, as the crowd draws what people hold.
export const prop = (me, S, out, o) => { const { p, b, st } = me, thing = me.C.A.things.phone; if (!thing || p.far > 90) return; const g = ready(st.g), h = I.hand[st.j], Z = [0, 0, 0], Y = [0, 0, 0], at = [0, 0, 0]; for (const [v, r] of [[g.a3, Y], [g.u3, Z], [g.at3, at]]) { K.rot(Q, h * 4, v[0], v[1], v[2], V); r[0] = V[0]; r[1] = V[1]; r[2] = V[2]; } const X = cross(Y, Z), k = g.hand.size; o += B.propR * 12; for (let r = 0; r < 3; r++, o += 4) { at[r] += T[h * 3 + r]; out[o] = X[r] * k; out[o + 1] = Y[r] * k; out[o + 2] = Z[r] * k; out[o + 3] = at[r]; } p.thing = thing; p.thingMode = 2; p.grasp = at; }, V = new Float64Array(3);
// A quiet breath: in for four tenths, out a little longer, then a rest.
const breath = (t, s) => { const p = t / 3.9 + .06 * drift(s + 21, t / 9), n = Math.floor(p), u = p - n; return ease(0, .40, u) * (1 - ease(.44, .88, u)) * (1 + .2 * drift(s + 22, n)); };

const lean = {
  body: 'stand', chest: true, *make(me) {
    const R = dice(me.p.seed * 179 + 67), w = -(me.on.back ?? .30); me.wall = w; const D = new Backed(me, R, w), { u } = D, b = me.b, st = { w, D }, sgn = i => i ? -1 : 1;
    // ---- how they stand: both feet on the ground, one sole on the wall, one foot across before the other
    const far = R(.27, .37) * u, ground = [0, 1].map(i => [sgn(i) * R(.062, .092) * u, w + far + (i ? 1 : -1) * R(-.03, .03) * u, sgn(i) * R(.08, .30), 0, 0, 0, sgn(i) * R(.050, .080) * u, R(.41, .52) * u]), kind = R.chance(.60) ? [0, 0] : R.chance(.6) ? [R(.025, .055) * u, 0] : [0, R(.02, .045) * u], down = R(.56, .78), own = { nod: down, bend: R(.02, .09), turn: R(-.05, .05), yaw: R(-.04, .04), ahead: R(.04, .10) };
    const stance = (how, q = 0) => {
      const s = sgn(q), m = 1 - q, F = ground.map(f => [...f]), r = R(.015, .040), t = { x: R(-.012, .012) * u, y: 0, z: w + .14 * u, pitch: 0, yaw: own.yaw, roll: 0, bend: own.bend, turn: own.turn, side: 0, nod: own.nod, aheadL: own.ahead, aheadR: own.ahead * .8 }; if (how !== 'flat') { t.x = F[m][0] * R(.52, .70); t.roll = -s * r; t.side = s * r * .9; t.yaw -= s * .03; }
      if (how === 'sole') { F[q][4] = -.75; F[q][5] = 1; } if (how === 'across') { const p = -R(.70, 1.05), g = b.foot[q], yaw = -s * R(-.10, .30); F[q] = [F[m][0] - s * R(.02, .06) * u - sin(yaw) * ahead(g, p), F[m][1] + R(.105, .135) * u - cos(yaw) * ahead(g, p), yaw, 0, p, 0, ...F[q].slice(6)]; }
      return { how, q, F, t };
    };
    const legs = me.it.skirt ? ['across'] : R.chance(.6) ? ['sole', 'across'] : ['across', 'sole'], q0 = R.chance(.5) ? 0 : 1, A = stance(...R.chance(.18) ? ['flat'] : [legs[0], q0]), N = [stance('flat'), R.chance(.45) && legs[1] ? stance(legs[1], R.chance(.5) ? 0 : 1) : stance(legs[0], A.how === 'flat' ? q0 : 1 - q0)], row = A.how === 'flat' ? [A, N[1]] : [A, N[0], N[1], N[0]];
    for (const s of [A, ...N]) { yield* D.slowly(() => { const r = D.keep(() => { D.F = s.F; const t = { ...s.t }, pr = D.press(t, ...kind); return { t, pr }; }); s.t = { ...r.t }; s.pr = r.pr; }); }
    // ---- where the phone is: before the bent head, nearer to the belly than to the eyes
    const one = R.chance(.60), j = st.j = R.chance(one ? .67 : .32) ? 1 : 0, sj = sgn(j), i = 1 - j, arm = D.L1 + D.L2, g = st.g = grip(b, j, 'phone', 0), eyes = pr => joint(pr, I.eye[0]).map((x, c) => (x + joint(pr, I.eye[1])[c]) / 2); D.F = A.F;
    const p0 = dirOn(A.pr, B.head, [0, 0, 1]), level = atan2(-p0[1], p0[2]) - down, nod = down - level, high = R(.02, .12), t1 = { ...A.t, nod }, pr = D.sit(t1), E = eyes(pr), low = down + R(.24, .40), r = R(.60, .72) * arm, C = plus(E, [sj * R(.01, .06), -sin(low), cos(low)].map(x => x * r)), Z0 = unit(minus(E, C)), X0 = unit([Z0[2], 0, -Z0[0]]), Y0 = cross(Z0, X0);
    const face = (roll, flat) => { const c = cos(roll), s = sin(roll) * sj, Y1 = Y0.map((y, n) => y * c - X0[n] * s), e = cos(flat), f = sin(flat); return [Y1.map((y, n) => y * e - Z0[n] * f), Z0.map((z, n) => z * e + Y1[n] * f)]; };
    yield; const how = one ? R.chance(.45) ? 'fold' : 'one' : 'tap', raised = R(-.10, .10); let s0 = null, other = null; st.how = how; if (how === 'fold') { [s0, other] = yield* D.slowly(() => folded(D, t1, pr, j, g, E, raised)); if (!s0) st.how = 'one'; }
    s0 ??= yield* D.slowly(() => { const L = []; for (const roll of [0, .12, .24, .38]) for (const flat of [-.12, .05, .22]) { const [Y, Z] = face(roll, flat); L.push([spot(me, j, { g, at: C, Y, Z, sh: joint(pr, I.arm[j]), own: .4, under: true }), roll * roll * 3 + flat * flat * 3]); } return D.best(pr, j, L); });
    const key = n => ({ ...s0, g: grip(b, j, 'phone', n) }), h = new Hand(me, j, key(one ? 0 : 7)); st.H = []; st.H[j] = h;
    // How far down people still look when they look up: as far as a ponytail needs to stay clear of the wall, or all but level.
    yield; const up = yield* D.slowly(() => D.keep(() => { let up = high; for (const s of [A, ...N]) { D.F = s.F; const deep = a => D.O.farthest(D.sit({ ...s.t, nod: a - level }), REAR, HEAD).d + w - .018, a = deep(up); if (a > 0) up = lerp(up, down, clamp(a / (a - deep(down) + 1e-6))); } D.F = A.F; return up; }));
    // ---- the other hand: it hangs, carries the elbow of the arm that holds the phone, or touches the glass with a finger
    let tap = null; if (one) st.H[i] = new Hand(me, i, other ?? asClip(me, i));
    else {
      const [Y, Z] = [ready(g).a3, g.u3].map(v => { K.rot(s0.q, 0, ...v, V); return [V[0], V[1], V[2]]; }), X = cross(Y, Z), k = g.hand.size, si = sgn(i), C1 = (() => { K.rot(s0.q, 0, ...g.at3, V); return [s0.p[0] + V[0], s0.p[1] + V[1], s0.p[2] + V[2]]; })(), glass = (x, y, z) => plus(plus(plus(C1, X, x * k), Y, y * k), Z, (z + .0045) * k), gt = grip(b, i, 'touch');
      const at = (x, y, z, [a, c, e]) => { const o = plus(Y.map(v => v * cos(c)), X, -si * sin(c)), F = unit(plus(o.map(v => v * cos(a)), Z, -sin(a))), N0 = unit(minus(Z.map(v => -v), F.map(v => v * -(Z[0] * F[0] + Z[1] * F[1] + Z[2] * F[2])))), S0 = cross(F, N0); return spot(me, i, { g: gt, at: glass(x, y, z), F, N: N0.map((v, q) => v * cos(e) + S0[q] * sin(e)), sh: joint(pr, I.arm[i]), own: .4, under: true }); };
      yield; let way = null; const s = yield* D.slowly(() => { const L = [], W = []; for (const a of [.45, .75, 1.05]) for (const c of [.2, .6, 1.0, 1.4]) for (const e of [-.5, 0, .5]) { const o = at(0, .005, 0, [a, c, e]); o.way = [a, c, e]; W.push(o.way); L.push([o, abs(a - .75) * .3 + abs(e) * .3]); } return D.best(pr, i, L); }); way = s.way; const turn = s.el.turn, tied = (x, y, z) => ({ ...along2(at(x, y, z, way), s0, j), el: { bone: -1, at: [0, 0, 0], turn } }); tap = { over: tied(-.004, -.004, .024), low: tied(-.004, -.022, 0), high: tied(-.008, .020, 0), keys: [tied(-.016, -.030, 0), tied(.006, -.034, 0), tied(.016, -.026, 0)], near: tied(-.002, -.030, .011) }; st.H[i] = new Hand(me, i, tap.over);
    }
    // For the test (tools/folktest.mjs): how far the seat is from where it was planned, and how much of anybody is behind the wall. Hair may be pressed flat by a finger's breadth.
    st.rests = pr => { const { p } = me, r = [-sin(p.yaw), 0, -cos(p.yaw)], far = L => D.O.farthest(pr, r, L).d - r[0] * p.x - r[2] * p.z + w; return [['seat', abs(far(SEAT) + kind[0])], ['back in the wall', max(0, far(BACK))], ['limb in the wall', max(0, far(LIMBS))], ['hair in the wall', max(0, far(HEAD) - .015)]]; };
    // ---- one thing after the other
    st.F = [0, 1].map(n => new Track(A.F[n])); const list = (s, d = A) => { const a = joint(s.pr, B.spine2), e = joint(d.pr, B.spine2); return [...TRUNK.map(n => s.t[n]), a[0] - e[0], a[1] - e[1], a[2] - e[2]]; }, trunk = st.trunk = new Track(list(A)), nods = st.nod = new Track([nod, 0]), gz = st.gaze = new Gaze(C, .35, .7);
    const change = (t, a, z) => { // from one stance to another: the hips, then the foot
      const air = [0, 0, 0, .045 * u]; trunk.to(t, 1.15, list(z)); for (const q of [0, 1]) { const f = a.F[q], e = z.F[q], T1 = st.F[q]; if (f === e || f.every((x, c) => x === e[c])) continue; if (e[5] > .5) { T1.to(t + .30, .36, f.map((x, c) => c === 4 ? -.75 : x)); T1.to(t + .52, .85, e, { k: 1 }); } else if (f[5] > .5) { T1.to(t + .05, .80, e.map((x, c) => c === 4 ? -.62 : x), { k: 1 }); T1.to(t + .74, .34, e); } else T1.to(t + (e[4] < f[4] ? .34 : .12), .62, e, { lift: air, foot: true }); } return t + 1.5; };
    let t = R(1, 2), seen = -9; const rest = one ? key(0) : key(7), hand = one ? h : st.H[i], P = one ? { over: rest, low: key(1), high: key(2), keys: [key(3), key(4), key(5)], near: key(6) } : tap, go = (t0, d, s, shut = [0, 1]) => hand.to(t0, d, s, { k: 1, shut });
    const scroll = () => { for (let n = R.pick(1, 2, 2, 3, 4); n > 0; n--) { go(t, .15, P.low); go(t + .19, R(.12, .19), P.high); go(t + .40, .30, P.over); t += .70 + R(.05, 1.0); } }, type = () => { for (let n = R.pick(5, 8, 12); n > 0; n--) { const d = R(.24, .40); go(t, d * .42, R.pick(...P.keys)); go(t + d * .5, d * .45, P.near); t += d; } go(t, .30, P.over); t += .35; };
    const look = () => { const s = R(1.4, 3.6), a = R(-1.05, 1.05), l = up + R(-.03, .06), r = R(4, 12); gz.to(t, plus(E, [sin(a) * cos(l), -sin(l), cos(a) * cos(l)], r), .8, 1.2, .55); nods.to(t + .04, .62, [l - level, 1]); t += .5 + s; gz.to(t, C, .35, .7, .5); nods.to(t + .03, .66, [nod, 0]); seen = t; t += R(.7, 1.3); };
    const fill = end => { while (t < end) { const x = R(); if (t - seen > 11 && x < .42) look(); else if (x < .72) scroll(); else if (x < .88) type(); t += R(1.0, 5.5); } };
    row.forEach((s, n) => { const z = row[(n + 1) % row.length]; fill(t + (s.how === 'flat' && row.length > 2 ? R(5, 13) : R(20, 40))); if (R.chance(.5)) look(); t = change(t, s, z); });
    return finish(st, t);
  },
  at(me, S, st, t, time) {
    const u = turnOf(t, st.T), { p, b } = me, n = p.seed, v = st.trunk.at(u), c = TRUNK.length, [nod, away] = st.nod.at(u); for (let i = 0; i < c; i++) S[TRUNK[i]] = v[i]; S.nod = nod; S.stay = .9; S.quiet = .6; S.still = 0; S.help = 0; S.balance = 0; S.air = .0045 * b.k * breath(time, n);
    for (let i = 0; i < 2; i++) put(S.foot[i], b.foot[i], st.w, st.F[i].at(u)); st.gaze.play(S, u); for (const h of st.H) h.play(S, u);
    // The phone goes along with the chest, sinks a little when nobody looks at it, and is never quite still.
    const d = S.arm[st.j].d, k = b.k; d[0] = v[c] + .003 * k * drift(n + 1, time * .23); d[1] = v[c + 1] + .004 * k * drift(n + 2, time * .31) - .040 * k * away; d[2] = v[c + 2] + .003 * k * drift(n + 3, time * .27) + .006 * k * away; for (let i = 0; i < 3; i++) { S.nose[i] += d[i]; S.eye[i] += d[i]; S.from[i] += d[i]; } S.first = st.j; S.prop = prop;
  },
};
export const ACTS = { lean };
