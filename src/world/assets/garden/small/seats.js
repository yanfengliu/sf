// Good places for a bee on the three flower heads: an open petal of an outer flower that lies well, with air above it and room to walk down to the middle of the flower. Looked for once, away from the page; pure numbers, no three.js.
// A row has the seat (x, y, z in lengths of the head), the way it faces (3), the way up its petal (3), the place where a bee drinks from there (3), the way that one faces (3), and the petal, u and v of the seat (./petal.js).
import { flowers, ray, spot } from './petal.js';
import { GOLD, dot, norm, rng } from '../math.js';
import { flat } from './bee/axes.js';

export const ROW = 18, MANY = 64;
export const drinksAt = (u, v) => [u * 0.4, Math.max(0.24, v - 0.40)]; // u and v of the place where it drinks, from those of its seat
// The seat a bee finds that comes down on head c from direction d, with the place where it drinks from there, or null where it would sit badly. high: how much air it needs above it
export function seatAt(c, d, high = 0.125) {
  const free = (p, k) => !ray(c, p.map((x, i) => x + k[i] * 0.012), k, high), q = ray(c, [d[0] * 1.7, 0.2 + d[1] * 1.7, d[2] * 1.7], d.map(x => -x), 1.7); if (!q || !q.front || q.v < 0.56 || q.v > 0.84 || Math.abs(q.u) > 0.45 || dot(q.n, d) < 0.80) return null;
  const [u, v] = drinksAt(q.u, q.v), low = spot(q.petal, u, v), mid = q.p.map((x, k) => (x + low.p[k]) / 2); return low.n[1] < -0.3 || !free(q.p, q.n) || !free(low.p, low.n) || !free(mid, norm(q.n.map((x, k) => x + low.n[k]))) ? null : { ...q, low };
}
export function seats(c) {
  const r = rng(c * 13 + 5), out = new Float32Array(ROW * MANY), P = flowers(c).petals; let n = 0;
  for (let i = 0; n < MANY && i < 4000; i++) {
    const y = 1 - 1.2 * ((i * 0.7548776662) % 1), a = i * GOLD + r() * 0.5, w = Math.sqrt(Math.max(0, 1 - y * y)), q = seatAt(c, [w * Math.cos(a), y, w * Math.sin(a)]); if (!q) continue;
    let close = false; for (let k = 0; k < n; k++) if (Math.hypot(out[k * ROW] - q.p[0], out[k * ROW + 1] - q.p[1], out[k * ROW + 2] - q.p[2]) < 0.10) { close = true; break; } if (close && i < 2500) continue; const m = q.petal.m;
    out.set([...q.p, ...q.n, ...flat([m[3], m[4], m[5]], q.n), ...q.low.p, ...q.low.n, P.indexOf(q.petal), q.u, q.v], n++ * ROW);
  } return n === MANY ? out : out.slice(0, n * ROW);
}
