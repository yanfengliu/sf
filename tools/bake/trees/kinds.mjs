// Makes a kind of tree known that only regions plant by hand (regions/*/trees.js, src/world/regions.js): its name goes to the end of the list in public/world/trees.bin. No tree changes: everything after the head of the file stays as it is, byte for byte.
//   node tools/bake/trees/kinds.mjs oldpollard      The kind must be in src/world/assets/trees/species.js and in the list SP of tools/bake/trees.mjs, so that the next whole bake knows it too
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url'; import { OUT } from '../../build/geo.mjs'; import { unpack } from '../pack.mjs';

// The same file with one more name in the list of kinds.
export function named(file, id) {
  const h = file.readUInt32LE(4), z = file.readUInt32LE(8), head = JSON.parse(zlib.inflateRawSync(file.subarray(12, 12 + h))), T = head.items.find(t => t.name === 'trees'); if (T.species.includes(id)) return file; T.species.push(id);
  const was = (12 + h + z + 3) & ~3, H = zlib.deflateRawSync(Buffer.from(JSON.stringify(head)), { level: 9, memLevel: 9 }), now = (12 + H.length + z + 3) & ~3, out = Buffer.alloc(now + file.length - was); file.copy(out, 0, 0, 12); out.writeUInt32LE(H.length, 4); H.copy(out, 12); file.copy(out, 12 + H.length, 12 + h, 12 + h + z); file.copy(out, now, was); return out;
}
// How many trees differ between two files, and whether every other number is the same.
export async function differ(a, b) {
  const [A, B] = (await Promise.all([a, b].map(unpack))).map(l => l.find(t => t.name === 'trees')), at = new Set(); let rest = 0;
  for (const k of new Set([...Object.keys(A.data), ...Object.keys(B.data)])) { const p = A.data[k]?.array, q = B.data[k]?.array, s = A.data[k]?.size ?? 1; if (p?.length !== q?.length) { rest++; continue; } for (let i = 0; i < p.length; i++) if (p[i] !== q[i]) { if (p.length === A.n * s) at.add(Math.floor(i / s)); else rest++; } }
  return { before: A.n, after: B.n, trees: at.size, rest };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const id = process.argv[2], f = path.join(OUT, 'trees.bin'), { SPECIES } = await import('../../../src/world/assets/trees/species.js'); if (!SPECIES[id]) { console.error(`no such kind in species.js: ${id}`); process.exit(2); }
  const old = fs.readFileSync(f), bin = named(old, id); if (bin === old) { console.log(`${id} is in the list already`); process.exit(); } const d = await differ(old, bin); if (d.trees || d.rest || d.before !== d.after) throw new Error('something else has changed: ' + JSON.stringify(d));
  fs.writeFileSync(f + '.new', bin); fs.renameSync(f + '.new', f); console.log(`${id} added; ${d.before} trees before and after, ${d.trees} differ`);
}
