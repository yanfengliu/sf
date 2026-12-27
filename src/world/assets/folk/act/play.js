// How people play: children on swings, slides, nets and domes, and the strokes of the ball games. Nobody was filmed doing this, so every movement is a handful of drawings of the body at chosen moments, joined smoothly.
// `time` is not a clock here but how far the movement has got: 0 … 1, for those that repeat round and round. The page asks for the pictures one by one (../../../life/distant.js) and fits them to a swing, a stretch of ground or a ball (../../../play).
// Lengths are those of somebody 1.75 m tall; x to the left, y up, z ahead, all from the point the figure is drawn at: the ground below them, on a swing or a slide the middle of the seat.
import { grip } from './grips.js'; import { along } from './solve.js'; import { unit } from './limbs.js';
const { sin, cos, PI, floor, max } = Math, TAU = 2 * PI, D = PI / 180, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t;

// Values at moments of a movement and a smooth line through them (monotone, so that nothing swings beyond what was drawn). Every value is a number or a list of numbers.
const slope = (d0, d1, h0, h1) => d0 * d1 <= 0 ? 0 : 3 * (h0 + h1) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
function line(K, name, t, round) {
  const L = K.at[name]; if (!L) return undefined; const n = L.length; if (n === 1) return L[0][1]; if (round) t -= floor(t); let i = 0; while (i < n && L[i][0] <= t) i++; const P = j => { if (!round) { const q = L[clamp(j, 0, n - 1)]; return [q[0] + (j < 0 ? j : j >= n ? j - n + 1 : 0), q[1]]; } const w = floor(j / n), q = L[j - w * n]; return [q[0] + w, q[1]]; };
  const a = P(i - 2), b = P(i - 1), c = P(i), d = P(i + 1), h = c[0] - b[0], u = clamp((t - b[0]) / h), one = (p, q, r, s) => { const h0 = b[0] - a[0], h2 = d[0] - c[0], m0 = slope((q - p) / h0, (r - q) / h, h0, h) * h, m1 = slope((r - q) / h, (s - r) / h2, h, h2) * h, u2 = u * u, u3 = u2 * u; return q * (2 * u3 - 3 * u2 + 1) + m0 * (u3 - 2 * u2 + u) + r * (3 * u2 - 2 * u3) + m1 * (u3 - u2); };
  return typeof b[1] === 'number' ? one(a[1], b[1], c[1], d[1]) : b[1].map((_, k) => one(a[1][k], b[1][k], c[1][k], d[1][k]));
}
const drawn = (round, frames) => { const at = {}; for (const [t, q] of frames) for (const [n, v] of Object.entries(q)) (at[n] ??= []).push([t, v]); return { round, at }; };

// What a drawing may say. y: the hips above or below their height when standing (from the seat: `sat`). x, z: beside, ahead. pitch, yaw, roll: how the hips are turned; bend, turn, side: the trunk above them; nod, shake: the head. fl, fr: foot [x, z, y, yaw, pitch, toe];
// hl, hr: the middle of the fist [x, y, z]; al, ar: which way a thing held in it points (towards the thumb); gl, gr: which way the fingers point. el, er: a pull on the elbow.
const SIDE = [['fl', 'hl', 'al', 'gl', 'el', 'kl'], ['fr', 'hr', 'ar', 'gr', 'er', 'kr']];
export function draw(me, S, K, t, { hold = ['rest', 'rest'], sat = false, r = [undefined, undefined], still = 1 } = {}) {
  const b = me.b, k = b.H / 1.75, v = n => line(K, n, t, K.round); S.stay = still; S.quiet = still; S.sway = 0; S.balance = 0; S.help = 0; S.work = 0; S.x = (v('x') ?? 0) * k; S.z = (v('z') ?? 0) * k; S.y = sat ? .105 * b.k + (v('y') ?? 0) * k : b.pelvisY - .012 * b.L + (v('y') ?? 0) * k; for (const n of ['pitch', 'yaw', 'roll', 'bend', 'turn', 'side', 'nod', 'shake', 'tilt', 'low']) S[n] = v(n) ?? 0;
  for (let i = 0; i < 2; i++) {
    const [f, h, a, g, e, q] = SIDE[i], F = v(f), H = v(h); if (F) { S.foot[i].set(F[0] * k, F[1] * k, F[3] ?? 0, (F[2] ?? 0) * k, -(F[4] ?? 0) /* in the drawings a raised heel is positive, in solve.js negative */, F[5] ?? 0); const p = v(q); if (p) S.foot[i].knee(...unit(p)); } if (!H) continue;
    const A = S.arm[i], w = A.g = grip(b, i, hold[i], r[i]); A.w = 1; A.close = 1; A.own = .35; A.to(H[0] * k, H[1] * k, H[2] * k); const y = unit(v(a) ?? [0, 1, 0]), z = unit(v(g) ?? [0, 0, 1]); along(w, y[0], y[1], y[2], z[0], z[1], z[2], A.q); const p = v(e) ?? [i ? -.6 : .6, -.7, -.3]; A.pole[0] = p[0]; A.pole[1] = p[1]; A.pole[2] = p[2];
  } return S;
}
// Legs that hang from a seat: how far each thigh points below the level, and how far the shin swings ahead of the vertical, in degrees. Gives the feet for draw().
const hang = (b, k, spread, thigh, shin, toes = 25) => [0, 1].map(i => { const g = b.limbs.leg[i], s = i ? -1 : 1, a = thigh * D, c = shin * D, hip = .105 * b.k; return [s * spread, (g.L1 * cos(a) + (g.L2 + .02) * sin(c)) / k + .02, (hip - g.L1 * sin(a) - (g.L2 + .055 * b.k) * cos(c)) / k, s * .10, (toes - shin) * D * .85, 0]; });

