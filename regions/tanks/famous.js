import { BASINS, DIGESTERS, DRUM, GROUPS, TOWER } from './plan.js';

// Tanks and digesters: whatever is round, has no windows and nobody lives in.
const circle = (t, r, n = 14) => Array.from({ length: n }, (_, k) => [+(t.x + r * Math.cos(k * Math.PI * 2 / n)).toFixed(2), +(t.z + r * Math.sin(k * Math.PI * 2 / n)).toFixed(2)]);
const hull = P => { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = L => { const H = []; for (const p of L) { while (H.length > 1 && (H.at(-1)[0] - H.at(-2)[0]) * (p[1] - H.at(-2)[1]) - (H.at(-1)[1] - H.at(-2)[1]) * (p[0] - H.at(-2)[0]) <= 0) H.pop(); H.push(p); } H.pop(); return H; }; return [...half(P), ...half(P.reverse())]; };
const group = (id, name, text, L, what, more = {}) => {
  const xs = L.flatMap(t => [t.x - t.r, t.x + t.r]), zs = L.flatMap(t => [t.z - t.r, t.z + t.r]), at = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2], ground = Math.min(...L.map(t => t.g));
  return { id: 'tank-' + id, name, text, at: at.map(v => +v.toFixed(1)), ground, r: Math.ceil(Math.max(...L.map(t => Math.hypot(t.x - at[0], t.z - at[1]) + t.r)) + 2.5), top: +(Math.max(...L.map(t => t.high ?? t.mid + 1.2)) - ground).toFixed(1), face: [0, 1], over: L.map(t => [t.x, t.z]), ring: hull(L.flatMap(t => circle(t, t.r + 0.2))), walls: L.map(t => circle(t, t.r + 0.1)), doors: [], flat: true, open: () => import('./tanks.js').then(m => ({ default: what(m) })), ...more };
};
const steel = (id, name, text, more) => group(id, name, text, GROUPS[id], m => m.tanks(id), more);
export default [
  group('tower', 'McLaren Park water tower', 'Blue steel tower with a gallery, 25 metres high', [{ x: TOWER.x + 0.1, z: TOWER.z, r: 7.6, g: TOWER.g, high: 181.5 }], m => m.tower, { flat: false }),
  steel('mclaren', 'Water tanks in McLaren Park', 'Two steel tanks, 40 metres across and 12 metres high'), steel('forest', 'Water tanks', 'Two steel tanks, 8 metres high'), steel('glenview', 'Water tanks', 'Two steel tanks with domed roofs, 10 metres high'),
  steel('amazon', 'Water tank', 'Steel tank, 19 metres across'), steel('clarendon', 'Water tank', 'Steel tank, 8 metres high'), steel('ocean', 'Tank with a winding stair', 'Oceanside Treatment Plant'),
  steel('island', 'Water tanks of Yerba Buena Island', 'Three tanks, 25 metres across and 12 metres high', { over: [], free: true }), steel('pier90', 'Tanks at Pier 90', 'Ten large steel tanks, 9 metres high, joined by walkways'),
  group('digesters', 'Digesters', 'Southeast Treatment Plant\nSludge ferments in them, and the gas gathers under the covers', DIGESTERS.map(([x, z, g]) => ({ x, z, g, r: DRUM.r, high: 15.8 })), m => m.digesters),
  group('basins', 'Basins and trickling filter', 'Treatment plant of Treasure Island', BASINS.map(b => ({ x: b.x, z: b.z, r: b.r, g: 3.4, high: b.bed ? 18 : 9 })), m => m.basins),
];
