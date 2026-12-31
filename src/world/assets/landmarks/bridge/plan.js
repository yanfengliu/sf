// The Golden Gate Bridge in numbers, for everyone who draws a part of it: the bridge that stands from the start (../bridges.js), what is added when somebody looks closely (index.js) and tools/bridgetest.mjs. Where the numbers come from: docs/work/bridge.md.
// Frame: s metres along the bridge from the middle of the south tower to the north, t metres across it to the east, y metres above the sea. Geo.at(x, y, z, GG.rot) has s as its x and t as its z.
export const axis = (x, z, x1, z1) => { const L = Math.hypot(x1 - x, z1 - z), ux = (x1 - x) / L, uz = (z1 - z) / L; return { x, z, L, ux, uz, rot: Math.atan2(-uz, ux), X: (s, t) => x + ux * s - uz * t, Z: (s, t) => z + uz * s + ux * t }; };
export const GG = axis(-5144.5, -1358.2, -5269.8, -2632.2);
export const LG = 1280.1; // from tower to tower
export const TL = 13.716; // from the middle of the bridge to the middle of a leg and of a main cable
export const IO = 0xc4521f, MATT = 0.78; // International Orange. The operator gives sRGB 192, 54, 44 for a sample of it; the daylight here and the blue of the air take yellow away, so the paint has a little more of it. MATT: years in salt air leave it hardly any gloss
export const road = s => s < -150 ? 71.8 + 0.0285 * (s + 150) : s < 0 ? 74.5 + 0.01 * s - 0.016 / 300 * s * s : s > LG ? 74.5 - 0.004 * (s - LG) : 77.7 - 3.2 * ((s - LG / 2) / (LG / 2)) ** 2;

// ---- the legs ----
// A leg is a bundle of steel cells, 3 feet 6 inches square. The outer ones end one after the other on the way up, so the plan is a stepped cross. Drawn as three shafts, one inside the other: [height, cells along the bridge, cells across it].
// Where the numbers of cells change between two heights the walls slope. The innermost shaft goes to the top.
export const CELL = 1.0668, half = n => n * CELL / 2 + 0.04; // the outer plates and angles stand 4 cm outside the cells
export const PIER = 13, DECK = 223.8; // where the steel begins, and the platform under the saddles
export const SHAFTS = [
  [[PIER - 0.1, 15, 3], [19.3, 15, 3], [20.9, 13, 3], [122.2, 13, 3], [123.6, 11, 3], [161.2, 11, 3], [162.6, 9, 3], [193.4, 9, 3], [194.65, 7, 3], [DECK - 0.1, 7, 3]],
  [[PIER - 0.1, 11, 5], [19.3, 11, 5], [20.9, 9, 5], [122.2, 9, 5], [124.3, 5, 5], [177.6, 5, 5], [178.55, 3, 5], [194.5, 3, 5]],
  [[PIER - 0.1, 9, 9], [19.3, 9, 9], [20.9, 5, 7], [122.2, 5, 7], [123.6, 3, 7], [162.4, 3, 7]],
];
export const HIP = [162.4, 163.35]; // the third shaft ends in a hipped roof, its ridge across the bridge
// Half the length (along) and depth (across) of a leg at a height, and how far the strip of half width w before its middle stands out.
export const at = (k, y) => { const S = SHAFTS[k]; if (y >= S[S.length - 1][0]) return null; let i = 0; while (S[i + 1][0] <= y) i++; const [y0, a0, b0] = S[i], [y1, a1, b1] = S[i + 1], u = Math.max(0, (y - y0) / (y1 - y0)); return [half(a0) + (half(a1) - half(a0)) * u, half(b0) + (half(b1) - half(b0)) * u]; };
export const inner = y => TL - Math.max(...SHAFTS.map((_, k) => at(k, y)?.[1] ?? 0)); // t of the innermost face of the east leg
export const RINGS = [166.65, 127.3]; // the galleries that run round the legs: height of their floors

