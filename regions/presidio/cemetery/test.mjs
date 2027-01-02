// No grave in a road or walk, a house, a tree, on another grave or outside the boundary, and about 30,000 of them.
//   node regions/presidio/cemetery/test.mjs
import * as plan from './plan.js';
import { graves } from './rows.js';
import { around, green, wide, inPoly, segD } from './lay.mjs';

const map = await around(-3910, 216, 450), trees = await green(-3910, 216, 450), { upright, flat } = graves(plan), all = [...upright, ...flat];
const roads = map.ways.filter(w => w.t.highway).flatMap(w => w.p.slice(1).map((b, i) => [w.p[i], b, wide(w.t) / 2])), houses = map.ways.filter(w => w.t.building && w.closed);
const CELL = 8, grid = (items, reach) => { const m = new Map(); for (const it of items) { const [x0, z0, x1, z1] = reach(it); for (let i = Math.floor(x0 / CELL); i <= x1 / CELL; i++) for (let j = Math.floor(z0 / CELL); j <= z1 / CELL; j++) (m.get(i * 100000 + j) ?? m.set(i * 100000 + j, []).get(i * 100000 + j)).push(it); } return (x, z) => m.get(Math.floor(x / CELL) * 100000 + Math.floor(z / CELL)) ?? []; };
const nearRoad = grid(roads, ([a, b, r]) => [Math.min(a[0], b[0]) - r - 1, Math.min(a[1], b[1]) - r - 1, Math.max(a[0], b[0]) + r + 1, Math.max(a[1], b[1]) + r + 1]);
const nearTree = grid(trees, ([x, z, r]) => [x - r - 1, z - r - 1, x + r + 1, z + r + 1]), nearStone = grid(all, q => [q.x - 0.6, q.z - 0.6, q.x + 0.6, q.z + 0.6]);
const bad = { road: 0, house: 0, tree: 0, stone: 0, outside: 0 };
for (const q of all) {
  if (nearRoad(q.x, q.z).some(([a, b, r]) => segD(q.x, q.z, a, b) < r + 0.15)) bad.road++;
  if (houses.some(h => inPoly(q.x, q.z, h.p))) bad.house++;
  if (nearTree(q.x, q.z).some(([x, z, r]) => Math.hypot(q.x - x, q.z - z) < Math.min(r, 0.75))) bad.tree++;
  if (nearStone(q.x, q.z).some(o => o !== q && Math.hypot(q.x - o.x, q.z - o.z) < 0.7)) bad.stone++;
  if (!inPoly(q.x, q.z, plan.RING)) bad.outside++;
}
const total = all.length, ok = !Object.values(bad).some(Boolean) && upright.length === plan.COUNT && total > 27000 && total < 33000;
const flag = all.some(q => Math.hypot(q.x - plan.FLAG[0], q.z - plan.FLAG[1]) < 5) || all.some(q => Math.hypot(q.x - plan.UNKNOWN[0], q.z - plan.UNKNOWN[1]) < 5);
console.log(`cemetery: ${upright.length} headstones (plan says ${plan.COUNT}), ${flat.length} flat markers; wrong: ${JSON.stringify(bad)}; flagpole and memorial ${flag ? 'CROWDED' : 'clear'}`);
if (!ok || flag) process.exit(1);
