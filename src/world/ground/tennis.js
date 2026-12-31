// The line of a court is only five centimetres wide. Draw the ink in the
// surface material, with distances in the court's own frame. Split
// the final coats at the outside of that frame to retain their colours.
// So the lines of all hard courts hold from the air. Not in here: pitches
// of grass, and a court whose lines lie on those of another one; lots.js
// paints them on top. Returns the numbers of the courts drawn here.
import { subtract, visibleCoats } from './coats.js';
import { COURT, FINE, TURN } from './yards.js';

// How the surface knows the game (streets.js); 2 is tennis, a width below 0 the singles court.
export const GAME = { [COURT.TENNIS]: 2, [COURT.SINGLES]: 2, [COURT.BASKETBALL]: 3, [COURT.HALF]: 4, [COURT.PICKLEBALL]: 5, [COURT.VOLLEYBALL]: 6, [COURT.FOUR_SQUARE]: 7 };
// Do two convex outlines with the same turning sense overlap?
const meet = (a, b) => ![[a, b], [b, a]].some(([p, q]) => p.some((o, i) => { const e = p[(i + 1) % p.length]; return q.every(r => (e[0] - o[0]) * (r[1] - o[1]) - (e[1] - o[1]) * (r[0] - o[0]) <= 0); }));

export function paintCourts(Y, box, coats, draw) {
  const courts = [], inked = new Set(), tennis = i => GAME[Y.ck[i]] === 2;
  for (const i of [...Y.ck.keys()].filter(i => GAME[Y.ck[i]]).sort((a, b) => tennis(b) - tennis(a) || a - b)) {
    const code = Y.ck[i];
    const a = Y.ca, j = 5 * i;
    const x = box[0] + a[j] / FINE, z = box[1] + a[j + 1] / FINE, t = a[j + 2] / TURN;
    const dx = Math.cos(t), dz = Math.sin(t), h = a[j + 3] / (2 * FINE), w = a[j + 4] / (2 * FINE);
    // Keep the edge of the patch away from the filter on the sideline.
    const H = h + .36, W = w + .36;
    const p = (u, v) => [x + u * dx - v * dz, z + u * dz + v * dx];
    const l = H * Math.abs(dx) + W * Math.abs(dz), b = H * Math.abs(dz) + W * Math.abs(dx);
    const own = (e) => [p(-h - e, -w - e), p(h + e, -w - e), p(h + e, w + e), p(-h - e, w + e)];
    if (!tennis(i) && courts.some(c => c.x1 > x - l && c.x0 < x + l && c.z1 > z - b && c.z0 < z + b && (meet(own(.03), c.rings[0]) || meet(own(.36), c.own)))) continue;
    inked.add(i);
    courts.push({ own: own(.03), game: GAME[code], x0: x - l, z0: z - b, x1: x + l, z1: z + b, rings: [[p(-H, -W), p(H, -W), p(H, W), p(-H, W)]],
      x, z, dx, dz, h, w: code === COURT.SINGLES ? -w : w, look: 0, tennis: true });
  }
  if (!courts.length) { visibleCoats(coats, draw); return inked; }
  // A few lines extend beyond the coloured outlines. Fill these gaps
  // with the underlying yard material. Split each visible polygon once
  // per intersecting court so a line never lies on a second surface.
  visibleCoats([...courts, ...coats], (ring, c) => {
    if (c.tennis) { draw(ring, c, c); return; }
    let parts;
    for (const t of courts) {
      if (c.x1 <= t.x0 || c.x0 >= t.x1 || c.z1 <= t.z0 || c.z0 >= t.z1) continue;
      const keep = [];
      for (const p of parts ?? [ring]) {
        const q = subtract(p, t.rings[0], keep);
        if (q) draw(q, c, t);
      }
      parts = keep;
      if (!parts.length) return;
    }
    if (parts) for (const p of parts) draw(p, c);
    else draw(ring, c);
  });
  return inked;
}
