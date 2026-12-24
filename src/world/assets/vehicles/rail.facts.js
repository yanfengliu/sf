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
    ],
  },
  lrv: { family: 'rail', kind: 'rail', label: 'Muni Metro train', length: 22.86, width: 2.65, height: 3.5, radius: 0.33, sign: true, sections: [{ guides: [-3.75, 3.75], ends: [-7.65, 3.7], wheels: [] }, { guides: [-3.75, 3.75], ends: [-3.7, 7.65], wheels: [] }], doors: [], driver: [0, -0.5, 1.1, -6.6, 0], seats: [], stands: [], lamps: { front: [], rear: [] } },
};
