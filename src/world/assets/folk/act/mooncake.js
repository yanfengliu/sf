// A mooncake for the family: it lies on a small plate, one wedge has already gone to somebody, and the next are cut, each slowly, because lotus paste is tough and sticks to the blade. Between two cuts the left hand turns the plate by an eighth, and she looks over at whoever she talks with.
//   on.table, on.reach   as for everybody who sits at a table (table.js)
//   on.over   [x, y, z] in the world: where whoever she talks with has their face; left out: somewhere across the table
//   on.at     the second of the city's clock at which the blade goes into the cake
//   on.keeps  [from, to], seconds of the city's clock between which she looks at blade and cake and at nobody (keep.js); between two cuts she sits as she cuts, not back
//   on.says   when they speak (say.js)
// Plate, cake and knife come with the act (goods.flat.js). Eight cuts make a round, then the plate stands as at its beginning.
import { Track, dice, smooth } from './track.js'; import { Hand, Prop, Gaze, spot, finish } from './hand.js'; import { legs, sitLegs } from './seat.js'; import { busy } from './desk.js'; import { place, turnOf } from './table.js'; import { grip } from './grips.js'; import { unit } from './limbs.js'; import { CAKE } from './goods.flat.js'; import { says } from './say.js'; import { keeps, rests, stay } from './keep.js';
const { sin, cos, min, max, PI } = Math, lerp = (a, b, t) => a + (b - a) * t, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], UP = [0, 1, 0], WAY = .70 /* where the blade points: so far to the left of straight ahead */, STEP = PI / 4;
const mooncake = {
  body: 'sit', live: ['keeps'], *make(me) {
    const R = dice(me.p.seed * 67 + 9), k = me.b.k, y = me.on.table, z = place(me, .085) + .06 /* a little further on the table than one would eat: she leans over the knife, and from the door it is seen past what stands on the stove */, C = [-.015, y, z], st = { legs: legs(me, R, 90), lean: new Track([.25, .05]), head: new Track([0, 0]), H: [], C }, H = st.H, nudges = [];
    // The knife: how deep (0: on the top of the cake, 1: through), drawn back by so much, lifted by so much. Its tip sinks first, the handle follows.
    const g = grip(me.b, 1, 'knife'), knife = (deep, back = 0, up = 0) => { const a = lerp(.20, .07, deep), e = lerp(CAKE.top + .035 * .20 + .001, CAKE.plate + CAKE.past * .07, deep), Y = [sin(WAY) * cos(a), -sin(a), cos(WAY) * cos(a)]; return spot(me, 1, { g, roll: PI, at: plus(plus(C, UP, e + CAKE.edge * cos(a) + up), Y, -CAKE.mid - back), Y, Z: UP, own: .5, loose: [[Y, .25]] }); };
    // The left hand has the plate by its rim, thumb on top; f: the angle there, a quarter turn is straight to her left
    const rim = (f, up = 0) => spot(me, 0, { g: 'pinch', at: [C[0] + CAKE.rim * sin(f), y + CAKE.high + up, C[2] + CAKE.rim * cos(f)], F: unit([-sin(f), -.30, -cos(f) + .15]), N: unit([cos(f) * .7, -.62, -sin(f) * .7]), own: .6, under: true, loose: [[UP, .7], [[sin(f), 0, cos(f)], .6], [[cos(f), 0, -sin(f)], .5]] });
    const over = knife(0, .004, .022), aside = spot(me, 1, { g, roll: PI, at: [C[0] - .105, y + .085, C[2] - .035], Y: [.58, -.10, .80], Z: UP, own: .6, loose: [[UP, .5], [[.8, 0, -.58], .3]] }), hold = rim(2.05); H[0] = new Hand(me, 0, hold); H[1] = new Hand(me, 1, aside); const P = new Prop('cakeknife').take(-1, 1, g, PI); P.E.shift(); st.props = [P];
    const cake = st.cake = plus(C, UP, .03), gz = st.gaze = new Gaze(cake, .62, .9); let mate = null; if (me.on.over) { const { x, y: y0, z: z0, yaw } = me.p, c = cos(yaw), n = sin(yaw), X = me.on.over[0] - x, Z = me.on.over[2] - z0; mate = [X * c - Z * n, me.on.over[1] - y0 + me.drop, X * n + Z * c]; }
    const face = () => mate ? plus(mate, [R(-.03, .03), R(-.03, .03), 0]) : [R(-.5, .5), me.lips + R(-.05, .1), 1.5];
    let t = R(.6, 1.4); for (let n = 0; n < 8; n++) { yield; if (n === 1) st.key = t;
      H[1].to(t - .75, .7, over); const press = R(1.5, 1.9); H[1].to(t, press, knife(1), { k: 1 }); st.lean.to(t - .1, press, [.55, .07]); H[1].to(t + press + .02, .34, knife(1, .012), { k: 1 }); if (R.chance(.6)) H[1].to(t + press + .40, .34, knife(1, 0), { k: 1 }); let q = t + press + .85; gz.to(t - .6, cake, .62, .9); st.lean.to(q, 1.0, [.2, .04]);
      H[1].to(q, .62, knife(0, .010, .004), { k: 1 }); H[1].to(q + .62, .65, aside); q += .55; if (n % 3 !== 2) { st.lean.to(q - .1, 1.0, [-.05, -.02]); gz.to(q, face(), .46, 1.6, .8); q += n === 1 ? 3.4 : R(1.6, 3.2); gz.to(q, cake, .62, .9, .7); st.lean.to(q, .9, [.25, .04]); q -= .15; } /* a few words, a look at each other, the knife still in her hand */ else q += R(.4, .9);
      H[0].to(q, .55, rim(1.72), { lift: [.01, .02, 0] }); for (let j = 1; j <= 3; j++) { H[0].to(q + .72 + (j - 1) * .30, .32, rim(1.72 + STEP * j / 3), { k: 1 }); nudges.push(q + .72 + (j - 1) * .30); } H[0].to(q + 1.95, .6, hold, { lift: [.01, .015, 0] }); t = Math.max(q + 2.4, t + press + 4.2) + R(.9, 2.6); }
    st.cuts = [[0, 0, 0], [.022, .004, .030], [-.020, .006, -.022], [.030, -.012, -.034]].map(v => plus(cake, v)); st.turned = u => { let a = WAY; for (const e of nudges) a += STEP / 3 * smooth((u - e) / .32); return a; }; return finish(st, t);
  },
  at(me, S, st, t, time) {
    const u = turnOf(t, st.T); sitLegs(me, S, st.legs, t, time); busy(me, S, st, u, time, .06, .12, .05); for (const h of st.H) h.play(S, u); st.gaze.play(S, u); for (const p of st.props) p.draw(S, u); const kept = keeps(me, time); stay(S, kept, st.cake, rests(me.p.seed + 31, time, st.cuts), .62, .35); if (kept) { const back = min(0, st.lean.at(u)[0] - .2), up = min(0, st.lean.at(u)[1] - .04); S.pitch -= .10 * back * kept; S.bend -= .13 * back * kept; S.nod -= up * kept; }
    const a = st.turned(u); S.put('mooncake', st.C, UP, [sin(a), 0, cos(a)]); if (me.p.group) S.mood = 'chat'; S.add = says(me, S, time, Object.assign(st.face ??= {}, { press: .05 * max(0, st.lean.at(u)[0]) }));
  },
};
export const ACTS = { mooncake };
