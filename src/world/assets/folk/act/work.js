// Work that people do on their feet with a tool in both hands: sweeping.
// The tool moves as one piece and both hands go with it, so nothing slips in the grip; how the hands lie on the shaft is chosen for the whole stroke, how the elbows turn is worked out at five moments of it. The trunk goes a little ahead of the
// broom, the weight from one foot to the other, and whoever has cleaned one side goes round the heap with small steps.
// Times are my own counts, going through the movement with a broom in mind; I found no measured ones: the pull .64 to .80 s, back through the air .46 to .56 s, three to five strokes from one place.
import * as K from '../pose.js'; import { B } from '../rig.js'; import { Track, dice, drift } from './track.js'; import { Hand, Gaze, finish } from './hand.js'; import { joint } from './posture.js'; import { Loose } from './ground.js'; import { Flesh } from './flesh.js'; import { pick } from './garden.js'; import { grip } from './grips.js'; import { turnOf } from './table.js'; import { ankle, ahead } from './solve.js'; import { BROOM } from './goods.work.js';
const { I } = K, { sin, cos, min, max, abs, hypot, sqrt, PI } = Math, lerp = (a, b, t) => a + (b - a) * t, ease = (a, b, x) => { x = (x - a) / (b - a); return x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); }, V = new Float64Array(3), plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
// Something known at the beginning, in the middle and at the end of a stroke, at s of it.
const three = (L, s) => L[0] * (2 * s - 1) * (s - 1) + L[1] * 4 * s * (1 - s) + L[2] * s * (2 * s - 1);

// ---- standing on two feet
// How high the hips can be over feet that stand where they do; the longer leg keeps so much bend (share of its length). o: x, z, yaw, roll of the hips.
export function height(me, o, foot, share = .985) {
  const b = me.b, q = me.hip9 ??= [0, 1, 2].map(c => (b.b[I.thigh[0] * 3 + c] - b.b[c]) * b.k), l = b.limbs.leg[0], L = (l.L1 + l.L2) * share, c = cos(o.yaw ?? 0), s = sin(o.yaw ?? 0), r = sin(o.roll ?? 0), y = [0, 0];
  for (let i = 0; i < 2; i++) { const sd = i ? -1 : 1, f = foot[i], g = b.foot[i], a = ahead(g, f.pitch ?? 0), dx = f.x + sin(f.yaw) * a - o.x - sd * q[0] * c - q[2] * s, dz = f.z + cos(f.yaw) * a - o.z + sd * q[0] * s - q[2] * c; y[i] = (f.y ?? 0) + ankle(g, f.pitch ?? 0) + sqrt(max(.01, L * L - dx * dx - dz * dz)) - q[1] - sd * q[0] * r; } const m = (y[0] + y[1]) / 2, d = (y[0] - y[1]) / 2; return m - sqrt(d * d + 4e-5);
}
// Postures of somebody who stands. F: where the feet are, [x, z, yaw] each.
export class Upright extends Loose {
  constructor(me, R, F) { super(me, R); this.F = F; this.foot = F.map(([x, z, yaw]) => ({ x, z, yaw })); }
  sit(t) { return this.me.probe(t, S => this.F.forEach(([x, z, yaw], i) => S.foot[i].set(x, z, yaw))); }
  // Brings the weight over the feet: on is the share of the left one, W where the hands are, hang how far behind the feet it is for somebody who hangs on what the hands hold. Shares of the body as in solve.js (de Leva 1996).
  poise(t, on, W = null, share = .975, hang = 0) {
    const { me, F, k } = this; let pr; for (let n = 0; n < 6; n++) {
      t.y = height(me, t, this.foot, share); pr = this.sit(t); const x = i => pr.T[i * 3], z = i => pr.T[i * 3 + 2]; let mx = x(B.head) * .069 + (x(B.spine2) + x(0)) * .2175, mz = (z(B.head) + .02) * .069 + (z(B.spine2) + z(0) + .04 * k) * .2175; for (let i = 0; i < 2; i++) { const w = W ? W[i] : joint(pr, I.hand[i]); mx += (x(I.arm[i]) * .55 + w[0] * .45) * .049 + lerp(x(0), F[i][0], .42) * .201; mz += (z(I.arm[i]) * .55 + w[2] * .45) * .049 + (lerp(z(0), F[i][1] + .03, .42)) * .201; }
      const ex = F[0][0] * on + F[1][0] * (1 - on) - mx / 1.004, ez = F[0][1] * on + F[1][1] * (1 - on) + .045 * k - hang - mz / 1.004; if (hypot(ex, ez) < .0015) break; t.x += ex * 1.16; t.z += ez * 1.16;
    } return pr;
  }
}

