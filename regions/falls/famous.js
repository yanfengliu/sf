// Rocks of the two waterfalls (docs/work/landmarks.md). Metres in the city's system: x east, z south.
import { HUNTINGTON, RAINBOW } from './plan.js';
const ring = ({ banks }) => [...banks.map(b => [b[0] + b[3] * 2.4, b[1] - b[2] * 2.4]), ...banks.map(b => [b[0] - b[3] * 2.4, b[1] + b[2] * 2.4]).reverse()];
export default [
  { id: 'huntington-falls', name: 'Huntington Falls', text: 'Waterfall on Strawberry Hill, opened in 1894\nNamed for Collis P. Huntington, who paid for it', at: [-4783, 3651.5], ground: 85.5, r: 36, top: 32, face: [1, 0], over: [], free: true, ring: ring(HUNTINGTON), walls: [], doors: [], open: () => import('./rocks.js').then(m => ({ default: m.huntington })) },
  { id: 'rainbow-falls', name: 'Rainbow Falls', text: 'Below the Prayer Book Cross on John F. Kennedy Drive', at: [-5139, 3349.5], ground: 75, r: 19, top: 23, face: [1, 0], over: [], free: true, ring: ring(RAINBOW), walls: [], doors: [], open: () => import('./rocks.js').then(m => ({ default: m.rainbow })) },
];
