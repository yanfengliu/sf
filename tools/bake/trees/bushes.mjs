// Bushes of the wild hills, the canyons and the bluffs: coyote brush, sage, ceanothus. The inventory does not know them and trees.mjs looks for crowns from about three metres up, so the slopes stood bare.
// Single ones are measured in the laser scan of 2023: whatever stands between 0.7 and 4.6 m over the bare ground inside a natural place (src/world/ground/yards.js, looks with shape 1), away from the crowns of trees.
// In closed thickets the scan took the top of the brush for the ground. There the infrared picture says how far they reach (yards/wild.mjs: scrub, and every spot of a dry slope that is as green as leaves), and bushes stand close together, as high as the scan still shows or as brush usually is.
//   const list = await bushes(sheet, { trees })      trees: [[x, z, r]…] whose crowns are left alone. -> [[x, z, h, r, measured]…]
//   node tools/heavy.mjs bake --gb 4 --as plants -- node --max-old-space-size=3500 tools/bake/trees/bushes.mjs [H7 J8 …] [--write] [--pic out x z half]
// It counts them; --write: -> public/world/bushes.bin (after clear.mjs), columns as in trees.bin; --pic: a list for a picture (out.json).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
import { unpack } from '../pack.mjs'; import { openScan } from '../houses/roofs.mjs'; import { groundOf, terrainOf } from '../ground/read.mjs'; import { piers } from '../ground/piers.mjs'; import { inPoly } from '../lib.mjs'; import { boxOf } from '../../../src/world/sheets.js'; import { sampler } from '../../../src/world/town/record.js'; import { FINE, tints, written } from './tint.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), SOFT = 170, SPOT = 0.65, LEAST = 0.7, MOST = 4.6, REACH = 3.2, APART = 2.3, LUSH = 0.27;

const chance = (a, b, k) => { let t = Math.imul(a * 73856093 ^ b * 19349663 ^ k * 83492791, 0x2C1B3C6D); t = Math.imul(t ^ t >>> 15, 0x297A2D39); return ((t ^ t >>> 13) >>> 0) / 4294967296; };
const rolling = (x, z) => { const u = x / 9, v = z / 9, i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g), c = (a, b) => chance(i + a, j + b, 5); return (c(0, 0) * (1 - s) + c(1, 0) * s) * (1 - t) + (c(0, 1) * (1 - s) + c(1, 1) * s) * t; };

// How green a spot is in the infrared picture, over 2 m: brush 0.3 and more, the dry grass of summer 0.13 to 0.17, bare earth 0. The pictures lie 0.57 m too far west.
async function greens(S) {
  const f = path.join(ROOT, 'data/work/raster', `naip_${S}`), g = path.join(ROOT, 'data/work/raster', `nir_${S}.png`); if (!fs.existsSync(f + '.json') || !fs.existsSync(g)) return () => 0;
  const j = JSON.parse(fs.readFileSync(f + '.json')), a = await sharp(f + '.png').removeAlpha().raw().toBuffer({ resolveWithObject: true }), b = await sharp(g).removeAlpha().raw().toBuffer({ resolveWithObject: true }), W = a.info.width, H = a.info.height, c = a.info.channels, d = b.info.channels;
  return (x, z) => { const i = Math.floor((x - 0.57 - j.x0) / j.res), k = Math.floor((z - j.z0) / j.res); if (i < 2 || k < 2 || i > W - 3 || k > H - 3) return 0; let r = 0, n = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const o = (k + v) * W + i + u; r += a.data[o * c]; n += b.data[o * d]; } return (n - r) / (n + r + 1); };
}

