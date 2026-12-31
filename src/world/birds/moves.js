// What a bird does, as poses (rig.js). Every move is a function of its phase and the bird's seed alone, so any moment can be asked for in any order.
//   pose(R, bird, s, out)     s: { move, beat, power, from, was, blend, spread, fold, look, … } as in index.js → fills the Pose `out`
// Phase: one wing beat for fly and brake; for launch and land the way from 0 to 1; for everything else one loop, LAST seconds long (a walk goes on by the metre: one loop is a stride). It may grow for ever: what a sitting bird looks at is different in every loop.
// `at` is the middle of the body in the air and the point between the feet on a perch. launch starts with the one and ends with the other, land the other way round.
import { P, Pose, both, clamp, mix, smooth, rot, facing, slerp } from './rig.js';

const D = Math.PI / 180, TAU = Math.PI * 2, MM = 0.001, { sin, cos, exp, ceil, floor, abs, hypot, atan2, max, min } = Math;
export const LAST = { sit: 4, shake: 1.7, preen: 7, sleep: 6, walk: 0.55, peck: 2.6, launch: 0.5, land: 0.8, glide: 4, fly: 1 / 8.6, brake: 1 / 9.5, hover: 1 / 9.5 };
export const MOVES = Object.keys(LAST);

// ---- chance that is always the same for the same numbers
export function chance(a, b = 0, c = 0) { let h = Math.imul(a | 0, 0x9E3779B1) ^ Math.imul(b | 0, 0x85EBCA77) ^ Math.imul(c | 0, 0xC2B2AE3D); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; h = Math.imul(h, 0x297A2D39); h ^= h >>> 15; return (h >>> 0) / 4294967296; }
const drift = (t, seed, k) => { const a = chance(seed, k, 1) * TAU, b = chance(seed, k, 2) * TAU, u = 0.8 + 0.4 * chance(seed, k, 3); return 0.6 * sin(t * u + a) + 0.4 * sin(t * u * 2.37 + b); }; // a slow wandering between -1 and 1
const hump = (x, m, k) => exp(k * (cos(TAU * (x - m)) - 1)); // once per turn, rising to 1 at m

// Head movements. A bird looks at one thing, then with a jerk of a tenth of a second at the next. t in seconds. → [turn, nod, tip], about -1 … 1
const CELL = 0.85, JERK = 0.095, glance = [0, 0, 0];
function fixed(k, seed, o) { let j = k; for (let n = 0; n < 5 && chance(j, seed, 11) < 0.42; n++) j--; const wide = chance(j, seed, 12) < 0.3 ? 1 : 0.55; o[0] = (chance(j, seed, 13) * 2 - 1) * wide; o[1] = chance(j, seed, 14) * 2 - 1; o[2] = chance(j, seed, 15) * 2 - 1; return o; }
const g0 = [0, 0, 0], g1 = [0, 0, 0];
export function glances(t, seed) { const k = floor(t / CELL), at = (k + 0.1 + 0.7 * chance(k, seed, 16)) * CELL, u = smooth(at, at + JERK, t); fixed(k - 1, seed, g0); fixed(k, seed, g1); for (let c = 0; c < 3; c++) glance[c] = mix(g0[c], g1[c], u); return glance; }
// Blinks: the lower lid comes up, the inner lid sweeps across from the front. t in seconds. → [lid, inner lid]
const eyelid = [0, 0]; export function blinks(t, seed) { const T = 3.1, k = floor(t / T); eyelid[0] = eyelid[1] = 0; for (let i = 0; i < 2; i++) { const kind = chance(k, seed, 21 + i); if (kind < 0.35) continue; const at = (k + 0.08 + 0.4 * i + 0.3 * chance(k, seed, 23 + i)) * T, u = (t - at) / 0.13; if (u <= 0 || u >= 1) continue; const v = sin(Math.PI * u) ** 1.5; if (kind > 0.72) eyelid[0] = v; eyelid[1] = max(eyelid[1], v); } return eyelid; }
// Where the inner lid is when somebody else says how far the outer one is shut: it slides across a little ahead of it, as in a slow blink.
export const third = lid => 0.96 * smooth(0.06, 0.72, lid);
// A pupil is never quite still, even when it is told how wide to be
export const breathes = (t, seed) => 0.022 * drift(t * 1.7, seed, 34) + 0.012 * drift(t * 5.1, seed, 35);
// Parrots narrow and widen their pupils at will. t in seconds. → 0 narrow … 1 wide
export function pupils(t, seed) { const T = 5.3, k = floor(t / T), pins = chance(k, seed, 31) < 0.3 ? smooth(0.1, 0.5, t / T - k) * smooth(1, 0.7, t / T - k) : 0; return clamp(0.42 + 0.10 * drift(t * 0.9, seed, 32) - pins * 0.30 * (0.5 + 0.5 * sin(t * 7)), 0, 1); }

