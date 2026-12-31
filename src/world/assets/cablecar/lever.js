// The grip lever of a Powell car: where it stands at any second. A pure function of the city's clock and a seed, so the same second looks the same twice, also at a twentieth of the speed. It brings in nothing, so the page, its helpers and Node can all ask.
//   const { angle, knob, low, along, squeeze, pawl, load } = leverAt(clock, seed);
// All in the frame of the car: metres, y up from the top of the rails, -z ahead, +x to the gripman's right, origin at half length.
//   angle     radians from upright, leaning back towards the gripman (+z)
//   knob      middle of the ball on top, for the right hand
//   low       a quarter of a metre further down the shaft, for the left hand
//   along     direction of the shaft, upwards. onLever(angle, r) is the point r metres from the pivot, onLever(angle, r, d) the one d metres in front of it
//   squeeze   0 to 1: how far the fingers of the right hand press the latch against the bar. They do so before the lever goes forward, and let go afterwards
//   pawl      0 it lies in its notch, 1 it stands on the tip of a tooth, a little more while the latch is squeezed
//   load      about 1 while they hold it back, 0.35 while the lever is eased, 1.35 while they pull
// What they do: hold it back (the grip closed on the rope), ease it four to six notches, wait, pull it back again notch by notch, a little too far, and let it settle.

export const PIVOT = [0, 0.795, -2.585], LENGTH = Math.hypot(0.36, 0.925), HELD = Math.atan2(0.36, 0.925); // held back the knob is at (0, 1.72, -2.225)
export const PITCH = 0.032, LOW = 0.25, CYCLE = 14; // PITCH: from notch to notch in radians. LOW: metres between the hands. CYCLE: seconds from one round of this to the next
export const HANDLE = { bar: 0.0165, ball: 0.021, from: 0.60, latch: [0.80, 0.94], gap: [0.034, 0.0255] }; // the round part of the shaft: its radius, that of the ball, where it begins (metres from the pivot), where the latch runs in front of it and how far from the middle of the bar, let go and squeezed

const { sin, cos, floor, PI } = Math, TAU = 2 * PI, clamp = x => x < 0 ? 0 : x > 1 ? 1 : x;
const soft = x => { x = clamp(x); return x * x * x * (10 - 15 * x + 6 * x * x); }, hump = x => x <= 0 || x >= 1 ? 0 : 64 * (x * (1 - x)) ** 3; // both without a jolt at their ends
const hash = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15 | 0, 0xc2b2ae35); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
const whole = seed => Math.round((seed || 0) * 1000) | 0;

export const onLever = (angle, r, d = 0) => [PIVOT[0], PIVOT[1] + cos(angle) * r + sin(angle) * d, PIVOT[2] + sin(angle) * r - cos(angle) * d];

// One round: when they begin to ease and to pull, how long each takes, and over how many notches.
function round(s, k) {
  const r = i => hash(s + k * 131, i), a = 4.2 + 2.6 * r(1), da = 0.95 + 0.45 * r(2), b = a + da + 1.1 + 1.6 * r(3), db = 0.85 + 0.4 * r(4); return { a, da, b, db, n: 4 + floor(3 * r(5)) };
}
// When the lever moves in the round that `clock` falls into, in seconds of the same clock: { ease: [from, to], pull: [from, to] }. For whoever wants a pull in the picture.
export function moves(clock, seed = 0) { const s = whole(seed), u = clock + hash(s, 9) * CYCLE, k = floor(u / CYCLE), o = round(s, k), t = clock - (u - k * CYCLE); return { ease: [t + o.a, t + o.a + o.da], pull: [t + o.b, t + o.b + o.db] }; }

export function leverAt(clock, seed = 0) {
  const s = whole(seed), u = clock + hash(s, 9) * CYCLE, k = floor(u / CYCLE), t = u - k * CYCLE, { a, da, b, db, n } = round(s, k);
  const eased = soft((t - a) / da) - soft((t - b) / db), pull = soft((t - b) / (0.35 * db)) - soft((t - b - db) / 0.6), load = 1 - 0.65 * eased + 0.35 * pull, squeeze = soft((t - a + 0.30) / 0.28) - soft((t - a - da + 0.02) / 0.30);
  // The hand is never quite still: eight to thirteen small beats a second under load, on top of a slow sway. Together less than two and a half millimetres at the knob.
  const p = i => hash(s, 20 + i) * TAU, w = (hz, i) => sin(TAU * hz * clock + p(i)), beat = 0.6 + 0.4 * w(0.37, 1) * w(0.23, 2), fine = (0.00042 * w(7.7, 3) + 0.00034 * w(9.9, 4) + 0.00022 * w(12.6, 5)) * beat, sway = 0.0008 * w(0.31, 6) + 0.0005 * w(0.83, 7);
  const angle = HELD - n * PITCH * eased + 0.35 * PITCH * hump((t - b - 0.75 * db) / (0.25 * db + 0.6)) + (fine + sway) * load;
  // The pawl rides up the long flank of each tooth and drops behind its tip. In the notch it has a little play.
  let v = (angle - HELD) / PITCH + 0.12; v -= floor(v); const ride = v < 0.24 ? 0 : v < 0.90 ? (v - 0.24) / 0.66 : 1 - soft((v - 0.90) / 0.10), pawl = ride + (1.15 - ride) * squeeze;
  return { angle, knob: onLever(angle, LENGTH), low: onLever(angle, LENGTH - LOW), along: [0, cos(angle), sin(angle)], squeeze, pawl, load };
}
