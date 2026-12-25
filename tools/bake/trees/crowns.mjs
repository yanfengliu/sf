// Every crown of the city as the laser scan of 2023 shows it: where it stands, how tall, how wide. Used by ../trees.mjs; by itself it only tells what it finds:
//   node tools/bake/trees/crowns.mjs K3 [J5 …]
// Leaves and twigs let part of a beam through, so nearly every return from a crown has company on its beam (scan.info, see ../houses/roofs.mjs); a roof, a car, a street have none. What is left over (wires, lamp arms, railings, masts) is too thin or not green in the infrared picture.
import fs from 'node:fs'; import path from 'node:path'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { WORK } from '../../data/lib.mjs'; import { boxOf } from '../../../src/world/sheets.js'; import { openScan } from '../houses/roofs.mjs'; import { ClassGrid, clamp } from '../lib.mjs'; import { plants } from '../plants.mjs'; import { photo } from './photo.mjs';

const MARGIN = 10, LOW = 1.5, HIGH = 62; // metres measured beyond the sheet, so that a crown on its edge is seen whole; heights that count as a tree
// How wide one crown may get before two tops are two trees.
const widest = h => h < 10 ? 1.3 + 0.30 * h : 4.3 + 0.22 * (h - 10);
// Slimmer than this share of its height no crown stands by itself: it is a limb of the one beside it.
const SLIM = h => h < 5 ? 0.16 : h < 12 ? 0.18 : 0.17;

// Sum over a square of (2r + 1) cells.
function box(src, W, H, r) {
  const t = new Float32Array(W * H), o = new Float32Array(W * H);
  for (let k = 0; k < H; k++) { let s = 0; const q = k * W; for (let i = 0; i < r && i < W; i++) s += src[q + i]; for (let i = 0; i < W; i++) { if (i + r < W) s += src[q + i + r]; if (i - r - 1 >= 0) s -= src[q + i - r - 1]; t[q + i] = s; } }
  const s = new Float64Array(W); for (let k = 0; k < r && k < H; k++) for (let i = 0; i < W; i++) s[i] += t[k * W + i];
  for (let k = 0; k < H; k++) { const a = (k + r) * W, b = (k - r - 1) * W; for (let i = 0; i < W; i++) { if (k + r < H) s[i] += t[a + i]; if (b >= 0) s[i] -= t[b + i]; o[k * W + i] = s[i]; } } return o;
}
const terrain = name => { const f = path.join(WORK, 'raster', `dem_${name}`), j = JSON.parse(fs.readFileSync(f + '.json')), b = fs.readFileSync(f + '.f32'), a = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4), { W, H, res } = j; return (x, z) => { const u = clamp((x - j.x0) / res - 0.5, 0, W - 1.001), v = clamp((z - j.z0) / res - 0.5, 0, H - 1.001), i = u | 0, k = v | 0, f = u - i, g = v - k, o = k * W + i; return (a[o] * (1 - f) + a[o + 1] * f) * (1 - g) + (a[o + W] * (1 - f) + a[o + W + 1] * f) * g; }; };