// ---- on a perch
function perched(p, R) { const K = R.K.perch; p[P.pitch] = K.pitch * D; p[P.x] = 0; p[P.y] = K.at[1] * MM; p[P.z] = K.at[2] * MM; p[P.hx] = 0; p[P.hy] = K.head[1] * MM; p[P.hz] = K.head[2] * MM; p[P.hpitch] = 3 * D; p[P.tpitch] = 2 * D; both(p, 'side', 1); both(p, 'arm', 1); both(p, 'hand', 1); both(p, 'fx', K.feet * MM, -K.feet * MM); both(p, 'fyaw', 8 * D, -8 * D); both(p, 'flean', K.lean * D); both(p, 'curl', 1); both(p, 'toes', 0.5); }
function sit(p, R, s, seed, o) {
  perched(p, R); const t = s * LAST.sit, k = 1 - (o?.calm ?? 0), b = sin(TAU * t * 0.72 + seed), g = glances(t, seed), w = drift(t * 0.35, seed, 1) * k, v = drift(t * 0.5, seed, 2) * k; for (let c = 0; c < 3; c++) g[c] *= k;
  p[P.y] += 0.0006 * b + 0.0012 * v; p[P.x] += 0.0016 * w; p[P.yaw] = 2.5 * D * w; p[P.roll] = -1.5 * D * w; p[P.pitch] += (0.7 * b + 1.8 * v) * D; p[P.puff] = 0.5 + 0.5 * b; p[P.tpitch] += (0.8 * b - 1.0 * v) * D; p[P.tyaw] = -1.5 * D * w; p[P.ruffle] = 0.10 + 0.05 * drift(t * 0.2, seed, 3);
  p[P.hyaw] = g[0] * 62 * D; p[P.hpitch] += (g[1] * 13 - 1) * D; p[P.hroll] = g[2] * 9 * D; p[P.hx] += 0.0016 * w + 0.0035 * g[0]; p[P.hy] += 0.0012 * v + 0.003 * g[1]; p[P.hz] += 0.0025 * g[1] - 0.003 * abs(g[0]);
}
function sleep(p, R, s, seed) { perched(p, R); const t = s * LAST.sleep, b = sin(TAU * t * 0.45 + seed); p[P.puff] = 0.7 + 0.3 * b; p[P.ruffle] = 0.42 + 0.02 * b; p[P.crown] = 0.3; p[P.y] -= 0.006; p[P.pitch] += (4 + 0.6 * b) * D; p[P.hyaw] = 168 * D; p[P.hpitch] = -34 * D; p[P.hy] -= 0.012; p[P.hz] -= 0.020; p[P.hx] = 0.004; }
function shake(p, R, s, seed) {
  perched(p, R); const u = s - floor(s), up = smooth(0.02, 0.26, u) * smooth(1, 0.66, u), on = smooth(0.24, 0.36, u) * smooth(0.80, 0.52, u), t = u * LAST.shake, a = TAU * 13 * t;
  p[P.ruffle] = 0.10 + 0.9 * up; p[P.crown] = 0.9 * up; p[P.puff] = 0.5 + up; p[P.roll] = 7 * D * on * sin(a); p[P.yaw] = 4 * D * on * sin(a + 0.9); p[P.pitch] += (-7 * up) * D; p[P.y] += 0.004 * up; both(p, 'flap', (5 * up + 6 * on * sin(a + 0.5)) * D, (5 * up - 6 * on * sin(a + 0.5)) * D); both(p, 'arm', 1 - 0.08 * up); both(p, 'quiver', on); p[P.spread] = 0.25 * up; p[P.tyaw] = 9 * D * on * sin(a - 1.1);
  p[P.hroll] = 24 * D * on * sin(a - 0.7); p[P.hyaw] = 10 * D * on * sin(a - 0.2); p[P.hpitch] += -9 * D * up; p[P.hy] += 0.004 * up; p[P.hz] += 0.004 * up;
}
function preen(p, R, s, seed) {
  perched(p, R); const k = floor(s), u = s - k, go = smooth(0.02, 0.10, u) * smooth(0.99, 0.90, u), kind = floor(chance(k, seed, 41) * 3), m = chance(k, seed, 42) < 0.5 ? 1 : -1, t = u * LAST.preen, pull = (t * 0.9) % 1, draw = smooth(0, 0.75, pull) * smooth(1, 0.86, pull), nib = 0.5 + 0.5 * sin(TAU * 7 * t), aim = kind === 0 ? [74, -62, 20, 0.012, 0.112, 0.056] : kind === 1 ? [150, -30, -24, 0.022, 0.122, 0.026] : [104, -58, -10, 0.021, 0.108, 0.040]; // the breast, the back, under the wing
  p[P.ruffle] = 0.10 + 0.26 * go; p[P.roll] = -m * 4 * D * go; p[P.yaw] = m * 5 * D * go; p[P.puff] = 0.5 + 0.5 * sin(TAU * t * 0.7);
  p[P.hyaw] = m * go * (aim[0] + 6 * draw) * D; p[P.hpitch] = mix(3, aim[1] + 16 * draw, go) * D; p[P.hroll] = m * go * (aim[2] + 5 * draw) * D; p[P.hx] = m * go * aim[3]; p[P.hy] = mix(p[P.hy], aim[4] + 0.006 * draw, go); p[P.hz] = mix(p[P.hz], aim[5], go); p[P.jaw] = go * (0.12 + 0.22 * nib);
  const a = m > 0 ? 'l' : 'r'; if (kind === 2) { p[P[a + 'flap']] = 24 * D * go; p[P[a + 'arm']] = 1 - 0.12 * go; p[P[a + 'hand']] = 1 - 0.10 * go; }
}
// The head of a walking pigeon stands still in the world while the body goes on under it, then it is thrown forward: twice a stride, once for each foot. That is all there is to its nodding.
function strut(p, R, s, seed) {
  const K = R.K, a = TAU * s, HOLD = 0.62, u0 = 2 * s + 0.30, u = u0 - floor(u0), reach = K.stride * MM * 0.5 * HOLD, z = u < HOLD ? mix(0.5, -0.5, u / HOLD) : mix(-0.5, 0.5, smooth(HOLD, 1, u)), g = glances(s * LAST.walk * 0.6, seed);
  p[P.pitch] = (K.perch.pitch - 7) * D; p[P.roll] = 3 * D * sin(a + 0.5); p[P.yaw] = 4 * D * sin(a - 0.4); p[P.x] = 0.004 * sin(a + 0.5); p[P.y] = K.perch.at[1] * MM - 0.002 - 0.0022 * cos(2 * a); p[P.tyaw] = -4 * D * sin(a - 0.7); p[P.tpitch] = -3 * D;
  p[P.hx] = 0; p[P.hy] = K.perch.head[1] * MM - 0.004; p[P.hz] = K.perch.head[2] * MM + 0.006 + reach * z; p[P.hyaw] = g[0] * 26 * D; p[P.hroll] = 0; p[P.hpitch] = (2 + 5 * g[1]) * D; p[P.ruffle] = 0.05;
}
// It bends down and picks things up, three or four times, then looks round.
function peck(p, R, s, seed) {
  sit(p, R, s, seed, { calm: 0.4 }); const K = R.K.peck; if (!K) return; const k = floor(s), u = s - k, n = 3 + (chance(k, seed, 61) < 0.5 ? 1 : 0), down = smooth(0.06, 0.19, u) * smooth(0.90, 0.74, u), t = clamp((u - 0.17) / 0.58, 0, 0.9999) * n, i = floor(t), v = t - i, tap = down * (1 - (smooth(0.10, 0.42, v) - smooth(0.62, 0.98, v))) /* 1: raised between two pecks */, side = (chance(k * 5 + i, seed, 62) - 0.5) * 2, last = (chance(k * 5 + max(0, i - 1), seed, 62) - 0.5) * 2, x = mix(last, side, smooth(0, 0.35, v));
  const to = (n, v) => { p[P[n]] = mix(p[P[n]], v, down); }; to('pitch', K.pitch * D); p[P.y] -= down * K.sink * MM; p[P.z] += down * 0.004; to('hx', 0.017 * x); to('hy', K.head[1] * MM + 0.015 * tap); to('hz', K.head[2] * MM - 0.004 * tap); to('hyaw', 14 * x * D); to('hpitch', K.nod * D + 0.10 * tap); to('hroll', 0); p[P.tpitch] -= 5 * D * down; p[P.ruffle] *= 1 - 0.5 * down;
}
// One stride: right foot, left foot. The feet stand still when the phase grows by metres / stride.
function walk(p, R, s, seed) {
  perched(p, R); const K = R.K, half = K.stride * MM * 0.31, step = (name, u, x) => { u -= floor(u); const on = 0.62, z = u < on ? mix(half, -half, u / on) : mix(-half, half, smooth(on, 1, u)), y = u < on ? 0 : 0.009 * sin(Math.PI * (u - on) / (1 - on)) ** 1.3, f = u < on ? 0 : sin(Math.PI * (u - on) / (1 - on)); p[P[name + 'fz']] = z; p[P[name + 'fy']] = y; p[P[name + 'fx']] = x; p[P[name + 'fyaw']] = 0; p[P[name + 'curl']] = 0.95 - 0.75 * f; p[P[name + 'fpitch']] = -0.45 * f; p[P[name + 'flean']] = (K.bob ? 4 + 36 * z / half : K.perch.lean + 10 * z / half) * D; };
  step('r', s, -0.006); step('l', s + 0.5, 0.006); if (K.bob) return strut(p, R, s, seed); const a = TAU * s, g = glances(s * LAST.walk, seed); p[P.pitch] = (K.perch.pitch - 17) * D; p[P.y] -= 0.006 + 0.0018 * cos(2 * a); p[P.z] += 0.004; p[P.x] = 0.006 * sin(a + 0.5); p[P.roll] = 7 * D * sin(a + 0.5); p[P.yaw] = 9 * D * sin(a - 0.4); p[P.tyaw] = -11 * D * sin(a - 0.7); p[P.tpitch] = -6 * D;
  p[P.hx] = 0.004 * sin(a + 0.5); p[P.hy] -= 0.017; p[P.hz] += 0.019 + 0.004 * cos(2 * a + 0.6); p[P.hyaw] = g[0] * 30 * D; p[P.hpitch] = (-7 + g[1] * 8) * D; p[P.ruffle] = 0.06;
}

