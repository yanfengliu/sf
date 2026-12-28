// Compare a prospective parking move with the places served by that space.
//   node tools/bake/life/parking-stays.mjs --dir <life> --sheets N2,O2,N3,O3 --out <fresh.json>
// Use days from the same fit as the old parking. The result is a local working
// file with one row per occupied coordinate, no personal details or IDs.
// Hours run from 04:00 to 28:00 local. Destinations are half-metre positions
// of the place in the diary. A missing or ambiguous match is null.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { unpack } from '../pack.mjs';
import { Cards } from '../../../src/world/life/cards.js';
import { boxOf } from '../../../src/world/sheets.js';
import { MEANS } from '../../../src/life/short.js';
import { args, memory } from '../../life/open.mjs';

const dir = path.resolve(args.dir), out = path.resolve(args.out);
const sheets = new Set(args.sheets.split(',').map(s => s.trim()));
const about = JSON.parse(fs.readFileSync(path.join(dir, 'about.json')));
assert.ok(Number.isInteger(about.people) && Object.keys(about.days).length, 'Missing population or day data');
assert.ok(out.endsWith('.json') && !fs.existsSync(out), 'Supply a fresh JSON file');
const read = async rel => {
  const file = path.join(dir, rel);
  return fs.existsSync(file) ? unpack(fs.readFileSync(file)) : null;
};
const destinations = new Map(), kinds = ['home', 'work', 'visit'];
const xy = q => q && Number.isFinite(q.x + q.z) ? [q.x, q.z] : null;
const round = x => Math.round(x * 1e4) / 1e4;

// A visit starts where the driver left the car. The same person can walk
// on to another place before driving away. Use the arrival in that case.
// Parking uses ten-minute bins. A diary may round to five minutes. Accept only a unique arrival, using departure to break ties.
function visit(events, start, end) {
  const trips = events.filter(e => e.way && !e.note && (e.means & MEANS.car));
  const points = (field, time, low, high) => {
    const unique = new Map();
    for (const trip of trips) {
      const point = xy(trip[field]);
      if (point && trip[time] >= low && trip[time] <= high) unique.set(point.join('/'), point);
    }
    return unique;
  };
  const inwards = points('to', 'end', start - 300, start + 900);
  const outwards = points('from', 't', end - 900, end + 300);
  if (inwards.size === 1) return inwards.values().next().value;
  const both = [...inwards].filter(([key]) => outwards.has(key));
  if (both.length === 1) return both[0][1];
  return null;
}

// Load coordinates and numeric schedules first. Sorting by card shard keeps
// the days reader within a small working set even for heavily used sheets.
for (const [date, meta] of Object.entries(about.days)) {
  const day = Number(date), cards = new Cards(read), work = [];
  cards.people = about.people;
  for (const sheet of sheets) {
    assert.ok(meta.sheets.includes(sheet), 'Missing map sheet ' + sheet);
    const rows = await read('parked/' + day + '/' + sheet + '.bin');
    if (!rows) continue;
    assert.ok(rows[0].day === day && rows[0].sheet === sheet);
    const { px, pz, pn, po, pa, pb, pk } = Object.fromEntries(Object.entries(rows[0].data).map(([k, v]) => [k, v.array]));
    const [X, Z] = boxOf(sheet);
    let j = 0;
    for (let i = 0; i < pn.length; i++) {
      const x = round(X + px[i] / 10), z = round(Z + pz[i] / 10), key = x + '/' + z;
      const row = destinations.get(key) ?? { x, z, stays: [] };
      let last = 0;
      for (let k = 0; k < pn[i]; k++, j++) {
        assert.ok(pk[j] < kinds.length && po[j] < meta.told && pa[j] >= last && pb[j] > pa[j] && pb[j] <= 144);
        work.push({ row, id: po[j], start: pa[j] * 600, end: pb[j] * 600, kind: kinds[pk[j]] });
        last = pb[j];
      }
      destinations.set(key, row);
    }
    assert.equal(j, po.length);
  }
  let prior = -1, person, diary, missing = 0;
  for (const { row, id, start, end, kind } of work.sort((a, b) => a.id - b.id)) {
    if (prior !== id) {
      prior = id;
      person = await cards.card(id, day);
      diary = null;
    }
    let to = kind === 'home' && !person?.visitor ? xy(person?.home) : kind === 'work' ? xy(person?.work) : null;
    if (!to) {
      diary ??= await cards.day(id, day, person) ?? [];
      to = visit(diary, start, end);
    }
    if (!to) missing++;
    row.stays.push({ day, kind, hours: [round(4 + start / 3600), round(4 + end / 3600)], to });
  }
  console.log(day, work.length, 'stays including', missing, 'unknown destinations');
}

const rows = [...destinations.values()].sort((a, b) => a.x - b.x || a.z - b.z);
for (const row of rows) row.stays.sort((a, b) => a.day - b.day || a.hours[0] - b.hours[0]);
fs.writeFileSync(out, JSON.stringify(rows), { flag: 'wx' });
console.log(rows.length, 'occupied coordinates,', memory());