// ---- on a swing: 0 where it passes the lowest point on the way forward, a quarter at the very front, a half on the way back, three quarters at the very back. Forward one lies back and stretches the legs out, backwards one sits up and folds them under the seat.
const swing = { body: 'stand', at(me, S, st, t, time) {
  const b = me.b, k = b.H / 1.75, a = TAU * time, out = .5 + .5 * cos(a - 50 * D), lie = .5 + .5 * cos(a - 35 * D), legs = hang(b, k, .085, lerp(26, 2, out), lerp(-38, 62, out)), h = b.limbs.arm[0].L1 + b.limbs.arm[0].L2, y = (.105 * b.k + b.limbs.arm[0].L1 * .9 + .02) / k, up = lerp(.13, .06, lie) * h / k; const K = drawn(false, [[0, { pitch: lerp(.06, -.50, lie), bend: lerp(.20, .06, lie), nod: lerp(-.10, .24, lie), z: lerp(-.03, .03, lie), fl: legs[0], fr: legs[1], kl: [.12, .8, 1], kr: [-.12, .8, 1], hl: [.215 / k, y + up, 0], hr: [-.215 / k, y + up, 0], al: [0, 1, 0], ar: [0, 1, 0], gl: [-1, 0, .35], gr: [1, 0, .35], el: [.8, -.55, lerp(-.5, .1, lie)], er: [-.8, -.55, lerp(-.5, .1, lie)] }]]);
  draw(me, S, K, 0, { hold: ['bar', 'bar'], r: [.009, .009], sat: true }); S.smile = .55; S.see(0, .9 * k, 6, .5, 2);
} };
// ---- down a slide: leaning back on it, legs ahead, the hands on the thighs or beside the hips: they have to fit into a tube
const slide = { body: 'stand', at(me, S, st, t, time) {
  const b = me.b, k = b.H / 1.75, legs = hang(b, k, .10, -6, 74 + 4 * sin(TAU * time), 18), wave = me.p.seed % 2 < 1, w = sin(TAU * time) * .02, K = drawn(false, [[0, { pitch: -.42, bend: .10, nod: .26, fl: legs[0], fr: legs[1], kl: [.25, 1, .6], kr: [-.25, 1, .6], ...(wave ? { hl: [.12, .235 + w * .3, .27], hr: [-.12, .235 - w * .3, .27], al: [-1, .1, .1], ar: [1, .1, .1], gl: [-.1, -.1, 1], gr: [.1, -.1, 1], el: [1, .1, -.5], er: [-1, .1, -.5] } : { hl: [.27, .16, .06], hr: [-.27, .16, .06], al: [0, .1, 1], ar: [0, .1, 1], gl: [.2, -1, 0], gr: [-.2, -1, 0], el: [.7, .2, -1], er: [-.7, .2, -1] }) }]]);
  draw(me, S, K, 0, { hold: ['flat', 'flat'], sat: true }); S.smile = .8; S.open = wave ? .5 : 0;
} };
// ---- up a net, a ladder or a dome on hands and feet: one round is a step with either side; the way goes ahead and up in equal parts
const reach = (p, a, b) => { p -= floor(p); return p < .5 ? lerp(b, a, p * 2) : lerp(a, b, (1 - cos((p - .5) * TAU)) / 2); }, lift = p => { p -= floor(p); return p < .5 ? 0 : sin((p - .5) * TAU); };
const climb = { body: 'stand', at(me, S, st, t, time) {
  const f = (p, s) => { const z = reach(p, -.20, .16); return [s * .13, z, max(0, z * .55 + .11) + .07 * lift(p), s * .18, .35 + .25 * lift(p), 0]; }, h = (p, s) => { const z = reach(p, .34, .66); return [s * .19, .62 + (z - .34) * .8 + .06 * lift(p), z]; }, a = TAU * time, K = drawn(false, [[0, { y: -.30, z: -.02, x: .02 * sin(a), pitch: .62, roll: .05 * sin(a), yaw: .08 * sin(a), bend: .30, turn: -.12 * sin(a), nod: -.55, fl: f(time, 1), fr: f(time + .5, -1), kl: [.5, .3, 1], kr: [-.5, .3, 1], hl: h(time + .5, 1), hr: h(time, -1), al: [-1, 0, .1], ar: [1, 0, .1], gl: [0, .55, .8], gr: [0, .55, .8], el: [.9, -.3, -.6], er: [-.9, -.3, -.6] }]]); draw(me, S, K, 0, { hold: ['bar', 'bar'], r: [.012, .012] });
} };
// ---- over a net that rises only gently: on all fours
const crawl = { body: 'stand', at(me, S, st, t, time) {
  const f = (p, s) => { const z = reach(p, -.42, -.02), u = lift(p); return [s * .15, z, .02 + max(0, z + .42) * .18 + .06 * u, s * .15, .75 - .35 * u, .3]; }, h = (p, s) => { const z = reach(p, .40, .80), u = lift(p); return [s * .20, .06 + z * .20 + .07 * u, z]; }, a = TAU * time, K = drawn(false, [[0, { y: -.40, z: -.10, x: .025 * sin(a), pitch: 1.02, roll: .06 * sin(a), yaw: .08 * sin(a), bend: .16, turn: -.10 * sin(a), nod: -.72, fl: f(time, 1), fr: f(time + .5, -1), kl: [.35, .1, 1], kr: [-.35, .1, 1], hl: h(time + .5, 1), hr: h(time, -1), al: [-1, 0, .1], ar: [1, 0, .1], gl: [0, -.25, 1], gr: [0, -.25, 1], el: [.9, .1, -.5], er: [-.9, .1, -.5] }]]); draw(me, S, K, 0, { hold: ['claw', 'claw'] });
} };
// ---- a jump: down into the knees, off, through the air, down again
const HOP = drawn(false, [
  [0, { y: -.02, z: 0, pitch: .05, bend: .08, nod: -.05, fl: [.10, .02, 0, .1, 0], fr: [-.10, .02, 0, -.1, 0], hl: [.26, .82, .10], hr: [-.26, .82, .10] }],
  [.20, { y: -.26, z: -.06, pitch: .55, bend: .30, nod: -.35, fl: [.10, .02, 0, .1, .10], fr: [-.10, .02, 0, -.1, .10], hl: [.30, .62, -.34], hr: [-.30, .62, -.34] }],
  [.32, { y: .04, z: .08, pitch: .16, bend: .02, nod: -.12, fl: [.10, .0, .07, .1, .75], fr: [-.10, .0, .07, -.1, .75], hl: [.34, 1.30, .30], hr: [-.34, 1.30, .30] }],
  [.50, { y: .20, z: .02, pitch: .22, bend: .16, nod: -.10, fl: [.13, .06, .44, .1, .35], fr: [-.13, -.02, .38, -.1, .45], hl: [.42, 1.62, .22], hr: [-.42, 1.62, .22] }],
  [.68, { y: .03, z: -.06, pitch: .10, bend: .12, nod: .10, fl: [.13, .16, .06, .1, -.10], fr: [-.13, .12, .05, -.1, -.05], hl: [.44, 1.32, .26], hr: [-.44, 1.32, .26] }],
  [.80, { y: -.28, z: -.06, pitch: .52, bend: .30, nod: -.30, fl: [.13, .06, 0, .1, 0], fr: [-.13, .04, 0, -.1, 0], hl: [.36, .72, .32], hr: [-.36, .72, .32] }],
  [1, { y: -.02, z: 0, pitch: .05, bend: .08, nod: -.05, fl: [.10, .02, 0, .1, 0], fr: [-.10, .02, 0, -.1, 0], hl: [.26, .82, .10], hr: [-.26, .82, .10] }]]);
