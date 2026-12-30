// node tools/bake/interiors/check-household.mjs
// The bedroom count of a building does not determine the number of
// bathrooms in each flat. Inspect the furnished, private rooms together.
import assert from 'node:assert/strict';
import { records, facts } from './pool.mjs';
import { openings } from '../../../src/world/buildings/openings.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { Ways, ways } from '../../../src/world/interiors/ways.js';

const all = records(), known = facts(), checks = [
  // Site, household, full baths, uses of the former hall baths.
  [670, 0, 1, { 6: 'store' }],
  [1201, 2, 1, { 13: 'laundry' }],
  [1919, 0, 1, { 10: 'laundry' }],
  [1347, 0, 1, { 14: 'store', 15: 'nook' }],
  [1238, 0, 1, { 11: 'study', 15: 'pantry' }],
  [628, 2, 1, { 24: 'study', 25: 'store' }],
  [1292, 0, 1, { 12: 'closet' }],
  [740, 0, 1, { 5: 'store' }],
  // Preserve the second bath for larger families and a private en suite.
  [781, 0, 2, {}],
  [1080, 2, 2, {}]
];
const contents = {
  store: ['shelf'], closet: ['rail'], pantry: ['shelf'], study: ['desk', 'chair'],
  laundry: ['washer', 'dryer'], nook: ['windowseat']
};
let walks = 0, rooms = 0;
for (const [i, id, count, changes] of checks) {
  const house = layout(all[i], openings(all[i]), known[i]);
  const { P, F } = house, tag = i + '/' + id;
  const own = j => P.zones[j]?.home === id && !P.zones[j].public;
  const zs = P.zones.filter(z => own(z.id)), baths = zs.filter(z => z.name === 'bath');
  assert.equal(baths.length, count, tag);
  assert.equal(P.homes[id].baths, count, tag);
  const ps = F.pieces.filter(p => own(p.room)), has = (z, k) => ps.some(p => p.room === z && k.test(p.kind));
  assert(ps.filter(p => p.kind === 'bed').reduce((n, p) => n + p.places, 0) >= P.tastes[id].people, tag);
  assert(ps.some(p => p.kind === 'range') && ps.some(p => p.kind === 'sink'), tag + ' kitchen');
  for (const z of baths) for (const r of [/^toilet$/, /^(tub|shower)$/, /^(basin|vanity)$/]) {
    assert(has(z.id, r), tag + ' missing ' + r);
  }
  for (const [room, name] of Object.entries(changes)) {
    const z = P.zones[room], label = tag + '/' + name;
    assert(own(z.id) && z.name === name, label);
    for (const k of contents[name]) assert(ps.some(p => p.room === z.id && p.kind === k), label + ' ' + k);
    assert(!has(z.id, /^(tub|shower|toilet)$/), label + ' still a bathroom');
    assert.equal(P.wets.get(z.k).includes(z), name === 'laundry', label + ' plumbing');
    rooms++;
  }
  // Walk from the private entry to the washer and the three retained
  // wash points, then return. No trip can cut through a neighbour.
  if (!Object.values(changes).includes('laundry') && i !== 1238) continue;
  const w = new Ways(ways(house));
  const door = w.doors.find(d => d.kind === 'front' && own(d.a)) ?? w.gates.find(g => own(g.room));
  const start = door.at.map((x, j) => x + .35 * door.n[j]);
  const uses = F.uses.filter(u => own(u.room) && !u.on &&
    (changes[u.room] === 'laundry' && u.piece === 'washer' || P.zones[u.room].name === 'bath' && u.kind === 'wash'));
  assert.equal(uses.length, Object.values(changes).includes('laundry') ? 4 : 3, tag);
  for (const u of uses) {
    const end = u.at.map(v => v / 1000), label = tag + ' ' + u.piece;
    assert.equal(w.free(...end, door.y, .24)?.room, u.room, label);
    for (const [a, b] of [[start, end], [end, start]]) {
      const path = w.route(...a, door.y, ...b, door.y, .24, { n: 24000 }), trail = [];
      assert(path, label);
      let q = { x: a[0], z: a[1], y: door.y };
      for (const [x, z] of path.slice(1)) {
        q = w.walk(q.x, q.z, q.y, x, z, .24, trail);
        const left = Math.hypot(q.x - x, q.z - z);
        if (left > .004 && left <= .06) q = w.walk(q.x, q.z, q.y, x, z, .24, trail);
        assert(Math.hypot(q.x - x, q.z - z) < .04, label + ' turn');
      }
      assert(trail.every(t => t[3] < 0 || own(t[3])), label + ' detour');
      walks++;
    }
  }
}
console.log({ households: checks.length, rooms, walks });
