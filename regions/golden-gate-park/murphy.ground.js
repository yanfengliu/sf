import { ribbonOf } from './valley.plan.js';

// Ground round the Murphy Windmill and the millwright's cottage, from the aerial picture of 2022: bare earth under the gallery, lawns, the path from the road past the cottage, the walk that bends to its porch, the short way to the door of the mill.
// x to the east, z to the south, in metres from (-7818, 4090).
const at = ([x, z]) => [Math.round((x - 7818) * 100) / 100, Math.round((z + 4090) * 100) / 100], ring = L => L.map(at), MILL = [-8.1, 4.73];
// closed curve through corners, softened twice
const soft = L => { let P = L; for (let k = 0; k < 2; k++) P = P.flatMap((p, i) => { const q = P[(i + 1) % P.length]; return [[p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75]]; }); return P; };
const round = (r, n = 32) => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI; return [MILL[0] + r * Math.cos(t), MILL[1] + r * Math.sin(t)]; });
const EARTH = { stone: 'gravel', colour: '#8f8272' }, PATH = { stone: 'asphalt', colour: '#7a7672' }, WALK = { stone: 'concrete', colour: '#a39c90', size: [1.7, 1.7] }, bank = { stone: 'soil', colour: '#5c4d3c' };
export const murphy = {
  areas: [
    { name: 'Murphy Windmill, lawn to the north-east', pave: 'lawn', ring: ring(soft([[-13, -10], [-9.5, -11.6], [-2, -11.4], [3, -8.4], [7.6, -2.6], [12, 3.6], [15, 10], [4, 9.4], [2, 2], [-3, -5]])) },
    { name: 'Murphy Windmill, lawn before the cottage', pave: 'lawn', ring: ring(soft([[7, -9.8], [15.4, -6.6], [22, -10.4], [30, -9.4], [35.4, -2], [37.6, 4.4], [30, 10.4], [20.8, 14.6], [17.4, 8], [13, 1.4], [8.4, -5]])) },
    { name: 'Murphy Windmill, lawn by the road', pave: 'lawn', ring: ring(soft([[-19, 13.4], [-12, 15.6], [2, 10.8], [15.8, 11.4], [18.8, 15.4], [11, 18.6], [2.6, 22.8], [-4.4, 21.2], [-12, 17.8]])) },
    { name: 'Murphy Windmill, round the foot', pave: EARTH, edge: bank, ring: ring(round(11.4)) },
    { name: 'Murphy Windmill, way to the door', pave: PATH, edge: bank, ring: ring(ribbonOf([[-1.2, 8.2], [2, 9.3], [8, 9.9], [16.4, 10.7]], 1.8)) },
    { name: 'Millwright\'s Cottage, walk to the porch', pave: WALK, edge: bank, ring: ring(ribbonOf([[14.2, 5], [15.5, 1.4], [14.8, -2.6], [12, -6], [9, -8.6], [7.3, -10.2]], 1.6)) },
    { name: 'Murphy Windmill, path past the cottage', pave: PATH, edge: bank, ring: ring(ribbonOf([[19.6, 16.6], [17.2, 11], [14.4, 4.8], [10.4, -1.8], [6.4, -7.8], [2.6, -12.2], [-2.4, -15.2], [-9.6, -17.4]], 2.0)) },
    ...[[22.4, -1.9], [25, -1.7], [22.3, 0.9], [24.9, 1.1]].map(([x, z], i) => ({ name: `Murphy Windmill, slab ${i + 1}`, pave: WALK, ring: ring([[x - 0.9, z - 0.8], [x + 0.9, z - 0.8], [x + 0.9, z + 0.8], [x - 0.9, z + 0.8]]) })),
  ],
  drop: [{ ring: ring([[8, -8], [20, -8], [20, 12], [8, 12]]), what: ['steps'] }], // flights of the open map that would lie across the new walk
};
