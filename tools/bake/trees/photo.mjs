// The aerial photographs as the tree bake reads them.
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp'; import { WORK } from '../../data/lib.mjs'; import { clamp } from '../lib.mjs';

// Aerial photo with a colour test for crowns, 0..1: dark and greenish. Haze lifts the darkest tones from 60 in the west of the city to 100 in the east, so tones are read relative to the darkest ones nearby.
export async function photo(name, block) {
  const j = JSON.parse(fs.readFileSync(path.join(WORK, 'raster', name + '.json'))), { data, info } = await sharp(path.join(WORK, 'raster', name + '.png'), { limitInputPixels: false }).raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height, c = info.channels;
  const B = Math.round(block / j.res), nx = Math.ceil(W / B), nz = Math.ceil(H / B), dark = new Float32Array(nx * nz), step = Math.max(1, Math.round(B / 100));
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const L = []; for (let y = k * B; y < Math.min(H, (k + 1) * B); y += step) for (let x = i * B; x < Math.min(W, (i + 1) * B); x += step) { const o = (y * W + x) * c, r = data[o], g = data[o + 1], b = data[o + 2]; if (b - r > 27 && g > r) continue; L.push(0.3 * r + 0.6 * g + 0.1 * b); } L.sort((p, q) => p - q); dark[k * nx + i] = L.length > 1500 ? L[Math.floor(L.length * 0.02)] : 0; }
  for (let n = 0; n < nx + nz; n++) { const s = dark.slice(); for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) if (!s[k * nx + i]) { let a = 0, m = 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (i + u >= 0 && i + u < nx && k + v >= 0 && k + v < nz && s[(k + v) * nx + i + u]) { a += s[(k + v) * nx + i + u]; m++; } if (m) dark[k * nx + i] = a / m; } }
  const darkAt = (px, py) => { const fx = clamp(px / B - 0.5, 0, nx - 1.001), fz = clamp(py / B - 0.5, 0, nz - 1.001), i = fx | 0, k = fz | 0, u = fx - i, v = fz - k, i1 = Math.min(nx - 1, i + 1), k1 = Math.min(nz - 1, k + 1); return (dark[k * nx + i] * (1 - u) + dark[k * nx + i1] * u) * (1 - v) + (dark[k1 * nx + i] * (1 - u) + dark[k1 * nx + i1] * u) * v; };
  const tone = (x, z) => { const i = clamp(Math.floor((x - j.x0) / j.res), 0, W - 1), k = clamp(Math.floor((z - j.z0) / j.res), 0, H - 1), o = (k * W + i) * c, r = data[o], g = data[o + 1], b = data[o + 2], d = darkAt(i, k), q = 145 / (205 - d); return { L: (0.3 * r + 0.6 * g + 0.1 * b - d) * q, G: (g - (r + b) / 2) * q, B: b - r }; };
  return { ...j, tone, leaf(x, z) { const t = tone(x, z); return clamp((t.G - 1.2) / 4, 0, 1) * clamp((62 - t.L) / 16, 0, 1) * clamp((27 - t.B) / 7, 0, 1); } };
}
