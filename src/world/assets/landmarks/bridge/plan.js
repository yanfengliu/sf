// The Golden Gate Bridge in numbers, for everyone who draws a part of it: the bridge that stands from the start (../bridges.js), what is added when somebody looks closely (index.js) and tools/bridgetest.mjs. Where the numbers come from: docs/work/bridge.md.
// Frame: s metres along the bridge from the middle of the south tower to the north, t metres across it to the east, y metres above the sea. Geo.at(x, y, z, GG.rot) has s as its x and t as its z.
export const axis = (x, z, x1, z1) => { const L = Math.hypot(x1 - x, z1 - z), ux = (x1 - x) / L, uz = (z1 - z) / L; return { x, z, L, ux, uz, rot: Math.atan2(-uz, ux), X: (s, t) => x + ux * s - uz * t, Z: (s, t) => z + uz * s + ux * t }; };
export const GG = axis(-5144.5, -1358.2, -5269.8, -2632.2);
export const LG = 1280.1; // from tower to tower
export const TL = 13.716; // from the middle of the bridge to the middle of a leg and of a main cable
export const IO = 0xc45228, MATT = 0.78; // International Orange. The operator gives sRGB 192, 54, 44 for a sample of it; in photographs the sunny side is about 220, 110, 80, the shady one 125, 54, 47, and this albedo comes out like them here. MATT: years in salt air leave it hardly any gloss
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
// Steps on top of a strut beside the legs: [how far the upper edge reaches from the leg, how far the foot of its slope does, how high it stands]. The uppermost strut has two long steps instead: a landing, and on it a second block on the level of the leg's platform.
export const TREADS = [[0.5, 0.97, 1], [1.8, 2.16, 0.62], [4.3, 4.55, 0.28]], LANDING = { t: [8.44, 7.46], y: DECK - 0.3, up: [11.05, 10.45], half: 1.8 };
// The brackets under its ends are steps that lie one behind the other, each of them an L: an arm under the strut and one down the leg. half: half its depth; reach: how far the arm under the strut reaches from the leg at its upper and lower edge; y: from where to where below the strut that arm goes; down: how far the arm on the leg stands off it and where its face ends; under: the slope below that face, [off the leg, half its depth, height].
export const STEPS = [
  { half: 2.1, reach: [4.15, 4.05], y: [0, 0.48] },
  { half: 2.03, reach: [2.36, 2.24], y: [0.48, 0.85], down: [0.48, 6.74], under: [0.07, 1.58, 7.37] },
  { half: 1.92, reach: [1.74, 1.66], y: [0.85, 1.2], down: [0.86, 4.08], under: [0.47, 1.58, 4.42] },
];
export const CORBEL = { half: 1.69, reach: [1.68, 1], y: [1.2, 2.48] }; // the last step slopes back to the leg

// ---- the top of a leg ----
// Measured from photographs taken on top of the south tower in 2017. The main span lies to the north of that tower: the other one is the same, turned round.
// EDGE: how far the platform stands out over the steel, along the bridge and across it. SADDLE: the ribbed foot of the cast saddle, [height, half length, half width]. back(s): the line of its back, a circle whose highest point lies a little towards the main span, because the cable comes up more steeply from the shore; BACK: points of it. PLINTH: the pedestal on it, sections like those of the saddle. CAGE: the platform on top of that, half its length and width, floor, rail; LANTERN: foot and top of the lamp in it. LUG: where the men's ropes end on the pedestal, metres from its middle.
export const EDGE = [0.28, 0.58], SADDLE = [[DECK, 3.62, 1.5], [224.12, 3.5, 1.42], [224.98, 3.3, 1.4], [225.85, 3.2, 0.86]];
export const back = s => 219.82 + Math.sqrt(50.41 - (s - 0.42) ** 2), BACK = [-3.2, -2.5, -1.7, -0.7, 0.42, 1.5, 2.4, 3.2].map(s => [s, back(s)]);
export const PLINTH = [[226.6, 1.12, 0.69], [226.87, 1.04, 0.67], [227.2, 0.95, 0.655], [228.68, 0.4, 0.6]], CAGE = [0.86, 0.68, 228.74, 229.75], LANTERN = [229.7, 230.45], LUG = { s: 0.76, y: 228.18, t: 0.42 };
// DISHES: two reflectors on a frame in the middle of the south tower's uppermost strut, for radio beams to the hill in the north and to the toll plaza: the middle of the rim, [s, y, t], and which way they look. BOWL: radius, depth, and how far the drum behind reaches.
const aim = (turn, up) => [Math.cos(up) * Math.cos(turn), Math.sin(up), -Math.cos(up) * Math.sin(turn)], DEG = Math.PI / 180; export const BOWL = [1.5, 0.5, 0.59], DISHES = [{ at: [1.46, 224.91, -0.52], look: aim(29 * DEG, 2.5 * DEG) }, { at: [-1.75, 224.49, -1], look: aim(174 * DEG, -12 * DEG) }];