// ---- in the air
function flying(p, R) { const K = R.K.flight, g = R.big; p[P.pitch] = K.pitch * D; p[P.hx] = 0; if (K.head) { p[P.hy] = K.head[1] * MM; p[P.hz] = K.head[2] * MM; } p[P.level] = K.level ?? 0.85; both(p, 'tuck', 1); both(p, 'fx', 0.012 * g, -0.012 * g); both(p, 'fy', -0.03 * g); both(p, 'fz', -0.04 * g); p[P.air] = 1; }
// Birds that fly with their neck laid back: the head rests on the shoulders and goes with them
function carried(p, R) { if (!R.K.flight.rides) return; const c = cos(p[P.pitch]), s = sin(p[P.pitch]), [, y, z] = R.head; p[P.hy] = p[P.y] + y * c + z * s; p[P.hz] = p[P.z] + z * c - y * s; p[P.hpitch] = R.bow + 0.7 * p[P.pitch]; }
// How far the body goes up and down in a beat: the air lifts it as hard whatever its size, so the slower the wings, the farther
const heave = R => (8.6 / R.K.beat) ** 2;
// The wings through one beat; a: phase as an angle, 0 with the wings up. Down: stretched, front edge low, tips bent up. Up: elbow and wrist draw in, the hand hangs and its quills open like slats.
function beatWings(p, a, amp, top, bottom, half, o) {
  const s = a / TAU, w = a + 0.14 * sin(a), up = hump(s, 0.735, 2.3), late = hump(s, 0.765, 2.3), c = cos(w), d = sin(a);
  both(p, 'flap', ((top + bottom) / 2 * amp + (top - bottom) / 2 * amp * c) * D); both(p, 'arm', half * amp * 0.92 * up); both(p, 'hand', half * amp * 1.10 * late); both(p, 'sweep', (-3 + 9 * c * amp) * D); both(p, 'lean', (1 - 8 * d * amp) * D); both(p, 'twist', (2 - 13 * sin(a - 0.3) * amp) * D); both(p, 'lift', (10 * sin(a - 0.15) * amp - 25 * late * amp) * D); both(p, 'load', 0.22 + amp * (0.62 * sin(a - 0.12) + 0.10 * cos(2 * a))); both(p, 'blind', 0.52 * late * amp); both(p, 'alula', 0.08); both(p, 'quiver', 0.35 + 0.65 * max(0, d));
  p[P.y] -= 0.0046 * d * amp * o; p[P.z] += 0.0012 * cos(a - 0.6) * amp * o; p[P.pitch] += 1.9 * sin(a - 0.5) * amp * D; p[P.tpitch] += 2.6 * sin(a - 1.3) * amp * D; p[P.tbend] = 0.5 * sin(a - 1.7) * amp;
}
function fly(p, R, s, seed, o) { flying(p, R); const amp = mix(0.34, 1, o.power), K = R.K; p[P.pitch] += (K.flight.rides ? 2 : 5) * D * o.power; p[P.spread] = 0.03 + 0.06 * o.power; beatWings(p, TAU * s, amp, K.stroke[0], K.stroke[1], K.half, heave(R)); both(p, 'ruffle', 0); carried(p, R); }
const SAIL = { flap: 3, lift: 0, arm: 0.07, hand: 0.09, load: 0.40 };
function glide(p, R, s, seed, o) { flying(p, R); const W = R.K.sail ?? SAIL, q = 1.9 / (0.9 + R.big) /* large birds are rocked more slowly */, t = s * LAST.glide * q, a = drift(t * 1.7, seed, 51), b = drift(t * 2.3, seed, 52); both(p, 'flap', (W.flap + 1.6 * a + 1.2 * b) * D, (W.flap + 1.6 * a - 1.2 * b) * D); both(p, 'lift', W.lift * D); both(p, 'arm', W.arm + 0.02 * a); both(p, 'hand', W.hand + 0.03 * a); both(p, 'load', W.load + 0.06 * a + 0.05 * b, W.load + 0.06 * a - 0.05 * b); both(p, 'twist', 1.5 * b * D, -1.5 * b * D); both(p, 'quiver', 0.5); p[P.spread] = 0.16 + 0.04 * b; p[P.tyaw] = 2 * b * D; p[P.troll] = 3 * a * D; if (o?.gust > 0) gusty(p, s * LAST.glide, seed, o.gust); carried(p, R); }
// Who hangs on a wind that comes in gusts holds his place with the wrists and the tail: one hand drawn in a little, then the other, the front edge up and down, the tail spread, turned and tipped. t in seconds
function gusty(p, t, seed, k) {
  const n = (i, f) => drift(t * f, seed, i), c = n(66, 5.2); for (const [w, i, g] of [['l', 61, 1], ['r', 62, -1]]) { p[P[w + 'hand']] += k * (0.10 + 0.11 * n(i, 7.5)); p[P[w + 'arm']] += k * (0.07 + 0.05 * n(i + 2, 6)); p[P[w + 'twist']] += k * 4 * D * n(i + 9, 8); p[P[w + 'flap']] += k * (2 * n(65, 6) + g * 1.6 * n(68, 7)) * D; p[P[w + 'load']] += k * 0.10 * n(i, 7.5); }
  p[P.roll] += k * 3 * D * c; p[P.pitch] += k * 1.6 * D * n(67, 4.5); p[P.spread] += k * (0.16 + 0.10 * n(69, 5)); p[P.tyaw] += k * 5 * D * n(70, 6); p[P.troll] -= k * 7 * D * c; p[P.tpitch] += k * 3 * D * n(64, 5.5);
}
function brake(p, R, s, seed, o) {
  flying(p, R); const K = R.K; p[P.pitch] = 48 * D; p[P.hy] = 0.066; p[P.hz] = 0.052; p[P.hpitch] = -9 * D; p[P.level] = 1; beatWings(p, TAU * s, mix(0.5, 0.95, o.power), 62, -14, 0.36, 1); for (const n of ['l', 'r']) { p[P[n + 'arm']] = 0.20 + 0.6 * p[P[n + 'arm']]; p[P[n + 'hand']] = 0.16 + 0.7 * p[P[n + 'hand']]; p[P[n + 'sweep']] -= 9 * D; p[P[n + 'load']] += 0.35; } both(p, 'alula', 1); p[P.stall] = 0.5 + 0.3 * sin(TAU * s - 0.6); p[P.spread] = 0.95; p[P.tpitch] = 24 * D; p[P.tbend] -= 0.45;
  both(p, 'tuck', 0); both(p, 'fx', 0.014, -0.014); both(p, 'fy', -0.050); both(p, 'fz', 0.044); both(p, 'fpitch', 42 * D); both(p, 'flean', 24 * D); both(p, 'curl', 0.10); both(p, 'toes', 1);
}
// Standing in the air or sinking slowly, more upright than in any other flight: the wings beat forward and back rather than down and up, as deep as they can, the tail is spread and swings with them, the head stands still, the feet hang half let down.
function hover(p, R, s, seed, o) {
  flying(p, R); const K = R.K, a = TAU * s, g = R.big; p[P.pitch] = 54 * D; if (K.upright) { p[P.hy] = K.upright[0] * MM; p[P.hz] = K.upright[1] * MM; } p[P.hpitch] = -5 * D; p[P.level] = 1; beatWings(p, a, mix(0.78, 1, o.power), 66, -30, 0.50, 1.1); for (const n of ['l', 'r']) { p[P[n + 'arm']] += 0.05; p[P[n + 'hand']] += 0.05; p[P[n + 'sweep']] -= 7 * D; p[P[n + 'load']] += 0.12; } both(p, 'alula', 0.55 + 0.35 * sin(a)); p[P.stall] = 0.22 + 0.18 * sin(a - 0.6); p[P.spread] = 0.72 + 0.14 * sin(a - 0.9); p[P.tpitch] = (17 + 7 * sin(a - 1.2)) * D; p[P.tbend] -= 0.25;
  both(p, 'tuck', 0.30); both(p, 'fx', 0.012 * g, -0.012 * g); both(p, 'fy', -0.056 * g); both(p, 'fz', 0.010 * g); both(p, 'fpitch', 10 * D); both(p, 'flean', 14 * D); both(p, 'curl', 0.35); both(p, 'toes', 0.5);
}
// Off the perch: crouch and look, the wings open and rise, the legs push, the first deep beat. The feet let go at LIFT; until then `at` has to stay on the perch.
export const LIFT = 0.42, GRIP = 0.225;
export const flaps = u => { const q = u - 0.34; return (q <= 0 ? 0 : q < 0.08 ? q * q / 0.16 : q - 0.04) / 0.30 - 0.02; }; // how many beats the wings have done at a moment of the leap
const A = new Pose(), B = new Pose();
function launch(p, R, s, seed, o) {
  const u = clamp(s, 0, 1), down = smooth(0, 0.24, u) * smooth(0.42, 0.27, u), push = clamp((u - 0.27) / (LIFT - 0.27), 0, 1) ** 2 /* faster and faster until the feet let go */, off = smooth(LIFT, 1, u), open = smooth(0.16, 0.34, u), free = smooth(0.27, 0.62, u); A.fill(0); perched(A, R); B.fill(0); fly(B, R, flaps(u), seed, { power: 1 });
  A[P.y] -= 0.017 * down; A[P.z] += 0.010 * down; A[P.pitch] += (-15 * down + 4 * free) * D; A[P.y] += 0.034 * push; A[P.z] += 0.029 * push; A[P.hy] += -0.018 * down + 0.034 * push - 0.006 * free; A[P.hz] += 0.016 * down + 0.029 * push + 0.004 * free; /* the head goes with the body */ A[P.hpitch] = -4 * D; both(A, 'curl', 1 - 0.8 * smooth(LIFT - 0.06, LIFT + 0.02, u)); both(A, 'flean', (R.K.perch.lean - 20 * free) * D); A[P.level] = 0.85 * off;
  for (let i = 0; i < p.length; i++) p[i] = mix(A[i], B[i], off); for (const a of [P.lflap, P.rflap]) for (let i = 0; i < 12; i++) p[a + i] = mix(A[a + i], B[a + i], i === 0 ? smooth(0.14, 0.36, u) : open); // the wings are ahead of the rest
  for (const n of ['l', 'r']) p[P[n + 'tuck']] = smooth(LIFT + 0.02, 0.92, u); p[P.spread] = max(p[P.spread], 0.55 * open * smooth(1, 0.6, u));
}
// On to the perch: it hangs before it, reared up, wings and tail spread. The feet close at GRIP; from its beginning on `at` is the point between the feet. What follows is counted in seconds from there: the body swings over the feet and back like a weight on a spring, the wings stop at the top of their beat, shut there and only then come down to the flanks.
const swing = (t, a, v, w) => (a + (v + w * a) * t) * exp(-w * t); // a spring that comes to rest: starts a away from there with speed v
function land(p, R, s, seed, o) {
  const u = clamp(s, 0, 1), t = max(0, u - GRIP) * LAST.land, before = smooth(0, GRIP, u), T0 = GRIP * LAST.land / LAST.brake, left = ceil(T0) - T0 + 0.02, count = u < GRIP ? u * LAST.land / LAST.brake : T0 + left * (1 - exp(-t / LAST.brake / left)); // beats of the wings: the last one runs out with the wings up
  A.fill(0); perched(A, R); B.fill(0); brake(B, R, count, seed, { power: 0.8 }); const y = -B[P.lfy], z = -B[P.lfz]; for (const n of ['', 'h']) { B[P[n + 'y']] += y; B[P[n + 'z']] += z; } B[P.pitch] += 13 * D * before; both(B, 'curl', 0.10); // the braking bird, seen from between its feet
  const on = t > 0; for (let i = 0; i < p.length; i++) p[i] = mix(B[i], A[i], on ? smooth(0, 0.3, t) : 0);
  if (on) { const go = (n, v, w) => { p[P[n]] = A[P[n]] + swing(t, B[P[n]] - A[P[n]], v, w); }; go('z', 0.95, 14); go('y', -0.34, 15); go('pitch', -11, 12); go('hz', 0.62, 12); go('hy', -0.16, 13); go('hpitch', 0, 14); go('tpitch', -5, 9); p[P.spread] = mix(B[P.spread], 0, smooth(0.05, 0.46, t)); p[P.level] = mix(1, 0, smooth(0.05, 0.5, t)); p[P.puff] = 0.5; }
  for (const n of ['l', 'r']) {
    const m = n === 'l' ? 0 : 0.016 /* the right wing a moment later */, first = n === 'l' ? max(0, -(o.lead ?? 0)) : max(0, o.lead ?? 0) /* or one of them so many seconds before the other, and faster */, haste = min(1, first / 0.17), q = (u - GRIP) * LAST.land - m + first, shut = smooth(0.075, 0.34 - 0.07 * haste, q), down = smooth(0.17 - 0.05 * haste, 0.47 - 0.12 * haste, q), flick = 0.09 * smooth(0.40, 0.48, q) * smooth(0.60, 0.50, q); // then both are lifted once more and laid down
    for (const k of ['flap', 'lean', 'sweep', 'side', 'arm', 'hand', 'lift', 'twist', 'load', 'blind', 'alula', 'quiver']) p[P[n + k]] = mix(B[P[n + k]], A[P[n + k]], k === 'side' || k === 'flap' || k === 'lean' ? down : shut); p[P[n + 'arm']] -= flick; p[P[n + 'hand']] -= flick * 0.7; p[P[n + 'flap']] += flick * 40 * D; p[P[n + 'sweep']] += (6 + 8 * haste) * D * 4 * down * (1 - down); // on its way down the bend of the wing is carried a little further back, or it stands out before the breast
    for (const k of ['fx', 'fy', 'fz', 'tuck']) p[P[n + k]] = k === 'fx' ? mix(B[P[n + k]], A[P[n + k]], before) : 0; for (const k of ['fyaw', 'fpitch', 'toes']) p[P[n + k]] = mix(B[P[n + k]], A[P[n + k]], before); p[P[n + 'flean']] = mix(B[P[n + 'flean']], A[P[n + 'flean']], smooth(0, 0.2, t)); p[P[n + 'curl']] = mix(0.10, 1, smooth(-0.022, 0.050 + m, (u - GRIP) * LAST.land)); }
  p[P.stall] = mix(B[P.stall], 0.9, before) * (1 - smooth(0.02, 0.26, t));
}
const DO = { sit, sleep, shake, preen, walk, peck, fly, glide, brake, hover, launch, land }, C = new Pose(), v = [0, 0, 0, 0], F = [0, 0, 0, 1], G = [0, 0, 0, 1], UP = [0, 1, 0];
export const aloft = m => m === 'fly' || m === 'glide' || m === 'brake' || m === 'hover';
// A bird that hangs in the air holds itself level, however steeply its way falls, and looks where it is told to: faces, degrees from north to the east. bird: { ahead, up }, which it turns.
export function poised(bird, s) { const k = aloft(s.move) ? smooth(0, 1, s.hang ?? 0) : 0; if (!k) return bird; const a = (s.faces ?? 0) * D, to = s.faces == null ? [bird.ahead[0], 0, bird.ahead[2]] : [sin(a), 0, -cos(a)]; facing(F, bird.ahead, bird.up); facing(G, to, UP); slerp(F, F, G, k); rot(v, F, 0, 0, 1); bird.ahead = [v[0], v[1], v[2]]; rot(v, F, 0, 1, 0); bird.up = [v[0], v[1], v[2]]; return bird; }

