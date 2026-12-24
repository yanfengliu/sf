// Grows every tree of src/world/assets/trees/species.js once and stores the result, because growing takes a visitor's computer many seconds.  node tools/bake/grown.mjs
// Run it again after any change to species.js, grow.js or util.js in that folder; `made` tells the two apart (tools/live.mjs checks it before publishing).
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { pack, inOrder } from './pack.mjs'; import { SPECIES, grow } from '../../src/world/assets/trees/species.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIR = path.join(ROOT, 'src/world/assets/trees');
export const made = (read = f => fs.readFileSync(path.join(DIR, f), 'utf8')) => { const h = createHash('sha1'); for (const f of ['species.js', 'grow.js', 'util.js']) h.update(read(f).replace(/\r/g, '')); return h.digest('hex').slice(0, 12); }; // read: another state of the same files, such as the last commit
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const items = []; for (const id in SPECIES) SPECIES[id].ind.forEach((_, k) => {
    const { data, bark, H, R, low, counts, tufts, trunk } = grow(id, k); items.push({ id, k, H, R, low, counts, tufts, trunk, data: { shoots: { array: data, size: 8 } } });
    for (const b of bark) { const q = inOrder(b.idx, { position: [b.pos, 3], normal: [b.nor, 4], aUv: [b.uv, 2], aData: [b.dat, 4] }); items.push({ data: { position: { array: q.position, size: 3, step: 0.0005 }, normal: { array: q.normal, size: 4, norm: true }, aUv: { array: q.aUv, size: 2, step: 1 / 1024 }, aData: { array: q.aData, size: 4, norm: true }, index: { array: q.index } } }); } }); // half a millimetre is finer than anyone can see
  items[0].made = made(); const b = pack(items, { report: true }); fs.writeFileSync(path.join(ROOT, 'public/world/grown.bin'), b); console.log(`grown.bin ${(b.length / 1e6).toFixed(2)} MB, ${items.filter(i => i.id).length} trees`);
}
