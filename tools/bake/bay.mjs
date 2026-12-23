// Everything around the bay that lies outside the city: Marin, Angel Island, Treasure Island, the East Bay hills and the Peninsula -> public/world/bay.bin
//   node --max-old-space-size=8000 tools/bake/bay.mjs
// One mesh without cracks: triangles are halved until none departs from the surveyed ground by more than would show from the city.
import fs from 'node:fs'; import path from 'node:path';
import { OUT, simplify, area2, earcut, hashStr } from '../build/geo.mjs'; import { WORK } from '../data/lib.mjs'; import { pack } from '../../src/world/pack.js';
import { SEA, clamp } from './lib.mjs'; import { height, fineAt, CITY, BED } from './far.mjs';
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + ' s ', ...a);

// ---- Ground ---------------------------------------------------------------------------------------------------------------------------------------------------
const N = 8192, S = 8, O = -32768, W = N + 1, on = new Uint8Array(W * W), hs = new Float32Array(W * W).fill(NaN); // a square of 65.5 km in cells of 8 m
const ht = (i, j) => { const o = j * W + i; let y = hs[o]; if (y !== y) y = hs[o] = height(O + i * S, O + j * S); return y; };
const [ci0, cj0, ci1, cj1] = CITY.map(v => (v - O) / S), inCity = (i, j) => i > ci0 && i < ci1 && j > cj0 && j < cj1;
function limit(i, j, y) { // metres the ground may be off here: about a pixel and a half at 4K, seen from Russian Hill
  const x = O + i * S, z = O + j * S, d = Math.hypot(x, z), t = clamp(d * 0.00028, 1.1, 9); return y < 14 ? Math.min(t, Math.max(0.7, d * 0.00009)) : t;
}
const mark = (i, j) => { if (i >= 0 && j >= 0 && i <= N && j <= N) on[j * W + i] = 1; };
function consider(i, j, a, b, c, d, h) { // vertex and the two ends of the edge it would split
  const o = j * W + i; if (!on[o]) { if (inCity(i, j)) return false; const x = O + i * S, z = O + j * S; if (h * S < 32 && !fineAt(x, z)) return false; const y = ht(i, j), e = Math.abs(y - (ht(a, b) + ht(c, d)) / 2); if (y <= BED + 0.01 && e < 6 || e <= limit(i, j, y)) return false; on[o] = 1; } return true;
}
// The seam with the city's own terrain runs along the edge of its box, with a point every 16 m on land.
for (let k = ci0; k <= ci1; k += 2) for (const j of [cj0, cj1]) if (ht(k, j) > SEA - 1) mark(k, j); for (let k = cj0; k <= cj1; k += 2) for (const i of [ci0, ci1]) if (ht(i, k) > SEA - 1) mark(i, k);
for (let h = 1; h < N; h *= 2) {
  for (let j = 0; j <= N; j += h) for (let i = (j / h) & 1 ? 0 : h; i <= N; i += 2 * h) { // middles of the straight edges
    if ((j / h) & 1) { if (consider(i, j, i, j - h, i, j + h, h)) { mark(i - h, j); mark(i + h, j); } } else if (consider(i, j, i - h, j, i + h, j, h)) { mark(i, j - h); mark(i, j + h); } }
  for (let j = h; j < N; j += 2 * h) for (let i = h; i < N; i += 2 * h) { // middles of the slanted ones
    const u = ((i - h) / (2 * h)) & 1, v = ((j - h) / (2 * h)) & 1, a = i + (u ? -h : h), b = j + (v ? -h : h), c = 2 * i - a, d = 2 * j - b; // (a, b) is the corner that is the centre of the next larger square
    if (consider(i, j, a, b, c, d, h)) { mark(a, d); mark(c, b); } }
}
log('points kept', on.reduce((a, b) => a + b, 0));
const TILE = 512, tiles = new Map(), at = new Map(), pos = [], nrm = [];
function vertex(i, j, dy = 0) {
  const key = (j * W + i) * 2 + (dy ? 1 : 0); let k = at.get(key); if (k !== undefined) return k; at.set(key, k = pos.length / 4); const x = O + i * S, z = O + j * S, r = fineAt(x, z) ? 8 : 30, gx = (height(x + r, z) - height(x - r, z)) / (2 * r), gz = (height(x, z + r) - height(x, z - r)) / (2 * r), l = 127 / Math.hypot(gx, 1, gz);
  pos.push(i, Math.round((ht(i, j) + dy) * 20), j, 0); nrm.push(Math.round(-gx * l), Math.round(l), Math.round(-gz * l), 0); return k;
}
const add = (a, b, c, i, j) => { const key = Math.min(15, i / TILE | 0) + 16 * Math.min(15, j / TILE | 0); (tiles.get(key) ?? tiles.set(key, []).get(key)).push(a, b, c); };
function split(ax, ay, bx, by, cx, cy) { // hypotenuse a-b, right angle at c
  const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && on[my * W + mx]) { split(cx, cy, ax, ay, mx, my); split(bx, by, cx, cy, mx, my); return; }
  const gx = (ax + bx + cx) / 3, gy = (ay + by + cy) / 3; if (inCity(gx, gy) || Math.max(ht(ax, ay), ht(bx, by), ht(cx, cy)) < SEA - 0.6) return; // under the city or under water
  const cross = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax), A = vertex(ax, ay), B = vertex(bx, by), C = vertex(cx, cy); if (cross > 0) add(A, C, B, gx, gy); else add(A, B, C, gx, gy);
}
split(0, 0, N, N, N, 0); split(N, N, 0, 0, 0, N);
// A lip that dives under the city's edge closes any crack between the two terrains.
{ const lip = (p, q, dx, dz) => { if (!on[p[1] * W + p[0]] || !on[q[1] * W + q[0]]) return; const a = vertex(...p), b = vertex(...q), c = vertex(p[0] + dx, p[1] + dz, -9), d = vertex(q[0] + dx, q[1] + dz, -9); add(a, b, c, ...p); add(b, d, c, ...p); add(a, c, b, ...p); add(b, c, d, ...p); };
  for (let k = ci0; k < ci1; k += 2) { lip([k, cj0], [k + 2, cj0], 0, 4); lip([k, cj1], [k + 2, cj1], 0, -4); } for (let k = cj0; k < cj1; k += 2) { lip([ci0, k], [ci0, k + 2], 4, 0); lip([ci1, k], [ci1, k + 2], -4, 0); } }
