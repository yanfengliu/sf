// How people sit: where the feet are and when they move, legs crossed or hanging, hands on the thighs, on the table, in each other. Every act on a seat starts from here.
import { B } from '../rig.js'; import { I } from '../pose.js'; import { grip } from './grips.js'; import { Track, drift } from './track.js'; import { spot } from './hand.js'; import { ease, unit } from './limbs.js';
const { sin, cos, sqrt, max, min, abs, PI, hypot } = Math, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, D = PI / 180;
// Measures of a leg on this seat. short: how much too high the seat is for feet flat on the floor.
export function seatOf(me) {
  const { b, fit } = me, drop = me.drop - me.rung, l = b.limbs.leg[0], h = b.foot[0].h, hip = drop + me.rise, thick = fit.T[2][1] * .75, knee = l.L2 + h, short = drop + thick - knee, k = min(hip - .01, max(knee, drop + thick)), far = sqrt(max(.01, l.L1 * l.L1 - (hip - k) ** 2)); return { hip, knee, short, far, half: b.halfHip, L1: l.L1, L2: l.L2, h, hang: short > .075 * b.k, ky: drop + thick, skirt: me.it.skirt ? 1 : 0 };
}
// How far apart somebody keeps the feet.
export const apart = (me, R, s = seatOf(me)) => s.skirt ? .055 : me.it.sex === 'f' ? R(.060, .115) : me.it.child ? R(.07, .14) : R(.11, .19);
// Where both feet go: [x, z, yaw, y, pitch] each.
export function footing(me, R, s, kind, open) { const k = me.size, up = s.short > .012 ? clamp(s.short / .10, .12, .45) : 0, z = s.far; const a = R(-.03, .05) * k, w = open * k, y = R(.06, .30), q = R.chance(.5) ? 0 : 1, o = kind === 'step' ? [[w, z + R(.04, .11) * k, y, 0, 0], [-w * .9, z - R(.12, .20) * k, -y * .6, 0, R(.45, .75)]] : kind === 'ankles' ? [[-.045 * k, z + R(.12, .17) * k, -.10, 0, up], [.050 * k, z + R(.02, .05) * k, .12, 0, up * .5]] : kind === 'back' ? [[w * .8, z - R(.14, .20) * k, .06, 0, R(.5, .8)], [-w * .8, z - R(.15, .22) * k, -.06, 0, R(.5, .8)]] : kind === 'out' ? [[w * .8, z + R(.24, .30) * k, y, .004, -R(.28, .45)], [-w * .7, z + R(.18, .28) * k, -y, .004, -R(.28, .45)]] : [[w, z + a, y, 0, up], [-w, z + a + R(-.05, .05) * k, -y * R(.6, 1.3), 0, up]]; if (q) { const [l, r] = o; return [[-r[0], r[1], -r[2], r[3], r[4]], [-l[0], l[1], -l[2], l[3], l[4]]]; } return o; }
// A round of legs: feet stand somewhere for half a minute, then one moves, then the other.
//   kinds: 'flat' 'step' (one foot back, heel up) 'ankles' (crossed) 'back' (under the seat, on the toes) 'out' (legs stretched, on the heels) 'over' (one leg over the other)
export function legs(me, R, T, kinds = ['flat', 'step', 'ankles', 'back'], calm = 34) {
  const s = seatOf(me), k = me.size, kid = me.it.child, open = apart(me, R, s), st = { seat: s, T, open, hang: s.hang, over: 0 };
  if (s.hang) { st.swing = { rate: 1 / (2.05 * sqrt(s.L2 + .08)), amp: R(.12, .38), phase: R(6.28), rest: R(-.10, .16), cross: R.chance(.35), rows: Array.from({ length: Math.ceil(T / 9) }, () => R.chance(kid ? .55 : .15) ? R(.5, 1) : R(.04, .15)) }; return st; }
  const place = kind => footing(me, R, s, kind, open);
  let now = place(R.pick(...kinds)); st.tr = now.map(v => new Track(v)); let t = R(6, calm); while (t < T - 6) { const n = place(R.pick(...kinds)), a = R.chance(.5) ? 0 : 1, both = R.chance(.75); st.tr[a].to(t, R(.55, .8), n[a], { lift: [0, 0, 0, R(.02, .04), .10], foot: true }); if (both) st.tr[1 - a].to(t + R(.25, .7), R(.55, .8), n[1 - a], { lift: [0, 0, 0, R(.02, .04), .10], foot: true }); t += R(.5, 1.5) * calm; } for (const q of st.tr) { const last = q.L.at(-1); if (last && q.now.some((x, i) => abs(x - q.first[i]) > 1e-9)) q.to(max(last.t, T - .75), .7, q.first, { lift: [0, 0, 0, .03, .10], foot: true }); q.close(T, .05); } return st;
}
const O = new Float64Array(5);
export function sitLegs(me, S, st, t, time) {
  const s = st.seat, up = me.rung; S.x += .006 * drift(me.p.seed + 9, time * .05); if (st.hang) {
    const w = st.swing, u = ((t / 9) % w.rows.length + w.rows.length) % w.rows.length, k = Math.floor(u), f = u - k, e = ease(0, .35, f), amp = w.amp * lerp(w.rows[(k + w.rows.length - 1) % w.rows.length], w.rows[k], e); for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1, x = S.x + sd * (w.cross ? .030 : st.open * me.size), hz = S.z, dy = s.hip - s.ky, kz = hz + sqrt(max(.01, s.L1 * s.L1 - dy * dy)), a = w.rest + (w.cross && i ? .10 : 0) + amp * sin(t * 6.283 * w.rate + w.phase + (w.cross ? 0 : i * 2.7)) + .03 * drift(me.p.seed + 20 + i, time * .4), g = me.b.foot[i], low = g.ball * sin(.35) + (g.h - g.th) + g.th + .012, ay = max(low, s.ky - s.L2 * cos(a)); const q = S.foot[i].set(x - (w.cross ? sd * .06 : 0) * me.size, kz + s.L2 * sin(a), sd * .10, ay + up, .36 - a * .7); q.free = true; q.knee(sd * .04, .8, .6); } return;
  }
  for (let i = 0; i < 2; i++) { const v = st.tr[i].at(t, O), sd = i ? -1 : 1; const want = sd * max(.050 * me.size, abs(v[0]) * .55 + s.half * .45); S.foot[i].set(v[0], v[1], v[2], v[3] + me.rung, v[4]).knee((want - (sd * s.half + v[0]) / 2 - S.x * .5) / (.26 * me.size), .78, .62); } // the knees stay side by side, also over crossed ankles
  if (st.over) crossOver(me, S, st, t);
}
// One leg lies over the other. st.over = { i: the upper leg, w(t): how far, foot: how it dangles }.
function crossOver(me, S, st, t) {
  const o = st.over, s = st.seat, i = o.i, sd = i ? -1 : 1, w = o.w ? o.w.at(t)[0] : 1; if (w < .001) return; const k = me.b.k, T0 = me.fit.T, gap = (T0[2][0] + T0[1][1]) * .80, hy = (S.y ?? s.hip + me.rung) - me.rung, x0 = S.x + sd * s.half, z0 = S.z, ky = min(hy + s.L1 * .62, s.knee + gap), kx = -sd * .035 * k, kz = z0 + sqrt(max(.01, s.L1 ** 2 - (ky - hy) ** 2 - (kx - x0) ** 2)), wag = .07 * drift(me.p.seed + 31, t * .7) + (o.foot ?? 0) * sin(t * 6.283 * 1.1) * max(0, drift(me.p.seed + 32, t * .11)), a = .42 + wag, out = .16, f = S.foot[i], ax = kx - sd * out * s.L2, ay = ky - s.L2 * cos(a) * sqrt(1 - out * out), az = kz + s.L2 * sin(a) * sqrt(1 - out * out), v = st.tr[i].at(t, O); // the lower leg stands under the middle
  const l = S.foot[1 - i], v2 = st.tr[1 - i].at(t, O); l.set(lerp(v2[0], sd * .010 * k, w), lerp(v2[1], s.far + .03 * k, w), lerp(v2[2], -sd * .04, w), v2[3] + me.rung, v2[4] * (1 - w)); l.knee(sd * .1 * w, .78, .62); f.free = true; const g = me.b.foot[i], h0 = v[3] + g.h; f.set(lerp(v[0], ax, w), lerp(v[1], az, w), lerp(v[2], -sd * .10, w), lerp(h0, ay, w) + .10 * w * (1 - w) + me.rung, lerp(v[4], .30 - wag * 2, w)); const mx = (x0 + ax) / 2, my = (hy + ay) / 2, mz = (z0 + az) / 2, p = unit([kx - mx, ky - my, kz - mz]); f.knee(lerp(0, p[0], w), lerp(.78, p[1], w), lerp(.62, p[2], w));
}
// Against the back of the chair, by w: the hips go to the rear of the seat, the shoulder blades lie on the rest, the head comes forward again. on.back: metres from the place of the hips to the rest, 0: there is none.
export const recline = me => { const d = me.on.back ?? .24, k = me.b.k; return d ? Math.asin(clamp((d - .06 - me.fit.K[4]) / (.33 * k), .04, .34)) : 0; };
export function against(me, S, w = 1) { const a = recline(me) * w; if (!a) return 0; S.z -= .06 * w; S.pitch -= a; S.nod += a * .5; return a; }
// ---- hands at rest
// On the own thigh. u: how far towards the knee (less, if the arm is too short), x: metres towards the outside, turn: how far the fingers point inwards.
export function onThigh(me, i, u = .72, o = {}) { const s = seatOf(me), h = me.shoulder(i, -.26), sd = i ? -1 : 1, ok = u => hypot(sd * s.half * 1.4 - h[0], lerp(s.hip, s.ky, u) + .10 * me.b.k - h[1], s.far * u - .06 - h[2]) < me.b.limbs.A * .90; while (u > .18 && !ok(u)) u -= .03; return thigh(me, i, u, o); }
// A point on the upper side of a thigh, h above the cloth, from its joint in the axes of the standing body.
export function onTop(me, leg, u, x = 0, h = 0) { const b = me.b, A = I.thigh[leg] * 3, Z = B['shin' + 'LR'[leg]] * 3, d = [0, 1, 2].map(c => (b.b[Z + c] - b.b[A + c]) * b.k), T = me.fit.T, f = u < .5 ? lerp(T[0][0], T[1][0], clamp((u - .25) / .25)) : lerp(T[1][0], T[2][0], clamp((u - .5) / .3)); return [d[0] * u + (leg ? -x : x), d[1] * u, d[2] * u + f + h]; }
function thigh(me, i, u, { x = 0, turn = .45, g = 'lap', leg = i, lift = 0, roll = 0 } = {}) {
  const sd = i ? -1 : 1, at = onTop(me, leg, u, x, lift); const F = unit([-sd * sin(turn), -cos(turn), -.10]), N = unit([-sd * sin(roll), 0, -cos(roll)]); return spot(me, i, { g, bone: I.thigh[leg], at, F, N, under: true, own: .35, pole: [sd * .25, 0, -.25] });
}
// Flat or loosely closed on a table: at x, z; y is the surface. turn: how far the fingers point inwards; kind 'side': on the edge of the hand, thumb up.
export function onTable(me, i, x, z, { turn = .5, kind = 'lap', y = me.on.table, tip = 0 } = {}) {
  const sd = i ? -1 : 1, u = me.b.hands[i].size, F = [-sd * sin(turn), 0, cos(turn)]; if (kind === 'side') return spot(me, i, { g: 'rest', at: [x, y + .040 * u + .004, z], F: [F[0], -.05, F[2]], N: unit([-sd * cos(turn), -.35, -sin(turn)]), pole: [sd * .2, 0, 0], loose: [[[0, 1, 0], 1.0]] }); return spot(me, i, { g: kind, at: [x, y + (kind === 'fist' ? .055 : kind === 'flat' ? .012 : .010) * u, z], F: [F[0], -.02 - tip, F[2]], N: [0, -1, 0], pole: [sd * .2, 0, 0], loose: [[[0, 1, 0], 1.0]] });
}
// Hand in hand with oneself: both at one point, palms together, fingers at a right angle. N: the way the right palm looks; FR, FL: fingers.
export function folded(me, at, N, FR, { bone = -1, own = .5 } = {}) { const n = unit(N), fr = unit(FR), fl = [n[1] * fr[2] - n[2] * fr[1], n[2] * fr[0] - n[0] * fr[2], n[0] * fr[1] - n[1] * fr[0]], sg = fl[1] * .3 + fl[2] * .7 < fl[0] * .6 ? -1 : 1; return [spot(me, 0, { g: 'clasp', r: 1, at, bone, F: fl.map(v => v * sg), N: n.map(v => -v), own }), spot(me, 1, { g: 'clasp', r: 1, at, bone, F: fr, N: n, own })]; }
export { drift, grip, abs };
