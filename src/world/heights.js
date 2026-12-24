// Where the ground is. Used by the page, by its helpers off the main thread and by the bake scripts, so nothing here needs three.js.
export const GROUND = { ASPHALT: 0, WALK: 1, LOT: 2, BRICK: 3, SOIL: 4, DRIVE: 5, STAIR: 6, CURB: 7, WALL: 8, PAINT: 9, PATCH: 10, COVER: 11, TILE: 12, TERRACE: 13, KERB: 14, PAVE: 15 }; // as in tools/bake/streets.mjs; PAVE: paving chosen by hand, ground/made.js

// Walking heights: the ground meshes drawn into a grid, so people, cars and trees stand on what is actually there. bounds: x0, z0, x1, z1 of every item, if known.
export function raster(items, box, res, bounds = null) {
  const W = Math.round((box[2] - box[0]) / res), H = Math.round((box[3] - box[1]) / res), h = new Float32Array(W * H).fill(-1e4), c = new Uint8Array(W * H).fill(255);
  for (const [q, it] of items.entries()) { const B = bounds?.[q]; if (B && (B[0] > box[2] || B[2] < box[0] || B[1] > box[3] || B[3] < box[1])) continue; const p = it.data.position.array, t = it.data.aT.array, ix = it.data.index.array; for (let q = 0; q < ix.length; q += 3) {
    const a = ix[q], b = ix[q + 1], d = ix[q + 2], m = t[a * 4]; if (m === GROUND.WALL || m >= GROUND.PAINT && m !== GROUND.KERB) continue; const ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2], bx = p[b * 3], by = p[b * 3 + 1], bz = p[b * 3 + 2], cx = p[d * 3], cy = p[d * 3 + 1], cz = p[d * 3 + 2], w = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(w) < 1e-7) continue;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - box[0]) / res - 0.5)), i1 = Math.min(W - 1, Math.floor((Math.max(ax, bx, cx) - box[0]) / res - 0.5)), k0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - box[1]) / res - 0.5)), k1 = Math.min(H - 1, Math.floor((Math.max(az, bz, cz) - box[1]) / res - 0.5));
    for (let k = k0; k <= k1; k++) { const z = box[1] + (k + 0.5) * res; for (let i = i0; i <= i1; i++) { const x = box[0] + (i + 0.5) * res, u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / w, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / w; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue; const y = u * ay + v * by + (1 - u - v) * cy, o = k * W + i; if (y > h[o]) { h[o] = y; c[o] = m; } } }
  } }
  return { box, res, W, H, h, c };
}
// Adds the questions one can ask such a grid.
export function gridOf(g) {
  const { box, res, W, H, h, c } = g; return Object.assign(g, {
    at(x, z) { // smooth between samples, except across ledges, where the nearer side wins
      const fx = (x - box[0]) / res - 0.5, fz = (z - box[1]) / res - 0.5, i = Math.floor(fx), k = Math.floor(fz); if (i < 0 || k < 0 || i >= W - 1 || k >= H - 1) return null; const u = fx - i, v = fz - k, o = k * W + i, a = h[o], b = h[o + 1], c0 = h[o + W], d = h[o + W + 1], near = h[(v > 0.5 ? o + W : o) + (u > 0.5 ? 1 : 0)];
      if (near < -9e3) return null; if (Math.max(a, b, c0, d) - Math.min(a, b, c0, d) > 0.3) return near; return (a * (1 - u) + b * u) * (1 - v) + (c0 * (1 - u) + d * u) * v; },
    kind(x, z) { const i = Math.floor((x - box[0]) / res), k = Math.floor((z - box[1]) / res); return i < 0 || k < 0 || i >= W || k >= H ? 255 : c[k * W + i]; } });
}
export const heightGrid = (items, box, res) => gridOf(raster(items, box, res));
// Height at a point of a surveyed grid: metres = value * k + b.
export function heightIn({ x0, z0, res, W, H, a, k, b }, x, z) { const fx = Math.max(0, Math.min(W - 1.01, (x - x0) / res - 0.5)), fz = Math.max(0, Math.min(H - 1.01, (z - z0) / res - 0.5)), i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, o = j * W + i; return ((a[o] * (1 - u) + a[o + 1] * u) * (1 - v) + (a[o + W] * (1 - u) + a[o + W + 1] * u) * v) * k + b; }

// The patches the terrain is drawn from (src/world/terrain.js): the smallest are FINE metres wide, SIDE of them along an edge, twice as large with each of the LEVELS.
export const PATCH = { FINE: 120, SIDE: 128, LEVELS: 6 };
export function relief({ W, H, a, k, b, res }) {
  const F = new Float32Array(W * H), S = new Uint8Array(W * H * 2), { FINE, SIDE, LEVELS } = PATCH; for (let i = 0; i < F.length; i++) F[i] = a[i] * k + b;
  const w = k / res / 2, pack = v => 127.5 + 127 * Math.sign(v) * Math.sqrt(Math.min(1, Math.abs(v) / 1.5)); for (let j = 0, o = 0; j < H; j++) { const u = j ? W : 0, d = j < H - 1 ? W : 0; for (let i = 0; i < W; i++, o++) { S[o * 2] = pack((a[o + (i < W - 1 ? 1 : 0)] - a[o - (i ? 1 : 0)]) * w); S[o * 2 + 1] = pack((a[o + d] - a[o - u]) * w); } } // slopes, finest where the ground is nearly flat
  // Lowest and highest ground in every patch of every size.
  const at = []; let n = 0; for (let l = 0; l < LEVELS; l++) { at.push(n); n += (SIDE >> l) ** 2; } const lo = new Float32Array(n).fill(1e9), hi = new Float32Array(n).fill(-1e9), q = FINE / res; for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const o = j * SIDE + i; for (let y = Math.max(0, j * q - 1); y <= Math.min(H - 1, (j + 1) * q); y++) for (let x = Math.max(0, i * q - 1); x <= Math.min(W - 1, (i + 1) * q); x++) { const v = F[y * W + x]; if (v < lo[o]) lo[o] = v; if (v > hi[o]) hi[o] = v; } }
  for (let l = 1; l < LEVELS; l++) { const w = SIDE >> l, p = at[l - 1], o = at[l]; for (let j = 0; j < w * 2; j++) for (let i = 0; i < w * 2; i++) { const c = p + j * w * 2 + i, t = o + (j >> 1) * w + (i >> 1); lo[t] = Math.min(lo[t], lo[c]); hi[t] = Math.max(hi[t], hi[c]); } }
  return { F, S, at, lo, hi };
}
