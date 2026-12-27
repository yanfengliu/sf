// Railcars of San Francisco as plain numbers: sizes, axles, doors, seats, lamps. Nothing here may load geometry.
// Heights are over the rail tops; each section is measured from the middle between its bogie centres.
const r2 = v => Math.round(v * 1000) / 1000, axles = (guides, half, x, y) => guides.flatMap((g, i) => [-half, half].flatMap(d => [1, -1].map(side => ({ x: x * side, y, z: r2(g + d), side, front: i === 0 }))));

// PCC streetcar, single-ended, as rebuilt for the F line (St. Louis Car Co. 1946-48, bodies 1050-1063). 14.17 m over bumpers, truck centres 6.934 m, axles 1.829 m apart, 26" wheels.
const PITCH = 0.7243, FLOOR = 0.85, row = (side, z, yaw = 0) => [0.99, 0.565].map(x => [0, x * side, FLOOR + 0.45, r2(z), yaw]);
const pccSeats = [
  ...[-2.53, -1.8057, -1.0814, -0.3571, 0.3672, 1.0915, 1.8158, 2.5401, 3.2644, 3.9887, 4.713].flatMap(z => row(-1, z)), ...[-2.53, -1.8057, -1.0814, -0.3571].flatMap(z => row(1, z)), ...[2.75, 3.4743, 4.1986, 4.9229].flatMap(z => row(1, z)),
  ...[-4.653, -4.16, -3.667].map(z => [0, -0.94, FLOOR + 0.45, z, -Math.PI / 2]), ...[-4.67, -4.17, -3.67].map(z => [0, 0.94, FLOOR + 0.45, z, Math.PI / 2]), ...[-0.7125, -0.2375, 0.2375, 0.7125].map(x => [0, x, FLOOR + 0.45, 6.08, 0]),
];
const pair = (shut, open, leaf) => ({ leaf, shut, open });

// LRV4 of Muni Metro, the Siemens S200 (2017 on, cars 2001 to 2249): 22.86 m over the couplers, two sections on three bogies 7.40 m apart. One half of the car is described with z counted from the middle of its outer bogie;
// section 0 is that half, section 1 the same turned round. The middle bogie belongs to section 0.
const LRV = 3.70125, about = a => { const b = a + Math.PI; return b > 3.1416 ? r2(b - 2 * Math.PI) + 0 : b; }, turn = ([x, y, z, yaw = 0], s) => (s ? [r2(-x), y, r2(LRV - z), about(yaw)] : [x, y, r2(z - LRV), yaw]), half = f => [0, 1].flatMap(s => f(s)), DOORY = 0.305, STEP = [[1.29, 0.33], [1.018, 0.598]];
// Each door has its leaves, which move out and slide along the wall, and two plates of the floor (step: true) that sink to steps; at a high platform they stay up, so only the others open there.
const lrvDoors = half(s => [[-1.896, 1.0, [[-1.896, 0, 1.03]], 4], [4.148, 1.4, [[3.783, 1, -0.71], [4.513, 2, 0.71]], 5]].flatMap(([z, width, L, plate]) => [1, -1].map(side => {
  const at = (x, y, v) => turn([x * side, y, v, side > 0 ? 0 : Math.PI], s); return { section: s, side: s ? -side : side, z: at(0, 0, z)[2], width, leaves: [...L.map(([c, kind, go]) => ({ leaf: side > 0 ? kind : 3 - kind, shut: at(1.325, DOORY, c), open: at(1.412, DOORY, c + go) })), ...STEP.map(([x, y], i) => ({ leaf: plate + (i ? 0 : 2), step: true, shut: at(x, 0.866, z), open: at(x, y, z) }))] }; })));

// Seats of one half: four rows of two on the right that look ahead, a bench of six on the left that looks across, two rows of two behind the second door that look at the joint. The folding seats at the first window are tipped up.
const lrvSeats = half(s => [...[0.56, 1.29, 2.02, 2.75].flatMap(z => [1.006, 0.588].map(x => [x, 1.3, z + 0.21, 0])), ...[0, 1, 2, 3, 4, 5].map(i => [-0.89, 1.3, 0.4225 + i * 0.485, -Math.PI / 2]), ...[5.42, 6.15].flatMap(z => [-1.006, -0.588].map(x => [x, 1.3, z, Math.PI]))].map(p => [s, ...turn(p, s)]));
const lrvStands = half(s => [[-0.35, -2.05, -1.2], [0.4, -1.75, 1.4], [-0.12, -0.72, 0.3], [-0.2, 0.5, 1.4], [-0.15, 1.45, 3.0], [-0.2, 2.55, -0.1], [0.4, 3.95, 1.5], [-0.42, 4.4, -1.5], [0.6, 5.55, 2.2], [0.1, 6.3, 0.2]].map(([x, z, yaw]) => [s, ...turn([x, 0.866, z, yaw], s)]));

