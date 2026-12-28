// Compare complete trials made with the same survey and land, before and
// after seat.mjs. Include shops and the actual generated openings.
// node tools/bake/houses/check-fronts.mjs <first HOMES> <second HOMES>
import fs from 'node:fs';
import path from 'node:path';
import { WORK } from '../../data/lib.mjs';
import { OUT } from '../../build/geo.mjs';
import { unpack } from '../pack.mjs';
import { centre, recordOf, sampler, SECTIONS, SOUTH, unfold } from '../../../src/world/town/record.js';
import { openings } from '../../../src/world/buildings/openings.js';
import { openShops } from '../../../src/world/buildings/shops.js';
import { LINE, lentTo } from './south.mjs';

const folders = process.argv.slice(2);
if (folders.length !== 2 || path.resolve(folders[0]) === path.resolve(folders[1])) {
  throw new Error('Give two different trial HOMES folders, before and after fitting the streets');
}
const read = file => unpack(fs.readFileSync(file));
const [land] = await read(process.env.SF_LAND || path.join(OUT, 'land.bin'));
const ground = sampler({ ...land, a: land.data.city.array });
const shops = await Promise.all(folders.map(async dir => openShops(await read(path.join(dir, 'shops.bin')))));
const roofs = JSON.parse(fs.readFileSync(path.join(WORK, 'houses/roofs.south.json')));
const count = { houses: 0, doors: 0, garages: 0, changedHeight: 0, borrowed: 0, measured: 0 };
const faults = [];
const same = (a, b) => a.length === b.length && a.every((v, j) => Math.abs(v - b[j]) < 0.001);
function entrances(r) {
  return openings(r).filter(o => o.kind === 'garage' || o.kind === 'door' && !o.over)
    .map(o => ({ kind: o.kind, line: [...o.a, ...o.b, ...o.n, o.w], y: r.y + (o.floor ?? o.y0) }));
}

let city = 0;
for (const k of [...Array(SECTIONS).keys(), ...SOUTH]) {
  const south = k >= SECTIONS;
  const tables = await Promise.all(folders.map(async dir => {
    const T = unfold(...await read(path.join(dir, k + '.bin')));
    if (south) T.from += city;
    return T;
  }));
  const [A, B] = tables;
  if (!south) city += A.n;
  if (A.n !== B.n || A.from !== B.from || !same(A.o, B.o)) throw new Error('House numbers changed in section ' + k);
  for (let i = 0; i < A.n; i++) {
    const [x, z] = centre(A, i);
    if (!south && z < LINE) continue;
    count.houses++;
    const id = A.from + i, error = why => faults.push({ id, why });
    const [a, b] = tables.map((T, j) => {
      const r = recordOf(T, id, ground), own = (south ? shops[j].south : shops[j].city).get(id);
      if (own) r.shops = own;
      return r;
    });
    if (a.a !== b.a || a.type !== b.type || a.fl !== b.fl || a.yard !== b.yard) error('plan');
    if (!same(A.gar.subarray(i * 6, i * 6 + 6), B.gar.subarray(i * 6, i * 6 + 6))) error('garage survey');
    if (A.rs[i + 1] !== A.rs[i] && B.rs[i + 1] === B.rs[i]) error('missing roof');
    const S = south && roofs[A.o[i * 2] + ',' + A.o[i * 2 + 1]];
    if (S && lentTo(S, x, z)) {
      count.borrowed++;
      if (Math.abs(a.h - b.h) > 0.041) error('borrowed roof height');
    } else if (A.rs[i + 1] !== A.rs[i]) {
      count.measured++;
      if (Math.abs((a.y + a.h) - (b.y + b.h)) > 0.041) error('measured roof altitude');
    }
    const first = entrances(a), second = entrances(b);
    for (const o of second) count[o.kind === 'garage' ? 'garages' : 'doors']++;
    if (first.length !== second.length || first.some((p, j) => p.kind !== second[j].kind || !same(p.line, second[j].line))) error('entrance moved');
    else if (first.some((p, j) => Math.abs(p.y - second[j].y) > 0.05)) count.changedHeight++;
  }
}
console.log(count, 'differences', faults.length);
if (!count.houses || !count.doors || !count.garages) throw new Error('Missing southern entrances');
if (faults.length) {
  console.error(faults.slice(0, 12));
  process.exitCode = 1;
}
