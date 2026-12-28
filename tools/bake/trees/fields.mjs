// NAIP shows goal frames, backstops or bare turf at these crown detections.
// Several other mapped pitches include a real stand of trees. Apply the
// clearance only to the inspected fields and the inside of their lines.
// node tools/bake/trees/fields.mjs [trees.bin] [--trim new.bin]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { load } from '../../data/index.mjs';
import { segDist } from '../../build/geo.mjs';
import { sheetAt } from '../../../src/world/sheets.js';
import { again, pack, unpack } from '../pack.mjs';
import { inPoly } from '../lib.mjs';
import { GONE, SRC, TREES } from './stand.mjs';

// OpenStreetMap ways in the local nature layer. Distances are inward from
// the mapped perimeter. Preserve real crowns overhanging the playing area.
const fields = new Map([
  // Tennis
  [1091045526, 1], [1561500788, 1], [1091045528, 1], [1091045527, 1],
  [1091045525, 1], [1561500787, 1], [1091045529, 1], [66642589, 1],
  // Basketball
  [1162930417, 1], [1131550451, 1], [545436372, 1],
  // Goals, diamonds and the playing fields inside the track
  [1092676135, 1], [931571174, 1], [1092676134, 1], [32775112, 4],
  [30675231, 1], [460395509, 1], [543580003, 5], [372229968, 1],
  [195280602, 1], [195280604, 6], [1163965361, 7], [1122289454, 7],
]);

export function playingFields() {
  const map = new Map(), key = (i, j) => i * 4096 + j;
  for (const q of load('nature')) {
    if (q.kind !== 'pitch' || !q.id.startsWith('w')) continue;
    const distance = fields.get(Number(q.id.slice(1)));
    if (!distance || !q.shape) continue;
    for (const [r, ...holes] of q.shape) {
      const xs = r.map(p => Math.floor(p[0] / 48)), zs = r.map(p => Math.floor(p[1] / 48));
      for (let i = Math.min(...xs); i <= Math.max(...xs); i++) for (let j = Math.min(...zs); j <= Math.max(...zs); j++) {
        const k = key(i, j);
        if (!map.has(k)) map.set(k, []);
        map.get(k).push({ r, holes, distance, id: q.id });
      }
    }
  }
  return (x, z, src) => {
    if (src === SRC.MEASURED) return;
    const near = map.get(key(Math.floor(x / 48), Math.floor(z / 48)));
    if (!near) return;
    for (const { r, holes, distance, id } of near) {
      // Only two inventory records were visibly in the middle of open turf.
      if (src === SRC.STREET && !((id === 'w1163965361' && Math.hypot(x + 1359.625, z - 2067.125) < 0.45)
          || (id === 'w1122289454' && Math.hypot(x + 6910.625, z - 7154.9375) < 0.45))) continue;
      if (inPoly(r, x, z) && !holes.some(h => inPoly(h, x, z)) &&
          [r, ...holes].every(p => p.every((a, i) => segDist(x, z, a, p[(i + 1) % p.length]) > distance))) return id;
    }
  };
}

// Keep tree numbers, tints and the pruning planes of every remaining tree.
// As in clear.mjs, a retired position shares its predecessor's coordinates
// so an earlier reader of the footways cannot leave a phantom obstacle.
async function inspect() {
  const args = process.argv.slice(2), file = args[0]?.endsWith('.bin') ? args.shift() : TREES;
  const trim = args[0] === '--trim' ? args.splice(0, 2)[1] : null;
  if (args.length || trim !== null && (!trim?.endsWith('.bin') || fs.existsSync(trim))) throw Error('Choose a new output file');
  const set = await again(fs.readFileSync(file)), T = set.find(t => t.name === 'trees');
  const D = T.data, K = D.kind.array, P = D.at.array, field = playingFields();
  const hit = new Map(), areas = new Set(), sheets = new Set();
  for (let i = 0; i < T.n; i++) {
    if (K[4 * i] === GONE) continue;
    const x = P[2 * i], z = P[2 * i + 1], id = field(x, z, K[4 * i + 1] & 3);
    if (!id) continue;
    hit.set(i, id); areas.add(id); sheets.add(sheetAt(x, z));
  }
  console.log(hit.size, 'trees on', areas.size, 'playing fields', [...sheets].sort().join(' '));
  if (!trim) return assert.equal(hit.size, 0, 'Trees on open playing surfaces');
  for (const i of hit.keys()) {
    K[4 * i] = GONE;
    K[4 * i + 2] = 0;
  }
  for (let i = 0, j = -1, retire = false; i < T.n; i++) {
    if (K[4 * i] !== GONE) { j = i; retire = false; continue; }
    if (hit.has(i)) retire = true;
    if (j < 0 || !retire) continue;
    for (const a of [P, D.size.array]) {
      a[2 * i] = a[2 * j];
      a[2 * i + 1] = a[2 * j + 1];
    }
  }
  if (D.cuts) {
    const counts = D.cuts.array, planes = D.cut.array;
    let from = 0, to = 0;
    for (let i = 0; i < counts.length; i++) {
      const end = from + counts[i] * 3;
      if (hit.has(i)) counts[i] = 0;
      else { planes.copyWithin(to, from, end); to += end - from; }
      from = end;
    }
    assert.equal(from, planes.length);
    D.cut.array = planes.slice(0, to);
  }
  const bytes = pack(set), check = (await unpack(bytes)).find(t => t.name === 'trees');
  assert.equal(check.n, T.n);
  for (const [name, col] of Object.entries(D)) assert.deepEqual(check.data[name].array, col.array, name);
  fs.writeFileSync(trim, bytes, { flag: 'wx' });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await inspect();
