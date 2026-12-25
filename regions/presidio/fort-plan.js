import { shade as tone } from '../../src/world/assets/landmarks/mesh.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { plain, win, STY } from '../../src/world/assets/landmarks/styles.js';

// Fort Point: its axes, corners, heights and the places of its openings. Measured in the laser scan of 2023 (outline, heights, roof, court), counted in the photographs of the Historic American Buildings Survey CA-1239 (openings, casemates, ironwork), read from the drawings of 1973 and 1998 (depths inside the walls).
// Own axes: the middle of the land front's outer face is 0, 0; x runs along it to the east-north-east, z out of the fort to the south-south-east. Heights are metres above the sea.
export const f = frame(-5066.533, -950.638, 0.59865);

// Corners of the scarp, left to right as seen from outside: land front's east end, east bastion (1 to 6), flank and north-west front (7 to 9), west bastion (9 to 14), west front, south flank.
export const P = [[35.126, 0], [45.84, -18.556], [56.495, -18.556], [59.326, -21.387], [59.326, -29.386], [56.512, -32.2], [45.852, -32.2], [39.248, -43.637], [35.812, -45.621], [-6.422, -45.621], [-11.75, -54.851], [-15.618, -55.887], [-22.557, -51.88], [-23.598, -47.996], [-18.253, -38.738], [-37.872, -4.756], [-35.126, 0]];
export const HOLLOW = [1, 6, 9, 14]; // corners that look inwards: no granite there
export const side = k => [P[k], P[(k + 1) % P.length]], long = k => { const [a, b] = side(k); return Math.hypot(b[0] - a[0], b[1] - a[1]); };

// ---- heights ----
export const FLOOR = [5.05, 9.17, 13.3], ROOF = 18.6;       // the three tiers of casemates, the terreplein on top of them
export const FOOT = 0.9, CORDON = 17.8;                      // the walls go down below the lowest ground, the granite cordon starts here
export const COURT = z => 4.85 + (z + 14.1) / 22.4 * 0.3;    // pavement of the court: 4.85 at the galleries, 4.55 in the north

// ---- embrasures: 30 in each tier, 19 feet (5.791 m) apart, 1.30 m from the hollow corners ----
export const PITCH = 5.791;
const L = Array.from({ length: 17 }, (_, k) => long(k)), run = (a, n, s = PITCH) => Array.from({ length: n }, (_, i) => a + i * s);
export const EMBRASURES = { 0: run(L[0] - 12.88, 3), 1: [1.3, 7.09], 3: [L[3] / 2], 5: [L[5] - 7.09, L[5] - 1.3], 6: [1.3, 7.09], 7: [L[7] / 2], 8: run(L[8] - 1.3 - 6 * PITCH, 7), 9: [1.3, 7.09], 11: [L[11] / 2], 13: [L[13] - 7.09, L[13] - 1.3], 14: run(1.3, 7) };
export const PLATE = [[5.76, 1.27], [10, 1.28], [14.15, 1.3]]; // foot and height of the iron frames in each tier; all are 1.49 wide, their openings 1.02 by 0.80
// State of the frames (HABS 14, 15, 52 to 58, photographs of 2012 to 2022): d dark iron, m plates gone, mortar shows, l renewed in light concrete, b hole bricked up. Three letters for each embrasure, from the lowest tier up.
export const STATE = { 0: ['mdd', 'mmd', 'dmd'], 1: ['ldm', 'mmd'], 3: ['ldd'], 5: ['ddd', 'ldd'], 6: ['ldd', 'ddd'], 7: ['ddd'], 8: ['ddd', 'ddd', 'ddd', 'dmd', 'ddd', 'ddd', 'ddd'], 9: ['ddd', 'dld'], 11: ['ddd'], 13: ['lmd', 'lmd'], 14: ['ldd', 'lmd', 'ddm', 'lmd', 'ddd', 'dmd', 'ddd'] };

// ---- land front (the gorge) ----
export const SLOTS = [-33.13, -29.75, -26.98, -23.77, -20.72, -17.62, -14.57, -11.53, -8.37, -5.21, -2.16, 0.94, 4.1, 7.26, 10.36, 13.46, 16.48, 19.56, 22.59, 25.73, 28.74, 31.85, 33.29]; // 23 windows in the second and as many in the third tier
export const LOOPS = [-33, 13.46, 16.45, 19.55, 22.49, 25.48, 28.64, 31.3, 32.9], VENTS = [-25.4, -19.2, -13.1, -6.8, -0.2], CLOSED = [-23.8, -20.6, -17.6, -14.5, -11.5, -8.3, -5.2, -2.2, 0.5, 4]; // first tier: loopholes, small slits, windows walled up in the 1970s
export const LAMP = [3.9, 6.1, 4.4];                           // floodlight on the ground before the wall
export const GATE = 8.86;                                     // middle of the sally port
export const POTS = [[29.85, 'pi'], [24.5, 'pp'], [18.95, 'ppp'], [13.6, 'ppp'], [7.95, 'iii'], [-3, 'ppi'], [-8.4, 'ppp'], [-13.8, 'ipp'], [-19.3, 'pp'], [-24.8, 'ppp'], [-28.6, 'pp']], PIPES = [29.05, 24.48, 19, 13.5, 2.6, -2.95, -8.5, -14, -19.5]; // chimneys on the parapet: groups of clay pots (p) and iron pipes (i); single pipes at its inner edge

