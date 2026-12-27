// Lights of the parking lots: posts at the head of the stalls, between two rows that stand nose to nose or behind the last one, every 25 m or so, facing the lanes -> data/work/lotlamps.json (things.mjs sets them up)
//   node tools/bake/lots.mjs       after yards.mjs, seat.mjs and trees.mjs, before things.mjs
// A post stands where the lines of two stalls end: beside the cars, never in a lane or a stall, clear of walls, fences, trees and of the freeways overhead. A lot whose stalls the street lamps light needs none, nor does one of a few cars behind a house.
import fs from 'node:fs'; import path from 'node:path'; import { WORK } from '../data/lib.mjs'; import { segDist, inPoly } from './lib.mjs'; import { OUT } from '../build/geo.mjs'; import { unpack } from './pack.mjs'; import { boxOf } from '../../src/world/sheets.js'; import { FINE, TURN, FENCE } from '../../src/world/ground/yards.js'; import { SECTIONS, centre, unfold } from '../../src/world/town/record.js'; import { Decks } from './freeways/stand.mjs';
const t0 = Date.now(), BASE = 0.24, LIT = 17, APART = 25, FEW = 10, C = 8, read = async f => unpack(fs.readFileSync(path.join(OUT, f))), key = (x, z) => Math.floor(x / C) * 65536 + Math.floor(z / C);
class Near { constructor() { this.m = new Map(); } put(x, z, v) { const k = key(x, z); (this.m.get(k) ?? this.m.set(k, []).get(k)).push(v); } line(a, b, v) { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)); let last = null; for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n, z = a[1] + (b[1] - a[1]) * i / n, k = key(x, z); if (k !== last) this.put(x, z, v); last = k; } } some(x, z, r, f) { const n = Math.ceil(r / C), a = Math.floor(x / C), b = Math.floor(z / C); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const v of this.m.get((a + i) * 65536 + b + j) ?? []) if (f(v)) return true; return false; } }

// ---- the stalls of every lot, what they stand beside, and the lamps of the streets
const rows = [], stalls = new Near(), fences = new Near(); for (const S of fs.readdirSync(path.join(OUT, 'sheets'))) { if (!fs.existsSync(path.join(OUT, 'sheets', S, 'yard.bin'))) continue; const d = (await read(`sheets/${S}/yard.bin`))[0].data, b = boxOf(S), A = d.sa.array, K = d.sk.array, F = d.fa.array;
  for (let i = 0; i < K.length / 4; i++) { const t = A[i * 3 + 2] / TURN, r = { S, x: b[0] + A[i * 3] / FINE, z: b[1] + A[i * 3 + 1] / FINE, dx: Math.cos(t), dz: Math.sin(t), n: K[i * 4], w: K[i * 4 + 1] / 50, deep: K[i * 4 + 2] / 25 }; r.mid = Array.from({ length: r.n }, (_, k) => { const u = (k + 0.5) * r.w; return [r.x + r.dx * u - r.dz * r.deep / 2, r.z + r.dz * u + r.dx * r.deep / 2]; }); for (const m of r.mid) stalls.put(m[0], m[1], [m[0], m[1], r]); rows.push(r); }
  for (let i = 0; i < F.length / 4; i++) { const p = [b[0] + F[i * 4] / FINE, b[1] + F[i * 4 + 1] / FINE], q = [b[0] + F[i * 4 + 2] / FINE, b[1] + F[i * 4 + 3] / FINE]; fences.line(p, q, [p, q]); } }
const inStall = (x, z) => stalls.some(x, z, 4, ([a, b, r]) => Math.abs((x - a) * r.dx + (z - b) * r.dz) < r.w / 2 && Math.abs((x - a) * -r.dz + (z - b) * r.dx) < r.deep / 2);
const walls = new Near(), houses = []; for (let k = 0; k < SECTIONS; k++) { const T = unfold((await read(`homes/${k}.bin`))[0]); for (let i = 0; i < T.n; i++) { const [x, z] = centre(T, i), ring = []; for (let s = T.start[i]; s < T.start[i + 1]; s++) ring.push([x + T.p[s * 2] / 50, z + T.p[s * 2 + 1] / 50]); if (!stalls.some(x, z, 40, () => true)) continue; houses.push(ring); ring.forEach((p, j) => { const q = ring[(j + 1) % ring.length]; walls.line(p, q, [p, q]); }); } }
const trees = new Near(); { const T = (await read('trees.bin'))[0], { at, size, kind } = T.data; for (let i = 0; i < T.n; i++) if (kind.array[i * 4] !== 255) trees.put(at.array[i * 2], at.array[i * 2 + 1], [at.array[i * 2], at.array[i * 2 + 1], size.array[i * 2 + 1]]); }
const cars = new Near(); { const P = (await read('parked.bin'))[0], a = P.data.at.array; for (let i = 0; i < P.n; i++) cars.put(a[i * 2], a[i * 2 + 1], [a[i * 2], a[i * 2 + 1]]); }
const lamps = new Near(); { const T = (await read('things.bin'))[0], a = T.data.at.array, k = T.data.kind.array, on = T.kinds.map(n => /^light_|^lamp_(?!lot)|^pole_light$/.test(n)); for (let i = 0; i < T.n; i++) if (on[k[i]]) lamps.put(a[i * 2], a[i * 2 + 1], [a[i * 2], a[i * 2 + 1]]); }
const decks = new Decks(), lit = (x, z) => lamps.some(x, z, LIT, ([a, b]) => Math.hypot(a - x, b - z) < LIT), why = {}, no = w => { why[w] = (why[w] ?? 0) + 1; return null; };