// Peter Witt car from Milan (1928, Tallero and Carminati): 13.89 m over the drawbars, truck centres 7.28 m, axles 1.625 m apart. The benches run lengthwise between arm rests; the floor rises from the middle door to the platforms by 65 mm.
const rise = z => 0.065 * Math.min(1, Math.max(0, (Math.abs(z) - 0.8) / 3.9)), bench = (side, Z, N) => N.flatMap((n, i) => Array.from({ length: n }, (_, k) => { const z = Z[i] + (Z[i + 1] - Z[i]) * (k + 0.5) / n; return [0, 0.82 * side, r2(1.28 + rise(z)), r2(z), side * Math.PI / 2]; }));
const boards = (up, down) => [[8, ...up], [9, ...down]].map(([leaf, a, b]) => ({ ...pair(a, b, leaf), step: true })); // the white board of the end doors: upright while they are shut, flat as a step when they open

const PCC = [1050, 1040, 1052, 1053, 1055, 1057, 1058, 1059, 1060, 1061, 1062, 1063, 1070, 1071, 1073, 1074, 1075, 1076, 1077, 1078]; // numbers of the liveries below, in their order; src/world/life/rails.js names the cars by the same list
export const RAIL = {
  pcc: {
    family: 'rail', kind: 'rail', label: 'F line streetcar', length: 14.17, width: 2.54, height: 3.49, radius: 0.33,
    sections: [{ guides: [-3.467, 3.467], ends: [-7.32, 6.85], wheels: axles([-3.467, 3.467], 0.9145, 0.7525, 0.33) }],
    doors: [
      { section: 0, side: 1, z: -5.92, width: 1.45, leaves: [pair([0.942, 0.345, -6.665, 0.146], [0.942, 0.345, -6.665, -1.354], 0), pair([0.996, 0.345, -6.297, 0.146], [0.579, 0.345, -6.575, 1.746], 1), pair([1.161, 0.345, -5.181, 0.146], [1.161, 0.345, -5.181, 1.646], 2), pair([1.106, 0.345, -5.549, 0.146], [0.787, 0.345, -5.162, -1.454], 3)] },
      { section: 0, side: 1, z: 1.18, width: 1.5, leaves: [pair([1.17, 0.345, 0.43, 0], [1.17, 0.345, 0.43, -1.5], 0), pair([1.17, 0.345, 0.802, 0], [0.798, 0.345, 0.466, 1.6], 1), pair([1.17, 0.345, 1.93, 0], [1.17, 0.345, 1.93, 1.5], 2), pair([1.17, 0.345, 1.558, 0], [0.798, 0.345, 1.894, -1.6], 3)] },
    ],
    driver: [0, -0.56, 1.34, -5.86, 0], seats: pccSeats,
    stands: [[0, 0.02, FLOOR, -4.3, 0.4], [0, -0.05, FLOOR, -3.2, 3], [0, 0.05, FLOOR, -2.1, 0.2], [0, 0.55, FLOOR, 0.3, -1.4], [0, 0.45, FLOOR, 1.95, -1.7], [0, 0, FLOOR, 1.1, 0.1], [0, -0.02, FLOOR, 3.1, 3.1], [0, 0.04, FLOOR, 4.4, 0]],
    lamps: { front: [[0, 1.071, -7.28, 0.11]], rear: [[0.565, 1.316, 6.8, 0.08]] },
    poles: [{ section: 0, at: [0, 3.52, 2.72], pitch: -0.513, yaw: 0 }], poleLength: 4.4, // the shoe touches a wire 5.68 m over the rails
    // The lower body and the band of the small windows wear the city's colour, the window band is cream, the roof grey (see the notes in the report for schemes with more colours)
    paint: [
      [0.63, 0.165, 0.08], // 1050 St. Louis Public Service: vermilion
      [0.05, 0.27, 0.16], // 1040 San Francisco Muni in the green of the 1950s
      [0.8, 0.46, 0.04], // 1052 Los Angeles Railway: orange yellow
      [0.17, 0.42, 0.3], // 1053 Brooklyn: green (its window band is grey)
      [0.05, 0.22, 0.16], // 1055 Philadelphia: dark green (red line at the belt)
      [0.82, 0.68, 0.08], // 1057 Cincinnati: lemon yellow (green lines)
      [0.27, 0.57, 0.41], // 1058 Chicago: mint green (orange belt)
      [0.82, 0.34, 0.06], // 1059 Boston Elevated: orange
      [0.42, 0.45, 0.48], // 1060 Philadelphia 1938: silver grey
      [0.72, 0.11, 0.09], // 1061 Pacific Electric: red
      [0.06, 0.22, 0.14], // 1062 Louisville: green (cream point on the front)
      [0.82, 0.66, 0.05], // 1063 Baltimore: yellow
      [0.62, 0.64, 0.65], // 1070 Newark: grey white (blue belt)
      [0.8, 0.52, 0.03], // 1071 Minneapolis-St. Paul: chrome yellow (green roof)
      [0.5, 0.6, 0.52], // 1073 El Paso and Juarez: pale green (red belt)
      [0.31, 0.08, 0.09], // 1074 Toronto: maroon
      [0.74, 0.4, 0.08], // 1075 Cleveland: orange brown
      [0.12, 0.45, 0.48], // 1076 Washington: blue green (coral belt)
      [0.05, 0.12, 0.1], // 1077 Birmingham: green black (red belt)
      [0.4, 0.43, 0.2], // 1078 San Diego: olive green
    ].map((c, i) => [c[0], c[1], c[2] + 2 * PCC[i]]), // blue brings the number along (../../assets.js), so that every car is lettered with its own
  },
  lrv: {
    family: 'rail', kind: 'rail', label: 'Muni Metro train', length: 22.86, width: 2.65, height: 3.51, radius: 0.31, sign: true,
    sections: [{ guides: [-LRV, LRV], ends: [-7.73, LRV], wheels: [...axles([-LRV], 0.95, 0.7525, 0.31), ...axles([LRV], 0.95, 0.7525, 0.31).map(w => ({ ...w, front: false }))] }, { guides: [-LRV, LRV], ends: [-LRV, 7.73], wheels: axles([LRV], 0.95, 0.7525, 0.31).map(w => ({ ...w, front: false })) }],
    couple: 8.055, // two cars in a train: distance from the last guide of the first to the first guide of the second; either car may stand either way round. Alone or in front, the car shows its lamps at both ends
    doors: lrvDoors, driver: [0, 0, 1.42, -6.56, 0], seats: lrvSeats, stands: lrvStands, lamps: { front: [[0.48, 1.05, -7.36, 0.15]], rear: [[0.48, 1.1, 7.36, 0.12]] },
  },
  milan: {
    family: 'rail', kind: 'rail', label: 'F line streetcar from Milan', length: 13.89, width: 2.42, height: 3.71, radius: 0.33,
    sections: [{ guides: [-3.64, 3.64], ends: [-6.95, 6.94], wheels: axles([-3.64, 3.64], 0.8125, 0.7525, 0.33) }],
    doors: [
      { section: 0, side: 1, z: -5.613, width: 1.35, leaves: [pair([1.08, 0.737, -4.91, 0.226], [1.08, 0.737, -4.91, -1.345], 0), pair([1.001, 0.737, -5.251, 0.226], [1.403, 0.737, -5.065, 1.797], 1), pair([0.766, 0.737, -6.275, 0.226], [0.766, 0.737, -6.275, 1.797], 2), pair([0.844, 0.737, -5.933, 0.226], [1.124, 0.737, -6.277, -1.345], 3), ...boards([[0.989, 0.48, -5.613, 0.226], [0.891, 0.572, -5.59, 0.226]], [[0.755, 0.62, -5.559, 0.226], [0.999, 0.425, -5.615, 0.226]])] },
      { section: 0, side: 1, z: 0, width: 1.35, leaves: [pair([1.103, 0.79, 0.745, 0], [1.103, 0.79, 0.745, -1.571], 4), pair([1.103, 0.79, 0.372, 0], [1.476, 0.79, 0.667, 1.571], 5), pair([1.103, 0.79, -0.745, 0], [1.103, 0.79, -0.745, 1.571], 6), pair([1.103, 0.79, -0.372, 0], [1.476, 0.79, -0.667, -1.571], 7)] },
      { section: 0, side: 1, z: 5.612, width: 1.35, leaves: [pair([1.079, 0.737, 4.91, -0.23], [1.079, 0.737, 4.91, 1.341], 12), pair([1, 0.737, 5.251, -0.23], [1.402, 0.737, 5.065, -1.8], 13), pair([0.761, 0.737, 6.273, -0.23], [0.761, 0.737, 6.273, -1.8], 10), pair([0.84, 0.737, 5.932, -0.23], [1.119, 0.737, 6.277, 1.341], 11), ...boards([[0.986, 0.48, 5.612, -0.23], [0.889, 0.572, 5.589, -0.23]], [[0.752, 0.62, 5.557, -0.23], [0.996, 0.425, 5.614, -0.23]])] },
    ],
    driver: [0, -0.12, 1.5, -6.02, 0], seats: [...bench(1, [-4.66, -3.42, -2.13, -0.8], [2, 2, 2]), ...bench(1, [0.8, 2.13, 3.42, 4.66], [2, 2, 2]), ...bench(-1, [-4.66, -3.42, -2.13, -0.76, 0.8, 2.13, 3.42, 4.66], [2, 2, 3, 3, 3, 2, 2])],
    stands: [[0.12, -4.3, 0.3], [-0.2, -3.7, 2.9], [0.2, -2.9, 1.5], [-0.15, -2.1, -1.4], [0.15, -1.3, 0.2], [-0.1, -0.45, -1.6], [0.35, 0.35, -1.5], [0.1, 1.2, 3.0], [-0.15, 2.0, 1.4], [0.2, 2.9, -0.2], [-0.1, 3.9, 0.1], [-0.55, 5.0, -1.3], [0, 5.5, -1.7], [-0.35, 6.0, 0.1], [0.3, 6.1, 1.2]].map(([x, z, yaw]) => [0, x, r2(0.835 + rise(z)), z, yaw]),
    lamps: { front: [[0, 1.128, -6.79, 0.085]], rear: [[0.622, 1.298, 6.56, 0.033]] },
    poles: [{ section: 0, at: [0, 3.6, 2.94], pitch: -0.5166, yaw: 0 }], poleLength: 4, // the shoe touches a wire 5.65 m over the rails
    // No surface of these cars takes the tint as its colour: [livery, fleet number, 0]. Livery 0 is yellow and white
    paint: [[0, 1807, 0], [0, 1811, 0]],
  },
  calcar: {
    family: 'rail', kind: 'rail', label: 'California Street cable car', length: 9.22, width: 2.45, height: 3.32, radius: 0.28,
    sections: [{ guides: [-2.96, 2.96], ends: [-4.61, 4.61], wheels: axles([-2.96, 2.96], 0.79, 0.5685, 0.28) }],
    // No doors: people get on between the benches and the cabin, on either side of either end. The gripman stands at his levers in front, so `driver` is a place on the floor (y counted as for a seat) and driverStands says so.
    doors: [-1.98, 1.98].flatMap(z => [1, -1].map(side => ({ section: 0, side, z, width: 0.72, leaves: [] }))), driver: [0, 0, 1.215, -2.64, 0], driverStands: true,
    seats: [...[1, -1].flatMap(side => [1, -1].flatMap(end => [0, 1, 2, 3, 4].map(i => [0, 0.61 * side, 1.205, r2(end * (2.55 + i * 0.412)), -side * Math.PI / 2]))), ...[1, -1].flatMap(side => [-3, -2, -1, 0, 1, 2, 3].map(i => [0, 0.79 * side, 1.205, r2(i * 0.447), side * Math.PI / 2]))],
    // aisle of the cabin; on the boards outside, holding on to the poles
    stands: [...[[0.08, -1.22, 0.3], [-0.1, -0.62, 2.8], [0.06, 0.05, 0.1], [-0.08, 0.66, 3.0], [0.1, 1.24, 0.2]].map(([x, z, yaw]) => [0, x, 0.765, z, yaw]), ...[1, -1].flatMap(side => [-3.98, -2.86, 2.92, 3.9].map((z, i) => [0, 1.17 * side, 0.407, z, r2(side * [1.2, 1.75, 1.5, 0.9][i])]))],
    lamps: { front: [[0, 1.03, -4.47, 0.06]], rear: [[0.93, 0.512, 4.43, 0.026]] },
    // Livery 0, maroon, white and light blue, with the fleet number: [livery, number, 0]. Cars 49 to 60; 55 wears other colours
    paint: [59, 57, 58, 60, 49, 50, 51, 52, 53, 54, 56].map(n => [0, n, 0]),
  },
};
