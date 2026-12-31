// The ground of Telegraph Hill's top as the region lays it (regions/north-beach/ground.js, format: regions/README.md): terrace, plaza, lawn, paths, landings, car park, with their low walls and steps.
// Outlines and heights come from plan.js. What stands on it (stones of the walls, rails, plants, litter) belongs to park.js.
import * as P from './plan.js';
const { ring, levels, arc, back, world, blot, fray, beside } = P, T = P.TURN;

// ---- what things are made of; colours as in even light
const old = '#8d877d', CONCRETE = { stone: 'concrete', colour: '#948d82', size: [1.52, 1.52], joint: 0.009, grout: '#3e3932', turn: T, from: world(0, -13.3) };
const PINK = '#8c7f76', DIAMOND = { stone: 'concrete', colour: PINK, size: [0.76, 0.76], joint: 0.011, grout: '#332d28', vary: 0.14, turn: T + 45, from: world(0, -15) }, WALKWAY = { stone: 'concrete', colour: '#887d74', size: [2.44, 1.52], joint: 0.01, grout: '#38322b', turn: T, from: world(-15, 0) };
const RAW = { stone: 'concrete', colour: '#a5a095', size: [2.44, 4.88], joint: 0.006, vary: 0.05 }, WHITE = { stone: 'concrete', colour: '#bdb9ae', size: 0 }, NOSE = { stone: 'concrete', colour: '#93827a', size: 0 }, CURB = { stone: 'concrete', colour: '#938b80', size: [1.83, 1.83], joint: 0.006 };
const RUBBLE = { stone: 'granite', colour: '#7b7368', other: '#8a6a4e', share: 0.28, size: [0.36, 0.21], joint: 0.024, grout: '#8b8578', vary: 0.65, bond: 'random' };
const ROCK = { stone: 'granite', colour: '#6f685e', other: '#7c6552', share: 0.3, size: [1.15, 0.7], joint: 0.05, grout: '#40372c', vary: 0.7, bond: 'random' };
const LAWN = { stone: 'lawn', colour: '#4e5a35' }, THIN = { stone: 'lawn', colour: '#5f613b' }, BARE = { stone: 'soil', colour: '#776a55' }, BED = { stone: 'soil', colour: '#3c372b' }, IVY = { stone: 'mulch', colour: '#3d3f29' }, LITTER = { stone: 'soil', colour: '#4a4437' };
const WORNSTEP = { stone: 'concrete', colour: '#7f7d74', size: 0, vary: 0.2 }, rect = (a, b, c, d) => [[a, b], [c, b], [c, d], [a, d]];
const circle = (at, r, n = 40) => arc(at[0], at[1], r, 0, 360 * (n - 1) / n, n - 1);

// ---- the lawn: worn where people cut across it, round the tree and before the steps
const { r: SR, from: SA, to: SB } = P.STEPS, stair = (r0, r1) => [...arc(0, 0, r0, SA, SB, 16), ...arc(0, 0, r1, SB, SA, 16)], R = P.ROUND, over = (r, a0, a1, n) => arc(...R.at, r, a0, a1, n);
const LAWN_RING = [...arc(0, 0, SR[2] - 0.05, SA, SB, 16), ...P.FRONT, ...P.EAST_W.slice(1, -1), ...over(R.curb - 0.1, 70.5, 187, 14), ...back(P.LAWN_W)];
const WORN = [
  ...[[3.6, -26.2, 3.6, 2.1, 14, 3], [1.2, -28.2, 2.2, 1.0, 26, 8], [6.4, -18.6, 1.9, 0.9, -8, 14], [8.6, -20.6, 0.8, 2.3, 8, 21], [-4.9, -19.2, 0.8, 1.7, 4, 33], [-1.5, -18.6, 2.6, 0.5, 2, 40], [9.2, -25.6, 0.7, 1.9, -6, 45]].map(([a, b, p, q, t, s]) => ({ name: 'Worn lawn', ring: ring(blot(a, b, p, q, t, s)), pave: THIN, clip: true })),
  ...[[3.9, -26.4, 2.35, 1.2, 12, 5], [1.5, -28.3, 1.2, 0.42, 26, 11], [6.6, -18.3, 0.95, 0.42, -10, 17], [8.75, -20.2, 0.3, 1.0, 8, 25], [5.9, -24.9, 0.7, 0.4, 30, 29], [-4.95, -19.5, 0.32, 0.7, 4, 36]].map(([a, b, p, q, t, s]) => ({ name: 'Bare soil', ring: ring(blot(a, b, p, q, t, s, 0.6)), pave: BARE, clip: true })),
  ...[[3.1, -26.1, 0.34, 0.2], [4.7, -26.9, 0.42, 0.24], [4.1, -25.7, 0.24, 0.16], [2.4, -26.7, 0.2, 0.16], [5.3, -26.2, 0.28, 0.2], [3.7, -27.1, 0.2, 0.14]].map(([a, b, p, q], i) => ({ name: 'Tuft', ring: ring(blot(a, b, p, q, i * 40, 50 + i, 0.6, 0.09)), pave: i % 2 ? THIN : LAWN, clip: true })),
];