// rings: outlines of the houses here; trunks: [[x, z, H, R], …] the city's own list of trees.
// -> { found: [{ q, x, z, H, A, major, minor, a, green, L, G, B }], bare: [[q, green], …], cov }: q = number of the trunk a crown belongs to or -1; bare: trunks without a crown and how green the place is in summer; cov: 26 x 33 cells of 40 m, 1 = the scan has been here
export async function crowns(name, rings, trunks) {
  const B = boxOf(name), G = openScan([B[0] - MARGIN, B[1] - MARGIN, B[2] + MARGIN, B[3] + MARGIN]), { W, H, x0, z0, res } = G, N = W * H, land = terrain(name), px = i => x0 + (i % W + 0.5) * res, pz = i => z0 + ((i / W | 0) + 0.5) * res;
  const house = new ClassGrid([x0, z0, x0 + W * res, z0 + H * res], res); for (const r of rings) house.fill(r, 1); const near = box(house.v, W, H, 1), P = await plants(name), raw = new Float32Array(N), leaf = new Uint8Array(N), top = new Float32Array(N), veg = new Float32Array(N);
  // Dense crowns send back whole beams as well: there the infrared picture tells what is green.
  for (let k = 0, o = 0; k < H; k++) for (let i = 0; i < W; i++, o++) { if (near[o] > 0) continue; const v = G.filled(i, k); if (v !== v) continue; const x = px(o), z = pz(o), t = raw[o] = v - land(x, z); if (t > LOW && t < HIGH && (G.company(i, k) > 0.45 || P.veg[P.at(x - 0.57, z)] > 140)) leaf[o] = 1; }
  // Many beams find a gap and reach a branch far below or the ground: the crown's own height there is that of the leaves around.
  const nine = []; for (let k = 1; k < H - 1; k++) for (let i = 1, o = k * W + 1; i < W - 1; i++, o++) { if (near[o] > 0) continue; nine.length = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = o + b * W + a; if (leaf[q]) nine.push(raw[q]); } if (nine.length < 4) { top[o] = raw[o]; continue; } nine.sort((a, b) => b - a); const m = nine[nine.length >> 1]; top[o] = leaf[o] && raw[o] > m * 0.6 ? raw[o] : m; veg[o] = 1; }
  // Holes in a bare crown close, whatever is thinner than a metre and a half goes.
  const full = box(veg, W, H, 1), solid = new Float32Array(N); for (let o = 0; o < N; o++) solid[o] = full[o] > 4.5 && top[o] > LOW * 0.8 && top[o] < HIGH && !near[o] ? 1 : 0; const worn = box(solid, W, H, 1), core = new Float32Array(N); for (let o = 0; o < N; o++) core[o] = worn[o] > 8.5 ? 1 : 0; const back = box(core, W, H, 1); for (let o = 0; o < N; o++) veg[o] = solid[o] && back[o] > 0.5 ? 1 : 0;
  // The tops are bumpy, the more so the taller a tree is: heights are evened out over a metre and a half, over two and a half from 9 m on, over three and a half from 18 m on.
  const lifted = new Float32Array(N); for (let o = 0; o < N; o++) if (veg[o]) lifted[o] = top[o]; const [h, two, three] = [1, 2, 3].map(r => { const a = box(lifted, W, H, r), m = box(veg, W, H, r); for (let o = 0; o < N; o++) a[o] = veg[o] ? a[o] / m[o] : 0; return a; }); for (let o = 0; o < N; o++) { const t = two[o]; if (t > 7.5) { const a = clamp((t - 7.5) / 3, 0, 1), b = clamp((t - 16) / 4, 0, 1); h[o] = (h[o] * (1 - a) + t * a) * (1 - b) + three[o] * b; } }
  // Flood from the tops down: two crowns stay apart when the dip between them is deep enough, or when together they would be wider than any tree of that height.
  const STEPS = HIGH * 50 + 1, count = new Uint32Array(STEPS + 1), step = o => Math.min(STEPS - 1, h[o] * 50 | 0); let n = 0; for (let o = 0; o < N; o++) if (h[o] > 1.3) { count[step(o) + 1]++; n++; } for (let s = 0; s < STEPS; s++) count[s + 1] += count[s]; const idx = new Uint32Array(n); for (let o = 0; o < N; o++) if (h[o] > 1.3) idx[count[step(o)]++] = o;
  const lab = new Int32Array(N).fill(-1), par = [], peak = [], size = [], find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, D = [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1], by = [];
  for (let s = n - 1; s >= 0; s--) { const i = idx[s]; by.length = 0; for (const d of D) { const j = i + d; if (j < 0 || j >= N) continue; const l = lab[j]; if (l >= 0) { const r = find(l); if (!by.includes(r)) by.push(r); } } if (!by.length) { lab[i] = par.length; par.push(par.length); peak.push(h[i]); size.push(1); continue; }
    let r = by[0]; for (const q of by) if (peak[q] > peak[r]) r = q; for (const q of by) { if (q === r) continue; const lo = peak[q], hi = peak[r], max = widest(hi); if (lo - h[i] < 0.25 + 0.09 * lo && (size[r] + size[q]) * res * res < Math.PI * max * max) { par[q] = r; size[r] += size[q]; } } lab[i] = r; size[r]++; }
  // Limbs go to the crown they touch highest up, the smallest first.
  const limb = new Set();
  { const beside = new Map(), touch = (a, b, v) => { let m = beside.get(a); if (!m) beside.set(a, m = new Map()); if (!(m.get(b) >= v)) m.set(b, v); }; for (let s = 0; s < n; s++) { const i = idx[s], a = find(lab[i]); for (const d of [1, W]) { const j = i + d; if (j >= N || lab[j] < 0) continue; const b = find(lab[j]); if (a !== b) { const v = Math.min(h[i], h[j]); touch(a, b, v); touch(b, a, v); } } }
    const roots = []; for (let r = 0; r < par.length; r++) if (par[r] === r) roots.push(r); roots.sort((a, b) => size[a] - size[b]); for (const r of roots) { if (par[r] !== r || Math.sqrt(size[r] * res * res / Math.PI) >= SLIM(peak[r]) * peak[r]) continue; const m = new Map(); for (const [b, v] of beside.get(r) ?? []) { const q = find(b); if (q !== r && !(m.get(q) >= v)) m.set(q, v); } let best = -1, bv = peak[r] * 0.45; for (const [q, v] of m) { const max = 1.2 * widest(Math.max(peak[q], peak[r])); if (v > bv && (size[q] + size[r]) * res * res < Math.PI * max * max) { bv = v; best = q; } } if (best < 0) { if (Math.sqrt(size[r] * res * res / Math.PI) < SLIM(peak[r]) * peak[r] * 0.75 && [...m.values()].some(v => v > peak[r] * 0.6)) limb.add(r); continue; } /* its tree is as wide as a tree gets: the crown drawn there covers it */
      par[r] = best; size[best] += size[r]; peak[best] = Math.max(peak[best], peak[r]); const o = beside.get(best) ?? beside.set(best, new Map()).get(best); for (const [q, v] of m) if (q !== best && !(o.get(q) >= v)) { o.set(q, v); beside.get(q)?.set(best, Math.max(v, beside.get(q).get(best) ?? 0)); } } }
  const start = new Uint32Array(par.length + 1); for (let s = 0; s < n; s++) start[find(lab[idx[s]]) + 1]++; for (let r = 0; r < par.length; r++) start[r + 1] += start[r]; const fill = start.slice(), cells = new Uint32Array(n); for (let s = 0; s < n; s++) { const i = idx[s]; cells[fill[find(lab[i])]++] = i; }
  // Which cell belongs to which trunk of the city's list
  const C = new Map(), key = (a, b) => a * 65536 + b, at = v => Math.floor(v / 6); trunks.forEach((q, i) => { const k = key(at(q[0] - x0), at(q[1] - z0)); (C.get(k) ?? C.set(k, []).get(k)).push(i); }); const around = []; const list = (x, z) => { around.length = 0; const a = at(x - x0), b = at(z - z0); for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const l = C.get(key(a + i, b + k)); if (l) for (const q of l) around.push(q); } return around; };
  const T = await photo(`naip_${name}`, 330), hs = [];
  const measure = c => {
    hs.length = 0; let x = 0, z = 0; for (const i of c) { hs.push(top[i]); x += px(i); z += pz(i); } hs.sort((a, b) => a - b); x /= c.length; z /= c.length; let xx = 0, zz = 0, xz = 0, green = 0, L = 0, g = 0, b = 0, m = 0; const skip = Math.max(1, c.length / 60 | 0);
    for (let s = 0; s < c.length; s++) { const i = c[s], X = px(i), Z = pz(i), dx = X - x, dz = Z - z; xx += dx * dx; zz += dz * dz; xz += dx * dz; if (s % skip) continue; const t = T.tone(X - 0.57, Z); green += P.veg[P.at(X - 0.57, Z)] / 255; L += t.L; g += t.G; b += t.B; m++; } xx /= c.length; zz /= c.length; xz /= c.length;
    const e = (xx + zz) / 2, q = Math.sqrt(((xx - zz) / 2) ** 2 + xz * xz); return { x, z, H: hs[Math.floor(hs.length * 0.97)], A: c.length * res * res, major: 2 * Math.sqrt(e + q), minor: 2 * Math.sqrt(Math.max(1e-4, e - q)), a: 0.5 * Math.atan2(2 * xz, xx - zz), green: green / m, L: L / m, G: g / m, B: b / m };
  };
  const wall = (x, z, r) => { const a = (x - x0) / res, b = (z - z0) / res, n = Math.ceil(r / res); for (let k = -n; k <= n; k++) for (let i = -n; i <= n; i++) if (i * i + k * k <= n * n) { const p = Math.floor(a + i), q = Math.floor(b + k); if (p >= 0 && q >= 0 && p < W && q < H && house.v[q * W + p]) return true; } return false; };
  // Stair towers, antennas and railings return in company too: tall for their width, hugging a wall, and not green from above.
  const real = m => { const w = Math.min(m.minor, Math.sqrt(m.A / Math.PI)); if (m.green < (m.A > 40 ? 0.10 : m.A > 12 ? 0.16 : 0.24)) return false; return !(m.H > 3.2 * Math.max(0.6, w) && m.green < (m.H > 5 * w ? 0.6 : 0.4) && wall(m.x, m.z, w + 1.2)); };
  const found = [], mineOf = new Map(), inside = m => m.x >= B[0] && m.x < B[2] && m.z >= B[1] && m.z < B[3];
  for (let r = 0; r < par.length; r++) {
    const a = start[r], b = start[r + 1]; if (b - a < 6) continue; const mine = new Map(), rest = [];
    for (let s = a; s < b; s++) { const i = cells[s], x = px(i), z = pz(i); let best = -1, bd = 1e9; for (const q of list(x, z)) { const t = trunks[q]; if (top[i] > t[2] * 2.4 + 2.5) continue; const d = Math.hypot(t[0] - x, t[1] - z) - Math.min(1.5, t[3] * 0.3); if (d < bd) { bd = d; best = q; } } if (best >= 0 && bd < Math.max(2, trunks[best][3] * 1.1)) (mine.get(best) ?? mine.set(best, []).get(best)).push(i); else rest.push(i); }
    for (const [q, c] of mine) { if (c.length < 6) { rest.push(...c); continue; } const m = measure(c), was = mineOf.get(q); if (m.green < 0.06 && m.A > 3) continue; if (was) { if (m.A > was.A) Object.assign(was, m); } else { m.q = q; mineOf.set(q, m); } }
    if (rest.length >= 10 && !limb.has(r)) { const m = measure(rest); if (m.A > 2 && m.H > 1.9 && inside(m) && real(m)) found.push({ q: -1, ...m }); }
  }
  for (const m of mineOf.values()) found.push(m);
  const bare = []; trunks.forEach((t, q) => { if (mineOf.has(q)) return; let s = 0, m = 0; for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { if (a * a + b * b > 17) continue; const x = t[0] + a * 0.55, z = t[1] + b * 0.55; if (house.at(x, z) === 1) continue; s += P.leaf(x - 0.57, z); m++; } bare.push([q, m ? s / m : 0]); });
  // Where the scan has returns at all, in cells of 40 m: the survey ends at the city's border.
  const cov = new Float32Array(26 * 33); for (let k = 0, o = 0; k < H; k++) for (let i = 0; i < W; i++, o++) if (raw[o] !== 0 || near[o] > 0) { const a = Math.floor((x0 + (i + 0.5) * res - B[0]) / 40), b = Math.floor((z0 + (k + 0.5) * res - B[1]) / 40); if (a >= 0 && b >= 0 && a < 26 && b < 33) cov[b * 26 + a]++; }
  return { found, bare, cov: Uint8Array.from(cov, v => v > 640 ? 1 : 0) };
}

