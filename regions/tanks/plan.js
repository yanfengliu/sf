// The tanks of the city. The survey calls them buildings, and the rules gave them windows.
// Places, sizes and heights: laser scan of 2023 (measure.mjs, and by eye in tools/scanpic.mjs where trees hang over them). Colours: aerial picture of 2022; the walls are guessed from the roofs.
// x, z, r the circle; low the lowest ground around it, g the ground; eave the top of the wall, half the roof half way in, mid its middle: metres above the sea.
const t = (x, z, r, low, g, eave, half, mid, wall, top, more) => ({ x, z, r, low, g, eave, half, mid, wall, top, ...more });
export const GROUPS = {
  mclaren: [t(84.6, 9275.4, 19.9, 128.5, 128.6, 141, 141.55, 141.9, 0x929c88, 0xa0aa97, { ladder: -1.05, vent: 1 }), t(108, 9234.1, 19.9, 128.5, 128.6, 141.05, 141.55, 141.9, 0x929c88, 0xa6ae97, { ladder: 2.1, vent: 1 })],
  forest: [t(-4177, 5923.2, 6.7, 239, 239.6, 248, 248.4, 248.9, 0x4a8582, 0x55928e, { ladder: 0.3, vent: 1 }), t(-4164.7, 5932.8, 6.45, 239.5, 239.9, 248.3, 248.45, 248.6, 0x8a9484, 0x98a191, { ladder: -1.9, vent: 1, rail: 1 })],
  glenview: [t(-2945.4, 5929, 6.85, 192.6, 193.2, 201.7, 203.1, 203.65, 0xb9bab3, 0xd4d7d6, { ladder: 1.2 }), t(-2931.5, 5934, 6.85, 192.9, 193.3, 201.7, 203.1, 203.65, 0x968d82, 0x9a8f84, { ladder: 1.9 })],
  amazon: [t(-689.1, 10420.6, 9.55, 125.5, 125.8, 134.7, 135.05, 135.3, 0xc4bfa3, 0xcfcaae, { ladder: -0.36, vent: 1 })],
  clarendon: [t(-3247.7, 4854.8, 5.2, 267.1, 267.3, 275.3, 275.42, 275.5, 0x958a7d, 0x887b6f, { ladder: 2.6, rail: 1, hatch: [[-3.4, 0.6, 0.9, 0.9], [0.2, -1.2, 0.9, 0.9], [3, 0.4, 0.9, 0.9]] })],
  ocean: [t(-7353.9, 8350.2, 5.2, 12.4, 12.7, 27.4, 27.55, 27.7, 0xd3d6d6, 0xdadddd, { band: [26.8, 28.05, 5.5], stair: [2.75, 3.3], vent: 1 })],
  island: [
    t(4507.3, -941.4, 12.5, 74.6, 75.5, 87.3, 87.35, 87.5, 0x84917c, 0x7f957f, { rail: 1, hatch: [[-8.1, -1.8, 1.8, 3], [0.2, 0.2, 1.4, 3], [8, 2.2, 3.6, 3.6], [-2.7, 8.6, 3.8, 1.8]], round: [[-5.2, 3], [5.2, -3.2]], ladder: 1.82 }),
    t(4536.3, -943.2, 12.5, 74.6, 75.5, 87.3, 87.35, 87.5, 0x84917c, 0x7f957f, { rail: 1, hatch: [[-3.9, -7.1, 1.6, 3], [0, 0.4, 1.5, 3.2], [3.4, 7.6, 3.8, 3.8], [-8.3, 3.7, 3.4, 1.8]], round: [[-5.8, -2], [5.9, 1.9]], ladder: 2.56 }),
    t(4562, -929.6, 12.5, 74.6, 75.4, 87.3, 87.35, 87.5, 0x84917c, 0x7f957f, { rail: 1, hatch: [[2, -8.1, 3, 1.6], [-8.6, -3.5, 1.7, 3.2], [-0.6, 0.3, 3, 1.5], [-3.1, 7.6, 3.8, 3.8]], round: [[-2.9, -5.5], [2.6, 5.4]], ladder: 3.38 }),
  ],
  pier90: [[3447.4, 6189, 6.55], [3463.3, 6201.8, 6.55], [3461.1, 6174, 6.6], [3445.2, 6161.4, 6.55], [3460, 6160, 6.55], [3462.2, 6187.9, 6.5], [3448.6, 6203, 6.55], [3446.5, 6175.1, 6.45], [3464.6, 6216.2, 6.2, 1], [3449.6, 6217.5, 6.15, 1]].map(([x, z, r, pale], k) => t(x, z, r, 2.4, 3, pale ? 12.4 : 12.05, pale ? 12.75 : 12.35, pale ? 13 : 12.55, pale ? 0xa7978c : 0x94796c, pale ? 0xb09c94 : [0x7a5d55, 0x76594f, 0x806259][k % 3], { rust: 1 }))
    .concat([[3430.9, 6190.7, 2.4], [3437.1, 6189.9, 2.35], [3472.6, 6186.4, 1.9], [3472.8, 6190.9, 1.9], [3453.1, 6167.3, 2.4, 10.3]].map(([x, z, r, h = 12.6]) => t(x, z, r, 2.4, 3, h, h + 0.15, h + 0.25, 0x9d8a7d, 0x86695f, { rust: 1 }))),
};
export const CATWALKS = [[3440.2, 6156.6, 3446.6, 6212.2], [3455.8, 6155.4, 3460.2, 6196.2], [3443.4, 6177.4, 3456.4, 6177], [3445.4, 6201.8, 3457.8, 6201.4]]; // over the tanks of Pier 90, 13 m above the sea

// The digesters of the Southeast Treatment Plant: x, z, ground, cover, the direction of the walkway from the rim to the middle.
export const DIGESTERS = [
  [2431.9, 6819.5, 6.5, 'salmon', [81, 13]], [2465.9, 6813.8, 6.4, 'salmon', [-70, 43]], [2484.4, 6842.7, 6.5, 'salmon', [-64, 49]], [2464.4, 6871, 6.7, 'moat', [18, -76]], [2430.8, 6863.3, 6.4, 'dome', null],
  [2406.6, 6897.9, 6.7, 'white', [0, 80]], [2424.9, 6926.8, 6.8, 'white', [-76, -27]], [2365.7, 6913.7, 6.4, 'salmon', [82, 2]], [2371.6, 6947.7, 6.7, 'salmon', [79, -11]], [2405.3, 6955.1, 7.2, 'salmon', [-58, -38]],
];
export const HOUSES = [[2453.4, 6842], [2394.4, 6926]]; // the two control houses between them, 11.4 m from their middle to the wall; the rules build them
export const DRUM = { r: 15.72, rim: 13.4, low: 5.4 };

export const BASINS = [{ x: 4342.6, z: -3247.6, r: 18.6, low: 3, rim: 6.95, water: 6.42, bridge: [0.324, -0.946] }, { x: 4345, z: -3210, r: 8, low: 3, rim: 5.02, water: 4.45, arm: [-0.89, 0.456] },
  { x: 4353.8, z: -3188.4, r: 9, low: 3, rim: 16.02, bed: 14.7 }]; // a trickling filter: the water rains from turning arms on a bed of plastic honeycomb, open at the top
export const TOWER = { x: -356.5, z: 8698.05, low: 152.9, g: 153.4 };
