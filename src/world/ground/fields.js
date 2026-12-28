// The last field crosses the edge of the street mesh. Clip to the
// measured ground on both sides so the two halves meet at the same height.
import { Lay } from './lay.js';
import { gridirons, within } from './outlines.js';
import { CITY_SOUTH } from './facts.js';

export function pastEdge(Y, street, lot) {
  if (!Y.bend) return street;
  const p = Float32Array.from(Y.bend), n = Y.bendI.length / 3;
  let x0 = Infinity, x1 = -Infinity, z1 = CITY_SOUTH;
  for (let i = 0; i < p.length; i += 3) {
    p[i + 1] /= 20;
    x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z1 = Math.max(z1, p[i + 2]);
  }
  const field = new Lay(p, Y.bendI, new Uint8Array(n).fill(lot), [x0, CITY_SOUTH, x1, z1]);
  return { over(poly, ok, emit) {
    street.over(poly, ok, emit);
    if (poly.some(p => p[1] > CITY_SOUTH)) field.over(poly, ok, emit);
  } };
}

// A block stencil, drawn from strokes in metres. Viewed from each
// sideline the numbers rise from the nearest goal to 50 at midfield.
const stroke = [
  [-0.35, 0.81, 0.35, 0.81], [0.35, 0.81, 0.35, 0], [0.35, 0, 0.35, -0.81],
  [-0.35, -0.81, 0.35, -0.81], [-0.35, -0.81, -0.35, 0], [-0.35, 0, -0.35, 0.81],
  [-0.35, 0, 0.35, 0],
];
const digits = ['012345', '12', '01643', '01623', '5612', '05623'];
export function fields(Y, coats, line, panel) {
  for (const { x, z, dx, dz, scale, end, track } of gridirons(Y, coats)) {
    const point = (u, v) => [x + scale * (u * dx - v * dz), z + scale * (u * dz + v * dx)];
    const draw = (A, B, width) => {
      const u = B[0] - A[0], v = B[1] - A[1], len = Math.hypot(u, v);
      if (len < 0.01) return;
      const n = Math.ceil(len / 12);
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n;
        line(A[0] + t * u, A[1] + t * v, u / len, v / len, len / (2 * n), width / 2);
      }
    };
    const stripe = (u, v, r, s, width = 0.11) => draw(point(u, v), point(r, s), width * scale);
    const yard = 0.9144, H = 60 * yard, goal = 50 * yard, W = 24.384;
    for (const d of [-1, 1]) {
      if (end) panel([point(d * goal, -d * W), point(d * H, -d * W), point(d * H, d * W), point(d * goal, d * W)], end);
      stripe(-H, d * W, H, d * W, 0.18);
      stripe(d * H, -W, d * H, W, 0.18);
      if (Y.bend) stripe(-25.5, d * (W + 0.85), 25.5, d * (W + 0.85), 1.14);
      for (let j = -4; j <= 4; j++) {
        const digit = (number, cx) => {
          for (const m of digits[number]) {
            const [u, v, r, s] = stroke[m];
            stripe(cx + d * u, d * (W - 7.35 - v), cx + d * r, d * (W - 7.35 - s), 0.195);
          }
        };
        digit(5 - Math.abs(j), j * 10 * yard - d * 0.53);
        digit(0, j * 10 * yard + d * 0.53);
        if (j) {
          const u = j * 10 * yard, sign = Math.sign(u);
          stripe(u + sign * 1.26, d * (W - 7.98), u + sign * 1.73, d * (W - 8.23), 0.13);
          stripe(u + sign * 1.26, d * (W - 8.48), u + sign * 1.73, d * (W - 8.23), 0.13);
        }
      }
    }
    for (let j = -50; j <= 50; j++) {
      const u = j * yard;
      if (j % 5 === 0) stripe(u, -W, u, W, Math.abs(j) === 50 ? 0.18 : 0.11);
      else for (const d of [-1, 1]) {
        stripe(u, d * (W - 0.88), u, d * (W - 0.27), 0.10);
        stripe(u, d * 8.13, u, d * 8.74, 0.10);
      }
    }
    if (track) lanes(track, draw);
  }
}

// Fit complete lanes to the narrowest measured part of the track.
// Each bend follows the offset of its measured inside edge.
function lanes(c, draw) {
  const r = c.rings[1], n = r.length;
  const normals = r.map(([x, z], i) => {
    const [a, b] = r[(i + 1) % n], l = Math.hypot(a - x, b - z);
    const u = (b - z) / l, v = (x - a) / l;
    const d = within(c, (x + a) / 2 + u * 0.3, (z + b) / 2 + v * 0.3) ? 1 : -1;
    return [u * d, v * d];
  });
  const arc = t => r.map(([x, z], i) => {
    const [a, b] = normals[(i + n - 1) % n], [u, v] = normals[i];
    const d = t / Math.max(1, 1 + a * u + b * v);
    return [x + d * (a + u), z + d * (b + v)];
  });
  const inner = arc(0.12);
  let outer = inner;
  for (let j = 0; j <= 9; j++) {
    const lane = arc(0.12 + 1.17 * j);
    if (lane.some(([x, z]) => !within(c, x, z))) break;
    lane.forEach((a, i) => draw(a, lane[(i + 1) % n], 0.065));
    outer = lane;
  }
  for (let i = 0; i < n; i++) {
    const a = inner[(i + 1) % n];
    if (Math.hypot(a[0] - inner[i][0], a[1] - inner[i][1]) > 60) draw(inner[i], outer[i], 0.08);
  }
}
