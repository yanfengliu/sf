import { east, end, first, foot, hall, low, mid, motor, mouth, n, next, north, pitch, ramp, rect, ring, rise, screen, seam, south, split, step, top, west, wide, world, yAt } from './geary-plan.js';

const tile = { stone: 'granite', colour: '#949696', size: [0.61, 0.61], turn: -9.42, vary: 0.11, joint: 0.004 };
const paving = { ...tile, colour: '#777778', size: [0.9, 0.9], vary: 0.18 };
const edge = { stone: 'granite', colour: '#826b5c', size: [1.21, 0.73] };
const riser = { stone: 'granite', colour: '#949397', size: 0 };
const pit = { stone: 'slate', colour: '#393837', size: 0 };
function area(name, p, level, pave = tile, face = edge, blend = null, wide = 0.75) {
  const y = typeof level === 'function' ? p.map(([u, v]) => [...world(u, v), level(u, v)]) : level;
  return { name: 'Union Square station, ' + name, ring: ring(p), clip: true, y, pave, edge: face,
    ...(blend ? { melt: { line: ring(blend), wide } } : {}) };
}
function flight(start, from) {
  return Array.from({ length: n - 1 }, (_, i) => {
    const u = start + i * pitch;
    return area('mezzanine stair', rect(u, split, u + pitch, south), yAt(from + i + 1), tile, riser);
  });
}

export const areas = [
  // Four shallow steps from the garden. A ramp reaches the same landing
  // from the east, next to the palm bed of the great stairs.
  area('upper landing', rect(west, 25.04, east, seam), top, paving),
  area('garden approach', rect(22.41, 24.01, 23.38, 25.69), (u, v) => 22.55 - (v - 24.01) * 0.137, paving),
  area('garden entrance', rect(22.91, 25.73, step, 28.78), rise(0), paving),
  // The narrow shoulder beside the garden climbs across the bank. It
  // ends at the portal instead of falling lengthwise into the pavement.
  area('stone bank', rect(22.7, 28.78, west, mouth), u => 22.005 + (u - 22.7) * 0.53, paving),
  area('bank foot', rect(22.7, mouth, west, 38.98), u => hall + (west - u) * 0.287,
    tile, edge, [[22.7, 38.98], [west, 38.98]], 0.88),
  ...Array.from({ length: 3 }, (_, i) => {
    const u = step + i * wide;
    return area('garden steps', rect(u, 25.73, u + wide, 28.78), rise(i + 1), paving, riser);
  }),
  area('ramp entrance', rect(37.99, 24.21, east, 26.3),
    (u, v) => 22.29 + (26.3 - v) * 0.046, paving, riser),
  area('lower turn', [[37.99, 26.3], [east, 26.3], [east, 28.62], [38.16, 28.62],
    [38.16, 27.08], [37.11, 27.08]], 22.29, paving),
  area('ramp', rect(31.05, 27.08, 38.16, 28.62), ramp, paving),
  area('upper gate', rect(west, seam, first, mouth), hall),
  area('street hall', rect(first, south, 31.68, mouth), hall),
  area('porch', rect(west, mouth, 31.68, 38.98), hall, tile, edge, [[west, 38.98], [31.68, 38.98]], 1.49),
  area('lift landing', rect(31.68, 35.27, east, 38.67), u => 19.41 - (u - 31.68) * 0.015, tile, edge, [[31.68, 38.67], [east, 38.67]], 0.84),
  area('stairs, head', rect(first, seam, motor, split), hall),
  ...flight(first, 0),
  area('central landing', rect(mid, split, next, south), yAt(n)),
  ...flight(next, n),
  area('escalator bed', rect(motor, north, end, split),
    u => (u === motor ? hall : low) - 0.145, pit, edge),
  area('lower landing', rect(foot, split, screen, south), low),
  area('lower comb', rect(end, north, screen, split), low),
];
