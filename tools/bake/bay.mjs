// Everything around the bay that lies outside the city: Marin, Angel Island, Treasure Island, the East Bay hills and the Peninsula -> public/world/bay.bin
//   node --max-old-space-size=8000 tools/bake/bay.mjs
// One mesh without cracks: triangles are halved until none departs from the surveyed ground by more than would show from the city.
import { openScan } from './houses/roofs.mjs';
import { BASINS, GROUPS } from '../../regions/tanks/plan.js';
import fs from 'node:fs'; import path from 'node:path';
import { OUT, area2, hashStr } from '../build/geo.mjs'; import { WORK } from '../data/lib.mjs'; import { pack, unpack } from './pack.mjs'; import { SECTIONS, centre, unfold } from '../../src/world/town/record.js'; import { GROUND, HOUSE, walk, guess, tightest } from '../../src/world/shores.js';
import { SEA, clamp, inPoly, simplifyRing } from './lib.mjs'; import { fineAt, CITY, BED } from './far.mjs';
import { fineSouth, height, southernEdge, southernPhoto } from './ground/peninsula.mjs';
import { END } from './houses/south.mjs';
const T0 = Date.now(), log = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1).padStart(6) + ' s ', ...a);

// ---- Ground ---------------------------------------------------------------------------------------------------------------------------------------------------
const { N, S, O, LIFT } = GROUND, W = N + 1, on = new Uint8Array(W * W), hs = new Float32Array(W * W).fill(NaN); // a square of 65.5 km in cells of 8 m
const ht = (i, j) => { const o = j * W + i; let y = hs[o]; if (y !== y) y = hs[o] = height(O + i * S, O + j * S); return y; };
const [ci0, cj0, ci1, cj1] = CITY.map(v => (v - O) / S), inCity = (i, j) => i > ci0 && i < ci1 && j > cj0 && j < cj1;
function limit(i, j, y) { // metres the ground may be off here: about a pixel and a half at 4K, seen from Russian Hill
  const x = O + i * S, z = O + j * S;
  if (fineSouth(x, z)) return 0.28 + Math.max(0, z - CITY[3]) / 800;
  const d = Math.hypot(x, z), t = clamp(d * 0.00028, 1.1, 9); return y < 14 ? Math.min(t, Math.max(0.7, d * 0.00009)) : t;
}
const mark = (i, j) => { if (i >= 0 && j >= 0 && i <= N && j <= N) on[j * W + i] = 1; };
function consider(i, j, a, b, c, d, h) { // vertex and the two ends of the edge it would split
  const o = j * W + i; if (!on[o]) { if (inCity(i, j)) return false; const x = O + i * S, z = O + j * S; if (h * S < 32 && !fineAt(x, z) && !fineSouth(x, z)) return false; const y = ht(i, j), e = Math.abs(y - (ht(a, b) + ht(c, d)) / 2); if (y <= BED + 0.01 && e < 6 || e <= limit(i, j, y)) return false; on[o] = 1; } return true;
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
// What the page needs to put the same mesh together again (src/world/shores.js): 2 = halve, 1 = keep, 0 = nothing of this is seen; then how far each new point lies off the middle of its neighbours.
const says = []; { const leaf = (ax, ay, bx, by, cx, cy) => { const gx = (ax + bx + cx) / 3, gy = (ay + by + cy) / 3; return inCity(gx, gy) || Math.max(ht(ax, ay), ht(bx, by), ht(cx, cy)) < SEA - 0.6 ? 0 : 1; };
  const go = (ax, ay, bx, by, cx, cy) => { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && on[my * W + mx]) { const p = says.length; says.push(2); const a = go(cx, cy, ax, ay, mx, my), b = go(bx, by, cx, cy, mx, my); if (a || b) return 1; says.length = p + 1; says[p] = 0; return 0; } const k = leaf(ax, ay, bx, by, cx, cy); says.push(k); return k; }; go(0, 0, N, N, N, 0); go(N, N, 0, 0, 0, N); }
