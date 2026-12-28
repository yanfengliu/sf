// Field equipment shares the coordinates of the lines in yard.bin.
// Read the walking surface, including the regional ground on the far bend.
// node tools/bake/goals.mjs [file]  adds only the uprights to a play file.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { OUT } from '../build/geo.mjs';
import { unpack } from './pack.mjs';
import { hands } from '../lib/hand.mjs';
import { groundOf } from './ground/read.mjs';
import { pitches } from './yards/fields.mjs';
import { sheetAt } from '../../src/world/sheets.js';
import { CITY_SOUTH, PLACE } from '../../src/world/ground/facts.js';
import { Lay } from '../../src/world/ground/lay.js';

export async function uprights(folder = path.join(OUT, 'sheets')) {
  const hand = await hands(), goals = [], installed = new Set();
  for (const s of new Set(pitches.flatMap(p => p[1]))) {
    const [y] = await unpack(fs.readFileSync(path.join(folder, s, 'yard.bin')));
    const D = y.data, a = D.football?.array;
    if (!a) continue;
    const ground = await groundOf(s, hand.of(s));
    let south;
    if (D.bend) {
      const P = Float32Array.from(D.bend.array, (v, i) => i % 3 === 1 ? v / 20 : v);
      south = new Lay(P, D.bendI.array, new Uint8Array(D.bendI.array.length / 3).fill(PLACE.LOT), ground.box);
    }
    for (let i = 0; i < a.length; i += 7) {
      const X = a[i] / 1000, Z = a[i + 1] / 1000, half = a[i + 4] * 54.864 / 1e6;
      for (const d of [-1, 1]) {
        const dx = d * a[i + 2] / 1e6, dz = d * a[i + 3] / 1e6;
        const x = X + dx * half, z = Z + dz * half;
        // On I6 the schoolyard drops toward the lot just beyond the line.
        const reach = s === 'I6' ? 0.7 : 1.85;
        const u = x + dx * reach, v = z + dz * reach;
        if (sheetAt(u, v) !== s) continue;
        const g = v < CITY_SOUTH ? ground : south, base = g?.at(u, v);
        const field = z < CITY_SOUTH ? ground : south, y = field?.at(x, z);
        const key = [X, Z, d].join(',');
        assert.ok(!installed.has(key) && Number.isFinite(base) && Number.isFinite(y), key);
        assert.ok([PLACE.LOT, PLACE.GREEN].includes(g.kind(u, v)) && Math.abs(y - base) < 0.08, 'Check support at ' + key);
        installed.add(key);
        goals.push([x, y, z, Math.atan2(-dx, -dz), reach].map(n => +n.toFixed(5)));
      }
    }
  }
  if (goals.length) assert.equal(goals.length, 2 * pitches.length);
  return goals;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const from = path.join(OUT, 'play.json'), to = process.argv[2] || from;
  const data = JSON.parse(fs.readFileSync(from)), goals = await uprights(process.env.SF_PITCHES);
  assert.equal(goals.length, 2 * pitches.length);
  const bytes = JSON.stringify({ ...data, goals });
  if (process.env.SF_PITCHES && path.resolve(to) === path.resolve(from)) throw Error('Choose a private file for trial pitches');
  fs.writeFileSync(to, bytes);
  const result = JSON.parse(fs.readFileSync(to));
  assert.deepEqual(result, { ...data, goals });
  console.log(goals.length, 'goals, other equipment unchanged');
}
