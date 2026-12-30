// node tools/bake/interiors/check-household.mjs
// The bedroom count of a building does not determine the number of
// bathrooms in each flat. Inspect the furnished, private rooms together.
import assert from 'node:assert/strict';
import { openings } from '../../../src/world/buildings/openings.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { Ways, ways } from '../../../src/world/interiors/ways.js';

const districts = process.argv.includes('--districts');
if (districts) process.env.CITY = 'c24684';
const { records, facts } = await import('./pool.mjs');
const all = records(), known = facts(), checks = districts ? [] : [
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
function roundTrips(w, own, tag, uses, start, y) {
  for (const u of uses) {
    const end = u.at.map(v => v / 1000), label = tag + ' ' + u.piece;
    assert.equal(w.free(...end, y, .24)?.room, u.room, label);
    for (const [a, b] of [[start, end], [end, start]]) {
      const path = w.trace(.1, ...a, y, ...b, y, .24, { n: 22000 }) ??
        w.trace(.05, ...a, y, ...b, y, .24, { n: 26000 }), trail = [];
      assert(path, label);
      let q = { x: a[0], z: a[1], y };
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
    roundTrips(w, own, tag, uses, start, door.y);
}

// Include the actual working points on each changed floor. The top
// study begins on a private stair. The others start at the flat door.
const floors = districts ? [] : [
  // Site, home, bath, total homes, residents, bed places, windows in bath.
  [1672, 0, 15, 1, 3, 5, 1],
  [1484, 2, 23, 5, 1, 4, 2],
  [690, 6, 41, 21, 1, 1, 0],
  [690, 13, 85, 21, 1, 2, 0],
  [740, 8, 86, 10, 1, 2, 0],
  [92, 1, 10, 2, 3, 6, 2]
];
for (const [i, id, room, count, residents, places, glass] of floors) {
  const house = layout(all[i], openings(all[i]), known[i]);
  const { P, F } = house, tag = i + '/' + id, w = new Ways(ways(house));
  const bath = P.zones[room], own = j => P.zones[j]?.home === id && !P.zones[j].public;
  assert.equal(P.homes.length, count, tag);
  assert.equal(P.tastes[id].people, residents, tag);
  assert.deepEqual(P.lack, [], tag);
  assert(bath.name === 'bath' && own(room) && bath.wins.length === glass, tag);
  assert(P.wets.get(bath.k)?.includes(bath), tag + ' plumbing');
  const home = F.uses.filter(u => own(u.room) && !u.on);
  assert.equal(home.reduce((n, u) => n + (u.kind === 'sleep' ? u.places : 0), 0), places, tag);
  const uses = home.filter(u => P.zones[u.room].k === bath.k && /^(wash|sleep|cook)$/.test(u.kind));
  for (const fit of [/^toilet$/, /^(shower|tub)$/, /^(basin|vanity)$/]) {
    assert(uses.some(u => u.room === room && fit.test(u.piece)), tag + ' missing ' + fit);
  }
  if (i === 740) {
    assert(uses.some(u => u.room === 87 && u.piece === 'washer'), tag);
    for (const room of [86, 87]) assert(P.doors.some(d => d.a === room && d.w >= 860 && d.fit?.into === room), tag);
  }
  const door = w.doors.find(d => d.kind === 'front' && own(d.a) && Math.abs(d.y - bath.y) < .2);
  let start;
  if (door) {
    start = door.at.map((x, j) => x + .35 * door.n[j]);
    for (const item of ['sink', 'range']) assert(uses.some(u => u.piece === item), tag + ' ' + item);
    const fridge = F.pieces.find(p => own(p.room) && p.kind === 'fridge' && P.zones[p.room].k === bath.k);
    assert(fridge, tag + ' fridge');
    uses.push({ piece: 'fridge', room: fridge.room, at: fridge.at.map((x, j) => x + fridge.n[j] * (fridge.d / 2 + 320)) });
  } else {
    const stairs = P.stairs.find(s => s.owner === id && s.to === bath.k);
    assert(stairs && i === 1672, tag + ' private landing');
    start = [stairs.path.at(-1)[0] / 1000, (stairs.head[1] + stairs.head[3]) / 2000];
    assert(P.zones[4].wins.length === 3 && P.zones[4].area > 7, tag + ' study');
  }
  assert(own(w.free(...start, bath.y, .24)?.room), tag + ' entrance');
  roundTrips(w, own, tag, uses, start, bath.y);
  rooms++;
}
// On the middle floor three baths stood in a row. Keep all five
// baths, including the one shared by the two upstairs bedrooms.
if (districts) {
  const i = all.findIndex(q => q.town === 24684), r = all[i];
  const L = layout(r, openings(r), known[i]), { P, F } = L, w = new Ways(ways(L));
  const baths = P.zones.filter(z => z.home === 0 && z.name === 'bath');
  assert.equal(P.homes.length, 1);
  assert.equal(P.tastes[0].people, 7);
  assert.equal(known[i].homes[0][1], 5);
  assert.equal(P.homes[0].baths, known[i].homes[0][1]);
  assert.deepEqual(baths.map(z => z.k).sort(), [0, 1, 1, 2, 2]);
  for (const zone of baths) {
    const d = w.doors.find(t => t.a === zone.id), tag = 'c24684/' + zone.id;
    assert(d && P.zones[d.b].name === 'hall', tag);
    const start = d.at.map((v, j) => v - (d.deep + .36) * d.n[j]);
    assert.equal(w.free(...start, d.y, .24)?.room, d.b, tag);
    const uses = F.uses.filter(u => u.room === zone.id && !u.on && u.kind === 'wash');
    assert(uses.some(u => u.piece === 'toilet') && uses.some(u => /^(basin|vanity)$/.test(u.piece)) &&
      uses.some(u => /^(shower|tub)$/.test(u.piece)), tag);
    roundTrips(w, id => id === zone.id || id === d.b, tag, uses, start, d.y);
    rooms++;
  }
  for (const id of [13, 15]) {
    assert.equal(P.zones[id].name, 'closet');
    assert(F.pieces.some(p => p.room === id && p.kind === 'rail'));
  }
}
console.log({ households: checks.length + floors.length + Number(districts), rooms, walks });