const hop = { body: 'stand', at(me, S, st, t, time) { draw(me, S, HOP, time); S.smile = .6; } };
// ---- behind a swing: with the wind of the swing the arms take it up, give, and push it off again. The same clock as the swing in front: it is at its nearest at three quarters.
const PUSH = drawn(true, [
  [.25, { y: -.03, z: 0, pitch: .06, bend: .10, nod: .04, fl: [.13, .16, 0, .1, 0], fr: [-.14, -.18, 0, -.3, .10], hl: [.18, 1.02, .30], hr: [-.18, 1.02, .30] }],
  [.62, { y: -.04, z: -.03, pitch: .04, bend: .10, nod: .06, fl: [.13, .16, 0, .1, 0], fr: [-.14, -.18, 0, -.3, 0], hl: [.17, 1.12, .46], hr: [-.17, 1.12, .46] }],
  [.76, { y: -.07, z: -.10, pitch: .02, bend: .12, nod: .10, fl: [.13, .16, 0, .1, 0], fr: [-.14, -.18, 0, -.3, 0], hl: [.17, 1.12, .30], hr: [-.17, 1.12, .30] }],
  [.94, { y: -.06, z: .10, pitch: .16, bend: .18, nod: -.02, fl: [.13, .16, 0, .1, 0], fr: [-.14, -.18, .03, -.3, .45], hl: [.16, 1.10, .74], hr: [-.16, 1.10, .74] }]]);
