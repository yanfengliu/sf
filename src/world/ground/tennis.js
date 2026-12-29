// A tennis line is only five centimetres wide. Draw the ink in the
// surface material, with distances in the court's own frame. Split
// the final coats at the outside of that frame to retain their colours.
import { subtract, visibleCoats } from './coats.js';
import { COURT, FINE, TURN } from './yards.js';

export function paintCourts(Y, box, coats, draw) {
  const courts = [];
  for (let i = 0; i < Y.ck.length; i++) {
    const code = Y.ck[i];
    if (code !== COURT.TENNIS && code !== COURT.SINGLES) continue;
    const a = Y.ca, j = 5 * i;
    const x = box[0] + a[j] / FINE, z = box[1] + a[j + 1] / FINE, t = a[j + 2] / TURN;
    const dx = Math.cos(t), dz = Math.sin(t), h = a[j + 3] / (2 * FINE), w = a[j + 4] / (2 * FINE);
    // Keep the edge of the patch away from the filter on the sideline.
    const H = h + .36, W = w + .36;
    const p = (u, v) => [x + u * dx - v * dz, z + u * dz + v * dx];
    const l = H * Math.abs(dx) + W * Math.abs(dz), b = H * Math.abs(dz) + W * Math.abs(dx);
    courts.push({ x0: x - l, z0: z - b, x1: x + l, z1: z + b, rings: [[p(-H, -W), p(H, -W), p(H, W), p(-H, W)]],
      x, z, dx, dz, h, w: code === COURT.SINGLES ? -w : w, look: 0, tennis: true });
  }
  if (!courts.length) return visibleCoats(coats, draw);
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
}
