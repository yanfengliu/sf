// The gripman of a cable car: both hands on a lever that moves, the whole body against it.
// The lever goes by the clock (../../cablecar/lever.js, on.lever is its seed), or it is wherever the caller says (pole: its upper end, for the right hand; pole2: the middle of the left one; points or functions of the clock). The hands are on it in every picture and never let go.
// The knob is no higher than the belt, so the arms come down to it: the right hand lies over the top, the ball in the hollow of the palm and the fingers hooked over the front, as on a gear stick; the left one closes round the shaft just below, with the latch before it under its fingers.
// How the body stands is worked out for three slants of the lever and two loads and runs on one curve through them. Whoever pulls hangs back from it with the weight: the hips go back and down a moment before the lever comes, the left foot braces on the rest ahead, the arms are
// long; when it is eased they follow it forward and stand up. Holding a rope that runs at 15 km/h with 150 to 250 N at the height of the belt takes a weight 15 to 25 cm behind the feet that push (a man of 80 kg), so that is how far back they are.
import * as K from '../pose.js'; import { dice, drift } from './track.js'; import { Hand, Gaze, finish } from './hand.js'; import { joint } from './posture.js'; import { Upright, height, within, placed } from './work.js'; import { pick } from './garden.js'; import { atop, round, formed, close, touching } from './grips.js'; import { turnOf } from './table.js'; import { ready } from './solve.js'; import { weights } from './smooth.js'; import { together } from './flesh.js'; import { leverAt, PIVOT, LENGTH, HELD, PITCH, HANDLE } from '../../cablecar/lever.js';
const { I } = K, D1 = Math.PI / 180, { sin, cos, min, max, hypot, atan2 } = Math, lerp = (a, b, t) => a + (b - a) * t, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = v => { const l = 1 / (hypot(v[0], v[1], v[2]) || 1); return [v[0] * l, v[1] * l, v[2] * l]; };
// Where the feet are in the car, for whoever stands somewhere else than in one. LEFT: middle of the left hand, metres below the middle of the ball. GLOVE: leather between skin and iron. ROD: half the thickness of the latch.
export const SPOT = [0, .735, -1.725], LEFT = .118, GLOVE = .0018, ROD = .006;
const LOADS = [.35, 1.35], share = w => (w - LOADS[0]) / (LOADS[1] - LOADS[0]), PARTS = ['x', 'z', 'yaw', 'roll', 'pitch', 'low', 'bend', 'turn', 'side', 'nod', 'aheadL', 'aheadR', 'share'], LEAD = .13; // LEAD: seconds by which the body goes ahead of the hands

// ---- the lever as the body sees it: { R: its upper end, L: middle of the left hand, A: up the shaft, N: the side away from the body, a: how far it leans to them, load, squeeze }
const seen = (p, v) => { const c = cos(p.yaw), s = sin(p.yaw), x = v[0] - p.x, z = v[2] - p.z; return [c * x - s * z, v[1] - p.y, s * x + c * z]; }, home = v => [SPOT[0] - v[0], v[1] - SPOT[1], SPOT[2] - v[2]];
const point = (q, t) => { const v = typeof q === 'function' ? q(t) : q; return v.isVector3 ? [v.x, v.y, v.z] : v; }, own = me => me.on.lever !== undefined || !me.p.pole2;
const frame = (R, L, load, squeeze) => { const A = unit(plus(R, L, -1)), d = A[2], N = unit([-A[0] * d, -A[1] * d, 1 - A[2] * d]); return { R, L, A, N, a: atan2(-A[2], A[1]), load, squeeze }; };
export function leverOf(me, time) {
  const { p, on } = me; if (!own(me)) return frame(seen(p, point(p.pole, time)), seen(p, point(p.pole2, time)), on.load ? point(on.load, time) : 1, 0);
  const l = leverAt(time, on.lever ?? p.seed), to = p.matrix ? v => seen(p, v) : home, k = to(l.knob), A = unit(plus(k, to(l.low), -1)); return frame(k, plus(k, A, -LEFT), l.load, l.squeeze);
}
// The same for a slant that it is not at now: turned about its pivot.
const slanted = (me, f, a) => { const long = own(me) ? LENGTH : 1, apart = hypot(...plus(f.R, f.L, -1)), P = plus(f.R, f.A, -long), flat = unit([f.N[0], 0, f.N[2]]), A = [-flat[0] * sin(a), cos(a), -flat[2] * sin(a)]; return frame(plus(P, A, long), plus(P, A, long - apart), 1, 0); };