// What `at` stands for differs between a perch and the air. How far the middle of the body is from it in a pose, in the bird's own directions: for whoever plans a flight (pilot.js).
export function offset(R, move, beat, seed = 0, power = 1) { C.fill(0); (DO[move] ?? sit)(C, R, beat, seed, { power }); return [C[P.x], C[P.y], C[P.z]]; }

export function pose(R, bird, s, p) {
  const seed = s.seed | 0, o = { power: clamp(s.power ?? 0.6, 0, 1), calm: clamp(s.calm ?? 0, 0, 1), lead: s.lead ?? 0, gust: s.gust ?? 0 }; p.fill(0); (DO[s.move] ?? sit)(p, R, s.beat ?? 0, seed, o); let b = s.from && s.blend > 0 ? min(1, s.blend) : 0;
  if (b) { b = b * b * (3 - 2 * b); C.fill(0); const q = C; (DO[s.from] ?? sit)(q, R, s.was ?? s.beat ?? 0, seed, o); for (let i = 0; i < p.length; i++) p[i] = mix(p[i], q[i], b); }
  if (s.hang > 0 && aloft(s.move)) { const k = smooth(0, 1, s.hang), q = C; C.fill(0); hover(q, R, s.beat ?? 0, seed, o); for (let i = 0; i < p.length; i++) p[i] = mix(p[i], q[i], k); }
  if (s.fold > 0) for (const n of ['l', 'r']) { const f = clamp(s.fold, 0, 1); p[P[n + 'arm']] = mix(p[P[n + 'arm']], 0.86, f); p[P[n + 'hand']] = mix(p[P[n + 'hand']], 0.90, f); p[P[n + 'flap']] = mix(p[P[n + 'flap']], 2 * D, f); p[P[n + 'lift']] *= 1 - f; p[P[n + 'blind']] *= 1 - f; }
  if (s.narrow > 0) narrowed(p, clamp(s.narrow, 0, 1)); if (s.tuck > 0) tucked(p, clamp(s.tuck, 0, 1));
  if (s.spread != null) p[P.spread] = max(p[P.spread], clamp(s.spread, 0, 1)); if (s.ruffle != null) { p[P.ruffle] = max(p[P.ruffle], s.ruffle); p[P.crown] = max(p[P.crown], s.ruffle * 0.8); } if (s.beak != null) p[P.jaw] = max(p[P.jaw], clamp(s.beak, 0, 1));
  // In a turn the tail is laid over towards it and spread, the inner wing drawn in a little.
  const ly = bird.up[2] * bird.ahead[0] - bird.up[0] * bird.ahead[2], bank = p[P.level] > 0 ? clamp(ly / (hypot(bird.ahead[0], bird.ahead[2]) || 1), -1, 1) : 0; /* above 0: left wing up */ if (bank) { p[P.troll] += bank * 14 * D; p[P.spread] = min(1, p[P.spread] + 0.10 * abs(bank)); p[P.larm] += 0.05 * max(0, -bank); p[P.rarm] += 0.05 * max(0, bank); }
  if (s.roll) p[P.roll] += s.roll; if (s.yaw) p[P.yaw] += s.yaw; if (s.pitch) p[P.pitch] += s.pitch; // the whole body turned about itself; in the air the head stays level
  if (s.crane) { p[P.hy] += 0.022 * R.big * s.crane; p[P.hz] -= 0.010 * R.big * s.crane; } // the neck stretched up, to see over its own back
  if (s.look) towards(R, bird, s.look, p, s.gaze ?? 1, s.eye, 0.06 * (1 - o.calm)); if (s.turn) p[P.hyaw] += s.turn; if (s.nod) p[P.hpitch] += s.nod; if (s.tip) p[P.hroll] += s.tip; return p;
}
// Wings drawn in for a moment to slip through a gap: elbow and wrist half folded, tips pointing back, what is left of the beat hardly shows, the tail closed. It holds its breath, so to say: nothing carries it, it shoots through and opens again.
function tucked(p, f) {
  for (const n of ['l', 'r']) { const to = (k, v, keep = 0.12) => { const i = P[n + k]; p[i] = mix(p[i], v + (p[i] - v) * keep, f); }; to('arm', 0.60); to('hand', 0.66); to('flap', 5 * D); to('sweep', -4 * D); to('lean', 0); to('twist', 0); to('lift', -3 * D); to('load', 0.10); to('blind', 0, 0); to('alula', 0, 0); to('quiver', 0.35); }
  p[P.spread] = mix(p[P.spread], 0, f); p[P.tpitch] = mix(p[P.tpitch], 1 * D, f * 0.8); p[P.tbend] *= 1 - f; p[P.pitch] = mix(p[P.pitch], 2 * D, f * 0.7);
}
// Wings that beat half shut, for a door or a gap too long to shoot through: the elbow never opens all the way, the hand points back, the tips stay within two thirds of the usual span. What the wings lose in length they make up by a deeper beat.
function narrowed(p, f) { for (const n of ['l', 'r']) { const a = P[n + 'arm'], h = P[n + 'hand'], w = P[n + 'flap'], s = P[n + 'sweep']; p[a] = mix(p[a], 0.44 + 0.38 * p[a], f); p[h] = mix(p[h], 0.50 + 0.35 * p[h], f); p[w] = mix(p[w], 3 * D + 1.12 * p[w], f); p[s] = mix(p[s], p[s] - 4 * D, f); p[P[n + 'lift']] *= 1 - 0.5 * f; } p[P.spread] *= 1 - 0.6 * f; }
// Turns the head to a place in the world. The eyes look sideways: it brings the place some way to one side of the beak, as birds do, and tips the head a little. eye: 'left' or 'right': this eye looks straight at it. rest: how much of its own glances it keeps.
function towards(R, bird, to, p, k, eye, rest) {
  facing(F, bird.ahead, bird.up); if (p[P.level] > 0) { facing(G, bird.ahead, UP); slerp(G, F, G, p[P.level]); } else for (let c = 0; c < 4; c++) G[c] = F[c]; rot(v, F, p[P.hx], p[P.hy], p[P.hz]); const x = to[0] - bird.at[0] - v[0], y = to[1] - bird.at[1] - v[1], z = to[2] - bird.at[2] - v[2]; rot(v, [-G[0], -G[1], -G[2], G[3]], x, y, z);
  const yaw = atan2(v[0], v[2]), nod = atan2(v[1], hypot(v[0], v[2])), off = eye === 'left' ? 1 : eye === 'right' ? -1 : 0, side = off || clamp(yaw / (12 * D), -1, 1), by = off ? Math.PI / 2 - R.gaze[0] : 24 * D, t = clamp(yaw - side * by, -150 * D, 150 * D), up = nod - (off ? R.gaze[1] : 0), g = [p[P.hyaw], p[P.hpitch], p[P.hroll]]; p[P.hyaw] = mix(g[0], t + rest * g[0], k); p[P.hpitch] = mix(g[1], clamp(up * (off ? cos(by) : 0.92), -75 * D, 60 * D) + rest * g[1], k); p[P.hroll] = mix(g[2], off ? side * up * sin(by) : side * nod * 0.25, k); p[P.hx] += k * 0.004 * R.big * clamp(t, -1, 1); p[P.hy] += k * 0.006 * R.big * clamp(nod, -1, 1);
}
