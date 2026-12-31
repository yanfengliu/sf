// What people do on their feet at a counter, a stove or a sink. on.counter (stove, sink): height of its top; on.reach: how far ahead of the hips the middle of the work is, the front edge is .17 nearer.
import * as K from '../pose.js'; import { dice, drift } from './track.js'; import { spot, Gaze, finish } from './hand.js'; import { round, formed, touching } from './grips.js'; import { outside } from './solve.js'; import { Turns } from './turns.js'; import { pourAt, PERIOD, POUR, KETTLE } from '../pour.js';
const { sin, cos, min, max, PI, hypot } = Math, lerp = (a, b, t) => a + (b - a) * t, V = new Float64Array(3), unit = v => { const l = 1 / (hypot(...v) || 1); return v.map(x => x * l); }, UP = [0, 1, 0], plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], ease = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// ---- coffee, poured by hand from a kettle with a long spout. Where the kettle is at any moment stands in ../pour.js, in a frame that is turned half round against this one (+x to the right, -z ahead); so both hold the same one, whoever draws it.
// on.own: kettle, filter and water are drawn by somebody else; on.seed: the seed that pourAt is asked with, if it is not that of the person.
const over = v => [-v[0], v[1], -v[2]], turned = (q, x, y, z) => { K.rot(q, 0, x, y, z, V); return over(V); };
const pour = {
  body: 'stand', chest: true, *make(me) {
    const R = dice(me.p.seed * 191 + 83), { on } = me, k = me.b.k, dy = (on.counter ?? POUR.counter) - POUR.counter, dz = (on.reach ?? .42) + POUR.filter[2], seed = on.seed ?? me.p.seed, F = [[R(.10, .125) * k, R(.00, .03) * k, R(.12, .30), 0], [-R(.11, .14) * k, -R(.02, .06) * k, -R(.18, .36), 0]], D = new Turns(me, R, F), at = p => { const v = over(p); return [v[0], v[1] + dy, v[2] + dz]; };
    const st = { D, seed, at, T: PERIOD }, way = (u, time = u * PERIOD - seed * 3.7) => { const p = st.now = pourAt(time, seed), q = p.handle.turn; return [at(p.handle.at), turned(q, 0, 1, 0), turned(q, 0, 0, -1)]; };
    // The trunk: a little to the right where the kettle stands, over the filter while it runs, the left hand on the counter carrying some of the weight.
    const busy = u => .5 - .5 * cos(2 * PI * u), lean = R(-.02, .03), want = u => { const g = busy(u); return { yaw: lerp(-.10, .02, g), roll: lerp(.025, -.030, g), pitch: lerp(.045, .06, g), low: .02, bend: lerp(.07, .13, g) + lean, turn: lerp(-.10, .06, g), side: lerp(.05, -.035, g), nod: lerp(.03, .07, g), share: .982, aheadR: .03, aheadL: .02 }; };
    const other = at(POUR.other); other[1] = POUR.counter + dy + .001; const left = spot(me, 0, { g: 'press', at: other, F: unit([-R(.16, .34), 0, 1]), N: [0, -1, 0], own: .4, under: true });
    const grips = [[-4, .080], [8, .078], [18, .076]].map(([tilt, f]) => [formed(me.b, 1, h => round(h, .0122, { tilt: tilt * PI / 180, f, along: .028 })), 0]);
    yield* D.plan({ want, on: u => lerp(.44, .60, busy(u)), most: () => [.965, .94], hands: [{ rest: left }, { way, grips, each: r => { const c = cos(r); return c < -.35 ? 1e6 : (max(0, .1 - c) / .3) ** 2; } }] });
    // ---- the eyes: at the kettle when it is lifted and set down, at the water while it runs, and up for a moment while the coffee swells
    const filter = at([POUR.filter[0], 1.10, POUR.filter[2]]), stood = at([.345, 1.05, -.36]), gz = st.gaze = new Gaze(stood, .55, .5), away = () => R.pick([R(-1.6, .4), me.lips + R(-.15, .12), R(1.6, 3)], [R(.5, 1.2), me.lips - R(.3, .5), R(.9, 1.6)], [other[0] - .02, other[1] + .02, other[2] + .10]);
    for (let n = 0; n < 3; n++) { const t = n * PERIOD; gz.to(t + R(1.3, 1.7), filter, .62, .42, .6); if (R.chance(.8)) { gz.to(t + R(4.5, 4.8), away(), R(.5, .75), .8, .7); gz.to(t + R(5.6, 5.9), filter, .62, .42, .6); } if (R.chance(.5)) { gz.to(t + R(8.2, 8.6), at([.12, 1.20, -.38]), .60, .42, .5); gz.to(t + R(9.1, 9.5), filter, .62, .42, .5); } gz.to(t + R(10.5, 10.9), stood, .55, .5, .6); }
    st.pleased = R(.10, .22); finish(st, 3 * PERIOD);
    st.touches = pr => { const W = outside, [p, Y] = D.f[1], bar = { a: W(plus(p, Y, -.05)), b: W(plus(p, Y, .05)), r: .012 }, top = W([other[0], POUR.counter + dy - 5, other[2]]), L = touching(me.b, pr, 0, [{ a: top, b: plus(top, UP, 1e-4), r: 5 }]); return [...touching(me.b, pr, 1, [bar]).map((d, j) => ['R finger ' + j, d]), ...L.map((d, j) => ['L finger ' + j, d])]; }; return st;
  },
  at(me, S, st, t, time) {
    const { D, seed, at } = st, now = time + seed * 3.7, u = ((now % PERIOD) + PERIOD) % PERIOD / PERIOD, f = D.play(S, u, time)[1], p = st.now; st.gaze.play(S, now); const s = p.t, busy = ease(2.6, 3.6, s) * (1 - ease(10, 11, s)), n = me.p.seed;
    S.effort = .05; S.add = Object.assign(st.face ??= {}, { press: .16 * busy * (1 - .5 * ease(4.6, 5.2, s) * (1 - ease(5.6, 6.2, s))), browDown: .10 * busy, squint: .08 * busy, smileL: st.pleased * ease(4.6, 5.3, s) * (1 - ease(6.2, 7.4, s)), smileR: st.pleased * .9 * ease(4.6, 5.3, s) * (1 - ease(6.2, 7.4, s)), browIn: .06 * busy * (1 + drift(n + 9, time * .4)) });
    if (me.on.own) return; S.put('kettle', f[0], f[1], f[2].map(x => -x)); const y = POUR.counter, c = at([POUR.filter[0], y, POUR.filter[2]]); S.put('dripper', c, UP, [0, 0, 1]); if (p.flow > .04) { const q = at(p.tip); S.put('stream', q, UP, [0, 0, 1], 0, .5 + .5 * p.flow, (p.tip[1] - y - .176) / .1 / (.5 + .5 * p.flow)); }
  },
};
export const ACTS = { pour }; void KETTLE;
