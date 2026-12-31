// Where a cat of the city may lie or sit: on a garden wall beside a sidewalk, on the landing before a street door, on a window seat or a cat tree, on the bonnet of a parked car. Read from what the city knows anyway, never placed by hand. No three.js, no clock.
import { hash } from './coats.js';

const { floor, hypot, abs, min, max, atan2, ceil } = Math;
export const SQUARE = 100; // metres: a square of the city this wide has at most one cat on a garden wall
const WALL = 7, WALK = 1, MARGIN = 10, WAY = 9; // see ground/facts.js: a wall between two levels, sidewalk; the map of the squares begins so many metres outside its sheet

// The best places on the garden walls of one map sheet. G: its ground (ground.bin), Y: its yards (yard.bin), as plain arrays; box: the sheet in the world
// -> for each square of the city that has some: { sx, sz, list: [[x, z, turn along the wall, turn towards the sidewalk, height over the sidewalk, how busy the street is], ...] }
export function walls(G, Y, box, most = 3) {
  const W = box[2] - box[0] + MARGIN * 2, what = (x, z) => { const i = floor(x - box[0] + MARGIN), j = floor(z - box[1] + MARGIN); return i < 0 || j < 0 || i >= W ? 255 : G.what[j * W + i]; }, squares = new Map(); let o = 0, w = 0;
  for (let i = 0; i < G.ln.length; i++) { const c = G.ln[i]; if (G.lk[i] === WALL) { for (let k = 0; k + 1 < c; k++) {
    const p = (o + k) * 2, h = (w + k) * 3, ax = G.lp[p], az = G.lp[p + 1], dx = G.lp[p + 2] - ax, dz = G.lp[p + 3] - az, l = hypot(dx, dz); if (l < 1.1) continue;
    const top = G.wy[h + 2], end = G.wy[h + 5], low = min(top - G.wy[h], end - G.wy[h + 3]), high = max(top - G.wy[h], end - G.wy[h + 3]); if (low < 0.35 || high > 1.6 || abs(end - top) > l * 0.08) continue;
    for (let n = floor(l / 1.6) || 1, q = 0; q < n; q++) { const u = (q + 0.5) / n, x = ax + dx * u, z = az + dz * u; if (x < box[0] || z < box[1] || x >= box[2] || z >= box[3]) continue; const nx = dz / l, nz = -dx / l; if (![0.8, 1.5, 2.3].some(d => what(x + nx * d, z + nz * d) === WALK)) continue;
      const sx = floor(x / SQUARE), sz = floor(z / SQUARE), key = sx + ',' + sz, r = hash(Math.round(x * 4), Math.round(z * 4), 71); if (!squares.has(key)) squares.set(key, { sx, sz, list: [] }); const L = squares.get(key).list; if (L.length >= most * 4 && r > L[L.length - 1][6]) continue; L.push([x, z, atan2(dx, dz), atan2(nx, nz), low + (high - low) * 0.5, 0, r]); L.sort((a, b) => a[6] - b[6]); if (L.length > most * 4) L.pop(); }
  } w += c; } o += c; }
  // Nothing may stand on the wall, and nobody walks through a cat: a railing along it keeps cats away
  const F = []; if (Y) for (let i = 0; i < Y.fk.length / 4; i++) F.push([0, 1, 2, 3].map(k => box[k & 1] + Y.fa[i * 4 + k] / 40)); const free = (x, z) => !F.some(f => apart(x, z, ...f) < 0.75);
  const busy = (x, z) => { let best = 30, k = 0, a = 0; for (let i = 0; i < G.wn.length; i++) { for (let j = 0; j + 1 < G.wn[i]; j++) { const p = (a + j) * 2, d = apart(x, z, G.wp[p], G.wp[p + 1], G.wp[p + 2], G.wp[p + 3]); if (d < best) { best = d; k = G.wa[i * WAY + 2]; } } a += G.wn[i]; } return k; };
  const out = []; for (const s of squares.values()) { s.list = s.list.filter(q => free(q[0], q[1])).slice(0, most).map(q => { q[5] = busy(q[0], q[1]); return q.slice(0, 6); }); if (s.list.length) out.push(s); } return out;
}
export function apart(x, z, ax, az, bx, bz) { const w = bx - ax, h = bz - az, t = max(0, min(1, ((x - ax) * w + (z - az) * h) / (w * w + h * h || 1))); return hypot(x - ax - w * t, z - az - h * t); }