// Parapet, stretch by stretch: face, from and to (metres from its left corner), height of the outer edge (0.15 m behind the scarp) and of the crest, depth of the crest. Its top is one slope from edge to crest.
export const RUNS = [[0, 0, 5.3, 21.01, 21.62, 2.25], [0, 5.3, 10.3, 21.01, 21.32, 2], [0, 10.3, 15.9, 20.73, 21.07, 2], [0, 15.9, 0, 20.39, 20.73, 2], [1, 0, 0, 20.05, 20.43, 4], [2, 0, 0, 20.05, 20.42, 3.5], [3, 0, 0, 20.06, 20.37, 2.4], [4, 0, 0, 20.05, 20.42, 3.5], [5, 0, 0, 20.05, 20.43, 4], [6, 0, 0, 20.07, 20.42, 2], [7, 0, 0, 20.07, 20.42, 2], [8, 0, 0, 20.07, 20.42, 2], [9, 0, 0, 20.05, 20.43, 4], [10, 0, 0, 20.05, 20.42, 3.5], [11, 0, 0, 20.06, 20.37, 2.4], [12, 0, 0, 20.05, 20.42, 3.5], [13, 0, 0, 20.05, 20.43, 4],
  [14, 0, 5.85, 20.05, 20.4, 2], [14, 5.85, 11.8, 20.2, 20.62, 2], [14, 11.8, 17.5, 20.4, 20.81, 2], [14, 17.5, 23.3, 20.57, 20.95, 2], [14, 23.3, 28.95, 20.75, 21.1, 2], [14, 28.95, 34.25, 20.95, 21.35, 2], [14, 34.25, 0, 21.02, 21.5, 2], [15, 0, 0, 21.02, 21.66, 3.75], [16, 0, 0, 21.02, 21.66, 3.75]].map(([k, a, b, y0, y1, d]) => ({ k, a, b: b || L[k], y0, y1, d, h: u => y0 + (y1 - y0) * (u - 0.15) / (d - 0.15) }));

// ---- court ----
export const NORTH = -36.53, EAST = 32.78, SOUTH = -11.2;     // its walls; the quarters' front
export const LIGHT = [-5.62, -30.85], HOUSE = [32.82, -25.36], WEST = [-21.32, -13.26]; // lighthouse, wooden houses over the eastern and the south-western stairs
// The two inner corners of the fort are the same figure turned by 120 degrees: stair tower, narrow and wide arches, magazine, bastion. Axes: 0, 0 where the bastion's axis meets the court's wall, x out along the bastion.
const turned = (x, z, r) => { const w = f.w(x, 0, z); return frame(w[0], w[2], f.r + r); };
export const CORNER = [turned(32.78, -25.38, 0), turned(-5.68, -30.96, Math.PI * 2 / 3)];
// Casemates that open to the court. o: middle of the arch on the court's wall, turn of the axis, w: width between the piers, D: from the court to the scarp's outer face, k: the court's wall slants by this much, off: the embrasure lies so far beside the axis.
export const BAYS = [
  { id: 'w0', o: [-19.59, -18.08], r: Math.PI / 3, w: 4.33, D: 9.17, k: 0, off: -0.115 },
  { id: 'w1', o: [-16.75, -23], r: Math.PI / 3, w: 4.55, D: 9.17, k: 0, off: 0 },
  { id: 'w2', o: [-12.25, -27.17], r: Math.PI / 3, w: 3.98, D: 10.98, k: 0.577, off: -0.07 },
  { id: 'n0', o: [0.9, -34.76], r: 0, w: 3.98, D: 10.86, k: -0.577, off: -0.2 },
  ...[6.47, 12.26, 18.05, 23.84, 29.63].map((x, i) => ({ id: `n${i + 1}`, o: [x, NORTH], r: 0, w: 4.55, D: 9.09, k: 0, off: 0 })),
  { id: 'e1', o: [EAST, -33.13], r: -Math.PI / 3, w: 4.1, D: 10.86, k: 0.577, off: 0.25 },
  { id: 'e2', o: [EAST, -17.78], r: -Math.PI * 2 / 3, w: 4.07, D: 10.92, k: -0.577, off: -0.12 },
  { id: 'e3', o: [EAST, -11.3], r: -Math.PI * 2 / 3, w: 4, D: 7.68, k: -0.577, off: 0.1 },
].map(b => { const w = f.w(b.o[0], 0, b.o[1]); return { ...b, f: frame(w[0], w[2], f.r + b.r) }; });

