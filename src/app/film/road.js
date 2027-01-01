// The vehicles of a film as the traffic of the city has to know them (world/life/driving.js, invite), or others would drive through them. Plain numbers, no three.js.
//   sizeOf(kind)                                → { L, W, rail }      metres; rail: on the tracks of the cable cars
//   onRoad([{ L, W, rail, path }], end)         → what invite() takes      path(w): where the middle is w seconds of the city after the beginning of the film, end: when it is over
// They are there half a minute before the film begins, so that whoever comes behind has fallen back by then.
import { CLOCK } from './plan.js';
import { SPECS } from '../../world/assets/cars/specs.js';
export const sizeOf = kind => { if (kind === 'powell') return { L: 8.4, W: 2.4, rail: true }; const q = SPECS.find(s => s.name === (kind === 'taxi' ? 'liftback' : kind)); return { L: q?.L ?? 4.6, W: q?.W ?? 1.8, rail: false }; };
export function onRoad(vehicles, end, { step = 0.25, before = 30, after = 2 } = {}) {
  const n = Math.ceil((end + before + after) / step) + 1; return vehicles.map(({ L, W, rail, path }) => {
    const rows = new Float32Array(n * 5), at = w => { const { at: p } = path(w); return [p[0], p.at(-1)]; };
    for (let i = 0; i < n; i++) { const w = i * step - before, [x, z] = at(w), a = at(w - 0.05), b = at(w + 0.05), u = path(w).ahead, l = Math.hypot(u[0], u.at(-1)) || 1; rows.set([x, z, u[0] / l, u.at(-1) / l, Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1], i * 5); }
    return { L, W, rail, from: CLOCK - before, step, rows };
  });
}
