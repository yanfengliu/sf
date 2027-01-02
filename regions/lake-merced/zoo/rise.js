// The small relief of the meadows of the Savanna that no survey shows: hummocks between the worn ways, bowls where animals roll, the ways themselves trodden a hand deep. rise(x, z): metres that the drawn meadow (field/) lies above the ground of the city, 0 outside of it and never below 0. Whoever stands something on the meadow, a hoof, a stone, a log, adds it to sf.groundAt(x, z).
// Plain numbers and no state: the same on every machine, in the page, in its helpers and in Node.
import { NORTH, POOLS, SOUTH } from './plan.js';
import { SAVANNA, SAVANNA_NORTH, TRACKS } from './places.js';
const { floor, hypot, max, min } = Math, soft = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (i, k) => { let n = Math.imul(i, 374761393) + Math.imul(k, 668265263) | 0; n = Math.imul(n ^ n >>> 15, 2246822519); n = Math.imul(n ^ n >>> 13, 3266489917); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
// Smooth chance numbers from 0 to 1.
export const drift = (a, b) => { const x = a * 0.819 + b * 0.574, z = b * 0.819 - a * 0.574, i = floor(x), k = floor(z), u = x - i, v = z - k, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v); return (hash(i, k) * (1 - f) + hash(i + 1, k) * f) * (1 - g) + (hash(i, k + 1) * (1 - f) + hash(i + 1, k + 1) * f) * g; };
const pieces = (P, closed) => P.slice(closed ? 0 : 1).map((q, i) => { const p = closed ? P[(i || P.length) - 1] : P[i]; return [p[0], p[1], q[0] - p[0], q[1] - p[1], 1 / max(1e-9, (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2)]; });
export const gap = (L, x, z) => { let d = 1e9; for (const [a, b, u, v, k] of L) { const t = max(0, min(1, ((x - a) * u + (z - b) * v) * k)), e = (x - a - u * t) ** 2 + (z - b - v * t) ** 2; if (e < d) d = e; } return Math.sqrt(d); };
export const within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > z !== P[j][1] > z && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const same = (p, q) => Math.abs(p[0] - q[0]) < 0.05 && Math.abs(p[1] - q[1]) < 0.05, sides = P => P.map((p, i) => [P[(i || P.length) - 1], p]), between = (q, L) => L.some(r => same(q[0], r[0]) && same(q[1], r[1]) || same(q[0], r[1]) && same(q[1], r[0]));
const OUTLINE = [...sides(SOUTH).filter(q => !between(q, sides(NORTH))), ...sides(NORTH).filter(q => !between(q, sides(SOUTH)))].flatMap(q => pieces(q)), REACH = [SOUTH, NORTH].flat().reduce((o, [x, z]) => [min(o[0], x), max(o[1], x), min(o[2], z), max(o[3], z)], [1e9, -1e9, 1e9, -1e9]); // the two meadows are one piece of ground: where they meet on the western bank there is no edge
const TRAILS = TRACKS.flatMap(([, w]) => pieces(w)); export const WAYS = [SAVANNA, SAVANNA_NORTH].flatMap(s => s.ways.flatMap(w => pieces(w))), BOWLS = [...SAVANNA.dust, ...SAVANNA_NORTH.dust], EATEN = [...SAVANNA.browse.map(b => [b[0], b[1], 2.3]), ...[...SAVANNA.hay, ...SAVANNA_NORTH.hay].map(h => [h[0], h[1], h[2] + 1.5])];
// Metres from the outline of the meadows, below 0 outside of both.
export const edge = (x, z) => { if (x < REACH[0] - 2 || x > REACH[1] + 2 || z < REACH[2] - 2 || z > REACH[3] + 2) return -9; const g = gap(OUTLINE, x, z); return within(SOUTH, x, z) || within(NORTH, x, z) ? g : -g; };
// Metres to the shore of the nearest pool, below 0 in the water.
const SHORES = POOLS.map(p => pieces(p.ring, true)), WATER = POOLS.map(({ ring }) => [Math.min(...ring.map(p => p[0])) - 4, Math.max(...ring.map(p => p[0])) + 4, Math.min(...ring.map(p => p[1])) - 4, Math.max(...ring.map(p => p[1])) + 4]);
export const shore = (x, z) => { let d = 9; for (let i = 0; i < SHORES.length; i++) { const [a, b, c, e] = WATER[i]; if (x < a || x > b || z < c || z > e) continue; const g = gap(SHORES[i], x, z); if (within(POOLS[i].ring, x, z)) return -g; if (g < d) d = g; } return d; };
// How worn a place is, 0 to 1: the ways, round the bundles of leaves and the hay. wide: metres more or less, for ragged edges.
export const worn = (x, z, wide = 0) => { let w = max(soft(1.25, 0.25, gap(WAYS, x, z) + wide), 0.74 * soft(0.95, 0.12, gap(TRAILS, x, z) + wide * 0.7)); for (const [a, b, r] of EATEN) w = max(w, soft(r + 0.5, r - 0.9, hypot(x - a, z - b) + wide)); return w; };
export function rise(x, z, e = edge(x, z)) {
  if (e <= 0) return 0; const s = shore(x, z); if (s <= 0) return 0; const t = soft(0, 1.1, e) * soft(0, 1.3, s); let h = 0.018 + 0.052 * drift(x / 3.1 + 4.7, z / 3.1) + 0.030 * drift(x / 1.37, z / 1.37 + 9.2) + 0.013 * drift(x / 0.66 + 31, z / 0.66); const w = worn(x, z), rim = soft(0.5, 1.0, w) ; h += (0.022 - h) * 0.72 * w + 0.012 * 4 * w * (1 - w) * (1 - rim * 0.5);
  for (const [a, b, r] of BOWLS) { const d = hypot(x - a, z - b) / r; if (d < 1.5) h += (0.008 - h) * soft(1.05, 0.45, d) + 0.045 * soft(0.62, 0.98, d) * soft(1.45, 1.05, d); }
  return max(0.003 * min(1, s * 4), h * t);
}
