// Where one can sit down in the open: the benches along the streets and in the parks and those in the shelters at bus stops, exactly as the page draws them (public/world/things.bin, and dress.bin for the first neighborhood; src/world/assets/furniture).
//   const L = await benches([x0, z0, x1, z1])      → [{ kind, x, z, dir, up, P: [[x, z] …] }]     P: where hips are, from left to right as one sits; dir: the way one looks, atan2(east, south); up: height of the seat in centimetres
//   const L = await lawns('I7')                    → (x, z) → 1 where the page draws a lawn, 2 on sand, otherwise 0 (yard.bin of the sheet)
//   front(b, k) → [x, z]                           where somebody stands before sitting down on place k, and after getting up
import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from '../../data/lib.mjs'; import { unpack } from '../pack.mjs'; import { boxOf } from '../../../src/world/sheets.js'; import { H, SOFT, STONE, W } from '../../../src/world/ground/yards.js';
// Hips across and along in the frame of each piece of furniture, whose front looks towards -z: .22 behind the front edge of the seat. A bench has arms at both ends, the one of a shelter four seats.
const PLACES = { bench_wood: { up: 46, P: [[0.34, -0.01], [-0.34, -0.01]] }, shelter: { up: 48, P: [[0.49, 0.28], [-0.04, 0.28], [-0.57, 0.28], [-1.1, 0.28]] } }, AHEAD = 0.62;
let all = null;
async function open() {
  const file = async f => (await unpack(fs.readFileSync(path.join(ROOT, 'public/world', f))))[0], it = await file('things.bin'), { at, yaw, kind } = Object.fromEntries(Object.entries(it.data).map(([k, v]) => [k, v.array])), out = [];
  const add = (name, x, z, a) => { const q = PLACES[name]; if (!q) return; const c = Math.cos(a), s = Math.sin(a); out.push({ kind: name, x, z, dir: a + Math.PI, up: q.up, P: q.P.map(([u, v]) => [x + c * u + s * v, z - s * u + c * v]) }); };
  for (let i = 0; i < it.n; i++) add(it.kinds[kind[i]], at[i * 2], at[i * 2 + 1], yaw[i] / 720 * Math.PI); for (const [name, l] of Object.entries((await file('dress.bin')).list.things)) for (const [x, , z, a] of l) add(name, x, z, a ?? 0); return out;
}
export async function benches([x0, z0, x1, z1]) { all ??= await open(); return all.filter(b => b.x >= x0 && b.x < x1 && b.z >= z0 && b.z < z1); }
export async function lawns(sheet) {
  const f = path.join(ROOT, 'public/world/sheets', sheet, 'yard.bin'); if (!fs.existsSync(f)) return () => 0; const y = Object.fromEntries(Object.entries((await unpack(fs.readFileSync(f)))[0].data).map(([k, v]) => [k, v.array])), is = new Uint8Array(256), what = [STONE.names.indexOf('lawn'), STONE.names.indexOf('sand')]; for (const [first, l] of [[1, y.hard], [SOFT, y.soft]]) for (let i = 0; i < l.length / 6; i++) is[first + i] = what.indexOf(l[i * 6]) + 1;
  const [x0, z0, x1, z1] = boxOf(sheet); return (x, z) => { const i = Math.floor((x - x0) / (x1 - x0) * W), j = Math.floor((z - z0) / (z1 - z0) * H); return i < 0 || j < 0 || i >= W || j >= H ? 0 : is[y.id[j * W + i]]; };
}
export const front = (b, k) => [b.P[k][0] + Math.sin(b.dir) * AHEAD, b.P[k][1] + Math.cos(b.dir) * AHEAD];
