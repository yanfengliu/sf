// The hills north of the Golden Gate. No laser has scanned them, and trees.mjs takes every dark spot of the photograph there for a tree of 10 to 19 m. It is brush, a metre or two high (bushes.mjs):
// trees stand only in the groves below, which the army planted around Kirby Cove and Fort Baker: cypress, pine and blue gum. Outlines by hand from the aerial photograph.
//   await groves(list) -> [{ x, z, id, H, R }…]      trees where the photo shows closed crowns in a grove and the list ([[x, z]…]) has none within 5 m
//   marin(x, z)  -> null: not there at all, so nothing to say; false: no tree grows here; { id, k }: this kind, k times as high as guessed
//   node tools/heavy.mjs bake --gb 4 --as plants -- node --max-old-space-size=3000 tools/bake/trees/marin.mjs      clears the trees.bin on disk the same way (trees.mjs does it by itself)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const GROVES = [
  [[-6551, -3296], [-6489, -3312], [-6426, -3296], [-6371, -3227], [-6364, -3137], [-6294, -3092], [-6225, -3039], [-6211, -3081], [-6156, -3081], [-6093, -3060], [-6058, -2984], [-5961, -2914], [-5871, -2859], [-5878, -2776], [-5947, -2759], [-6093, -2789], [-6197, -2852], [-6301, -2873], [-6343, -2817], [-6371, -2692], [-6447, -2637], [-6544, -2602], [-6617, -2574], [-6621, -2616], [-6572, -2671], [-6524, -2734], [-6489, -2845], [-6447, -2928], [-6537, -3005], [-6628, -3095], [-6572, -3164]], // the valley of Kirby Cove
  [[-6301, -3255], [-6232, -3248], [-6211, -3178], [-6128, -3192], [-6121, -3081], [-6294, -3095]],
  [[-5618, -3407], [-5534, -3407], [-5530, -3262], [-5600, -3290]], // above the bridge's west side
  [[-5531, -3610], [-5176, -3610], [-5176, -3505], [-5378, -3498], [-5489, -3519]], // the slope above Fort Baker
];
const inside = (ring, x, z) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [d, e] = ring[j]; if (b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
const chance = (a, b, k) => { let t = Math.imul(a * 73856093 ^ b * 19349663 ^ k * 83492791, 0x2C1B3C6D); t = Math.imul(t ^ t >>> 15, 0x297A2D39); return ((t ^ t >>> 13) >>> 0) / 4294967296; };

export function marin(x, z) {
  if (x > -4560 || z > -2200) return null; if (!GROVES.some(g => inside(g, x, z))) return false;
  const id = pick(x, z); return { id, k: id === 'eucalyptus' ? 1.45 : id === 'pine' ? 1.1 : 1 };
}

const pick = (x, z) => { const stand = chance(Math.floor(x / 45), Math.floor(z / 45), 3), own = chance(Math.round(x * 4), Math.round(z * 4), 5), v = own < 0.8 ? stand : own * 5 - 4; return v < 0.42 ? 'cypress' : v < 0.74 ? 'pine' : 'eucalyptus'; };
export async function groves(list) {
  const f = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../data/work/raster/naip_city'), j = JSON.parse(fs.readFileSync(f + '.json')), { default: sharp } = await import('sharp'), w = Math.round(1500 / j.res), h = Math.round(1100 / j.res), left = Math.round((-6660 - j.x0) / j.res), top = Math.max(0, Math.round((-3600 - j.z0) / j.res)), p = await sharp(f + '.png', { limitInputPixels: false }).extract({ left, top, width: w, height: h }).removeAlpha().raw().toBuffer();
  const dark = (x, z) => { const a = Math.floor((x - 0.57 - j.x0) / j.res) - left, b = Math.floor((z - j.z0) / j.res) - top; let n = 0, s = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const i = a + u, k = b + v; if (i < 0 || k < 0 || i >= w || k >= h) continue; const o = (k * w + i) * 3; s += 0.3 * p[o] + 0.6 * p[o + 1] + 0.1 * p[o + 2]; n++; } return n ? s / n : 255; };
  const near = new Set(list.filter(([x, z]) => x < -5100 && z < -2500).flatMap(([x, z]) => { const l = []; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) l.push(`${Math.round(x / 4) + u},${Math.round(z / 4) + v}`); return l; })), out = [];
  for (let k = Math.floor(-3600 / 7.5); k * 7.5 < -2560; k++) for (let i = Math.floor(-6640 / 7.5); i * 7.5 < -5170; i++) { const x = (i + 0.15 + 0.7 * chance(i, k, 11) + (k & 1) * 0.5) * 7.5, z = (k + 0.15 + 0.7 * chance(i, k, 12)) * 7.5; if (!GROVES.some(g => inside(g, x, z)) || dark(x, z) > 88 || near.has(`${Math.round(x / 4)},${Math.round(z / 4)}`)) continue; const id = pick(x, z), H = { cypress: 13, pine: 16, eucalyptus: 23 }[id] * (0.72 + 0.5 * chance(i, k, 13)); out.push({ x, z, id, H, R: H * { cypress: 0.34, pine: 0.30, eucalyptus: 0.24 }[id] * (0.85 + 0.3 * chance(i, k, 14)) }); }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { unpack } = await import('../pack.mjs'), { written } = await import('./tint.mjs'), f = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../public/world/trees.bin'), [T] = await unpack(fs.readFileSync(f)), P = T.data.at.array, Z = T.data.size.array, K = T.data.kind.array, by = {}; let gone = 0;
  for (let i = 0; i < T.n; i++) { if (K[i * 4] === 255) continue; const m = marin(P[i * 2], P[i * 2 + 1]); if (m === null) continue; if (!m) { K[i * 4] = 255; gone++; continue; } if (T.species[K[i * 4]] !== m.id) { K[i * 4] = T.species.indexOf(m.id); Z[i * 2] = Math.min(34, Z[i * 2] * m.k); } by[m.id] = (by[m.id] ?? 0) + 1; }
  const more = await groves(Array.from({ length: T.n }, (_, i) => [P[i * 2], P[i * 2 + 1], K[i * 4]]).filter(q => q[2] !== 255)), D = T.data, n = T.n + more.length, long = (a, k, v) => { const b = new a.constructor(n * k); b.set(a); for (let i = T.n; i < n; i++) for (let e = 0; e < k; e++) b[i * k + e] = v(more[i - T.n], e); return b; };
  D.at.array = long(P, 2, (t, e) => e ? t.z : t.x); D.size.array = long(Z, 2, (t, e) => e ? t.R : t.H); D.kind.array = long(K, 4, (t, e) => e ? e === 1 ? 2 : 0 : T.species.indexOf(t.id)); D.tint.array = long(D.tint.array, 1, () => 0); if (D.rise) D.rise.array = long(D.rise.array, 1, () => -32768); if (D.cuts) D.cuts.array = long(D.cuts.array, 1, () => 0); T.n = n; console.log('planted in the groves', more.length);
  if (process.argv.includes('--dry')) console.log('a trial, nothing written'); else { const u = written(T, T.data.tint.array); fs.writeFileSync(f + '.new', u); fs.renameSync(f + '.new', f); console.log((u.length / 1e6).toFixed(2), 'MB'); }
  console.log('taken away', gone, 'left', JSON.stringify(by));
}
