import { HUNTINGTON, RAINBOW } from './plan.js';
import { LEVEL, POOL, side } from './water.js';
const ROCK = { stone: 'gravel', colour: '#4b453a' };
const bed = (name, { ledges, banks }) => {
  const strip = o => banks.map(b => [b[0] - b[3] * o, b[1] + b[2] * o]); return [{ name, ring: [...strip(-2.3), ...strip(2.3).reverse()], clip: true, pave: ROCK, brush: 0 },
    ...ledges.map(l => { const { t, n, long } = side(l), h = l[6] / 2 + 0.35, p = (s, o) => [l[0] + t[0] * s + n[0] * o, l[1] + t[1] * s + n[1] * o]; return { name, ring: [p(-0.35, -h), p(long - 0.12, -h), p(long - 0.12, h), p(-0.35, h)], y: l[4] - 0.10, pave: ROCK, edge: { stone: 'gravel', colour: '#57503f' }, brush: 0 }; })];
};
const around = (ring, more) => { const n = ring.length, cx = ring.reduce((a, p) => a + p[0], 0) / n, cz = ring.reduce((a, p) => a + p[1], 0) / n; return ring.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz); return [x + (x - cx) / l * more, z + (z - cz) / l * more]; }); };
export default { areas: [...bed('Huntington Falls', HUNTINGTON), { name: 'Pool of Huntington Falls', ring: around(POOL, 0.12), y: LEVEL - 0.65, pave: ROCK, edge: { stone: 'gravel', colour: '#3d382d' }, brush: 0 }, ...bed('Rainbow Falls', RAINBOW)], drop: [HUNTINGTON, RAINBOW].map(({ banks }) => ({ ring: [...banks.map(b => [b[0] + b[3] * 3, b[1] - b[2] * 3]), ...banks.map(b => [b[0] - b[3] * 3, b[1] + b[2] * 3]).reverse()], what: ['lots'] })) };
