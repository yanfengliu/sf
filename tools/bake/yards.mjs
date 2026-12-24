// What the ground between the houses is made of, and where fences stand on it -> public/world/sheets/<sheet>/yard.avif and yards.bin
//   node --max-old-space-size=8000 tools/bake/yards.mjs K3 L3      or: all      --look: also a picture of what was found in .cache/shots/fault/yard_<sheet>.jpg
// The aerial photograph shows cars, shadows and crowns of trees. None of them belongs to the ground, so they are taken out and filled in from beside; what stays says for every spot how much grows there, how light the ground is and how brown.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import sharp from 'sharp';
import { ROOT, WORK } from '../data/lib.mjs'; import { ClassGrid, Segments, clamp, smoothstep, dist } from './lib.mjs'; import { OUT } from '../build/geo.mjs'; import { pack, unpack } from './pack.mjs';
import { boxOf, GRID } from '../../src/world/sheets.js'; import { SECTIONS, centre, unfold } from '../../src/world/town/record.js'; import { load } from '../data/index.mjs';
export const W = 1600, H = 2032; // spots of 0.65 m
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + ' s ', ...a), lin = Float32Array.from({ length: 256 }, (_, v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const R = path.join(WORK, 'raster'), have = n => ['naip', 'nir'].every(k => fs.existsSync(path.join(R, `${k}_${n}.png`))), SHIFT = 0.55; // aerial photographs lie this much too far west

// Fills what is unknown (weight 0) from its surroundings: halve until nothing is unknown, then come back up.
function fill(v, w, W, H) {
  const L = [[v, w, W, H]]; while (L.at(-1)[2] > 2 && L.at(-1)[3] > 2) { const [a, b, m, n] = L.at(-1), p = (m + 1) >> 1, q = (n + 1) >> 1, c = new Float32Array(p * q), d = new Float32Array(p * q); for (let k = 0; k < n; k++) for (let i = 0; i < m; i++) { const o = k * m + i, t = (k >> 1) * p + (i >> 1); c[t] += a[o] * b[o]; d[t] += b[o]; } for (let t = 0; t < c.length; t++) if (d[t] > 0) { c[t] /= d[t]; d[t] = Math.min(1, d[t]); } L.push([c, d, p, q]); }
  for (let l = L.length - 2; l >= 0; l--) { const [a, b, m, n] = L[l], [c, , p, q] = L[l + 1]; for (let k = 0; k < n; k++) for (let i = 0; i < m; i++) { const o = k * m + i; if (b[o] >= 1) continue; const fx = clamp(i / 2 - 0.25, 0, p - 1.001), fz = clamp(k / 2 - 0.25, 0, q - 1.001), x = fx | 0, z = fz | 0, u = fx - x, s = fz - z, t = z * p + x, g = (c[t] * (1 - u) + c[Math.min(t + 1, z * p + p - 1)] * u) * (1 - s) + (c[Math.min(t + p, c.length - 1)] * (1 - u) + c[Math.min(t + p + 1, c.length - 1)] * u) * s; a[o] = a[o] * b[o] + g * (1 - b[o]); } } return v;
}
// All houses of the city, as outlines with the kind of each wall.
let all = null; async function homes(box) { if (!all) { all = []; for (let k = 0; k < SECTIONS; k++) { const T = unfold((await unpack(fs.readFileSync(path.join(OUT, `homes/${k}.bin`))))[0]); for (let i = 0; i < T.n; i++) { const [x, z] = centre(T, i), ring = []; for (let s = T.start[i]; s < T.start[i + 1]; s++) ring.push([x + T.p[s * 2] / 50, z + T.p[s * 2 + 1] / 50]); all.push({ x, z, ring }); } } } return all.filter(h => h.x > box[0] - 60 && h.x < box[2] + 60 && h.z > box[1] - 60 && h.z < box[3] + 60); }
// Middle value of a square of 2r + 1 spots around each known one, sampled: takes out cars and other small things.
function middle(v, ok, W, H, r, step) { const out = new Float32Array(v), h = new Uint16Array(64); for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) { const o = k * W + i; if (!ok[o]) continue; h.fill(0); let n = 0; for (let b = -r; b <= r; b += step) for (let a = -r; a <= r; a += step) { const x = i + a, z = k + b; if (x < 0 || z < 0 || x >= W || z >= H) continue; const q = z * W + x; if (!ok[q]) continue; h[Math.min(63, v[q] * 64 | 0)]++; n++; } if (n < 6) continue; let s = 0, e = 0; for (; e < 64; e++) { s += h[e]; if (s * 2 >= n) break; } out[o] = (e + 0.5) / 64; } return out; }

export async function yard(S, { look = false } = {}) {
  const box = boxOf(S), [x0, z0, x1, z1] = box, rx = (x1 - x0) / W, rz = (z1 - z0) / H, N = W * H, X = i => x0 + (i + 0.5) * rx, Z = k => z0 + (k + 0.5) * rz;
  const j = JSON.parse(fs.readFileSync(path.join(R, `naip_${S}.json`))), read = async k => (await sharp(path.join(R, `${k}_${S}.png`), { limitInputPixels: false }).removeAlpha().extend({ left: Math.round(SHIFT / j.res), extendWith: 'copy' }).toBuffer().then(b => sharp(b, { limitInputPixels: false }).extract({ left: 0, top: 0, width: j.W, height: j.H }).resize(W, H, { fit: 'fill', kernel: 'cubic' }).raw().toBuffer())), [rgb, nir] = await Promise.all([read('naip'), read('nir')]);
  // Houses, a hand wider than they stand, because the eaves show in the photo.
  const house = new ClassGrid([x0 - 4, z0 - 4, x1 + 4, z1 + 4], 0.5), built = await homes(box); for (const h of built) house.fill([h.ring], 1);
  const isHouse = (x, z) => house.at(x, z) === 1, near = (x, z, d) => isHouse(x, z) || isHouse(x + d, z) || isHouse(x - d, z) || isHouse(x, z + d) || isHouse(x, z - d);
  // Streets and sidewalks are drawn from their own facts: only what lies behind them counts.
  const ground = (await unpack(fs.readFileSync(path.join(OUT, 'sheets', S, 'ground.bin'))))[0], what = ground.data.what.array, big = [x0 - 10, z0 - 10, x1 + 10, z1 + 10], wW = Math.round(big[2] - big[0]), lot = (x, z) => { const c = what[Math.floor(z - big[1]) * wW + Math.floor(x - big[0])]; return c === 2 || c === 4; };
  const crown = new Uint8Array(N); { const t = (await unpack(fs.readFileSync(path.join(OUT, 'trees.bin'))))[0]; void t; }
  const plant = new Float32Array(N), tone = new Float32Array(N), warm = new Float32Array(N), known = new Float32Array(N), paved = new Uint8Array(N); let dark = 0, open = 0;
  // Haze of the picture: its darkest hundredth; asphalt: the middle tone of the streets.
  const base = [0, 1, 2].map(c => { const h = new Uint32Array(256); for (let o = 0; o < N; o += 7) h[rgb[o * 3 + c]]++; let s = 0, v = 0; for (; v < 256; v++) { s += h[v]; if (s > N / 7 * 0.006) break; } return lin[v] * 0.94; }), road = [0, 1, 2].map(c => { const l = []; for (let o = 0; o < N; o += 13) { const x = X(o % W), z = Z((o / W) | 0), k = what[Math.floor(z - big[1]) * wW + Math.floor(x - big[0])]; if (k === 0 && !isHouse(x, z)) l.push(rgb[o * 3 + c]); } l.sort((a, b) => a - b); return lin[l[Math.floor(l.length * 0.55)] ?? 120]; });
  for (let k = 0, o = 0; k < H; k++) for (let i = 0; i < W; i++, o++) { const x = X(i), z = Z(k); if (near(x, z, 0.6) || !lot(x, z)) continue; open++;
    const q = [0, 1, 2].map(c => Math.max(0.02, (lin[rgb[o * 3 + c]] - base[c]) / Math.max(0.02, road[c] - base[c]))), l = 0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2], I = nir[o * 3], r = nir[o * 3 + 1], v = (I - r) / (I + r + 5), w = smoothstep(0.045, 0.17, v), shade = smoothstep(0.52, 0.28, l) * (1 - w); if (shade > 0.5) dark++;
    plant[o] = w; known[o] = 1 - 0.97 * shade; tone[o] = clamp(l / 2.6, 0, 1); warm[o] = clamp(0.5 + 1.4 * (q[0] - q[2]) / (q[0] + q[1] + q[2]), 0, 1); paved[o] = w < 0.35 && shade < 0.4 ? 1 : 0; }
  // Cars on the lots are gone after this; so is the noise.
  const calm = middle(tone, paved, W, H, 6, 2), hue = middle(warm, paved, W, H, 3, 1), wT = new Float32Array(N), wP = new Float32Array(N); for (let o = 0; o < N; o++) { wT[o] = paved[o] ? 1 : 0; wP[o] = known[o]; if (paved[o]) { tone[o] = calm[o]; warm[o] = hue[o]; } }
  fill(tone, wT, W, H); fill(warm, wT.slice(), W, H); fill(plant, wP, W, H);
  const out = Buffer.alloc(N * 3); for (let o = 0; o < N; o++) { out[o * 3] = plant[o] * 255; out[o * 3 + 1] = tone[o] * 255; out[o * 3 + 2] = warm[o] * 255; }
  const pic = await sharp(out, { raw: { width: W, height: H, channels: 3 } }).avif({ quality: 48, effort: 5, chromaSubsampling: '4:4:4' }).toBuffer(); fs.writeFileSync(path.join(OUT, 'sheets', S, 'yard.avif'), pic);
  if (look) await sharp(out, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 90 }).toFile(path.join(ROOT, `.cache/shots/fault/yard_${S}.jpg`));
  return { S, box, built, isHouse, near, lot, say: { kB: Math.round(pic.length / 1000), open: +(open / N).toFixed(2), dark: +(dark / open).toFixed(2) } };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2).filter(a => !a.startsWith('--')), look = process.argv.includes('--look'), names = args[0] === 'all' ? fs.readdirSync(path.join(OUT, 'sheets')).filter(n => fs.existsSync(path.join(OUT, 'sheets', n, 'ground.bin')) && have(n)) : args; let sum = 0;
  for (const n of names) { if (!have(n)) { log(n, 'no sharp pictures yet'); continue; } const y = await yard(n, { look }); sum += y.say.kB; log(n, JSON.stringify(y.say)); } log('pictures', (sum / 1000).toFixed(2), 'MB');
}
void Segments; void dist; void load; void pack; void GRID;