// ---- paths
const SOUTH = P.SOUTH_S.flatMap((p, i) => i === 7 ? [...P.HEAD_S, p] : [p]), WEST = [...P.WEST_OUT, ...SOUTH.slice(1), [6.5, -32.05], ...back(P.SOUTH_N).slice(1), ...back(P.WEST_IN).slice(1), [-11.05, -14.93], [-11.05, -13.45], ...back(P.WEST_BED)];
const bedW = [...P.WEST_BED, [-11.2, -13.35], ...back(P.WEST.slice(1, -1)), ...P.mirror(P.TERRACE_WALL), [-6.3, 25]];
const moundW = [...P.WEST_IN, ...P.LAWN_W.slice(0, 9).reverse(), ...back(P.SEAT), [-11.35, -15.12]];

// the strip a flight of steps lies on, and the slope under its treads
const strip = ({ foot: [a, b], head: [c, d], wide }) => { const L = Math.hypot(c - a, d - b), x = -(d - b) / L * wide / 2, y = (c - a) / L * wide / 2; return [[a - x, b - y], [c - x, d - y], [c + x, d + y], [a + x, b + y]]; }, under = f => { const s = strip(f), t = (f.y[1] - f.y[0]) / f.n; return [[...s[0], f.y[0] - 0.04], [...s[1], f.y[1] - t - 0.04], [...s[2], f.y[1] - t - 0.04]]; };

// ---- the car park
const K = P.PARK, at = (r, a0, a1, n) => arc(...K.at, r, a0, a1, n), LOT = [...back(P.FRONT_CURB), [9.2, 23.9], [10.5, 23.1], [13, 23.1], [17.4, 25.4], [21.3, 27.4], ...P.LOT_E, ...at(K.curb + 0.15, -4, 62, 14), ...at(K.curb, 68, 226, 28)]; // the roadway lies in the walk like a tub
const WALK = [[8.35, 25.06], [6.4, 25.06], [6.48, 26], [6.48, 30.3], [6.7, 30.34], [6.7, 30.9], [-5.6, 30.9], [-6.13, 30.4], [-6.13, 25.9], [-6.26, 25.8], [-6.3, 24.9], [-10.5, 25], [-14.45, 26], [-14.6, 29.4], [-14.7, 34], [-15.7, 38], [-17.3, 42.2], ...at(K.wall, 214, 97, 24), ...at(K.wall - 0.2, 92, 14, 18), ...back(P.SEATS[2]), [20.6, 43.9], [20.55, 39.5], [21, 36], [21.3, 33], [21.6, 30.6], [21, 29], [8.8, 28]];
const seats = P.SEATS.flatMap(l => P.ROWS.slice(1).map(([r0, r1, y], k) => ({ name: 'Seats to the bay', ring: ring([...beside(l, -r0 + 0.05), ...back(beside(l, -r1))]), y, pave: { ...CURB, colour: k % 2 ? '#8f877b' : '#968e82' }, edge: RAW, clip: true })));

