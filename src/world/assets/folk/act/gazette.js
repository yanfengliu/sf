// An old man reads the paper on his sofa as he does every afternoon: leaning back, one leg over the other, the slipper hanging from the toes of the upper foot, the paper's lower edge on his knee, his glasses low on his nose. He has sat like this for an hour and nothing begins or ends.
// His eyes run along the lines; the paper rises and sinks with his breath; a hand takes hold anew; the foot rocks and is still again; now and then he looks up over the rim of his glasses at whoever is in the room, and reads on.
//   on.leg       the leg that lies on top: 0 the left, 1 the right; left out: by chance
//   on.over      [x, y, z] in the world: where he looks when he looks up, a child on the floor for instance; left out: at nothing
//   on.at        the second of the city's clock at which his eyes come back from there to the page
//   on.keeps     [from, to], seconds of the city's clock between which he reads on and looks up at nothing (keep.js)
//   on.slippers  he is in socks, and his slippers are drawn here
//   on.chair     he sits on a chair, upright: the paper lies low before him, tilted back, and one sees his face over it
// Chinese is read at some five characters a second (Liu et al. 2016), a line of fourteen in two and a half seconds with a jump of the eyes every two or three of them (Inhoff & Liu 1998).
import { Track, dice, drift } from './track.js'; import { Hand, Gaze, spot, finish } from './hand.js'; import { legs, sitLegs, against, lean, shorten } from './seat.js'; import { leaning, busy, pinchAt } from './desk.js'; import { turnOf } from './table.js'; import { unit, cross } from './limbs.js'; import { SOLE, THICK } from './goods.flat.js'; import { I } from '../pose.js'; import { keeps, stay } from './keep.js';
const { sin, cos, sqrt, min, max, abs, floor, hypot, PI } = Math, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], UP = [0, 1, 0], WIDE = .27, LOW = .205; // a half of the paper from the fold to the fingers; from the hands down to its lower edge
const READS = [-.10, .06]; // the column he stays at when he is not to look up: so far to the right of the fold (less than 0: to the left) and above his hands
const gazette = {
  body: 'sit', live: ['keeps'], *make(me) {
    const R = dice(me.p.seed * 61 + 5), T = R(120, 150), k = me.b.k, on = me.on, i = on.leg ?? (R.chance(.5) ? 1 : 0), sd = i ? -1 : 1, st = { T, legs: legs(me, R, T, ['flat'], 1e6), lean: new Track([0, 0]), head: new Track([0, 0]), H: [] }, s = st.legs.seat, T0 = me.fit.T;
    st.legs.over = { i, foot: .05, tip: .16 }; const chair = !!on.chair, B = st.B = chair ? [.02, .15, .05] : [0, .10, .07], q = st.back = against(me, { pitch: B[0], bend: B[1], nod: .05 }, chair ? .08 : .20); if (q) shorten(me, st.legs, q.z);
    // The upper side of the crossed leg, over which the lower edge of the paper lies (crossOver in seat.js puts the knee there)
    const z0 = s.fore + (q?.z ?? 0), ky = min(s.hip + s.L1 * .62, s.knee + (T0[2][0] + T0[1][1]) * .80), kz = z0 + sqrt(max(.01, s.L1 ** 2 - (ky - s.hip) ** 2 - (.035 * k + s.half) ** 2)), top = z => z < kz ? s.hip + (ky - s.hip) * max(0, z - z0) / (kz - z0) + T0[1][0] + (T0[2][0] - T0[1][0]) * min(1, max(0, (z - z0) / (kz - z0) * 2 - 1)) : ky + T0[2][0] - (z - kz) * 1.6;
    const a = chair ? .62 : .26, half = min(.258, me.b.limbs.A * .47), deep = sqrt(WIDE * WIDE - half * half), P = leaning([0, 0, (chair ? .21 : .24) + .13 * k], a), rests = () => { let y = 0; for (const d of [deep, deep * .6, deep * .25]) y = max(y, top(P.c[2] - LOW * sin(a) + d * cos(a)) + LOW * cos(a) + d * sin(a) + .006); P.c[1] = y; }; rests();
    const hold = (i, x, h = 0, d = 0) => { const sd = i ? -1 : 1; return spot(me, i, { g: 'sheet', at: [sd * x, P.c[1] + h, P.c[2] + d], Y: P.dir(sd * .10, 1, 0), Z: P.Z, own: .75, pole: [sd * .2, 0, 0], loose: [[P.Z, .9], [P.X, .35], [P.Y, .45]] }); }, z1 = P.c[2]; me.bring(P.c, () => [hold(0, half), hold(1, half)], .06 - (q?.a ?? 0), q?.z ?? 0, .90); P.c[2] = min(z1, P.c[2]); rests();
    const l = hold(0, half), r = hold(1, half), H = st.H; H[0] = new Hand(me, 0, l); H[1] = new Hand(me, 1, r); st.P = P;
    let over = null; if (on.over) { const { x, y, z, yaw } = me.p, c = cos(yaw), n = sin(yaw), X = on.over[0] - x, Z = on.over[2] - z; over = [X * c - Z * n, on.over[1] - y + me.drop, X * n + Z * c]; }
    const spots = [[-.17, .11], [-.17, .02], [-.10, .08], [.10, .11], [.17, .04], [.10, -.03]], page = n => { const s = spots[n % spots.length]; return [s, P.at(s[0], s[1], .03)]; }, share = st.share = chair ? .66 : .85, gz = st.gaze = new Gaze(page(0)[1], share, .8); st.on = new Track([...spots[0]]); let t = R(5, 8), n = 0;
    while (t < T - 10) { yield; const far = n % 2 === 0;
      if (far) { const e = t + R(3.5, 6); gz.to(t, over, .52, 2.2, .8); st.lean.to(t, 1.3, [-.05, -.03]); H[0].to(t, 1.3, hold(0, half + .003, .004)); H[1].to(t + .07, 1.3, hold(1, half + .002, .003)); H[0].to(e - .2, 1.2, l); H[1].to(e - .1, 1.2, r); st.lean.to(e - .1, 1.2, [0, 0]); st.key ??= e; t = e; } // over the rim of the glasses
      else { const i = R.chance(.5) ? 1 : 0, b = i ? r : l, h = R(-.028, .020); H[i].to(t, .34, { ...b, p: plus(b.p, P.Y, h * .5), open: .25 }, { k: 1 }); H[i].to(t + .34, .40, hold(i, half, h)); H[i].to(t + R(5, 8), 1.1, b); t += .5; } // takes hold anew, a little further up or down
      n++; const [s, p] = page(n); st.on.to(t, .5, s); gz.to(t, p, share, .8, .7); t += R(9, 15); }
    return finish(st, T);
  },
  at(me, S, st, t, time) {
    const u = turnOf(t, st.T), s = me.p.seed, old = (me.p.age ?? 40) > 60 ? 1 : 0, breath = sin(time * 1.48 + s); sitLegs(me, S, st.legs, t, time); busy(me, S, st, u, time, ...st.B); lean(S, st.back); S.bend += .004 * breath; st.gaze.play(S, u); const kept = keeps(me, time); if (kept) stay(S, kept, st.P.at(READS[0], READS[1], .03), st.P.at(READS[0], READS[1], .03), st.share, .8); if (me.on.slippers && !st.legs.hang) S.foot[1 - st.legs.over.i].y += THICK;
    for (const h of st.H) { const a = h.play(S, u), shake = old * .0005 * sin(time * 27 + h.i * 2) * max(0, drift(s + 54 + h.i, time * .5)); a.d[1] = .0022 * breath + .004 * drift(s + 50 + h.i, time * .33) + shake; a.d[2] = .003 * drift(s + 52 + h.i, time * .27) - .0015 * breath; }
    if (S.look && S.free < .5) { const l = u / 2.5, f = l - floor(l), p = kept > .5 ? READS : st.on.at(u), g = st.gaze.L.findLast(e => e.t <= u) ?? st.gaze.L.at(-1), page = kept > .5 || g.p && hypot(g.p[0] - st.P.c[0], g.p[1] - st.P.c[1], g.p[2] - st.P.c[2]) < .4; if (page) { const e = st.P.at(p[0] + (f < .9 ? floor(f / .9 * 5.99) / 5 - .5 : .5 - (f - .9) * 10) * .056, p[1] + .03 - .0054 * (floor(l) % 9), .03); for (let c = 0; c < 3; c++) S.eye[c] = e[c]; } }
    S.mood = 'work'; S.add = Object.assign(st.face ??= {}, { jaw: .05 * max(0, drift(s + 60, time * .6)), press: .06 * max(0, drift(s + 61, time * .2)) }); S.last = drawn;
  },
};
function drawn(me, S, t) {
  const L = pinchAt(me, 0, 'sheet'), R = pinchAt(me, 1, 'sheet'), P = me.st.P, mid = plus(L, plus(R, L, -1), .5), D = plus(R, L, -1), d = hypot(...D) / 2, X = unit(D), Y = unit(plus(P.Y, X, -(X[0] * P.Y[0] + X[1] * P.Y[1] + X[2] * P.Y[2]))), Z = cross(X, Y), F = plus(mid, Z, -sqrt(max(.0006, WIDE * WIDE - d * d)));
  for (const p of [R, L]) { const x = unit(plus(p, F, -1)); S.put(p === L ? 'gazette' : 'gazette2', plus(plus(p, Y, .045), x, .020), Y, cross(x, Y)); }
  if (me.on.slippers && !me.st.legs.hang) slippers(me, S, t);
}
// Slippers: one under the foot that stands, the other on the toes of the upper foot; its heel has dropped, and it swings a little after the foot.
function slippers(me, S, t) {
  const b = me.b, s = me.p.seed, up = me.st.legs.over.i; for (const i of [0, 1]) { const g = b.foot[i], f = g.f, k = g.heel / .27 / SOLE; let q;
    if (i !== up) q = S.onBone('slipper', b, I.foot[i], [0, -g.h - THICK * k, 0], UP, f); else { const w = .40 + .10 * sin(t * 6.283 * 1.1 - 1.1) * max(0, drift(s + 32, t * .11)) + .025 * drift(s + 70, t * .9), c = cos(w), n = sin(w), Z = [f[0] * c, n, f[2] * c], Y = [-f[0] * n, c, -f[2] * n]; q = S.onBone('slipper', b, I.toe[i], [0, 1, 2].map(j => (j === 1 ? -g.th - .002 : 0) - Z[j] * g.ball - Y[j] * THICK * k), Y, Z); }
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) q.m[r * 4 + c] *= k; }
}
export const ACTS = { gazette };
