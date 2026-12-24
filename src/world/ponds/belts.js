// Where the plants of reeds.js stand, and the mud they stand on. Plain numbers, for a helper.
import { SOFT, STONE, W as SPOTS, H as ROWS } from '../ground/yards.js'; import { deckAt } from './decks.js';
export const WIDE = 512; const CELL = 36;

const wave = (x, z) => 0.5 + 0.25 * Math.sin(x * 0.21 + z * 0.13 + 2) + 0.25 * Math.sin(x * -0.09 + z * 0.27);
// Every stretch of natural shore: f(o, a, b, l, nx, nz, mix) with the way away from the water (nx, nz) and mix(k, t) for byte k of the shore at share t of the stretch.
function shores(list, f) { for (const o of list) { if (o.kind > 1) continue; o.rings.forEach((R, q) => { const S = o.shore[q], n = R.length; if (S) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = R[i], b = R[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 0.02) f(o, a, b, l, (b[1] - a[1]) / l, -(b[0] - a[0]) / l, (k, t) => S[i * 4 + k] * (1 - t) + S[j * 4 + k] * t); } }); } }

// Every tuft along every shore. list: ponds() -> { tufts: x, ground, z, rank, height, width, kind + share of dead stalks, depth of water of each; cells; n }
export function growReeds(list) {
  let T = []; let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  shores(list, (o, a, b, l, nx, nz, mix) => {
    // sedge along the edge
    for (let s = rnd() * 0.42; s < l; s += 0.42) { const t = s / l, green = mix(3, t) / 255, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; if (rnd() > green * (0.35 + 0.75 * wave(x, z))) continue; const d = -0.10 + 0.5 * rnd() * rnd(), up = Math.min(0.5, mix(1, t) * 0.02) * Math.max(0, d) / 0.7; T.push([x + nx * d, o.level + up - 0.06, z + nz * d, 0, 0.42 + 0.48 * rnd(), 0.75 + 0.35 * rnd(), 1.08 + 0.12 * rnd(), Math.max(0, 0.06 - up)]); }
    // the belt of bulrush: rows from the water inland
    for (let r = -0.75; r < 25; r += 0.72) for (let s = rnd() * 0.8; s < l; s += 0.8) { const t = s / l, belt = mix(0, t) / 10; if (belt < 0.75) continue; const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, w = wave(x * 0.6, z * 0.6), d = r + (rnd() - 0.5) * 0.7; if (d > belt * (0.82 + 0.36 * rnd()) || d < -0.25 - 0.6 * w || belt < 2 && rnd() > 0.55) continue; const h1 = mix(1, t) * 0.02, h5 = mix(2, t) * 0.02, up = d <= 0 ? -0.25 : d < 1.2 ? h1 * d / 1.2 : h1 + (h5 - h1) * Math.min(1, (d - 1.2) / 3.8); if (up > 1.6) continue;
      const tall = 1.75 + 0.95 * w + 0.35 * (rnd() - 0.5), old = 0.08 + 0.40 * wave(x * 1.7 + 9, z * 1.7) ** 1.5 + 0.10 * rnd(); T.push([x + nx * d, o.level + up - 0.10, z + nz * d, 0, tall * (d < -0.2 ? 0.92 : 1), 0.95 + 0.35 * rnd(), old, Math.max(0, 0.10 - up)]); }
  });
  T = T.filter(t => { const y = deckAt(t[0], t[2], 0.35); return y === null || t[1] + t[4] < y - 0.2; }); /* none grow through a deck */
  const key = t => Math.floor((t[2] + 4000) / CELL) * 4096 + Math.floor((t[0] + 10000) / CELL), by = new Map(); for (const t of T) { const k = key(t), l = by.get(k); if (l) l.push(t); else by.set(k, [t]); }
  const n = T.length, out = new Float32Array(Math.ceil(n / WIDE) * WIDE * 8), cells = []; let at = 0; for (const l of by.values()) { for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, top = 0; const first = at; l.forEach((t, i) => { t[3] = i / l.length; out.set(t, at++ * 8); x0 = Math.min(x0, t[0]); x1 = Math.max(x1, t[0]); y0 = Math.min(y0, t[1]); y1 = Math.max(y1, t[1] + t[4]); z0 = Math.min(z0, t[2]); z1 = Math.max(z1, t[2]); top = Math.max(top, t[4]); }); cells.push(first, l.length, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 + 1, top); }
  return { tufts: out, cells: Float64Array.from(cells), n };
}

// In a sheet's map of looks (yard.bin): dark mud with old stalks under the reeds, bare earth at the foot of green banks. Nothing else grows there.
export function marsh(y, [x0, z0, x1, z1], list) {
  const near = list.filter(o => o.kind < 2 && o.box[0] < x1 + 30 && o.box[2] > x0 - 30 && o.box[1] < z1 + 30 && o.box[3] > z0 - 30); if (!near.length || !y?.id) return y; const rows = y.soft.length / 6; if (SOFT + rows > 254) return y;
  const add = [[0.058, 0.044, 0.026], [0.075, 0.058, 0.036]].flatMap(c => [STONE.names.indexOf('sand'), ...c.map(v => Math.round(Math.sqrt(v) * 255)), 0, 0]), soft = new Uint8Array(y.soft.length + add.length); soft.set(y.soft); soft.set(add, y.soft.length); y.soft = soft; const sx = SPOTS / (x1 - x0), sz = ROWS / (z1 - z0), id = y.id;
  shores(near, (o, a, b, l, nx, nz, mix) => { for (let s = 0; s < l; s += 0.4) { const t = s / l, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, belt = mix(0, t) / 10, mud = belt >= 0.75 ? belt * 0.95 + 0.3 : 0.25 + 0.5 * wave(x * 2.1, z * 2.1); for (let d = -0.6; d < mud; d += 0.4) { const i = Math.floor((x + nx * d - x0) * sx), j = Math.floor((z + nz * d - z0) * sz); if (i >= 0 && j >= 0 && i < SPOTS && j < ROWS) id[j * SPOTS + i] = SOFT + rows + (belt >= 0.75 ? 0 : 1); } } });
  return y;
}