const push = { body: 'stand', at(me, S, st, t, time) { draw(me, S, PUSH, time, { hold: ['open', 'open'] }); S.smile = .4; } };

// ---- the ball games. All of them are right-handed.
// Ready: knees bent, weight on the balls of the feet, the racket held before the body with both hands.
const HANDLE = .0165, RACKET = { hold: ['hammer', 'hammer'], r: [.016, HANDLE] };
const wait = { y: -.115, z: -.03, pitch: .30, bend: .22, nod: -.36, fl: [.31, .02, 0, .25, .06], fr: [-.31, -.02, 0, -.25, .06], hr: [-.06, .88, .36], ar: [.42, .62, .66], gr: [.7, .2, -.6], hl: [.04, 1.02, .50], al: [.42, .62, .66], gl: [-.8, .1, .5], el: [.8, -.6, 0], er: [-.8, -.6, 0] };
const READY = drawn(true, [[0, wait], [.5, { ...wait, y: -.085, x: .015, pitch: .27, hr: [-.06, .905, .36], hl: [.04, 1.045, .50] }]]);
const ready = { body: 'stand', at(me, S, st, t, time) { draw(me, S, READY, time, RACKET); S.mood = 'work'; } };
// To the side without crossing the feet, one round is a double step of 0.9 m to the left; to the right it is played backwards.
const SHUFFLE = drawn(true, [
  [0, { ...wait, fl: [.40, .02, 0, .2, 0], fr: [-.32, -.02, 0, -.2, .12] }],
  [.30, { ...wait, y: -.10, x: .02, fl: [.13, .02, 0, .2, .05], fr: [-.12, -.02, .05, -.2, .25] }],
  [.50, { ...wait, y: -.075, x: .03, fl: [.02, .02, .03, .2, .30], fr: [-.18, -.02, 0, -.2, 0] }],
  [.78, { ...wait, y: -.10, x: .02, fl: [.42, .02, .05, .2, .05], fr: [-.42, -.02, 0, -.2, .10] }]]);
const shuffle = { body: 'stand', at(me, S, st, t, time) { draw(me, S, SHUFFLE, time, RACKET); S.mood = 'work'; } };
// Forehand: shoulders round and racket back, low, through the ball at the height of the hip well ahead of the body (0.5), over the other shoulder.
const FORE = drawn(false, [
  [0, { ...wait, yaw: 0, turn: 0, side: 0, shake: 0 }],
  [.20, { y: -.10, x: -.03, z: -.02, pitch: .14, bend: .12, yaw: -.62, turn: -.55, side: 0, nod: -.16, shake: .85, fl: [.20, .20, .03, -.3, .20], fr: [-.30, -.10, 0, -1.0, 0], hr: [-.58, 1.10, -.04], ar: [.05, .92, -.38], gr: [.2, .3, .9], er: [-.5, -.2, -.8], hl: [-.10, 1.16, .42], al: [.2, .9, .2], gl: [-1, 0, .3], el: [.7, -.3, .4] }],
  [.38, { y: -.17, x: -.05, z: -.02, pitch: .16, bend: .14, yaw: -.85, turn: -.62, side: -.05, nod: -.18, shake: 1.05, fl: [.18, .42, 0, -.35, 0], fr: [-.30, -.10, 0, -1.1, 0], hr: [-.60, .84, -.44], ar: [-.38, -.12, -.92], gr: [.9, -.1, -.3], er: [-.6, .1, -.8], hl: [.10, 1.18, .52], al: [.2, .9, .2], gl: [-.8, 0, .6], el: [.8, -.3, .4] }],
  [.50, { y: -.09, x: .02, z: .10, pitch: .12, bend: .10, yaw: -.12, turn: -.02, side: -.10, nod: -.14, shake: .10, fl: [.18, .42, 0, -.15, 0], fr: [-.28, -.04, .03, -.7, .42], hr: [-.50, .94, .44], ar: [-.94, .10, .30], gr: [.30, 0, .95], er: [-.7, -.6, .1], hl: [.42, 1.14, .24], al: [.2, .9, .2], gl: [.2, .2, 1], el: [.9, -.4, -.3] }],
  [.64, { y: -.05, x: .05, z: .14, pitch: .08, bend: .10, yaw: .28, turn: .30, side: -.04, nod: -.10, shake: -.35, fl: [.18, .42, 0, 0, 0], fr: [-.24, .02, .05, -.5, .62], hr: [.02, 1.32, .58], ar: [-.10, .72, .62], gr: [.9, .4, 0], er: [-.6, .2, .7], hl: [.42, 1.10, .10], al: [.2, .9, .2], gl: [.2, .4, 1], el: [.9, -.4, -.4] }],
  [.80, { y: -.05, x: .04, z: .12, pitch: .08, bend: .12, yaw: .40, turn: .48, side: 0, nod: -.10, shake: -.55, fl: [.18, .42, 0, 0, 0], fr: [-.22, .06, .05, -.4, .60], hr: [.26, 1.46, .22], ar: [.36, .28, -.88], gr: [.5, .4, .6], er: [.1, .5, .9], hl: [.30, 1.12, .22], al: [-.2, .9, .2], gl: [-.5, .4, .8], el: [.9, -.5, -.2] }],
  [1, { ...wait, yaw: 0, turn: 0, side: 0, shake: 0 }]]);
