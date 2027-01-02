// No window shows a strip with nothing behind it. node tools/bake/interiors/check-slits.mjs [house ...]   (796: house of the first area; t31703: of the town)
//   The wall of a room may end in the middle of a window. The glass runs on before its narrow face, half way to the part of the next room, or to the end of the window where no other room has a part in it, with a board behind it.
import assert from 'node:assert/strict'; import { records, town } from './pool.mjs'; import { openings } from '../../../src/world/buildings/openings.js'; import { layout } from '../../../src/world/interiors/inside.js'; import { cell } from '../../../src/world/interiors/cell.js';
const MOST = 0.03, args = process.argv.slice(2), ids = args.length ? args : ['796', 't31703'], J = records(), W = ids.some(i => i[0] === 't') ? await town() : null; let all = 0, worst = 0; const bad = [];
for (const id of ids) {
  const r = id[0] === 't' ? W.record(+id.slice(1)) : J[+id], ops = openings(r), L = layout(r, ops, undefined), co = Math.cos(r.a), si = Math.sin(r.a), at = ([u, v]) => [r.o[0] + u * co + v * si, r.o[1] - u * si + v * co], glass = [], wins = new Map();
  for (const z of L.P.zones) { const c = cell(L, z.id, 1); if (!c?.glass?.length) continue; glass.push(...c.glass); for (const w of z.wins ?? []) if (ops[w.i]) wins.set(w.i, `${z.name} ${z.id} on floor ${z.k}`); }
  for (const [i, who] of wins) {
    const a = at(ops[i].a), b = at(ops[i].b), w = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / w, (b[1] - a[1]) / w], y = r.y + (ops[i].y0 + ops[i].y1) / 2, on = [];
    for (const g of glass) { const x = g.c[0] - a[0], z = g.c[2] - a[1], u = x * t[0] + z * t[1], half = Math.abs(g.a[0] * t[0] + g.a[2] * t[1]); if (Math.abs(x * t[1] - z * t[0]) > 0.7 || Math.abs(g.c[1] - y) > g.h + 0.1 || half < 0.9 * Math.hypot(g.a[0], g.a[2])) continue; /* another wall */ if (u + half > 0 && u - half < w) on.push([u - half, u + half]); }
    if (!on.length) continue; /* a window without a room of its own keeps its painted pane */ all++; on.sort((p, q) => p[0] - q[0]); let to = 0; for (const [p, q] of [...on, [w, w]]) { const gap = p - to; worst = Math.max(worst, gap); if (gap > MOST) bad.push(`house ${id}, window ${i} (${who}): ${gap.toFixed(2)} m of ${w.toFixed(2)} have nothing behind them`); to = Math.max(to, q); }
  }
}
assert.ok(all > 40, `only ${all} windows with a room were found`); assert.equal(bad.length, 0, bad.slice(0, 12).join('\n'));
console.log(`${all} windows of ${ids.length} houses are closed from side to side, the widest slit has ${(worst * 1000).toFixed(0)} mm: passed.`); process.exit(0);
