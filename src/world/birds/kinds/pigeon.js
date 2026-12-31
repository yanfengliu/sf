// The rock pigeon of the squares: a plump grey bird with a small round head, a short tail with a dark band and two black bars on the wing. What the numbers mean is said in ../kinds.js and pelican.js; bob, peck and morphs are for pigeons.
import { ring } from './ring.js';
import { line } from './line.js';

const HORN = [0.052, 0.046, 0.047], CERE = [0.60, 0.57, 0.55], steps = (n, a, b) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), soft = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const PIGEON = {
  id: 'pigeon', about: 'rock pigeon, Columba livia', long: 335, span: 670, kilo: 0.35, big: 1.2, deep: 1.3, thick: 1.3, rows: 'shoulder', vanes: 8,
  neck: [0, 7, 54], shoulder: [25, 15, 39], hip: [18, -5, -23], tail: [0, 4, -70], trunk: { back: 37, breast: 52 }, tuck: { at: [9, -9, -92], hip: [11, 5, -8], heel: 172, clench: 0.7 },
  head: { at: [0, 20, 100], pitch: -6, eye: [11.3, 4.6, 19], gaze: [14, 2], jaw: [0, -4.5, 25], tip: [0, -3.6, 51], eyeball: 1.12, span: 42 },
  arm: [45, 55, 54], leg: [34, 50, 31],
  open: { arm: [22, -16, 16], roll: 6, lean: 3, fan: [98, 92, 80, 50, 21] },
  shut: { arm: [98, -58, 99], roll: -90, lean: 0, fan: [104, 102, 97, 97, 96] },
  wrap: { from: -140, to: -14, side: [19, 47], round: [31, 47], top: [15, 43], hang: 8, under: 1.5, front: [18, 56, 11] },
  tilt: 3.8, curve: 9,
  primaries: { long: [92, 97, 103, 111, 121, 133, 146, 158, 166, 163], wide: [25, 25, 24.5, 24, 23.5, 23, 22, 21, 19, 16] },
  secondaries: { long: [90, 89, 88, 87, 87, 87, 87, 88, 89, 90, 91], wide: steps(11, 25, 28) },
  tertials: { long: [92, 92, 90, 84, 74], wide: [29, 30, 30, 29, 27], reach: 0.90 },
  tailFeathers: { long: [114, 114, 113, 111, 108, 103], wide: [25, 24.5, 24, 23, 22, 21], shut: 1.3, open: 8.5, roof: 2.6, root: 9, drop: 1.0 },
  // a deep breast, a neck that runs into it without a step, the small head
  slices: [
    [-97, 3.5, 0, 7, 4, 5, 2.1], [-88, 3.5, 0, 13, 8, 9.5, 2.1], [-73, 3, 0, 20.5, 14, 19, 2.1], [-54, 2, 0, 28.5, 23, 31, 2.15], [-31, 1, 0, 36.5, 31.5, 43, 2.2], [-6, 0, 0, 41.5, 37, 51.5, 2.2], [18, 0, 0, 43, 38.5, 53, 2.2], [39, 1.5, -1, 40, 37, 48.5, 2.2], [55, 4.5, -3, 34.5, 32.5, 41, 2.15],
    [69, 9, -5, 28, 27.5, 33, 2.1], [81, 13.5, -7, 22, 22.5, 25.5, 2.05], [91, 17.5, -7, 18, 18.6, 20, 2], [100, 20.6, -6, 15.6, 16.2, 17, 2], [108, 22.4, -5, 14.2, 14.8, 15.4, 2], [116, 23, -5, 13.3, 13.9, 14.4, 2.05], [123, 22.6, -6, 11.9, 12.4, 13, 2.1], [129, 21.3, -8, 9.7, 10, 10.8, 2.1], [133.5, 19.9, -10, 7.3, 7.2, 8.2, 2.1], [136.5, 18.8, -10, 5.2, 5, 6, 2.1]],
  sleek: [0.97, 0.95, 0],
  bill: {
    shut: true, top: line([[8.6, 5.2], [12, 5.0], [15.4, 4.2], [18.6, 1.7], [22, 0.3], [25.6, -1.0], [28.8, -2.8], [31, -5.4], [32, -7.8]]), rim: line([[8.6, -3.6], [12, -4.0], [15.4, -4.4], [18.6, -4.8], [22, -5.2], [25.6, -5.8], [28.6, -6.7], [30.8, -7.8], [31.8, -8.5]]), wide: line([[4.5], [4.5], [3.9], [2.8], [2.3], [1.9], [1.5], [1.0], [0.3]]),
    low: line([[8, -8.0], [13, -8.2], [18, -8.4], [22, -8.5], [26, -8.8], [29, -8.7], [30.6, -8.4]]), lip: line([[8, -4.0], [13, -4.4], [18, -5.0], [22, -5.5], [26, -6.2], [29, -7.1], [30.6, -8.0]]), broad: line([[4.1], [3.8], [2.9], [2.2], [1.7], [1.2], [0.3]]),
    colour: (s, t, upper) => upper ? mix(CERE, HORN, Math.max(soft(0.35, 0.42, s + 0.03 * Math.cos(t * Math.PI * 2)), soft(0.30, 0.40, Math.abs(t - 0.5)))) : HORN, // the white cere sits on top
  }, skin: () => [0.33, 0.32, 0.34], lashes: false,
  paint: 'pigeon',
  coat: { from: 18, long: [[0, 3.0], [6, 3.8], [14, 5.0], [26, 7.0], [42, 10], [64, 12.5], [95, 15], [140, 18], [200, 22], [260, 24]], wide: [[0, 0.52], [26, 0.56], [60, 0.60], [140, 0.60], [260, 0.60]], fringe: false, row: 0.205, side: 0.235, jitter: 5, lap: [[0, 0.018], [50, 0.012], [120, 0.013], [260, 0.018]], roll: 2, face: 0, down: 100, bare: ring([5.9, 5.5, 5.3, 5.3, 5.6, 5.9], [0, 60, 120, 180, 240, 300]) },
  coverts: [
    { id: 'greater', n: 17, from: -0.90, to: 1.0, ahead: 0.0, long: [[0, 42], [0.5, 46], [1, 40]], wide: [[0, 24], [1, 18]], cover: 0.42 },
    { id: 'primary', n: 10, from: 1.02, to: 1.94, ahead: 0.0, long: [[0, 42], [0.5, 52], [1, 44]], wide: [[0, 14], [1, 10.5]], cover: 0.35 },
    { id: 'median', n: 20, from: -0.92, to: 1.0, ahead: 0.20, long: [[0, 32], [1, 26]], wide: [[0, 19], [1, 14.5]] },
    { id: 'hand', n: 9, from: 1.02, to: 1.86, ahead: 0.02, long: [[0, 24], [1, 19]], wide: [[0, 13], [1, 9.5]] },
    { id: 'lesser', n: 22, from: -0.93, to: 1.0, ahead: 0.38, long: [[0, 25], [1, 20]], wide: [[0, 15.5], [1, 12]] },
    { id: 'lesser', n: 24, from: -0.94, to: 1.0, ahead: 0.54, long: [[0, 20], [1, 16]], wide: [[0, 13.5], [1, 10]] },
    { id: 'lesser', n: 27, from: -0.95, to: 1.0, ahead: 0.68, long: [[0, 17], [1, 13.5]], wide: [[0, 11.5], [1, 9]] },
    { id: 'lesser', n: 11, from: 1.0, to: 1.70, ahead: 0.05, long: [[0, 17], [1, 13]], wide: [[0, 10.5], [1, 7.5]] },
    { id: 'margin', n: 30, from: -0.96, to: 1.0, ahead: 0.81, long: [[0, 14], [1, 11]], wide: [[0, 10], [1, 7.5]] },
    { id: 'margin', n: 34, from: -0.97, to: 1.0, ahead: 0.92, long: [[0, 11.5], [1, 9.5]], wide: [[0, 8.5], [1, 6.4]] },
    { id: 'edge', n: 48, from: -0.97, to: 1.0, ahead: 1.0, long: [[0, 7], [1, 6]], wide: [[0, 6.2], [1, 4.8]] },
    { id: 'edge', n: 20, from: 1.0, to: 1.88, ahead: 0.10, long: [[0, 7.5], [1, 6]], wide: [[0, 5.8], [1, 4.4]] },
    { id: 'under-greater', under: true, n: 17, from: -0.90, to: 1.0, ahead: 0.0, long: [[0, 36], [1, 33]], wide: [[0, 20], [1, 16]], cover: 0.42 },
    { id: 'under-primary', under: true, n: 10, from: 1.02, to: 1.94, ahead: 0, long: [[0, 34], [0.5, 42], [1, 34]], wide: [[0, 14], [1, 10.5]], cover: 0.35 },
    { id: 'under-median', under: true, n: 19, from: -0.92, to: 1.0, ahead: 0.19, long: [[0, 27], [1, 23]], wide: [[0, 17], [1, 13.5]] },
    { id: 'under-lesser', under: true, n: 21, from: -0.93, to: 1.0, ahead: 0.38, long: [[0, 22], [1, 18]], wide: [[0, 14.5], [1, 11]] },
    { id: 'under-lesser', under: true, n: 24, from: -0.94, to: 1.0, ahead: 0.58, long: [[0, 18], [1, 14]], wide: [[0, 12.5], [1, 9.5]] },
    { id: 'under-lesser', under: true, n: 28, from: -0.95, to: 1.0, ahead: 0.78, long: [[0, 14.5], [1, 11.5]], wide: [[0, 10.5], [1, 8]] },
    { id: 'under-hand', under: true, n: 10, from: 1.0, to: 1.8, ahead: 0.04, long: [[0, 19], [1, 14]], wide: [[0, 12.5], [1, 9]] },
    { id: 'under-margin', under: true, n: 36, from: -0.97, to: 1.0, ahead: 0.96, long: [[0, 10.5], [1, 8.5]], wide: [[0, 8], [1, 6]] },
  ],
  scapulars: [{ id: 'scapular', n: 12, at: 41, from: 49, to: -30, long: [[0, 17], [1, 28]], wide: [[0, 13], [1, 17]], out: 9, rise: 7.5 }, { id: 'scapular', n: 12, at: 50, from: 49, to: -31, long: [[0, 18], [1, 30]], wide: [[0, 13], [1, 17.5]], out: 8, rise: 6 }, { id: 'scapular', n: 11, at: 60, from: 48, to: -30, long: [[0, 18], [1, 30]], wide: [[0, 13], [1, 17.5]], out: 5, rise: 4 }, { id: 'scapular', n: 10, at: 71, from: 47, to: -28, long: [[0, 17], [1, 29]], wide: [[0, 12.5], [1, 17]], out: 3, rise: 2.4 }, { id: 'axillary', n: 9, at: 0, from: 38, to: -14, long: [[0, 26], [1, 31]], wide: [[0, 13], [1, 14]], out: 14, rise: -3.6 }, { id: 'axillary', n: 9, at: -10, from: 36, to: -16, long: [[0, 23], [1, 27]], wide: [[0, 12], [1, 13]], out: 10, rise: -3 }],
  alula: { long: [43, 36, 28], wide: [11, 10, 8.5] },
  tailCoverts: [
    { id: 'rump', n: 9, z: -93, from: 30, to: 150, across: 11, long: 40, wide: 16, open: 26 }, { id: 'rump', n: 10, z: -84, from: 24, to: 156, across: 14, long: 38, wide: 16.5, open: 20 }, { id: 'rump', n: 11, z: -73, from: 20, to: 160, across: 17, long: 35, wide: 16.5, open: 13 }, { id: 'rump', n: 12, z: -62, from: 15, to: 165, across: 21, long: 32, wide: 16.5, open: 6 },
    { id: 'vent', n: 9, z: -93, from: 320, to: 220, across: 10.5, long: 60, wide: 16, open: 26 }, { id: 'vent', n: 10, z: -84, from: 327, to: 213, across: 13, long: 54, wide: 16.5, open: 20 }, { id: 'vent', n: 11, z: -73, from: 333, to: 207, across: 17, long: 47, wide: 16.5, open: 13 }, { id: 'vent', n: 12, z: -62, from: 339, to: 201, across: 21, long: 40, wide: 16.5, open: 6 },
  ],
  foot: { shank: 2.3, hook: 5, toes: [[-2.2, 1.6, -30, 20, 1.9, 5.5, 2], [0.4, 2.2, 0, 27, 2.0, 6.5, 3.2], [2.6, 1.4, 31, 21, 1.9, 5.5, 3], [-0.8, -2.2, 178, 12, 1.8, 5.5, 1.3]], skin: [[0.36, 0.085, 0.085], [0.43, 0.13, 0.12], [0.040, 0.032, 0.032]] },
  thigh: { rows: 4, from: 0.42 /* above that it hides in the body */, to: 0.86, wide: 9.5, long: 13, round: [[0, 13], [0.4, 10.5], [0.75, 6], [1.05, 3.4]] },
  look: { through: [0.230, 0.225, 0.220], shafts: 0.12, tips: [0.020, 0.020, 0.024], inside: [0.090, 0.093, 0.102], inner: [0.10, 0.45], below: [0.34, 0.35, 0.37], own: 1, iris: [[0.52, 0.115, 0.020], [0.56, 0.24, 0.045]], pale: [0.215, 0.232, 0.265], young: { quill: [0.040, 0.041, 0.048], from: 0.90, horn: [0.052, 0.046, 0.047] } },
  // deep fast beats, a little V when it glides in
  beat: 6.2, speed: 15.5, stroke: [58, -36], half: 0.55, glides: { beats: [9, 22], every: 5.2 }, sail: { flap: 17, lift: 4, arm: 0.03, hand: 0.06, load: 0.30 },
  perch: { pitch: 21, at: [0, 88, -8], head: [0, 168, 62], feet: 17, lean: 8 }, flight: { pitch: 5, head: [0, 20, 94], level: 0.8 },
  grip: 14, stride: 170, bob: true /* walks with a nodding head */, peck: { pitch: 3, sink: 6, head: [0, 45, 101], nod: -62 } /* how it stands with its bill on the ground */, morphs: true /* some of a flock are red, white or pied */,
};
