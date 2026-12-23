// What grows where, read from the infrared pictures. Leaves throw back infrared that concrete, soil and water swallow. A lawn is bright and even, a crown darker and lumpy.
import fs from 'node:fs'; import path from 'node:path'; import sharp from 'sharp';
import { OUT } from '../build/geo.mjs'; import { WORK } from '../data/lib.mjs'; import { clamp, smoothstep } from './lib.mjs'; import { pack } from './pack.mjs';
const lin = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), R = path.join(WORK, 'raster');
export const hasPlants = name => fs.existsSync(path.join(R, `nir_${name}.json`));

// Mean over a square of (2k + 1) cells, borders repeated.
function mean(a, W, H, k) {
  const t = new Float32Array(W * H), o = new Float32Array(W * H), w = 2 * k + 1;
  for (let j = 0; j < H; j++) { let s = 0; const r = j * W; for (let i = -k; i <= k; i++) s += a[r + clamp(i, 0, W - 1)]; for (let i = 0; i < W; i++) { t[r + i] = s / w; s += a[r + Math.min(W - 1, i + k + 1)] - a[r + Math.max(0, i - k)]; } }
  const s = new Float64Array(W); for (let i = 0; i < W; i++) for (let j = -k; j <= k; j++) s[i] += t[clamp(j, 0, H - 1) * W + i];
  for (let j = 0; j < H; j++) { const p = Math.min(H - 1, j + k + 1) * W, q = Math.max(0, j - k) * W, r = j * W; for (let i = 0; i < W; i++) { o[r + i] = s[i] / w; s[i] += t[p + i] - t[q + i]; } } return o;
}
// Steps from every cell that is on to the nearest one that is off. (core and grown above are built the other way round: 1 = outside.)
function reach(on, W, H) {
  const d = new Float32Array(W * H); for (let o = 0; o < W * H; o++) d[o] = on[o] ? 1e3 : 0;
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const o = j * W + i; if (d[o]) d[o] = Math.min(d[o], d[o - 1] + 1, d[o - W] + 1, d[o - W - 1] + 1.414, d[o - W + 1] + 1.414); }
  for (let j = H - 2; j > 0; j--) for (let i = W - 2; i > 0; i--) { const o = j * W + i; if (d[o]) d[o] = Math.min(d[o], d[o + 1] + 1, d[o + W] + 1, d[o + W + 1] + 1.414, d[o + W - 1] + 1.414); } return d;
}
// -> { x0, z0, x1, z1, res, W, H, veg, lawn, at(x, z), leaf(x, z) }: shares 0..255 of anything green and of mown grass; leaf is green that is not lawn, 0..1.
export async function plants(name, shrink = 1) {
  const j = JSON.parse(fs.readFileSync(path.join(R, `nir_${name}.json`))), W = Math.round(j.W / shrink), H = Math.round(j.H / shrink), res = (j.x1 - j.x0) / W, N = W * H, file = path.join(R, `nir_${name}.png`);
  let im = sharp(file, { limitInputPixels: false }).removeAlpha(); if (shrink !== 1) im = im.resize(W, H, { fit: 'fill', kernel: 'cubic' }); const px = await im.raw().toBuffer(), veg = new Float32Array(N), a = new Float32Array(N), b = new Float32Array(N);
  for (let o = 0; o < N; o++) { const I = lin[px[o * 3]], r = lin[px[o * 3 + 1]], v = veg[o] = smoothstep(0.10, 0.24, (I - r) / (I + r + 0.02)); a[o] = I * v; b[o] = I * I * v; }
  const k = Math.max(1, Math.round(2.4 / res)), V = mean(veg, W, H, k), A = mean(a, W, H, k), B = mean(b, W, H, k), fine = res < 1.2, on = new Uint8Array(N); // coarse pixels have already averaged part of the lumps away
  for (let o = 0; o < N; o++) { if (V[o] < 0.35 || veg[o] < 0.35) continue; const m = A[o] / V[o], rough = Math.sqrt(Math.max(0, B[o] / V[o] - m * m)) / (m + 0.01); if (smoothstep(fine ? 0.19 : 0.17, fine ? 0.10 : 0.07, rough) * smoothstep(0.29, 0.35, m) > 0.4) on[o] = 1; }
  // Only patches at least 7 m wide and 130 m2 large count, then small gaps close: a crown's smooth top is not a lawn, a bare spot in the grass is.
  const R1 = 3.5 / res, R2 = 2.5 / res, core = reach(on, W, H).map(d => d > R1 ? 0 : 1), grown = reach(core, W, H).map(d => d <= R1 + R2 ? 1 : 0), back = reach(grown, W, H), hard = new Float32Array(N); for (let o = 0; o < N; o++) hard[o] = back[o] > R2 && (veg[o] > 0.2 || on[o]) ? 1 : 0;
  { const seen = new Uint8Array(N), stack = []; for (let s = 0; s < N; s++) { if (!hard[s] || seen[s]) continue; const all = [s]; seen[s] = 1; stack.push(s); while (stack.length) { const o = stack.pop(), x = o % W; for (const q of [x ? o - 1 : -1, x < W - 1 ? o + 1 : -1, o - W, o + W]) if (q >= 0 && q < N && hard[q] && !seen[q]) { seen[q] = 1; stack.push(q); all.push(q); } } if (all.length * res * res < 130) for (const o of all) hard[o] = 0; } }
  const soft = mean(hard, W, H, 1), lawn = new Uint8Array(N), all = new Uint8Array(N); for (let o = 0; o < N; o++) { lawn[o] = soft[o] * 255; all[o] = veg[o] * 255; }
  const at = (x, z) => clamp(Math.floor((z - j.z0) / res), 0, H - 1) * W + clamp(Math.floor((x - j.x0) / res), 0, W - 1);
  return { x0: j.x0, z0: j.z0, x1: j.x1, z1: j.z1, res, W, H, veg: all, lawn, at, leaf: (x, z) => { const o = at(x, z); return all[o] / 255 * (1 - lawn[o] / 255); } };
}
// The street field with the ground beside it -> public/world/roads.bin: distance to the curb, width of the sidewalk, and what grows there: 0 paving, 128 soil or wild grass, 255 lawn (written by photos.mjs as data/work/soft_*.u8).
export async function writeRoads() {
  const N = JSON.parse(fs.readFileSync(path.join(WORK, 'roads.json'))), px = fs.readFileSync(path.join(WORK, 'roads.rgb')), { W, H } = N, soft = new Uint8Array(W * H), from = [];
  for (const name of ['city', 'near']) { const f = path.join(WORK, `soft_${name}.u8`); if (!fs.existsSync(f)) continue; const s = fs.readFileSync(f), b = JSON.parse(fs.readFileSync(path.join(R, `naip_${name}.json`))); from.push(name); for (let k = 0, o = 0; k < H; k++) for (let i = 0; i < W; i++, o++) { const x = N.x0 + (i + 0.5) * N.res, z = N.z0 + (k + 0.5) * N.res; if (x > b.x0 && z > b.z0 && x < b.x1 && z < b.z1) soft[o] = s[o]; } }
  // Only what the ground shader looks at is kept: distances from 4 m inside the street to 7 m behind the curb, widths no further than that. Everywhere else stands whatever packs best.
  const d = new Uint8Array(W * H), w = new Uint8Array(W * H); for (let o = 0; o < d.length; o++) d[o] = clamp(px[o * 3], 88, 198);
  for (let k = 0, o = 0; k < H; k++) for (let i = 0; i < W; i++, o++) { const v = Math.round(px[o * 3 + 1] / 4), e = px[o * 3] - 128, l = i ? w[o - 1] : 0, m = l + (k ? w[o - W] : 0) - (i && k ? w[o - W - 1] : 0); w[o] = e < -55 || e > 85 ? (m >= 0 && m < 64 ? m : l) : v ? clamp(m + 3 * Math.round((v - m) / 3), 1, 63) : 0; } // widths may be off by one step of 16 cm where that keeps them even
  const s = await sharp(Buffer.from(soft.map(v => v < 28 ? 0 : Math.min(255, v))), { raw: { width: W, height: H, channels: 1 } }).resize(W / 2, H / 2, { kernel: 'cubic' }).avif({ quality: 50, effort: 6 }).toBuffer();
  const bin = pack([{ name: 'roads', ...N, data: { d: { array: d, row: W }, w: { array: w, row: W } } }], { report: true }); fs.writeFileSync(path.join(OUT, 'roads.bin'), bin); fs.writeFileSync(path.join(OUT, 'soft.avif'), s); console.log('roads.bin', (bin.length / 1e6).toFixed(1), 'MB, soft.avif', (s.length / 1e6).toFixed(1), 'MB, ground beside the streets from', from.join(' and ') || 'nothing');
}
