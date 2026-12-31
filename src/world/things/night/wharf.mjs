// node src/world/things/night/wharf.mjs [other file] : the light of the northern waterfront (assets/waterfront), read off what shines there -> wharf.js beside this file. One second. Again when the waterfront changes its lamps or shop fronts; nighttest.mjs says so.
// Three things: where each lamp on a quay or a pier hangs, the show windows that light the quay before them, and the lamps over the loading doors of the fish sheds. Which window burns, and how bright, is said by the surface of the waterfront itself (assets/waterfront/material.js); the numbers of the shops are counted here with the very line that stands there, so that a window and its light go on and off together.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { unpack } from '../../../../tools/bake/pack.mjs';
import { K, WINS, Geo, rand } from '../../assets/waterfront/geo.js'; import { shopLampOf } from '../../buildings/lights.js'; import { sampler } from '../../town/record.js'; import { KELVIN } from '../../../engine/lamps.table.js'; import { CELL, PANE, PER_METRE, SHOP, WALL, pack } from '../../../engine/lamps.small.table.js';
import * as F from '../../assets/waterfront/fixed.js'; import * as G from '../../assets/waterfront/ground.js'; import * as A from '../../assets/waterfront/cove.js'; import * as B from '../../assets/waterfront/buildings.js'; import { pier45Ships, ships } from '../../assets/waterfront/ships.js';
const FILE = fileURLToPath(import.meta.url), HERE = path.dirname(FILE), { hypot, round, floor, ceil, min, max, abs, atan2 } = Math, NAMES = Object.keys(WINS);
// Everything that stands still, as buildWaterfront() puts it together.
export const PARTS = [F.breakwaters, F.municipal, A.cove, A.seating, A.bathhouse, A.pavilions, F.clubPiers, B.scouts, F.hydePier, F.hydeHarbor, G.wharfGround, F.pier47, F.lagoon, B.wharf, B.brick, ships, F.pier45, B.sheds, g => F.yard45(g, rand(9)), pier45Ships, F.pier43, F.pier39, B.east];
// The number of a shop or a window: the line seedAt() of the shader, read from its text.
const LINE = fs.readFileSync(path.join(HERE, '../../assets/waterfront/material.js'), 'utf8').match(/int seedAt\(vec2 p, int k\) \{ ivec2 r = ivec2\(floor\(p \* ([\d.]+)\)\); return (.+?); \}/); if (!LINE) throw new Error('seedAt() of the waterfront reads differently now');
export const seedAt = new Function('px', 'pz', 'k', `const x = Math.floor(px * ${LINE[1]}), y = Math.floor(pz * ${LINE[1]}); return ${LINE[2].replaceAll('r.x', 'x').replaceAll('r.y', 'y')};`);

// Every wall with windows: { kind, a: its lower corner at u = 0, t: the way u runs, n: outwards, wide, high, y, cells, floors }; the middle of every glass that shines: { x, y, z, foot of its post, colour }; and every loading door: { x, z: the middle of its sill, y, n, high }.
export function surveyed() {
  const walls = [], glass = [], doors = [];
  for (const f of PARTS) { const g = new Geo(32768); f(g); const P = i => [g.P[i * 3], g.P[i * 3 + 1], g.P[i * 3 + 2]], C = [];
    for (let j = 0; j < g.ni; j += 3) { const i = g.I[j], k = g.M[i * 4 + 2] & 31;
      if (k === K.LIGHT) { const p = [0, 1, 2].map(q => P(g.I[j + q])), at = [0, 1, 2].map(q => (p[0][q] + p[1][q] + p[2][q]) / 3), c = C.find(c => abs(c.lo[0] - at[0]) < 0.7 && abs(c.lo[1] - at[1]) < 0.7 && abs(c.lo[2] - at[2]) < 0.7); for (const q of p) if (c) for (let s = 0; s < 3; s++) { c.lo[s] = min(c.lo[s], q[s]); c.hi[s] = max(c.hi[s], q[s]); } else if (q === p[0]) C.push({ lo: [0, 1, 2].map(s => min(p[0][s], p[1][s], p[2][s])), hi: [0, 1, 2].map(s => max(p[0][s], p[1][s], p[2][s])), colour: [g.C[i * 4], g.C[i * 4 + 1], g.C[i * 4 + 2]] }); }
      if (k !== K.WIN && k !== K.DOOR || min(g.I[j + 1], g.I[j + 2]) !== i + 1) continue; /* only the first of the two triangles of a wall */ const a = P(i), b = P(i + 1), d = P(i + 3), wide = hypot(b[0] - a[0], b[2] - a[2]), high = d[1] - a[1], kind = NAMES[g.M[i * 4 + 3]], W = WINS[kind], l = hypot(g.N[i * 4], g.N[i * 4 + 2]); if (wide < 0.5 || high < 0.5 || l < 64) continue;
      if (k === K.DOOR) { if (wide > 3.5 && high > 3) doors.push({ x: (a[0] + b[0]) / 2, z: (a[2] + b[2]) / 2, y: a[1], n: [g.N[i * 4] / l, g.N[i * 4 + 2] / l], high }); continue; }
      walls.push({ kind, a, t: [(b[0] - a[0]) / wide, (b[2] - a[2]) / wide], n: [g.N[i * 4] / l, g.N[i * 4 + 2] / l], wide, high, y: a[1], cells: round(wide / W[0]), floors: max(1, round(high / W[1])) }); }
    for (const c of C) { const [x, y, z] = [0, 1, 2].map(s => (c.lo[s] + c.hi[s]) / 2), D = g.L.d; let foot = null, near = 2; for (let i = 0; i < g.L.n * 8; i += 8) if (abs(D[i + 5] - y) < 0.7 && D[i + 5] - D[i + 1] > 2) { const d = hypot(D[i + 4] - x, D[i + 6] - z); if (d < near) { near = d; foot = D[i + 1]; } } glass.push({ x, y, z, foot, colour: c.colour }); } } // its post says where it stands
  return { walls, glass, doors };
}
// Shops and restaurants have several windows each and one number, everything else a number for every window. tell(seed, x, z, wall, first window, how many, floor)
export const MANY = { shop: 3, ribbon: 4 };
export function windows(w, tell) { const W = WINS[w.kind], m = MANY[w.kind] ?? 1; for (let f = 0; f < w.floors; f++) for (let i = 0; i * m < w.cells; i++) { const s = (i + 0.5) * m * W[0], x = w.a[0] + w.t[0] * s, z = w.a[2] + w.t[1] * s; tell(seedAt(x, z, i + (MANY[w.kind] ? 0 : 5 * f)), x, z, w, i * m, min(m, w.cells - i * m), f); } }

