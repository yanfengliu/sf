// Hallidie Plaza, the ground: brick at street level, two pits under it joined by the passage below Cyril Magnin Street, walks half way down, beds in steps, the broad steps into the station. Plan and heights: plan.js.
import { BEDS, BED_LAST, DOWN, E0, FLIGHTS, KERBS, LEVEL, MOVING, PARAPETS, PASS, RING, SOUTH, STEP, STREET, TREES, V, W0, Y, beside, box, disc, lay } from './plan.js';

const brick = { stone: 'brick', bond: 'herringbone', colour: '#7d4c41', other: '#8b5a4b', share: 0.4, vary: 0.4, grout: '#7c7067', turn: 45 }, street = { ...brick, colour: '#7f5548', other: '#74493f' };
const smooth = { stone: 'concrete', colour: '#948f85', size: [1.22, 2.44], joint: 0.012, vary: 0.12 }, ribbed = { stone: 'concrete', colour: '#99938a', size: [0.3, 3.2], joint: 0.03, vary: 0.3, grout: '#4d4a45' }, cap = { stone: 'concrete', colour: '#a49d90', size: 0, vary: 0.1 };
const soil = { stone: 'mulch', colour: '#463828' }, hall = { stone: 'granite', colour: '#8a857b', size: [0.6, 0.6], turn: 45 }, tread = { stone: 'concrete', colour: '#98938a', size: 0 };
const area = (name, ring, y, pave, edge = ribbed) => ({ name: 'Hallidie, ' + name, ring: lay(ring), ...(y === undefined ? {} : { y: Array.isArray(y) ? y.map(p => V(...p)) : y }), pave, edge });
const slope = ({ low, high, ground: [a, b] }) => [[low[0], a, low[1]], [low[0], b, low[1]], [high[0], a, high[1]], [high[0], b, high[1]]], ramp = ({ low, high, ground: [a, b] }) => box(Math.min(low[0], high[0]), a, Math.max(low[0], high[0]), b);

export default {
  areas: [
    area('street, east', RING.east, STREET.east, street, smooth), area('street, west', RING.west, STREET.west, street, smooth),
    // solid ground beside the passage, half a metre under the roadway of the bridge
    area('under the bridge, north', [[W0, PASS[0]], [E0, PASS[0]], [E0, -28.4], [W0, -30.1]], [[8, -29, 11.0], [8, PASS[0], 10.72], [E0, -28, 10.92], [W0, -28, 11.03]], tread, smooth), area('under the bridge, south', [[W0, PASS[1]], [E0, PASS[1]], [E0, SOUTH], [W0, SOUTH]], [[8, PASS[1], 10.44], [8, 4, 10.15], [E0, 0, 10.2], [W0, 0, 10.26]], tread, smooth),
    // east
    area('east, upper walk', LEVEL.walkE, Y.walk, brick), area('east, landing at the bridge', LEVEL.landE, Y.land, brick), area('east, landing', LEVEL.landEast, Y.land, brick), area('east, floor', LEVEL.floorE, Y.floor, brick, smooth),
    area('passage', box(STEP[0], PASS[0], E0, PASS[1]), Y.floor, brick, smooth), area('east, under the first steps', box(E0, -15.9, 24.4, -13.7), Y.floor, brick, smooth),
    area('east, bed', LEVEL.bedLow, 7.06, soil), area('east, bed', LEVEL.bedMiddle, 8.2, soil), area('east, bed', LEVEL.bedTop, 9.2, soil),
    ...BEDS.map(([a, b, c, d, y]) => area('east, bed', box(a, b, c, d), y, soil)), area('east, bed', BED_LAST, 9.65, soil),
    ...DOWN.map(({ ring, y }, i) => area('down to the station', ring, y, i === 6 ? hall : tread, smooth)), area('east, escalators', ramp(MOVING.east), slope(MOVING.east), tread, smooth),
    ...TREES.map(([u, v]) => area('pit of a tree', disc(u, v, 0.86), undefined, cap)), ...TREES.map(([u, v]) => area('pit of a tree', disc(u, v, 0.7), undefined, soil)),
    // west
    area('west, upper walk', LEVEL.walkW, Y.walk, brick), area('west, landing at the bridge', LEVEL.landW, Y.landW, brick), area('west, landing', LEVEL.landSouth, Y.landW, brick), area('west, floor', LEVEL.floorW, Y.floorW, brick, smooth),
    area('west, bed', LEVEL.bedLowW, 7.84, soil), area('west, bed', LEVEL.bedTopW, 8.74, soil), area('west, escalators', ramp(MOVING.west), slope(MOVING.west), tread, smooth),
    ...KERBS.map(([line, y]) => area('kerb of a bed', beside(line, 0.32), y, cap)), ...PARAPETS.map(line => area('parapet', beside(line, 0.42), Y.rail, cap)),
  ],
  steps: Object.values(FLIGHTS).map(([a, b, wide, foot, head, n]) => {
    // The edges of each landing round to millimetres in V. Give the last
    // tread 3 mm of bearing so a step across the join never samples the
    // lower floor through a hairline gap between the two triangles.
    const A = V(...a), B = V(...b), dx = B[0] - A[0], dz = B[1] - A[1], k = 0.003 / Math.hypot(dx, dz);
    return { line: [A, [B[0] + dx * k, B[1] + dz * k]], wide, foot, head, n, stone: 'granite', colour: '#9b968c' };
  }),
  drop: [RING.east, RING.west].map(r => ({ ring: lay(r), what: ['steps', 'paths', 'lots', 'pits', 'drives'] })),
};
