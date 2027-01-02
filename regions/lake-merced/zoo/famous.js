// What stands in the San Francisco Zoo (docs/work/landmarks.md): entries for ../famous.js.
import { BARN, ISLAND, LODGE, NORTH, SHED, SOUTH } from './plan.js';
export default [
  { id: 'savanna', name: 'African Savanna', text: 'San Francisco Zoo, since 2004\nGiraffes, zebras, kudu', at: [-7475, 7736], ground: 7, r: 46, top: 13, face: [1, 0], flat: true, free: true, ring: SOUTH, walls: [], open: () => import('./savanna/index.js') },
  { id: 'savanna-north', name: 'African Savanna', text: 'San Francisco Zoo\nThe northern meadow', at: [-7485, 7677], ground: 7, r: 52, top: 5, face: [1, 0], flat: true, free: true, ring: NORTH, walls: [], open: () => import('./savanna/index.js').then(m => ({ default: m.north })) },
  { id: 'savanna-rocks', name: 'Savanna overlook', text: 'San Francisco Zoo\nBetween two pools, below the meadows', at: [-7479, 7702], ground: 6, r: 31, top: 5, face: [0, 1], flat: true, free: true, ring: ISLAND, walls: [], open: () => import('./savanna/island.js') },
  { id: 'giraffe-lodge', name: 'Giraffe Lodge', text: 'San Francisco Zoo, 2004', at: [-7430, 7720], ground: 9, r: 25, top: 9, face: [-1, 0.27], ring: LODGE, over: [LODGE], open: () => import('./savanna/lodge.js') },
  { id: 'zebra-barn', name: 'Zebra barn', text: 'San Francisco Zoo', at: [-7541, 7690], ground: 7.3, r: 23, top: 8, face: [1, 0.2], ring: BARN, over: [BARN, SHED], open: () => import('./savanna/barn.js') },
];
