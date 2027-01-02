import { NORTH, SOUTH, RUNS } from './lines.js';
import { outline, railings } from '../../src/world/ponds/decks.js';
import zoo from './zoo/famous.js';

// What stands in and over Lake Merced (docs/work/landmarks.md). Decks and railings are measured (src/world/ponds/decks.js).
const thin = (l, w = 0.21) => l.slice(1).map((b, i) => { const a = l[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / d * w, z = (b[0] - a[0]) / d * w; return [[a[0] + x, a[1] + z], [b[0] + x, b[1] + z], [b[0] - x, b[1] - z], [a[0] - x, a[1] - z]]; });
const over = (id, deck, name, text, at, r, ground, top) => ({ id, name, text, at, ground, r, top, face: [1, 0], free: true, ring: outline(deck), walls: [deck, ...(id === 'pier-south' ? ['southGangway'] : [])].flatMap(d => railings(d).map(w => w.p)), open: () => import('./piers.js').then(m => ({ default: m[id.replace(/-(.)/g, (_, c) => c.toUpperCase())] })) });
export default [
  { id: 'causeway', name: 'Lake Merced Causeway', text: 'Between South Lake and Impound Lake\nConcrete balustrade', at: [-5947.5, 9884], ground: 8.2, r: 72, top: 2, face: [-0.28, -0.96], free: true, ring: [...NORTH, ...SOUTH.slice().reverse()].map(([x, z]) => [x, z]), walls: RUNS.flatMap(l => thin(l)), open: () => import('./causeway.js') },
  over('footbridge', 'merced', 'Lake Merced Footbridge', 'From the shore to the northern arm\nTimber', [-6457.2, 8278.6], 26.9, 4.6, 6.8),
  ...zoo,
  over('pier-north', 'pierNorth', 'Fishing pier', 'Lake Merced, North Lake', [-6636, 8149.5], 16.5, 4.6, 2.7),
  over('pier-west', 'pierWest', 'Fishing pier', 'Lake Merced, South Lake', [-6893.5, 8385], 15.5, 4.6, 2.7),
  over('gangway', 'gangway', 'Boat dock', 'Lake Merced', [-6890.6, 8450.9], 7, 4.6, 4.2),
  over('rowers', 'rowers', "Rowers' dock", 'Lake Merced', [-6968.8, 8329.6], 20.5, 4.6, 4),
  over('pier-south', 'pierSouth', 'Fishing pier', 'Lake Merced, Impound Lake shore\nConcrete', [-6110, 9867], 22, 4.6, 4.2),
];
