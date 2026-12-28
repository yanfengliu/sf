import { SLOPE, WALL, round, place, street } from './plan.js';

// All the moving stairs here go up. One tread every second, including the
// level stretch at either comb. The motion follows the city's seconds.
export const PITCH = 0.4, PERIOD = 1, FAR = 2.4;
export const movingTime = sf => {
  const b = sf?.dress?.people?.residents?.base;
  return b ? b.T + sf.clock - b.clock : (sf?.clock ?? 0);
};
export function flight(e) {
  const [a, b] = e.lanes?.[0] ?? [-e.half + WALL + 0.02, -0.1];
  // At Van Ness and the short Embarcadero entrance start dropping before
  // the concrete overhead gets too close to the heads of tall riders.
  const lid = e.lanes ? Infinity : e.end - (round(e) ? e.half : WALL + 0.02);
  const start = e.first ?? Math.min(lid - 5.6, e.station === 'montgomery' || e.station === 'powell' ? 1.65 : 2.0);
  const top = start - 0.6, count = Math.round((e.end + FAR - 1.05 - top) / PITCH), foot = top + count * PITCH;
  const left = a + 0.26, right = b - 0.3, y = street(e, start, (a + b) / 2) + 0.016;
  const drop = Math.min(e.floor ?? Infinity, (foot - start - PITCH) * SLOPE);
  return { x: e.x, z: e.z, turn: e.turn, top, start, foot, count, y, left, right, drop };
}
export const treadY = (f, u) => f.y - Math.min(f.drop, Math.max(0, u - f.start) * SLOPE);
export function ascent(e) {
  const f = flight(e), v = (f.left + f.right) / 2, at = place(e), on = u => [...at(u, v), treadY(f, u)];
  // The divider at the Mission entrances extends 1.35 m into the plaza.
  // Walk past its end before turning towards the ordinary way out.
  return [on(f.foot + 0.65), on(f.foot), on(f.start + f.drop / SLOPE), on(f.start), on(f.top), [...at(0, v), street(e, 0, v) + 0.012], [...at(e.front ? -e.front - 0.7 : -2.9, v), NaN]];
}
