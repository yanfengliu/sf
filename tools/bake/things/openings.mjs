import fs from 'node:fs';
import path from 'node:path';
import { sheetAt } from '../../../src/world/sheets.js';

// Each sheet reads a margin of its neighbours, so the same opening can
// arrive twice. Identify the front in the same 1/32 m grid as things.bin.
// Prefer the owning sheet, but retain an opening reported only next door.
export function openings(dir) {
  const found = new Map();
  if (!fs.existsSync(dir)) return [];
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.json')) continue;
    for (const row of JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))) {
      const { x, z, out: [dx, dz] } = row;
      const u = Math.round((x + dx * .15) * 32), v = Math.round((z + dz * .15) * 32);
      const key = u + '/' + v;
      const before = found.get(key);
      if (before && dx * before.out[0] + dz * before.out[1] < .999) {
        throw Error('Check directions of garage doors at ' + key);
      }
      if (!before || file === sheetAt(x, z) + '.json') found.set(key, row);
    }
  }
  return [...found.values()];
}
