// Paint that the lidar cannot tell apart (small, black or on brick), read off an overhead photograph and moved onto the lidar's frame.
// Everything larger comes from tools/bake/paint.mjs.
const HYDE = [0.1634, 0.9866], LOMBARD = [0.9866, -0.1634];
export const LEGENDS = [ // words on the road: centre, direction to be read in, width, height, what. ghost: blacked out. brick: on the crooked block itself
  { t: 'LOOK', p: [1.48, -49.86], d: [-0.155, -0.988], w: 1.05, h: 0.27, kind: 'sign' }, { t: 'LOOK', p: [-0.17, -60.29], d: [0.155, 0.988], w: 1.05, h: 0.27, kind: 'sign' },
  { t: 'STOP', p: [138.62, -66.08], d: [-0.1634, -0.9866], w: 1.95, h: 0.95, kind: 'ghost' }, { t: 'STOP', p: [122.92, -74.76], d: [0.52, -0.854], w: 2.3, h: 2.2, kind: 'brick' },
  // read in the lidar picture itself: southbound on Hyde before Lombard, and inside the crossings for traffic heading for the crooked block
  { t: 'NO', p: [-16.13, -94.05], d: HYDE, w: 1.25, h: 2.5 }, { t: 'LEFT', p: [-13.5, -82.9], d: HYDE, w: 2.15, h: 2.45 }, { t: 'TURN', p: [-11.48, -72.1], d: HYDE, w: 2.2, h: 2.4 },
  { t: 'KEEP', p: [-11.0, -53.55], d: LOMBARD, w: 2.35, h: 2.5 }, { t: 'CLEAR', p: [-3.22, -54.75], d: LOMBARD, w: 2.85, h: 2.5 }, { t: 'KEEP', p: [-153.9, -26.8], d: LOMBARD, w: 2.35, h: 2.4, wear: 215 }, { t: 'CLEAR', p: [-149.4, -28.0], d: LOMBARD, w: 2.85, h: 2.4, wear: 205 },
];
// Yellow guide dashes through Leavenworth and the turning guide from the crooked block's exit.
export const DASHES = [[136.18, -85.91], [136.0, -84.89], [135.96, -83.09], [135.91, -81.17], [135.91, -79.22], [135.82, -77.5], [135.82, -75.71], [135.76, -73.93]], TURN = [[136.69, -85.55], [137.2, -84.35], [138.3, -82.7], [139.5, -81.25], [140.9, -79.95], [142.15, -79.05], [143.3, -78.45]];
// Tyre marks: [x, z, radius, from, to (turns, 0 = east, clockwise on the map), width, strength]
export const SKIDS = [[137.0, -83.26, 3.40, 0, 1, 0.17, 0.85], [136.9, -83.33, 2.96, 0.05, 0.93, 0.15, 0.6], [136.84, -83.13, 2.09, 0.15, 0.88, 0.14, 0.5], [136.21, -82.52, 5.46, 0.42, 0.82, 0.18, 0.55], [136.33, -82.22, 5.15, 0.45, 0.78, 0.15, 0.45], [137.81, -82.84, 3.98, 0.55, 1.1, 0.15, 0.4], [140.59, -78.81, 7.65, 0.02, 0.17, 0.2, 0.5]];
// Where asphalt gives way to brick, with a strip of concrete on the asphalt side.
export const THRESHOLDS = [{ a: [2.15, -60.93], b: [4.24, -50.76], w: 0.33 }, { a: [126.41, -85.16], b: [127.71, -76.34], w: 0.26 }];
// Small yellow and white marks for the cable car crew: centre, half length along Hyde, half width, colour
export const CREW = [[[-5.16, -51.78], 0.125, 0.45, 1], [[-5.33, -51.32], 0.05, 0.16, 0], [[-4.87, -51.41], 0.05, 0.16, 0], [[-6.65, -42.5], 0.13, 0.45, 1]];
// Kerbs painted red on both sides of the Montclair Terrace mouth.
export const REDS = [[[42.6, -74], [49.7, -78]], [[52.7, -72.8], [56.5, -77.9]]];
