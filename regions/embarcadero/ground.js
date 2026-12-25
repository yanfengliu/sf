// The middle of the Embarcadero: tracks in cobbles set wide apart in mortar, at the height of the street, between raised strips of concrete with the palms; high platforms at four stops; the promenade.
// Colours and joints after photographs of 2017 to 2020 (data/raw/photos/embarcadero), places in plan.js. The palm strips north of Folsom Street are North Beach's (regions/north-beach/ground.js) and lie on top of these beds.
import { BEDS, HIGH, SIDES, WALK } from './plan.js';
const ring = ([a, b]) => [...a, ...[...b].reverse()];
const COBBLES = { stone: 'cobble', colour: '#68635b', other: '#4f4c47', share: 0.42, vary: 0.8, size: [0.152, 0.108], joint: 0.026, grout: '#655e53', bond: 'running' }, CURB = { stone: 'granite', colour: '#8d8a83', size: [1.8, 0.5], bond: 'running' };
const SLABS = { stone: 'concrete', colour: '#9b958a', size: [1.22, 1.22] }, CONCRETE = { stone: 'concrete', colour: '#97928a', size: [1.52, 1.52] }, DECK = { stone: 'concrete', colour: '#a5a099', size: [1.52, 1.52] }, YELLOW = { stone: 'tile', colour: '#97742c', size: [0.61, 0.61], joint: 0.006, vary: 0.15 }, FACE = { stone: 'concrete', colour: '#8f8a80', size: 0 };
export default {
  areas: [
    ...WALK.map(w => ({ name: 'The Embarcadero, promenade', ring: ring(w), only: 'raised', pave: SLABS })),
    ...SIDES.map(w => ({ name: 'The Embarcadero, strips beside the tracks', ring: ring(w), only: 'raised', pave: CONCRETE })),
    ...BEDS.map(([a, b, y]) => ({ name: 'The Embarcadero, streetcar tracks', ring: ring([a, b]), ...(y && { y, edge: CURB }), pave: COBBLES })),
    ...HIGH.flatMap(h => [
      ...h.ramps.map(r => ({ name: `${h.name}, ramp to the platform`, ring: ring(r.ring), y: r.y, pave: DECK, edge: FACE })),
      { name: `${h.name}, platform`, ring: ring(h.deck), y: h.y, pave: DECK, edge: FACE },
      ...h.edges.map(e => ({ name: `${h.name}, edge of the platform`, ring: ring(e), y: h.y, pave: YELLOW, edge: FACE })),
    ]),
  ],
};
