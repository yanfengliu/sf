// A picnic on the grass: half a sandwich out of a paper bag, eaten in five bites, water from a bottle, then the other half, then a rest. One hand eats, the other lies on a thigh or carries the trunk.
// A bite every eight to sixteen seconds, chewing as at the table (table.js). Bag and bottle stand beside the hip and are drawn with the person, unless on.laid.
import { B } from '../rig.js'; import { Track, dice } from './track.js'; import { Hand, Prop, Gaze, spot, finish, carry, held } from './hand.js'; import { joint, pointOn, TR } from './posture.js'; import { Down, SEATS, shift, down } from './ground.js'; import { onTop } from './seat.js'; import { grip } from './grips.js'; import { Flesh } from './flesh.js'; import { unit, cross } from './limbs.js'; import { sip, chewing, turnOf } from './table.js'; import { SANDWICH, BOTTLE } from './goods.low.js'; import { I } from '../pose.js';
const { sin, cos, abs, PI, max, min } = Math, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], UP = [0, 1, 0], AHEAD = [0, 0, 1], ROUND = [0, .8, 1.6, 2.4, PI, -2.4, -1.6, -.8], trunk = o => TR.map(n => o[n] ?? (n === 'head' ? 1 : 0));
// Square to a direction Y: what is turned about it by r, starting from upright.
export const about = (Y, r, up = UP) => { const d = up[0] * Y[0] + up[1] * Y[1] + up[2] * Y[2], z = unit(plus(up, Y, -d)), x = cross(Y, z); return z.map((v, c) => v * cos(r) + x[c] * sin(r)); };