const off = [], slope = []; let points = 0; { const H = new Map(), used = new Set(), q = (i, j) => Math.round(ht(i, j) / LIFT); for (const [i, j] of [[0, 0], [N, N], [N, 0], [0, N]]) { H.set(j * W + i, q(i, j)); off.push(q(i, j)); } let k = 0;
  const point = (i, j) => { const o = j * W + i; if (used.has(o)) return; used.add(o); const x = O + i * S, z = O + j * S, r = fineAt(x, z) ? 8 : 30, gx = (height(x + r, z) - height(x - r, z)) / (2 * r), gz = (height(x, z + r) - height(x, z - r)) / (2 * r), l = 63 / Math.hypot(gx, 1, gz); slope.push(Math.round(-gx * l), Math.round(-gz * l)); };
  walk((ax, ay, bx, by, cx, cy) => { const s = says[k++]; if (s === 2) { const i = (ax + bx) >> 1, j = (ay + by) >> 1, o = j * W + i; if (!H.has(o)) { const v = q(i, j); off.push(v - (H.get(ay * W + ax) + H.get(by * W + bx) >> 1)); H.set(o, v); } } else if (s === 1) { point(ax, ay); point(bx, by); point(cx, cy); } return s; }); points = used.size; }
log('ground', points, 'points', says.filter(v => v === 1).length, 'triangles');