// ---- the four struts above the road ----
// top: the walkway; lip: the lower edge of the coping; foot: underside; folds: how many folded ribs a face has; from, to: the ribs' ends; wide: half the width they take up; end: t of the leg's face that carries the brackets; k: size of the brackets
export const DEEP = 2.13, LIP = 0.25, FOLD = 0.32; // half the depth of a strut, how far its coping stands out, and how far a rib does
export const STRUTS = [
  { top: 222.7, lip: 222.18, foot: 213.75, folds: 14, wide: 10.78, end: TL - half(3), k: 1 },
  { top: 192.3, lip: 191.74, foot: 182.54, folds: 12, wide: 10.3, end: TL - half(5), k: 1 },
  { top: 160.3, lip: 159.5, foot: 149.25, folds: 10, wide: 9.3, end: TL - half(7), k: 1.12 },
  { top: 121.8, lip: 120.9, foot: 109.6, folds: 8, wide: 8.3, end: TL - half(7), k: 1.25 },
].map(s => ({ ...s, from: s.foot + 2.1 * s.k, to: s.lip - 1.51 * s.k, deep: DEEP }));
// Outline [s, y] of a strut, half of it from the top down; the other half is the same mirrored.
export const outline = ({ top, lip, foot, deep: d, k }) => [[d, top], [d, lip + (top - lip) * 0.72], [d + LIP, lip + 0.05], [d + LIP, lip], [d, lip - 0.45], [d, foot + 0.68 * k], [d + LIP, foot + 0.4 * k], [d + LIP, foot + 0.35 * k], [d, foot]];
// Steps on top of a strut beside the legs: [how far the upper edge reaches from the leg, how far the foot of its slope does, how high it stands]. The uppermost strut has one long step instead: the platform of the leg goes on over it.
export const TREADS = [[0.5, 0.97, 1], [1.8, 2.16, 0.62], [4.3, 4.55, 0.28]], LANDING = { t: [8.44, 7.46], y: DECK - 0.3 };
// The brackets under its ends are steps that lie one behind the other, each of them an L: an arm under the strut and one down the leg. half: half its depth; reach: how far the arm under the strut reaches from the leg at its upper and lower edge; y: from where to where below the strut that arm goes; down: how far the arm on the leg stands off it and where its face ends; under: the slope below that face, [off the leg, half its depth, height].
export const STEPS = [
  { half: 2.1, reach: [4.15, 4.05], y: [0, 0.48] },
  { half: 2.03, reach: [2.36, 2.24], y: [0.48, 0.85], down: [0.48, 6.74], under: [0.07, 1.58, 7.37] },
  { half: 1.92, reach: [1.74, 1.66], y: [0.85, 1.2], down: [0.86, 4.08], under: [0.47, 1.58, 4.42] },
];
export const CORBEL = { half: 1.69, reach: [1.68, 1], y: [1.2, 2.48] }; // the last step slopes back to the leg

// ---- the top of a leg ----
// EDGE: how far the platform stands out over the steel. The saddle: a bell of cast steel under the cable, [height, half length, half width], and the line of its back, [s, y] from the middle out. PLINTH: the pedestal on it, [height, half length, half width] below and above. CAGE: the platform on top of that, half its length and width, floor, rail; LANTERN: the top of the lamp in it.
export const EDGE = 0.58, SADDLE = [[DECK, 3.55, 1.5], [DECK + 0.45, 3.46, 1.2], [DECK + 1.3, 3.32, 0.9], [DECK + 2.15, 3.2, 0.72]], BACK = [[0, 227.05], [1, 227], [1.9, 226.8], [2.6, 226.43], [3.2, 225.95]];
export const PLINTH = [[226.9, 1.02, 0.67], [228.95, 0.545, 0.6]], CAGE = [0.82, 0.68, 229.07, 230.14], LANTERN = 230.75;

