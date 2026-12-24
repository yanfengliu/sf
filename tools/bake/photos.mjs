// Turn the aerial imagery into ground colour: remove haze, even out cast shadows, convert to plausible reflectance.
// Output: data/work/naip_{hero,near,city,bay,angel,ybi}.jpg for the other scripts, the same as AVIF pictures in public/world for the page, and photos.bin with all six at a quarter of the size, which the page opens with.
//   node --max-old-space-size=20000 tools/bake/photos.mjs [hero|near|city|bay|angel|ybi|small ...]
// Where the city's streets are mapped (tools/bake/roads.mjs) asphalt is the reference: its colour is known, so every neighbourhood is measured against its own streets.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { hasPlants, plants, writeRoads } from './plants.mjs'; import { OUT, footprints } from '../build/geo.mjs'; import { mover } from './outline-offset.mjs';
import { WORK } from '../data/lib.mjs'; import { PHOTOS } from '../../src/world/places.js'; import { pack } from './pack.mjs';
import { height } from './far.mjs';
import { SEA, ClassGrid, clamp, smoothstep } from './lib.mjs';

const R = path.join(WORK, 'raster'), lin = new Float32Array(256).map((_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), enc = v => { v = Math.max(0, Math.min(1, v)); return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); };
function blur(src, W, H, r) { // three box passes
  let a = src, b = new Float32Array(W * H); for (let p = 0; p < 3; p++) {
    for (let y = 0; y < H; y++) { let s = 0; const o = y * W; for (let x = -r; x <= r; x++) s += a[o + Math.min(W - 1, Math.max(0, x))]; for (let x = 0; x < W; x++) { b[o + x] = s / (2 * r + 1); s += a[o + Math.min(W - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
    const c = new Float32Array(W * H); for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[Math.min(H - 1, Math.max(0, y)) * W + x]; for (let y = 0; y < H; y++) { c[y * W + x] = s / (2 * r + 1); s += b[Math.min(H - 1, y + r + 1) * W + x] - b[Math.max(0, y - r) * W + x]; } } a = c; } return a;
}
// Sea and missing tiles take the colour of the nearest land, so the shoreline never picks up a rim of water.
function fill(px, ok, W, H) {
  const levels = [[W, H, Float32Array.from({ length: W * H * 4 }, (_, i) => (i & 3) === 3 ? ok[i >> 2] : ok[i >> 2] ? px[(i >> 2) * 3 + (i & 3)] : 0)]]; while (levels.at(-1)[0] > 2 && levels.at(-1)[1] > 2) { const [w, h, a] = levels.at(-1), w2 = (w + 1) >> 1, h2 = (h + 1) >> 1, b = new Float32Array(w2 * h2 * 4); for (let y = 0; y < h2; y++) for (let x = 0; x < w2; x++) { let r = 0, g = 0, c = 0, m = 0; for (let v = 0; v < 2; v++) for (let u = 0; u < 2; u++) { const X = x * 2 + u, Y = y * 2 + v; if (X >= w || Y >= h) continue; const o = (Y * w + X) * 4, k = a[o + 3]; r += a[o] * k; g += a[o + 1] * k; c += a[o + 2] * k; m += k; } if (m) b.set([r / m, g / m, c / m, Math.min(1, m)], (y * w2 + x) * 4); } levels.push([w2, h2, b]); }
  for (let l = levels.length - 2; l >= 0; l--) { const [w, h, a] = levels[l], [w2, , b] = levels[l + 1]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (a[o + 3] > 0) continue; const q = ((y >> 1) * w2 + (x >> 1)) * 4; a[o] = b[q]; a[o + 1] = b[q + 1]; a[o + 2] = b[q + 2]; } }
  const a = levels[0][2]; for (let i = 0; i < W * H; i++) if (!ok[i]) for (let c = 0; c < 3; c++) px[i * 3 + c] = Math.round(a[i * 4 + c]);
}
const jobs = { hero: { q: 54, lift: 1 }, near: { q: 48, town: 1 }, city: { q: 45, town: 1 }, bay: { q: 47, lift: 0, tone: 1, land: 1 }, angel: { q: 47, lift: 0, tone: 1, land: 1 }, ybi: { q: 48, lift: 0.5, tone: 1, land: 1 } }; for (const k in jobs) jobs[k].size = PHOTOS[k];
async function save(name, data, W, H, q) {
  const im = () => sharp(data, { raw: { width: W, height: H, channels: 3 }, limitInputPixels: false }), f = path.join(OUT, `naip_${name}.avif`);
  await im().jpeg({ quality: 90, mozjpeg: true, chromaSubsampling: '4:4:4' }).toFile(path.join(WORK, `naip_${name}.jpg`)); await im().avif({ quality: q, effort: 6 }).toFile(f); return (fs.statSync(f).size / 1e6).toFixed(2) + ' MB';
}

// ---- The city: measured against its streets ----------------------------------------------------------------------------------------------------------------------
const ASPHALT = [0.137, 0.136, 0.134], STREET = [0.168, 0.165, 0.160], WALK = [0.335, 0.325, 0.305]; let net = null;
const roads = () => net ??= { ...JSON.parse(fs.readFileSync(path.join(WORK, 'roads.json'))), px: fs.readFileSync(path.join(WORK, 'roads.rgb')) };
const raw = async (file, W, H) => (await sharp(file, { limitInputPixels: false }).resize(W, H, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer({ resolveWithObject: true })).data;
async function town(name, j) {
  const [W, H] = j.size, n = W * H, t = Date.now(), data = await raw(path.join(R, `naip_${name}.png`), W, H), box = JSON.parse(fs.readFileSync(path.join(R, `naip_${name}.json`))), rx = (box.x1 - box.x0) / W, rz = (box.z1 - box.z0) / H, N = roads(), nir = hasPlants(name) ? await plants(name) : null, grass = new Float32Array(n);
  const X = i => box.x0 + (i + 0.5) * rx, Z = k => box.z0 + (k + 0.5) * rz, sd = new Float32Array(n).fill(12.7), wide = new Float32Array(n); // distance to the curb and sidewalk width at every pixel
  for (let k = 0, o = 0; k < H; k++) for (let i = 0; i < W; i++, o++) { const fx = (X(i) - N.x0) / N.res - 0.5, fz = (Z(k) - N.z0) / N.res - 0.5; if (fx < 0 || fz < 0 || fx >= N.W - 1 || fz >= N.H - 1) continue; const a = fx | 0, b = fz | 0, u = fx - a, v = fz - b, q = (b * N.W + a) * 3, d = q + N.W * 3, g = c => (N.px[q + c] * (1 - u) + N.px[q + 3 + c] * u) * (1 - v) + (N.px[d + c] * (1 - u) + N.px[d + 3 + c] * u) * v; if (N.px[q] === 255 && N.px[d + 3] === 255) continue; sd[o] = (g(0) - 128) / 10; wide[o] = g(1) / 25; }
  // Two anchors per 320 m block: the darkest spots (haze) and the middle tone of its streets (asphalt). Blocks without streets take them from their neighbours.
  const B = 320, bx = Math.ceil((box.x1 - box.x0) / B), bz = Math.ceil((box.z1 - box.z0) / B), dark = new Float32Array(bx * bz * 3), mid = new Float32Array(bx * bz * 3), hasD = new Uint8Array(bx * bz), hasM = new Uint8Array(bx * bz);
  for (let b = 0; b < bz; b++) for (let a = 0; a < bx; a++) { const i0 = Math.floor(a * B / rx), i1 = Math.min(W, Math.floor((a + 1) * B / rx)), k0 = Math.floor(b * B / rz), k1 = Math.min(H, Math.floor((b + 1) * B / rz)), hd = [0, 1, 2].map(() => new Uint32Array(256)), hm = [0, 1, 2].map(() => new Uint32Array(256)); let nd = 0, nm = 0; for (let k = k0; k < k1; k++) for (let i = i0; i < i1; i++) { const o = k * W + i, q = o * 3; if (data[q + 2] - data[q] > 27 && data[q + 1] > data[q]) continue; nd++; for (let c = 0; c < 3; c++) hd[c][data[q + c]]++; if (sd[o] < -1.4 && wide[o] > 0.5) { nm++; for (let c = 0; c < 3; c++) hm[c][data[q + c]]++; } }
    const pct = (h, m, f) => { let s = 0; for (let v = 0; v < 256; v++) { s += h[v]; if (s >= m * f) return lin[v]; } return 1; }, g = (b * bx + a) * 3; if (nd > (i1 - i0) * (k1 - k0) * 0.3) { hasD[g / 3] = 1; for (let c = 0; c < 3; c++) dark[g + c] = pct(hd[c], nd, 0.006) * 0.94; } if (nm * rx * rz > 1500) { hasM[g / 3] = 1; for (let c = 0; c < 3; c++) mid[g + c] = pct(hm[c], nm, 0.55); } }
  const settle = (v, has) => { for (let it = 0; it < bx + bz; it++) { const h = has.slice(), w = v.slice(); let miss = 0; for (let b = 0; b < bz; b++) for (let a = 0; a < bx; a++) { const g = b * bx + a; if (h[g]) continue; let m = 0, s = [0, 0, 0]; for (const [u, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const A = a + u, C = b + q; if (A < 0 || C < 0 || A >= bx || C >= bz || !h[C * bx + A]) continue; m++; for (let c = 0; c < 3; c++) s[c] += w[(C * bx + A) * 3 + c]; } if (m) { for (let c = 0; c < 3; c++) v[g * 3 + c] = s[c] / m; has[g] = 1; } else miss++; } if (!miss) break; }
    for (let it = 0; it < 2; it++) { const w = v.slice(); for (let b = 0; b < bz; b++) for (let a = 0; a < bx; a++) for (let c = 0; c < 3; c++) { let s = 0, m = 0; for (let q = -1; q <= 1; q++) for (let u = -1; u <= 1; u++) { const A = a + u, C = b + q; if (A < 0 || C < 0 || A >= bx || C >= bz) continue; const k = (2 - Math.abs(u)) * (2 - Math.abs(q)); s += w[(C * bx + A) * 3 + c] * k; m += k; } v[(b * bx + a) * 3 + c] = s / m; } } }; settle(dark, hasD); settle(mid, hasM);
  const move = mover(), roof = new ClassGrid([box.x0, box.z0, box.x1, box.z1], Math.max(rx, 1)); for (const f of footprints()) roof.fill(move(f.rings), 1);
  const L = new Float32Array(n), C = new Float32Array(n * 3), veg = new Float32Array(n), shade = new Float32Array(n);
  for (let k = 0, o = 0; k < H; k++) { const fz = clamp((Z(k) - box.z0) / B - 0.5, 0, bz - 1.001), b = fz | 0, v = fz - b; for (let i = 0; i < W; i++, o++) { const fx = clamp((X(i) - box.x0) / B - 0.5, 0, bx - 1.001), a = fx | 0, u = fx - a, g = (b * bx + a) * 3, h = g + bx * 3, at = (s, c) => (s[g + c] * (1 - u) + s[g + 3 + c] * u) * (1 - v) + (s[h + c] * (1 - u) + s[h + 3 + c] * u) * v; const x = [0, 0, 0]; for (let c = 0; c < 3; c++) { const d = at(dark, c), m = at(mid, c); x[c] = Math.max(0.03, (lin[data[o * 3 + c]] - d) / Math.max(0.02, m - d)); } // 1 = asphalt
    const l = 0.2126 * x[0] + 0.7152 * x[1] + 0.0722 * x[2]; L[o] = l; for (let c = 0; c < 3; c++) C[o * 3 + c] = x[c] / l; const green = (2 * x[1] - x[0] - x[2]) / (l + 0.05); let w = smoothstep(0.03, 0.22, green) * smoothstep(1.5, 1.0, l);
    if (nir) { const q = nir.at(X(i), Z(k)); w = Math.max(w * 0.5, nir.veg[q] / 255); grass[o] = nir.lawn[q] / 255; } veg[o] = w; shade[o] = smoothstep(0.62, 0.30, l) * smoothstep(1.02, 1.35, x[2] / (x[0] + 0.02)) * (1 - w); } }
  // Broad brightness of each street, without its cars: lets concrete roads and fresh asphalt differ.
  const R1 = Math.max(1, Math.round(7 / rx)), on = new Float32Array(n), lum = new Float32Array(n); for (let o = 0; o < n; o++) if (sd[o] < -1) { on[o] = 1; lum[o] = clamp(L[o], 0.7, 1.7); } const sA = blur(on, W, H, R1), sB = blur(lum, W, H, R1), lift = blur(shade, W, H, Math.max(1, Math.round(1.2 / rx)));
  const S = N.W * N.H, sum = new Float32Array(S), cnt = new Uint16Array(S), out = Buffer.alloc(n * 3), px = Math.max(rx, rz), cover = d => clamp(0.5 - d / px, 0, 1); let street = 0;
  for (let o = 0; o < n; o++) { let l = L[o], k = lift[o], r = C[o * 3], g = C[o * 3 + 1], b = C[o * 3 + 2]; if (k > 0.01) { l *= 1 + 2.4 * k; r *= 1 + 0.22 * k; b *= 1 - 0.20 * k; } let y = 0.136 * l ** 1.5; const w = veg[o], i = o % W, kz = (o / W) | 0, house = roof.at(X(i), Z(kz)) === 1, q = 0.2126 * r + 0.7152 * g + 0.0722 * b, grey = 1 - clamp((Math.max(r, g, b) - Math.min(r, g, b)) / q / 0.35, 0, 1); let sat = 1.15 - 0.75 * grey; let c = [y * (1 + (r / q - 1) * sat), y * (1 + (g / q - 1) * sat), y * (1 + (b / q - 1) * sat)];
    if (!house) { const cap = 0.30, m = Math.max(...c); if (m > cap) { const f = (cap + (m - cap) * 0.12) / m; c = c.map(v => v * f); } } // light spilling from leaning roofs
    if (w > 0.01) { const tall = smoothstep(0.9, 0.35, l), v = clamp(y, 0.022, 0.10), leaf = [v * (0.86 - 0.10 * tall), v * 1.10, v * (0.40 + 0.04 * tall)]; c = c.map((q, e) => q + (leaf[e] - q) * w * 0.85); }
    if (grass[o] > 0.01) { const v = 0.066 + 0.024 * clamp(y / 0.09, 0, 1); c = c.map((q, e) => q + (v * [0.90, 1.10, 0.40][e] - q) * grass[o] * 0.92); } // mown grass, without the shadows that lay on it that day
    { const a = Math.floor((X(i) - N.x0) / N.res), d = Math.floor((Z(kz) - N.z0) / N.res); if (a >= 0 && d >= 0 && a < N.W && d < N.H) { const earth = house ? 0 : Math.max(w, smoothstep(1.10, 1.26, r / b) * smoothstep(1.28, 1.14, r / g)); sum[d * N.W + a] += 255 * grass[o] + 128 * (1 - grass[o]) * earth; cnt[d * N.W + a]++; } }
    if (sd[o] < 8) { const a = cover(sd[o]), s = wide[o] > 0.2 ? cover(sd[o] - wide[o]) - a : 0, t = sA[o] > 0.02 ? clamp((sB[o] / sA[o]) ** 0.7, 0.82, 1.35) : 1, f = 0.96 + 0.08 * (((Math.imul(o, 2654435761) >>> 0) % 997) / 997); street += a; for (let e = 0; e < 3; e++) c[e] = c[e] * (1 - a - s) + STREET[e] * t * f * a + WALK[e] * (0.94 + 0.06 * t) * f * s; }
    for (let e = 0; e < 3; e++) out[o * 3 + e] = enc(c[e]); }
  const size = await save(name, out, W, H, j.q);
  fs.writeFileSync(path.join(WORK, `soft_${name}.u8`), Buffer.from(sum.map((v, q) => cnt[q] ? v / cnt[q] : 0)));
  console.log(name, nir ? 'with infrared' : 'without infrared', `blocks ${bx}x${bz}`, 'street', (street / n * 100).toFixed(1) + ' %', size, ((Date.now() - t) / 1000).toFixed(1) + 's');
}
const only = process.argv.slice(2);
for (const [name, j] of Object.entries(jobs)) {
  if (only.length ? !only.includes(name) : !fs.existsSync(path.join(R, `naip_${name}.png`))) continue; if (j.town) { await town(name, j); continue; } const [W, H] = j.size, t = Date.now(), { data } = await sharp(path.join(R, `naip_${name}.png`), { limitInputPixels: false }).resize(W, H, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }), n = W * H;
  // Haze is the light that even the darkest spots carry; the brightest roofs are close to white paint.
  const box = JSON.parse(fs.readFileSync(path.join(R, `naip_${name}.json`))), dry = j.land ? new Uint8Array(n) : null; if (dry) for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) dry[i] = data[i * 3] + data[i * 3 + 1] + data[i * 3 + 2] > 12 && height(box.x0 + (x + 0.5) / W * (box.x1 - box.x0), box.z0 + (y + 0.5) / H * (box.z1 - box.z0)) > SEA + 0.25 ? 1 : 0;
  const hist = [0, 1, 2].map(() => new Uint32Array(256)); for (let i = 0; i < n * 3; i += 21) { if (dry && !dry[i / 3]) continue; hist[0][data[i]]++; hist[1][data[i + 1]]++; hist[2][data[i + 2]]++; } const pct = (h, f) => { let s = 0; const t = h.reduce((a, b) => a + b, 0) * f; for (let i = 0; i < 256; i++) { s += h[i]; if (s >= t) return i; } return 255; };
  const dark = hist.map(h => lin[pct(h, name === 'bay' ? 0.002 : 0.004)] * 0.93), white = hist.map(h => lin[pct(h, 0.9975)]), gain = white.map((w, c) => (name === 'bay' ? 0.62 : 0.70) / (w - dark[c]));
  const L = new Float32Array(n), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) C[i * 3 + c] = Math.max(0.004, (lin[data[i * 3 + c]] - dark[c]) * gain[c]); L[i] = 0.2126 * C[i * 3] + 0.7152 * C[i * 3 + 1] + 0.0722 * C[i * 3 + 2]; }
  if (j.lift) { // cast shadows: much darker than the surroundings and bluish. Brighten them toward what the sun would show.
    const m = new Float32Array(n); for (let i = 0; i < n; i++) { const r = C[i * 3], b = C[i * 3 + 2], g = C[i * 3 + 1], leaf = Math.max(0, (2 * g - r - b) / (L[i] + 0.01)); m[i] = Math.max(0, Math.min(1, (0.075 - L[i]) / 0.045)) * Math.max(0, Math.min(1, (b / (r + 0.004) - 0.95) / 0.45)) * (1 - Math.min(1, leaf * 2.2)); }
    const mb = blur(m, W, H, 2); for (let i = 0; i < n; i++) { const k = mb[i] * j.lift; if (k <= 0.01) continue; const g = [1 + 3.6 * k, 1 + 2.9 * k, 1 + 1.9 * k]; for (let c = 0; c < 3; c++) C[i * 3 + c] *= g[c]; }
  }
  // The survey's own tone curve lifts the middle: asphalt would come out at 0.28 instead of 0.13. Bring it down, keep the brightest roofs.
  if (j.tone) for (let i = 0; i < n; i++) { const l = 0.2126 * C[i * 3] + 0.7152 * C[i * 3 + 1] + 0.0722 * C[i * 3 + 2], a = 1.24 * l ** 1.74, b = 0.38 * l, k = Math.hypot(a, b * 0.8) / Math.max(l, 1e-4) * j.tone + (1 - j.tone); for (let c = 0; c < 3; c++) C[i * 3 + c] *= Math.min(k, 1); }
  const out = Buffer.alloc(n * 3); for (let i = 0; i < n; i++) { const l = 0.2126 * C[i * 3] + 0.7152 * C[i * 3 + 1] + 0.0722 * C[i * 3 + 2]; const r = C[i * 3], g = C[i * 3 + 1], b = C[i * 3 + 2], cool = Math.max(0, Math.min(1, (b / (r + 0.004) - 0.92) / 0.25)), pink = Math.max(0, Math.min(1, (Math.min(r, b) / (g + 0.004) - 1.0) / 0.12)), leaf = Math.max(0, Math.min(1, ((2 * g - r - b) / (l + 0.01) - 0.05) / 0.25));
    const sat = 1.05 * (1 - 0.9 * cool) * (1 - 0.8 * pink) * (1 - 0.35 * leaf), dim = 1 - 0.22 * leaf; for (let c = 0; c < 3; c++) out[i * 3 + c] = enc((l + (C[i * 3 + c] - l) * sat) * dim); }
  if (dry) fill(out, dry, W, H);
  const size = await save(name, out, W, H, j.q);
  console.log(name, 'haze', dark.map(v => v.toFixed(3)).join(','), 'white', white.map(v => v.toFixed(2)).join(','), size, ((Date.now() - t) / 1000).toFixed(1) + 's');
}
if (!only.length || only.includes('near') || only.includes('city')) await writeRoads();
// A quarter of the size, averaged as light, the way the graphics card makes its smaller sizes.
{ const items = []; for (const name in jobs) { const { data, info: { width: W, height: H } } = await sharp(path.join(WORK, `naip_${name}.jpg`), { limitInputPixels: false }).raw().toBuffer({ resolveWithObject: true }), w = W >> 2, h = H >> 2, out = Buffer.alloc(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) { let s = 0; for (let v = 0; v < 4; v++) for (let u = 0; u < 4; u++) s += lin[data[((y * 4 + v) * W + x * 4 + u) * 3 + c]]; out[(y * w + x) * 3 + c] = enc(s / 16); }
    const avif = await sharp(out, { raw: { width: w, height: h, channels: 3 } }).avif({ quality: 60, effort: 6, chromaSubsampling: '4:4:4' }).toBuffer(); items.push({ name, data: { avif: new Uint8Array(avif) } }); console.log('small', name, w, h, (avif.length / 1e6).toFixed(3), 'MB'); } fs.writeFileSync(path.join(OUT, 'photos.bin'), pack(items)); }