export const areas = [
  // the slopes: ivy, periwinkle and nasturtium, bare litter under the trees
  { name: 'Telegraph Hill, slopes', ring: ring([[-24, -30], [-14, -42], [4, -47], [18, -46], [27, -34], [25.5, -20], [21, -4], [17, 8], [14.5, 20], [12, 25], [-14, 30], [-24, 30], [-25, 0]]), pave: IVY, only: 'lot' },
  ...[[16.5, -24.5, 3.4, 4.6, 0, 61], [15.6, -9.5, 2.0, 5.5, 14, 64], [18.3, -14, 1.6, 4.2, 20, 67], [15.2, 3, 1.7, 5.2, 12, 70], [12.6, 14, 1.8, 3.4, 10, 73], [-18.4, -6, 2.4, 5.0, 4, 76], [-18.8, 14, 2.6, 6.0, -6, 79], [6, -39.5, 7.5, 2.6, 6, 82], [-8, -33.5, 4.4, 2.6, -30, 85], [-17, -24.5, 2.6, 4.2, 20, 88], [12.3, -9, 0.9, 3.2, 2, 91]].map(([a, b, p, q, t, s]) => ({ name: 'Litter under the trees', ring: ring(blot(a, b, p, q, t, s, 0.6, 0.3)), pave: LITTER, only: 'lot', clip: true })),
  { name: 'Slope to the boulevard', ring: ring([...P.EAST.slice(2), [10.05, -13.3], [10.2, -15.4], ...P.EAST_E.slice(1), P.RIM[1], P.RIM[2], [16, -33], [25.5, -33], [26, -25], [24.4, -19], [21, -6], [18.4, 2], [15.6, 12], [13.6, 18.6]]), y: levels(P.SLOPE_E), melt: { line: ring([[13.1, -32], [16, -33], [25.5, -33]]), wide: 3 }, only: 'lot', edge: ROCK, clip: true },
  { name: 'Beds by the entrance stairs', ring: ring([[6.35, 23.1], ...back(P.TERRACE_WALL).slice(1), [9.1, 15.2], [10.2, 13.6], [13.6, 18.6], ...back(P.TIERS[1]), [6.4, 25.1]]), y: levels([[7, 23, 89.2], [8.6, 22, 88.7], [9.4, 20, 88.75], [9.4, 17, 89.5], [10.4, 14.6, 89.3], [12.9, 18.6, 87.2], [12, 20.2, 87.5], [10.4, 22.6, 87.8], [8.6, 24.4, 87.85], [7, 24.7, 88]]), pave: BED, only: 'lot', edge: RUBBLE, clip: true },
  // west path, its planted sides
  { name: 'Foot of the lawn wall', ring: ring([...P.LAWN_W.slice(7), ...back(P.SOUTH_N)]), y: levels(P.WEST_Y), pave: BED, only: 'lot' },
  { name: 'Path west and south of the tower', ring: ring(WEST), y: levels(P.WEST_Y), pave: WALKWAY, edge: CURB },
  { name: 'Its bend', ring: ring([[-7.4, -24.6], [-6.2, -25.5], [-5.1, -26.3], ...P.SOUTH_N.slice(1), [6.5, -32.05], [7.3, -34.3], ...back(SOUTH.slice(1, -1))]), pave: { ...WALKWAY, turn: T - 52, from: world(-3, -29) } },
  { name: 'Round place at the west stair', ring: ring(circle([-13.15, -16], 2.05, 36)), pave: { ...DIAMOND, from: world(-13.15, -16) } },
  { name: 'Bed along the terrace', ring: ring(bedW), y: levels([[-11.5, 13.8, 88.6], [-13, 12, 88.1], [-11.6, 9, 88.75], [-13.9, 8, 88.2], [-13.6, 4, 88.85], [-14.6, 4, 88.5], [-13.9, 0, 88.95], [-14.6, 0, 88.62], [-13.6, -5, 89.2], [-14.1, -5, 89], [-12, -9, 89.6], [-13.4, -9, 89.28], [-11.6, -12.8, 89.62], [-13, -12.6, 89.46], [-11, 20, 87.55], [-11.8, 17, 87.85], [-10.4, 14.4, 88.9], [-9, 16, 89.07], [-10, 18, 88.27], [-8.9, 19, 88.75], [-10.6, 24, 87.35], [-8.4, 22.4, 88.35], [-7, 24.6, 88]]), pave: BED },
  { name: 'Planted slope by the west stair', ring: ring(moundW), y: levels([[-11.2, -15.6, 89.5], [-11.2, -17.6, 89.4], [-9.8, -16.4, 90.02], [-8, -16, 90.64], [-6.6, -16.2, 90.85], [-6.9, -18, 90.76], [-8.8, -18.4, 90.2], [-10.3, -19.2, 89.62], [-9.4, -21, 89.75], [-7.4, -20.6, 90.3], [-7.4, -23, 90.05], [-8.1, -23, 89.82], [-6.4, -24.9, 90], [-4.8, -26.6, 89.92]]), pave: BED },
  // terrace, deck, plaza
  { name: 'Coit Tower, terrace', ring: ring([...P.WEST, ...back(P.EAST)]), y: levels(P.TERRACE), pave: CONCRETE, edge: RAW },
  ...[[7.7, -10.3, 1.55], [-7.8, -10.1, 1.3]].map(([a, b, r]) => ({ name: 'Bed in the corner', ring: ring(arc(a, b, r, 0, 345, 23)), pave: BED })), // the tall shrubs grow out of earth, not out of the slabs
  { name: 'Plaza', ring: ring([[-7.35, -13.3], [6.9, -13.2], [9.95, -13.2], [10.05, -15.5], [10.92, -16.9], [9.48, -17.92], ...back(P.FRONT).slice(1), [5.74, -15.95], ...arc(0, 0, SR[0], SB, SA, 16), ...back(P.SEAT), [-7.35, -14.93]]), y: levels([[-7, -14, 91.1], [0, -13.4, 91.19], [0, -16.8, 91.13], [-5, -16, 91.11], [4.8, -16, 91.12], [7.4, -14, 91.13], [9.6, -13.6, 91.12], [8.2, -15.6, 91.05], [9.6, -15.4, 91], [9.2, -16.8, 90.95], [10.2, -16.4, 90.93]]), pave: DIAMOND, edge: CURB },
  { name: 'East path', ring: ring([...P.EAST_W, [13.35, -28.4], ...back(P.EAST_E).slice(0, -1)]), y: levels(P.EAST_Y), pave: WALKWAY, edge: CURB },
  { name: 'Lower landing east', ring: ring([[10.1, -14.6], [11.3, -14.75], [11.35, -10.6], [12.75, -10.7], [12.65, -14.9], [11.5, -15.2], [10.93, -16.93], [10.03, -15.45]]), y: levels([[10.3, -15.7, 90.93], [10.5, -14.8, 90.72], [11.2, -15.2, 90.58], [11.6, -14.6, 90.52], [12.5, -14.6, 90.51], [11.5, -11, 90.51], [12.5, -11, 90.51]]), pave: { ...WALKWAY, colour: '#847a70' }, edge: CURB },
  ...[0, 1].map(i => ({ name: 'Broad steps', ring: ring(stair(SR[i] - 0.02, SR[i + 1])), y: P.STEPS.y[i], pave: NOSE, edge: NOSE, clip: true })),
  { name: 'Deck before the south doors', ring: ring([...arc(0, 0, 11.1, P.DECK.from, P.DECK.level, 5), ...arc(0, 0, P.DECK.r, P.DECK.level, P.DECK.from, 5)]), y: P.DECK.high, pave: { ...CONCRETE, size: 0 }, edge: WHITE, clip: true },
  { name: 'Ramp to the deck', ring: ring([...arc(0, 0, 11.1, P.DECK.level, P.DECK.to, 10), ...arc(0, 0, P.DECK.r, P.DECK.to, P.DECK.level, 10)]), y: levels([[-1.85, -11.2, P.DECK.high], [-1.85, -12.4, P.DECK.high], [4.85, -11, P.DECK.low]]), pave: { ...CONCRETE, size: 0 }, edge: WHITE, clip: true },
  // before the door: five low steps, each shorter than the one below it, the floor of the porch, a band of red tiles in the paving
  ...[[-2.4, 13.05, -2.1, 14.72], [2.1, 13.05, 2.4, 14.72], [-2.1, 14.42, 2.1, 14.72]].map(q => ({ name: 'Red tiles', ring: ring(rect(...q)), pave: { stone: 'tile', colour: '#8f5a50', other: '#7c4c43', share: 0.4, size: [0.15, 0.15], joint: 0.006, grout: '#4a3d36', vary: 0.3, turn: T, from: world(0, 14.72) }, clip: true })),
  ...P.DOORSTEPS.map(([half, b, y]) => ({ name: 'Steps before the door', ring: ring(rect(-half, 11, half, b)), y, pave: WORNSTEP, edge: WORNSTEP, clip: true })), { name: 'Porch', ring: ring(rect(-1.95, 8.6, 1.95, 11.35)), y: 91.69, pave: WORNSTEP, edge: WORNSTEP, clip: true },
  ...[-1, 1].map(s => ({ name: 'Bed beside the door', ring: ring(s < 0 ? rect(-4.85, 11.2, -2.72, 12.12) : rect(2.72, 11.2, 4.85, 12.12)), pave: BED, clip: true })),
  // the lawn and the round place at its corner
  { name: 'Pioneer Park, lawn', ring: ring(LAWN_RING), y: levels(P.LAWN), pave: LAWN, edge: CURB }, ...WORN,
  { name: 'Curb of the lawn', ring: ring([...P.LAWN_E, ...beside(back(P.LAWN_E), 0.52).slice(0, -1), [10.0, -20.2]]), pave: CURB, clip: true },
  { name: 'Round place', ring: ring([...over(R.floor + 0.02, 62, 187, 16), [6.47, -32.05], [7.3, -34.45], ...back(P.RIM), [11.7, -28.5]]), y: levels([[7, -31, R.y[0] - 0.02], [12.8, -29, R.y[0]], [10, -28.2, R.y[0]], [9.4, -34.5, R.y[1]], [12.4, -32.6, R.y[1] + 0.01]]), pave: { ...DIAMOND, size: [1.7, 1.7], from: world(...R.at) }, edge: CURB },
  { name: 'Step to the lawn', ring: ring([...over(R.floor, 66, 187, 14), ...over(R.tread, 187, 66, 14)]), y: R.step, pave: NOSE, edge: NOSE, clip: true }, { name: 'Curb to the lawn', ring: ring([...over(R.tread, 66, 187, 14), ...over(R.curb, 187, 66, 14)]), y: R.lawn + 0.015, pave: NOSE, edge: NOSE, clip: true },
  // the entrance side
  { name: 'Round terraces', ring: ring(P.TERRACE_E), y: 90.05, pave: CONCRETE, edge: RAW }, { name: 'Round terraces', ring: ring(P.TERRACE_W), y: 90.05, pave: CONCRETE, edge: RAW },
  { name: 'Middle landing', ring: ring(P.LANDING), y: levels([[0, 17.7, 89.88], [-2.7, 23.4, 89.83], [2.9, 23.4, 89.83]]), pave: { ...CONCRETE, colour: '#8f857a' }, edge: RAW }, { name: 'Lower landing', ring: ring(P.LANDING2), y: 88.66, pave: { ...CONCRETE, colour: '#8f857a' }, edge: RAW },
  ...[P.MOUND_E, P.MOUND_W].map(l => ({ name: 'Round beds', ring: ring(l), y: 90.27, pave: BED, edge: CURB, clip: true })),
  ...[1, -1].map(s => ({ name: 'Boxes beside the lower stairs', ring: ring([[3.3, 23.2], [5.2, 23.2], [5.2, 25.45], [3.3, 25.45]].map(([a, b]) => s > 0 ? [a, b] : [0.12 - a, b])), y: 88.95, pave: BED, edge: RAW, clip: true })), ...[1, -1].map(s => ({ name: 'Boxes beside the lower stairs', ring: ring([[5.18, 24.2], [6.35, 24.2], [6.35, 25.85], [5.18, 25.85]].map(([a, b]) => s > 0 ? [a, b] : [0.12 - a, b])), y: 88.56, pave: BED, edge: RAW, clip: true })),
  ...[P.UPPER, P.LOWER, P.FLIGHT_E, P.FLIGHT_W, P.STAIR_W, P.STAIR_S, P.STAIR_NW].map(f => ({ name: 'Under the stairs', ring: ring(strip(f)), y: levels(under(f)), pave: { ...CURB, size: 0 }, edge: RAW, clip: true })),
  // the car park
  { name: 'Walk round the car park', ring: ring(WALK), y: levels(P.WALK), pave: { ...CONCRETE, colour: '#958d83', from: world(0, 36) }, edge: CURB, clip: true }, ...seats,
  { name: 'Bed below the front wall', ring: ring(rect(-6.5, 30.6, 6.7, 31.72)), y: 87.19, pave: BED, edge: CURB, clip: true },
  { name: 'Car park at Coit Tower', ring: ring(LOT), y: levels(P.LOT), melt: { line: ring([[9.2, 24], [13, 23.4], [17.4, 25.4], [21.3, 27.4]]), wide: 5 }, pave: { stone: 'concrete', colour: '#7f766f', size: [4.6, 4.6], joint: 0.012, grout: '#36312c', vary: 0.12, turn: T, from: world(0, 54.7) }, edge: CURB, clip: true },
  { name: 'New concrete', ring: ring([[-10.3, 47.2], [-11.6, 50], [-11.7, 54], [-13.6, 54.4], [-13.6, 55.1], [-18.2, 55.1], [-18, 50], [-17, 46.2], [-15.2, 43.6]]), pave: { stone: 'concrete', colour: '#6f6862', size: [4.6, 4.6], joint: 0.012, vary: 0.1, turn: T, from: world(0, 54.7) }, clip: true },
  { name: 'Island', ring: ring(circle(K.island, K.walk, 44)), y: 86.87, pave: { ...CONCRETE, colour: '#968e84', size: 0 }, edge: { ...CURB, colour: '#5f4a43' }, clip: true }, { name: 'Island, bed', ring: ring(circle(K.island, K.bed - 0.1, 40)), y: 87.45, pave: BED, edge: RAW, clip: true },
];

