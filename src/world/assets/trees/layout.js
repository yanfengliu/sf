// Where every tree of a forest stands, which individual it is and what the graphics card is told about it. Only numbers, no three.js: a helper can do it while the page draws.
//   layout(src, models, more) -> { n, columns, D, C, M, Y, G, S, start, cx0, cz0, bw, bh, blocks }
// src: the `trees` entry of trees.bin as plain columns: n, species, hero, own, at, size, kind, seed, tint, cuts, cut; or a list of { x, y, z, id, H, R, seed, yaw?, k?, street?, cut? } with y the ground height; `k` forces one
// individual (in the file: bits 2 and up of kind[1], less one), `cut` are planes as in clear.js. models: { id, k, H, R, i: number of the model, lee, vary }, all there are.
// more: foot[i]: height of the ground at the foot of each tree of the file; bare[i]: that tree stands on a sidewalk. Trees there, and all from the city's list of street trees, have no leaves below head height.
// Trees are sorted by cell; SPAN x SPAN cells make a chunk and GROUP x GROUP chunks a block, so that each of them is one unbroken run. G holds all the shader values (pack() in table.js).
// On the CPU, C is the sphere around the tree (including x and z), M its model, Y its turn (times 2, plus 1 if its crown is cut back; for the single leaves next to the lens, near.js) and D just the remaining values needed by the camera and culling.
// D = foot height, width scale, height scale, sooner, value + 4 * decimetres bare of leaves, near distance. S = the sphere around each cell; start = first tree of each cell;
// blocks = { a, b: its first tree and the one after its last, s: the sphere around it, kids: the same for its chunks }.
import { across, cast, cleared, dice, facing, pick, seedAt, seedOf } from './shape.js';
import { PER, WIDE as ROW, pack } from './table.js';
import { packed } from './clear.js';
import { clamp } from './util.js';
import { broad, shaped, swept, windy } from './unlike.js';
export const CELL = 48, SPAN = 9, GROUP = 4, WIDE = SPAN * GROUP;
// Offsets in D for the camera, selection, shadows and culling. The worker
// sends them with the arrays so each reader knows the shape of its rows.
const columns = { step: 6, foot: 0, sx: 1, sy: 2, sooner: 3, trim: 4, near: 5 };
// The low four bits of an aerial tint select one of sixteen brightness levels.
const light = Array.from({ length: 16 }, (_, i) => 0.7 * 2 ** (i / 15));
// How much nearer than its size a tree gives way to its next, coarser version; the impostors work out the same for themselves (shaders.js). big: width times height, hidden: nobody sees it from a street
const sooner = (big, hidden) => { const q = Math.sqrt(big * 0.5); return hidden ? clamp(3.4 / q, 1.6, 4) : clamp(2.1 / q, 1, 3); };
export const keyIn = (bw, cx, cz) => { const bx = Math.floor(cx / WIDE), bz = Math.floor(cz / WIDE), ux = cx - bx * WIDE, uz = cz - bz * WIDE, hx = Math.floor(ux / SPAN), hz = Math.floor(uz / SPAN); return ((bz * bw + bx) * GROUP * GROUP + hz * GROUP + hx) * SPAN * SPAN + (uz - hz * SPAN) * SPAN + ux - hx * SPAN; };
export function layout(src, models, { foot = null, bare = null } = {}) {
  const list = Array.isArray(src), N = list ? src.length : src.n, { at: P, size: Z, kind: K, seed: Q, tint: hues, cuts, cut, hero: B } = list ? {} : src, few = Q?.length ?? 0, own = src.own ?? N, ids = list ? [...new Set(models.map(m => m.id))] : src.species;
  const kinds = ids.map(id => cast(models.filter(m => m.id === id))), clean = ids.map(id => cleared(id, 10)), of = new Map(ids.map((id, i) => [id, i]));
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < N; i++) { const x = list ? src[i].x : P[i * 2], z = list ? src[i].z : P[i * 2 + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const cx0 = Math.floor(x0 / CELL), cz0 = Math.floor(z0 / CELL), bw = Math.floor((Math.floor(x1 / CELL) - cx0) / WIDE) + 1, bh = Math.floor((Math.floor(z1 / CELL) - cz0) / WIDE) + 1, keys = new Uint32Array(N), cells = N ? bw * bh * WIDE * WIDE : 0, start = new Uint32Array(cells + 1);
  for (let i = 0; i < N; i++) { const x = list ? src[i].x : P[i * 2], z = list ? src[i].z : P[i * 2 + 1], k = keys[i] = kinds[list ? of.get(src[i].id) : K[i * 4]]?.length ? keyIn(bw, Math.floor(x / CELL) - cx0, Math.floor(z / CELL) - cz0) : 0xffffffff; if (k !== 0xffffffff) start[k + 1]++; }
  let largest = 0;
  for (let i = 1; i < start.length; i++) { largest = Math.max(largest, start[i]); start[i] += start[i - 1]; }
  const { step, foot: base, sx: width, sy: height, sooner: order, trim, near: inset } = columns;
  const n = start[cells], rows = Math.max(1, Math.ceil(n / ROW)), D = new Float32Array(n * step), C = new Float32Array(n * 4), M = new Uint16Array(n), Y = new Uint16Array(n), G = new Uint32Array(rows * ROW * PER * 4), Gf = new Float32Array(G.buffer), next = start.slice(), one = {}; let c0 = 0;
  for (let i = 0; i < N; i++) {
    const j = c0; if (cuts) c0 += cuts[i]; if (keys[i] === 0xffffffff) continue; const t = list ? src[i] : null, x = t ? t.x : P[i * 2], z = t ? t.z : P[i * 2 + 1], s = t ? of.get(t.id) : K[i * 4], c = kinds[s], from = t ? 0 : K[i * 4 + 1], sd = t ? Math.floor((t.seed ?? i * 0.618 % 1) * 65536) : i < few ? Q[i] : i < own ? seedOf(i) : seedAt(x, z), y = t ? t.y ?? 0 : foot?.[i] ?? 0;
    const set = c[t ? t.k ?? -1 : (from >> 2) - 1], H = (t ? t.H : Z[i * 2]) ?? (set ?? c[0]).m.H, R = (t ? t.R : Z[i * 2 + 1]) ?? (set ?? c[0]).m.R, wind = windy(x, z), blown = set || !wind ? -1 : shaped(ids[s], wind, dice(sd + 1, 4)), q = set ?? (blown < 0 ? null : c.find(o => o.m.k === blown)) ?? pick(c, H, R, sd), m = q.m, hidden = !t && B && (from & 3) === 3 && x > B[0] && z > B[1] && x < B[2] && z < B[3];
    const sy = H / m.H, sx = across(m, H, R), wide = m.R * sx, yaw = t?.yaw ?? facing(q, sd), tint = hues?.[i] ?? 0, j8 = tint ? 0.4 : 1; /* its own shade from the aerial picture (tools/bake/trees/tint.mjs), a little chance besides */
    const hue = (tint ? ((tint >> 4) / 7.5 - 1) * 1.2 : 0) + (dice(sd + 1, 1) * 2 - 1) * q.v[0] * j8, value = (tint ? light[tint & 15] : 1) * (1 + (dice(sd + 1, 2) * 2 - 1) * q.v[1] * j8), seed = dice(sd + 1, 3), lopped = clean[s] && (t ? t.street : (from & 3) === 0 || bare?.[i]) ? Math.min(2.3, H * 0.45) + clean[s] - 2.3 : 0;
    const o = next[keys[i]]++, d = o * step, w = o * 4; let lo = 0, hi = 0; if (t?.cut?.length) [lo, hi] = packed(t.cut); else if (cuts?.[i]) { for (let k = 0; k < cuts[i]; k++) { const u = (j + k) * 3, b = cut[u] | cut[u + 1] << 7 | cut[u + 2] << 14; if (k === 0) lo = b; else if (k === 1) { lo = (lo | b << 21) >>> 0; hi = b >>> 11; } else hi |= b << 10; } }
    one.x = x; one.y = y; one.z = z; one.yaw = yaw; one.sx = sx; one.sy = sy; one.hue = hue; one.value = value; one.model = m.i; one.seed = seed; one.lopped = lopped; one.hidden = hidden; const bow = one.swept = swept(m.id, wind, H, seed, t ? t.street || t.cut?.length : (from & 3) === 0 || cuts?.[i]), out = broad(wide, H, bow); one.lo = lo; one.hi = hi; pack(G, Gf, o * PER * 4, one);
    D[d + base] = y; D[d + width] = sx; D[d + height] = sy; D[d + order] = sooner(wide * H, hidden); D[d + trim] = value + 4 * Math.round(10 * lopped); D[d + inset] = Math.max(wide, H * 0.5) * 0.7;
    M[o] = m.i; Y[o] = (Math.round(yaw / (2 * Math.PI) * 32768) & 32767) << 1 | (lo || hi ? 1 : 0); C[w] = x; C[w + 1] = y + H / 2; C[w + 2] = z; C[w + 3] = Math.sqrt(out * out + H * H / 4) * 1.05;
  }
  // Within a cell the biggest come first, so the search for near ones can stop early; each cell knows the sphere around its trees.
  // Reuse one cell's worth of scratch space for the stable sort. Move all four columns together.
  const O = [], S = new Float32Array(cells * 4), g = PER * 4;
  const D2 = new Float32Array(largest * step), C2 = new Float32Array(largest * 4), M2 = new Uint16Array(largest), Y2 = new Uint16Array(largest), G2 = new Uint32Array(largest * g);
  for (let k = 0; k < cells; k++) {
    const a = start[k], b = start[k + 1]; if (a === b) continue;
    if (b - a > 24) {
      O.length = 0; for (let i = a; i < b; i++) O.push(i);
      O.sort((p, q) => D[p * step + order] - D[q * step + order]);
      D2.set(D.subarray(a * step, b * step)); C2.set(C.subarray(a * 4, b * 4)); M2.set(M.subarray(a, b)); Y2.set(Y.subarray(a, b)); G2.set(G.subarray(a * g, b * g));
      for (let i = 0; i < O.length; i++) {
        const q = O[i] - a, o = a + i;
        for (let j = 0; j < step; j++) D[o * step + j] = D2[q * step + j];
        for (let j = 0; j < 4; j++) C[o * 4 + j] = C2[q * 4 + j];
        for (let j = 0; j < g; j++) G[o * g + j] = G2[q * g + j];
        M[o] = M2[q]; Y[o] = Y2[q];
      }
    }
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = a; i < b; i++) { const x = C[i * 4], y = C[i * 4 + 1], z = C[i * 4 + 2], r = C[i * 4 + 3]; x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); z0 = Math.min(z0, z - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r); z1 = Math.max(z1, z + r); } S[k * 4] = (x0 + x1) / 2; S[k * 4 + 1] = (y0 + y1) / 2; S[k * 4 + 2] = (z0 + z1) / 2; S[k * 4 + 3] = Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2;
  }
  const ball = (a, b) => { let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = a * 4; i < b * 4; i += 4) { const x = C[i], y = C[i + 1], z = C[i + 2], r = C[i + 3]; if (x - r < x0) x0 = x - r; if (y - r < y0) y0 = y - r; if (z - r < z0) z0 = z - r; if (x + r > x1) x1 = x + r; if (y + r > y1) y1 = y + r; if (z + r > z1) z1 = z + r; } return { center: { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2 }, radius: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 }; };
  const blocks = [], per = WIDE * WIDE, cs = SPAN * SPAN; if (n) for (let k = 0; k < bw * bh; k++) { const a = start[k * per], b = start[(k + 1) * per]; if (a === b) continue; const o = { a, b, s: ball(a, b), kids: [] }; for (let j = 0; j < GROUP * GROUP; j++) { const u = start[k * per + j * cs], v = start[k * per + (j + 1) * cs]; if (v > u) o.kids.push({ a: u, b: v, s: ball(u, v) }); } blocks.push(o); }
  return { n, columns, D, C, M, Y, G, S, start, cx0, cz0, bw, bh, blocks };
}
