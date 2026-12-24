// Numbers of the Xcelsior body: what lies where on its two sides, for each of the four lengths and drives. All metres in the frame of the section, z = 0 midway between its guides, front towards -z.
// Taken from fourteen photographs of Muni's buses whose cameras were solved together (about 1 cm), tied to the maker's sheet: 12.50 m over the bumpers, wheelbase 7.207 m, width 2.59 m, step 0.356 m, tyres 305/70R22.5.
export const HALF = 1.295, AXLE = 3.6036, HUB = 0.476, TYRE = 0.478;
export const Y = { low: 0.296, red: 0.763, line: 1.239, sill: 1.248, drive: 1.310, high: 1.432, bar0: 1.940, bar1: 2.005, head: 2.366, rail: 2.418, top: 2.807, drip: 2.848, floor: 0.356, deck: 0.90 };
// Half width of the side wall at a height; above the windows it leans inwards.
export const wallX = y => y < 2.40 ? HALF : HALF - (y - 2.40) * 0.0983;
// Rear edge of the pillar beside the windscreen; front door and driver's window lean along it.
export const pillar = y => -5.29 - (2.33 - y) * 0.0594;
// On the driver's side the mask ends at an upright joint; above it the front edge of the driver's window leans less than the pillar.
export const SEAM = -5.388, driveZ = y => -5.412 + (y - 1.5) * 0.07;
// Windows: [z front, z rear, kind]. slide: upper pane in two halves; sign: the side sign stands behind its upper pane; plain: fixed; cut: slide with the lower rear corner cut off; drive: the driver's.
const FRONT_R = [[-4.168, -3.023, 'plain'], [-2.932, -1.318, 'sign']], FRONT_L = [[0, -4.330, 'drive'], [-4.140, -3.016, 'plain'], [-2.925, -1.316, 'sign']];
export const PLAN = {
  bus40: { axle: AXLE, front: true, rear: true, right: { windows: [...FRONT_R, [-1.222, 0.391, 'slide'], [2.193, 3.797, 'slide', 1], [3.882, 5.492, 'cut', 1]], doors: [{ kind: 'front', a: -5.30, b: -4.25 }, { kind: 'rear', a: 0.747, b: 2.071 }] },
    left: { windows: [...FRONT_L, [-1.212, 0.388, 'slide'], [0.490, 2.084, 'slide'], [2.198, 3.774, 'slide', 1], [3.885, 5.473, 'cut', 1]], doors: [] }, arches: [-AXLE, AXLE + 0.012], z0: -5.45, z1: 6.015, end: 6.585, grille: 5.09, shroud: [-4.9, 6.17, [-0.62, 1.93, 4.55, 5.60]],
    // inside: from where to where the ceiling runs, covers in its coves, joints, steps [x of the cheeks, z where they begin, upper edge], wheel covers, end of the cabinet behind the driver
    wheelsAt: [[-3.6036, 'wheelFar', -1], [3.6036, 'wheelFarR', 1]], lampsAt: [1.32, 1.12],
    room: [-3.53, 5.98], humps: [[1.83, 2.69]], ribs: [-2.98, -2.12, -1.27, -0.42, 0.44, 1.30, 3.10, 3.84, 4.70, 5.50], steps: { x: [-0.320, 0.320], front: [2.057, 2.436], back: 2.660, mid: 0.628, nose: [1.872, 2.262] }, wells: [3.62], signs: [[1, -2.86, -1.40, -2.65, -1.68], [-1, -2.86, -1.40, -2.60, -1.63]], exits: [[1, -2.12, 1.850], [1, -0.42, 1.850], [1, 2.99, 1.850], [-1, -3.58, 1.850], [-1, -2.12, 1.850], [-1, -0.42, 1.850], [-1, 1.28, 1.850], [-1, 2.99, 1.850]], cabinet: -2.66,
    seats: { side: [[1, [-2.42, -1.97, -1.52, -1.07, -0.62], 0.356], [-1, [-0.52, -0.07, 0.38], 0.356], [1, [3.05, 3.50, 3.95], 0.90], [-1, [3.05, 3.50, 3.95], 0.90]], rows: [[-1, [-2.235, -1.475, 1.480], 0.356], [1, [0.075], 0.356], [-1, [2.370, 4.605], 0.90], [1, [4.605], 0.90]], bench: [5.55], single: [[1.010, 0.90, 2.370]] },
    low: [[-1, -2.66, 0.62], [1, -3.45, -0.36]],
    stands: [[0.10, -3.05, 0.1], [-0.08, -2.55, 2.9], [0.04, -1.90, -1.45], [0.02, -1.15, 1.5], [-0.02, -0.40, 0.2], [0.08, 0.30, -1.6], [0.66, 0.98, -1.5], [0.82, 1.62, 1.3], [0.02, 1.25, 3.0], [-0.04, 1.72, 0.1], [0.05, 3.20, 1.5, 1], [-0.05, 3.85, -1.5, 1], [0.05, 4.40, 0.1, 1]],
    // [side, [x, y, z, radius of the bend] from the foot to the rail]
    poles: [[1, [0.713, 0.90, 3.27], [0.705, 2.18, 3.21, 0.14], [0.550, 2.58, 3.30, 0.12], [0.535, 2.722, 3.33]], [-1, [0.713, 0.90, 3.27], [0.705, 2.18, 3.21, 0.14], [0.550, 2.58, 3.30, 0.12], [0.535, 2.722, 3.33]], [1, [0.713, 0.90, 4.36], [0.705, 2.18, 4.30, 0.14], [0.550, 2.58, 4.39, 0.12], [0.535, 2.722, 4.42]], [-1, [0.713, 0.90, 4.36], [0.705, 2.18, 4.30, 0.14], [0.550, 2.58, 4.39, 0.12], [0.535, 2.722, 4.42]],
      [1, [0.575, 1.60, 2.80], [0.590, 2.06, 2.62, 0.2], [0.548, 2.48, 2.32, 0.16], [0.535, 2.722, 2.26]], [-1, [0.372, 1.84, 2.77], [0.385, 2.08, 2.72, 0.1], [0.500, 2.45, 2.32, 0.14], [0.535, 2.722, 2.24]], [1, [0.385, 0.95, 2.12], [0.385, 2.30, 2.12, 0.14], [0.470, 2.58, 2.04, 0.12], [0.535, 2.722, 2.00]], [-1, [0.350, 0.95, 1.94], [0.350, 2.12, 1.94, 0.14], [0.470, 2.52, 1.84, 0.12], [0.535, 2.722, 1.80]],
      [1, [0.375, 0.356, 0.86], [0.375, 2.12, 0.86, 0.14], [0.490, 2.55, 0.80, 0.12], [0.535, 2.722, 0.77]], [-1, [0.420, 0.52, 1.06], [0.420, 2.12, 1.06, 0.14], [0.490, 2.52, 0.98, 0.12], [0.535, 2.722, 0.95]], [1, [0.372, 1.30, 0.475], [0.380, 1.62, 0.455, 0.1], [0.500, 2.24, 0.30, 0.14], [0.535, 2.722, 0.22]], [-1, [0.372, 1.30, -1.075], [0.380, 1.60, -1.095, 0.1], [0.490, 2.10, -1.22, 0.14], [0.500, 2.350, -1.24]], [-1, [0.372, 1.30, -1.835], [0.380, 1.60, -1.855, 0.1], [0.490, 2.10, -1.98, 0.14], [0.500, 2.350, -2.00]],
      [-1, [0.470, 0.356, -2.62], [0.470, 2.350, -2.62]], [1, [0.455, 0.356, -2.72], [0.470, 2.350, -2.72]], [-1, [0.372, 1.84, 5.005], [0.385, 2.10, 4.975, 0.1], [0.500, 2.47, 4.78, 0.14], [0.535, 2.722, 4.72]], [1, [0.372, 1.84, 5.005], [0.385, 2.10, 4.975, 0.1], [0.500, 2.47, 4.78, 0.14], [0.535, 2.722, 4.72]]],
    straps: [[-1, 0.500, 2.350, [-0.42, -1.56, -2.30]], [1, 0.500, 2.350, [-0.80, -1.12, -1.44, -1.78, -2.14]], [1, 0.535, 2.722, [2.84, 3.86]], [-1, 0.535, 2.722, [2.84, 3.86]]],
    panels: [[2.12, 1, 0.385, 1.100, 0.93, 1.640, 2.285], [0.70, 1, 0.395, 1.235, 0.46, 1.170, 1.760], [1.94, -1, 0.350, 1.235, 0.93, 1.650, 0], [1.06, -1, 0.420, 1.235, 0.50, 1.160, 0]],
    domes: [[-0.45, 1.12], [-0.43, 0.15], [-0.05, -1.20]], board: 1.86, mirrors: [[0.790, 2.540, 1.28, 0.200]], readers: [[0.385, 1.835, 2.150], [0.430, 1.66, -4.30]], buttons: [[0.700, 1.946, 3.235], [-0.700, 1.946, 4.325], [-0.420, 1.52, 1.06], [0.375, 1.50, 0.86], [-0.470, 1.55, -2.62]], ends: [[1, 2.80, 1.20], [-1, 2.80, 1.20]],
    cards: [[1, -2.55, 'card0'], [-1, -1.70, 'card1'], [1, -0.85, 'card2'], [-1, 0.01, 'card0'], [1, 3.47, 'card1'], [-1, 4.27, 'card2']], hoods: [[0.480, 1.225, 1.220, -4.225, -2.760]], boxes: [[1.095, 1.234, 0.356, 2.400, 2.080, 2.165, 'board'], [0.480, 1.200, 0.356, 0.470, 0.560, 0.690, 'steelI']] },
};
// Doors: two leaves each, 3 cm behind the wall. `m` where they meet; for a leaf d counts from there: its black seal reaches to `seal`, the painted frame to `far` (at the lower and the upper end), the pane from g0 to g1.
// Open they stand square to the wall: `out` where the seal then ends, `at` the place of the outer face along the bus. Front leaf first. (P1: 5759 shut, P3: 8942 open.)
export const DOOR = {
  x: 1.265, thick: 0.038,
  front: { m: -4.8425, y: [0.405, 2.318], pane: [0.560, 2.205], width: 0.82, leaves: [{ side: -1, seal: 0.0545, far: [0.5215, 0.4080], g0: 0.1245, g1: [0.4475, 0.3645], out: 1.50, at: -5.258 }, { side: 1, seal: 0.0545, far: [0.5195, 0.5195], g0: 0.1205, g1: [0.4595, 0.4595], out: 1.395, at: -4.318 }] },
  rear: { m: 1.4135, y: [0.378, 2.322], pane: [0.546, 2.205], width: 1.06, leaves: [{ side: -1, seal: 0.0580, far: [0.6040, 0.6040], g0: 0.1170, g1: [0.5450, 0.5450], out: 1.47, at: 0.800 }, { side: 1, seal: 0.0580, far: [0.6040, 0.6040], g0: 0.1170, g1: [0.5450, 0.5450], out: 1.47, at: 2.027 }] },
};
// The same for whoever opens doors: places of the leaves for the facts.
export const doorFacts = (kind, section, first, dz = 0) => { const D = DOOR[kind], r = v => Math.round(v * 1e4) / 1e4; return { section, side: 1, z: r(D.m + dz), width: D.width, leaves: D.leaves.map((l, i) => ({ leaf: first + i, shut: [DOOR.x, 0, r(D.m + dz), 0], open: [l.out, 0, r(l.at + dz), -l.side * 1.5708] })) }; };
// Where people sit: [section, x, y, z, yaw, kind] of the middle of each cushion. Side seats face the aisle, pairs look ahead, five sit on the bench in the back.
export function places(P) {
  const o = [], put = (x, y, z, yaw, kind) => o.push([P.no ?? 0, x, y + 0.43, z, yaw, kind]); for (const [sg, zs, y] of P.seats.side) for (const z of zs) put(sg * 0.750, y, z, sg * Math.PI / 2, 'side');
  for (const [sg, zs, y] of P.seats.rows) for (const z of zs) for (const x of [0.535, 1.005]) put(sg * x, y, z, 0, 'row'); for (const [x, y, z] of P.seats.single ?? []) put(x, y, z, 0, 'single'); for (const z of P.seats.bench ?? []) for (const x of [-0.960, -0.480, 0, 0.480, 0.960]) put(x, Y.deck + 0.05, z, 0, 'bench'); return o;
}
const r4 = v => Math.round(v * 1e4) / 1e4;
export const seatFacts = (...N) => N.flatMap(n => places(PLAN[n])).map(s => s.slice(0, 5).map(r4));
// Where people stand: along the aisle, by the rear door and up on the deck.
export const standFacts = (...N) => N.flatMap(n => (PLAN[n].stands ?? []).map(([x, z, yaw, up]) => [PLAN[n].no ?? 0, x, up ? Y.deck : Y.floor, z, yaw]));
