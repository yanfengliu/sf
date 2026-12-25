// No tree stands in a lake: a trunk a step or two from the shore moves onto the land, any other in the water goes.
import fs from 'node:fs'; import path from 'node:path'; import { OUT } from '../../build/geo.mjs'; import { unpack } from '../pack.mjs'; import { ponds, Inside } from '../../../src/world/ponds/list.js';

const NEAR = 4.5, DRY = 0.7; // metres into the water from where a trunk still finds the shore; how far behind the edge it stands then
// list: [{ x, z, … }]; changed in place.
export async function ashore(list) {
  const all = ponds(await unpack(fs.readFileSync(path.join(OUT, 'ponds.bin')))), keep = []; let moved = 0, gone = 0;
  const cells = new Map(), C = 64; for (const w of all) { w.in = new Inside(w.rings); const [a, b, c, d] = w.box; for (let i = Math.floor((a - 1) / C); i <= Math.floor((c + 1) / C); i++) for (let k = Math.floor((b - 1) / C); k <= Math.floor((d + 1) / C); k++) { const q = i * 1e5 + k; (cells.get(q) ?? cells.set(q, []).get(q)).push(w); } }
  for (const t of list) { const w = (cells.get(Math.floor(t.x / C) * 1e5 + Math.floor(t.z / C)) ?? []).find(w => w.in.has(t.x, t.z)); if (!w) { keep.push(t); continue; }
    let best = null, bd = NEAR; for (const r of w.rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const p = r[j], q = r[i], dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz); if (l < 1e-6) continue; const s = Math.max(0, Math.min(l, ((t.x - p[0]) * dx + (t.z - p[1]) * dz) / l)), X = p[0] + dx / l * s, Z = p[1] + dz / l * s, d = Math.hypot(X - t.x, Z - t.z); if (d < bd) { bd = d; best = [X + dz / l * DRY, Z - dx / l * DRY]; } }
    if (!best || w.in.has(...best)) { gone++; continue; } [t.x, t.z] = best; moved++; keep.push(t); }
  list.length = 0; for (const t of keep) list.push(t); return { moved, gone };
}