// Backhand with both hands, on the other side.
const BACK = drawn(false, [
  [0, { ...wait, yaw: 0, turn: 0, side: 0, shake: 0 }],
  [.20, { y: -.10, x: .03, z: -.02, pitch: .14, bend: .14, yaw: .62, turn: .58, side: 0, nod: -.18, shake: -.85, fl: [.30, -.10, 0, 1.0, 0], fr: [-.18, .20, .03, .3, .20], hr: [.40, .96, .14], ar: [.10, .88, -.46], gr: [.6, 0, -.8], er: [-.4, -.7, .3], hl: [.42, 1.06, .09], al: [.10, .88, -.46], gl: [-.4, 0, .9], el: [.6, -.3, -.7] }],
  [.38, { y: -.17, x: .05, z: -.02, pitch: .18, bend: .16, yaw: .88, turn: .66, side: .05, nod: -.20, shake: -1.05, fl: [.30, -.10, 0, 1.1, 0], fr: [-.16, .42, 0, .35, 0], hr: [.46, .78, -.14], ar: [.40, -.10, -.92], gr: [-.2, .1, -1], er: [-.2, -.8, .5], hl: [.50, .78, -.25], al: [.40, -.10, -.92], gl: [-.9, 0, -.4], el: [.5, -.2, -.8] }],
  [.50, { y: -.09, x: -.02, z: .10, pitch: .14, bend: .12, yaw: .20, turn: .12, side: .08, nod: -.16, shake: -.20, fl: [.28, -.04, .03, .7, .42], fr: [-.16, .42, 0, .15, 0], hr: [.28, .92, .46], ar: [.94, .10, .30], gr: [.2, 0, 1], er: [-.6, -.7, 0], hl: [.39, .93, .49], al: [.94, .10, .30], gl: [-.3, 0, .9], el: [.6, -.7, -.1] }],
  [.66, { y: -.05, x: -.04, z: .14, pitch: .08, bend: .10, yaw: -.22, turn: -.26, side: .03, nod: -.10, shake: .30, fl: [.24, .02, .05, .5, .62], fr: [-.16, .42, 0, 0, 0], hr: [-.12, 1.30, .50], ar: [.12, .74, .62], gr: [-.6, .4, .4], er: [-.9, .1, .3], hl: [-.10, 1.38, .56], al: [.12, .74, .62], gl: [-.9, .3, 0], el: [.5, .1, .8] }],
  [.80, { y: -.05, x: -.04, z: .12, pitch: .08, bend: .12, yaw: -.36, turn: -.44, side: 0, nod: -.10, shake: .50, fl: [.22, .06, .05, .4, .60], fr: [-.16, .42, 0, 0, 0], hr: [-.28, 1.42, .26], ar: [-.34, .30, -.88], gr: [-.6, .4, .3], er: [-.9, 0, .2], hl: [-.30, 1.44, .16], al: [-.34, .30, -.88], gl: [-.6, .5, .5], el: [.2, .2, 1] }],
  [1, { ...wait, yaw: 0, turn: 0, side: 0, shake: 0 }]]);
