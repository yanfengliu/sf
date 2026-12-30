// node tools/bake/interiors/check-access.mjs
// Trace the door and stair graph first, before checking the moving
// panels and actual furniture in check-doorways and check-apartments.
import assert from 'node:assert/strict';
import { records, facts, homeSample } from './pool.mjs';
import { openings } from '../../../src/world/buildings/openings.js';
import { planOf } from '../../../src/world/interiors/plan.js';
import { nameRooms } from '../../../src/world/interiors/rooms.js';
import { factsOf } from '../../../src/world/interiors/facts.js';

// A large roof on a parcel does not make its narrow enclosed part
// another apartment. Retain a separate cottage or a recorded home.
{
  const r = { seed: 10, h: 5, area: 50, use: 'COMR', un: 1 };
  const shell = width => ({ fronts: [], levels: [{ loops: [[[0, 0], [width, 0], [width, 5000], [0, 5000]]] }] });
  const side = { main: false };
  assert.equal(factsOf(r, side, shell(1600)).kind, 'shed');
  assert.equal(factsOf(r, side, shell(5200)).kind, 'homes');
  assert.equal(factsOf(r, { ...side, units: 1 }, shell(1600)).kind, 'homes');
  assert.equal(factsOf(r, { ...side, homes: [[0, 1, 1, 18]] }, shell(1600)).kind, 'homes');
  assert.equal(factsOf(r, { main: true }, shell(1600)).kind, 'homes');
}

const stock = records(), known = facts();
const sample = homeSample(stock);
const privateRoom = z => /^(bed|guest|bath|wc|closet|laundry|store|pantry|utility)$/.test(z.name);
const garage = z => z?.use === 'garage' || z?.name === 'garage';
const active = z => !/^(void|lift|well|loft|stair)$/.test(z.use);
const shared = z => (z.home < 0 || z.public) && (z.unit === undefined || /^(lobby|corridor|hall)$/.test(z.use));
const living = z => /^(studio|living)$/.test(z.name);
const secondary = [];
let buildings = 0, homes = 0, viaGarage = 0, singles = 0;
for (const i of sample) {
  global.gc?.();
  const r = stock[i], ops = openings(r);
  const input = r.o2?.groveApron || ops.bayReturn ? { ...r, survey: true } : r;
  const P = nameRooms(planOf(input, ops, known[i]));
  const units = P.homes.filter(h => h.kind === 'home');
  // A one-home building still needs all four functions when a
  // garage or an entrance stair takes part of its only floor.
  if (units.length === 1) {
    const rooms = P.zones.filter(z => z.home === units[0].id && active(z) && !garage(z));
    assert(rooms.some(living) && rooms.some(z => z.cook || z.name === 'kitchen') &&
      rooms.some(z => z.name === 'bath') && rooms.some(z => /^(studio|bed)$/.test(z.name)), i + ' incomplete plan');
    singles++;
  }
  if (!units.length || P.homes.length < 2) continue;
  buildings++;
  const rooms = P.zones.filter(active), edges = new Map(rooms.map(z => [z, []]));
  const outside = [];
  for (const d of [...P.doors, ...P.stairs]) {
    const a = P.zones[d.a], b = P.zones[d.b];
    if (!edges.has(a) || b && !edges.has(b)) continue;
    if (!b) {
      if (!d.garden) outside.push(a);
    } else {
      if (d.kind && d.kind !== 'garage' && !garage(a) && !garage(b) &&
          !shared(a) && !shared(b) && P.homes[a.home]?.kind === 'home' && P.homes[b.home]?.kind === 'home')
        assert.equal(a.home, b.home, i + ' door between apartments ' + d.id);
      edges.get(b).push([a, d]);
    }
    edges.get(a).push([b, d]);
  }
  const flood = (seeds, allowed) => {
    const seen = new Set(seeds.filter(allowed));
    for (const z of seen) for (const [q] of edges.get(z)) if (q && allowed(q)) seen.add(q);
    return seen;
  };
  const publicWalk = flood(outside, z => shared(z) && !garage(z));
  const parking = flood(outside, shared);
  for (const unit of units) {
    homes++;
    const tag = i + '/' + unit.id, own = z => !z.public && z.home === unit.id;
    const entries = rooms.filter(own).flatMap(z => edges.get(z).flatMap(([next, d]) => {
      if (next && !shared(next) || d.garden) return [];
      const car = garage(z) || garage(next) || next && !publicWalk.has(next);
      if (d.kind && d.kind !== 'garage' && !garage(z) && !garage(next) && privateRoom(z)) {
        assert(d.extra, tag + ' main entrance opens into ' + z.name);
        secondary.push(tag + ' door ' + d.id + ' into ' + z.name);
      }
      return next && !parking.has(next) ? [] : [{ z, d, car }];
    }));
    assert(entries.length, tag + ' no way in from street');
    const walk = entries.filter(e => !e.car);
    if (!walk.length) viaGarage++;
    const available = walk.length ? walk : entries;
    const main = available.filter(e => !e.d.extra && (!e.d.kind || /^(street|front)$/.test(e.d.kind)));
    assert((main.length ? main : available).some(({ z }) => {
      const inside = [...flood([z], own)];
      const dry = [...flood([z], q => own(q) && !privateRoom(q))];
      return dry.some(living) && inside.some(q => q.cook || q.name === 'kitchen') && inside.some(q => q.name === 'bath');
    }), tag + ' incomplete home or private room in the way');
  }
}
assert(singles > 80 && buildings > 100 && homes > 900);
assert.equal(viaGarage, 0, 'apartment reached only via parking');
assert.deepEqual(secondary, [], 'secondary entrances into private rooms');
console.log({ sites: sample.size, singles, buildings, homes, viaGarage, secondary: secondary.length });