// ---- hands
// Right: how far the shaft leans out of the palm towards the fingertips. Left, with the thumb up: how far the shaft lies across the palm (degrees) and where on the fingers.
const OVER = [14, 22, 30], ROUND = [[-6, .080], [-15, .080], [-23, .079]];
// Fingers of the left hand go round the shaft and the latch before it: open far apart, squeezed close together. roll: how the hand lies on the shaft.
const fist = (b, i, [tilt, f], gap = 0, roll = 0) => formed(b, i, h => { const o = { thick: GLOVE, tilt: tilt * D1, f, along: .022 }; if (!gap) return round(h, HANDLE.bar, o); const v = ready(fist(b, i, [tilt, f])), a = v.a3, u = v.u3, X = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]], w = u.map((x, c) => x * cos(roll) + X[c] * sin(roll)), d = [h.F, h.N, h.S].map(q => w[0] * q[0] + w[1] * q[1] + w[2] * q[2]); return round(h, HANDLE.bar, { ...o, more: [[d[0] * gap, d[1] * gap, ROD, d[2] * gap]], hooked: [.85, .80, .84, .92], over: 0, beta: -.45 }); });
const over = (b, i, tilt) => formed(b, i, h => atop(h, { ball: HANDLE.ball, bar: HANDLE.bar, tilt: tilt * D1, thick: GLOVE }));
class Grasp extends Hand { fingers(L, w) { super.fingers(L, w); if (this.tight && this.squeeze > .001) close(L, this.tight, this.squeeze * w); } }

