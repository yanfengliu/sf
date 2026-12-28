// Single-height surfaces are part of the street. The overlapping plaza
// is the roof drawn by the station and walked via its deck in china-plan.
import { cross, edge, end, escalators, fixed, hall, hallRamp, inside, join, outdoor, passage, rect, ring, side, steps, terrace, toe, turn, west, world, yAt } from './china-plan.js';

const stone = { stone: 'granite', colour: '#ada79b', vary: 0.19, turn: -9.42, size: [1.15, 0.58], joint: 0.006 };
const slab = { ...stone, colour: '#c3bdb1', size: [0.35, 0.69] };
const rim = { stone: 'concrete', colour: '#a39a88', size: 0 };
const dark = { stone: 'slate', colour: '#525355', size: 0 };
function area(name, p, level, pave = stone, blend = null, wide = 0.9) {
  const y = typeof level === 'function' ? p.map(([u, v]) => [...world(u, v), level(u, v)]) : level;
  return { name: 'Chinatown station, ' + name, ring: ring(p), clip: true, y, pave, edge: rim,
    ...(blend ? { melt: { line: ring(blend), wide } } : {}) };
}
function down(name, a, b, treads) {
  const f = inside, out = [area('lower landing', rect(a, toe(f), b, 3.9), passage, slab)];
  for (let i = 1; i < f.n; i++) {
    const v = f.start + i * f.width;
    out.push(area(name, rect(a, v - f.width, b, v), yAt(f, i), treads));
  }
  return out;
}

const [high, low] = outdoor;
export const spread = [16.17, 21.11];
const tread = (a, b) => rect(a, spread[0], b, spread[1]);
function outside(f) {
  return Array.from({ length: f.n - 1 }, (_, i) => {
    const u = f.start + i * f.width;
    return area('steps on Stockton Street', tread(u, u + f.width), yAt(f, i + 1));
  });
}

// The third flight turns north. Its outer edge continues the slant of
// the wall over the entrance below. Its fourth tread is the rest above.
const top = steps[1], east = edge(join);
const angled = t => [[west, cross(t, west)], [east, cross(t, east)]];
const between = (a, b) => [a[0], a[1], b[1], b[0]];
const front = [[west, join], [east, join]], back = [[west, 21.11], [east, 21.11]];
const landing = [
  area('upper landing', between(front, angled(top.start)), terrace),
  ...Array.from({ length: top.n - 1 }, (_, i) => {
    const t = top.start + i * top.width;
    return area('steps to the upper terrace', between(angled(t), angled(t + top.width)), yAt(top, i + 1));
  }),
  area('south landing', between(angled(toe(top)), back), turn),
];

export const areas = [
  // On the hidden parts of the stepped bank, do not leave exposed lot
  // soil growing through the stone caps. The narrow apron keeps the old
  // grade where it meets the next building and the public walk.
  { name: 'Chinatown station, stair apron', ring: ring(rect(west - 0.33, join - 0.32, 12.12, 21.43)),
    clip: true, only: 'lot', pave: rim },
  area('base of the seating', rect(east, join, 11.92, spread[0]),
    (u, v) => side + Math.max(0, u - 5.82) * 0.074 + (v - join) * 0.15, rim),
  // A level threshold at the main entry. Meet the falling side street
  // just under the two reveals. The public sidewalk stays in place.
  area('ticket hall', rect(-0.82, -19.56, 12.99, inside.start), hall, slab,
    [[12.99, -19.56], [12.99, inside.start]], 0.72),
  area('passage beside the lifts', rect(fixed[1], inside.start, escalators[0], 6.39), (u, v) => hallRamp(v), slab),
  area('secondary entry', rect(-0.8, 6.39, 5.82, join), side, slab),
  area('slope to the walk', [[5.82, 6.39], [12.54, 6.39], [12.54, join], [5.82, join]],
    (u, v) => side + (u - 5.82) * (v < 7 ? 0.047 : 0.074), stone, [[12.54, 6.39], [12.54, join]], 1.25),
  ...down('stairs to the mezzanine', ...fixed, slab),
  area('under the escalators', rect(escalators[0], inside.start, escalators[1], end),
    (u, v) => (v === end ? passage : hall) - 0.16, dark),
  area('foot of the escalators', rect(escalators[0], end, escalators[1], 3.9), passage, slab),
  ...landing,
  area('head of the public stair', tread(east, high.start), turn),
  ...outside(high),
  area('rest', tread(toe(high), low.start), low.high),
  ...outside(low),
  area('foot of the public stair', tread(toe(low), 13.59), low.low, stone, [[13.59, spread[0]], [13.59, spread[1]]], 1.9),
];
export const drops = [{ ring: ring(rect(-0.5, join, 5.01, 20.54)), what: ['steps', 'paths', 'rails'] }];
