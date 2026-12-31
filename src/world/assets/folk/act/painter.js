// Painting a wall, slowly: a roller goes up and down, a little further to the side each time, and rests now and then while they look at what they have done.
//   on.wall    how high above the feet the middle of the strokes is; on.reach: how far the wall is ahead of the person's place, .45 to .65 m
//   on.rail    [height, how far behind, radius]: the left hand rests on a rail that runs along behind them, as on a hung platform; without it the arm hangs
//   on.thing   'roller' (strokes of 56 cm) or 'brush' (28 cm); on.paint: its colour, linear
import { dice, smooth, drift } from './track.js'; import { Gaze, asClip, finish, spot } from './hand.js'; import { turnOf } from './table.js'; import { grip, touching } from './grips.js'; import { Turns } from './turns.js'; import { outside } from './solve.js'; import { TOOLS } from './goods.work.js';
const { sin, cos, PI } = Math, plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const paint = {
  body: 'stand', *make(me) {
    const R = dice(me.p.seed * 223 + 17), { on } = me, k = me.b.k, s = me.p.seed, name = on.thing === 'brush' ? 'brush' : 'roller', tool = TOOLS[name], wall = on.reach ?? .55, y0 = on.wall ?? 1.5, half = tool.way, F = [[R(.13, .17) * k, -R(.05, .10) * k, R(.30, .50)], [-R(.12, .15) * k, R(.02, .06) * k, -R(.10, .24)]], D = new Turns(me, R, F), st = { D, name, steps: [] }, X = st.X = -.20 * k;
    // u: from the lowest point up and down again. The handle hangs steeper the higher the roller is, as the arm does.
    const way = (u, time) => { const c = cos(2 * PI * u), w = time === undefined ? 0 : 1, x = X + .012 * sin(2 * PI * u) + w * (st.aside ?? 0), y = y0 - half * c, a = tool.lean[0] + (tool.lean[1] - tool.lean[0]) * (.5 + .5 * c) + w * .03 * drift(s + 31, time * .31 || 0), Y = [0, cos(a), sin(a)]; return [plus([x, y, wall - tool.r], Y, -tool.long), Y, [0, -sin(a), cos(a)]]; };
    const lean = R(-.02, .03), want = u => { const c = cos(2 * PI * u); return { yaw: .10, roll: .030 + .012 * c, pitch: .02 + .03 * c, low: .01, bend: .05 + lean + .055 * c, turn: .10 - .03 * c, side: (on.rail ? -.03 : .03) + .045 * c, nod: -.03, share: .985, aheadR: .06, aheadL: on.rail ? -.05 : 0 }; };
    const rail = on.rail && { g: grip(me.b, 0, 'bar', on.rail[2] ?? .021), at: [R(.27, .33) * k, on.rail[0], -on.rail[1]], Y: [-1, 0, 0] }, left = rail ? spot(me, 0, { ...rail, F: [.12, -.35, -.94], own: .5, under: true, loose: [[[1, 0, 0], .9]] }) : { ...asClip(me, 0), p: [.24 * k, .84 * k, .04] }; // p: where it hangs, for the stance; the hand itself is where the clip has it
    yield* D.plan({ want, on: u => .40 - .10 * cos(2 * PI * u), most: () => [.94, .93], hands: [{ rest: left }, { way, grips: [[grip(me.b, 1, 'hammer', tool.grip + .003), 0], [grip(me.b, 1, 'tool', tool.grip + .003), .1]], near: [-.03, -.02, -.08], own: .4 }] });
    const T0 = R(1.5, 1.9) * tool.slow; let t = R(.4, .9), x = -.10 * k; const gz = st.gaze = new Gaze([X, y0, wall], .7, .5), side = st.side = [[0, x]], n0 = 4; // n0: how often it is taken away from the wall in one round
    for (let g = 0; g < n0; g++) { const n = R.pick(3, 4, 5); for (let j = 0; j < n; j++) { st.steps.push([t, T0]); t += T0 * R(.97, 1.05); const to = g === n0 - 1 && j === n - 1 ? -.10 * k : x + .2 * k / 10 * (g % 2 ? -1 : 1); side.push([t, to]); x = to; } const rest = R(1.2, 2.8); gz.to(t + .3, [X + R(-.10, .25), y0 + R(-.2, .35), wall], .75, .7, .8); if (R.chance(.45)) gz.to(t + rest * .5, [R(.5, 1.4), y0 + R(-.5, .1), wall + R(-.3, .1)], .7, .9, .9); gz.to(t + rest, [X, y0, wall], .7, .5, .6); t += rest; }
    st.turn = u => { let a = 0; for (const [at, d] of st.steps) a += smooth((u - at) / (d * 1.12)); return a; }; st.shift = u => { let v = side[0][1]; for (let j = 1; j < side.length; j++) v += (side[j][1] - side[j - 1][1]) * smooth((u - side[j][0] + T0 * .35) / (T0 * .7)); return v; }; finish(st, t + T0 * .3);
    st.touches = pr => { const W = outside, bar = (p, Y, r, l) => ({ a: W(plus(p, Y, -l)), b: W(plus(p, Y, l)), r }), [p, Y] = D.f[1]; return [...touching(me.b, pr, 1, [bar(p, Y, tool.grip, .055)]).map((d, j) => ['R finger ' + j, d]), ...(rail ? touching(me.b, pr, 0, [bar(rail.at, rail.Y, on.rail[2] ?? .021, .12)]).map((d, j) => ['L finger ' + j, d]) : [])]; }; return st;
  },
  at(me, S, st, t, time) {
    const now = turnOf(t, st.T), a = st.turn(now); st.aside = st.shift(now); const f = st.D.play(S, a - Math.floor(a), time)[1], up = f[0][1] + f[1][1] * TOOLS[st.name].long - (me.on.wall ?? 1.5); st.gaze.play(S, now); // the eyes go up and down with the roller, the head goes half the way
    for (const [p, w] of [[S.eye, .9], [S.nose, .5], [S.from, .5]]) if (Math.abs(p[0] - st.X) < 1e-6) { p[0] += st.aside; p[1] += up * w; }
    S.put(st.name, f[0], f[1], f[2], me.on.paint ?? [.50, .045, .024]); S.effort = .06;
  },
};
export const ACTS = { paint };