// ---- cables and hangers ----
export const PI = 227.4, LOW = 82.4, END = -341; // the lines of a cable's two sides meet 746 feet above the sea in the middle of the tower; its lowest point; where the side span ends
export const FIRST = 16.2, BAYS = 82, BAY = (LG - 2 * FIRST) / BAYS, SIDES = 21, SIDEBAY = 15.24; // first hanger from the middle of a tower, bays between the hangers of the main span, hangers of a side span
export const RC = 0.4625; // the cable with its wrapping
const side = (d, end) => { const u = d / -END; return PI + (road(end) + 4.2 - PI) * u - 41.6 * u * (1 - u); }; // a side span: d metres from the tower, end: where it meets the pylon
const curve = s => s < 0 ? side(-s, END) : s > LG ? side(s - LG, LG - END) : PI - 4 * (PI - LOW) * s / LG * (1 - s / LG);
export const HANGERS = [...Array.from({ length: SIDES }, (_, i) => -FIRST - SIDEBAY * (SIDES - 1 - i)), ...Array.from({ length: BAYS + 1 }, (_, i) => FIRST + BAY * i), ...Array.from({ length: SIDES }, (_, i) => LG + FIRST + SIDEBAY * i)];
export const NODES = [END, ...HANGERS.slice(0, SIDES), 0, ...HANGERS.slice(SIDES, SIDES + BAYS + 1), LG, ...HANGERS.slice(SIDES + BAYS + 1), LG - END].map(s => [s, curve(s)]);
// Height of the cable's middle at s. It is straight from hanger to hanger.
export const cable = s => { let i = 1; while (i < NODES.length - 1 && NODES[i][0] < s) i++; const [a, p] = NODES[i - 1], [b, q] = NODES[i]; return p + (q - p) * (s - a) / (b - a); };
// The four ropes of a hanger: half their distance along the bridge and across it, and how far below the cable's middle the clamp sits that brings them together.
export const ROPE = { s: 0.15, t: 0.225, r: 0.0341, clamp: 1.95, side: 0.53 };
// The two ropes the men hold on to when they walk on a cable: how high over its top, and how far to each side.
export const HAND = { up: 1.1, side: 0.42, r: 0.0095 };
// The cast bands at the hangers are the longer the steeper the cable runs, because the ropes cross them upright: five patterns, for slopes of 0, 7, 14, 21 and 28 degrees. half: half their length.
export const BANDS = [[0, 0.46], [7, 0.5], [14, 0.6], [21, 0.74], [28, 0.86]].map(([deg, half]) => ({ deg, half })), slope = s => { const i = NODES.findIndex(n => Math.abs(n[0] - s) < 0.1), a = NODES[Math.max(0, i - 1)], b = NODES[Math.min(NODES.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, bandOf = s => Math.min(4, Math.round(Math.abs(Math.atan(slope(s))) * 180 / Math.PI / 7));
// ---- who works up here ----
// RIG: the painters' frame on the second strut of the south tower, where its arms reach out to the south and how high. CRADLE: the platform that hangs from it, s: its middle, FLOOR: height of its floor.
export const RIG = { t: [-4.4, 0.2], reach: DEEP + 1.25, y: 2.25 }, FLOOR = 188.62, CRADLE = { s: -3.42, wide: 0.76, t: [RIG.t[0] - 0.12, RIG.t[1] + 0.12] };
// How high over the cable's middle a hand rope runs at s: from post to post at the bands, 7 cm lower half way. At a tower it ends over the collar of the sleeve, 7.02 m from its middle.
const over = s => RC * Math.hypot(1, slope(s)) + HAND.up;
export const handRope = s => { let i = 0; while (i < HANGERS.length - 2 && HANGERS[i + 1] < s) i++; let a = HANGERS[i], b = HANGERS[i + 1], p = over(a), q = over(b); for (const m of [0, LG]) if (a < m && b > m) { if (s < m) { b = m - 7.02; q = RC + HAND.up; } else { a = m + 7.02; p = RC + HAND.up; } } const u = Math.max(0, Math.min(1, (s - a) / (b - a))); return p + (q - p) * u - 0.28 * u * (1 - u); };