// Serve: sideways to the net, the ball up with the left hand, the racket up behind the head, dropped, and up through the ball at full stretch (0.62), across to the other side.
const SERVE = drawn(false, [
  [0, { y: -.02, x: 0, z: 0, pitch: .06, bend: .10, yaw: -.95, turn: .10, side: 0, nod: .04, shake: .75, fl: [.02, .22, 0, -.6, 0], fr: [-.06, -.28, 0, -1.5, 0], hr: [-.10, .98, .34], ar: [.05, .35, .93], gr: [.9, 0, -.2], er: [-.8, -.5, -.2], hl: [.02, 1.04, .44], al: [.2, .9, .2], gl: [-.6, .2, .8], el: [.8, -.6, .1] }],
  [.18, { y: -.03, x: 0, z: .02, pitch: .04, bend: .06, yaw: -1.0, turn: .02, side: 0, nod: -.02, shake: .80, fl: [.02, .22, 0, -.6, 0], fr: [-.06, -.28, 0, -1.5, 0], hr: [-.34, .82, .10], ar: [-.20, -.15, .96], gr: [.8, 0, .4], er: [-.8, -.3, -.4], hl: [.12, 1.02, .50], al: [.3, .8, .2], gl: [0, .3, .9], el: [.8, -.6, .1] }],
  [.32, { y: -.05, x: 0, z: .05, pitch: -.02, bend: -.04, yaw: -1.05, turn: -.10, side: .10, nod: -.30, shake: .85, fl: [.02, .22, 0, -.6, 0], fr: [-.06, -.26, 0, -1.5, .05], hr: [-.62, 1.20, -.30], ar: [-.45, .50, -.70], gr: [.6, .5, .5], er: [-.8, -.2, -.6], hl: [.14, 1.86, .40], al: [.3, .4, .8], gl: [0, 1, .1], el: [.9, -.3, .2] }],
  [.46, { y: -.17, x: .02, z: .10, pitch: -.12, bend: -.10, yaw: -1.05, turn: -.22, side: .20, nod: -.45, shake: .85, fl: [.02, .22, 0, -.6, .10], fr: [-.06, -.18, .03, -1.5, .40], hr: [-.42, 1.52, -.30], ar: [.22, .94, -.10], gr: [.7, .1, .6], er: [-.9, .1, -.5], hl: [.10, 1.92, .34], al: [.3, .4, .8], gl: [0, 1, .1], el: [.9, -.3, .2] }],
  [.55, { y: -.06, x: .03, z: .14, pitch: -.10, bend: -.10, yaw: -.65, turn: -.10, side: .22, nod: -.42, shake: .45, fl: [.02, .22, .03, -.5, .55], fr: [-.10, -.10, .06, -1.1, .80], hr: [-.34, 1.62, -.22], ar: [.10, -.92, -.30], gr: [.3, -.2, .9], er: [-.8, .6, .1], hl: [.24, 1.46, .34], al: [.3, .5, .7], gl: [-.2, .9, .3], el: [.9, -.4, .1] }],
  [.62, { y: .10, x: .05, z: .20, pitch: .04, bend: 0, yaw: -.22, turn: .04, side: .26, nod: -.40, shake: .15, fl: [.04, .24, .12, -.3, .85], fr: [-.10, -.06, .16, -.8, .90], hr: [-.14, 2.12, .34], ar: [.02, .98, .16], gr: [.1, -.2, .97], er: [-.6, .4, .3], hl: [.22, 1.16, .22], al: [.3, .7, .4], gl: [-.6, .6, .5], el: [.9, -.4, -.1] }],
  [.74, { y: -.03, x: .04, z: .30, pitch: .34, bend: .30, yaw: .20, turn: .30, side: .06, nod: -.35, shake: -.10, fl: [.08, .50, 0, 0, 0], fr: [-.14, -.10, .30, -.5, 1.0], hr: [.10, 1.06, .92], ar: [.24, -.62, .74], gr: [.5, -.6, -.4], er: [-.7, .3, .5], hl: [.26, 1.08, .24], al: [.1, .9, .2], gl: [-.8, .4, .4], el: [.9, -.4, -.3] }],
  [.85, { y: -.12, x: .04, z: .36, pitch: .40, bend: .32, yaw: .30, turn: .40, side: 0, nod: -.42, shake: -.10, fl: [.08, .50, 0, 0, 0], fr: [-.18, .10, .22, -.3, .70], hr: [.42, .82, .42], ar: [.60, -.35, -.72], gr: [.4, -.6, .6], er: [-.3, .3, .9], hl: [.34, 1.06, .36], al: [.1, .9, .2], gl: [-.6, .3, .7], el: [.9, -.4, -.2] }],
  [1, { ...wait, z: .36, fl: [.31, .42, 0, .25, .06], fr: [-.31, .36, 0, -.25, .06], hr: [-.06, .88, .74], hl: [.04, 1.02, .88], yaw: 0, turn: 0, side: 0, shake: 0 }]]);