// All sheets at once. jobs: [{ name, rings, trunks }] -> Map name -> { found, bare }; sheets outside the scan are missing.
export async function measured(jobs, { crew = 8, log = () => {} } = {}) {
  const out = new Map(), todo = jobs.slice().sort((a, b) => b.rings.length - a.rings.length); let done = 0;
  await Promise.all(Array.from({ length: Math.min(crew, todo.length) }, () => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { crowns: true }, resourceLimits: { maxOldGenerationSizeMb: 3000 } }), next = () => { const j = todo.shift(); if (!j) { w.terminate(); ok(); return; } w.postMessage(j); }; w.on('error', no); w.on('message', r => { if (r.error) return no(Error(`${r.name}: ${r.error}`)); out.set(r.name, r); if (++done % 20 === 0) log('sheets measured', done, 'of', jobs.length); next(); }); next(); }))); return out;
}
export const scanned = name => { const M = JSON.parse(fs.readFileSync(path.join(WORK, 'houses/scan.json'))), b = boxOf(name); return fs.existsSync(path.join(WORK, 'raster', `dem_${name}.json`)) && fs.existsSync(path.join(WORK, 'raster', `nir_${name}.json`)) && fs.existsSync(path.join(WORK, 'raster', `naip_${name}.json`)) && b[2] > M.x0 + 100 && b[0] < M.x0 + M.W * M.res - 100 && b[3] > M.z0 + 100 && b[1] < M.z0 + M.H * M.res - 100; };

