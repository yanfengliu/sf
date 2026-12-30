// node --expose-gc tools/bake/interiors/check-furniture.mjs [--details]
// Standing room is a necessary first check. The actual walks with
// animated doors and the shoulder camera live in check-doorways.mjs.
import assert from 'node:assert/strict';
import { records, facts, homeSample } from './pool.mjs';
import { openings } from '../../../src/world/buildings/openings.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { BODY, TALL, Ways, ways } from '../../../src/world/interiors/ways.js';

const all = records(), known = facts(), sites = homeSample(all);
const details = process.argv.includes('--details');
const stats = { sites: 0, homes: 0, incomplete: 0, short: 0, beds: 0, places: 0, fixtures: 0, noSide: 0, noFront: 0, tight: 0, blocked: 0 };

// These rooms used to have no standing space on either long side,
// or a wardrobe in the only place that would take a working bed.
const bedsides = new Set([
  '672/174', '781/57', '781/78', '1358/51', '1896/17', '692/25', '612/112',
  '1341/18', '628/819', '628/862', '1536/37', '1444/39', '444/23', '772/27',
  '1484/37', '366/8', '1013/3', '1541/21', '1541/35', '1481/37', '409/20',
  '409/27', '1925/8', '1216/44', '612/98', '690/52', '749/8', '1237/56', '1017/4'
]);
// Check missing approaches, tight use points and two rooms where
// the fixtures can change. Require a round trip to each fitting,
// including the one at the far end of a narrow WC.
const washRooms = new Set([
  '1358/17', '1714/9', '638/494', '124/11', '6/20', '694/66', '694/89',
  '694/112', '694/158', '694/252', '8/15', '1487/21', '1487/35',
  '1368/7', '1541/17', '740/30', '740/54', '740/61', '773/27', '1510/38'
]);
let washTrips = 0;
function reachBed(w, z, p, q, label) {
  const [dx, dz] = q.at.map((v, j) => v - p.at[j]), [u, v] = p.n;
  assert(Math.abs(dx * v - dz * u) >= p.w / 2 + 250, label);
  assert(Math.abs(dx * u + dz * v) <= p.d / 2 - 245, label);
  roundTrip(w, z, q, label);
}

function roundTrip(w, z, q, label) {
  const end = q.at.map(v => v / 1000), y = z.y + .01;
  const route = (a, b) => w.trace(.1, ...a, y, ...b, y, .24, { n: 18000 }) ??
    w.trace(.05, ...a, y, ...b, y, .24, { n: 28000 });
  for (const d of w.doors) {
    if (d.a !== z.id && d.b !== z.id) continue;
    for (const depth of [.34, .27]) {
      const start = d.at.map((x, j) => x + (d.a === z.id ? depth : -depth) * d.n[j]);
      if (w.free(...start, y, .24)?.room !== z.id) continue;
      if (route(start, end) && route(end, start)) return;
    }
  }
  assert.fail(label + ' no round trip from its own door');
}

// Check the long sides of a bed and the working face of a fixture.
// A place to stand at the foot alone does not count as a free side.
function approach(p, bed, free) {
  const [x, z] = p.at, [u, v] = p.n;
  const end = bed ? p.d / 2 - 250 : Math.min(300, p.w / 2);
  for (const gap of [250, 275, 300, 345, 400, 465, 525]) {
    for (let k = 0; k <= end; k += 75) for (const along of k ? [k, -k] : [0]) {
      for (const sign of bed ? [-1, 1] : [1]) {
        const side = bed ? sign * (p.w / 2 + gap) : along;
        const front = bed ? along : p.d / 2 + gap;
        if (free(x + u * front + v * side, z + v * front - u * side)) return true;
      }
    }
  }
  return false;
}

// Do not let a single-storey garage take over the private living space.
// Test both directions with all furniture present, including a parked car.
function besideGarage(house, w) {
  const { P, F } = house, start = w.gates[0], origin = start.at.map((x, j) => x + start.n[j] * .28);
  const home = P.zones[start.room], floor = home.y, car = F.pieces.find(p => p.kind === 'car');
  assert.equal(home.name, 'studio');
  assert(home.wins.length && home.cook && home.step && home.area >= 18);
  assert.deepEqual(P.lack, []);
  const here = F.pieces.filter(p => p.room === home.id);
  assert(here.some(p => p.kind === 'bed' && p.places >= P.tastes[home.home].people));
  assert(here.some(p => p.kind === 'table') && here.filter(p => p.kind === 'chair').length >= 2);
  assert(car);
  const garage = P.zones[car.room];
  assert(garage.bayDepth && garage.home === home.home);
  const travel = (target, room, name) => {
    assert.equal(w.free(...target, floor, .24)?.room, room, name + ' obstructed');
    for (const back of [false, true]) {
      const a = back ? target : origin, b = back ? origin : target;
      const y = back ? floor : start.y, end = back ? start.y : floor;
      const path = w.route(...a, y, ...b, end, .24, { n: 25000 });
      assert(path, name + ' route');
      const trail = [];
      let q = { x: a[0], z: a[1], y };
      for (const [x, z] of path.slice(1)) {
        q = w.walk(q.x, q.z, q.y, x, z, .24, trail);
        assert(Math.hypot(x - q.x, z - q.z) < .04, name + ' corner');
      }
      assert(trail.every(t => t[3] < 0 || t[3] === home.id || t[3] === room), name + ' detour');
    }
  };
  for (const name of ['bed', 'sink', 'range', 'toilet', 'vanity', 'tub', 'washer']) {
    const q = F.uses.find(q => q.piece === name && !q.on);
    assert(q, name);
    travel(q.at.map(v => v / 1000), q.room, name);
  }
  for (const chair of here.filter(p => p.kind === 'chair')) {
    // Approach beside the chair. One backs onto the wall.
    const at = chair.at.map(v => v / 1000);
    travel([at[0], at[1] + .62], home.id, 'dining chair');
  }
  const fridge = here.find(p => p.kind === 'fridge');
  assert(fridge);
  travel(fridge.at.map((v, i) => (v + fridge.n[i] * (fridge.d / 2 + 340)) / 1000), home.id, 'fridge');
  travel([car.at[0] / 1000 - car.w / 2000 - .29, car.at[1] / 1000 - .55], garage.id, 'driver door');
}

