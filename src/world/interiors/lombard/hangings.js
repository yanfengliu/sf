// What hangs at the windows of this flat: nets of thin voile on brass rods, pushed aside where a window stands open on a warm afternoon; heavy linen on a second rod before them in the bay and the dining room; half curtains of checked batiste at the small windows beside the kitchen table. Which cloth it is, how it was cut and gathered and what air moves it: tools/bake/interiors/cloth/hung.77.mjs; the places of the windows and of the rods have to be the same there.
// Places as in that file: middle of the window on the face of the wall [x, z] in millimetres of the plan; along the rod x = [n.z, -n.x] of the plan, metres. cover: how much light comes in, 0 pushed aside, 1 drawn nets, 2 heavy curtains. late: seconds by which a cloth that hangs twice is behind the other one; bare: what gets in beside the cloth
import { DINING, KITCHEN, LIVING } from './plan.js';

const LINEN = '#bfae8c', net = (from, to, more = {}) => ({ y: 2.43, z: 0.060, r: 0.006, from, to, metal: '#b9b3a6', ...more }), pole = (from, to, more = {}) => ({ y: 2.47, z: 0.150, r: 0.011, from, to, ...more }), thin = { y: 1.625, z: 0.075, r: 0.005, from: -0.335, to: 0.325, brackets: [-0.32, 0.31] };
const HANGS = [
  { room: LIVING, no: 0, at: [980, 220], n: [0, 1], w: 950, rods: [{ y: 2.47, z: 0.10, from: -0.79, to: 0.76, brackets: [-0.62, 0.62] }], cloth: [{ name: 'tiedA', seed: 0.31, bare: 0.15, tie: { x: -0.600, y: 1.22, r: 0.0325, hook: [-0.668, 1.255] } }, { name: 'tiedB', seed: 0.77, bare: 0.15, tie: { x: 0.600, y: 1.25, r: 0.0335, hook: [0.668, 1.285] } }], cover: 0 },
  // ^ tied back with ribbons, so that one sees into the room between and below them
  // the bay: one long pole for the linen before both front windows
  { room: LIVING, no: 9, at: [2725, -540], n: [0, 1], w: 950, rods: [net(-0.515, 0.555), pole(-0.53, 2.06, { brackets: [-0.47, 0.765, 2.0] })], cloth: [{ name: 'bayA', seed: 0.13, bare: 0.6 }, { name: 'drapeC', rod: 1, seed: 0.21, bare: 0.3, tone: LINEN }, { name: 'drapeA', rod: 1, seed: 0.44, bare: 0.3, tone: LINEN }], cover: 1 },
  { room: LIVING, no: 10, at: [4255, -540], n: [0, 1], w: 950, rods: [net(-0.555, 0.515), pole(-2.06, 0.53, { drawn: false })], cloth: [{ name: 'bayB', seed: 0.58, bare: 0.6 }, { name: 'drapeB', rod: 1, seed: 0.67, bare: 0.3, tone: LINEN }, { name: 'drapeD', rod: 1, seed: 0.83, bare: 0.3, tone: LINEN }], cover: 1 },
  { room: LIVING, no: 6, at: [2180, -340], n: [1, 0], w: 400, rods: [net(-0.335, 0.12, { brackets: [-0.30, 0.10] })], cloth: [{ name: 'sideA', seed: 0.36, bare: 0.3 }], cover: 1 },
  { room: LIVING, no: 12, at: [4800, -340], n: [-1, 0], w: 400, rods: [net(-0.12, 0.335, { brackets: [-0.10, 0.30] })], cloth: [{ name: 'sideB', seed: 0.91, bare: 0.3 }], cover: 1 },
  { room: DINING, no: 4, at: [6560, 220], n: [0, 1], w: 950, rods: [net(-0.555, 0.525), pole(-0.80, 0.80, { brackets: [-0.60, 0.60] })], cloth: [{ name: 'bayB', late: 9.3, seed: 0.27, bare: 0.6 }, { name: 'drapeB', rod: 1, late: 7.1, seed: 0.52, bare: 0.3, tone: LINEN }, { name: 'drapeA', rod: 1, late: 13.7, seed: 0.74, bare: 0.3, tone: LINEN }], cover: 1 },
  // kitchen: a short net over the sink, a longer one pushed aside from the window that stands open, both above the worktop
  { room: KITCHEN, no: 17, at: [7070, 12780], n: [0, -1], w: 810, rods: [{ y: 2.28, z: 0.085, from: -0.53, to: 0.425, brackets: [-0.47, 0.415] }], cloth: [{ name: 'sinkB', seed: 0.66, bare: 0.6 }], cover: 1 },
  { room: KITCHEN, no: 18, at: [6160, 12780], n: [0, -1], w: 810, rods: [{ y: 2.28, z: 0.10, from: -0.44, to: 0.78, brackets: [-0.43, 0.60] }], cloth: [{ name: 'sinkA', seed: 0.52, bare: 0.15 }], cover: 0 },
  { room: KITCHEN, no: 19, at: [4887, 12780], n: [0, -1], w: 550, rods: [thin], cloth: [{ name: 'cafeA', seed: 0.18, bare: 0.5 }], cover: 1 },
  { room: KITCHEN, no: 20, at: [4237, 12780], n: [0, -1], w: 550, rods: [thin], cloth: [{ name: 'cafeB', seed: 0.39, bare: 0.3 }], cover: 0 },
];
export function hangings(h) {
  for (const q of HANGS) {
    for (const p of h.in_(q.room).filter(p => p.kind === 'curtain' && p.no === q.no)) h.rm(p);
    for (const s of h.W.get(q.room).segs) for (const w of s.wins) if (w.win.i === q.no) w.win.cover = q.cover;
    h.add(q.room, 'curtain', q.at, q.n, q.w, 200, 2400, { style: 'hung', no: q.no, rods: q.rods, cloth: q.cloth, y: 0 });
  }
}