const stroke = K => ({ body: 'stand', at(me, S, st, t, time) { draw(me, S, K, time, RACKET); S.mood = 'work'; } });

// Basketball. Bouncing it with the right hand, bent, the other arm out as a guard; one round is one bounce, the hand is at its lowest a little after a half.
const low = { y: -.14, z: 0, pitch: .26, bend: .16, nod: -.32, turn: -.06, fl: [.20, .16, 0, .15, 0], fr: [-.20, -.12, 0, -.2, .15], hl: [.36, .98, .30], al: [.3, .5, .8], gl: [.2, .5, .8], el: [.9, -.4, -.2] };
const DRIBBLE = drawn(true, [[0, { ...low, y: -.125, hr: [-.36, 1.00, .30], ar: [.96, .1, .1], gr: [0, .1, 1], er: [-.8, .1, -.5] }], [.22, { ...low, hr: [-.36, .78, .34], ar: [.96, .1, .1], gr: [0, -.35, .95], er: [-.8, .2, -.5] }], [.36, { ...low, y: -.145, hr: [-.36, .72, .34], ar: [.96, .1, .1], gr: [0, -.45, .9], er: [-.8, .2, -.5] }], [.70, { ...low, hr: [-.36, .84, .32], ar: [.96, .1, .1], gr: [0, .05, 1], er: [-.8, .1, -.5] }]]);
const dribble = { body: 'stand', at(me, S, st, t, time) { draw(me, S, DRIBBLE, time, { hold: ['open', 'open'] }); S.mood = 'work'; } };
// A jump shot: the ball from the hip to the forehead with the knees, up, and off the fingers at the top (0.60).
const ball = (x, y, z, w = .115) => ({ hr: [x - w * .55, y, z - w * .75], hl: [x + w, y, z], ar: [.9, .2, 0], al: [-.2, .3, .9], gr: [0, .9, .35], gl: [0, .9, .3], er: [-.45, -.9, .2], el: [.7, -.7, .1] });
const SHOOT = drawn(false, [
  [0, { y: -.09, z: 0, pitch: .20, bend: .14, nod: -.30, fl: [.14, .02, 0, .1, 0], fr: [-.14, .10, 0, -.1, 0], ...ball(-.04, 1.02, .34) }],
  [.24, { y: -.22, z: -.03, pitch: .30, bend: .16, nod: -.45, fl: [.14, .02, 0, .1, .08], fr: [-.14, .10, 0, -.1, .08], ...ball(-.06, .98, .30) }],
  [.42, { y: -.06, z: .01, pitch: .10, bend: .04, nod: -.32, fl: [.14, .02, .02, .1, .40], fr: [-.14, .10, .02, -.1, .40], ...ball(-.12, 1.66, .24) }],
  [.52, { y: .14, z: .02, pitch: .02, bend: -.04, nod: -.28, fl: [.13, .02, .17, .1, .70], fr: [-.13, .08, .17, -.1, .70], ...ball(-.14, 1.98, .22) }],
  [.60, { y: .20, z: .03, pitch: .02, bend: -.02, nod: -.26, fl: [.13, .0, .23, .1, .65], fr: [-.13, .06, .23, -.1, .65], hr: [-.14, 2.28, .34], ar: [.95, .1, .1], gr: [0, .55, .85], er: [-.4, -.9, .3], hl: [.10, 2.02, .26], al: [-.2, .4, .9], gl: [0, .95, .3], el: [.8, -.6, .1] }],
  [.72, { y: .10, z: .03, pitch: .04, bend: .02, nod: -.24, fl: [.13, .02, .12, .1, .40], fr: [-.13, .08, .12, -.1, .40], hr: [-.14, 2.18, .44], ar: [.95, .1, .1], gr: [0, -.35, .95], er: [-.4, -.9, .3], hl: [.20, 1.76, .30], al: [-.2, .5, .8], gl: [0, .9, .4], el: [.8, -.6, .1] }],
  [.84, { y: -.14, z: 0, pitch: .20, bend: .10, nod: -.34, fl: [.14, .04, 0, .1, 0], fr: [-.14, .10, 0, -.1, 0], hr: [-.20, 1.72, .42], ar: [.95, .1, .1], gr: [0, -.5, .85], er: [-.6, -.7, .2], hl: [.28, 1.30, .30], al: [-.1, .6, .7], gl: [0, .6, .8], el: [.8, -.6, 0] }],
  [1, { y: -.05, z: 0, pitch: .10, bend: .10, nod: -.24, fl: [.14, .02, 0, .1, 0], fr: [-.14, .10, 0, -.1, 0], hr: [-.28, 1.02, .24], ar: [.6, .6, .3], gr: [0, .2, 1], er: [-.8, -.6, 0], hl: [.28, 1.02, .24], al: [-.6, .6, .3], gl: [0, .2, 1], el: [.8, -.6, 0] }]]);