const index = [], start = [], count = [], ball = []; for (const [, t] of [...tiles].sort((a, b) => a[0] - b[0])) { const q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const v of t) for (let k = 0; k < 3; k++) { const p = k === 1 ? pos[v * 4 + 1] / 20 : O + pos[v * 4 + k] * S; q[k] = Math.min(q[k], p); q[k + 3] = Math.max(q[k + 3], p); } start.push(index.length); count.push(t.length); for (const v of t) index.push(v); ball.push((q[0] + q[3]) / 2, (q[1] + q[4]) / 2, (q[2] + q[5]) / 2, Math.hypot(q[3] - q[0], q[4] - q[1], q[5] - q[2]) / 2); }
log('ground', pos.length / 4, 'points', index.length / 3, 'triangles', start.length, 'tiles');

// ---- Houses -----------------------------------------------------------------------------------------------------------------------------------------------------
// OpenStreetMap outlines. Small ones get a pitched roof along their longer side, the rest stay flat. Same format as the city's buildings.
const C = 640, chunks = new Map(); let houses = 0; const flat = []; const osm = JSON.parse(fs.readFileSync(path.join(WORK, 'osm/shores.json'))), num = s => { const m = /^\s*([\d.]+)\s*(m|ft|')?/.exec(s ?? ''); return m ? +m[1] * (m[2] && m[2] !== 'm' ? 0.3048 : 1) : 0; };
for (const w of osm.ways) {
  if (!w.p.length || w.t['bridge:support'] || /pier|tower|bridge/.test(w.t.man_made || '') || inCityBox(w.p[0]) || Math.abs(w.p[0][0]) > 11000) continue; const ring = simplify(w.p, 0.5), A = Math.abs(area2(ring)) / 2; if (ring.length < 3 || A < 22) continue; if (area2(ring) < 0) ring.reverse(); let cx = 0, cz = 0; for (const p of ring) { cx += p[0] / ring.length; cz += p[1] / ring.length; } if (Math.hypot(cx, cz) > 15500 || cz > 11760) continue; // beyond this a house is under a pixel
  let lo = 1e9, hi = -1e9; for (const p of ring) { const y = height(p[0], p[1]); lo = Math.min(lo, y); hi = Math.max(hi, y); } const boat = w.t.building === 'houseboat', afloat = hi < SEA + 0.4; if (afloat && !boat && !/pier|terminal/.test(w.t.building || '') && hi <= BED + 0.01) continue; if (afloat) lo = hi = SEA + 0.3;
  const h = hashStr('w' + w.id), r = ((h >>> 16) & 255) / 255, lv = num(w.t['building:levels']), tall = num(w.t.height) || (lv ? lv * 3.2 + 0.6 : boat ? 5 : /shed|garage|carport|roof/.test(w.t.building) ? 3 : A > 900 ? 7 : A > 320 ? 6.4 : 4.6 + 2.6 * r), eave = Math.max(hi + (boat ? 2.4 : 2.5), lo + tall), base = lo - 1.0;
  const key = Math.floor(cx / C) + ',' + Math.floor(cz / C); let c = chunks.get(key); if (!c) chunks.set(key, c = { ox: (Math.floor(cx / C) + 0.5) * C, oz: (Math.floor(cz / C) + 0.5) * C, p: [], a: [], i: [] }); if (Math.max(...ring.map(p => Math.max(Math.abs(p[0] - c.ox), Math.abs(p[1] - c.oz)))) > 650) continue;
  const v0 = c.p.length / 4, n = ring.length, tag = [h & 255, (h >> 8) & 255, Math.min(255, Math.max(1, Math.round((eave - lo) / 3.1))), 0]; let per = 0; const pt = (x, y, z, u) => { c.p.push(Math.round((x - c.ox) * 50), Math.round(y * 50), Math.round((z - c.oz) * 50), Math.min(32767, Math.round(u * 20))); c.a.push(...tag); };
  for (let i = 0; i <= n; i++) { const p = ring[i % n]; if (i) per += Math.hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1]); pt(p[0], base, p[1], per); pt(p[0], eave, p[1], per); if (i < n) { const k = v0 + i * 2; c.i.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } }
  // Tightest box around the outline, turned with one of its sides.
  let box = null; for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 2) continue; const ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const s of ring) { const u = s[0] * ux + s[1] * uz, v = -s[0] * uz + s[1] * ux; a = Math.min(a, u); b = Math.max(b, u); d = Math.min(d, v); e = Math.max(e, v); } const m = (b - a) * (e - d); if (!box || m < box.m) box = { m, ux, uz, a, b, d, e }; }
  if (box && A < 420 && A / box.m > 0.62 && !lv && !/flat/.test(w.t['roof:shape'] || '') && r < 0.86) {
    tag[3] = 2; let { ux, uz, a, b, d, e } = box; if (e - d > b - a) { [ux, uz, a, b, d, e] = [-uz, ux, d, e, -b, -a]; } const o = 0.35, P = (u, v, y) => pt(ux * u - uz * v, y, uz * u + ux * v, 0); a -= o; b += o; d -= o; e += o; const mid = (d + e) / 2, rise = (e - d) / 2 * (0.32 + 0.3 * ((h >>> 24) / 255)), hip = r < 0.4 ? (e - d) / 2 * 0.95 : 0, y = eave - 0.1, k = c.p.length / 4;
    P(a, d, y); P(b, d, y); P(b, e, y); P(a, e, y); P(a + Math.min(hip, (b - a) * 0.45), mid, y + rise); P(b - Math.min(hip, (b - a) * 0.45), mid, y + rise); c.i.push(k, k + 4, k + 1, k + 1, k + 4, k + 5, k + 2, k + 5, k + 3, k + 3, k + 5, k + 4, k + 3, k + 4, k, k + 1, k + 5, k + 2);
  } else { const r0 = c.p.length / 4; tag[3] = 1; for (const p of ring) pt(p[0], eave, p[1], 0); const tri = earcut(ring.flat()); for (let i = 0; i < tri.length; i += 3) c.i.push(r0 + tri[i], r0 + tri[i + 2], r0 + tri[i + 1]); flat.push(w.id); }
  houses++;
}
function inCityBox([x, z]) { return x > CITY[0] && x < CITY[2] && z > CITY[1] && z < CITY[3] && !(x > 4300 && z < 400); } // the city's survey leaves out Treasure Island and Yerba Buena
const items = [{ name: 'ground', cell: S, origin: O, start, count, ball: ball.map(v => +v.toFixed(1)), data: { pos: { array: new Int16Array(pos), size: 4 }, nrm: { array: new Int8Array(nrm), size: 4, norm: true }, index: new Uint32Array(index) } }, ...[...chunks.values()].map(c => ({ name: 'houses', ox: c.ox, oz: c.oz, data: { aPos: { array: new Int16Array(c.p), size: 4 }, aTag: { array: new Uint8Array(c.a), size: 4 }, index: new Uint32Array(c.i) } }))];
fs.writeFileSync(path.join(OUT, 'bay.bin'), pack(items)); log('houses', houses, 'flat', flat.length, 'chunks', items.length - 1, (fs.statSync(path.join(OUT, 'bay.bin')).size / 1e6).toFixed(1), 'MB');
