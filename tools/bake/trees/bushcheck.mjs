// Check the centres that reach the page, after rounding and packing. A yard map
// alone misses both roads through brush and changes at the edges of sheets.
// node tools/heavy.mjs bake --gb 4 --as lead -- node tools/bake/trees/bushcheck.mjs [bushes.bin] [H11 K12 ...]
// With --trim new.bin write a separate copy with just the offending bushes left out.
// This preserves every other planting when the streets change after the yards were baked.
import fs from 'node:fs';
import { sheetAt } from '../../../src/world/sheets.js';
import { PLACE } from '../../../src/world/ground/facts.js';
import { hands } from '../../lib/hand.mjs';
import { groundOf } from '../ground/read.mjs';
import { again, pack } from '../pack.mjs';
import { bushConflict } from './bushes.mjs';

const args = process.argv.slice(2), file = args[0]?.endsWith('.bin') ? args.shift() : 'public/world/bushes.bin';
const trim = args[0] === '--trim' ? args.splice(0, 2)[1] : null;
if (trim !== null && (!trim?.endsWith('.bin') || args.length || fs.existsSync(trim))) throw new Error('--trim needs a new .bin file and all sheets');
const items = await again(fs.readFileSync(file)), [b] = items, at = b.data.at.array, size = b.data.size.array, bySheet = new Map();
if (items.length !== 1 || !b.n || at.length !== 2 * b.n || size.length !== at.length || b.species[0] !== 'brush') throw new Error('Expected the packed bushes');
for (let i = 0; i < at.length; i += 2) {
  const sheet = sheetAt(at[i], at[i + 1]);
  if (!sheet) throw new Error('Bush outside the city at ' + at[i] + ', ' + at[i + 1]);
  if (!bySheet.has(sheet)) bySheet.set(sheet, []);
  bySheet.get(sheet).push(i);
}
const hand = await hands(), sheets = args.length ? [...new Set(args)] : [...bySheet.keys()];
const names = new Map(Object.entries(PLACE).map(([name, id]) => [id, name])), counts = {};
const omit = new Uint8Array(b.n), conflicts = {};
let checked = 0, bad = 0;
for (const sheet of sheets) {
  const ground = await groundOf(sheet, hand.of(sheet));
  for (const i of bySheet.get(sheet) ?? []) {
    const x = at[i], z = at[i + 1], kind = ground.kind(x, z), name = names.get(kind) ?? 'NO GROUND';
    counts[name] = (counts[name] ?? 0) + 1;
    checked++;
    const why = bushConflict(ground, x, z, size[i + 1], kind);
    if (!why) continue;
    const reason = why === 'centre' ? name : why;
    conflicts[reason] = (conflicts[reason] ?? 0) + 1;
    omit[i / 2] = 1;
    if (++bad <= 10) console.log(sheet, x, z, reason);
  }
}
console.log(checked, 'bushes on', sheets.length, 'sheets', counts);
if (bad) console.log('conflicts', conflicts);
if (!args.length && checked !== b.n) throw new Error('Missed some bushes');
if (trim) {
  for (const [key, col] of Object.entries(b.data)) {
    if (!col.array.length) continue;
    if (col.array.length !== b.n * col.size) throw new Error('Unexpected bush column ' + key);
    col.array = col.array.filter((_, i) => !omit[Math.floor(i / col.size)]);
  }
  b.n -= bad;
  fs.writeFileSync(trim, pack(items), { flag: 'wx' });
  console.log(bad, 'omitted,', b.n, 'kept');
} else if (bad) throw new Error(bad + ' bushes on or over pavement or without ground');
