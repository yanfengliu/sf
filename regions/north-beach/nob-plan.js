// The top of Nob Hill between Sacramento and Pine Street: forecourts, lawns and plants of the Fairmont and the Mark Hopkins, measured in the laser scan of 2023. Frame of the Fairmont: x east along California Street, z south along Mason Street.
// Only numbers: ground.js, trees.js and famous.js read this file at the start of the page.
const T = 0.16389, c = Math.cos(T), s = Math.sin(T);
export const fairmont = (x, z) => [+(815 + x * c + z * s).toFixed(2), +(1010 - x * s + z * c).toFixed(2)];
export const hopkins = (x, z) => [+(825 + x * c + z * s).toFixed(2), +(1114 - x * s + z * c).toFixed(2)];
const F = L => L.map(p => fairmont(...p)), M = L => L.map(p => hopkins(...p));
export const areas = [
  { name: 'Drive of the Fairmont', ring: F([[-39.3, -24.6], [-29, -24.6], [-25.5, -23], [-23.2, -16], [-23.2, 13.8], [-39.3, 13.8]]), pave: 'asphalt', only: 'lot' },
  { name: 'Walk beside the Fairmont', ring: F([[-39.3, -40.2], [-22.6, -40.2], [-22.6, -36.4], [-39.3, -36.4]]), pave: 'concrete', only: 'lot' },
  { name: 'Lawn before the Fairmont', ring: F([[-39.7, -36.2], [-26.4, -36.2], [-26.4, -30], [-30.5, -26.4], [-33, -25.4], [-37.6, -25.4], [-39.7, -26.6]]), pave: 'lawn', only: 'lot' },
  { name: 'Lawn before the Fairmont', ring: F([[-39.7, 15.6], [-37.8, 14.4], [-31.5, 14.4], [-27.9, 18.5], [-27.9, 29.4], [-39.7, 29.4]]), pave: 'lawn', only: 'lot' },
  { name: 'Lawn before the Fairmont', ring: F([[-39.7, -46.2], [-25.6, -46.2], [-25.6, -40.5], [-39.7, -40.5]]), pave: 'lawn', only: 'lot' },
  { name: 'Beds beside the Fairmont', ring: F([[-26.4, -36.2], [-22.6, -36.2], [-20.6, -30], [-20.6, -16.4], [-25.8, -16.4], [-25.8, -23], [-29.6, -26.6], [-26.4, -30]]), pave: 'mulch', only: 'lot' },
  { name: 'Beds beside the Fairmont', ring: F([[-31.5, 14.4], [-20.6, 14], [-22.6, 19.6], [-27.9, 19.6], [-27.9, 18.5]]), pave: 'mulch', only: 'lot' },
  { name: 'Walk to the Fairmont', ring: F([[-39.7, 29.6], [-22.6, 29.6], [-22.6, 35.4], [-39.7, 35.4]]), pave: 'concrete', only: 'lot' },
  { name: 'Forecourt of the Mark Hopkins', ring: M([[-31.65, -35.4], [-31.65, -15], [-22, -15], [-5.6, -31.6], [-5.6, -33.2], [-11.2, -36.6], [-11.2, -41.65], [-25.6, -41.65]]), y: 87.25, pave: { stone: 'brick', bond: 'herringbone', colour: '#61453d', other: '#4f3a34', share: 0.4, vary: 0.5, grout: '#4a433c' } },
  { name: 'Bank beside the Mark Hopkins', ring: M([[-31.7, -14.8], [-31.7, 26.4], [-28.4, 26.4], [-28.4, -14.8]]), pave: 'mulch', only: 'lot' },
];
// The forecourt of the Mark Hopkins has a wall with a balustrade of its own (mark-hopkins.js) where the rules put a plain wall and a fence between sidewalk and yard.
export const drops = [{ ring: M([[-33.5, -44], [-33.5, -14], [-24, -14], [-7, -31], [-7, -36.5], [24, -36.5], [24, -44]]), what: ['rails', 'lots'] }, { ring: F([[-41, -48], [-41, 36.5], [-23.5, 36.5], [-23.5, -48]]), what: ['rails', 'lots'] }];
// Species: [x, z, height, radius of the crown, height of the foot where it stands on a terrace].
const PLANTS = {
  yew: [[-35.5, -29.4, 8.9, 2.5], [-35.7, 18.8, 9.8, 2.4], [-29.2, 25.4, 7.6, 1.15]],
  shrub: [[-30, -28.7, 3.9, 1.5], [-29.2, -26, 2.9, 1.5], [-27.2, -24.6, 3, 1.5], [-26, -22.2, 3.3, 1.5], [-24.6, -20.4, 3.4, 1.5], [-24, -18.2, 4.2, 1.4], [-24.4, -31.6, 2.9, 1.1], [-24.8, -36, 1.2, 0.9], [-24.6, -42, 1.9, 1], [-24.6, -44.6, 1.9, 1], [-30.6, 15.6, 5.6, 1.6], [-28, 16.8, 6, 1.8], [-25.8, 17.6, 4.6, 1.5], [-23.4, 16, 3.2, 1.3], [-25, 31.4, 2, 1.1], [-24.6, 34, 3.6, 1.1]],
  phoenix: [[73.7, -8, 10.6, 3.9, 88.5], [73.5, 7.3, 14.8, 4, 88.5], [78.9, 5.8, 12.8, 4.1, 88.5]],
  broadleaf: [[79.2, -20.2, 7, 4.3, 88.4], [68, -20.6, 3.9, 3.1, 88.4]],
};
const low = [...Array.from({ length: 9 }, (_, i) => [62.1, -8.8 + i * 1.45, 1.05, 0.75, 89.15]), ...Array.from({ length: 24 }, (_, i) => [85.5, 16 - i * 1.62, 0.7 + 0.35 * ((i * 7) % 5) / 4, 0.8, 89.05]), ...[44.6, 46.8, 49.3, 51.6, 54, 58.4, 60.6, 63.2].map((x, i) => [x, 26.3, 1 + 0.3 * (i % 3), 0.85, 87.8]), ...[44.5, 47, 49.6, 52, 54.2, 58.2, 60.8, 63.4, 66, 68.4].map((x, i) => [x, 34.8, 1 + 0.3 * ((i + 1) % 3), 0.85, 87.8]), ...[47.2, 49.6, 52, 59.8, 62.2, 64.6].map((x, i) => [x, 30.5, 1.1 + 0.25 * (i % 2), 0.85, 87.8]), [60.4, -21.6, 1.6, 1.6, 88.35], [57, -18.4, 1.3, 1.1, 88.3], [45, -20.6, 1.2, 1, 88.3]];
// Mark Hopkins: clipped cones behind the balustrades, hedges in the planters along California Street, two shaped trees beside the gate.
const HOPKINS = {
  yew: [...[-32.4, -29, -25.4, -21.8, -18.4].map(z => [-30.6, z, 1.3, 0.42, 87.25]), ...[-21.6, -18.2, -14.8].map(x => [x, -40.6, 1.3, 0.42, 87.25]), [-24.6, -16.2, 1.7, 0.5, 87.25], [-7.2, -33.9, 1.7, 0.5, 87]],
  juniper: [[-30.2, -33.6, 3, 0.9, 87.2], [-23.8, -40.2, 3, 0.9, 87.2]],
  shrub: [...[-12.6, -10.2, -7.4, -4.9, -2.1, 0.6, 3.2, 6, 8.5, 11.4].map((z, i) => [-30.1 + 0.4 * (i % 3 - 1), z, 1 + 0.35 * ((i * 5) % 4) / 3, 0.9]), ...[-4.6, -2.9, -1.2, 0.4, 1.8].map((x, i) => [x, -39.7, 1.5 + 0.3 * (i % 2), 1, 87.6]), ...[3.7, 5.6, 7.4, 9.3, 11.2].map((x, i) => [x, -39.7, 1.4 + 0.35 * ((i + 1) % 2), 1, 87]), ...[13.7, 15.8, 17.9, 20, 21.8].map((x, i) => [x, -39.7, 1.5 + 0.3 * (i % 2), 1, 85.5])],
};
export const trees = [...[...Object.entries(PLANTS), ['shrub', low]].map(e => [...e, fairmont]), ...Object.entries(HOPKINS).map(e => [...e, hopkins])].flatMap(([species, L, at]) => L.map(([x, z, h, r, y]) => ({ species, at: at(x, z), h: +h.toFixed(2), r, ...(y ? { y } : {}) })));
