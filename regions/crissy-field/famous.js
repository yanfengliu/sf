import { BRIDGE, FENCES, MARSH, PIER } from './plan.js';
import { strip } from './ground.js';

// Timber bridges over the marsh, the gangway of the Coast Guard pier, the rope fences of the promenade. Their decks belong to the ground (ground.js), so that people walk on them.
const one = (id, name, text, D, kind) => { const [r, l] = strip(D, 0.45), ring = [...l, ...r.slice().reverse()], xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), at = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2]; return { id, name, text, at: at.map(v => +v.toFixed(1)), ground: -0.4, r: Math.ceil(Math.max(...ring.map(p => Math.hypot(p[0] - at[0], p[1] - at[1]))) + 1.5), top: 6, face: [0, -1], over: [], free: true, ring, walls: [], doors: [], open: () => import('./decks.js').then(m => ({ default: m.deck(kind) })) }; };
const fence = half => { const P = FENCES.flat().filter(p => (p[0] < -3345) === (half === 0)), a = Math.min(...P.map(p => p[0])), b = Math.max(...P.map(p => p[0])), c = Math.min(...P.map(p => p[1])), d = Math.max(...P.map(p => p[1])); return { id: `promenade-fence-${half}`, name: 'Golden Gate Promenade', text: 'Rope fence along the dunes and the marsh of Crissy Field', at: [(a + b) / 2, (c + d) / 2], ground: 2, r: Math.ceil(Math.hypot(b - a, d - c) / 2) + 5, top: 5, face: [0, -1], over: [], free: true, ring: [[a, c], [a + 0.5, c], [a + 0.5, c + 0.5], [a, c + 0.5]], walls: [], doors: [], open: () => import('./decks.js').then(m => ({ default: m.fence(half) })) }; };
export default [
  one('crissy-bridge', 'Promenade Bridge', 'Timber bridge over the inlet of the marsh', BRIDGE, 'BRIDGE'),
  one('crissy-boardwalk', 'Marsh Boardwalk', 'Footbridge over the tidal marsh, opened to the bay in 1999', MARSH, 'MARSH'),
  one('coast-guard-pier', 'Coast Guard Pier', 'Gangway to the old boathouse', PIER, 'PIER'),
  fence(0), fence(1),
];
