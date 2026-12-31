// The California brown pelican as it flies: its neck laid back between the shoulders, the head resting on it. What the numbers mean is said in ../kinds.js; what only other birds than the parrot need is said here.
//   big: how much larger it is than the parrot, for all small movements and thicknesses. deep, thick: how much wider and thicker its wing is. rows: 'shoulder': its coverts begin at the shoulder (-1), not at the elbow (0). hinge: between which slices of the body the neck may bend; everything before is one piece with the trunk. tuck: in the air: where the feet are, where the hips are taken to so that the legs lie inside the belly, how far the feet are turned back (degrees), how much the toes are bent. web: between which toes there is skin.
import { ring } from './ring.js';
import { clamp, line, mix } from './line.js';

const toward = (list, t) => { const f = clamp(t, 0, 1) * (list.length - 1), i = Math.min(list.length - 2, Math.floor(f)); return list[i].map((v, k) => mix(v, list[i + 1][k], f - i)); }, UPPER = [[0.30, 0.235, 0.20], [0.40, 0.31, 0.26], [0.42, 0.31, 0.25], [0.45, 0.30, 0.20], [0.52, 0.34, 0.12]], POUCH = [[0.40, 0.085, 0.045], [0.26, 0.070, 0.042], [0.10, 0.075, 0.055], [0.13, 0.105, 0.080], [0.34, 0.25, 0.15]];
const steps = (n, a, b) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
export const PELICAN = {
  id: 'pelican', about: 'California brown pelican, Pelecanus occidentalis californicus', long: 1200, span: 2140, kilo: 3.4, big: 3.3, deep: 2.9, thick: 3.6, rows: 'shoulder', vanes: 8 /* the outlines for broad wings, see vane.js */,
  // ---- joints
  neck: [0, 86, 172], shoulder: [60, 38, 112], hip: [42, -14, -96], tail: [0, 10, -262], trunk: { back: 66, breast: 88 }, hinge: [17, 20], tuck: { at: [17, -16, -296], hip: [30, -6, 28], heel: 172, clench: 0.5 }, web: [[0, 1], [1, 2], [3, 0]],
  head: { at: [0, 121, 182], pitch: -7, eye: [27.5, 15, 47], gaze: [11, -4], jaw: [0, -12, 50], tip: [0, -30, 392], eyeball: 1.65, span: 96 /* how far the head reaches back from the root of the bill */ },
  arm: [254, 292, 196], leg: [95, 150, 78],
  open: { arm: [16, -17, 15], roll: 4, lean: 2, fan: [97, 92, 80, 48, 21] },
  shut: { arm: [104, -58, 88], roll: -90, lean: 0, fan: [117, 112, 105, 104, 104] },
  wrap: { from: -350, to: -40, side: [50, 104], round: [82, 122], top: [41, 104], hang: 20, under: 0, front: [46, 138, 26] },
  tilt: 3.0, curve: 8,
  // ---- quills
  primaries: { long: [226, 236, 250, 268, 288, 309, 328, 343, 348, 330], wide: [47, 47, 46, 44, 42, 40, 38, 36, 33, 29] },
  secondaries: { long: [206, 204, 203, 202, 202, 202, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 213, 213, 212, 212], wide: steps(22, 41, 39) },
  tertials: { long: [212, 214, 216, 218, 219, 219, 217, 213, 206], wide: [40, 40, 40, 40, 40, 40, 39, 38, 37], reach: 0.95 },
  tailFeathers: { long: [140, 140, 139, 137, 134, 130, 124, 117, 108, 98, 87], wide: [25, 25, 25, 24, 24, 23, 23, 22, 21, 20, 19], shut: 2.0, open: 4.6, roof: 2.2, root: 26, drop: 1.0 },
  // ---- the body: trunk, then the neck, which goes ahead, up and back again and lies on the shoulders, then the head
  slices: [
    [-300, 12, 0, 13, 7, 8, 2.1], [-282, 12, 0, 28, 14, 17, 2.1], [-256, 10, 0, 44, 25, 33, 2.1], [-212, 7, 0, 63, 41, 57, 2.15], [-155, 3, 0, 79, 57, 77, 2.2], [-88, 0, 0, 88, 67, 90, 2.2], [-15, 0, 0, 91, 73, 96, 2.2], [55, 2, 1, 87, 74, 93, 2.2], [112, 5, 3, 75, 71, 83, 2.15], [160, 8, 6, 60, 65, 68, 2.1], [203, 11, 8, 47, 55, 53, 2.05],
    [243, 15, 20, 37, 36, 41, 2], [272, 27, 58, 32, 31, 35, 2], [281, 48, 98, 30, 29, 33, 2], [268, 68, 138, 29, 27, 33, 2], [240, 79, 170, 28.5, 26, 34, 2], [208, 83, 178, 28.5, 26, 34, 2],
    [180, 88, 160, 28.5, 26, 34, 2], [160, 101, 108, 29, 27, 33, 2], [161, 119, 60, 30, 28, 31, 2.05], [178, 132, 24, 31, 28, 33, 2.1],
    [201, 137, 4, 32, 27, 36, 2.15], [224, 136, -5, 30.5, 25, 36, 2.15], [246, 132, -9, 26, 20, 31, 2.15], [262, 128, -11, 20, 14, 24, 2.1], [270, 126, -12, 15, 9, 17, 2.1]],
  sleek: [1, 1, 0],
  // the bill, ahead and up from the middle of the eye; shut: nobody looks into it. The pouch hangs drawn together under it.
  bill: {
    shut: true, top: line([[10, 15], [40, 9.5], [90, 0], [150, -10], [210, -19], [270, -28], [318, -35], [344, -41], [353, -52]]), rim: line([[0, -8], [40, -12.5], [90, -18.5], [150, -25.5], [210, -32.5], [270, -39.5], [318, -45], [341, -50], [351, -58]]), wide: line([[17], [18], [15.5], [12.5], [10.5], [9.6], [10], [8.4], [1.6]]),
    low: line([[-14, -33], [30, -43], [80, -46], [140, -46], [200, -46], [260, -47.5], [310, -50.5], [337, -53]]), lip: line([[-4, -9], [40, -13.5], [90, -19.5], [150, -26.5], [210, -33.5], [270, -40.5], [318, -46.5], [337, -51.5]]), broad: line([[15.5], [17], [14.6], [11.6], [9.8], [8.8], [8.0], [1]]),
    colour: (s, t, upper) => upper ? toward(UPPER, s) : toward(POUCH, s + 0.10 * Math.sin(t * Math.PI) - 0.05),
  }, skin: () => [0.16, 0.115, 0.095], lashes: false,
  // ---- its plumage
  paint: 'pelican',
  coat: { from: 52 /* the end of the trunk lies under the coverts of the tail */, long: [[0, 8], [18, 10], [55, 14], [95, 19], [150, 23], [280, 27], [390, 38], [470, 52], [600, 62], [800, 62], [900, 50]], wide: [[0, 0.44], [60, 0.42], [140, 0.38], [300, 0.38], [420, 0.44], [600, 0.44], [900, 0.46]], fringe: false, row: 0.24, side: 0.27, jitter: 8, lap: [[0, 0.018], [90, 0.012], [300, 0.014], [450, 0.017], [800, 0.020]], roll: 3, face: 0, down: 470, bare: ring([31, 27, 15.5, 11.5, 11.5, 12.5, 12, 13, 17, 25, 30], [0, 24, 52, 90, 130, 170, 205, 240, 275, 305, 335]) },
  coverts: [
    { id: 'greater', n: 30, from: -0.94, to: 1.0, ahead: 0.0, long: [[0, 104], [0.5, 116], [1, 98]], wide: [[0, 38], [1, 31]], cover: 0.42 },
    { id: 'primary', n: 10, from: 1.02, to: 1.94, ahead: 0.0, long: [[0, 108], [0.5, 138], [1, 116]], wide: [[0, 27], [1, 20]], cover: 0.35 },
    { id: 'median', n: 40, from: -0.95, to: 1.0, ahead: 0.16, long: [[0, 80], [1, 64]], wide: [[0, 26.6], [1, 20.7]] },
    { id: 'hand', n: 10, from: 1.02, to: 1.86, ahead: 0.02, long: [[0, 60], [1, 46]], wide: [[0, 26], [1, 18]] },
    { id: 'lesser', n: 42, from: -0.95, to: 1.0, ahead: 0.31, long: [[0, 60], [1, 50]], wide: [[0, 22.2], [1, 17.8]] },
    { id: 'lesser', n: 45, from: -0.96, to: 1.0, ahead: 0.45, long: [[0, 52], [1, 43]], wide: [[0, 20], [1, 15.5]] },
    { id: 'lesser', n: 48, from: -0.96, to: 1.0, ahead: 0.58, long: [[0, 45], [1, 37]], wide: [[0, 17.8], [1, 14.1]] },
    { id: 'lesser', n: 53, from: -0.97, to: 1.0, ahead: 0.70, long: [[0, 39], [1, 32]], wide: [[0, 16.3], [1, 12.6]] },
    { id: 'lesser', n: 15, from: 1.0, to: 1.70, ahead: 0.05, long: [[0, 42], [1, 32]], wide: [[0, 16.3], [1, 11.8]] },
    { id: 'margin', n: 58, from: -0.97, to: 1.0, ahead: 0.81, long: [[0, 33], [1, 27]], wide: [[0, 14.1], [1, 11.1]] },
    { id: 'margin', n: 66, from: -0.98, to: 1.0, ahead: 0.91, long: [[0, 28], [1, 23]], wide: [[0, 12.6], [1, 9.6]] },
    { id: 'margin', n: 79, from: -0.98, to: 1.0, ahead: 1.0, long: [[0, 23], [1, 19]], wide: [[0, 11.1], [1, 8.5]] },
    { id: 'margin', n: 24, from: 1.0, to: 1.88, ahead: 0.10, long: [[0, 27], [1, 19]], wide: [[0, 11.1], [1, 7.4]] },
    { id: 'under-greater', under: true, n: 38, from: -0.94, to: 1.0, ahead: 0.0, long: [[0, 92], [1, 84]], wide: [[0, 26.6], [1, 21.5]], cover: 0.42 },
    { id: 'under-primary', under: true, n: 10, from: 1.02, to: 1.94, ahead: 0, long: [[0, 88], [0.5, 108], [1, 92]], wide: [[0, 26], [1, 20]], cover: 0.35 },
    { id: 'under-median', under: true, n: 38, from: -0.95, to: 1.0, ahead: 0.17, long: [[0, 64], [1, 56]], wide: [[0, 24.4], [1, 19.2]] },
    { id: 'under-lesser', under: true, n: 41, from: -0.96, to: 1.0, ahead: 0.34, long: [[0, 52], [1, 42]], wide: [[0, 20.7], [1, 16.3]] },
    { id: 'under-lesser', under: true, n: 45, from: -0.96, to: 1.0, ahead: 0.52, long: [[0, 44], [1, 35]], wide: [[0, 18.5], [1, 14.1]] },
    { id: 'under-lesser', under: true, n: 50, from: -0.97, to: 1.0, ahead: 0.70, long: [[0, 36], [1, 29]], wide: [[0, 15.5], [1, 11.8]] },
    { id: 'under-lesser', under: true, n: 58, from: -0.97, to: 1.0, ahead: 0.85, long: [[0, 29], [1, 24]], wide: [[0, 13.3], [1, 10.4]] },
    { id: 'under-hand', under: true, n: 12, from: 1.0, to: 1.8, ahead: 0.04, long: [[0, 46], [1, 34]], wide: [[0, 24], [1, 17]] },
    { id: 'under-margin', under: true, n: 74, from: -0.98, to: 1.0, ahead: 0.96, long: [[0, 24], [1, 20]], wide: [[0, 11.1], [1, 8.9]] },
  ],
  scapulars: [{ id: 'scapular', n: 16, at: 24, from: 122, to: -95, long: [[0, 56], [1, 122]], wide: [[0, 28], [1, 38]], out: 20, rise: 11 }, { id: 'scapular', n: 16, at: 34, from: 124, to: -90, long: [[0, 54], [1, 118]], wide: [[0, 27], [1, 37]], out: 17, rise: 11 }, { id: 'scapular', n: 16, at: 44, from: 126, to: -85, long: [[0, 50], [1, 112]], wide: [[0, 26], [1, 36]], out: 14, rise: 10 }, { id: 'scapular', n: 16, at: 54, from: 126, to: -80, long: [[0, 48], [1, 104]], wide: [[0, 25], [1, 35]], out: 10, rise: 8 }, { id: 'scapular', n: 15, at: 65, from: 124, to: -70, long: [[0, 46], [1, 94]], wide: [[0, 25], [1, 33]], out: 6, rise: 5 }, { id: 'axillary', n: 12, at: 2, from: 104, to: -24, long: [[0, 80], [1, 92]], wide: [[0, 26], [1, 27]], out: 32, rise: -10 }, { id: 'axillary', n: 11, at: -12, from: 98, to: -24, long: [[0, 64], [1, 78]], wide: [[0, 22], [1, 24]], out: 24, rise: -10 }],
  alula: { long: [118, 98, 78], wide: [25, 23, 20] },
  tailCoverts: [
    { id: 'rump', n: 11, z: -292, from: 30, to: 150, across: 26, long: 92, wide: 26, open: 26 }, { id: 'rump', n: 12, z: -272, from: 24, to: 156, across: 33, long: 88, wide: 27, open: 20 }, { id: 'rump', n: 13, z: -248, from: 20, to: 160, across: 41, long: 82, wide: 28, open: 13 }, { id: 'rump', n: 14, z: -222, from: 15, to: 165, across: 49, long: 76, wide: 28, open: 6 },
    { id: 'vent', n: 11, z: -292, from: 320, to: 220, across: 25, long: 100, wide: 26, open: 26 }, { id: 'vent', n: 12, z: -272, from: 327, to: 213, across: 32, long: 96, wide: 27, open: 20 }, { id: 'vent', n: 13, z: -248, from: 333, to: 207, across: 40, long: 90, wide: 28, open: 13 }, { id: 'vent', n: 14, z: -222, from: 339, to: 201, across: 49, long: 82, wide: 28, open: 6 },
  ],
  foot: { shank: 7, hook: 9, toes: [[-5, 4, -12, 74, 4.4, 9, 2], [2, 5, 3, 100, 4.8, 10, 3.2], [7, 1, 18, 104, 4.4, 9, 4], [-8, -3, -38, 46, 4.0, 7, 1.3]], skin: [[0.052, 0.048, 0.050], [0.075, 0.066, 0.062], [0.040, 0.036, 0.034]] },
  thigh: { rows: 6, from: 0.10, to: 0.98, wide: 22, long: 34, round: [[0, 33], [0.4, 25], [0.8, 12], [1.05, 8]] },
  // shafts: how pale they are; edges: how dark the small feathers get towards their rims; rims: how pale the quills
  look: { through: [0.150, 0.110, 0.070], shafts: 0.75, tips: [0.024, 0.021, 0.019], inside: [0.040, 0.036, 0.033], inner: [0.10, 0.45], below: [0.125, 0.117, 0.109], own: 1, edges: 0.75, rims: 0.6, iris: [[0.42, 0.40, 0.33], [0.36, 0.33, 0.27]] },
  // ---- how it moves. glides: it sails by itself and beats its wings only now and then: how many beats, so many seconds apart. sail: how the wings are held then: raised from the shoulder, the hand bent down against the arm (degrees), arm and hand a little shut, how far the air bends the tips up
  beat: 2.9, speed: 14, stroke: [44, -27], half: 0.42, glides: { beats: [2, 4], every: 7.2 }, sail: { flap: 7, lift: -10, arm: 0.03, hand: 0.05, load: 0.40 },
  perch: { pitch: 42, at: [0, 230, -40], head: [0, 420, 60], feet: 42, lean: 14 }, flight: { pitch: 3, level: 0.2, rides: true /* the head goes with the trunk */ },
  grip: 40, stride: 160,
};
