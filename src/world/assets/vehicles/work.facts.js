// Vehicles of the city's work. Numbers only, no geometry: work/plan.js says where they were measured.
const wheels = (z, y, x, front) => [1, -1].map(g => ({ x: g * x, y, z, side: front ? g : -g, front })); // one mesh for all: `side` says where its +x face looks, the outer one of the twins shows the street its other face, the deep dish
export const TRUCKS = {
  // low cab over the front axle, box of 18 feet with a roll-up door; two doors hinged in front, one seat for the driver, two beside it
  boxtruck: { family: 'work', kind: 'truck', label: 'Box truck', length: 7.80, width: 2.62, height: 3.49, radius: 0.402, paint: [[0.80, 0.80, 0.78], [0.86, 0.86, 0.85], [0.74, 0.75, 0.75], [0.12, 0.22, 0.42], [0.62, 0.64, 0.66], [0.55, 0.10, 0.09]],
    sections: [{ guides: [-2.235, 2.235], ends: [-3.47, 4.33], wheels: [...wheels(-2.235, 0.402, 0.833, true), ...wheels(2.235, 0.402, 0.9505, false)] }],
    doors: [1, -1].map((sg, leaf) => ({ section: 0, side: sg, z: -2.590, width: 1.10, leaves: [{ leaf, shut: [sg * 0.965, 0, -3.140, 0], open: [sg * 1.000, 0, -3.160, sg * 1.13] }] })),
    driver: [0, -0.53, 1.23, -2.405, 0], seats: [[0, 0.62, 1.23, -2.405, 0]], stands: [], lamps: { front: [[0.775, 0.833, -3.290, 0.05]], rear: [[1.055, 0.800, 4.085, 0.052], [0.900, 0.800, 4.085, 0.052]] } },
};
