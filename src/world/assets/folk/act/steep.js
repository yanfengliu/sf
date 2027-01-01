// Tea for the family: hot water runs from a kettle into the large pot, in one stream that began long ago. The right hand lies on the kettle's handle from above and lets it lean further as it empties, the fingers of the left one are round the knob of the lid beside the pot.
// The head is bent over the pot; now and then the eyes go to the window, or the head turns half to the table behind while somebody speaks there.
// Where the kettle is at any moment stands in tea.js, in a frame that is turned half round against this one (+x to the right, -z ahead); so hand, kettle, water and steam hold together, whoever draws them. Nothing of it is drawn with the person.
//   on.when     [from, to], the seconds of the city's clock between which the water runs in one piece (tea.js); null or left out: everyday life, one pot after the other. Read anew in every picture.
//   on.at       the second of the city's clock at which her eyes come back to the water after she has turned half to the table behind her
//   on.says     when she speaks (say.js)
//   on.counter, on.reach    as for everybody who stands at a counter
import * as K from '../pose.js'; import { dice, drift } from './track.js'; import { spot, Gaze, finish } from './hand.js'; import { round, formed, touching, grip } from './grips.js'; import { outside } from './solve.js'; import { Turns } from './turns.js'; import { teaAt, POT, LID, KETTLE, TABLE, PERIOD, TIMES } from './tea.js'; import { says } from './say.js';
const { cos, sin, max, min, PI, hypot } = Math, lerp = (a, b, t) => a + (b - a) * t, unit = v => { const l = 1 / (hypot(...v) || 1); return v.map(x => x * l); }, UP = [0, 1, 0], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], over = v => [-v[0], v[1], -v[2]], ease = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const ROUND = 64, [RUN, END] = TIMES.run;
const tea = {
  body: 'stand', chest: true, live: ['when'], *make(me) {
    const R = dice(me.p.seed * 193 + 17), { on } = me, k = me.b.k, dy = (on.counter ?? TABLE) - TABLE, dz = (on.reach ?? .42) + POT.z, F = [[R(.095, .115) * k, R(.01, .03) * k, R(.14, .26), 0], [-R(.10, .125) * k, -R(.01, .04) * k, -R(.20, .32), 0]], D = new Turns(me, R, F), at = p => { const v = over(p); return [v[0], v[1] + dy, v[2] + dz]; };
    const st = { D, at }, way = (u, time) => { const p = st.now = time === undefined ? teaAt(u * PERIOD) : teaAt(time, me.on.when ?? null); return [at(p.handle.at), over(p.bar), over(p.up).map(x => -x)]; };
    // The trunk: a little to the right where the kettle stands, over the pot while the water runs; the hand on the lid carries nothing.
    const busy = u => { const t = u * PERIOD; return ease(.6, RUN, t) * (1 - ease(END, TIMES.down, t)); }, lean = R(-.01, .02), want = u => { const g = busy(u), e = ease(RUN, END, u * PERIOD) * g; return { yaw: lerp(-.10, .02, g), roll: lerp(.020, -.018, g) - .012 * e, pitch: lerp(.05, .07, g), low: .03, bend: lerp(.09, .15, g) + lean + .012 * e, turn: lerp(-.09, .03, g) + .03 * e, side: lerp(.04, -.015, g) - .02 * e, nod: lerp(.03, .10, g), share: .982, aheadR: .03, aheadL: .03 }; };
    const knob = st.knob = at(LID.at), left = spot(me, 0, { g: grip(me.b, 0, 'knob', LID.knob), at: knob, Y: UP, F: unit([-.25, 0, 1]), own: .4, under: true, loose: [[UP, 1.0]] });
    const grips = [[14, .080], [4, .078], [24, .082], [-8, .078]].map(([tilt, f], n) => [formed(me.b, 1, h => round(h, KETTLE.grip.r, { tilt: tilt * PI / 180, f })), n * .05]);
    yield* D.plan({ want, on: u => lerp(.46, .60, busy(u)), most: () => [.965, .94], hands: [{ rest: left }, { way, grips, each: r => { const c = cos(r); return c < .35 ? 1e6 : (max(0, .85 - c) / .25) ** 2; } }] });
    // ---- the eyes: on the water, for a breath at the window, at the mouth of the spout; the head half turned to the table, the eyes still low
    const pot = at([POT.x, POT.rim + .005, POT.z]), stood = at([.34, 1.05, -.34]), gz = st.gaze = new Gaze(pot, .66, .42), yard = () => [R(-.9, -.4), me.lips + R(-.10, .05), R(2.4, 3.2)], hark = () => [R(.55, .75), TABLE + dy + R(.10, .20), R(.30, .45)]; let t = R(2, 4); st.stood = stood;
    { const e = t + 2.3; gz.to(t, [.85, me.lips - .12, .36], .58, 1.0, .9); gz.to(e, pot, .66, .42, .8); st.key = e; t = e + R(5.5, 7.5); } // once in the round she turns half to whoever speaks behind her, answers and looks at the water again
    while (t < ROUND - 9) { const e = t + R(1.3, 2.4), w = R(); if (w < .4) gz.to(t, yard(), .45, .8, .75); else if (w < .75) gz.to(t, hark(), .55, .7, .8); else gz.to(t, plus(pot, [-.05, .06, 0]), .60, .42, .5); gz.to(e, plus(pot, [R(-.01, .01), 0, R(-.01, .01)]), .66, .42, .7); t = e + R(3.5, 7.5); } finish(st, ROUND);
    st.touches = pr => { const W = outside, [p, Y] = D.f[1], bar = { a: W(plus(p, Y, -KETTLE.grip.long / 2)), b: W(plus(p, Y, KETTLE.grip.long / 2)), r: KETTLE.grip.r }, r = LID.knob - .005, ring = Array.from({ length: 9 }, (_, j) => W([knob[0] + r * cos(j * PI / 4), knob[1], knob[2] + r * sin(j * PI / 4)])); return [...touching(me.b, pr, 1, [bar]).map((d, j) => ['R finger ' + j, d]), ...touching(me.b, pr, 0, ring.slice(1).map((b, j) => ({ a: ring[j], b, r: .005 }))).map((d, j) => [j === 3 ? 'the little finger is free' : 'L finger ' + j, j === 3 ? 0 : d])]; }; return st;
  },
  at(me, S, st, t, time) {
    const { D } = st, n = me.p.seed, now = teaAt(time, me.on.when ?? null), f = D.play(S, now.t / PERIOD, time)[1], busy = ease(RUN - .6, RUN + .3, now.t) * (1 - ease(END, END + 1, now.t)); st.gaze.play(S, t); void f;
    // Weight that goes slowly from one foot to the other, a breath, shoulders that sink with it.
    const shift = drift(n + 21, time * .13) + .4 * drift(n + 22, time * .41), air = .5 - .5 * cos(2 * PI * (time / 4.3 + .6 * drift(n + 25, time * .05) + n * .37)); S.x += .011 * shift; S.roll -= .010 * shift; S.side += .012 * shift; S.bend -= .007 * air; S.pitch += .002 * air; S.nod += .004 * air + .015 * drift(n + 23, time * .29); S.tilt += .03 * drift(n + 24, time * .17);
    S.effort = .03; if (me.p.group) S.mood = 'chat'; S.add = says(me, S, time, Object.assign(st.face ??= {}, { press: .08 * busy * (1 + drift(n + 8, time * .3)), browDown: .05 * busy, squint: .05 * busy }));
  },
};
export const ACTS = { tea };
