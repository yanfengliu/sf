// The whole city at background detail: terrain tiles and every surveyed building as a quantized massing model.
import fs from 'node:fs'; import path from 'node:path'; import { pack } from '../../src/world/pack.js';
import { grid, footprints, simplify, area2, bbox, earcut, OUT, hashStr } from './geo.mjs'; import { WORK } from '../data/lib.mjs';
export const HERO = [-230, -360, 360, 200]; export const SEA = 0.95; const t0 = Date.now();
const dem = grid('dem_city'), heroD = grid('dem_hero');
const ground = (x, z) => heroD.has(x, z) ? heroD.at(x, z) : dem.at(x, z);
// Terrain: quadtree tiles, finer near Russian Hill, skirts hide the seams between levels.
const tiles = [], N = 64;
function tile(x0, z0, size) {
  const cx = x0 + size / 2, cz = z0 + size / 2, d = Math.max(0, Math.max(Math.abs(cx), Math.abs(cz + 80)) - size / 2), cell = size / N;
  if (cell > 4 && d < size * 1.15) { const h = size / 2; tile(x0, z0, h); tile(x0 + h, z0, h); tile(x0, z0 + h, h); tile(x0 + h, z0 + h, h); return; }
  const n = N + 3, hts = new Float32Array(n * n); let mx = -1e9, mn = 1e9;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = x0 + (i - 1) * cell, z = z0 + (j - 1) * cell; const y = ground(Math.max(dem.x0 + 8, Math.min(dem.x1 - 8, x)), Math.max(dem.z0 + 8, Math.min(dem.z1 - 8, z))); hts[j * n + i] = y; mx = Math.max(mx, y); mn = Math.min(mn, y); }
  if (mx < SEA - 0.4) return; // open water
  const V = (N + 1) ** 2, pos = new Float32Array((V + 4 * (N + 1)) * 3), nor = new Int8Array((V + 4 * (N + 1)) * 4), idx = [];
  const put = (o, i, j, drop) => { const k = (j + 1) * n + i + 1, y = hts[k], dx = (hts[k + 1] - hts[k - 1]) / (2 * cell), dz = (hts[k + n] - hts[k - n]) / (2 * cell), l = 127 / Math.hypot(dx, 1, dz); pos.set([x0 + i * cell, y - drop, z0 + j * cell], o * 3); nor.set([-dx * l, l, -dz * l, 0], o * 4); };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) put(j * (N + 1) + i, i, j, 0);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, k = (j + 1) * n + i + 1; if (Math.max(hts[k], hts[k + 1], hts[k + n], hts[k + n + 1]) < SEA - 1.5) continue; const inHero = cell < 6 && x0 + i * cell >= HERO[0] && x0 + (i + 1) * cell <= HERO[2] && z0 + j * cell >= HERO[1] && z0 + (j + 1) * cell <= HERO[3]; if (inHero) continue; idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2); }
  let o = V; for (const [f, rev] of [[i => [i, 0], 1], [i => [i, N], 0], [i => [0, i], 0], [i => [N, i], 1]]) { for (let i = 0; i <= N; i++) { const [a, b] = f(i); put(o + i, a, b, cell * 1.5 + 2); if (i < N) { const [c, e] = f(i + 1), p = b * (N + 1) + a, q = e * (N + 1) + c; if (rev) idx.push(p, q, o + i, q, o + i + 1, o + i); else idx.push(p, o + i, q, q, o + i, o + i + 1); } } o += N + 1; }
  if (idx.length) tiles.push({ kind: 'terrain', data: { position: { array: pos, size: 3 }, normal: { array: nor, size: 4, norm: true }, index: new Uint16Array(idx) } });
}
const S = 1920; for (let z = -3600; z < 11760; z += S) for (let x = -9600; x < 5760; x += S) tile(x, z, S);
fs.writeFileSync(path.join(OUT, 'terrain.bin'), pack(tiles)); console.log('terrain tiles', tiles.length, 'tris', tiles.reduce((s, t) => s + t.data.index.length / 3, 0) | 0);
// Buildings.
const C = 640, chunks = new Map(); let count = 0, skipped = 0;
for (const b of footprints()) {
  const outer = simplify(b.rings[0], 0.45), A = Math.abs(area2(outer)) / 2; if (outer.length < 3 || A < 14 || !(b.h > 2.2)) { skipped++; continue; }
  const [x0, z0, x1, z1] = bbox(outer), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (cx > HERO[0] && cx < HERO[2] && cz > HERO[1] && cz < HERO[3]) continue;
  let lo = 1e9; for (const [x, z] of outer) lo = Math.min(lo, ground(x, z)); const base = Math.min(lo, b.gnd) - 1.2, top = Math.max(lo + 2.6, b.top); const key = Math.floor(cx / C) + ',' + Math.floor(cz / C); let c = chunks.get(key); if (!c) chunks.set(key, c = { ox: (Math.floor(cx / C) + 0.5) * C, oz: (Math.floor(cz / C) + 0.5) * C, p: [], a: [], i: [] });
  if (area2(outer) < 0) outer.reverse(); const h = hashStr(b.id), q = 50, v0 = c.p.length / 4, n = outer.length, floors = Math.max(1, Math.round((top - lo) / 3.15)), tag = [h & 255, (h >> 8) & 255, Math.min(255, floors), 0]; let per = 0;
  const pt = (x, y, z, u) => { c.p.push(Math.round((x - c.ox) * q), Math.round(y * q), Math.round((z - c.oz) * q), Math.min(32767, Math.round(u * 20))); };
  for (let i = 0; i <= n; i++) { const p = outer[i % n]; if (i) per += Math.hypot(p[0] - outer[i - 1][0], p[1] - outer[i - 1][1]); pt(p[0], base, p[1], per); pt(p[0], top, p[1], per); c.a.push(...tag, ...tag); if (i < n) { const k = v0 + i * 2; c.i.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
  const r0 = c.p.length / 4; tag[3] = 1; for (const p of outer) { pt(p[0], top, p[1], 0); c.a.push(...tag); } const tri = earcut(outer.flat()); for (let i = 0; i < tri.length; i += 3) c.i.push(r0 + tri[i], r0 + tri[i + 2], r0 + tri[i + 1]); count++;
}
const items = [...chunks.values()].map(c => ({ kind: 'city', ox: c.ox, oz: c.oz, data: { aPos: { array: new Int16Array(c.p), size: 4 }, aTag: { array: new Uint8Array(c.a), size: 4 }, index: new Uint32Array(c.i) } }));
fs.writeFileSync(path.join(OUT, 'city.bin'), pack(items)); console.log('buildings', count, 'skipped', skipped, 'chunks', items.length, 'verts', items.reduce((s, c) => s + c.data.aPos.array.length / 4, 0), 'MB', (fs.statSync(path.join(OUT, 'city.bin')).size / 1e6).toFixed(1), ((Date.now() - t0) / 1000).toFixed(1) + 's');
