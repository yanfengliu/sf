// Landmarks of the city's missing silhouettes: churches with their towers, spires and domes, the wheel at Fisherman's Wharf, the cross on Mount Davidson, the great flag at Harvey Milk Plaza.
import { CHURCHES, ringOf, world } from './plan.js';
import { STEEPLES } from './steeples.js';

const FRONT = { '+u': [1, 0], '-u': [-1, 0], '+v': [0, 1], '-v': [0, -1] };
const churches = Object.entries(CHURCHES).map(([id, p]) => {
  const R = ringOf(p), W = R.map(([u, v]) => world(p, u, v)), us = R.map(q => q[0]), vs = R.map(q => q[1]);
  const at = world(p, (Math.min(...us) + Math.max(...us)) / 2, (Math.min(...vs) + Math.max(...vs)) / 2), r = Math.max(...W.map(q => Math.hypot(q[0] - at[0], q[1] - at[1]))) + 2;
  const top = Math.max(18, ...p.towers.map(t => t[3])), f = world(p, ...FRONT[p.front]), face = [f[0] - p.o[0], f[1] - p.o[1]];
  return { id, name: p.name, text: p.text, at, ground: p.y, r, top, face, ring: W, ...(p.free ? { free: true, flat: true } : { over: [world(p, ...p.in)], walls: [W] }), open: () => import('./churches.js').then(m => ({ default: m.church(id) })) };
});
const steeples = STEEPLES.map(t => ({ id: 'steeple-' + t[7], name: 'Church', text: '', at: [t[0], t[1]], ground: t[2], r: t[4] * 1.6 + 1, top: t[5], flat: true, free: true, open: () => import('./churches.js').then(m => ({ default: m.steeple(t) })) }));

export default [...churches, ...steeples];
