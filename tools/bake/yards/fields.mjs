// Grid directions and playing surfaces from the mapped pitches, checked
// against the local NAIP survey. Three other American-football tags cover
// a roof, an open lawn and a practice area without these markings.
// Run after bay.mjs. This pass also runs as part of yards.mjs.
//   node tools/bake/yards/fields.mjs [--check | --out folder]
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { OUT } from '../../build/geo.mjs';
import { load } from '../../data/index.mjs';
import { again, pack, unpack } from '../pack.mjs';
import { frame } from './courts.mjs';
import { ground, GROUND } from '../../../src/world/shores.js';
import { CITY_SOUTH } from '../../../src/world/ground/facts.js';
import { SOFT, STONE } from '../../../src/world/ground/yards.js';

// A field straddles G10 and H10. Both use the very same local frame.
// End zones are plain colours. No badges, team lettering or logos.
export const pitches = [
  [68849262, ['G10', 'H10'], [110, 43, 46]],
  [25050341, ['I6'], null],
  [111573500, ['E9'], [48, 48, 55]],
  [1104732400, ['K10'], [34, 50, 60]],
  [194898458, ['H10'], null],
  [30588323, ['C8'], [36, 57, 99]],
  [195280602, ['F12'], [32, 65, 117]],
];
const sheets = [...new Set(pitches.flatMap(p => p[1]))];
const file = path.join(process.env.SF_BAY_TRIAL || OUT, 'bay.bin');
let rings;

// The south bend of the track lies on the regional mesh. Keep only the
// triangles under it, in the exact units used by Bay.at. No terrain is
// redrawn. These are extra clipping planes for the paint in lots.js.
async function bend(x, z) {
  const { pos, index } = ground((await unpack(fs.readFileSync(file)))[0]);
  const { S, O } = GROUND, x0 = (x - 75 - O) / S, x1 = (x + 85 - O) / S;
  const z0 = (CITY_SOUTH - O) / S, z1 = (z + 100 - O) / S;
  const points = [], tris = [], slot = new Map();
  function vertex(a) {
    if (!slot.has(a)) {
      slot.set(a, points.length / 3);
      points.push(pos[a] * S + O, pos[a + 1], pos[a + 2] * S + O);
    }
    return slot.get(a);
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = 4 * index[i], b = 4 * index[i + 1], c = 4 * index[i + 2];
    if (Math.max(pos[a + 2], pos[b + 2], pos[c + 2]) <= z0 ||
        Math.min(pos[a + 2], pos[b + 2], pos[c + 2]) >= z1 ||
        Math.max(pos[a], pos[b], pos[c]) <= x0 ||
        Math.min(pos[a], pos[b], pos[c]) >= x1) continue;
    tris.push(vertex(a), vertex(b), vertex(c));
  }
  assert.ok(tris.length && slot.size < 65536, 'Check regional ground under the track');
  return { bend: { array: Int16Array.from(points), size: 3 }, bendI: { array: Uint16Array.from(tris), size: 3 } };
}

// On an empty output tree the yard colours must be available before
// the bay can be built. Only this one yard needs the bay in return.
export function markings(S, original) {
  if (S === 'F12' && !fs.existsSync(file)) {
    console.log('F12 awaits the regional ground. Run yards/fields.mjs after bay.mjs.');
    return {};
  }
  return make(S, original);
}

async function make(S, original) {
  if (!sheets.includes(S)) return {};
  rings ??= new Map(load('nature').filter(q => q.kind === 'pitch' && q.what === 'american_football')
    .map(q => [Number(q.id.slice(1)), q.shape[0][0]]));
  let hard = original, extra = {};
  const add = rgb => {
    if (!rgb) return 0;
    const k = hard.length / 6 + 1;
    assert.ok(k < SOFT, 'Reserve a hard surface for the end zones on ' + S);
    hard = Uint8Array.from([...hard, STONE.names.indexOf('rubber'), ...rgb, 1, 0]);
    return k;
  };
  const fields = [];
  for (const [id, names, colour] of pitches) {
    if (!names.includes(S)) continue;
    const { x, z, dx, dz, l, w } = frame(rings.get(id));
    assert.ok(l >= 99 && l <= 112 && w >= 48 && w < 56, 'Verify changed field ' + id);
    const scale = Math.min(1, l / 109.728, w / 48.768);
    const track = id !== 25050341;
    fields.push(Math.round(x * 1000), Math.round(z * 1000), Math.round(dx * 1e6), Math.round(dz * 1e6),
      Math.round(scale * 1e6), add(colour), track ? 1 : 0);
    if (S === 'F12') extra = await bend(x, z);
  }
  // Synthetic turf under the marks. Two fields have no separate lawn
  // coat in the older yard survey. Give both sides of the split one dye.
  const turf = add([62, 82, 58]), chalk = add([192, 195, 182]);
  return { hard, football: Int32Array.from(fields), ink: Uint8Array.of(turf, chalk), ...extra };
}

const array = a => a.array ?? a;
async function refresh() {
  const args = process.argv.slice(2), check = args[0] === '--check', dest = args[0] === '--out' && args[1];
  if (args.length && !(dest && args.length === 2 || check && args.length === 1)) throw Error('Use --out folder or --check');
  for (const S of sheets) {
    const from = path.join(OUT, 'sheets', S, 'yard.bin'), bytes = fs.readFileSync(from);
    const list = await again(bytes), D = list.find(q => q.name === 'yard').data;
    const hard = D.hard.array, n = D.football ? 2 + D.football.array.filter((v, i) => i % 7 === 5 && v).length : 0;
    if (n) assert.equal(D.ink?.array[1], hard.length / 6);
    const extra = await make(S, hard.slice(0, hard.length - n * 6));
    if (check) {
      for (const [key, value] of Object.entries(extra)) assert.deepEqual(D[key]?.array, array(value), S + ' ' + key);
    } else {
      Object.assign(D, extra);
      const target = dest ? path.join(dest, S, 'yard.bin') : from;
      const out = pack(list), [test] = await unpack(out);
      for (const [key, value] of Object.entries(D)) assert.deepEqual(test.data[key].array, array(value), S + ' ' + key);
      if (target !== from) fs.mkdirSync(path.dirname(target), { recursive: true });
      if (!bytes.equals(out)) fs.writeFileSync(target, out);
      else if (target !== from) fs.writeFileSync(target, bytes);
    }
    console.log(S, extra.football.length / 7, 'fields,', (extra.bendI?.array.length ?? 0) / 3, 'regional triangles');
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await refresh();
