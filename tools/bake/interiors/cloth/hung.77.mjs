// What hangs at the windows of house 77 (lombard/hangings.js shows it, hang.mjs works it out and explains the words). Frame of a window: n points into the room, x = [n.z, -n.x] of the plan, y from the floor of the flat.
export const WINDOWS = {
  0: { at: [980, 220], n: [0, 1], w: 0.95, sill: 0.75, head: 2.40, open: 1 },
  17: { at: [7070, 12780], n: [0, -1], w: 0.81, sill: 0.76, head: 2.21 },
  18: { at: [6160, 12780], n: [0, -1], w: 0.81, sill: 0.76, head: 2.21, open: 1 },
  19: { at: [4887, 12780], n: [0, -1], w: 0.55, sill: 1.02, head: 2.14 },
  20: { at: [4237, 12780], n: [0, -1], w: 0.55, sill: 1.02, head: 2.14 },
  9: { at: [2725, -540], n: [0, 1], w: 0.95, sill: 0.75, head: 2.40 },
  10: { at: [4255, -540], n: [0, 1], w: 0.95, sill: 0.75, head: 2.40 },
  6: { at: [2180, -340], n: [1, 0], w: 0.40, sill: 0.75, head: 2.40 },
  12: { at: [4800, -340], n: [-1, 0], w: 0.40, sill: 0.75, head: 2.40 },
  4: { at: [6560, 220], n: [0, 1], w: 0.95, sill: 0.75, head: 2.40 },
};
// Front window: the wind of the bay comes in, a little from the side. Kitchen: most of it goes out again there. Behind panes that are shut the air of the room stirs, no more.
// breaths: when, how long, how strong, from which side
const FRONT = { flow: 1.05, least: 0.38, beside: 0.44, rough: 0.19, aslant: 0.06, still: 0.05, seed: 5, breaths: [[1.6, 3.4, 0.50, 0.6], [4.0, 5.9, 0.90, 0.3], [8.9, 3.0, 0.45, -0.8], [10.9, 4.2, 0.70, 0.2], [14.5, 4.8, 0.85, -0.7], [16.1, 4.7, 0.80, 0.7], [20.2, 2.6, 0.40, -0.2], [21.8, 4.6, 0.78, -0.6]] }, BACK = { flow: -0.34, swell: 0.55, still: 0.045, seed: 9 }, QUIET = { still: 0.055 };
// from, to: where along the rod it is gathered; rod: its height, its distance from the wall; file: which of the packed files it goes into (pack.hung.mjs). Everything else: hang() in hang.mjs
const long = { stuff: 'voile', h: 1.83 }, heavy = { stuff: 'drape', look: 'linen', h: 2.415, rod: { y: 2.47, z: 0.150, r: 0.011 }, tape: 0.05, pleat: 0.085, folds: 0.21, cell: [0.0115, 0.019], hem: 0.06, side: 0.02, skin: 0.004, lead: 0, firm: 3, shapes: 8, calm: 1, air: { still: 0.07 } };
// for a net the lens passes at arm's length and that is gathered twice, at the rod and under its ribbon: more shapes and finer ones (pack.hung.mjs), or its narrow folds go through each other once it is packed
const close = { shapes: 40, fine: [0.0100, 0.0170], coarse2: [0.0175, 0.035] };
export const HUNG = {
  // the open front window: the lens of the film comes in between them, 25 cm of air on either side; tied back with a ribbon at the jambs, so that one sees into the room below the tie
  tiedA: { ...long, no: 0, win: WINDOWS[0], w: 1.06, h: 1.84, rod: { y: 2.47, z: 0.10 }, from: -0.755, to: -0.225, cell: [0.0066, 0.0115], skin: 0.0019, tie: { x: -0.600, y: 1.22, r: 0.037, hook: [-0.668, 1.255] }, settle: 16, seed: 11, air: FRONT, ...close },
  tiedB: { ...long, no: 0, win: WINDOWS[0], w: 1.10, h: 1.84, rod: { y: 2.47, z: 0.10 }, from: 0.180, to: 0.735, cell: [0.0066, 0.0115], skin: 0.0019, tie: { x: 0.600, y: 1.25, r: 0.038, hook: [0.668, 1.285] }, settle: 16, seed: 12, air: FRONT, ...close, file: 1 },
  // kitchen: pushed aside from the open window by which the lens leaves, and a short one over the sink; both end above the worktop, which stands higher than the sill
  sinkA: { no: 18, file: 1, win: WINDOWS[18], stuff: 'voile', w: 1.20, h: 1.30, rod: { y: 2.28, z: 0.10 }, from: 0.308, to: 0.748, seed: 13, air: BACK },
  sinkB: { no: 17, file: 1, win: WINDOWS[17], stuff: 'voile', w: 1.62, h: 1.065, rod: { y: 2.28, z: 0.085 }, from: -0.50, to: 0.40, seed: 14, folds: 0.13, shapes: 14, air: { still: 0.06, seed: 21 } },
  // half curtains of batiste on a thin rod across the two small windows at the table: one drawn, one pushed half aside
  cafeA: { no: 19, file: 1, win: WINDOWS[19], stuff: 'cotton', look: 'batiste', w: 0.98, h: 0.60, rod: { y: 1.625, z: 0.075, r: 0.005 }, from: -0.31, to: 0.30, seed: 15, below: 0.016, tape: 0.026, pleat: 0.045, folds: 0.10, shapes: 10, air: { ...QUIET, seed: 31 } },
  cafeB: { no: 20, file: 1, win: WINDOWS[20], stuff: 'cotton', look: 'batiste', w: 0.98, h: 0.60, rod: { y: 1.625, z: 0.075, r: 0.005 }, from: -0.31, to: 0.02, seed: 16, below: 0.016, tape: 0.026, pleat: 0.045, folds: 0.12, shapes: 10, air: { ...QUIET, seed: 32 } },
  // the bay of the living room, windows shut: nets drawn, and heavy linen on a second rod before them
  bayA: { ...long, no: 9, file: 2, win: WINDOWS[9], w: 1.95, cell: [0.0112, 0.018], rod: { y: 2.43, z: 0.060, r: 0.006 }, h: 1.79, from: -0.50, to: 0.53, seed: 17, folds: 0.12, shapes: 14, air: { ...QUIET, seed: 33 } },
  bayB: { ...long, no: 10, file: 2, win: WINDOWS[10], w: 2.02, cell: [0.0112, 0.018], rod: { y: 2.43, z: 0.060, r: 0.006 }, h: 1.79, from: -0.53, to: 0.50, seed: 18, folds: 0.12, shapes: 14, air: { ...QUIET, seed: 34 } },
  sideA: { ...long, no: 6, file: 2, win: WINDOWS[6], w: 0.60, rod: { y: 2.43, z: 0.060, r: 0.006 }, h: 1.79, from: -0.31, to: -0.04, seed: 19, folds: 0.12, shapes: 8, air: { ...QUIET, seed: 35 } },
  sideB: { ...long, no: 12, file: 2, win: WINDOWS[12], w: 0.60, rod: { y: 2.43, z: 0.060, r: 0.006 }, h: 1.79, from: 0.04, to: 0.31, seed: 20, folds: 0.12, shapes: 8, air: { ...QUIET, seed: 36 } },
  drapeA: { ...heavy, no: 9, file: 2, win: WINDOWS[9], w: 1.25, from: 0.435, to: 0.745, seed: 21, lead2: 44 },
  drapeB: { ...heavy, no: 10, file: 2, win: WINDOWS[10], w: 1.20, from: -0.745, to: -0.445, seed: 22, lead2: 32 /* so long until its dense folds have found their place */ },
  drapeC: { ...heavy, no: 9, file: 2, win: WINDOWS[9], w: 0.95, from: -0.515, to: -0.315, seed: 23 },
  drapeD: { ...heavy, no: 10, file: 2, win: WINDOWS[10], w: 0.98, from: 0.305, to: 0.515, seed: 24 },
};
