import { back, base, end, landing, low, motor, n, north, pitch, rect, ring, sill, south, split, start, stop, threshold, world, yAt } from './ellis-plan.js';

const tile = { stone: 'granite', colour: '#a2a19e', size: [0.46, 0.46], turn: -9.42, joint: 0.004, vary: 0.08 };
const edge = { stone: 'granite', colour: '#969796', size: 0 };
const pit = { stone: 'slate', colour: '#373939', size: 0 };
function area(name, a, b, u, v, level, pave = tile, blend = false) {
  const points = rect(a, b, u, v);
  const y = typeof level === 'function' ? points.map(([x, z]) => [...world(x, z), level(x, z)]) : level;
  return { name: 'Ellis Street station, ' + name, ring: ring(points), clip: true, y, pave, edge,
    ...(blend ? { melt: { line: ring([[u, b], [u, v]]), wide: 0.42 } } : {}) };
}
export const areas = [
  area('entrance', motor, north, landing, south, base),
  ...Array.from({ length: 4 }, (_, i) => {
    const v = j => north + (south - north) * j / 4;
    return area('sill', landing, v(i), threshold, v(i + 1), (u, z) => u === landing ? base : sill(z), tile, true);
  }),
  area('top', start, split, motor, south, base),
  ...Array.from({ length: n - 1 }, (_, i) => {
    const u = start - pitch * i;
    return area('stair', u - pitch, split, u, south, yAt(i + 1));
  }),
  area('lower landing', back, split, end, south, low),
  area('lower comb', back, north, stop, split, low),
  area('moving stair', stop, north, motor, split, u => (u === motor ? base : low) - 0.139, pit),
];
