// The kinds of birds, as measured. Millimetres and degrees, for a bird of size 1 that lies in the air with its body level: x to its left, y up, z ahead, the middle of the trunk at 0.
// rig.js turns these numbers into joints, shape.js into a body with feathers. Angles inside the wing: 0 points straight out, 90 straight back, below 0 ahead.
import { ring } from './kinds/ring.js';
import { PELICAN } from './kinds/pelican.js';
import { GULL } from './kinds/gull.js';
import { PIGEON } from './kinds/pigeon.js';

export const PARROT = {
  id: 'parrot', about: 'red-masked parakeet, Psittacara erythrogenys', long: 330, span: 550, kilo: 0.19, near: true /* eye.js and horn.js know it down to its pores */,
  // ---- joints. head: its joint on the resting bird and how far it is bent down there; the rest of it seen from that joint in the head's own directions
  neck: [0, 8, 46], shoulder: [18, 12, 36], hip: [14, -4, -19], tail: [0, 3, -62], trunk: { back: 34, breast: 42 },
  head: { at: [0, 9, 82], pitch: -30, eye: [14.2, 12, 19.2] /* middle of the iris */, gaze: [27, 2] /* how far the eyes look ahead of straight sideways, and up */, jaw: [0, -4, 14], tip: [0, -22.4, 19] },
  arm: [37, 45, 41], leg: [32, 42, 17],
  // the wing spread for gliding and shut against the body: upper arm, forearm, hand; how the wing is turned about the length of the body and about its own; the way its quills point, from the innermost to the outermost
  open: { arm: [24, -15, 11], roll: 6, lean: 3, fan: [98, 91, 78, 50, 20] },
  shut: { arm: [97, -54, 82], roll: -90, lean: 0, fan: [117, 112, 105, 104, 104] },
  // Shut, the wing is bent round the body like a sheet of paper, tight behind and wide before. from, to: where along the body the change happens; before and after it: how far the sheet stands from the middle of the bird, how tightly it is bent, how high it passes over the back; hang: how far above its widest place the shoulder hangs; under: how far the plumage below gives way; front: from, to, how deep: there the front edge dives under the feathers of the breast
  wrap: { from: -108, to: -12, side: [15, 37], round: [25, 37], top: [12.5, 35.5], hang: 6, under: 3.4, front: [14, 42, 8] },
  tilt: 4.2 /* every quill lies turned about its shaft like a slat, so that the inner one covers the next */, curve: 9 /* and is bent down by this much; less than half of it when the wing is shut */,
  // ---- quills: primaries from the wrist outwards, secondaries from the wrist inwards, tertials from the elbow inwards, tail feathers from the middle outwards
  primaries: { long: [88, 92, 98, 106, 115, 124, 132, 138, 139, 130], wide: [18, 18, 17.5, 17, 16.5, 16, 15.5, 15, 14, 12.5] },
  secondaries: { long: [87, 85, 83, 82, 81, 80, 80, 78, 74, 70], wide: [18, 18.5, 19, 19, 19.5, 20, 20, 20, 19.5, 19] },
  tertials: { long: [64, 56, 46], wide: [18, 17, 15] },
  tailFeathers: { long: [160, 150, 136, 120, 104, 90], wide: [16, 15.5, 15, 14, 13.5, 13], shut: 0.9, open: 7.4 /* degrees between neighbours: opened further they lie apart like the petals of a daisy */, roof: 5 /* shut, each lies turned by so many degrees more than its inner neighbour, like the sides of a roof */ },
  // ---- the body as a row of slices from the tail to the beak: [z, y of its middle, how far the slice is bent down, half its width, above the middle, below it, how square it is]
  slices: [[-84, 3, 0, 8, 4, 5, 2.1], [-74, 3, 0, 13, 8, 9, 2.1], [-62, 2, 0, 19, 14, 17, 2.1], [-46, 1, 0, 26.5, 22, 30, 2.15], [-28, 0, 0, 32, 29, 41, 2.2], [-8, -1, 0, 34, 33, 46, 2.2], [14, 0, 0, 34, 34, 44, 2.2], [33, 2, 0, 32.5, 33, 38.5, 2.2], [48, 4, -1, 30.5, 31.5, 34, 2.15], [61, 6, -4, 28, 29.5, 31, 2.1], [73, 7.5, -10, 25, 27, 29, 2.1], [84, 8, -20, 22, 23.5, 27.5, 2.15], [94, 6, -34, 19.6, 20.5, 25, 2.2], [102.5, 1, -50, 17.2, 17.8, 19, 2.25], [107, -6, -70, 13.6, 14.4, 16, 2.2], [106.5, -11.5, -86, 9.5, 11, 14.5, 2.1]],
  // The numbers above are a bird at ease. In the air its feathers lie close: how wide and how deep the body then is, as shares, and the height it shrinks towards.
  sleek: [0.90, 0.78, 8],
  // ---- its plumage. coat: by the distance from the beak in millimetres along the middle line: how long the feathers are and how wide for their length; row, side: how far apart they stand, as shares of their length; lap: how high a tip rests on the next rows, by the distance from the beak; bare: below 1 is naked skin round the eye (ahead, up from the middle of the iris)
  paint: 'parrot',
  coat: { from: 14 /* the end of the trunk lies under the coverts of the tail */, long: [[0, 2.3], [5, 3.2], [12, 4.7], [20, 6.0], [30, 7.6], [42, 9.9], [56, 13], [75, 16.5], [110, 18], [135, 17], [155, 18], [175, 20]], wide: [[0, 0.46], [12, 0.52], [24, 0.58], [40, 0.63], [80, 0.68], [200, 0.66]], lash: 0.52, brow: 120 /* how long those round the eye are, as a share */, row: 0.225, side: 0.25, dense: 0.80 /* how much closer they stand on the head */, jitter: 9, wild: 1.8 /* how much more unequal those of the head lie than the rest */, lap: [[0, 0.024], [50, 0.013], [90, 0.017], [130, 0.024]], roll: 3, face: 24, down: 78, bare: ring([6.8, 5.1, 4.45, 4.45, 5.0, 6.7, 5.5, 5.15, 5.3, 6.5, 7.3], [0, 45, 80, 110, 138, 163, 192, 225, 270, 305, 332]) },
  // Rows of coverts on the wing: how many, from where to where along the arm (0 elbow, 1 wrist, 2 end of the hand), how far ahead of the bones (1 the front edge), how long and wide from the first to the last. under: they lie below the wing. How high they stand and how they bend follows from the thickness of the wing (shape.js, THICK).
  coverts: [
    { id: 'greater', n: 11, from: 0.0, to: 1.0, ahead: 0.04, long: [[0, 30], [0.6, 33], [1, 31]], wide: [[0, 16], [1, 14]], cover: 0.42 },
    { id: 'primary', n: 9, from: 1.02, to: 1.94, ahead: 0.0, long: [[0, 38], [0.5, 45], [1, 36]], wide: [[0, 11], [1, 8.5]], cover: 0.35 },
    { id: 'median', n: 10, from: 0.0, to: 1.0, ahead: 0.24, long: [[0, 22], [1, 20]], wide: [[0, 16], [1, 13]] },
    { id: 'hand', n: 8, from: 1.02, to: 1.86, ahead: 0.02, long: [[0, 20], [1, 17]], wide: [[0, 11], [1, 8]] },
    { id: 'lesser', n: 11, from: 0.0, to: 1.0, ahead: 0.42, long: [[0, 17], [1, 14]], wide: [[0, 13.5], [1, 11]] },
    { id: 'lesser', n: 12, from: 0.0, to: 1.0, ahead: 0.58, long: [[0, 14.5], [1, 12]], wide: [[0, 12], [1, 9.5]] },
    { id: 'lesser', n: 13, from: 0.0, to: 1.0, ahead: 0.72, long: [[0, 12.5], [1, 10]], wide: [[0, 10.5], [1, 8]] },
    { id: 'lesser', n: 9, from: 1.0, to: 1.70, ahead: 0.05, long: [[0, 13], [1, 10.5]], wide: [[0, 9.5], [1, 7]] },
    { id: 'margin', n: 15, from: 0.0, to: 1.0, ahead: 0.84, long: [[0, 10.5], [1, 8.5]], wide: [[0, 9], [1, 7]] },
    { id: 'margin', n: 18, from: 0.0, to: 1.0, ahead: 0.94, long: [[0, 9], [1, 7.5]], wide: [[0, 7.5], [1, 6]] },
    { id: 'margin', n: 24, from: 0.0, to: 1.0, ahead: 1.0, long: [[0, 7.5], [1, 6.5]], wide: [[0, 6.5], [1, 5.5]] },
    { id: 'margin', n: 14, from: 1.0, to: 1.88, ahead: 0.10, long: [[0, 8.5], [1, 6.5]], wide: [[0, 6.5], [1, 4.5]] },
    { id: 'under-greater', under: true, n: 10, from: 0.0, to: 1.0, ahead: 0.0, long: [[0, 25], [1, 26]], wide: [[0, 15], [1, 13]], cover: 0.42 },
    { id: 'under-primary', under: true, n: 9, from: 1.02, to: 1.94, ahead: 0, long: [[0, 30], [0.5, 35], [1, 28]], wide: [[0, 11], [1, 8.5]], cover: 0.35 },
    { id: 'under-median', under: true, n: 10, from: 0.0, to: 1.0, ahead: 0.20, long: [[0, 18], [1, 17]], wide: [[0, 14], [1, 11.5]] },
    { id: 'under-lesser', under: true, n: 11, from: 0.0, to: 1.0, ahead: 0.40, long: [[0, 15], [1, 12]], wide: [[0, 12], [1, 9.5]] },
    { id: 'under-lesser', under: true, n: 12, from: 0.0, to: 1.0, ahead: 0.58, long: [[0, 13], [1, 10]], wide: [[0, 10.5], [1, 8.5]] },
    { id: 'under-lesser', under: true, n: 14, from: 0.0, to: 1.0, ahead: 0.76, long: [[0, 11], [1, 9]], wide: [[0, 9], [1, 7]] },
    { id: 'under-hand', under: true, n: 9, from: 1.0, to: 1.8, ahead: 0.04, long: [[0, 14], [1, 11]], wide: [[0, 9.5], [1, 7]] },
    { id: 'under-margin', under: true, n: 22, from: 0.0, to: 1.0, ahead: 0.96, long: [[0, 8], [1, 7]], wide: [[0, 7], [1, 5.5]] },
  ],
  // Feathers that grow beside the wing on the body and cover its root: rows from front to back at so many degrees up the side (0 the middle of the side, 90 the back). rise: how far they are lifted when the wing is shut under them.
  scapulars: [{ id: 'scapular', n: 11, at: 42, from: 40, to: -12, long: [[0, 16], [1, 26]], wide: [[0, 11.5], [1, 14]], out: 19, rise: 3.7 }, { id: 'scapular', n: 11, at: 51, from: 39, to: -11, long: [[0, 15.5], [1, 25]], wide: [[0, 11], [1, 13.5]], out: 15, rise: 3.2 }, { id: 'scapular', n: 11, at: 60, from: 38, to: -9, long: [[0, 15], [1, 23]], wide: [[0, 10.5], [1, 13]], out: 10, rise: 2.5 }, { id: 'scapular', n: 11, at: 70, from: 37, to: -8, long: [[0, 14.5], [1, 21]], wide: [[0, 10], [1, 12.5]], out: 6, rise: 1.6 }, { id: 'axillary', n: 6, at: -14, from: 26, to: -4, long: [[0, 22], [1, 25]], wide: [[0, 13], [1, 14]], out: 24, rise: -3.4 }],
  alula: { long: [37, 31, 24], wide: [8.5, 8, 7] },
  // Coverts round the root of the tail, in rows from the last to the first: they grow at so many degrees round the body (90 the back, 270 the vent) at a height z of the body and lie down on the tail; across: how far apart their tips lie to each side of the middle, open: by how many degrees they turn when the tail spreads
  tailCoverts: [
    { id: 'rump', n: 9, z: -80, from: 30, to: 150, across: 7.5, long: 45, wide: 10.5, open: 28 }, { id: 'rump', n: 10, z: -72, from: 24, to: 156, across: 10, long: 41, wide: 11, open: 22 }, { id: 'rump', n: 11, z: -64, from: 20, to: 160, across: 13, long: 36, wide: 11.5, open: 14 }, { id: 'rump', n: 12, z: -56, from: 15, to: 165, across: 16, long: 31, wide: 11.5, open: 6 },
    { id: 'vent', n: 9, z: -80, from: 320, to: 220, across: 7.5, long: 52, wide: 11, open: 30 }, { id: 'vent', n: 10, z: -72, from: 327, to: 213, across: 10, long: 47, wide: 11.5, open: 24 }, { id: 'vent', n: 11, z: -64, from: 333, to: 207, across: 13, long: 41, wide: 12, open: 16 }, { id: 'vent', n: 12, z: -56, from: 339, to: 201, across: 16, long: 35, wide: 12, open: 8 },
  ],
  // Shank: half its thickness. Toes from the inner front one round to the inner back one: across and ahead of the middle of the foot, the way it points (0 ahead, 180 back, above 0 outwards), length, half its thickness, length of the claw, joints
  foot: { shank: 2.2, toes: [[-2.0, 0.9, -13, 14, 2.15, 7.5, 2], [1.8, 1.2, 9, 21, 2.3, 8.5, 3.2], [2.2, -1.2, 167, 18.5, 2.2, 8, 3], [-1.7, -0.9, 203, 9.5, 2.1, 6.5, 1.3]] },
  thigh: { rows: 7, from: 0.10, to: 1.02, wide: 8.5, long: 12, round: [[0, 9.5], [0.4, 8.5], [0.8, 5], [1.05, 3.2]] },
  // ---- how it moves
  // ---- what the shaders know about its colours besides those of the single feathers (look.js, K): light through a quill; tips and inner vanes of the quills, and how far the inner ones go towards that; a tint on the outer vanes and on the inner ones of the tail; a quill from below, and how much its own colour counts for the light through it; the iris outside and inside
  look: { bloom: 0.55 /* how pale the barbs of red feathers end */, through: [0.092, 0.200, 0.033], tips: [0.022, 0.034, 0.018], inside: [0.034, 0.046, 0.022], inner: [0.30, 0.88], outer: [0.80, 1.0, 1.35], tail: [1.35, 1.10, 0.8], below: [0.30, 0.25, 0.055], own: 0.4, iris: [[0.285, 0.070, 0.013], [0.070, 0.065, 0.040]] },
  beat: 8.6 /* wing beats a second */, speed: 13.5, stroke: [50, -34] /* degrees, wing up and down at full power */, half: 0.5 /* how far the wing shuts on the way up */,
  perch: { pitch: 42, at: [0, 50.5, -18.6], head: [0, 113, 31], feet: 11.5, lean: 26 }, flight: { pitch: 7, head: [0, 22, 85] },
  grip: 9, // half the thickness of the branch its toes are made for
  stride: 46,
};
export const KINDS = [PARROT, PELICAN, GULL, PIGEON];
export const kindOf = k => typeof k === 'string' ? KINDS.findIndex(d => d.id === k) : k ?? 0;
