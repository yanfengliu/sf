// Vehicles of the city's work. Numbers only, no geometry: work/plan.js says where they were measured.
const wheels = (z, y, x, front) => [1, -1].map(g => ({ x: g * x, y, z, side: front ? g : -g, front })); // one mesh for all: `side` says where its +x face looks, the outer one of the twins shows the street its other face, the deep dish
export const TRUCKS = {
  // low cab over the front axle, box of 18 feet with a roll-up door; two doors hinged in front, one seat for the driver, two beside it
  boxtruck: { family: 'work', kind: 'truck', label: 'Box truck', length: 7.80, width: 2.62, height: 3.49, radius: 0.402, paint: [[0.80, 0.80, 0.78], [0.86, 0.86, 0.85], [0.74, 0.75, 0.75], [0.12, 0.22, 0.42], [0.62, 0.64, 0.66], [0.55, 0.10, 0.09]],
    sections: [{ guides: [-2.235, 2.235], ends: [-3.47, 4.33], wheels: [...wheels(-2.235, 0.402, 0.833, true), ...wheels(2.235, 0.402, 0.9505, false)] }],
    doors: [1, -1].map((sg, leaf) => ({ section: 0, side: sg, z: -2.590, width: 1.10, leaves: [{ leaf, shut: [sg * 0.965, 0, -3.140, 0], open: [sg * 1.000, 0, -3.160, sg * 1.13] }] })),
    driver: [0, -0.53, 1.23, -2.405, 0], seats: [[0, 0.62, 1.23, -2.405, 0]], stands: [], lamps: { front: [[0.775, 0.833, -3.290, 0.05]], rear: [[1.055, 0.800, 4.085, 0.052], [0.900, 0.800, 4.085, 0.052]] } },
  // parcel van of 22 feet: aluminium body, short hood, two doors that slide back inside the walls, one seat
  stepvan: { family: 'work', kind: 'truck', label: 'Step van', length: 8.21, width: 2.43, height: 3.15, radius: 0.412, paint: [[0.80, 0.80, 0.78], [0.84, 0.83, 0.78], [0.68, 0.70, 0.71], [0.58, 0.64, 0.69], [0.76, 0.71, 0.58]],
    sections: [{ guides: [-2.285, 2.285], ends: [-3.37, 4.84], wheels: [...wheels(-2.285, 0.412, 1.0165, true), ...wheels(2.285, 0.412, 1.0235, false)] }],
    doors: [1, -1].map((sg, leaf) => ({ section: 0, side: sg, z: -1.488, width: 1.02, leaves: [{ leaf, shut: [sg * 1.140, 0, -1.488, 0], open: [sg * 1.140, 0, -0.613, 0] }] })),
    driver: [0, -0.52, 1.335, -1.50, 0], seats: [], stands: [], lamps: { front: [[0.726, 1.270, -3.330, 0.09]], rear: [[1.066, 1.545, 4.596, 0.05], [1.066, 1.395, 4.596, 0.05]] } },
  // rear loader on three axles: low cab ahead of the front axle, body of 25 cubic yards, tailgate with its hopper
  // the sedan of the car fleet as a cab: yellow, two of them white
  taxi: { family: 'work', kind: 'small', label: 'Taxi', length: 4.86, width: 1.83, height: 1.58, radius: 0.334, paint: [[0.87, 0.63, 0.07], [0.85, 0.64, 0.11], [0.88, 0.605, 0.05], [0.86, 0.86, 0.84]],
    sections: [{ guides: [-1.39, 1.39], ends: [-2.35, 2.51], wheels: [...wheels(-1.39, 0.334, 0.7752, true), ...wheels(1.39, 0.334, 0.7752, true).map(w => ({ ...w, front: false }))] }],
    doors: [1, -1].flatMap(g => [[-0.24, 1.02], [0.70, 0.72]].map(([z, width]) => ({ section: 0, side: g, z, width, leaves: [] }))),
    driver: [0, -0.37, 0.505, -0.23, 0], seats: [[0, 0.37, 0.505, -0.23, 0], [0, 0.36, 0.535, 0.58, 0], [0, -0.36, 0.535, 0.58, 0]], stands: [], lamps: { front: [[0.580, 0.698, -2.214, 0.025], [0.666, 0.706, -2.155, 0.025]], rear: [[0.759, 0.874, 2.298, 0.090], [0.472, 0.887, 2.416, 0.066]] } },
  garbage: { family: 'work', kind: 'truck', label: 'Garbage truck', length: 10.04, width: 2.54, height: 3.49, radius: 0.521, paint: [[0.80, 0.80, 0.78], [0.10, 0.22, 0.15], [0.10, 0.16, 0.30], [0.62, 0.64, 0.65], [0.13, 0.30, 0.20]],
    sections: [{ guides: [-2.595, 2.595], ends: [-4.40, 5.64], wheels: [...wheels(-2.595, 0.521, 1.075, true), ...wheels(1.935, 0.521, 1.085, false), ...wheels(3.255, 0.521, 1.085, false)] }],
    doors: [1, -1].map((sg, leaf) => ({ section: 0, side: sg, z: -3.510, width: 0.84, leaves: [{ leaf, shut: [sg * 1.150, 0, -3.905, 0], open: [sg * 1.195, 0, -3.925, sg * 1.15] }] })),
    driver: [0, -0.62, 1.50, -3.33, 0], seats: [[0, 0.62, 1.50, -3.33, 0]], stands: [], lamps: { front: [[0.998, 0.9365, -4.313, 0.08]], rear: [[1.128, 0.722, 5.450, 0.052], [0.984, 0.722, 5.450, 0.052], [1.020, 3.245, 4.095, 0.052]] } },
};
