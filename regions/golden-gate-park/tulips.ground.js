import { strip, bow } from './garden.js';
import { FOOT, FRONT, LONG, MIDDLE, MILL, PATH, PLACE, RING, level } from './tulips.plan.js';
import { ribbonOf } from './valley.plan.js';

// Paths, lawn and the soil of the beds round the Dutch Windmill (plan: tulips.plan.js).
const at = ([u, v]) => [Math.round((PLACE[0] + u) * 100) / 100, Math.round((PLACE[1] + v) * 100) / 100], ring = L => L.map(at), rise = (L, d = 0) => L.map(([u, v]) => [...at([u, v]), Math.round((level(u, v) + d) * 1000) / 1000]);
const SAND = { stone: 'gravel', colour: '#8a7f70' }, SLAB = { stone: 'concrete', colour: '#8f887b', size: [1.8, 2.4] }, SOIL = { stone: 'gravel', colour: '#46362a' }, bank = { stone: 'soil', colour: '#57493a' };
const soil = (name, shape) => { const R = shape.ring(0.12); return { name: `Tulip Garden, ${name}`, pave: SOIL, edge: bank, ring: ring(R), y: rise([...R.filter((_, i) => i % 3 === 0), shape.at(shape.long / 2), shape.at(shape.long / 4), shape.at(shape.long * 0.75)], 0.03) }; };
const arc = ([a, b]) => { const [u, v] = RING.at, L = Array.from({ length: 6 }, (_, i) => { const t = a + (b - a) * i / 5; return [u + RING.r * Math.cos(t), v + RING.r * Math.sin(t)]; }); return strip(L, RING.wide); };
export const ARCS = RING.arcs.map(arc);
export const tulips = {
  areas: [
    { name: 'Tulip Garden, lawn', pave: 'lawn', ring: ring([[14.8, 1.6], [18.4, -0.2], [22.8, -0.4], [26.4, 1.4], [29.8, 4.1], [33.2, 7.2], [33.7, 12], [33.2, 20], [31, 28], [28, 34.4], [20, 33.5], [13.8, 32.4], [9.8, 28.6], [7.9, 24], [8.3, 20], [8.6, 14], [8.4, 11.4], [12, 9], [14.6, 5.4]]) },
    { name: 'Dutch Windmill, round the foot', pave: SAND, edge: bank, ring: ring(Array.from({ length: 28 }, (_, i) => { const t = i / 28 * 2 * Math.PI; return [MILL[0] + 11.2 * Math.cos(t), MILL[1] + 11.2 * Math.sin(t)]; })) },
    { name: 'Dutch Windmill, way from the south', pave: SAND, edge: bank, ring: ring([[-4.8, 6.5], [-4.3, 14], [-2.6, 21.6], [0.4, 27.2], [3, 28.4], [5.6, 26.4], [7.6, 22], [8.3, 16], [8.4, 9.4]]) },
    { name: 'Tulip Garden, path', pave: SLAB, edge: bank, ring: ring(ribbonOf(PATH, 1.75)) },
    soil('long bed', strip(...LONG)), soil('bed by the path', strip(...FRONT)), soil('bed in the way', strip(...MIDDLE)), soil('foot of the hedge', strip(...FOOT)), ...ARCS.map((s, i) => soil(`ring ${i + 1}`, s)),
  ],
};