if (!isMainThread && workerData?.crowns) parentPort.on('message', async ({ name, rings, trunks }) => { try { parentPort.postMessage({ name, ...await crowns(name, rings, trunks) }); } catch (e) { parentPort.postMessage({ name, error: String(e.stack ?? e) }); } });
else if (isMainThread && import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { footprints, bbox } = await import('../../build/geo.mjs'), { mover } = await import('../outline-offset.mjs'), move = mover(), all = [...footprints()].map(b => { const r = move(b.rings); return { r, b: bbox(r[0]) }; });
  for (const name of process.argv.slice(2)) { const t = Date.now(), b = boxOf(name), R = await crowns(name, all.filter(p => p.b[2] > b[0] - 12 && p.b[0] < b[2] + 12 && p.b[3] > b[1] - 12 && p.b[1] < b[3] + 12).map(p => p.r), []), q = (k, f) => { const v = R.found.map(m => m[k]).sort((x, y) => x - y); return f.map(p => v[Math.floor(p * (v.length - 1))]?.toFixed(1)).join(' '); }; console.log(name, R.found.length, 'crowns in', Date.now() - t, 'ms; height', q('H', [0.1, 0.5, 0.9, 1]), '; area', q('A', [0.1, 0.5, 0.9, 1]), '; green', q('green', [0.1, 0.5, 0.9])); for (const [a, c] of [[1.5, 4], [4, 8], [8, 14], [14, 22], [22, 32], [32, 62]]) { const v = R.found.filter(m => m.H >= a && m.H < c).map(m => Math.sqrt(m.A / Math.PI)).sort((x, y) => x - y); if (v.length) console.log(`   ${a} to ${c} m: ${v.length}, radius ${[0.1, 0.5, 0.9].map(p => v[Math.floor(p * (v.length - 1))].toFixed(1)).join(' ')}`); } }
}
