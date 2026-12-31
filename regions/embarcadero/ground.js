// The middle of the Embarcadero: tracks in cobbles set wide apart in mortar, at the height of the street, between raised strips of concrete with the palms; high platforms at four stops; the promenade.
// Colours and joints after photographs of 2017 to 2020 (data/raw/photos/embarcadero), places in plan.js. The palm strips north of Folsom Street are North Beach's (regions/north-beach/ground.js) and lie on top of these beds.
import { PLAZA } from './plaza.plan.js';
import { BEDS, HIGH, SIDES, WALK } from './plan.js';
const ring = ([a, b]) => [...a, ...[...b].reverse()];
const COBBLES = { stone: 'cobble', colour: '#68635b', other: '#4f4c47', share: 0.42, vary: 0.8, size: [0.152, 0.108], joint: 0.026, grout: '#655e53', bond: 'running' }, CURB = { stone: 'granite', colour: '#8d8a83', size: [1.8, 0.5], bond: 'running' };
const SLABS = { stone: 'concrete', colour: '#9b958a', size: [1.22, 1.22] }, CONCRETE = { stone: 'concrete', colour: '#97928a', size: [1.52, 1.52] }, DECK = { stone: 'concrete', colour: '#a5a099', size: [1.52, 1.52] }, YELLOW = { stone: 'tile', colour: '#97742c', size: [0.61, 0.61], joint: 0.006, vary: 0.15 }, FACE = { stone: 'concrete', colour: '#8f8a80', size: 0 };
// The plaza before the cruise terminal.
const PLATE = { stone: 'concrete', colour: '#75736e', size: [2.44, 2.44], turn: 6.3 }, PALE = { stone: 'concrete', colour: '#94928b', size: [2.44, 2.44], turn: 6.3 }, EARTH = { stone: 'soil', colour: '#4a3b2a' };
const block = ([x, z, l, w, turn = 6.3]) => { const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + c * u * l / 2 - s * v * w / 2, z + s * u * l / 2 + c * v * w / 2]); };
const DRY = { stone: 'wild', colour: '#675f3c' }, WALL = PLAZA.wall.map(([x, z]) => [x, z]), LEDGE = PLAZA.gold[0].slice(0, 8), RISE = [...PLAZA.wall, ...PLAZA.path], foot = PLAZA.wall.map(([x, z], i, P) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [x - 2.4 * (b[1] - a[1]) / l, z + 2.4 * (b[0] - a[0]) / l]; });
const plaza = [
  { name: 'Cruise Terminal Plaza', ring: PLAZA.ring, only: 'lot', pave: PLATE },
  ...PLAZA.pale.map(p => ({ name: 'Cruise Terminal Plaza, pale squares', ring: block(p), only: 'lot', pave: PALE })),
  { name: 'Cruise Terminal Plaza, before the wall', ring: ring([foot, WALL]), y: PLAZA.foot, pave: SLABS, melt: { line: foot, wide: 1.2 } },
  { name: 'Cruise Terminal Plaza, ledge behind the wall', ring: ring([WALL, LEDGE]), y: RISE, pave: CONCRETE, edge: { stone: 'concrete', colour: '#a5a199', size: [3.05, 3] } },
  { name: 'Cruise Terminal Plaza, dry grass', ring: PLAZA.gold[0], y: RISE, pave: DRY, melt: { line: PLAZA.path.map(([x, z]) => [x, z]), wide: 0.8 } },
  { name: 'Cruise Terminal Plaza, lawn', ring: PLAZA.lawn, only: 'lot', pave: 'lawn' },
  ...PLAZA.gold.slice(1).map(ring => ({ name: 'Cruise Terminal Plaza, dry grass', ring, only: 'lot', pave: DRY })),
  ...[...PLAZA.blue, ...PLAZA.flax.map(block)].map(ring => ({ name: 'Cruise Terminal Plaza, bed', ring, only: 'lot', pave: EARTH })),
];
export default {
  areas: [
    { name: 'Clay Street, before the tower at Drumm Street and under its front, which stands on a set-back ground floor', only: 'lot', ring: [[1912.1, 677.7], [1987, 665.3], [1988.3, 679.3], [1917.5, 691]], pave: { stone: 'concrete', colour: '#8c8984' } }, // the photograph from above shows its shadow here, which the map of yards took for asphalt, and nothing below the front
    ...plaza,
    ...WALK.map(w => ({ name: 'The Embarcadero, promenade', ring: ring(w), only: 'raised', pave: SLABS })),
    ...SIDES.map(w => ({ name: 'The Embarcadero, strips beside the tracks', ring: ring(w), only: 'raised', pave: CONCRETE })),
    ...BEDS.map(([a, b, y]) => ({ name: 'The Embarcadero, streetcar tracks', ring: ring([a, b]), ...(y && { y, edge: CURB }), pave: COBBLES })),
    ...HIGH.flatMap(h => [
      ...h.ramps.map(r => ({ name: `${h.name}, ramp to the platform`, ring: ring(r.ring), y: r.y, pave: DECK, edge: FACE })),
      { name: `${h.name}, platform`, ring: ring(h.deck), y: h.y, pave: DECK, edge: FACE },
      ...h.edges.map(e => ({ name: `${h.name}, edge of the platform`, ring: ring(e), y: h.y, pave: YELLOW, edge: FACE })),
    ]),
  ],
  drop: [{ ring: ring([foot, PLAZA.path]), what: ['lots', 'steps'] }],
};
