// What hangs at the windows of this flat: nets of thin voile on brass rods, pushed aside where a window stands open on a warm afternoon. Which cloth it is, how it was cut and gathered and what air moves it: tools/bake/interiors/cloth/hung.77.mjs; the numbers of the windows and the places of the rods have to be the same there.
// Places as in that file: middle of the window on the face of the wall [x, z] in millimetres of the plan; along the rod x = [n.z, -n.x] of the plan, metres.
import { DINING, KITCHEN, LIVING } from './plan.js';

const HANGS = [
  { room: LIVING, no: 0, at: [980, 220], n: [0, 1], w: 950, rods: [{ y: 2.47, z: 0.10, from: -0.79, to: 0.76, brackets: [-0.62, 0.62] }], cloth: [{ name: 'frontA', seed: 0.31, bare: 0.15 }, { name: 'frontB', seed: 0.77, bare: 0.15 }], cover: 0 },
  { room: KITCHEN, no: 18, at: [6160, 12780], n: [0, -1], w: 810, rods: [{ y: 2.28, z: 0.10, from: -0.44, to: 0.78, brackets: [-0.43, 0.60] }], cloth: [{ name: 'sinkA', seed: 0.52, bare: 0.15 }], cover: 0 },
];
export function hangings(h) {
  for (const q of HANGS) {
    for (const p of h.in_(q.room).filter(p => p.kind === 'curtain' && p.no === q.no)) h.rm(p);
    for (const s of h.W.get(q.room).segs) for (const w of s.wins) if (w.win.i === q.no) w.win.cover = q.cover;
    h.add(q.room, 'curtain', q.at, q.n, q.w, 200, 2400, { style: 'hung', no: q.no, rods: q.rods, cloth: q.cloth, y: 0 });
  }
}
void DINING;