// ---- how somebody stands to it
class Stance extends Upright {
  constructor(me, R, F) { super(me, R, F); this.foot.forEach((f, i) => { f.y = F[i][3]; }); }
  sit(t) { return this.me.probe(t, S => this.F.forEach(([x, z, yaw, y], i) => S.foot[i].set(x, z, yaw, y))); }
  // The nearest posture to t in which both hands (wrists W) are within reach and the weight is where it should be: tried in small steps, one thing after the other. most: how long each arm may be, as a share of itself; hang: see poise.
  settle(t0, on, W, most, hang) {
    const A = this.L1 + this.L2, want = { ...t0 }, S = { share: .035, pitch: .09, bend: .08, side: .08, turn: .14, roll: .05 }, names = Object.keys(S), cost = t => { const pr = this.poise(t, on, W, t.share, hang); let c = 0; for (const n of names) c += ((t[n] - want[n]) / S[n]) ** 2; for (const i of [0, 1]) { const s = joint(pr, I.arm[i]), e = hypot(W[i][0] - s[0], W[i][1] - s[1], W[i][2] - s[2]) / A - most[i]; if (e > 0) c += (e / .010) ** 2; } return c; };
    let t = { ...t0 }, c = cost(t); for (const h of [.6, .3, .15]) for (let n = 0; n < 5; n++) { let hit = false; for (const k of names) for (const s of [1, -1]) { const q = { ...t, [k]: t[k] + s * S[k] * h }; if (k === 'share' && (q.share > .985 || q.share < .80)) continue; const v = cost(q); if (v < c - 1e-3) { c = v; t = q; hit = true; break; } } if (!hit) break; } this.cost = c; this.poise(t, on, W, t.share, hang); return t;
  }
}
const Q0 = new Float64Array(4), basis = (f, o) => { K.basis(o, f.A[0], f.A[1], f.A[2], f.N[0], f.N[1], f.N[2]); return o; };
const gripman = {
  body: 'stand', chest: true, *make(me) {
    const R = dice(me.p.seed * 173 + 29), k = me.b.k, now = leverOf(me, 0), mine = own(me), F = [[(.150 + R(-.012, .012)) * min(1, k), .285 * k, R(.04, .14), 0], [-R(.125, .150) * k, -R(.07, .11) * k, -R(.30, .46), 0]], D = new Stance(me, R, F), st = { D, F };
    st.as = mine ? [HELD - 6.2 * PITCH, HELD - 2.8 * PITCH, HELD + .5 * PITCH] : [now.a - .20, now.a, now.a + .20]; const all = []; st.as.forEach((a, n) => { for (const w of LOADS) all.push({ a, w, s: n / 2, f: slanted(me, now, a) }); });
    // ---- the trunk, with the wrists about where they will be
    const loose = R(-.03, .03), easy = u => ({ x: 0, z: .16, y: 0, yaw: -.06, roll: -.02, share: lerp(.950, .905, u), pitch: lerp(.12, .06, u), low: .03, bend: lerp(.08, .12, u) + loose * .5, turn: lerp(-.16, -.24, u) + loose, side: lerp(-.05, -.09, u), nod: lerp(-.04, .02, u), aheadL: .10, aheadR: .02 }), on = u => lerp(.50, .44, u), most = u => [lerp(.945, .965, u), lerp(.91, .95, u)], hang = (u, s) => lerp(lerp(-.03, .05, u), lerp(-.01, .10, u), s), stand = (q, W) => { const u = share(q.w); q.t = D.settle(easy(u), on(u), W, most(u), hang(u, q.s)); q.pr = D.sit(q.t); };
    for (const q of all) { yield; stand(q, [plus(plus(q.f.L, [0, .03, -.070], k), [.03, 0, 0]), plus(plus(q.f.R, [0, .035, -.075], k), [-.015, 0, 0])]); }
    // ---- the hands on the shaft: chosen for the whole way of the lever
    const rel = st.rel = [], P = all.map(q => q.pr), choose = function* (i, L, make, at, each) { let best = null; for (const o of L) { yield; const b = pick(D, P, i, make(o), all.map(q => [at(q.f), q.f.A, q.f.N]), { rolls: 24, most: best ? best.sum : 1e9, each }); if (b) best = { ...b, o }; } const { s } = best, f = all[0].f; rel[i] = within([i ? f.R : f.L, f.A, f.N], s); Object.assign(rel[i], { s, roll: best.roll, o: best.o, sum: best.sum }); };
    yield* choose(1, OVER, o => over(me.b, 1, o), f => f.R, r => { const c = cos(r); return c < .3 ? 1e6 : (max(0, .7 - c) / .15) ** 2; }); yield* choose(0, ROUND, o => fist(me.b, 0, o), f => f.L, r => { const c = cos(r); return c < .15 ? 1e6 : (max(0, .5 - c) / .2) ** 2; });
    // ---- once more, now that it is known where the wrists are
    const place = (f, i) => placed(i ? f.R : f.L, basis(f, Q0), rel[i], { ...rel[i].s, q: new Float64Array(4), p: [0, 0, 0], el: null });
    for (const q of all) { yield; stand(q, [0, 1].map(i => place(q.f, i).p)); }
    st.E = []; for (const i of [0, 1]) { yield; st.E[i] = together(me, i, all.map(q => ({ pr: q.pr, s: place(q.f, i) }))); } st.P = all.map(q => PARTS.map(n => q.t[n] ?? 0));
    st.H = [0, 1].map(i => { const s = place(all[0].f, i), gap = !i && mine, r = rel[i]; if (gap) s.g = fist(me.b, 0, r.o, HANDLE.gap[0], r.roll); s.el = { bone: -1, at: [0, 0, 0], turn: st.E[i][0] }; const h = new Grasp(me, i, s); if (gap) h.tight = fist(me.b, 0, r.o, HANDLE.gap[1], r.roll); h.squeeze = 0; return h; });
    // ---- the eyes: on the street ahead, and now and then for a moment somewhere else
    const eye = me.lips + .06 * k, road = () => [R(-1.6, 1.6), eye - R(.5, 2.2), R(16, 34)], G = st.gaze = new Gaze(road(), .90, .5), T = R(50, 70); let c = R(3, 6); while (c < T - 6) { const [p, sh, stay] = R.pick([road(), .90, 0], [road(), .90, 0], [[R(5, 9), eye - .4, R(6, 12)], .82, R(.8, 1.6)], [[-R(5, 9), eye - .4, R(6, 12)], .82, R(.8, 1.6)], [[-R(1.2, 2), eye - .5, R(1.5, 2.5)], .7, R(.7, 1.2)]); G.to(c, p, sh, .5); if (stay) G.to(c + stay, road(), .90, .5); c += stay + R(3.4, 7); } 
    // For tests: how far the fingers are from the iron, and the middle of each hand from its place.
    st.touches = (pr, S) => { const { p } = me, c = cos(p.yaw), s = sin(p.yaw), W = v => [p.x + c * v[0] + s * v[2], p.y + v[1], p.z - s * v[0] + c * v[2]], f = st.now, rod = (a, l, r) => ({ a: W(a), b: W(plus(a, f.A, l)), r }), L = [rod(plus(f.R, f.A, -.6), .6, HANDLE.bar), rod(f.R, .0001, HANDLE.ball)], o = []; if (mine) L.push(rod(plus(plus(f.R, f.A, HANDLE.latch[0] - LENGTH), f.N, lerp(HANDLE.gap[0], HANDLE.gap[1], f.squeeze)), HANDLE.latch[1] - HANDLE.latch[0], ROD)); for (const i of [0, 1]) touching(me.b, pr, i, L, GLOVE).forEach((d, j) => { if (d < 0 || !i || j === 1 || j === 2) o.push([`${'LR'[i]} finger ${j}`, d]); }); void S; return o; };
    return finish(st, T);
  },
  at(me, S, st, t, time) {
    const u = turnOf(t, st.T), n = me.p.seed, f = leverOf(me, time), l = leverOf(me, time + LEAD), W = weights(st.as, min(st.as[2] + .05, max(st.as[0] - .05, l.a)), st.w ??= new Float64Array(3)), g = share(l.load), E = weights(st.as, f.a, st.v ??= new Float64Array(3)), e = share(f.load), P = st.P; S.stay = .8; S.still = 0; S.help = 0; S.balance = 0; let long = 0;
    PARTS.forEach((name, j) => { let v = 0; for (let a = 0; a < 3; a++) v += W[a] * (P[a * 2][j] * (1 - g) + P[a * 2 + 1][j] * g); if (name === 'share') long = v; else S[name] = v; }); S.x += .004 * drift(n + 1, time * .33); S.z += .004 * drift(n + 2, time * .29); S.bend += .010 * drift(n + 3, time * .27); S.turn += .015 * drift(n + 4, time * .21);
    st.F.forEach(([x, z, yaw, y], i) => S.foot[i].set(x, z, yaw, y).knee(i ? -.42 : .16, .15, 1)); S.y = height(me, S, S.foot, long); st.gaze.play(S, u); basis(f, Q0); st.now = f;
    for (const i of [0, 1]) { const h = st.H[i], s = h.L[0].s; placed(i ? f.R : f.L, Q0, st.rel[i], s); let v = 0; for (let a = 0; a < 3; a++) v += E[a] * (st.E[i][a * 2] * (1 - e) + st.E[i][a * 2 + 1] * e); s.el.turn = v; h.squeeze = i ? 0 : f.squeeze; h.play(S, u); }
    const pull = max(0, l.load - 1) / .35; S.effort = .10 + .30 * pull; S.add = Object.assign(st.face ??= {}, { press: .28 * pull, squint: .20 * pull, browDown: .16 * pull }); if (me.on.plain) plain(me, S, f);
  },
};
// On the review stage: the lever as it is in the car, and the rest for the left foot.
function plain(me, S, f) { S.put('griplever', f.R, f.A, f.N); if (own(me)) S.put('griplatch', plus(plus(f.R, f.A, HANDLE.latch[0] - LENGTH), f.N, lerp(HANDLE.gap[0], HANDLE.gap[1], f.squeeze)), f.A, f.N); S.put('gripplate', [0, 0, SPOT[2] - PIVOT[2]]); }
export const ACTS = { grip: gripman };
