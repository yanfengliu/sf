// node tools/bake/interiors/check-apartments.mjs
// The recorded room counts here describe three much larger homes.
// A new division of the same building needs its own room counts.
import assert from 'node:assert/strict';
import { records, facts } from './pool.mjs';
import { openings } from '../../../src/world/buildings/openings.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { Ways, ways } from '../../../src/world/interiors/ways.js';
import { spotOf } from '../../../src/world/interiors/sights.js';
import { place, rooms } from '../../../src/world/interiors/cell.js';

const all = records(), i = all.findIndex(r => Math.hypot(r.o[0] - 10.28, r.o[1] + 79.12) < .09);
assert(i >= 0);
const L = layout(all[i], openings(all[i]), facts()[i]);
const { doors } = new Ways(ways(L)), list = rooms(L);
const byId = new Map(list.map(r => [r.id, r]));
const homes = L.P.homes.filter(h => h.kind === 'home');
assert.equal(L.P.F.said, 3);
assert.equal(homes.length, 8);
const levels = new Map();
for (const h of homes) {
  const own = list.filter(r => r.home === h.id);
  assert(own.length && own.every(r => r.residential && !r.shared));
  const ids = new Set(own.map(r => r.id));
  const fronts = doors.filter(d => ids.has(d.a) && d.kind === 'front' && byId.get(d.b)?.name === 'lobby');
  assert.equal(fronts.length, 1);
  const entry = fronts[0];
  assert(byId.get(entry.b).shared);
  const level = byId.get(entry.a).k;
  levels.set(level, (levels.get(level) ?? 0) + 1);
  for (const d of doors) if (ids.has(d.a) !== ids.has(d.b)) {
    assert(!byId.get(ids.has(d.a) ? d.b : d.a)?.residential, 'door into another home');
  }

  // Stay inside the home. Do not route through a bathroom, a bedroom
  // or a closet to reach an essential room.
  const seen = new Set([entry.a]);
  for (const id of seen) {
    if (/^(bath|wc|bed|guest|store|closet|laundry)$/.test(byId.get(id).name)) continue;
    for (const { a, b } of doors) {
      if (a === id && ids.has(b)) seen.add(b);
      if (b === id && ids.has(a)) seen.add(a);
    }
  }
  const count = name => own.filter(r => r.name === name && seen.has(r.id)).length;
  for (const name of ['living', 'kitchen', 'bed', 'bath']) assert(count(name), h.id + ' missing ' + name);
  if (level !== 0) continue;
  assert.equal(seen.size, own.length);
  assert.deepEqual(['bed', 'bath', 'laundry'].map(count), [3, 2, 1]);
  for (const r of own.filter(r => /^(bath|laundry)$/.test(r.name))) {
    const fitted = new Set(L.F.pieces.filter(p => p.room === r.id).map(p => p.kind));
    const want = r.name === 'bath' ? ['tub', 'toilet', 'basin'] : ['washer', 'dryer'];
    for (const kind of want) assert(fitted.has(kind), r.id + ' missing ' + kind);
  }
}
assert.deepEqual([...levels].sort(([a], [b]) => a - b), [[0, 2], [1, 2], [2, 2], [3, 2]]);
console.log('Eight separate apartments on four floors. Both ground floor homes have all rooms and fittings.');

// A shoulder can turn sideways past a sink. A standing visitor needs
// the extra width to face the room without leaning into the furniture.
const block = layout(all[670], openings(all[670]), facts()[670]);
const walk = new Ways(ways(block));
const spot = spotOf(block, { home: 21 }, place, walk), room = block.P.zones[spot.room];
assert.equal(room.home, 21);
assert.equal(room.name, 'living');
const [x, z] = walk.toPlan(...spot.at);
assert.equal(walk.free(x, z, room.y + .02, .30)?.room, room.id);
console.log('The standing visitor clears the sink in the living room.');
