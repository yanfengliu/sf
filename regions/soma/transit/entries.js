// What the page has to know of the Transit Center from the start (../famous.js): one building, drawn in four parts. Numbers in plan.js.
import { BLOCKS, CUTS, OUTLINE, at, front } from './plan.js';

const TEXT = 'Opened in 2018\nArchitects: Pelli Clarke Pelli; park: PWP Landscape Architecture\nBuses stop on the second floor. On the roof lies a garden four blocks long, and round it hangs a skin of pierced white metal in waves';
const PARTS = [['west', -157.5, 69.5, 31], ['middle', -48.5, 57, 30], ['plaza', 46.5, 58.5, 29.5], ['east', 155.5, 69.5, 29.5]], north = u => front(u, -1) - 1.6;
const DOORS = [[-150], [-60], [83.9], [94.8]];
export default [...PARTS.map(([id, u, r, top], k) => ({
  id: `transit-center-${id}`, name: 'Transbay Transit Center', text: TEXT, at: at(u, -1.5), ground: +(5.5 - 0.0072 * u).toFixed(2), r, top, face: [-0.72, -0.69], ...(k === 1 ? { over: [at(-3, 0)] } : { over: [], free: true }), ring: OUTLINE,
  walls: BLOCKS.map(([a, b]) => [Math.max(a, CUTS[k]), Math.min(b, CUTS[k + 1])]).filter(([a, b]) => b > a + 1).map(([a, b]) => [at(a, front(a, -1)), at(a, front(a, 1)), at(b, front(b, 1)), at(b, front(b, -1))]),
  doors: DOORS[k].map(w => { const [x, z] = at(w, north(w)); return [x, +(5.45 - 0.0072 * w).toFixed(2), z, 314]; }),
  open: async () => { const m = await import('./index.js'); return { default: (ctx, near) => m.part(ctx, near, k) }; },
})),{ // the square before it with the gondola up to the park
  id: 'transit-center-gondola', name: 'Gondola to the park', text: 'Square at Mission and Fremont Street\nA cabin for twenty people climbs from here over the white skin to the garden on the roof, free of charge', at: at(88, -51), ground: 4.6, r: 41, top: 26, face: [-0.72, -0.69], over: [], free: true, ring: [at(99, -71), at(105, -71), at(105, -59), at(99, -59)], walls: [[at(99.3, -70.6), at(104.4, -70.6), at(104.4, -59.2), at(99.3, -59.2)], [at(76.2, -30.5), at(78.2, -30.5), at(78.2, -28.5), at(76.2, -28.5)]],
  doors: [], open: async () => { const m = await import('./index.js'); return { default: (ctx, near) => m.part(ctx, near, 'square') }; },
}];