// ---- a place at the head of row r between its stalls k - 1 and k: exactly there if another row begins behind it, else a step further back if there is room
const place = (r, k) => {
  const u = k * r.w, hx = r.x + r.dx * u - r.dz * r.deep, hz = r.z + r.dz * u + r.dx * r.deep, pair = inStall(hx - r.dz * 0.7 + r.dx * 0.3, hz + r.dx * 0.7 + r.dz * 0.3) || inStall(hx - r.dz * 0.7 - r.dx * 0.3, hz + r.dx * 0.7 - r.dz * 0.3);
  for (const back of pair ? [0] : [0.45, 0.3, 0]) {
    const x = hx - r.dz * back, z = hz + r.dx * back; if (walls.some(x, z, 1, ([a, b]) => segDist(x, z, a, b) < BASE + 0.12) || fences.some(x, z, 1, ([a, b]) => segDist(x, z, a, b) < BASE + 0.05)) { no('wall or fence'); continue; }
    if (cars.some(x, z, 4, ([a, b]) => { const e = Math.abs((a - x) * r.dx + (b - z) * r.dz), f = Math.abs((a - x) * -r.dz + (b - z) * r.dx); return e < 0.94 + BASE && f < 2.55 + BASE; })) { no('car'); continue; }
    if (trees.some(x, z, 9, ([a, b, c]) => Math.hypot(a - x, b - z) < Math.max(1.2, c * 0.8))) { no('tree'); continue; }
    if (decks.under(x, z, 3).length) { no('freeway'); continue; }
    if (houses.length && walls.some(x, z, 24, () => true) && houses.some(h => Math.abs(h[0][0] - x) < 260 && Math.abs(h[0][1] - z) < 260 && inPoly(h, x, z))) { no('in a house'); continue; }
    return { x, z, pair, a: Math.atan2(-r.dz, r.dx) }; // the front looks to the lane, along (dz, -dx)
  }
  return null;
};
const twin = r => { let n = 0; for (let k = 0; k < r.n; k++) { const [x, z] = r.mid[k]; if (inStall(x - r.dz * (r.deep / 2 + 0.7), z + r.dx * (r.deep / 2 + 0.7))) n++; } return n / r.n > 0.5; };
for (const r of rows) r.twin = twin(r); rows.sort((a, b) => b.twin - a.twin || b.n - a.n || a.x - b.x || a.z - b.z);
const size = r => { let n = 0; stalls.some(r.mid[r.n >> 1][0], r.mid[r.n >> 1][1], 30, ([a, b]) => { if (Math.hypot(a - r.mid[r.n >> 1][0], b - r.mid[r.n >> 1][1]) < 30) n++; return false; }); return n; };
const out = [], say = { rows: rows.length, stalls: rows.reduce((a, r) => a + r.n, 0), small: 0, lit: 0 };
for (const r of rows) {
  if (size(r) < FEW) { say.small++; continue; } const dark = r.mid.map(([x, z], i) => lit(x, z) ? -1 : i).filter(i => i >= 0); if (dark.length < Math.min(4, r.n * 0.6)) { say.lit++; continue; }
  const i0 = dark[0], i1 = dark.at(-1) + 1, m = Math.max(1, Math.round((i1 - i0) * r.w / APART)); for (let j = 0; j < m; j++) { const want = i0 + (j + 0.5) * (i1 - i0) / m, k0 = Math.round(want); let p = null; for (const s of [0, 1, -1, 2, -2, 3, -3]) { const k = k0 + s; if (k < 0 || k > r.n) continue; p = place(r, k); if (p && lamps.some(p.x, p.z, 15, ([a, b]) => Math.hypot(a - p.x, b - p.z) < 15)) p = null; if (p) break; } if (!p) continue; lamps.put(p.x, p.z, [p.x, p.z]); out.push({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), a: +p.a.toFixed(4), what: p.pair ? 'lamp_lot2' : 'lamp_lot' }); }
}
say.lamps = out.length; say.twin = out.filter(o => o.what === 'lamp_lot2').length; let dark = 0; for (const r of rows) for (const [x, z] of r.mid) if (!lit(x, z)) dark++; say.stillDark = dark; fs.writeFileSync(path.join(WORK, 'lotlamps.json'), JSON.stringify(out)); console.log(JSON.stringify(say), JSON.stringify(why), `${((Date.now() - t0) / 1000).toFixed(0)} s`);
