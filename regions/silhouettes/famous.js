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

// what stands still of the wheel; what turns is in landmarks.js
const wheel = { id: 'skystar-wheel', name: 'SkyStar Wheel', text: "A wheel of 150 feet with 36 closed cabins, at Fisherman's Wharf since 2023\nBefore that it stood in Golden Gate Park", at: [534.5, -805.6], ground: 3.45, r: 27, top: 46, flat: true, free: true, face: [-0.21, 0.98], walls: [[[522.7, -812.8], [520.8, -803.8], [546.3, -798.4], [548.2, -807.4]]], open: () => import('./wheel.js') };

const cross = { id: 'mount-davidson-cross', name: 'Mount Davidson Cross', text: 'A cross of concrete of 1934, 103 feet high, on the highest hill of the city\nSince 1997 it is kept as a memorial to the Armenian Genocide', at: [-3058.8, 7026.5], ground: 283.84, r: 7, top: 31.5, flat: true, face: [0.99, 0.15], over: [[-3058.8, 7026.5]], walls: [[[-3061.1, 7032.2], [-3059.3, 7020.4], [-3056.5, 7020.8], [-3058.3, 7032.6]]], open: () => import('./cross.js') };
const flag = { id: 'rainbow-flag', name: 'Rainbow flag at Harvey Milk Plaza', text: 'The great flag of the Castro, at the corner of Castro and Market Street since 1997\nThe plaza is named for Harvey Milk, elected a supervisor of the city in 1977', at: [-1382, 4356], ground: 45.1, r: 10, top: 22, flat: true, free: true, face: [0.8, -0.6], open: () => import('./flag.js') };

// the bronzes of Washington Square
const franklin = { id: 'franklin-statue', name: 'Benjamin Franklin', text: 'Franklin in bronze on granite, the gift of the dentist H. D. Cogswell in 1879', at: [839, 70], ground: 24.07, r: 2.5, top: 6.7, flat: true, free: true, face: [-0.9, 0.44], walls: [[[839.6, 68.2], [840.8, 70.6], [838.4, 71.8], [837.2, 69.4]]], open: () => import('./statues.js').then(m => ({ default: m.franklin })) };
const firemen = { id: 'volunteer-firemen', name: 'Volunteer Firemen Memorial', text: 'To the volunteer firemen of the city, by Haig Patigian, 1933, from the bequest of Lillie Hitchcock Coit', at: [781, 69], ground: 22.46, r: 3, top: 5.2, flat: true, free: true, face: [-0.72, 0.69], walls: [[[782.6, 70.7], [781, 71.3], [779.3, 70.6], [778.7, 69], [779.4, 67.3], [781, 66.7], [782.7, 67.4], [783.3, 69]]], open: () => import('./statues.js').then(m => ({ default: m.firemen })) };

export default [...churches, wheel, cross, flag, franklin, firemen, ...steeples];
