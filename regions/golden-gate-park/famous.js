import { DECKS, outline } from '../../src/world/ponds/decks.js';
import { walkway } from '../../src/world/assets/landmarks/timber.js';

// The famous buildings of this region: what the page has to know of each from the start. How each looks is in its own file, which only the helpers read (docs/work/landmarks.md).
const bar = (x, z, rot, a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]].map(([s, t]) => [x + s * Math.cos(rot) + t * Math.sin(rot), z - s * Math.sin(rot) + t * Math.cos(rot)]); // a rectangle in a turned frame

const R = Math.atan2(-18.9, -7.5), roman = (a, b, c, d) => bar(-4825.3, 3570.3, R, a, b, c, d);

export default [
  { id: 'rustic-bridge', name: 'Rustic Bridge', text: 'Blue Heron Lake, 1893\nTwo arches of cut stone, faces of red chert, parapets of boulders', at: [-4988.5, 3753.6], ground: 86.4, r: 14.4, top: 6.3, face: [0.885, 0.466], free: true, ring: bar(-4987.5, 3753.1, 1.0856, -12.6, 11, -4.5, 2.8), walls: [bar(-4987.5, 3753.1, 1.0856, -12.6, 11, 1.0, 2.8), bar(-4987.5, 3753.1, 1.0856, -12.6, 11, -4.5, -2.95)], open: () => import('./rustic-bridge.js') },
  { id: 'roman-bridge', name: 'Roman Bridge', text: 'Blue Heron Lake\nThe way to Strawberry Hill from the east', at: [-4829.9, 3580.8], ground: 86.3, r: 14.5, top: 5.9, face: [0.93, 0.37], free: true, ring: outline('roman'), walls: [roman(4.6, 16.8, -6.1, -5.5), roman(4.6, 16.8, 8.4, 9.0)], open: () => import('./roman-bridge.js') },
  { id: 'plank-bridge', name: 'Footbridge', text: 'Golden Gate Park', at: [-4434.9, 3720.2], ground: 70.8, r: 9.5, top: 1.9, face: [0.82, 0.57], free: true, ring: outline('mcbean'), open: async () => ({ default: (ctx, near) => walkway(ctx, near, DECKS.mcbean, 'plank bridge', { seed: 21 }) }) },
];
