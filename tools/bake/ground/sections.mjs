// The page loads the southern houses after the twelve city files. Their
// numbering starts over at zero. Match town/worker.js when reading them
// together, including when the street bake is trying a new set of fronts.
import fs from 'node:fs';
import path from 'node:path';
import { OUT } from '../../build/geo.mjs';
import { unpack } from '../pack.mjs';
import { SECTIONS, SOUTH, unfold } from '../../../src/world/town/record.js';

export async function* houseSections(dir = process.env.SF_HOMES || path.join(OUT, 'homes')) {
  let city = 0;
  const files = Array.from({ length: SECTIONS }, (_, i) => i);
  if (SOUTH.some(k => fs.existsSync(path.join(dir, k + '.bin')))) files.push(...SOUTH);
  for (const k of files) {
    const south = SOUTH.includes(k), file = path.join(dir, k + '.bin');
    const [item] = await unpack(fs.readFileSync(file));
    if (south) item.from += city;
    else city += item.n;
    yield { table: unfold(item), south, section: k };
  }
}