// Something round that stands on the ground at `stand` and is drunk from. A hand cannot go round it squarely so far down: it takes it at an angle, and brings it to the lips just so. t0: the trunk while drinking.
// Returns { standT: the trunk for it, pr, stand, lips, deep: places of the hand, rel: how the thing sits in it }.
export function fetch(me, D, m, t0, stand, { g, rim, lip, tilt = [1.0, 1.42] }) {
  const sm = m ? -1 : 1, M = me.fit.M, k = me.b.k, F0 = [stand, UP, AHEAD], at = (th, r) => { const Y = [0, cos(th), -sin(th)], Z = [0, sin(th), cos(th)]; return [plus(plus([0, M[1] - .004 * k, M[2] + .003], Z, lip), Y, -rim), Y, about(Y, r, Z)]; };
  const { t, pr, L } = D.get({ ...t0, prop: 1 }, m, plus(stand, UP, .09), sh => { const L = []; for (const a of [-.5, 0, .5, 1.0]) for (const u of [.15, .38, .55]) { const f = [sm * sin(a), 0, cos(a)]; L.push([spot(me, m, { g, at: stand, Y: unit(plus(UP, f, u)), F: unit(plus(f, UP, -u)), sh, own: .4, under: true, open: true, loose: [] }), u * .3]); } return L; }, { share: .94 }), pb = D.sit({ ...t0 }), Q = [];
  for (const [s, fee] of D.rank(pr, m, L, 4)) { const h = D.best(pr, m, [[s, fee]]); for (let n = 0; n < 10; n++) { const r = n / 5 * PI; Q.push([Object.assign(carry(h, F0, at(tilt[0], r), { bone: B.head }), { from: h, r }), h.cost]); } }
  const lips = D.best(pb, m, Q), from = lips.from; return { standT: trunk(t), pr, stand: from, lips, deep: D.best(pb, m, [[carry(from, F0, at(tilt[1], lips.r), { bone: B.head }), 0]]), rel: held(from, ...F0) };
}
const picnic = {
  body: 'ground', *make(me) {
    const R = dice(me.p.seed * 101 + 7), T = R(135, 175), k = me.b.k, m = R.chance(.12) ? 0 : 1, o = 1 - m, sm = m ? -1 : 1, kind = me.on.posture ?? (me.it.skirt ? R.pick('aside', 'aside', 'stretched') : R.pick('crossed', 'crossed', 'crossed', 'oneup', 'aside', 'stretched')), low = SEATS[kind](me, R, ...(kind === 'oneup' || kind === 'aside' ? [o] : [])), D = new Down(me, R, low), g = grip(me.b, m, 'sandwich'), M = me.fit.M;
    const st = { T, D, low, H: [], head: new Track([0, 0]), open: new Track([0]), chews: [] };
    // Beside the hip: the bag, and before it the bottle.
    const side = max(.26 * k, D.O.farthest(D.sit(D.easy()), [sm, 0, 0], ['pelvis', 'thigh' + 'LR'[m]]).d * (kind === 'crossed' ? .72 : 1)), bag = st.bag = [sm * (side + .08), 0, kind === 'aside' ? -.15 : -.08], stand = [sm * (side + .23), BOTTLE.base, bag[2] + R(.16, .20)], free = pr => kind === 'oneup' ? D.onKnee(pr, o) : D.lay(pr, o, .5, { turn: .4 });
    // Everything that depends on how the trunk is held.
    const plan = function* (a) {
      const t0 = a.trunk, pr = D.sit(t0), sh = joint(pr, I.arm[m]), e = { t: trunk(t0), o: a.hands[o], idle: a.hands[m] }, L = [];
      // Between two bites: the forearm on the thigh, the sandwich over the lap.
      for (const u of [.45, .62, .80]) for (const inn of [0, .08]) for (const yaw of [.4, 1.0]) for (const r of ROUND) { const Y = [-sm * sin(yaw) * .97, .25, cos(yaw) * .97], at = plus(plus(plus(pointOn(pr, I.thigh[m], onTop(me, m, u, 0, 0)), UP, .066 * k), [-sm * inn * k, 0, 0]), Y, .055), one = loose => spot(me, m, { g, at, Y, Z: about(Y, r), sh, own: .4, under: true, loose }); L.push([one([]), abs(u - .70) * .6 + inn + abs(sin(r)) * .6, () => one([[Y, .4], [UP, .3]])]); }
      for (const x of [-.12, .06]) for (const dip of [.05, .3]) for (const yaw of [.2, .7]) for (const r of ROUND) { const Y = unit([-sm * sin(yaw), .10, cos(yaw)]), f = unit([-sm * x, 0, .25]), s = spot(me, m, { g, at: [0, 0, 0], Y, Z: about(Y, r), sh, own: .4, under: true, loose: [] }); s.p = plus(plus(sh, UP, -D.L1 * .96 + D.L2 * dip), f, D.L2 * .94); L.push([s, .9 + abs(sin(r)) * .6]); } // or free before the belly, for whoever has more of it
      yield; e.rest = yield* D.slowly(() => D.best(pr, m, L, { lie: 'thigh' + m, up: 6 })); // a resting arm hangs from its shoulder
      // At the lips, for every length that is left of it.
      yield;
      const pb = D.sit({ ...t0, nod: t0.nod + .15, bend: t0.bend + .05 }), Q = [], at = (Y, Z, n) => spot(me, m, { g, bone: B.head, at: plus([0, M[1] - .001, M[2] + .003], Y, -(SANDWICH[n] - (n === 4 ? .004 : .015))), Y, Z, own: .4, under: true, loose: [] });
      for (const yaw of [.35, .65, .95]) for (const e of [.05, .30, .55]) for (const r of [0, PI, .35, -.35, PI - .35, PI + .35]) { const Y = [-sm * sin(yaw) * cos(e), sin(e), -cos(yaw) * cos(e)], Z = about(Y, r); Q.push([Object.assign(at(Y, Z, 1), { YZ: [Y, Z] }), abs(sin(r)) * .5 + abs(yaw - .65) * .2]); }
      const [Y, Z] = (yield* D.slowly(() => D.best(pb, m, Q))).YZ; e.mouth = yield* D.slowly(() => SANDWICH.map((_, n) => D.best(pb, m, [[at(Y, Z, n), 0]]))); e.off = e.mouth.map(s => ({ ...s, el: null, p: plus(plus(s.p, Y, -.055), UP, -.030) }));
      return e;
    };
    // Sitting up, to reach into the bag and for the bottle; the other hand finds a new place on its leg.
    yield;
    const A = []; for (const f of kind === 'aside' ? [() => D.lean(), () => D.laps()] : [() => D.oneBehind(o), () => kind === 'oneup' ? D.overKnees() : D.knees()]) A.push(yield* D.slowly(f)); const bases = st.bases = [];
    for (const a of A) { yield; bases.push(yield* plan(a)); } yield; const b1 = bases[1], t1 = A[1].trunk; { const { t, pr, s } = yield* D.slowly(() => D.get({ ...t1, prop: 1 }, m, plus(bag, UP, .26), sh => { const L = []; for (const a of [-.35, 0, .35]) for (const n of [.05, .30]) for (const r of ROUND) L.push([spot(me, m, { g, at: plus(bag, UP, .090), Y: unit([sm * n, -1, a]), Z: [cos(r), 0, sin(r)], sh, own: .4, under: true, loose: [] }), abs(a) * .2]); return L; })); Object.assign(b1, { bagT: trunk(t), bag: s, bagO: yield* D.slowly(() => free(pr)) }, yield* D.slowly(() => fetch(me, D, m, t1, stand, { g: grip(me.b, m, 'glass', BOTTLE.r), rim: BOTTLE.rim, lip: BOTTLE.lip }))); b1.standO = yield* D.slowly(() => free(b1.pr)); }
    const lean = kind === 'crossed' ? .45 : .8, H = st.H[m] = new Hand(me, m, b1.idle), O = st.H[o] = new Hand(me, o, b1.o), food = st.food = new Prop('sandwich0', null), bottle = st.bottle = new Prop('bottle', stand, UP, AHEAD), gz = st.gaze = new Gaze(null); st.tr = new Track(b1.t); H.flesh = O.flesh = new Flesh(me, D.sit(t1)); H.plain = O.plain = true; let q = 1, b = b1, holds = false, t = R(2, 6);
    // Whoever carries himself on one arm sits up to reach for something, and leans back again to eat.
    const to = n => { if (n === q) return; const f = k => ({ ...A[k], hands: A[k].hands.map((h, i) => i === m ? holds ? bases[k].rest : bases[k].idle : h) }), e = shift(R, st, t, f(q), f(n)); q = n; b = bases[n]; t = e + R(.2, 1.5); };
    const half = () => {
      to(1); gz.to(t - .25, plus(bag, UP, .16), .7, 1.4); st.tr.to(t - .06, 1.0, b.bagT); H.to(t + .08, 1.02, b.bag, { lift: [sm * .02, .10, 0] }); O.to(t + .06, .9, b.bagO, { lift: [0, .02, 0] }); t += 1.15; H.to(t, .30, { ...b.bag, p: plus(b.bag.p, [0, -.018, .010]) }); t += .42; holds = true; food.take(t, m, g, 0, null, 'sandwich0'); O.to(t + .20, .95, b.o, { lift: [0, .02, 0] });
      st.tr.to(t + .12, 1.05, b.t); H.to(t + .02, 1.15, b.rest, { lift: [sm * .03, .13, 0] }); gz.to(t + .3, [0, .45, .32], .55, 1.5); t += 1.5 + R(.2, 1.2); if (R.chance(lean)) to(0); for (let n = 0; n < SANDWICH.length; n++) bite(n);
    };
    const bite = n => {
      const d = R(.90, 1.15), a = t + d, last = n === SANDWICH.length - 1, chew = R(7, 11); gz.to(t - .15, [0, M[1] + .40, .34], .3, 1.5); H.to(t, d, b.mouth[n], { lift: [sm * .015, .01, .035], k: 1.25 }); st.head.to(t + .18, d, [.15, -.05]); st.open.to(a - .46, .40, [last ? .6 : .95]); st.open.to(a + .06, .17, [.10]);
      if (last) { holds = false; food.leave(a + .14, null); st.open.to(a + .26, .2, [0]); H.to(a + .24, 1.0, b.idle, { lift: [sm * .02, .01, .03] }); } else { food.turn(a + .17, 'sandwich' + (n + 1)); st.head.to(a + .20, .30, [.06, -.02]); H.to(a + .20, .34, b.off[n]); st.open.to(a + .32, .2, [0]); H.to(a + .48, R(.9, 1.2), b.rest, { lift: [sm * .01, 0, .03] }); }
      st.head.to(a + .55, .9, [0, 0]); st.chews.push([a + .45, a + .45 + chew, R(1.2, 1.6)]); gz.to(a + R(.4, 1.4), null); t = a + 1.7 + (last ? R(1, 3) : chew * R(.55, .85) + R(.2, 4));
    };
    const drink = () => {
      to(1); const long = R(1.2, 2.4), e = t + 2.45 + long; gz.to(t - .25, stand, .7, 1.4); st.tr.to(t - .10, .85, b.standT); st.tr.to(t + 1.0, 1.0, b.t); st.tr.to(e + .22, 1.05, b.standT); st.tr.to(e + 1.72, 1.0, b.t); O.to(t - .02, .85, b.standO, { lift: [0, .02, 0] }); O.to(t + 1.05, .95, b.o, { lift: [0, .02, 0] }); O.to(e + .30, 1.0, b.standO, { lift: [0, .02, 0] }); O.to(e + 1.8, .95, b.o, { lift: [0, .02, 0] });
      gz.to(t + .9, null); gz.to(e + .2, stand, .6, 1.4); gz.to(e + 1.7, null); t = sip(st, H, bottle, t, R, { grasp: b.stand, lips: b.lips, deep: b.deep, home: b.idle, long, rel: b.rel }) + R(1, 3); st.chews.at(-1)[1] = min(st.chews.at(-1)[1], e - long - .9);
    };
    half(); if (R.chance(.8)) drink(); else to(R.pick(0, 1)); t += R(4, 10); half(); if (R.chance(.7)) drink(); else to(0); t += R(4, 12); to(1); return finish(st, max(T, t + 2));
  },
  at(me, S, st, t, time) {
    const u = turnOf(t, st.T), c = chewing(st, u), h = st.head.at(u); down(me, S, st, u, time, .8); S.nod += h[0]; S.bend -= h[1]; st.gaze.play(S, u); if (!me.on.laid) S.put('sack', st.bag, UP, [1, 0, 0]); if (!me.on.laid || st.bottle.E.length > 1) st.bottle.draw(S, u); st.food.draw(S, u); S.open = st.open.at(u)[0]; S.chew = c; S.voice = !c && S.open < .05; S.mood = me.p.group ? 'chat' : null;
  },
};
export const ACTS = { picnic };