// ---- Houses -----------------------------------------------------------------------------------------------------------------------------------------------------
// Houses of the islands that the city's own files hold as well (public/world/homes) stand there with their true roofs, and not twice.
const HOMES = []; for (let k = 0; k < SECTIONS; k++) { const T = unfold((await unpack(fs.readFileSync(path.join(OUT, `homes/${k}.bin`))))[0]); for (let i = 0; i < T.n; i++) { const [x, z] = centre(T, i); if (x < 4100 || x > 5390 || z > 390) continue; const ring = []; for (let s = T.start[i]; s < T.start[i + 1]; s++) ring.push([x + T.p[s * 2] / 50, z + T.p[s * 2 + 1] / 50]); HOMES.push({ x, z, ring }); } }
// OpenStreetMap outlines. Small ones get a pitched roof along their longer side, the rest stay flat. Same format as the city's buildings.
let SCAN = null; const tally = { twice: 0, seen: 0, unseen: 0, gone: 0, high: 0 }, list = [], osm = JSON.parse(fs.readFileSync(path.join(WORK, 'osm/shores.json'))), num = s => { const m = /^\s*([\d.]+)\s*(m|ft|')?/.exec(s ?? ''); return m ? +m[1] * (m[2] && m[2] !== 'm' ? 0.3048 : 1) : 0; };
const peninsula = [], occupied = await southernEdge();
for (const w of osm.ways) {
  if (!w.p.length || w.t['bridge:support'] || /pier|tower|bridge/.test(w.t.man_made || '') || w.p[0][1] < END - 250 && inCityBox(w.p[0]) || Math.abs(w.p[0][0]) > 11000) continue; const ring = simplifyRing(w.p[0][0] === w.p.at(-1)[0] && w.p[0][1] === w.p.at(-1)[1] ? w.p.slice(0, -1) : w.p, 0.5, true), A = Math.abs(area2(ring)) / 2; if (ring.length < 3 || A < 22) continue; if (area2(ring) < 0) ring.reverse(); let cx = 0, cz = 0; for (const p of ring) { cx += p[0] / ring.length; cz += p[1] / ring.length; } const south = cz > END;
  if (Math.hypot(cx, cz) > 15500 || byHand(cx, cz)) continue;
  if (south ? /^(roof|carport|parking|bridge|tent|container|static_caravan)$/.test(w.t.building) || occupied(cx, cz, ring) : inCityBox(w.p[0])) continue;
  if (twice(cx, cz, ring)) { tally.twice++; continue; } // beyond this a house is under a pixel
  let lo = 1e9, hi = -1e9; for (const p of ring) { const y = height(p[0], p[1]); lo = Math.min(lo, y); hi = Math.max(hi, y); } const boat = w.t.building === 'houseboat', afloat = hi < SEA + 0.4; if (afloat && !boat && !/pier|terminal/.test(w.t.building || '') && hi <= BED + 0.01) continue; if (afloat) lo = hi = SEA + 0.3;
  let h = hashStr('w' + w.id), r = ((h >>> 16) & 255) / 255, lv = num(w.t['building:levels']), tall = num(w.t.height) || (lv ? lv * 3.2 + 0.6 : boat ? 5 : /shed|garage|carport|roof/.test(w.t.building) ? 3 : A > 900 ? 7 : A > 320 ? 6.4 : 4.6 + 2.6 * r), eave = Math.max(hi + (boat ? 2.4 : 2.5), lo + tall), base = lo - 1.0;
  // On Treasure Island and Yerba Buena Island the laser scan of 2023 says whether the house still stands, and how high.
  if (cx > 4100 && cx < 5390 && cz > -3590 && cz < 390 && !boat) { SCAN ??= openScan([4100, -3600, 5400, 400]); const tops = []; for (let z = Math.min(...ring.map(p => p[1])) + 0.4; z < Math.max(...ring.map(p => p[1])); z += 0.8) for (let x = Math.min(...ring.map(p => p[0])) + 0.4; x < Math.max(...ring.map(p => p[0])); x += 0.8) if (inPoly(ring, x, z)) { const v = SCAN.at(x, z); if (v === v) tops.push(v); } if (tops.length > 12) { tops.sort((p, q) => p - q); const high = tops[Math.floor(tops.length * 0.55)] - lo; tally.seen++; if (high < 1.8) { tally.gone++; continue; } if (Math.abs(high - (eave - lo)) > 1.5) tally.high++; eave = Math.max(hi + 1.2, lo + high); } else tally.unseen++; }
  const box = tightest(ring), pitched = box && A < 420 && A / box.m > 0.62 && !lv && !/flat/.test(w.t['roof:shape'] || '') && r < 0.86; if (ring.length > 250) continue; (south ? peninsula : list).push({ cx, cz, lo, eave, ring, roof: pitched ? r < 0.4 ? 2 : 1 : 0 });
}
function twice(x, z, ring) { return x > 4080 && x < 5410 && z < 410 && HOMES.some(h => Math.hypot(h.x - x, h.z - z) < 150 && (inPoly(h.ring, x, z) || inPoly(ring, h.x, h.z))); }
function byHand(x, z) { return Object.values(GROUPS).some(L => L.some(t => Math.hypot(t.x - x, t.z - z) < t.r)) || BASINS.some(b => Math.hypot(b.x - x, b.z - z) < b.r); } // the tanks of Yerba Buena Island and Treasure Island are modelled in regions/tanks
function inCityBox([x, z]) { return x > CITY[0] && x < CITY[2] && z > CITY[1] && z < CITY[3] && !(x > 4300 && z < 400); } // the city's survey leaves out Treasure Island and Yerba Buena
const { CELL, STEP } = HOUSE, key = h => Math.floor(h.cz / CELL) * 256 + Math.floor(h.cx / CELL), weave = v => { let r = 0; for (let k = 0; k < 10; k++) r |= (v >> k & 1) << 2 * k; return r; }, z = h => weave(((h.cx % CELL) + CELL) % CELL) | weave(((h.cz % CELL) + CELL) % CELL) << 1;
function houses(list) {
  list.sort((a, b) => key(a) - key(b) || z(a) - z(b)); // block by block, neighbours after one another
const n = list.length, np = list.reduce((s, h) => s + h.ring.length, 0), at = new Int32Array(n * 2), high = new Int16Array(n * 2), form = new Uint8Array(n * 2), P = new Int16Array(np * 2); let o = 0; list.forEach((h, k) => { const X = at[k * 2] = Math.round(h.cx / STEP), Z = at[k * 2 + 1] = Math.round(h.cz / STEP), R = new Int32Array(h.ring.length * 2); high[k * 2] = Math.round(h.lo / STEP); high[k * 2 + 1] = Math.round((h.eave - h.lo) / STEP); form[k * 2] = h.ring.length; form[k * 2 + 1] = h.roof; h.ring.forEach((p, i) => { R[i * 2] = Math.round(p[0] / STEP) - X; R[i * 2 + 1] = Math.round(p[1] / STEP) - Z; for (const c of [0, 1]) P[o * 2 + c] = R[i * 2 + c] - guess(R, i, c); o++; }); });
  return { name: 'houses', n, data: { at: { array: at, size: 2 }, high: { array: high, size: 2 }, form: { array: form, size: 2 }, p: { array: P, size: 2 } } };
}
const folder = process.env.SF_BAY_TRIAL || OUT;
if (process.env.SF_HOMES && !process.env.SF_BAY_TRIAL) throw new Error('Use SF_BAY_TRIAL for a private house trial');
fs.mkdirSync(folder, { recursive: true });
const far = pack([houses(peninsula), await southernPhoto()], { report: true });
const bin = pack([{ name: 'ground', city: CITY, points, peninsula: true, data: { says: Uint8Array.from(says), off: Int16Array.from(off), slope: { array: Int8Array.from(slope), size: 2 } } }, houses(list)], { report: true });
fs.writeFileSync(path.join(folder, 'peninsula.bin'), far);
fs.writeFileSync(path.join(folder, 'bay.bin'), bin);
log('the two islands', JSON.stringify(tally));
log('houses', list.length, (bin.length / 1e6).toFixed(2), 'MB');
log('southern backdrop', peninsula.length, (far.length / 1e6).toFixed(2), 'MB');
