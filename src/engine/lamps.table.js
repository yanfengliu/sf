// What the light of street lamps (lamps.js) and the helper that prepares it (../world/things/lamps.job.js) have to agree on.
export const GRID = { x0: -9600, z0: -3600, cell: 16, n: 960 }, REACH = 38, WAYS = 64;
// Colours: 3000 K of the city's own, 4000 K on the power company's wooden poles, old sodium, 2700 K in historic glass, white.
export const KELVIN = [[1.70, 0.86, 0.32], [1.36, 0.94, 0.56], [2.25, 0.70, 0.03], [1.82, 0.83, 0.25], [1.05, 0.99, 0.95]];
// Every lamp has its own light cell, which switches it on when it gets dark enough: between 2.4 and 4.4 degrees of sun below the horizon. foot: where its post stands. The same sum in both languages.
// One in twenty of the lamps on wooden poles still is of the old orange kind.
const hashOf = (x, z) => { let q = (Math.imul(Math.floor(x * 4 + 0.5), 73856093) ^ Math.imul(Math.floor(z * 4 + 0.5), 19349663)) >>> 0; q = Math.imul(q ^ (q >>> 13), 1274126177) >>> 0; return q ^ (q >>> 16); };
export const cellOf = (x, z) => -2.4 - (hashOf(x, z) & 255) / 255 * 2, isOld = (x, z) => (hashOf(x, z) >>> 8 & 255) < 13;
// The light a whole neighbourhood throws back: how much lamp light falls on every square metre, in squares of 64 m, kept as the root of its share of FULL lux.
export const AROUND = { cell: 64, n: GRID.n * GRID.cell / 64, full: 90 };
export const PHOTOCELL = /* glsl */`
#ifndef PHOTOCELL
#define PHOTOCELL
uniform float uDusk;
float lampOn(float at) { return smoothstep(at + 0.10, at - 0.10, uDusk); }
uint lampHash(vec2 foot) { ivec2 f = ivec2(floor(foot * 4.0 + 0.5)); uint q = uint(f.x * 73856093) ^ uint(f.y * 19349663); q = (q ^ (q >> 13)) * 1274126177u; return q ^ (q >> 16); }
float lampOn(vec2 foot) { return lampOn(-2.4 - float(lampHash(foot) & 255u) / 255.0 * 2.0); }
bool lampOld(vec2 foot) { return ((lampHash(foot) >> 8) & 255u) < 13u; }
#endif
`;
// How a lamp shares out its light. c: 1 straight down, -1 straight up. q: 1 where its arm points, -1 behind it.
//   0 flat glass under a hood (LED and cobra heads): most of it along the street, little behind, next to nothing above; some leaves level or a little upwards, because arms and streets tilt and glass gets dirty: that is what is seen of them from a hill or across the bay
//   1 globes and acorns   2 lanterns under a roof   3 pendants with a glass drop
export const spread = (cls, c, q) => { const s = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, m = (a, b, t) => a + (b - a) * t; return cls === 0 ? (0.42 + 0.58 * s(0.97, 0.5, c)) * s(0.03, 0.26, c) * m(0.3, 1, s(-0.75, 0.25, q)) * (1 - 0.25 * Math.max(q, 0)) + 0.010 + 0.030 * s(-0.35, 0.05, c) : cls === 1 ? m(0.22, 1, s(-0.92, -0.1, c)) * m(1, 0.45, s(0.75, 1, c)) : cls === 2 ? s(-0.55, 0, c) * m(1, 0.4, s(0.75, 1, c)) + 0.01 : s(-0.28, 0.22, c) * (0.6 + 0.4 * s(0.95, 0.5, c)) + 0.02; };