export async function bushes(S, { trees = [] } = {}) {
  const f = path.join(ROOT, 'public/world/sheets', S, 'yard.bin'), land = terrainOf(S); if (!fs.existsSync(f) || !land) return [];
  const Y = (await unpack(fs.readFileSync(f)))[0], id = Y.data.id.array, soft = Y.data.soft.array, w = 1600, d = id.length / w, [x0, z0, x1, z1] = boxOf(S), dunes = S[0] < 'E' && +S.slice(1) > 4, wild = new Uint8Array(256);
  for (let i = 0; i * 6 < soft.length; i++) if (soft[i * 6 + 4] === 1) wild[SOFT + i] = soft[i * 6] === 15 && soft[i * 6 + 2] > soft[i * 6 + 1] && !dunes ? 2 : 1; // 2: closed scrub. On the dunes of the ocean the green is ice plant, a hand high
  let any = 0; const own = new Uint8Array(w * d); for (let o = 0; o < own.length; o++) if (own[o] = wild[id[o]]) any++; if (any < 200) return [];
  const scan = openScan([x0 - 8, z0 - 8, x1 + 8, z1 + 8]), { res, W, H } = scan, h = new Float32Array(W * H).fill(-9), shut = new Uint8Array(W * H);
  const green = dunes ? () => 0 : await greens(S), planks = piers(boxOf(S)), afloat = (x, z) => planks.some(p => x > p.box[0] && x < p.box[2] && z > p.box[1] && z < p.box[3] && inPoly(p.ring, x, z)); // nothing grows on the deck of a pier
  // A spot counts as wild when its neighbours are wild too: nothing grows over the edge of a path, a road or a yard
  const free = (x, z) => { const i = Math.floor((x - x0) / SPOT), j = Math.floor((z - z0) / SPOT); if (i < 1 || j < 1 || i >= w - 1 || j >= d - 1) return false; const o = j * w + i; return own[o] && own[o - 1] && own[o + 1] && own[o - w] && own[o + w] && land.at(x, z) > 2.4 && !afloat(x, z); }; // nor below the tide line, where the scan saw the water
  for (const [x, z, r] of trees) { const R = r + 0.3, i0 = Math.max(0, Math.floor((x - R - scan.x0) / res)), i1 = Math.min(W - 1, Math.ceil((x + R - scan.x0) / res)), j0 = Math.max(0, Math.floor((z - R - scan.z0) / res)), j1 = Math.min(H - 1, Math.ceil((z + R - scan.z0) / res)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(scan.x0 + (i + 0.5) * res - x, scan.z0 + (j + 0.5) * res - z) < R) shut[j * W + i] = 1; }
  for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) { const v = scan.cell(i, j); if (!(v > -20)) continue; const x = scan.x0 + (i + 0.5) * res, z = scan.z0 + (j + 0.5) * res, gx = land.at(x + 0.7, z) - land.at(x - 0.7, z), gz = land.at(x, z + 0.7) - land.at(x, z - 0.7); h[j * W + i] = v - land.at(x, z) - Math.hypot(gx, gz) / 1.4 * 0.35; }
  // What rises higher is a tree or a pole: its edge is no bush
  for (let j = 3; j < H - 3; j++) for (let i = 3; i < W - 3; i++) if (h[j * W + i] > MOST + 0.4) for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) shut[(j + b) * W + i + a] = 1;
  const tops = []; for (let j = 4; j < H - 4; j++) for (let i = 4; i < W - 4; i++) { const o = j * W + i, v = h[o]; if (v < LEAST || v > MOST || shut[o]) continue; const n = v < 1.3 ? 1 : v < 2.4 ? 2 : 3; let top = true; for (let b = -n; b <= n && top; b++) for (let a = -n; a <= n; a++) if ((a || b) && (h[o + b * W + a] > v || h[o + b * W + a] === v && (b < 0 || !b && a < 0))) { top = false; break; } if (!top) continue; const x = scan.x0 + (i + 0.5) * res, z = scan.z0 + (j + 0.5) * res; if (free(x, z)) tops.push([v, i, j, x, z]); }
  tops.sort((a, b) => b[0] - a[0]); const out = [], cell = new Map(), key = (x, z) => Math.floor(x / 4) * 65536 + Math.floor(z / 4);
  const crowded = (x, z, r, k) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) for (const o of cell.get(key(x + a * 4, z + b * 4)) ?? []) if (Math.hypot(o[0] - x, o[1] - z) < k * (o[3] + r)) return true; return false; }, plant = q => { out.push(q); const k = key(q[0], q[1]), l = cell.get(k); if (l) l.push(q); else cell.set(k, [q]); };
  for (const [v, i, j, x, z] of tops) {
    const far = []; for (let k = 0; k < 8; k++) { const c = Math.cos(k * Math.PI / 4), s = Math.sin(k * Math.PI / 4); let t = 1, gap = 0; for (; t * res < REACH; t++) { const q = h[Math.round(j + s * t) * W + Math.round(i + c * t)]; if (q === undefined || q > v + 0.3) break; if (q < 0.42 * v) { if (++gap > 1) break; } else gap = 0; } far.push((t - gap) * res); }
    far.sort((a, b) => a - b); const r = Math.max(0.62 * v, Math.min(1.15 * v, REACH, (far[3] + far[4]) / 2 + 0.25)); if (!crowded(x, z, r, 0.62)) plant([x, z, v, r, 1]);
  }
  for (let j = Math.floor(z0 / APART); j * APART < z1; j++) for (let i = Math.floor(x0 / APART); i * APART < x1; i++) { // thickets
    const x = (i + 0.1 + 0.8 * chance(i, j, 1) + (j & 1) * 0.5) * APART, z = (j + 0.1 + 0.8 * chance(i, j, 2)) * APART; if (x < x0 || x >= x1 || z < z0 || z >= z1 || !free(x, z) || own[Math.floor((z - z0) / SPOT) * w + Math.floor((x - x0) / SPOT)] !== 2 && green(x, z) < LUSH) continue;
    const a = Math.floor((x - scan.x0) / res), b = Math.floor((z - scan.z0) / res); if (shut[b * W + a]) continue; let top = 0; for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) top = Math.max(top, h[(b + q) * W + a + p] ?? 0);
    const v = Math.min(3.4, Math.max(top + 0.15, 0.7 + 1.1 * rolling(x, z)) * (0.8 + 0.4 * chance(i, j, 3))), r = v * (0.75 + 0.3 * chance(i, j, 4)); if (!crowded(x, z, r, 0.6)) plant([x, z, v, r, 0]);
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), write = args.includes('--write') && !!args.splice(args.indexOf('--write'), 1), pic = args.indexOf('--pic'), P = pic < 0 ? null : args.splice(pic, 5).slice(1), names = args.length ? args : fs.readdirSync(path.join(ROOT, 'public/world/sheets')).filter(s => /^[A-O]\d+$/.test(s));
  const T = (await unpack(fs.readFileSync(path.join(ROOT, 'public/world/trees.bin')))).find(t => t.name === 'trees'), A = T.data.at.array, Z = T.data.size.array, K = T.data.kind.array, t0 = Date.now(), B = []; let all = 0;
  for (const S of names) {
    const [x0, z0, x1, z1] = boxOf(S), trees = []; for (let i = 0; i < T.n; i++) if (K[i * 4] !== 255 && A[i * 2] > x0 - 12 && A[i * 2] < x1 + 12 && A[i * 2 + 1] > z0 - 12 && A[i * 2 + 1] < z1 + 12) trees.push([A[i * 2], A[i * 2 + 1], Z[i * 2 + 1]]); const L = await bushes(S, { trees }); if (!L.length) continue; all += L.length;
    const M = L.map(b => b[2]).sort((a, b) => a - b), q = f => M[Math.floor(M.length * f)].toFixed(1); console.log(`${S}: ${L.length} bushes, ${L.filter(b => b[4]).length} of them measured; height ${q(0.05)} … ${q(0.5)} … ${q(0.95)} m; trees ${trees.length}`);
    if (P) { const [file, x, z, r] = [P[0], +P[1], +P[2], +P[3]], in_ = b => Math.abs(b[0] - x) < r && Math.abs(b[1] - z) < r; fs.writeFileSync(file + '.json', JSON.stringify({ S, box: [x - r, z - r, x + r, z + r], bushes: L.filter(in_).map(b => b.map(v => +v.toFixed(2))), trees: trees.filter(in_) })); }
    if (write) { const g = await groundOf(S); for (const b of L) B.push([...b, g.at(b[0], b[1])]); }
  }
  if (write) {
    const [l] = await unpack(fs.readFileSync(path.join(ROOT, 'public/world/land.bin'))), coarse = sampler({ x0: l.x0, z0: l.z0, res: l.res, W: l.W, H: l.H, k: l.k, b: l.b, a: l.data.city.array }), n = B.length, at = new Float32Array(n * 2), size = new Float32Array(n * 2), kind = new Uint8Array(n * 4), rise = new Int16Array(n);
    B.sort((a, b) => Math.floor(a[0] / 48) - Math.floor(b[0] / 48) || a[1] - b[1]); // neighbours follow each other: that packs best
    B.forEach(([x, z, v, r, , y], i) => { x = at[i * 2] = Math.round(x * 16) / 16; z = at[i * 2 + 1] = Math.round(z * 16) / 16; size[i * 2] = Math.round(v * FINE) / FINE; size[i * 2 + 1] = Math.round(r * FINE) / FINE; kind[i * 4] = chance(Math.round(x * 4), Math.round(z * 4), 7) < (v > 2.3 ? 0.75 : rolling(x / 2.6 + 400, z / 2.6) > 0.64 ? 0.7 : 0.06) ? 1 : 0; kind[i * 4 + 1] = 2; rise[i] = Math.round((y - coarse(x, z) - 0.07 * v) * 100); }); // most of it is coyote brush; the tall ones and some patches are toyon, ceanothus, elder. They sit a hand deep in the grass
    const E = { name: 'trees', n, species: ['brush', 'shrub'], data: { at: { array: at }, size: { array: size }, kind: { array: kind }, seed: { array: new Uint16Array(0) }, rise: { array: rise } } }, u = written(E, await tints(E)), to = process.env.OUT_BUSHES ?? path.join(ROOT, 'public/world/bushes.bin'); fs.writeFileSync(to + '.new', u); fs.renameSync(to + '.new', to); console.log(`${path.basename(to)} ${(u.length / 1e6).toFixed(2)} MB`);
  }
  console.log(`${all} bushes on ${names.length} sheets in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