for (const i of sites) {
  const house = layout(all[i], openings(all[i]), known[i]);
  const { P, F } = house, w = new Ways(ways(house));
  if (i === 960) besideGarage(house, w);
  // Count whole homes too. A toilet in one apartment cannot complete a
  // bathroom in the next. A separate WC can serve the same household.
  const groups = new Uint8Array(P.homes.length);
  const sleep = new Uint16Array(P.homes.length), cooks = new Set();
  for (const u of F.uses) if (u.unit >= 0 && !u.on) {
    if (u.kind === 'sleep') sleep[u.unit] += u.places;
    if (u.kind === 'cook') cooks.add(u.unit);
  }
  for (const u of F.uses) if (u.unit >= 0 && !u.on && u.kind === 'wash' && /^(bath|wc)$/.test(P.zones[u.room].name)) {
    groups[u.unit] |= u.piece === 'toilet' ? 1 : /^(basin|vanity)$/.test(u.piece) ? 2 :
      /^(shower|tub)$/.test(u.piece) ? 4 : 0;
  }
  for (const h of P.homes) if (h.kind === 'home') {
    stats.homes++;
    assert(cooks.has(h.id), i + '/' + h.id + ' lost a kitchen');
    if (sleep[h.id] < P.tastes[h.id].people) {
      stats.short++;
      if (details) console.log(i, h.id, 'people', P.tastes[h.id].people, 'sleep places', sleep[h.id]);
    }
    if (groups[h.id] !== 7) {
      stats.incomplete++;
      if (details) console.log(i, h.id, 'missing wash fittings', 7 ^ groups[h.id]);
    }
  }
  const marks = new Map();
  for (const q of F.uses) if (!q.on && q.piece) marks.set(q.room + '/' + q.piece, q);
  for (const p of F.pieces) {
    const z = P.zones[p.room], bed = p.kind === 'bed';
    if (p.y || P.homes[z.home]?.kind !== 'home' || !bed && !/^(tub|shower|toilet|basin|vanity)$/.test(p.kind)) continue;
    const label = i + '/' + z.id + '/' + p.kind;
    const q = marks.get(z.id + '/' + p.kind);
    assert(q, label + ' has no use point');
    const free = (x, y, radius = .24) => {
      const a = w.free(x / 1000, y / 1000, z.y + .01, radius);
      return a?.room === z.id && a.over - a.y >= TALL && Math.abs(a.y - z.y) < .08;
    };
    const room = approach(p, bed, free);
    if (bed) {
      stats.beds++;
      if (bedsides.delete(i + '/' + z.id)) reachBed(w, z, p, q, label);
      stats.places += p.places;
      if (!room) stats.noSide++;
    } else {
      if (washRooms.has(i + '/' + z.id)) {
        if (i === 773 && z.id === 27) assert.notEqual(p.kind, 'shower', 'lost a usable tub');
        roundTrip(w, z, q, label);
        washTrips++;
      }
      stats.fixtures++;
      if (!room) stats.noFront++;
    }
    const tight = !free(...q.at), blocked = tight && !free(...q.at, BODY);
    if (i === 678 && z.id === 129 && bed) assert(room && !tight, 'no space beside narrow single');
    if (tight) stats.tight++;
    if (blocked) stats.blocked++;
    if (details && (tight || !room)) console.log(label, { room, tight, blocked });
  }
  if (++stats.sites % 5 === 0) global.gc?.();
}
console.log({ ...stats, washTrips });
// Fixed sample. Keep the full shoulder width at each use point.
assert(washTrips >= 55, 'lost a wash fixture on the approach routes');
assert.equal(stats.sites, 200);
assert.equal(bedsides.size, 0, 'missing bedside test');
assert.equal(stats.short, 0, 'not enough sleeping places');
assert(stats.homes >= 1027 && stats.incomplete === 0, 'lost a household wash fitting');
// Some runs of adjacent baths now include a laundry or study. Count
// the remaining fittings alongside complete households, above.
assert(stats.beds >= 2595 && stats.places >= 5074 && stats.fixtures >= 4625);
assert(stats.noSide === 0 && stats.noFront === 0, 'lost an approach');
assert(stats.tight === 0 && stats.blocked === 0, 'lost a standing position');