// ---- cables and hangers ----
export const PI = 227.05, LOW = 82.4, END = -341; // how high over the sea the lines of a cable's two sides meet in the middle of the tower; its lowest point; where the side span ends
export const FIRST = 16.2, BAYS = 82, BAY = (LG - 2 * FIRST) / BAYS, SIDES = 21, SIDEBAY = 15.24; // first hanger from the middle of a tower, bays between the hangers of the main span, hangers of a side span
export const RC = 0.4625; // the cable with its wrapping
const side = (d, end) => { const u = d / -END; return PI + (road(end) + 4.2 - PI) * u - 41.6 * u * (1 - u); }; // a side span: d metres from the tower, end: where it meets the pylon
const curve = s => s < 0 ? side(-s, END) : s > LG ? side(s - LG, LG - END) : PI - 4 * (PI - LOW) * s / LG * (1 - s / LG);
export const HANGERS = [...Array.from({ length: SIDES }, (_, i) => -FIRST - SIDEBAY * (SIDES - 1 - i)), ...Array.from({ length: BAYS + 1 }, (_, i) => FIRST + BAY * i), ...Array.from({ length: SIDES }, (_, i) => LG + FIRST + SIDEBAY * i)];
export const NODES = [END, ...HANGERS.slice(0, SIDES), 0, ...HANGERS.slice(SIDES, SIDES + BAYS + 1), LG, ...HANGERS.slice(SIDES + BAYS + 1), LG - END].map(s => [s, curve(s)]);
// Height of the cable's middle at s. It is straight from hanger to hanger.
export const cable = s => { let i = 1; while (i < NODES.length - 1 && NODES[i][0] < s) i++; const [a, p] = NODES[i - 1], [b, q] = NODES[i]; return p + (q - p) * (s - a) / (b - a); };
// The truss under the deck has a panel point below every hanger and one half way. SPANS: [from, to, panels, does a tower stand before it, behind it?]. A lamp post stands at every sixth panel point, from the third on.
const G0 = FIRST - BAY / 2, Q0 = G0 + 43 * 7.62;
export const SPANS = [[-448, -346, 14, [0, 0]], [-Q0, -G0, 43, [0, 1]], [G0, LG - G0, 166, [1, 1]], [LG + G0, LG + Q0, 43, [1, 0]], [LG + 349, LG + 439, 12, [0, 0]]], BESIDE = 2.36; // BESIDE: beside a tower the sidewalk is open to the walkway round its leg
export const LAMP = { t: 13.31, high: 7.34, out: 1.45, lens: 6.52 }; // lamp posts: how far from the middle of the road, their height above it, how far the lamp reaches out over the sidewalk, and the lower edge of its glass
// WALKWAY: the way round the outside of a leg, on the level of the sidewalk: half its length and how far out its railing stands.
export const WALKWAY = { s: 10.955, t: 21.315, floor: 74.75 };
// The four ropes of a hanger: half their distance along the bridge and across it, and how far below the cable's middle the clamp sits that brings them together.
export const ROPE = { s: 0.15, t: 0.225, r: 0.0341, clamp: 1.95, side: 0.53 };
// The two ropes the men hold on to when they walk on a cable: how high over its top, and how far to each side.
export const HAND = { up: 1.1, side: 0.42, r: 0.0095 };
// The cast bands at the hangers are the longer the steeper the cable runs, because the ropes cross them upright: five patterns, for slopes of 0, 7, 14, 21 and 28 degrees. half: half their length.
export const BANDS = [[0, 0.46], [7, 0.5], [14, 0.6], [21, 0.74], [28, 0.86]].map(([deg, half]) => ({ deg, half })), slope = s => { const i = NODES.findIndex(n => Math.abs(n[0] - s) < 0.1), a = NODES[Math.max(0, i - 1)], b = NODES[Math.min(NODES.length - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }, bandOf = s => Math.min(4, Math.round(Math.abs(Math.atan(slope(s))) * 180 / Math.PI / 7));