// -> { lamps: x, foot, z, height and manner of each lamp (0 a glass to all sides, 1 a head on an arm), marks: the lights of the harbour, bare: pack()ed lamps over doors, spots: pack()ed show windows }
export async function wharf() {
  const [l] = await unpack(fs.readFileSync(path.join(HERE, '../../../../public/world/land.bin'))), land = sampler({ x0: l.x0, z0: l.z0, res: l.res, W: l.W, H: l.H, k: l.k, b: l.b, a: l.data.city.array }), foot = (x, z) => G.height(x, z) ?? land(x, z), { walls, glass, doors } = surveyed(), lamps = [], marks = [], bare = [], spots = [];
  for (const g of glass) { const [r, gr, b] = g.colour, own = max(r, gr, b) > 1.6 * min(r, gr, b); if (own) { marks.push([g.x, g.y, g.z, r > gr ? 'red' : 'green']); continue; } const y = g.foot ?? foot(g.x, g.z), h = g.y - y; lamps.push([g.x, y, g.z, h, h > 6.5 ? 1 : 0]); }
  doors.forEach((d, i) => { if (i % 2) return; const old = i % 6 === 0, q = pack(d.x + d.n[0] * 0.3, d.y + d.high + 0.7, d.z + d.n[1] * 0.3, atan2(d.n[1], d.n[0]), { lobe: WALL, when: CELL, seed: i * 37, cd: KELVIN[old ? 2 : 1].map(v => v * 320), size: 0.14, drop: 9, bulb: 1 }); if (q) bare.push(...q); }); // over every second door; a few still burn sodium
  for (const w of walls) { if (!MANY[w.kind] || w.y > 5.6) continue; /* only what stands at the foot of a house lights the quay, which lies 3.2 to 4.2 m high */ const W = WINS[w.kind], strong = w.kind === 'shop' ? 1 : 0.45;
    windows(w, (seed, x, z, _, i, n, f) => { if (f) return; const s = (i + n / 2) * W[0], cd = shopLampOf(seed).map(v => v * PER_METRE * strong * n * W[2] * min(3.5, max(1, W[3] / 2))), q = pack(w.a[0] + w.t[0] * s + w.n[0] * 0.12, w.y + W[4] + W[3] * 0.45, w.a[2] + w.t[1] * s + w.n[1] * 0.12, atan2(w.n[1], w.n[0]), { lobe: PANE, when: SHOP, seed, cd, half: max(0, n * W[0] / 2 - 0.5), size: 0.6, drop: 9 }); if (q) spots.push(...q); }); }
  return { lamps, marks, bare, spots, walls };
}
if (path.resolve(process.argv[1] ?? '') === FILE) {
  const { lamps, marks, bare, spots, walls } = await wharf(), file = path.join(HERE, process.argv[2] ?? 'wharf.js'), one = v => +v.toFixed(1), n = spots.length / 4, m = bare.length / 4, S = Uint32Array.from([...bare, ...spots]), bytes = Buffer.alloc(S.length * 4); for (let i = 0; i < n + m; i++) for (let k = 0; k < 4; k++) bytes.writeUInt32BE(S[i * 4 + k], (i * 4 + k) * 4);
  fs.writeFileSync(file, `// The light of the northern waterfront, made by wharf.mjs beside this file from the lamps and shop fronts that stand there: ${lamps.length} lamps on quays and piers, ${m} over the doors of sheds, ${n} show windows.
// Each lamp: x of its glass, level of the quay, z, height of the glass above it, manner (0 a glass that shines to all sides, 1 a head on an arm).
export const QUAY = [${lamps.map(l => `[${l.map(one).join(', ')}]`).join(', ')}];
// The lights at the mouth of the harbour: x, y, z, colour.
export const MARKS = [${marks.map(([x, y, z, c]) => `[${one(x)}, ${one(y)}, ${one(z)}, '${c}']`).join(', ')}];
const FRONTS = '${bytes.toString('base64')}';
// -> { bare, rest }: four whole numbers each, as pack() in the engine makes them, first those that are seen as a lamp of their own
export function wharfLights() { const B = new DataView(Uint8Array.from(atob(FRONTS), c => c.charCodeAt(0)).buffer), W = new Uint32Array(B.byteLength / 4); for (let i = 0; i < W.length; i++) W[i] = B.getUint32(i * 4); return { bare: W.subarray(0, ${bare.length}), rest: W.subarray(${bare.length}) }; }
`); console.log(lamps.length, 'lamps', marks.length, 'marks', m, 'over doors', n, 'show windows', walls.length, 'walls with windows', fs.statSync(file).size, 'bytes');
}
