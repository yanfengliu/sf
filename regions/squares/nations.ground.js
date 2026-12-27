// United Nations Plaza between Hyde and Market Street: red brick like Market Street beside it, a granite band on the axis of City Hall, beds of fine gravel round the rows of plane trees, the smooth floor of the skate plaza of 2023 and the rings where the fountain lies.
// Outlines from the aerial picture of May 2022; the skate plaza from the open map. u runs from the lantern of City Hall to the east, v to the south (the axes of ../civic-center/ground.js).
const A = 0.16511, C = Math.cos(A), S = Math.sin(A), P = (u, v) => [+(43.389 + u * C + v * S).toFixed(2), +(2465.57 - u * S + v * C).toFixed(2)], G = -9.46;
const box = (u0, v0, u1, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], disc = (u, v, r, n = 44) => Array.from({ length: n }, (_, i) => P(u + r * Math.cos(i / n * 2 * Math.PI), v + r * Math.sin(i / n * 2 * Math.PI)));
export const RING = [[405.5, 2362], [505, 2350], [517, 2345], [517, 2292], [546.5, 2292], [549, 2343], [572, 2341], [584, 2333], [601, 2317], [608, 2311], [619, 2321], [619, 2330], [600, 2349], [560, 2389], [520, 2429], [498, 2451], [485, 2440], [470, 2425], [430, 2432], [411, 2440], [408, 2400]];
const brick = { stone: 'brick', bond: 'herringbone', colour: '#8a6b60', other: '#73564d', share: 0.4, vary: 0.34, grout: '#6b625a', turn: G }, granite = { stone: 'granite', colour: '#a09c94', size: [0.6, 1.2], bond: 'running', turn: G }, gravel = { stone: 'gravel', colour: '#94846a' }, soil = { stone: 'soil' };
const bed = (name, u0, v0, u1, v1) => [{ name: name + ', rim', ring: box(u0 - 0.4, v0 - 0.4, u1 + 0.4, v1 + 0.4), clip: true, pave: granite }, { name, ring: box(u0, v0, u1, v1), clip: true, pave: gravel }];
export const areas = [
  { name: 'United Nations Plaza', ring: RING, only: 'raised', pave: { ...brick, bands: { every: 9.14, wide: 0.3, colour: '#96918a' } } },
  { name: 'Axis of City Hall', ring: box(372, -0.6, 500, 0.6), clip: true, pave: { ...granite, size: [1.2, 1.2] } },
  ...bed('Bed north-west', 383, -19.6, 424, -6.8), ...bed('Bed south-west', 376.5, 10.2, 429, 20.8), ...bed('Bed south-east', 441, 8, 481, 15.4),
  { name: 'Skate plaza', ring: box(439.5, -21.6, 481.5, -8.8), clip: true, pave: { stone: 'concrete', colour: '#9a968d', size: [3, 3], turn: G, vary: 0.2 } },
  ...[[451.3, -10.6], [465, -17.2], [471.3, -16.4], [477.8, -16.5]].map(([u, v]) => ({ name: 'Tree in the skate plaza', ring: disc(u, v, 0.9, 20), clip: true, pave: soil })),
  // the fountain of 1975, a sunken round of granite blocks: only its rings so far
  { name: 'Fountain, outer ring', ring: disc(519.4, -28.6, 17), clip: true, pave: { ...granite, size: [0.9, 0.9], bond: 'random' } }, { name: 'Fountain, brick ring', ring: disc(519.4, -28.6, 15.6), clip: true, pave: brick }, { name: 'Fountain, inner ring', ring: disc(519.4, -28.6, 9.2), clip: true, pave: { ...granite, colour: '#8f8a80', size: [0.7, 1.1], bond: 'random', vary: 0.5 } },
];