// The landing before street door k of a house. W: where one can walk in it (interiors/ways.js), with the heights before its doors (porch.js); side: 1 or -1, which side of the door the cat leaves free
// -> { x, z, y: height above the foot of the house, out: turn to the street, deep: how far the landing reaches out from the door } or null
export function landing(W, k, side = 1) {
  const g = W.gates[k], m = W.porch?.[k]; if (!m || g.shop) return null; const s = [-g.n[1], g.n[0]], at = (u, v) => { const x = g.at[0] + s[0] * u - g.n[0] * v, z = g.at[1] + s[1] * u - g.n[1] * v, i = floor((x - m.x0) / 0.1), j = floor((z - m.z0) / 0.1); return i < 0 || j < 0 || i >= m.w || j >= m.h ? NaN : m.y[j * m.w + i]; };
  const y = at(0, 0.45); if (!(y === y)) return null; let deep = 0.45; while (deep < 2.4 && abs(at(0, deep + 0.1) - y) < 0.012) deep += 0.1; if (deep < 0.6) return null;
  const flat = (u, v, r = 0.22) => { for (let a = -r; a <= r + 1e-6; a += r / 2) for (let b = -r; b <= r + 1e-6; b += r / 2) if (!(abs(at(u + a, v + b) - y) < 0.012)) return false; return true; };
  for (const v of [deep - 0.27, deep - 0.32]) for (const u of [g.w / 2 - 0.08, g.w / 2 - 0.2, g.w / 2 - 0.3]) for (const e of [side, -side]) if (v > 0.3 && flat(u * e, v)) { const p = W.toWorld(g.at[0] + s[0] * u * e - g.n[0] * v, g.at[1] + s[1] * u * e - g.n[1] * v), a = W.toWorld(0, 0), b = W.toWorld(-g.n[0], -g.n[1]); return { x: p[0], z: p[1], y, out: atan2(b[0] - a[0], b[1] - a[1]), deep }; }
  return null;
}

// On a window seat, a cushion in a bay or the top of a cat tree. p: what the room says about it (interiors/cell.js), wins: the windows of the room -> { at, dir: towards the window, sill: how far the window begins above the place, wide } or null
export function perch(p, wins) {
  const [nx, nz] = p.n, s = [nz, -nx], put = (u, v, y) => [p.at[0] + s[0] * u + nx * v, p.at[1] + y, p.at[2] + s[1] * u + nz * v]; let at, wide;
  if (p.kind === 'cattree') { at = put(-0.2 * p.w, -0.15 * p.d, -0.004); wide = 0.3; } else if (p.kind === 'windowseat') { if (p.w < 0.85) return null; at = put(0, -0.05, 0.012); wide = p.w > 1.15 ? 0.45 : 0.26; } else { if (p.w < 0.9 || p.d < 0.4) return null; at = put(0, p.soft ? -p.d / 2 + 0.3 : -p.d / 2 + 0.25, 0); wide = 0.5; }
  let best = null, near = 1.9; for (const w of wins) { const l = hypot(w[3], w[4]) || 1, x = at[0] - w[0], z = at[2] - w[2], inn = -(x * w[3] + z * w[4]) / l, off = abs(x * w[4] - z * w[3]) / l, d = inn + max(0, off - 0.4) * 1.3; if (inn > 0.05 && d < near) { near = d; best = [w, l, inn, off]; } }
  if (!best) return null; const [w, l, , off] = best, dir = off < 0.6 ? atan2(w[3] / l, w[4] / l) : atan2(w[0] + w[3] / l * 0.6 - at[0], w[2] + w[4] / l * 0.6 - at[2]); return { at, dir, sill: w[1] - w[7] / 2 - at[1], wide, soft: p.kind !== 'bayseat' || p.soft };
}
void ceil;
// On the bonnet of a parked car, across it, where that is level enough to lie on. Measured on the models themselves; tools/cattest.mjs looks whether they still fit: how far before the middle of the car (m), how high over the road (m), how much it leans to the front (degrees)
export const BONNET = { hatch: [1.27, 0.943, 10.5], sedan: [1.33, 0.954, 7.5], boxy: [1.23, 0.909, 6.3], liftback: [1.45, 0.978, 11.2], crossover: [1.39, 1.07, 7.9], suv: [1.53, 1.164, 6.7], pickup: [1.68, 1.149, 5.6], ev: [1.3, 1.021, 8.6] };
const LEVEL = Math.cos(15 * Math.PI / 180); // steeper than that nobody lies there: a car that stands uphill has a level bonnet, one that stands downhill has none
// m: the matrix of the car (16 numbers, column after column), side: -1 .. 1, which way the cat lies
export function bonnet(name, m, side = 1) { const q = BONNET[name]; if (!q) return null; const [z, y, a] = [-q[0], q[1], q[2] * Math.PI / 180], c = Math.cos(a), s = -Math.sin(a), k = side < 0 ? -1 : 1, up = [0, 1, 2].map(i => m[4 + i] * c + m[8 + i] * s); if (up[1] < LEVEL) return null; return { at: [0, 1, 2].map(i => m[4 + i] * y + m[8 + i] * z + m[12 + i]), up, dir: Math.atan2(m[0] * k, m[2] * k) + side * 0.3, front: Math.atan2(-m[8], -m[10]) }; }