const shoot = { body: 'stand', at(me, S, st, t, time) { draw(me, S, SHOOT, time, { hold: ['open', 'open'] }); S.mood = 'work'; } };
// Passing with both hands from the chest (off at 0.45), and holding the ball there until then.
const PASS = drawn(false, [
  [0, { y: -.08, z: 0, pitch: .16, bend: .14, nod: -.24, fl: [.15, .06, 0, .1, 0], fr: [-.15, -.06, 0, -.15, 0], hl: [.14, 1.20, .26], hr: [-.14, 1.20, .26], al: [-.1, .7, .6], ar: [.1, .7, .6], gl: [-.3, .7, .7], gr: [.3, .7, .7] }],
  [.45, { y: -.09, z: .10, pitch: .22, bend: .12, nod: -.26, fl: [.15, .06, 0, .1, 0], fr: [-.15, .24, 0, -.1, 0], hl: [.12, 1.26, .68], hr: [-.12, 1.26, .68], al: [-.5, .5, .2], ar: [.5, .5, .2], gl: [-.1, .2, 1], gr: [.1, .2, 1] }],
  [.62, { y: -.08, z: .12, pitch: .20, bend: .12, nod: -.24, fl: [.15, .06, .02, .1, .2], fr: [-.15, .24, 0, -.1, 0], hl: [.16, 1.18, .66], hr: [-.16, 1.18, .66], al: [-.9, .2, .1], ar: [.9, .2, .1], gl: [.1, -.2, 1], gr: [-.1, -.2, 1] }],
  [1, { y: -.05, z: .10, pitch: .10, bend: .10, nod: -.20, fl: [.15, .14, 0, .1, 0], fr: [-.15, .20, 0, -.1, 0], hl: [.28, 1.00, .34], hr: [-.28, 1.00, .34], al: [-.6, .6, .3], ar: [.6, .6, .3], gl: [0, .2, 1], gr: [0, .2, 1] }]]);
const pass = { body: 'stand', at(me, S, st, t, time) { draw(me, S, PASS, time, { hold: ['open', 'open'] }); S.mood = 'work'; } };
// Kicking with the right foot (0.5): the other one lands beside the ball, the leg swings back and through.
const KICK = drawn(false, [
  [0, { y: -.04, z: -.10, pitch: .10, bend: .08, nod: .02, yaw: 0, turn: 0, fl: [.12, -.10, 0, .1, 0], fr: [-.12, -.02, 0, -.1, 0], hl: [.34, .96, .10], hr: [-.34, .96, .10] }],
  [.28, { y: -.08, z: -.06, pitch: .06, bend: .10, nod: .10, yaw: -.35, turn: .35, fl: [.14, .06, 0, .1, 0], fr: [-.16, -.52, .34, -.3, 1.15], hl: [.62, 1.22, .22], hr: [-.42, 1.02, -.30] }],
  [.50, { y: -.07, z: -.04, pitch: -.02, bend: .22, nod: .12, yaw: .08, turn: -.06, fl: [.14, .06, 0, .1, 0], fr: [-.06, .16, .05, .25, .30], hl: [.56, 1.18, -.04], hr: [-.42, 1.02, .06], kr: [-.2, .2, 1] }],
  [.68, { y: -.02, z: .06, pitch: -.12, bend: .30, nod: -.02, yaw: .38, turn: -.38, fl: [.14, .06, .03, .1, .35], fr: [.02, .72, .50, .15, .10], hl: [.46, 1.12, -.26], hr: [-.40, 1.10, .34], kr: [-.1, .5, 1] }],
  [1, { y: -.05, z: .16, pitch: .10, bend: .10, nod: -.04, yaw: 0, turn: 0, fl: [.12, .08, 0, .1, 0], fr: [-.12, .26, 0, -.1, 0], hl: [.34, .96, .24], hr: [-.34, .96, .24] }]]);
const kick = { body: 'stand', at(me, S, st, t, time) { draw(me, S, KICK, time); S.mood = 'work'; } };
export const ACTS = { swing, slide, crawl, climb, hop, pushswing: push, racket: ready, shuffle, forehand: stroke(FORE), backhand: stroke(BACK), service: stroke(SERVE), dribble, shoot, pass, kick };
