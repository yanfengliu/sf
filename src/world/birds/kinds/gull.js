// The western gull of the waterfront: a heavy white bird with a slate-dark back, long narrow wings bent at the wrist, a thick yellow bill with a red spot. What the numbers mean is said in ../kinds.js and pelican.js.
import { ring } from './ring.js';
import { line } from './line.js';

const YELLOW = [0.66, 0.44, 0.060], PALE = [0.62, 0.50, 0.20], SPOT = [0.50, 0.040, 0.020], steps = (n, a, b) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), soft = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const GULL = {
  id: 'gull', about: 'western gull, Larus occidentalis', long: 640, span: 1380, kilo: 1.0, big: 2, deep: 2.0, thick: 2.2, rows: 'shoulder', vanes: 8,
  neck: [0, 12, 84], shoulder: [31, 22, 60], hip: [24, -10, -34], tail: [0, 6, -112], trunk: { back: 46, breast: 60 }, tuck: { at: [12, -10, -162], hip: [15, 14, -10], heel: 174, clench: 0.5 }, web: [[0, 1], [1, 2]],
  head: { at: [0, 25, 146], pitch: -5, eye: [21.2, 9.5, 48], gaze: [15, 3], jaw: [0, -8, 56], tip: [0, -4.5, 126], eyeball: 1.42, span: 78 },
  arm: [135, 151, 112], leg: [54, 102, 66],
  open: { arm: [21, -17, 20], roll: 5, lean: 2, fan: [98, 93, 82, 50, 23] },
  shut: { arm: [99, -60, 97], roll: -90, lean: 0, fan: [97, 97, 97, 99, 99] },
  wrap: { from: -210, to: -22, side: [27, 61], round: [44, 74], top: [22, 61], hang: 12, under: 0, front: [26, 84, 16] },
  tilt: 3.2, curve: 8, settle: 1,
  primaries: { long: [160, 171, 186, 204, 224, 246, 268, 288, 303, 308], wide: [36, 36, 36, 35, 34, 33, 31, 29.5, 27.5, 24] },
  secondaries: { long: [158, 156, 155, 154, 153, 153, 153, 153, 154, 155, 156, 158, 160, 162, 164, 165, 166], wide: steps(17, 36, 38) },
  tertials: { long: [168, 170, 171, 169, 164, 156, 144], wide: [42, 43, 44, 44, 43, 42, 40], reach: 0.88 },
  tailFeathers: { long: [167, 167, 166, 165, 162, 158], wide: [37, 36, 36, 35, 34, 33], shut: 1.5, open: 9, roof: 2.4, root: 13, drop: 1.0 },
  // trunk, a short thick neck, the round head; the bill is bare
  slices: [
    [-148, 5, 0, 11, 6, 7, 2.1], [-134, 5, 0, 20, 11, 14, 2.1], [-110, 4, 0, 31, 20, 28, 2.1], [-78, 2, 0, 42.5, 33, 44, 2.15], [-38, 0, 0, 50.5, 42, 57, 2.2], [2, 0, 0, 54, 46.5, 62, 2.2], [38, 1, 0, 53, 46, 60, 2.2], [66, 4, -2, 48.5, 42.5, 54, 2.15],
    [90, 9, -5, 42, 38.5, 47, 2.1], [112, 15, -7, 36, 34.5, 40, 2.05], [132, 20.5, -7, 31.5, 31, 34, 2], [151, 25, -6, 28.5, 28.5, 30.5, 2], [170, 27.5, -5, 27, 27, 28, 2.05], [187, 28, -5, 26, 25.5, 27, 2.1], [203, 26.5, -6, 23, 21.5, 24.5, 2.15], [216, 23.5, -8, 18.5, 16.5, 20, 2.15], [225, 21, -10, 13.5, 12, 15.5, 2.1], [231, 19, -10, 9, 8.5, 11, 2.1]],
  sleek: [1, 1, 0],
  bill: {
    shut: true, top: line([[14, 8], [22, 7.6], [31, 6.9], [42, 6.2], [52, 5.4], [61, 3.9], [68, 0.6], [73.5, -5.2], [76, -10.5]]), rim: line([[14, -4.6], [22, -5.2], [31, -5.8], [42, -6.3], [52, -6.8], [61, -7.6], [67.5, -9.0], [73, -11.4], [75.6, -13.4]]), wide: line([[8.2], [7.8], [6.8], [5.7], [4.9], [4.3], [3.6], [2.3], [0.5]]),
    low: line([[12, -14.5], [22, -15.2], [33, -16], [44, -17.2], [54, -18.4], [61, -17.0], [67, -14.6], [70.5, -12.6]]), lip: line([[12, -5.0], [22, -5.6], [33, -6.4], [44, -7.0], [54, -7.5], [61, -8.3], [67, -9.8], [70.5, -11.6]]), broad: line([[7.6], [7.1], [6.1], [5.2], [4.6], [3.8], [2.4], [0.5]]),
    colour: (s, t, upper) => { const h = Math.sin(t * Math.PI); return upper ? mix(mix(YELLOW, PALE, soft(0.72, 1, s)), [0.05, 0.035, 0.02], 0.8 * soft(1.2, 0.6, Math.hypot((s - 0.40) / 0.075, (h - 0.42) / 0.14)) /* the nostril, a slit */) : mix(mix(YELLOW, SPOT, soft(1.2, 0.75, Math.hypot((s - 0.71) / 0.15, (h - 0.80) / 0.50))), PALE, soft(0.88, 1, s)); },
  }, skin: () => [0.52, 0.27, 0.035], lashes: false,
  paint: 'gull',
  coat: { from: 26, long: [[0, 6], [10, 7.5], [28, 9.5], [55, 14], [85, 20], [130, 28], [190, 34], [270, 38], [400, 40]], wide: [[0, 0.50], [50, 0.48], [120, 0.50], [260, 0.52], [400, 0.52]], fringe: false, row: 0.205, side: 0.235, jitter: 4, lap: [[0, 0.012], [80, 0.009], [180, 0.010], [380, 0.013]], roll: 1.5, face: 0, down: 150, bare: ring([7.0, 6.7, 6.5, 6.5, 6.7, 7.0], [0, 60, 120, 180, 240, 300]) },
  coverts: [
    { id: 'greater', n: 26, from: -0.90, to: 1.0, ahead: 0.0, long: [[0, 72], [0.5, 80], [1, 70]], wide: [[0, 30], [1, 24]], cover: 0.42 },
    { id: 'primary', n: 10, from: 1.02, to: 1.94, ahead: 0.0, long: [[0, 74], [0.5, 96], [1, 82]], wide: [[0, 21], [1, 15]], cover: 0.35 },
    { id: 'median', n: 32, from: -0.92, to: 1.0, ahead: 0.20, long: [[0, 52], [1, 44]], wide: [[0, 21], [1, 17]] },
    { id: 'hand', n: 10, from: 1.02, to: 1.86, ahead: 0.02, long: [[0, 42], [1, 33]], wide: [[0, 19], [1, 14]] },
    { id: 'lesser', n: 34, from: -0.93, to: 1.0, ahead: 0.38, long: [[0, 40], [1, 33]], wide: [[0, 17.5], [1, 14]] },
    { id: 'lesser', n: 36, from: -0.94, to: 1.0, ahead: 0.54, long: [[0, 33], [1, 27]], wide: [[0, 15.5], [1, 12]] },
    { id: 'lesser', n: 40, from: -0.95, to: 1.0, ahead: 0.68, long: [[0, 28], [1, 23]], wide: [[0, 13.5], [1, 10.5]] },
    { id: 'lesser', n: 14, from: 1.0, to: 1.70, ahead: 0.05, long: [[0, 29], [1, 22]], wide: [[0, 13], [1, 9]] },
    { id: 'margin', n: 46, from: -0.96, to: 1.0, ahead: 0.81, long: [[0, 23], [1, 19]], wide: [[0, 11.5], [1, 9]] },
    { id: 'margin', n: 54, from: -0.97, to: 1.0, ahead: 0.92, long: [[0, 19], [1, 16]], wide: [[0, 10], [1, 7.5]] },
    { id: 'edge', n: 84, from: -0.97, to: 1.0, ahead: 1.0, long: [[0, 9.5], [1, 7.5]], wide: [[0, 7], [1, 5.2]] },
    { id: 'edge', n: 30, from: 1.0, to: 1.88, ahead: 0.10, long: [[0, 10], [1, 8]], wide: [[0, 6.5], [1, 5]] },
    { id: 'under-greater', under: true, n: 28, from: -0.90, to: 1.0, ahead: 0.0, long: [[0, 62], [1, 58]], wide: [[0, 24], [1, 19]], cover: 0.42 },
    { id: 'under-primary', under: true, n: 10, from: 1.02, to: 1.94, ahead: 0, long: [[0, 60], [0.5, 76], [1, 64]], wide: [[0, 20], [1, 15]], cover: 0.35 },
    { id: 'under-median', under: true, n: 30, from: -0.92, to: 1.0, ahead: 0.19, long: [[0, 45], [1, 40]], wide: [[0, 20], [1, 16]] },
    { id: 'under-lesser', under: true, n: 34, from: -0.93, to: 1.0, ahead: 0.38, long: [[0, 36], [1, 30]], wide: [[0, 17], [1, 13.5]] },
    { id: 'under-lesser', under: true, n: 38, from: -0.94, to: 1.0, ahead: 0.58, long: [[0, 30], [1, 24]], wide: [[0, 14.5], [1, 11.5]] },
    { id: 'under-lesser', under: true, n: 44, from: -0.95, to: 1.0, ahead: 0.78, long: [[0, 24], [1, 20]], wide: [[0, 12], [1, 9.5]] },
    { id: 'under-hand', under: true, n: 12, from: 1.0, to: 1.8, ahead: 0.04, long: [[0, 32], [1, 24]], wide: [[0, 18], [1, 13]] },
    { id: 'under-margin', under: true, n: 60, from: -0.97, to: 1.0, ahead: 0.96, long: [[0, 17], [1, 14]], wide: [[0, 9], [1, 7]] },
  ],
  // from the wing's root (0) up to the spine (90): the shoulder feathers reach over the root of the open wing, the armpit's lie below it
  scapulars: [{ id: 'scapular', n: 15, at: 39, from: 74, to: -62, long: [[0, 33], [1, 70]], wide: [[0, 21], [1, 31]], out: 20, rise: 9 }, { id: 'scapular', n: 14, at: 49, from: 73, to: -58, long: [[0, 31], [1, 66]], wide: [[0, 20], [1, 29]], out: 13, rise: 7 }, { id: 'scapular', n: 13, at: 60, from: 72, to: -52, long: [[0, 30], [1, 60]], wide: [[0, 20], [1, 27]], out: 8, rise: 4 }, { id: 'scapular', n: 12, at: 72, from: 70, to: -44, long: [[0, 28], [1, 52]], wide: [[0, 19], [1, 25]], out: 4, rise: 2.5 }, { id: 'axillary', n: 13, at: 2, from: 58, to: -22, long: [[0, 40], [1, 46]], wide: [[0, 15], [1, 16]], out: 16, rise: -5 }, { id: 'axillary', n: 13, at: -10, from: 56, to: -24, long: [[0, 34], [1, 40]], wide: [[0, 14.5], [1, 15]], out: 12, rise: -4 }],
  alula: { long: [74, 61, 48], wide: [17, 15.5, 13] },
  tailCoverts: [
    { id: 'rump', n: 10, z: -142, from: 30, to: 150, across: 17, long: 78, wide: 23, open: 26 }, { id: 'rump', n: 11, z: -128, from: 24, to: 156, across: 21, long: 72, wide: 24, open: 20 }, { id: 'rump', n: 12, z: -112, from: 20, to: 160, across: 26, long: 64, wide: 24, open: 13 }, { id: 'rump', n: 13, z: -95, from: 15, to: 165, across: 31, long: 56, wide: 24, open: 6 },
    { id: 'vent', n: 10, z: -142, from: 320, to: 220, across: 16, long: 86, wide: 23, open: 26 }, { id: 'vent', n: 11, z: -128, from: 327, to: 213, across: 20, long: 80, wide: 24, open: 20 }, { id: 'vent', n: 12, z: -112, from: 333, to: 207, across: 25, long: 70, wide: 24, open: 13 }, { id: 'vent', n: 13, z: -95, from: 339, to: 201, across: 31, long: 60, wide: 24, open: 6 },
  ],
  foot: { shank: 3.5, hook: 6, toes: [[-3.5, 3, -21, 40, 2.6, 6.5, 2], [0.8, 4, 1, 52, 2.8, 7, 3.2], [4.8, 2, 23, 49, 2.6, 6.5, 4], [-2.5, -5, 196, 7, 2.0, 4, 1.3]], skin: [[0.46, 0.255, 0.225], [0.54, 0.33, 0.29], [0.045, 0.036, 0.033]] },
  thigh: { rows: 4, from: 0.48 /* above that it hides in the body */, to: 0.74, wide: 16, long: 24, round: [[0, 20], [0.4, 16], [0.75, 9], [1.05, 5]] },
  look: { through: [0.300, 0.280, 0.250], shafts: 0.1, tips: [0.020, 0.018, 0.018], inside: [0.090, 0.093, 0.102], inner: [0.10, 0.45], below: [0.34, 0.34, 0.35], own: 1, iris: [[0.50, 0.42, 0.16], [0.44, 0.36, 0.13]], pale: [0.735, 0.725, 0.705], young: { quill: [0.060, 0.047, 0.038], from: 0.75, horn: [0.030, 0.024, 0.022] } },
  // wings raised at the shoulder and bent down at the wrist: the bow of a gull that sails
  beat: 3.2, speed: 11.5, stroke: [44, -26], half: 0.42, glides: { beats: [3, 8], every: 6.4 }, sail: { flap: 9, lift: -15, arm: 0.05, hand: 0.10, load: 0.38 },
  perch: { pitch: 9, at: [0, 152, -10], head: [0, 238, 98], feet: 27, lean: 6 }, flight: { pitch: 3, head: [0, 24, 129], level: 0.9 },
  grip: 40, stride: 170, young: 0.25, // one in four is not yet white
};
