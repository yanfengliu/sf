// The four ways down at 16th and 24th Street Mission: wide holes in small plazas, each with one moving stair on the left and two flights beside it, between sloping walls of concrete.
// Measured in the laser points of 2023 along their own axes (every half metre across, every metre along): axis, first step, lanes, landing, depth, outline.
// Own axes as in plan.js: 0 is the first step of the flights, u runs down, v to the right hand of somebody walking down.
import { SLOPE, WALL, place, street } from './plan.js';
// left, right: the hole's outer edges; end: outer end in the middle; side: where the end stands at the two edges (arc); lanes: [moving stair], [flight], [flight] from v to v; first: where the moving stair begins; rest: depth and length of the landing; base: height of the wall under the railing
export const PLAZAS = {
  sixteenth: [
    { name: 'SW', shape: 'arc', x: -17.0, z: 4076.77, turn: 316.5, y: 10.76, along: -0.034, across: -0.0084, left: -4.6, right: 4.6, end: 13.3, side: 12.0, lanes: [[-3.05, -1.4], [-0.75, 1.05], [1.7, 3.4]], first: 1.5, rest: [2.89, 1.25], floor: 5.78, base: 0.45, rail: 'panels' },
    { name: 'NE', shape: 'square', x: 42.19, z: 4019.74, turn: 176.5, y: 10.0, along: -0.0024, across: 0.0078, left: -4.5, right: 4.55, end: 10.0, side: 10.0, lanes: [[-2.95, -1.3], [-0.7, 1.3], [1.8, 3.35]], first: 2.1, rest: [2.72, 1.1], floor: 5.78, base: 0.3, rail: 'panels' },
  ],
  twentyfourth: [
    { name: 'SW', shape: 'circle', x: 99.96, z: 5496.47, turn: 307.5, y: 23.07, along: -0.0207, across: -0.0181, left: -3.75, right: 3.85, end: 13.6, side: 12.4, middle: [6.0, 0.05], r: 7.6, bed: 2.65, lanes: [[-3.0, -1.55], [-0.8, 0.95], [1.65, 3.0]], first: 1.9, rest: [2.89, 1.3], floor: 5.78, base: 0.65, rail: 'pickets' },
    { name: 'NE', shape: 'square', x: 159.74, z: 5437.71, turn: 176.5, y: 22.48, along: 0.0028, across: 0.0047, left: -4.75, right: 4.35, end: 10.15, side: 10.15, lanes: [[-3.35, -1.7], [-1.1, 0.8], [1.3, 2.85]], first: 1.65, rest: [2.89, 1.2], floor: 5.78, base: 0.4, rail: 'pickets' },
  ],
};
export const WIDE = Object.entries(PLAZAS).flatMap(([station, L]) => L.map(e => ({ station, ...e })));
const lay = (e, P) => { const at = place(e); return P.map(([u, v]) => at(u, v)); };
// The closed end, d inside the outer face, from the left edge to the right one.
export function closed(e, d, n = 10) {
  if (e.shape === 'square') return [[e.end - d, e.left + d], [e.end - d, e.right - d]]; const a = e.left + d, b = e.right - d, out = [];
  for (let i = 0; i <= n; i++) { const v = a + (b - a) * i / n; if (e.shape === 'circle') { const [m, w] = e.middle, r = e.r - d; out.push([m + Math.sqrt(r * r - (v - w) ** 2), v]); } else { const s = (v - (e.left + e.right) / 2) / ((e.right - e.left) / 2); out.push([e.end - d - (e.end - e.side) * s * s, v]); } } return out;
}
// The line of the railing, d inside the outer face, from the front on the left round the end to the front on the right.
export function rim(e, d, n = 10) {
  if (e.shape !== 'circle') return [[0, e.left + d], ...closed(e, d, n), [0, e.right - d]]; const [m, w] = e.middle, r = e.r - d, a = Math.asin((e.left - w) / r), b = Math.asin((e.right - w) / r), out = [], k = n * 3, A = -Math.PI - a, B = Math.PI - b; for (let i = 0; i <= k; i++) { const t = A + (B - A) * i / k; out.push([m + r * Math.cos(t), w + r * Math.sin(t)]); } return out;
}
// The two sunken beds of the round court, beside the flights.
export function beds(e, d, n = 12) { const [m, w] = e.middle, r = e.r - d; return [-1, 1].map(s => { const v = s < 0 ? e.left : e.right, t = Math.asin((v - w) / r), a = s < 0 ? -Math.PI - t : t, b = s < 0 ? t : Math.PI - t; return Array.from({ length: n + 1 }, (_, i) => { const q = a + (b - a) * i / n; return [m + r * Math.cos(q), w + r * Math.sin(q)]; }); }); }

