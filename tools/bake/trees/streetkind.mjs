// What stands on a sidewalk is a street tree. The city's own list knows most of them; the crowns that only the laser found took their kind from the woods and yards around, and so conifers came to stand in front of shops.
// They become what the nearest listed street tree is. And a young street tree is raised on a bare stem, so that people can walk below it: the lowest ones get a little more height and a slimmer crown.
//   node tools/bake/trees/streetkind.mjs [--dry]     mends public/world/trees.bin in place; tools/bake/trees.mjs does the same to its own list
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { groundOf } from '../ground/read.mjs'; import { sheetAt } from '../../../src/world/sheets.js';
const WOODS = new Set(['pine', 'cypress', 'redwood', 'yew', 'stonepine', 'juniper']), WALK = 1, ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../..');

// list: { x, z, id, H, R, kind (0: from the city's list), own (planted by a region file: left alone) }
export async function streetKinds(list) {
  const by = new Map(), grounds = new Map(), cell = 40, key = (x, z) => Math.floor(x / cell) * 100003 + Math.floor(z / cell), near = new Map(), at = []; for (const t of list) { if (!(t.H > 0) || t.own) continue; const s = sheetAt(t.x, t.z); if (s) { if (!by.has(s)) by.set(s, []); by.get(s).push(t); } }
  for (const [s, L] of by) { let G = null; try { G = await groundOf(s); } catch { /* a sheet of water */ } if (G) for (const t of L) if (G.kind(t.x, t.z) === WALK) at.push(t); }
  for (const t of at) if (t.kind === 0 && !WOODS.has(t.id) && t.id !== 'shrub') { const k = key(t.x, t.z); if (!near.has(k)) near.set(k, []); near.get(k).push(t); }
  let kinds = 0, raised = 0; for (const t of at) {
    if (t.kind !== 0 && WOODS.has(t.id) && t.H > 3.5 && t.H <= 16) { let best = null, d0 = 90; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const q of near.get(key(t.x + i * cell, t.z + j * cell)) ?? []) { const d = Math.hypot(q.x - t.x, q.z - t.z) * (/palm|phoenix|cordyline/.test(q.id) ? 3 : 1); if (d < d0) { d0 = d; best = q; } } t.id = best?.id ?? 'lophostemon'; kinds++; }
    if (t.H > 2.4 && t.H < 4.4 && !/shrub|juniper|cordyline|palm|phoenix/.test(t.id)) { t.H = 4.4 - (4.4 - t.H) * 0.3; t.R = Math.min(t.R, 0.36 * t.H); raised++; }
  } return { kinds, raised };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { unpack } = await import('../pack.mjs'), { written } = await import('./tint.mjs'), { regional } = await import('../../lib/hand.mjs'), f = path.join(ROOT, 'public/world/trees.bin'), [T] = await unpack(fs.readFileSync(f)), P = T.data.at.array, Z = T.data.size.array, K = T.data.kind.array, hand = new Set(), k4 = (x, z) => `${Math.round(x * 2)}|${Math.round(z * 2)}`;
  for (const r of await regional('trees')) for (const t of r.value.add ?? []) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) hand.add(k4(t.at[0] + i / 2, t.at[1] + j / 2));
  const list = []; for (let i = 0; i < T.n; i++) if (K[i * 4] !== 255) list.push({ i, x: P[i * 2], z: P[i * 2 + 1], id: T.species[K[i * 4]], H: Z[i * 2], R: Z[i * 2 + 1], kind: K[i * 4 + 1] & 3, own: hand.has(k4(P[i * 2], P[i * 2 + 1])) });
  const r = await streetKinds(list); for (const t of list) { K[t.i * 4] = T.species.indexOf(t.id); Z[t.i * 2] = t.H; Z[t.i * 2 + 1] = t.R; } console.log(`${r.kinds} conifers on sidewalks became street trees, ${r.raised} young trees raised, ${list.filter(t => t.own).length} planted by hand left alone`);
  if (process.argv.includes('--dry')) console.log('a trial, nothing written'); else { const u = written(T, T.data.tint.array); fs.writeFileSync(f + '.new', u); fs.renameSync(f + '.new', f); console.log((u.length / 1e6).toFixed(2), 'MB'); }
}