// ---- low walls. A wall's faces reach down into the lower ground beside it by themselves.
const same = (l, top) => l.map(() => top), DW = arc(0, 0, P.DECK.r + 0.02, P.DECK.from - 3, P.DECK.to, 16), F = P.FLIGHT_E, cheek = (a, top) => [{ line: [[a, 15.45], [a, 16.55]], top: top[0] }, { line: [[a, 16.55], [a, 18.05]], top: top[1] }];
const wall = (line, top, thick, pave, o) => ({ line: ring(line), top, thick, pave, ...o }), bothSides = l => [l, P.mirror(l)];
export const walls = [
  wall(P.WEST.slice(1), P.PARAPET.top, P.PARAPET.thick, RAW), wall(P.EAST.slice(1), P.PARAPET.top, P.PARAPET.thick, RAW), ...bothSides([[2.95, 15.2], [5.15, 15.2]]).map(l => wall(l, P.PARAPET.gate, 0.52, RAW)), ...bothSides([[5.15, 15.2], [9.1, 15.16]]).map(l => wall(l, P.PARAPET.top, P.PARAPET.thick, RAW)),
  wall(DW, DW.map((_, i) => i < 1 ? 91.3 : i < 14 ? P.DECK.wall : i < 15 ? 91.6 : 91.32), P.DECK.thick, WHITE),
  wall([...P.STAIR_W.cheek, ...P.SEAT.slice(1)], [...P.STAIR_W.top, 91.36, 91.34, 91.3], 0.42, RUBBLE), wall(P.LEG, [91.4, 91.44, 91.36], 0.42, RUBBLE), wall(P.FRONT, [91.4, 91.36, 91.3, 91.2, 91.1], 0.45, RUBBLE),
  wall(P.LAWN_W, P.LAWN_W.map((_, i) => 90.93 - Math.min(0.12, i * 0.02)), 0.5, RUBBLE), wall(P.LAWN_E, [91, 90.97, 90.95, 90.92, 90.88], 0.5, RUBBLE), wall([[9.98, -13.45], [10.08, -15.35]], [91.38, 91.28], 0.4, RUBBLE), wall(P.RIM, 90.53, 0.3, RAW),
  wall(P.WEST_OUT.slice(4, 14).reverse(), { over: 0.34 }, 0.42, RUBBLE), wall([[-15.35, -14], [-15.2, -15.6], [-14.7, -17.6], [-13.9, -19.3], [-13, -21], [-12.3, -22.6], [-11.5, -23.8]], { over: 0.38 }, 0.42, RUBBLE), wall(P.WEST_BED.slice(12), { over: 0.34 }, 0.42, RUBBLE), wall(P.EAST_E.slice(1, -1), { over: 0.22 }, 0.38, RUBBLE),
  ...cheek(-2.95, [91.4, 91.0]).concat(cheek(3.1, [91.4, 91.0])).map(w => wall(w.line, w.top, 0.32, RAW)),
  ...bothSides(P.TERRACE_WALL).map(l => wall(l, 91.52, 0.36, RAW)), ...bothSides([[3, 23.12], [5.25, 23.12]]).map(l => wall(l, 91, 0.34, RAW)), ...bothSides([[5.78, 23.1], [5.78, 24.2]]).map(l => wall(l, 91.85, 1.1, RAW)),
  ...bothSides([[3.18, 23.3], [3.18, 24.4]]).map(l => wall(l, 90.12, 0.34, RAW)), ...bothSides([[3.18, 24.4], [3.18, 25.75]]).map(l => wall(l, 89.76, 0.34, RAW)), ...bothSides([[3.3, 25.58], [5.1, 25.58]]).map(l => wall(l, 89.1, 0.3, RAW)), ...bothSides([[5.1, 25.8], [6.35, 25.8], [6.35, 24.2]]).map(l => wall(l, 88.66, 0.2, RAW)),
  wall([[-3, 30.55], [3.05, 30.55]], 89.76, 0.46, RAW), ...bothSides([[3.05, 30.55], [4.9, 30.55]]).map(l => wall(l, 89.13, 0.44, RAW)), ...bothSides([[4.9, 30.55], [6.75, 30.55]]).map(l => wall(l, 88.58, 0.42, RAW)),
  wall(at(K.wall, 97, 214, 34), 87.34, 0.44, RAW), ...P.SEATS.map(l => wall(l, P.ROWS[0][2], 0.5, RAW)), wall([[21.5, 30.4], [21.2, 33], [20.85, 36], [20.5, 39.4], [20.5, 43.9]], [87.05, 87.12, 87.2, 87.4, 87.42], 0.3, RAW), ...P.TIERS.map((l, i) => wall(l, { over: i ? 0.12 : 0.3 }, 0.34, RUBBLE)),
  wall([...circle(K.island, K.bed, 32), circle(K.island, K.bed, 32)[0]], 87.33, 0.24, WHITE), wall([[K.island[0] - 0.9, K.island[1]], [K.island[0] + 0.9, K.island[1]]], 88.77, 1.8, RAW),
];

const flight = (f, o) => ({ line: ring([f.foot, f.head]), wide: f.wide, foot: f.y[0], head: f.y[1], n: f.n, stone: 'concrete', colour: '#92847a', ...o }), deckAt = t => arc(0, 0, 11.82, t, t, 1)[0];
export const steps = [flight(P.UPPER), flight(P.LOWER), flight(P.FLIGHT_E), flight(P.FLIGHT_W), flight(P.STAIR_W), flight(P.STAIR_S), flight(P.STAIR_NW), flight({ foot: deckAt(P.DECK.from - 3.4), head: deckAt(P.DECK.from + 0.1), wide: 1.3, y: [91.16, P.DECK.high], n: 3 })];
export const drop = [{ ring: ring(circle(K.at, 22.5, 36)), what: ['steps', 'paths', 'paint', 'lots', 'pits', 'drives'] }, { ring: ring([[-16, -36], [15, -36], [15, 34], [-16, 34]]), what: ['steps', 'paths', 'lots', 'pits', 'drives'] }, { ring: ring([[-33, 26], [-9, 31], [-9, 36], [-33, 31]]), what: ['steps'] }];