// The plazas themselves (lot lines) and what they are paved with: a chequer of light and dark grey (photograph of the south-west corner of 16th Street), pale slabs, brown brick (guessed after photographs of 2012).
const CHEQUER = { stone: 'concrete', colour: '#5e6064', other: '#3f4247', share: 0.5, size: [1.3, 1.3], joint: 0.012, bond: 'stack', vary: 0.1 }, SLABS = { stone: 'concrete', colour: '#75716a', size: [0.92, 0.92], joint: 0.01, bond: 'stack', vary: 0.12 }, BRICK = { stone: 'brick', bond: 'running', colour: '#675a51', other: '#584d46', share: 0.3, vary: 0.25 };
const SITE = {
  'sixteenth SW': [[[-26, 4088.7], [-28.4, 4059], [1.9, 4056.5], [4.4, 4086.2]], CHEQUER], 'sixteenth NE': [[[22.6, 4007.4], [48.5, 4005.3], [50.3, 4028.1], [24.5, 4030.2]], SLABS],
  'twentyfourth SW': [[[90.7, 5478.3], [118.7, 5476], [121.1, 5505.2], [93.1, 5507.5]], BRICK], 'twentyfourth NE': [[[139.7, 5424.1], [165.5, 5422], [168, 5452.3], [142.2, 5454.5]], BRICK],
};
const dark = { stone: 'concrete', colour: '#5f5d58', size: 0 }, LOW = 5.95;
export const areas = WIDE.flatMap(e => {
  const V = place(e), y = (u, v, d = 0) => [...V(u, v), +(street(e, u, v) - d).toFixed(3)], key = `${e.station} ${e.name}`, a = e.left + WALL, b = e.right - WALL, u1 = (LOW - 0.24) / SLOPE, w = Math.max(-e.left, e.right) + 0.04, u0 = e.side - 0.9, [site, pave] = SITE[key], u2 = e.end + 2.6, inner = closed(e, WALL), short = e.end - WALL < u1, last = short ? e.end - WALL : u1, fall = (u, v) => y(u, v, 0.24 + SLOPE * u + u * e.along);
  return [
    { name: key + ', plaza', ring: site, pave }, { name: key + ', plaza over the passage', ring: lay(e, [[u0, -w], [u2, -w], [u2, w], [u0, w]]), y: [y(u0, -w), y(u0, w), y(u2, w), y(u2, -w)], hang: 0.3, melt: { line: lay(e, [[u0, -w], [u2, -w], [u2, w], [u0, w]]), wide: 1 }, pave, edge: dark },
    ...(e.shape === 'circle' ? beds(e, WALL).map((P, i) => ({ name: key + `, bed ${i + 1}`, clip: true, ring: lay(e, P), y: [y(0, 0, e.bed), y(12, 0, e.bed), y(6, 6, e.bed)], pave: 'mulch', edge: { stone: 'concrete', colour: '#6b665d', size: 0 } })) : []),
    { name: key + ', flight', clip: true, ring: lay(e, [[0, a], [last, a], [last, b], [0, b]]), y: [fall(0, a), fall(0, b), fall(last, b), fall(last, a)], pave: dark, edge: dark },
    ...(short ? [] : [{ name: key + ', foot', clip: true, ring: lay(e, [[u1 - 0.02, a], ...inner, [u1 - 0.02, b]]), y: [y(u1, a, LOW), y(u1, b, LOW), y(e.end, 0, LOW)], pave: dark, edge: dark }]),
  ];
});
export const drop = WIDE.map(e => ({ ring: SITE[`${e.station} ${e.name}`][0], what: ['steps', 'paths', 'lots', 'pits', 'drives'] }));
// What nobody walks through, and for everybody who has to know of the holes: as barred() and HOLES of plan.js.
export const barred = e => [lay(e, e.shape === 'circle' ? rim(e, 0, 6) : [[0.3, e.left], ...closed(e, 0, 6), [0.3, e.right]])];
export const HOLES = WIDE.map(e => ({ station: e.station, name: e.name, ring: barred(e)[0], top: [...place(e)(-0.6, 1), +street(e, -0.6, 1).toFixed(2), e.turn] }));
export const CLEAR = WIDE.flatMap(e => e.shape === 'circle' ? [{ at: place(e)(...e.middle), r: e.r + 0.3 }, { at: place(e)(-0.8, 0), r: 3.4 }] : Array.from({ length: 5 }, (_, i) => ({ at: place(e)(-0.6 + (e.end - 2.4) * i / 4, 0), r: 4.7 })));
// Shrubs and trees of the city's list that stand in the holes and on the steps to sit on (trees.js).
export const NOTREES = WIDE.map(e => [...place(e)(e.shape === 'circle' ? 6 : (e.end + 0.6) / 2, 0), e.shape === 'arc' ? 8.8 : e.shape === 'circle' ? 8.2 : 7.4]);