// ---- roof: round platforms for guns [x, z, height of the granite's middle, turn of its ten sides in degrees, top of the drum of concrete on it; below zero: of a slab that lies on it] ----
export const ROUND = [...[-5.121, 0.67, 6.461, 12.252, 18.043, 23.834, 29.625].map(x => [x, -41.85, 19.45, 0]), [35.6, -41.5, 19.45, 30], [39.2, -36.5, 19.45, 0, 19.88], [42.1, -31.3, 19.45, 0], [48.3, -25.4, 19.45, 0], [54.5, -25.4, 19.45, 0, 19.87], [42.1, -19.2, 19.79, 24], [39.2, -14.4, 20.13, 24], [36.3, -9.4, 20.4, 24], [32.6, -5, 20.66, 24], [-16.54, -49.77, 19.45, 12, 19.86], [-15.8, -35.7, 19.45, 12, 19.87], [-18.6, -30.5, 19.55, 12], [-21.6, -25.5, 19.75, 12, -19.87], [-24.6, -20.3, 19.97, 12], [-27.5, -15.2, 20.32, 12], [-30.5, -10, 20.33, 12], [-32.9, -5.9, 20.62, 12]];
export const SQUARE = Array.from({ length: 11 }, (_, i) => 27.24 - i * 5.495); // along the land front, 18 feet apart

// ---- surfaces ----
// Bricks of the old size, 15 courses to the metre, in light lime mortar. Headers and stretchers lie by turns in every course; the shader knows one length only, so it is given their mean.
plain('fpBrick', 'brick', { joint: [0.162, 0.0667, 0.0098, 0.92], weather: [0.16, 0.14, 0.27, 0] });
plain('fpCourse', 'stone', { joint: [0, 0.0667, 0.0095, -1.05], weather: [0.16, 0.14, 0.27, 0] });          // the same bricks from afar: courses only (kit.js, bricks)
plain('fpLime', 'brick', { joint: [0.162, 0.0667, 0.009, 0.3], weather: [0.22, 0.12, 0.3, 0] });      // lime wash over bricks
plain('fpWash', 'stone', { joint: [0, 0.0667, 0.011, 0.13], weather: [0.2, 0.16, 0.2, 0] });            // lime wash and paint so thick that only the courses show
plain('fpWorn', 'brick', { joint: [0.0667, 0.225, 0.009, 0.2], weather: [0.34, 0.1, 0.42, 0] });       // bricks on edge, worn by rain and feet: copings, steps
plain('fpGranite', 'brick', { joint: [1.02, 0.46, 0.011, -0.32], weather: [0.1, 0.16, 0.16, 0] });        // granite in courses
plain('fpSlab', 'stone', { joint: [2.2, 0, 0.012, 0.42], weather: [0.12, 0.2, 0.16, 0] });              // single line of granite blocks
plain('fpFlags', 'brick', { joint: [1.4, 0.92, 0.012, -0.3], weather: [0.18, 0, 0.18, 0] });           // floors
plain('fpIron', 'rock', { weather: [0.2, 0.1, 0.24, 0] });                                             // iron plates eaten by salt
plain('fpBoard', 'stone', { joint: [3.1, 0.146, 0.012, 0.45], weather: [0.2, 0.18, 0.26, 0] });         // weathered boards lying
plain('fpDeck', 'concrete', { joint: [0.15, 0, 0.01, 0.5], weather: [0.16, 0, 0.24, 0] });             // planks across
win('fpSash', { cell: [1, 2], open: [0.02, 0.02, 0.98, 0.98], depth: 0.02, panes: [3, 4], bar: [0.022, 0.024], glass: '#141816', shine: 0.32, frame: '#c9c5b8', blinds: 0, lit: 0, tilt: 0.02, rough: 0.08, kind: 'metal', weather: [0.05, 0.05, 0, 0] });
export { STY };
// Granite of the court's lowest tier: cream, grey and rusty stones by turns.
export const stone = (r, y = 9) => tone(r < 0.55 ? 0x9b9281 : r < 0.84 ? 0x9e917a : r < 0.945 ? 0x908b81 : r < 0.975 ? 0x7f7d79 : 0x96825f, (0.94 + 0.7 * (r * 7.3 % 0.16)) * (y < 5.1 ? 0.8 : 1));

// ---- colours (albedo) ----
export const C = { brick: 0x886452, red: 0x744a3d, court: 0x7c4a3e, granite: 0x928c7f, stone: 0xa39f93, quoin: 0xaeaba1, iron: 0x3d332d, lime: 0xa8a29f, dado: 0x54382f, paint: 0xcfcdc7, black: 0x232322, roof: 0x71695d, dark: 0x0e0d0c, boards: 0x5b534a, slate: 0x6f6b63 };