// The same for feet with a height of their own and a raised heel ([x, z, yaw, y, pitch] each, pitch < 0: heel up), and with a search for the posture that suits both hands.
export class Stance extends Upright {
  constructor(me, R, F) { super(me, R, F); this.foot.forEach((f, i) => { f.y = F[i][3] ?? 0; f.pitch = F[i][4] ?? 0; }); }
  sit(t) { return this.me.probe(t, S => this.F.forEach(([x, z, yaw, y = 0, pitch = 0], i) => S.foot[i].set(x, z, yaw, y, pitch))); }
  // The nearest posture to t in which both hands (wrists W) are within reach and the weight is where it should be: tried in small steps, one thing after the other. most: how long each arm may be, as a share of itself; hang: see poise; S: how far each part may be from where it is wanted at the same price.
  settle(t0, on, W, most, hang = 0, S = { share: .035, pitch: .09, bend: .08, side: .08, turn: .14, roll: .05 }) {
    const A = this.L1 + this.L2, want = { ...t0 }, names = Object.keys(S), cost = t => { const pr = this.poise(t, on, W, t.share, hang); let c = 0; for (const n of names) c += ((t[n] - want[n]) / S[n]) ** 2; for (const i of [0, 1]) { const s = joint(pr, I.arm[i]), e = hypot(W[i][0] - s[0], W[i][1] - s[1], W[i][2] - s[2]) / A - most[i]; if (e > 0) c += (e / .010) ** 2; } return c; };
    let t = { ...t0 }, c = cost(t); for (const h of [.6, .3, .15]) for (let n = 0; n < 5; n++) { let hit = false; for (const k of names) for (const s of [1, -1]) { const q = { ...t, [k]: t[k] + s * S[k] * h }; if (k === 'share' && (q.share > .985 || q.share < .80)) continue; const v = cost(q); if (v < c - 1e-3) { c = v; t = q; hit = true; break; } } if (!hit) break; } this.cost = c; this.poise(t, on, W, t.share, hang); return t;
  }
}

// ---- a tool that both hands hold
// Its frame [at, Y, Z] as an attitude, and how a hand lies in it.
const flat = (y, z) => { const d = y[0] * z[0] + y[1] * z[1] + y[2] * z[2], v = plus(z, y, -d), l = 1 / (hypot(...v) || 1); return v.map(x => x * l); }, basis = ([, Y, Z], o) => { K.basis(o, Y[0], Y[1], Y[2], ...flat(Y, Z)); return o; };
export const within = (f, s) => { const c = basis(f, new Float64Array(4)), q = new Float64Array(4); c[0] *= -1; c[1] *= -1; c[2] *= -1; K.mul(q, 0, c, 0, s.q, 0); K.rot(c, 0, s.p[0] - f[0][0], s.p[1] - f[0][1], s.p[2] - f[0][2], V); return { q, p: [V[0], V[1], V[2]] }; };
export const placed = (at, q, r, o) => { K.mul(o.q, 0, q, 0, r.q, 0); K.rot(q, 0, r.p[0], r.p[1], r.p[2], V); o.p[0] = at[0] + V[0]; o.p[1] = at[1] + V[1]; o.p[2] = at[2] + V[2]; return o; };

