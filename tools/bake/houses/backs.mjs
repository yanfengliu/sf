// Rear decks and timber stairs must stand in the yard, even if there
// is an alley behind it. Measure the actual projection on the finished
// southern street triangles. Run after city, shops and sheet-ground.
import fs from 'node:fs';
import path from 'node:path';
import { OUT } from '../../build/geo.mjs';
import { again, pack, unpack } from '../pack.mjs';
import { factsOf } from '../ground/read.mjs';
import { LINE } from './south.mjs';
import { boxOf, sheetsNear } from '../../../src/world/sheets.js';
import { PLACE } from '../../../src/world/ground/facts.js';
import { grow } from '../../../src/world/ground/grow.js';
import { Lay } from '../../../src/world/ground/lay.js';
import { BACK_SHIFT, centre, recordOf, sampler, SECTIONS, SOUTH, unfold } from '../../../src/world/town/record.js';
import { levelsOf, roofOf } from '../../../src/world/buildings/levels.js';
import { BACK, deckRun, rearOf } from '../../../src/world/buildings/rears.js';
import { openings } from '../../../src/world/buildings/openings.js';
import { openShops } from '../../../src/world/buildings/shops.js';

const trial = process.env.HOMES, write = process.argv.includes('--write'), check = process.argv.includes('--check');
if (write && check) throw new Error('Choose --write or --check');
if (!trial && (process.env.SF_LAND || process.env.SF_SHEETS)) throw new Error('Use HOMES with trial land or sheets');
const homes = trial || path.join(OUT, 'homes'), sheets = process.env.SF_SHEETS || path.join(OUT, 'sheets');
const [land] = await unpack(fs.readFileSync(process.env.SF_LAND || path.join(OUT, 'land.bin')));
const ground = sampler({ ...land, a: land.data.city.array });
const shops = openShops(await unpack(fs.readFileSync(path.join(trial || OUT, 'shops.bin'))));
const files = [], bySheet = new Map(), backs = [], keep = (1 << BACK_SHIFT) - 1;
const counts = { measured: 0, shortened: 0, noStairs: 0, removed: 0, changed: 0 };
function prepare(r) {
  const roof = roofOf(r);
  return rearOf(r, levelsOf(r, undefined, roof), roof);
}

// The flight of a high deck runs along its edge and can pass the end.
// Keep its landing separate from the rectangle of the deck itself.
function register(r, back, target) {
  const { s0, s1, e, D, L, flip, k } = back;
  const p = r.ring[e], q = r.ring[(e + 1) % r.ring.length];
  const u = (q[0] - p[0]) / L, v = (q[1] - p[1]) / L;
  const c = Math.cos(r.a), s = Math.sin(r.a);
  const at = (t, d) => {
    const a = p[0] + u * t + v * d, b = p[1] + v * t - u * d;
    return [r.o[0] + a * c + b * s, r.o[1] - a * s + b * c, t, d];
  };
  const add = (a, b, d, h) => {
    const poly = [at(a, d), at(a, h), at(b, h), at(b, d)];
    const [x, z] = at((a + b) / 2, (d + h) / 2);
    for (const name of sheetsNear(x, z, Math.hypot(b - a, h - d) / 2)) {
      if (!bySheet.has(name)) bySheet.set(name, []);
      bySheet.get(name).push({ target, poly });
    }
  };
  add(s0, s1, 0, D);
  const run = k === BACK.DECK && deckRun(back);
  if (run) add(flip ? s1 - 0.95 - run : s0, flip ? s1 : s0 + 0.95 + run, D, D + 0.92);
}

let city = 0;
for (const k of [...Array(SECTIONS).keys(), ...SOUTH]) {
  const file = path.join(homes, k + '.bin'), south = k >= SECTIONS;
  const [main, towers] = await unpack(fs.readFileSync(file));
  const T = unfold(main, towers), survey = main.data.k.array, next = survey.slice();
  if (south) T.from += city;
  else city += T.n;
  for (let i = 0; i < T.n; i++) {
    if (!south && centre(T, i)[1] < LINE) continue;
    const id = T.from + i;
    // Start each survey from the full-size deck, including repeat bakes.
    if (!check) for (let j = T.start[i]; j < T.start[i + 1]; j++) {
      T.k[j * 2] &= keep;
      next[j] &= keep;
    }
    const r = recordOf(T, id, ground), shop = (south ? shops.south : shops.city).get(id);
    if (shop) r.shops = shop;
    const back = prepare(r);
    if (!back?.k || back.k === BACK.ESCAPE) continue;
    const target = { id, r, back, next, slot: T.start[i] + back.e, space: Infinity };
    register(r, back, target);
    backs.push(target);
  }
  files.push({ file, survey, next });
}
counts.measured = backs.length;
if (!backs.length) throw new Error('No rear structures to check');
for (const [name, rects] of bySheet) {
  const box = boxOf(name), { P, I, K } = grow(await factsOf(name, sheets), box).lay;
  const lay = new Lay(P, I, K, box);
  for (const { target, poly } of rects) {
    lay.over(poly, k => k === PLACE.ROAD || k === PLACE.WALK, piece => {
      for (const p of piece) target.space = Math.min(target.space, p[4]);
    });
  }
}

const entries = r => JSON.stringify(openings(r).filter(o => o.kind === 'door' || o.kind === 'garage'));
for (const { id, r, back, next, slot, space } of backs) {
  if (!Number.isFinite(space)) continue;
  if (check) throw new Error('Rear structure in road or sidewalk at house ' + id);
  // Leave space for the edge of the roof, trim and rounding. The lowest
  // nonzero code also excludes decks too small to keep a railing.
  const limit = Math.max(1, Math.min(7, Math.floor((space - 0.15) * 2)));
  const before = entries(r);
  r.e[back.e].backLimit = limit / 2;
  const after = prepare(r);
  if (before !== entries(r)) throw new Error('Changed an entrance at house ' + id);
  if (!after?.k) counts.removed++;
  else if (after.D < back.D) counts.shortened++;
  else if (back.k === BACK.DECK && deckRun(back) && !deckRun(after)) counts.noStairs++;
  else throw new Error('Rear still in street at house ' + id);
  next[slot] |= limit << BACK_SHIFT;
}

const changed = [];
for (const { file, survey, next } of files) {
  if (next.every((v, i) => v === survey[i])) continue;
  const items = await again(fs.readFileSync(file));
  items[0].data.k.array.set(next);
  const bytes = pack(items);
  const [result] = await unpack(bytes);
  if (!next.every((v, i) => result.data.k.array[i] === v)) throw new Error('Wall flags lost in ' + file);
  changed.push({ file, bytes });
}
counts.changed = changed.length;
if (write) for (const { file, bytes } of changed) fs.writeFileSync(file, bytes);
console.log({ ...counts, write, check });