// ---- sweeping
const PARTS = ['x', 'z', 'yaw', 'roll', 'pitch', 'low', 'bend', 'turn', 'side', 'nod', 'aheadL', 'aheadR'], QB = new Float64Array(4), F3 = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
// The broom at s of a stroke (0 where the pull begins, 1 where it ends), so far above the ground, so far nearer or farther, and by `up` stood upright: [its foot, along the shaft, out of the flat side].
function broom(st, s, lift, dz, up, o = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]) {
  const { P, Q, U, N, a } = st, [p, Y, Z] = o, w = 1 - up; p[0] = three(P[0], s) * w + U[0][0] * up; p[1] = lift; p[2] = (three(P[1], s) + dz) * w + U[0][1] * up; const dx = three(Q[0], s) * w + U[1][0] * up - p[0], dz1 = (three(Q[1], s) + dz * .5) * w + U[1][1] * up - p[2]; Y[0] = dx / a; Y[2] = dz1 / a; Y[1] = sqrt(1 - Y[0] * Y[0] - Y[2] * Y[2]);
  const n = N * (s - .5) * w; Z[0] = cos(n); Z[1] = 0; Z[2] = -sin(n); const c = Y[0] * Z[0] + Y[2] * Z[2], e = (Y[2] * Z[0] - Y[0] * Z[2]) / sqrt(1 - c * c); p[1] += max(0, abs(e + Y[1] * BROOM.cut) * BROOM.half - .005) * st.h; return o; // standing steeper than its bristles are cut it rests on their corner
}
const sweep = {
  body: 'stand', chest: true, *make(me) {
    const R = dice(me.p.seed * 167 + 59), k = me.b.k, h = me.b.H / 1.75, m = R.chance(.88) ? 1 : 0, o = 1 - m, sm = m ? -1 : 1, so = -sm, wide = R(.165, .20) * k, F = []; F[m] = [sm * wide, -R(.05, .11) * k, sm * R(.22, .42)]; F[o] = [so * wide, R(.03, .08) * k, so * R(.08, .25)];
    const st = { m, h, a: BROOM.top * h }, D = st.D = new Upright(me, R, F), hold = []; hold[o] = BROOM.top * h; hold[m] = hold[o] - R(.245, .315) * h * ((D.L1 + D.L2) / (.537 * h)) ** 2; // who has short arms takes it higher up, not a deeper bow
    // ---- the trunk at the beginning, in the middle and at the end of a stroke, and standing upright
    const stoop = R(.05, .14), on = s => .5 + sm * lerp(.10, -.12, s), lean = s => ({ x: 0, z: 0, y: 0, yaw: sm * lerp(.14, -.03, s), roll: sm * lerp(.012, -.018, s), pitch: .07 + stoop * .4, low: .05, bend: .15 + stoop, turn: sm * lerp(.15, -.10, s), side: -sm * lerp(.05, -.01, s), nod: .06, aheadL: .04, aheadR: .04 }), S3 = [0, .5, 1], T3 = S3.map(lean);
    yield; const q = R.chance(.5) ? 1 : -1, tu = { x: 0, z: 0, y: 0, yaw: sm * R(-.05, .12), roll: q * R(.02, .045), pitch: .01, low: 0, bend: R(.01, .06), turn: sm * R(-.06, .08), side: -q * R(.02, .05), nod: 0, aheadL: 0, aheadR: 0 }, onU = .5 + q * R(.20, .34); let pr = T3.map((t, j) => D.poise(t, on(S3[j]))), pu = D.poise(tu, onU, null, .988);
    const mid = p => p.T[B.spine2 * 3], front = p => { const f = new Flesh(me, p); return max(...[1.02, 1.12, 1.22].map(y => f.front(mid(p) + so * .02 * h, y * h))); }, zq = front(pr[1]) + .11 * k, zu = front(pu) + .12 * k, xu = mid(pu), zp = zq + BROOM.cut * BROOM.top * .96 * h;
    st.P = [[sm * .46 * h, sm * .13 * h, so * .17 * h], [zp - .13 * h, zp, zp - .03 * h]]; st.Q = [[sm * .03 * h, so * .025 * h, so * .085 * h], [zq, zq + .004, zq + .008]]; st.U = [[xu + sm * R(.12, .20) * h, zu + .07 * h], [xu + sm * .03 * h, zu]]; st.N = -sm * .34; st.c = zp;
    // ---- the hands on the shaft
    const at = (f, i) => plus(f[0], f[1], hold[i]), f3 = S3.map(s => broom(st, s, 0, 0, 0)), fu = broom(st, 0, 0, 0, 1), near = (f, i) => plus(at(f, i), [(i ? -1 : 1) * .045 * k, -.01, -.065 * k]), all = [...f3, fu], tr = [...T3, tu], rel = st.rel = [], g = [], own = (n, W) => D.poise(tr[n], n < 3 ? on(S3[n]) : onU, W, n < 3 ? .975 : .988);
    for (let n = 0; n < 4; n++) { yield; D.reach(tr[n], [0, 1].map(i => [i, near(all[n], i)]), .92); all[n].pr = own(n, [0, 1].map(i => at(all[n], i))); }
    for (const i of [0, 1]) { g[i] = grip(me.b, i, i === m ? 'pole' : 'bar', BROOM.r * h); let best = null; for (const th of i === m ? [1] : [1, -1]) { yield; const b = pick(D, all.map(f => f.pr), i, g[i], all.map(f => [at(f, i), f[1].map(v => v * th), f[2]]), { weight: [1, 1, 1, .5], rolls: 16, fee: th > 0 ? 0 : .6, most: best ? best.sum : 1e9 }); if (b) best = b; } rel[i] = within(f3[0], best.s); rel[i].s = best.s; }
    const place = (f, i) => placed(f[0], basis(f, QB), rel[i], { ...rel[i].s, q: new Float64Array(4), p: [0, 0, 0], el: null });
    for (let n = 0; n < 4; n++) { yield; const H = [0, 1].map(i => place(all[n], i)); D.reach(tr[n], H.map((s, i) => [i, s]), .945); all[n].pr = own(n, H.map(s => s.p)); }
    st.t = Object.fromEntries(PARTS.map(n => [n, T3.map(t => t[n] ?? 0)])); st.tu = tu;
    // ---- the elbows
    const E = st.E = [[], []]; for (const s of [0, .25, .5, .75, 1, 'up']) { yield; const f = s === 'up' ? fu : broom(st, s, 0, 0, 0), t = {}; for (const n of PARTS) t[n] = three(st.t[n], s); if (s === 'up') pr = fu.pr; else { t.y = height(me, t, D.foot, .975); pr = D.sit(t); } for (const i of [0, 1]) { const e = D.best(pr, i, [[place(f, i), 0]]).el.turn, L = E[i], was = L.at(-1); L.push(was === undefined ? e : e - 2 * PI * Math.round((e - was) / (2 * PI))); } }
    st.H = [0, 1].map(i => { const s = place(f3[0], i); s.el = { bone: -1, at: [0, 0, 0], turn: E[i][0] }; return new Hand(me, i, s); });
    // ---- one stroke after the other
    const s = st.s = new Track([0]), l = st.l = new Track([0]), v = st.v = new Track([0]), up = st.up = new Track([0]), a = st.w = new Track([0]), sh = st.sh = new Track([0]), L = st.L = F.map(([x, z, yaw]) => new Track([x, z, yaw, 0])), C = st.c, round = (x, z, w) => [x * cos(w) + (z - C) * sin(w), C - x * sin(w) + (z - C) * cos(w)], see = w => { const [x, z] = round(lerp(sm * .20, so * .14, R()) * h, zp + R(-.05, .10) * h, w); return [x, 0, z]; }, gz = st.gaze = new Gaze(see(0), .66, .7); let t = R(.3, .8), w = 0;
    const pull = last => { const d = R(.64, .80), b = R(.46, .56); s.to(t, d, [1 + R(-.14, .08)]); l.to(t + d - .08, .24, [R(.035, .060) * h]); s.to(t + d - .02, b, [last ? 0 : R(-.08, .12)]); v.to(t + d, b, [last ? 0 : R(-.055, .055) * h]); l.to(t + d + b - .20, .20, [0]); t += d + b + (R.chance(.2) ? R(.1, .35) : 0); return t - b; };
    const go = (t0, to) => { const i = to > w ? 1 : 0, y = i ? 1 : -1; for (const [j, d] of [[i, 0], [1 - i, .50]]) L[j].to(t0 + d, .44, [...round(F[j][0], F[j][1], to), F[j][2] + to, 0], { lift: [0, 0, 0, .040 * k], foot: true }); sh.to(t0 - .12, .32, [y * .045 * k]); sh.to(t0 + .40, .32, [-y * .045 * k]); sh.to(t0 + .90, .36, [0]); a.to(t0 + .04, .96, [to]); w = to; };
    for (let turns = R.pick(1, 2, 2), y = R.chance(.5) ? 1 : -1, n = 0; n < turns; n++, y = -y) { const W = [y * R(.17, .25), y * R(.36, .46), y * R(.14, .24), 0], rest = R.pick(1, 2, 3); W.forEach((to, j) => { for (let c = R.pick(3, 4, 4, 5); c > 0; c--) { const t1 = pull(c === 1); if (c === 1) { go(t1, to); gz.to(t1 + .2, see(to), .66, .7, .7); } else if (R.chance(.35)) gz.to(t1, see(w), R(.55, .72), .7, .6); }
      if (j === rest) { if (R.chance(.6)) { s.to(t, .30, [.5]); for (const y1 of [.055, .040]) { l.to(t + .32, .15, [y1 * h]); l.to(t + .48, .10, [0], { k: 1 }); t += .30; } t += .35; } up.to(t, R(.95, 1.15), [1]); s.to(t + .2, .6, [0]); gz.to(t + .15, null, .7, 1.4, .8); t += R(3.2, 7); const far = () => [R(-7, 7), me.lips + R(-.3, .4), R(4, 11)]; if (R.chance(.7)) { gz.to(t - R(1.2, 2.2), far(), .8, 1.2, .7); } gz.to(t - .1, see(w), .66, .7, .8); up.to(t, R(.85, 1.0), [0]); t += .95; } }); }
    return finish(st, t);
  },
  at(me, S, st, t, time) {
    const u = turnOf(t, st.T), n = me.p.seed, k = me.b.k, s1 = st.s.at(u + .08)[0], up1 = st.up.at(u + .10)[0], s = st.s.at(u)[0], up = st.up.at(u)[0], w = st.w.at(u)[0], c = cos(w), e = sin(w), C = st.c, sh = st.sh.at(u)[0], f = broom(st, s, st.l.at(u)[0], st.v.at(u)[0], up, F3); S.stay = .75; S.still = 0; S.help = 0; S.balance = 0;
    for (const n of PARTS) S[n] = lerp(three(st.t[n], s1), st.tu[n], up1); const x = S.x + sh + .004 * drift(n + 1, time * .4), z = S.z - C + .004 * drift(n + 2, time * .35); S.x = x * c + z * e; S.z = C - x * e + z * c; S.yaw += w; S.bend += .012 * drift(n + 3, time * .3); S.roll += sh / k * .5;
    for (let i = 0; i < 2; i++) { const g = st.L[i].at(u), p = i === st.m ? -.13 * ease(.55, 1.05, s1) * (1 - up1) : 0; S.foot[i].set(g[0], g[1], g[2], g[3], p, 0); } S.y = height(me, S, S.foot, lerp(.975, .988, up1));
    st.gaze.play(S, u); for (const v of f) { const x = v[0], z = v === f[0] ? v[2] - C : v[2]; v[0] = x * c + z * e; v[2] = z * c - x * e + (v === f[0] ? C : 0); } basis(f, QB); const r = Math.min(3.999, max(0, s * 4)), j = r | 0, q = r - j, ew = q * q * (3 - 2 * q);
    for (let i = 0; i < 2; i++) { const h = st.H[i], o = h.L[0].s, E = st.E[i]; placed(f[0], QB, st.rel[i], o); o.el.turn = lerp(lerp(E[j], E[j + 1], ew), E[5], up); h.play(S, u); } S.put('broom', f[0], f[1], f[2], 0, st.h); S.effort = .08 * (1 - up);
  },
};
export const ACTS = { sweep }; void abs; void min;
