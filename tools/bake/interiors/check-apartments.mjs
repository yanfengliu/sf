// node tools/bake/interiors/check-apartments.mjs
// The recorded room counts here describe three much larger homes.
// A new division of the same building needs its own room counts.
import assert from 'node:assert/strict';
import { records, facts } from './pool.mjs';
import { openings } from '../../../src/world/buildings/openings.js';
import { layout } from '../../../src/world/interiors/inside.js';
import { Ways, ways } from '../../../src/world/interiors/ways.js';
import { overlap } from '../../../src/world/interiors/shape.js';
import { liftOpening } from '../../../src/world/interiors/solids.js';
import { spotOf } from '../../../src/world/interiors/sights.js';
import { place, rooms } from '../../../src/world/interiors/cell.js';
import { Room, desk } from '../../../src/world/interiors/placing.js';

// A desk can fit across the end of a recess until its chair
// blocks the entrance. A shallower bookcase should still fit.
{
  const loop = [[0, 0], [1050, 0], [1050, 1400], [0, 1400]];
  const segs = loop.map((a, i) => {
    const b = loop[(i + 1) % 4], L = i & 1 ? 1400 : 1050;
    const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    return { a, b, L, t, n: [-t[1], t[0]], wins: [], parts: [], doors: i ? [] : [{ s0: 135, s1: 915 }] };
  });
  const z = { id: 0, name: 'study', k: 0, home: 0, h: 2.6 };
  const c = new Room({ F: {}, stairs: [] }, z, { segs, loops: [loop], area: 1.47 }, () => 0, null, [], []);
  const before = c.F.u.slice();
  assert.equal(desk(c), null);
  assert.deepEqual(c.F.u, before);
  assert.deepEqual(c.F.pts, c.doors);
  assert.equal(c.F.r.length + c.out.length + c.uses.length, 0);
  assert(c.wall('bookcase', 940, 300, 1400, { front: 420 }));
}

const all = records(), known = facts(), i = all.findIndex(r => Math.hypot(r.o[0] - 10.28, r.o[1] + 79.12) < .09);
assert(i >= 0);
const L = layout(all[i], openings(all[i]), known[i]);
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
const block = layout(all[670], openings(all[670]), known[670]);
const walk = new Ways(ways(block));
const spot = spotOf(block, { home: 21 }, place, walk), room = block.P.zones[spot.room];
assert.equal(room.home, 21);
assert.equal(room.name, 'living');
const [x, z] = walk.toPlan(...spot.at);
assert.equal(walk.free(x, z, room.y + .02, .30)?.room, room.id);
console.log('The standing visitor clears the sink in the living room.');

// Closets and utility rooms on the landing become foyers. A carved
// bath must leave the only possible entrance available to the home.
for (const [id, ids] of [[672, [3, 7, 11, 26]], [670, [6]], [735, [27, 33]], [89, [0]], [1196, [1]]]) {
  const house = id === 670 ? block : layout(all[id], openings(all[id]), known[id]);
  const { zones, doors } = house.P;
  for (const unit of ids) {
    const front = doors.find(d => d.kind === 'front' && zones[d.a].home === unit && zones[d.b].public);
    const tag = id + '/' + unit;
    assert(front && /^(hall|living|studio|kitchen|dining)$/.test(zones[front.a].name), tag + ' private entry');
    const own = zones.filter(z => z.home === unit);
    assert(own.some(z => z.name === 'bath') && own.some(z => z.cook || z.name === 'kitchen'), tag);
    const furniture = new Set(house.F.pieces.filter(p => zones[p.room]?.home === unit).map(p => p.kind));
    for (const kind of ['bed', 'toilet', 'sink', 'range', 'fridge']) assert(furniture.has(kind), tag + ' missing ' + kind);
    // The open WC leaf must park away from the approach to the basin.
    if (id === 1196) {
      const wc = own.find(z => z.name === 'wc'), walk = new Ways(ways(house));
      const parts = house.F.pieces.filter(p => p.room === wc.id);
      const sink = parts.find(p => p.kind === 'basin');
      assert(sink?.mirror && parts.some(p => p.kind === 'toilet'), tag + ' WC fixtures');
      const fit = doors.find(d => d.a === wc.id || d.b === wc.id)?.fit;
      assert.deepEqual([fit?.leaf, fit?.into, fit?.hinge], [true, wc.id, 0], tag + ' WC hinge');
      // The old corner basin could only be approached from one side.
      // Keep the space directly in front and ten centimetres either way.
      for (const across of [-100, -50, 0, 50, 100]) for (const front of [270, 310, 360, 420]) {
        const [x, z] = sink.at, [u, v] = sink.n, d = sink.d / 2 + front;
        const foot = walk.free((x + u * d + v * across) / 1000, (z + v * d - u * across) / 1000, wc.y + .01, .24);
        assert.equal(foot?.room, wc.id, tag + ' blocked basin');
      }
      const entry = walk.doors.find(d => d.id === front.id);
      const start = entry.at.map((v, j) => v + entry.n[j] * .34);
      for (const piece of ['basin', 'toilet']) {
        const use = house.F.uses.find(u => u.room === wc.id && u.piece === piece);
        assert(use, tag + ' missing ' + piece);
        privateTrip(walk, i => zones[i]?.home === unit, start, use.at.map(v => v / 1000), entry.y, tag + ' ' + piece);
      }
    }
  }
}

// The outside wall steps in between these two apartments. Walk to every
// furnished room without using the other apartment or the public lobby.
const pair = layout(all[749], openings(all[749]), known[749]), W = new Ways(ways(pair));
const { zones } = pair.P;
for (const { a, b } of W.doors) if (zones[a].home >= 0 && zones[b]?.home >= 0)
  assert.equal(zones[a].home, zones[b].home, 'private homes joined');
const side = (d, offset) => d.at.map((v, j) => v + d.n[j] * (offset < 0 ? offset - d.deep : offset));
let reached = 0;
for (const unit of [0, 1]) {
  const f = W.doors.find(d => d.kind === 'front' && zones[d.a].home === unit), start = side(f, .35);
  for (const room of zones.filter(r => r.home === unit && !/^(hall|well|lift|stair)$/.test(r.use))) {
    const found = W.doors.some(d => [d.a, d.b].includes(room.id) && [.36, .55, .28].some(distance => {
      const end = side(d, d.a === room.id ? distance : -distance);
      if (W.free(...end, d.y, .24)?.room !== room.id) return false;
      const path = W.route(...start, f.y, ...end, d.y, .24, { n: 24000 });
      if (!path) return false;
      for (let i = 1; i < path.length; i++) {
        const [x, z, y] = path[i - 1], dx = path[i][0] - x, dz = path[i][1] - z;
        const steps = Math.ceil(Math.hypot(dx, dz) / .02);
        for (let j = 1; j <= steps; j++) {
          const floor = W.floor(x + dx * j / steps, z + dz * j / steps, y);
          if (!floor || floor.room >= 0 && zones[floor.room].home !== unit) return false;
        }
      }
      return true;
    }));
    assert(found, 'no private path to room ' + room.id);
    reached++;
  }
}
assert.equal(reached, 21);
console.log('Nine private entrances and 21 furnished rooms with separate routes passed.');

// A shared elevator gets one panel on the landing, even when a
// garage, storage or a second corridor wraps behind the shaft.
function liftStops(house, w, depths = [335, 360, 380, 440, 500]) {
  const { P, W } = house;
  assert(P.lift?.levels.length > 1);
  for (const k of P.lift.levels) {
    const shaft = P.zones.find(z => z.k === k && z.use === 'lift');
    assert.deepEqual(shaft.b, P.lift.rect);
    assert.deepEqual(shaft.rect, P.lift.rect);
    let faces = 0;
    const landing = P.zones.filter(z => z.k === k && z.home < 0);
    for (const z of landing) for (const s of W.get(z.id)?.segs ?? []) for (const p of s.parts) {
      const opening = liftOpening(P, z, s, p);
      if (!opening) continue;
      const { m, half, button, call } = opening;
      faces++;
      assert(/^(corridor|lobby|hall)$/.test(z.use));
      assert.equal(p.to, shaft.id);
      assert.equal(liftOpening(P, { ...z, home: 0 }, s, p), undefined);
      assert.equal(liftOpening(P, { ...z, public: false }, s, p), undefined);
      for (const use of ['garage', 'store', 'stair', 'void'])
        assert.equal(liftOpening(P, { ...z, use }, s, p), undefined);
      assert.equal(liftOpening(P, z, { ...s, top: [[0, s.L, 1900, 2020]] }, p), undefined);
      assert.equal(liftOpening(P, { ...z, h: 2.044 }, { ...s, top: null }, p).top, 2039);
      // Retrying a landing should preserve a single reserved span.
      const saved = s.open.slice();
      assert.deepEqual(saved.filter(q => q[2] === 'lift').map(q => q.slice(3)), [[m, call]]);
      new Room(P, z, W.get(z.id), () => 0, null, [], []);
      assert.deepEqual(s.open, saved);
      for (const plate of house.F.pieces.filter(q => q.room === z.id && /^(plate|extinguisher)$/.test(q.kind))) {
        const [x, y] = plate.at.map((v, j) => v - s.a[j]);
        if (Math.abs(x * s.n[0] + y * s.n[1]) > plate.d / 2 + 40) continue;
        const u = x * s.t[0] + y * s.t[1];
        assert(Math.abs(u - m) >= half + 70 + plate.w / 2, plate.kind + ' on a lift door');
        if ((plate.y ?? 0) + plate.h > 1020 && (plate.y ?? 0) < 1240)
          assert(Math.abs(u - button) >= 40 + plate.w / 2, plate.kind + ' on a lift call plate');
      }
      const axis = P.lift.axis === 'x' ? 0 : 1;
      assert.equal(half, shaft.b[axis + 2] - shaft.b[axis] === 1450 ? 400 : 460);
      assert.equal(s.a[axis] + s.t[axis] * m, (shaft.b[axis] + shaft.b[axis + 2]) / 2);
      assert(3 * half + 190 + 40 <= shaft.b[axis + 2] - shaft.b[axis]);
      assert(m >= p.s0 + half + 70 && m <= p.s1 - half - 70);
      assert(button >= p.s0 + 40 && button <= p.s1 - 40 && Math.abs(button - m) >= half + 110);
      assert(opening.top >= 2030 && opening.top <= Math.min(2150, z.h * 1000));
      assert(Math.hypot(button - call, 360) <= 570);
      for (const dx of [m, (m + call) / 2, call]) for (const across of [-70, 0, 70]) for (const depth of depths) {
        const at = s.a.map((v, j) => (v + s.t[j] * (dx + across) + s.n[j] * depth) / 1000);
        const foot = w.free(...at, z.y + .01, .30);
        assert(foot?.room === z.id && foot.over - foot.y >= opening.top / 1000, 'lift approach at ' + k + '/' + z.id);
      }
    }
    assert.equal(faces, 1, 'one lift door on the public landing');
  }
}

// The second half of an apartment must have an indoor path to the
// first. Where the landing cuts the floor in two, each home must work
// independently. Follow the built doors while every front door is shut.
function privateRooms(house, id, unit) {
  const { zones, homes } = house.P, tag = id + '/' + unit, w = new Ways(ways(house));
  const rooms = zones.filter(z => z.home === unit && !/^(void|well|stair|lift|loft)$/.test(z.use));
  const own = i => zones[i]?.home === unit;
  const doors = w.doors.filter(d => own(d.a) || own(d.b));
  const entries = doors.filter(d => d.kind === 'front' && own(d.a) && zones[d.b]?.public);
  assert.equal(entries.length, 1, tag + ' independent front door');
  const entry = entries[0], first = entry.a;
  for (const { a, b } of doors) if (own(a) !== own(b) && b >= 0) {
    assert(zones[own(a) ? b : a].home < 0, tag + ' door into another home');
  }
  const reached = skip => {
    const seen = new Set([first]);
    for (const z of seen) if (!skip.test(zones[z].name)) for (const { a, b } of doors) {
      if (a === z && own(b)) seen.add(b);
      if (b === z && own(a)) seen.add(a);
    }
    return rooms.filter(z => seen.has(z.id));
  };
  const dry = reached(/^(bed|guest|bath|wc|laundry|closet|store|pantry)$/);
  assert(dry.some(z => /^(studio|living)$/.test(z.name)), tag + ' private room before living area');
  assert(dry.some(z => z.cook || z.name === 'kitchen'), tag + ' private room before kitchen');
  assert(reached(/^(bath|wc)$/).some(z => z.name === 'bath'), tag + ' no bath');
  const fittings = new Set(house.F.pieces.filter(p => own(p.room)).map(p => p.kind));
  for (const set of [['range'], ['sink'], ['fridge'], ['bed', 'wallbed'], ['toilet'], ['basin', 'vanity'], ['tub', 'shower']])
    assert(set.some(kind => fittings.has(kind)), tag + ' missing ' + set.join(' or '));
  if (id === 612 && (unit === 19 || unit === 20)) {
    assert.equal(dry.length, rooms.length, tag + ' bedroom wing needs a private hall');
    for (const room of rooms.filter(z => /^(bed|guest)$/.test(z.name)))
      assert(house.F.pieces.some(p => p.room === room.id && /^(bed|wallbed)$/.test(p.kind)), tag + ' unfurnished bedroom');
    assert.equal(zones[spotOf(house, { home: unit }, place, w).room].home, unit, tag + ' moved resident');
  }
  if (id === 1194) {
    assert(rooms.some(z => z.name === 'studio') && rooms.length === 3);
    assert(rooms.every(z => z.area < 20));
    assert(doors.some(d => d.kind === 'wide' && d.w > 1.2), tag + ' studio entrance too narrow');
  }
  if (id === 711) {
    const kitchen = rooms.find(z => z.name === 'kitchen');
    const door = house.P.doors.find(d => d.a === kitchen.id || d.b === kitchen.id);
    assert.equal(door.fit.into, kitchen.id, tag + ' kitchen leaf would block the bedroom');
    assert(rooms.some(z => z.name === 'store' && !z.public), tag + ' private store open to visitors');
  }
  if (id === 612 && unit === 35 || id === 1407 && unit > 1 || id === 1194) {
    const uses = house.F.uses.filter(p => own(p.room) && !p.on && /^(wash|cook|sleep)$/.test(p.kind));
    assert(uses.some(p => p.piece === 'toilet') && uses.some(p => p.piece === 'bed'));
    for (const p of uses) {
      const [x, z] = p.at, r = zones[p.room];
      assert.equal(w.free(x / 1000, z / 1000, r.y + .01, .24)?.room, r.id, tag + ' blocked ' + p.piece);
    }
  }
  if (id === 1290) {
    // Neither of the two bedrooms can be the approach to the other.
    assert.equal(dry.filter(z => z.name === 'bed').length, unit ? 1 : 2);
    assert.equal(dry.length, rooms.length);
  }
  if (id === 735) assert(homes[unit].area > 38 && homes[unit].area < 60);
}

for (const [id, units] of [[711, [2]], [1407, [1, 2, 3]], [1194, [4]], [1290, [0, 3]], [612, [4, 19, 20, 35]], [650, [28]], [574, [0]], [1347, [3]], [1292, [1]], [735, [3, 36]], [9, [2]], [781, [6]], [692, [9]], [672, [14, 29, 30]], [1080, [1, 2]]]) {
  const house = id === i ? L : layout(all[id], openings(all[id]), known[id]);
  for (const unit of units) privateRooms(house, id, unit);
  if (id === 612 || id === 672 || id === 711) liftStops(house, new Ways(ways(house)));
  if (id === 650) liftStops(house, new Ways(ways(house)), [335, 360, 380]);
  if (id === 735 || id === 612) {
    const { P, F } = house, w = new Ways(ways(house));
    // A laundry or closet used to be the only link between two private
    // halls. Follow the furnished route to each bed in the far wing.
    const links = id === 735 ? [[8, 46, 2, 4], [13, 80, 2, 4], [18, 114, 3, 4], [23, 148, 4, 8]] : [[13, 113, 3, 8]];
    for (const [unit, passage, residents, places] of links) {
      const tag = id + '/' + unit, own = i => P.zones[i]?.home === unit;
      const doors = w.doors.filter(d => d.a === passage || d.b === passage);
      assert.equal(P.zones[passage].name, 'hall');
      assert.equal(doors.length, 2);
      assert(doors.every(d => d.kind === 'wide' && d.w >= .82 && own(d.a) && own(d.b)));
      assert.equal(P.tastes[unit].people, residents);
      assert(own(spotOf(house, { home: unit }, place, w).room));
      const entry = w.doors.find(d => d.kind === 'front' && own(d.a));
      const uses = F.uses.filter(u => u.unit === unit && !u.on);
      assert.equal(uses.filter(u => u.kind === 'sleep').reduce((n, u) => n + u.places, 0), places);
      const targets = uses.filter(u => id === 612 ? u.room === 112 && u.kind === 'sleep' : /^(sleep|wash|cook)$/.test(u.kind));
      // In 735 there are ten working places in addition to the beds,
      // including the utility sink and washing machine.
      assert.equal(targets.length, id === 612 ? 1 : places / 2 + 10);
      if (id === 735) {
        const washer = targets.find(u => u.piece === 'washer');
        assert(washer && P.zones[washer.room].name === 'laundry');
        assert(F.pieces.some(p => p.room === washer.room && p.kind === 'dryer'));
      }
      for (const u of targets) {
        const end = u.at.map(v => v / 1000), goal = tag + ' ' + u.room + ' ' + u.piece;
        const dry = i => own(i) && (i === u.room || !/^(bed|guest|bath|wc|closet|laundry|store|pantry)$/.test(P.zones[i].name));
        assert.equal(w.free(...end, entry.y, .24)?.room, u.room, goal);
        const gate = w.doors.find(d => d.a === u.room && P.zones[d.b]?.name === 'hall');
        assert(gate, goal + ' needs a door to the hall');
        const outside = side(gate, -.345), inside = side(gate, .28);
        privateTrip(w, dry, side(entry, .34), outside, entry.y, goal);
        privateTrip(w, dry, outside, inside, entry.y, goal);
        privateTrip(w, dry, inside, end, entry.y, goal);
      }
    }
  }
  if (id === 735) {
    const w = new Ways(ways(house)), home = target => house.P.zones[spotOf(house, target, place, w).room].home;
    assert.equal(home(36), 36);
    assert.equal(home({ home: 36 }), 0, 'existing resident moved to a newly separated unit');
  }
}
console.log('Twenty-five furnished homes have a private entrance, living area, kitchen, bed and bathroom.');


// Each upper landing is now a separate flat. Only the original two
// resident destinations are assigned. Check the former roof sliver too.
for (const [id, units] of [[553, [1, 2, 3]], [1355, [3]]]) {
  const house = layout(all[id], openings(all[id]), known[id]), { P, F } = house;
  const w = new Ways(ways(house));
  for (const home of units) {
    privateRooms(house, id, home);
    const own = P.zones.filter(z => z.home === home);
    const living = own.find(z => z.name === 'living'), bath = own.find(z => z.name === 'bath');
    assert(living && bath && bath.k === living.k);
    const fixtures = new Set(F.pieces.filter(p => p.room === bath.id).map(p => p.kind));
    assert(fixtures.has('toilet') && (fixtures.has('tub') || fixtures.has('shower')) &&
      (fixtures.has('basin') || fixtures.has('vanity')));
    assert.equal(new Set(F.pieces.filter(p => /^(bed|wallbed)$/.test(p.kind) &&
      P.zones[p.room].home === home).map(p => p.room)).size, 2);
    assert.equal(P.zones[spotOf(house, home, place, w).room].home, home);
    if (id === 553) {
      assert.deepEqual(P.homes[home].floors, [home]);
      assert.equal(!!P.homes[home].unassigned, home > 1);
      assert.equal(P.zones[spotOf(house, { home }, place, w).room].home, home % 2);
    }
  }
  assert.deepEqual(P.lack, []);
}
console.log('All three landing apartments and the home under the roof have complete fittings.');

// A windowless roof cap in this tower fits a stair and shared store.
// Retain all 17 household destinations on the habitable floors below.
{
  const id = 423, house = layout(all[id], openings(all[id]), known[id]);
  const { homes, zones, stairs, lack } = house.P, w = new Ways(ways(house));
  assert.equal(homes.length, 17);
  assert.deepEqual(lack, []);
  assert(stairs.some(s => s.to === 16 && s.owner < 0));
  assert(zones.every(z => z.k !== 16 || z.home < 0));
  for (const h of homes) {
    assert.deepEqual(h.floors, [h.id === 16 ? 14 : h.id]);
    for (const take of [h.id, { home: h.id + 17 }])
      assert.equal(zones[spotOf(house, take, place, w).room].home, h.id);
  }
  for (const unit of [14, 15, 16]) {
    privateRooms(house, id, unit);
    const rooms = zones.filter(z => z.home === unit);
    assert(rooms.some(z => z.name === 'living' && z.wins.length));
    assert(rooms.some(z => z.name === 'bed' && z.wins.length));
    assert(rooms.some(z => z.name === 'bath'));
  }
}
console.log('The roof houses no residents. All 17 apartments keep their selectors.');

// Two shared landings used to cut each home into a bedroom on one
// side and everything else on the other. Both studios must work.
{
  const id = 1925, house = layout(all[id], openings(all[id]), known[id]), w = new Ways(ways(house));
  const { zones, homes, lack } = house.P;
  assert.deepEqual(lack, []);
  assert.equal(homes.length, 7);
  for (const home of [2, 4, 5, 6]) {
    privateRooms(house, id, home);
    const studio = zones.find(z => z.home === home && z.name === 'studio');
    assert(studio?.wins.length && studio.area >= 18);
    assert.equal(!!homes[home].unassigned, home >= 5);
    assert.equal(zones[spotOf(house, home, place, w).room].home, home);
  }
  for (let home = 0; home < 5; home++)
    assert.equal(zones[spotOf(house, { home }, place, w).room].home, home);
}
console.log('Four studios keep the two landings and all five assigned destinations.');

// These spaces have no wall against a private room that can take a
// door. A resident uses them from the landing, with every flat shut.
for (const [id, unit, room, floors, fitting] of [
  [246, 0, 9, [1], 'washer'], [1885, 2, 36, [0], 'rail'], [262, 1, 33, [2, 3], 'rail'],
]) {
  const house = layout(all[id], openings(all[id]), known[id]), { P, F } = house;
  const w = new Ways(ways(house)), z = P.zones[room], tag = id + '/' + room;
  assert.deepEqual(P.lack, []);
  assert.deepEqual(P.homes[unit].floors, floors);
  assert.equal(P.zones[spotOf(house, unit, place, w).room].home, unit);
  assert(z.public && rooms(house).find(r => r.id === room)?.shared, tag);
  assert(F.pieces.some(p => p.room === room && p.kind === fitting), tag);
  const links = w.doors.filter(d => d.a === room || d.b === room);
  assert.equal(links.length, 1);
  const [door] = links;
  assert(door.a === room && door.kind === 'door' && P.zones[door.b].public, tag);
  const at = t => door.at.map((x, j) => x + door.n[j] * t);
  const hall = at(-door.deep - .42), inside = at(.28);
  assert.equal(w.free(...hall, door.y, .24)?.room, door.b);
  assert.equal(w.free(...inside, door.y, .24)?.room, room);
  const stops = [hall];
  if (fitting === 'washer') {
    const wash = F.uses.find(u => u.room === room && u.piece === fitting);
    assert(wash && wash.unit === -1);
    const mark = wash.at.map(v => v / 1000);
    assert.equal(w.free(...mark, door.y, .24)?.room, room);
    stops.push(mark);
  }
  for (const end of stops) {
    for (const [from, to] of [[end, inside], [inside, end]]) {
      const p = w.walk(...from, door.y, ...to, .24);
      assert(Math.hypot(p.x - to[0], p.z - to[1]) < .01, tag);
    }
  }
}
console.log('The shared laundry and both landing lockers retain their fittings and approaches.');

// Walk from just inside the real apartment entrance. Check the whole
// route, including the narrow return behind the stair and the walk back.
function privateTrip(w, own, start, end, y, tag) {
  for (const [a, b] of [[start, end], [end, start]]) {
    const path = w.route(...a, y, ...b, y, .24, { n: 24000 });
    assert(path, tag + ' blocked');
    const trail = [];
    let p = { x: a[0], z: a[1], y };
    for (const [x, z] of path.slice(1)) {
      p = w.walk(p.x, p.z, p.y, x, z, .24, trail);
      // A diagonal can brush the jamb. Take one last step to the
      // corner from where we actually stopped before changing direction.
      const left = Math.hypot(x - p.x, z - p.z);
      if (left > .004 && left <= .06) p = w.walk(p.x, p.z, p.y, x, z, .24, trail);
      assert(Math.hypot(x - p.x, z - p.z) < .04, tag + ' caught at a turn');
    }
    assert(trail.every(t => t[3] < 0 || own(t[3])), tag + ' left the home');
  }
}

for (const [id, unit, targets] of [[1345, 0, [8, 9, 15]], [1347, 0, [18]], [1444, 2, [39]]]) {
  const house = layout(all[id], openings(all[id]), known[id]), { P, F } = house;
  const w = new Ways(ways(house)), own = i => P.zones[i]?.home === unit;
  privateRooms(house, id, unit);
  assert.deepEqual(P.lack, []);
  assert(own(spotOf(house, { home: unit }, place, w).room));
  if (id === 1444) {
    assert.deepEqual(P.homes[unit].floors, [2]);
    assert(P.zones[42].public && P.zones[42].name === 'study');
    assert(F.pieces.some(p => p.room === 42 && p.kind === 'desk'));
    assert.equal(P.zones[39].name, 'guest');
  }
  const entry = w.doors.find(d => d.kind === 'front' && own(d.a));
  const start = side(entry, .35), y = entry.y;
  for (const room of targets) {
    const tag = id + '/' + room, d = w.doors.find(t => t.a === room || t.b === room);
    const bed = F.uses.find(u => u.room === room && u.kind === 'sleep');
    if (/^(bed|guest)$/.test(P.zones[room].name)) assert(bed, tag + ' missing bed');
    let end = bed ? bed.at.map(v => v / 1000) : side(d, d.a === room ? .42 : -.42);
    if (id === 1347) {
      // Get all the way to the far clothes rail, not just over the sill.
      const rail = F.pieces.find(p => p.room === room && p.kind === 'rail' && p.at[1] < 2500);
      assert(rail, tag + ' missing rail');
      end = rail.at.map((v, j) => (v + rail.n[j] * (rail.d / 2 + 300)) / 1000);
    }
    assert.equal(w.free(...end, y, .24)?.room, room, tag);
    privateTrip(w, own, start, end, y, tag);
  }
}
console.log('Three private wings retain their households. Five furnished destinations and returns passed.');

// The window bay used to leave only 57 mm beside the bed. The two
// bedrooms facing a light well still sleep the same household of three.
{
  const id = 1885, house = layout(all[id], openings(all[id]), known[id]);
  const { P, F } = house, w = new Ways(ways(house)), own = i => P.zones[i]?.home === 0;
  const entry = w.doors.find(d => d.kind === 'front' && own(d.a)), start = side(entry, .35);
  assert(own(spotOf(house, { home: 0 }, place, w).room));
  assert.equal(P.homes[0].beds, 2);
  assert.equal(P.tastes[0].people, 3);
  assert(P.zones[6].name === 'nook' && P.zones[6].wins.length === 4);
  assert.equal(P.zones[12].name, 'family');
  const beds = F.uses.filter(u => u.unit === 0 && u.kind === 'sleep');
  assert.deepEqual(beds.map(p => p.room), [10, 11]);
  for (const p of beds) assert(house.W.get(p.room).segs.some(s =>
    s.wins.some(t => t.win.shaft !== undefined)), p.room + ' lost its window');
  assert(beds.reduce((n, p) => n + p.places, 0) >= P.tastes[0].people);
  const seats = F.pieces.filter(p => p.room === 6 && p.kind === 'windowseat' ||
    p.room === 12 && /^(sofa|armchair)$/.test(p.kind));
  assert(seats.some(p => p.kind === 'windowseat') && seats.some(p => p.kind === 'sofa'));
  for (const p of [...beds, ...seats]) {
    const end = p.at.map((v, j) => (v + (p.kind === 'sleep' ? 0 : p.n[j] * (p.d / 2 + 260))) / 1000);
    const tag = id + '/' + p.room + ' ' + p.kind;
    assert.equal(w.free(...end, entry.y, .24)?.room, p.room, tag);
    privateTrip(w, own, start, end, entry.y, tag);
  }
}
console.log('The family can reach both beds, the window seat and the den seating.');

// A diagonal gap of 498 mm between unfinished walls left the back of
// the galley out of reach. Walk to both ends with the kitchen fitted.
{
  const id = 1582, house = layout(all[id], openings(all[id]), known[id]), { P, F } = house;
  const w = new Ways(ways(house)), own = i => P.zones[i]?.home === 1;
  const entry = w.doors.find(d => d.kind === 'front' && d.a === 11), start = side(entry, .35);
  assert(own(spotOf(house, { home: 1 }, place, w).room));
  assert.equal(P.zones[14].wins.length, 6);
  // The turn outside the bathroom must still work with the kitchen
  // shut. Follow the hall all the way to that jamb.
  const far = side(w.doors.find(d => d.a === 16 && d.b === 11), -.35);
  assert.equal(w.free(...far, entry.y, .24)?.room, 11);
  privateTrip(w, i => i === 11, start, far, entry.y, id + ' bathroom approach');
  const targets = F.uses.filter(p => p.room === 14 && p.kind === 'sleep' ||
    p.room === 15 && /^(sink|range)$/.test(p.piece));
  assert.deepEqual(targets.map(p => p.piece).sort(), ['bed', 'range', 'sink']);
  const fridge = F.pieces.find(p => p.room === 15 && p.kind === 'fridge');
  const pantry = P.zones[12];
  assert(fridge && pantry.name === 'pantry' && F.pieces.some(p => p.room === 12 && p.kind === 'shelf'));
  targets.push({ room: 15, piece: 'fridge', at: fridge.at.map((v, i) => v + fridge.n[i] * (fridge.d / 2 + 340)) },
    { room: 12, piece: 'pantry', at: [(pantry.b[0] + pantry.b[2]) / 2, pantry.b[3] - 400] });
  for (const { room, piece, at } of targets) {
    const end = at.map(n => n / 1000), tag = id + '/' + room + ' ' + piece;
    const ok = i => own(i) && (i === room || /^(hall|kitchen|living|dining)$/.test(P.zones[i].name));
    assert.equal(w.free(...end, entry.y, .24)?.room, room, tag);
    privateTrip(w, ok, start, end, entry.y, tag);
  }
}
console.log('The bedroom, pantry and all three kitchen stations are reachable in both directions.');

// These studios used to have a kitchen and a full bathroom but no
// place to sleep. Walk to the fittings with the actual player radius.
for (const [id, unit, count] of [[1034, 0, 3], [612, 11, 37]]) {
  const house = layout(all[id], openings(all[id]), known[id]), { P, F } = house;
  const w = new Ways(ways(house)), own = i => P.zones[i]?.home === unit;
  const entries = w.doors.filter(d => d.kind === 'front' && own(d.a));
  assert.equal(entries.length, 1);
  const [entry] = entries, start = side(entry, .34), shared = side(entry, -.34), y = entry.y;
  assert.equal(P.homes.length, count);
  assert.deepEqual(P.lack, []);
  assert(own(spotOf(house, { home: unit }, place, w).room));
  assert(own(spotOf(house, unit, place, w).room));
  const uses = F.uses.filter(p => p.unit === unit && /^(sleep|cook|wash)$/.test(p.kind));
  const fridge = F.pieces.find(p => own(p.room) && p.kind === 'fridge');
  assert(fridge && uses.some(u => u.kind === 'sleep' && u.places >= P.tastes[unit].people));
  for (const kind of ['bed', 'range', 'sink', 'toilet', 'basin', id === 612 ? 'tub' : 'shower'])
    assert(uses.some(q => q.piece === kind), id + ' lost ' + kind);
  uses.push({ room: fridge.room, piece: 'fridge', at: fridge.at.map((v, i) => v + fridge.n[i] * (fridge.d / 2 + 320)) });
  for (const { room, piece, at } of uses) {
    const end = at.map(n => n / 1000), tag = id + '/' + room + ' ' + piece;
    assert.equal(w.free(...end, y, .24)?.room, room, tag);
    privateTrip(w, own, start, end, y, tag);
  }
  const outside = i => i === entry.b;
  assert.equal(w.free(...shared, y, .24)?.room, entry.b);
  if (id === 612) {
    // The home has its own front door. Both common rooms keep theirs.
    assert.equal(P.zones[entry.b].use, 'corridor');
    for (const [room, fixtures] of [[101, ['shelf']], [108, ['washer', 'dryer', 'sink']]]) {
      assert(P.zones[room].public);
      for (const kind of fixtures) assert(F.pieces.some(p => p.room === room && p.kind === kind));
      const d = w.doors.find(t => t.a === room && t.b === entry.b);
      privateTrip(w, outside, shared, side(d, -.35), y, id + ' access to room ' + room);
    }
  } else {
    const path = P.stairs.find(s => s.a === entry.b).path, [a, b] = path;
    const length = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const foot = [0, 2].map(j => (a[j] + (a[j] - b[j]) * 440 / length) / 1000);
    assert.equal(w.gates.length, 2);
    for (const g of w.gates) {
      const inside = g.at.map((v, j) => v + g.n[j] * .35);
      privateTrip(w, outside, inside, shared, y, id + ' entrance');
      privateTrip(w, outside, inside, foot, y, id + ' stairs');
    }
  }
}
console.log('Both studios keep seven usable fittings, public through routes and all existing households.');

// A fridge alone does not make a kitchen. Walk from the front door
// to the full work triangle in a bay studio and a through galley.
for (const [id, unit, kitchen] of [[1358, 0, 72], [1170, 5, 67]]) {
  const house = layout(all[id], openings(all[id]), known[id]), { P, F } = house;
  const w = new Ways(ways(house)), own = i => P.zones[i]?.home === unit;
  const entries = w.doors.filter(d => d.kind === 'front' && own(d.a));
  assert.equal(entries.length, 1);
  const [entry] = entries, start = side(entry, .34), y = entry.y;
  assert.deepEqual(P.lack, []);
  assert.equal(P.homes.length, id === 1358 ? 15 : 6);
  assert.equal(P.tastes[unit].people, 1);
  assert(own(spotOf(house, { home: unit }, place, w).room));
  const uses = F.uses.filter(p => p.unit === unit && /^(sleep|cook|wash)$/.test(p.kind));
  const fridge = F.pieces.find(p => p.room === kitchen && p.kind === 'fridge');
  assert(fridge && ['sink', 'range'].every(k => uses.some(q => q.piece === k && q.room === kitchen)));
  uses.push({ room: kitchen, piece: 'fridge', at: fridge.at.map((v, i) => v + fridge.n[i] * (fridge.d / 2 + 320)) });
  assert.deepEqual(uses.filter(u => u.kind === 'sleep').map(u => u.room).sort((a, b) => a - b),
    id === 1358 ? [14] : [66, 70]);
  for (const fixture of ['toilet', 'basin', id === 1358 ? 'shower' : 'tub'])
    assert(uses.some(u => u.piece === fixture), id + ' lost ' + fixture);
  if (id === 1358) {
    const desk = F.pieces.find(p => own(p.room) && p.kind === 'desk');
    const chair = F.pieces.find(p => p.room === desk?.room && p.kind === 'chair');
    assert(desk && chair && P.zones[desk.room].name === 'study');
    assert(F.uses.some(u => u.room === desk.room && u.kind === 'work'));
    assert.equal(w.doors.filter(d => d.a === desk.room || d.b === desk.room).length, 1);
    // Stand behind the chair. Its facing points toward the desk.
    uses.push({ room: chair.room, piece: 'chair', at: chair.at.map((v, i) => v - chair.n[i] * (chair.d / 2 + 320)) });
    const bed = F.pieces.find(p => p.room === 14 && p.kind === 'bed');
    const at = uses.find(u => u.kind === 'sleep').at;
    assert(Math.abs((at[0] - bed.at[0]) * bed.n[0] + (at[1] - bed.at[1]) * bed.n[1]) < bed.d / 2 - 200);
  }
  for (const { room, piece, at } of uses) {
    const end = at.map(n => n / 1000), tag = id + '/' + room + ' ' + piece;
    assert.equal(w.free(...end, y, .24)?.room, room, tag);
    privateTrip(w, own, start, end, y, tag);
  }
}
console.log('Two complete kitchens and private routes to the beds and bathrooms passed.');

// An L around a stair once passed as a bathroom with no toilet or
// no basin. Use the actual fittings and return to the entrance after
// washing, cooking and reaching each bed.
for (const [id, unit, room] of [[849, 2, 13], [1916, 1, 17]]) {
  const house = layout(all[id], openings(all[id]), known[id]), { P, F } = house;
  const w = new Ways(ways(house)), own = i => P.zones[i]?.home === unit;
  const entries = w.doors.filter(d => d.kind === 'front' && own(d.a));
  assert.equal(entries.length, 1);
  const [entry] = entries, start = side(entry, .34), y = entry.y;
  assert.deepEqual(P.lack, []);
  privateRooms(house, id, unit);
  assert.equal(P.homes.length, id === 849 ? 6 : 4);
  assert.equal(P.tastes[unit].people, id === 849 ? 1 : 2);
  assert.equal(P.zones.filter(z => z.home === unit && z.name === 'bath').length, 1);
  assert(own(spotOf(house, { home: unit }, place, w).room));
  const uses = F.uses.filter(q => q.unit === unit), beds = uses.filter(q => q.kind === 'sleep');
  assert.deepEqual(beds.map(q => q.room).sort((a, b) => a - b), id === 849 ? [12] : [15, 16]);
  assert.equal(beds.reduce((sum, q) => sum + q.places, 0), id === 849 ? 2 : 4);
  assert(uses.some(q => q.what === 'eat') && uses.some(q => q.piece === 'sofa'));
  for (const options of [['tub', 'shower'], ['toilet'], ['basin', 'vanity']])
    assert(uses.some(u => u.room === room && options.includes(u.piece)), id + ' lost ' + options[0]);
  if (id === 849) {
    // Leave the full two metres in front of the folded bed clear.
    const bed = F.pieces.find(p => own(p.room) && p.kind === 'wallbed');
    assert(bed);
    const { F: floor } = new Room(P, P.zones[bed.room], house.W.get(bed.room), () => 0, null, [], []);
    for (const p of F.pieces) if (p.room === bed.room && p !== bed && p.h > 90 && (p.y ?? 0) < 650 && p.kind !== 'lamp')
      floor.take(p.at, p.n, p.w, p.d);
    const mid = bed.at.map((v, i) => v + bed.n[i] * (bed.d / 2 + 1000));
    assert(floor.clear(mid, bed.n, bed.w, 2000), 'blocked wall bed');
  }
  const targets = uses.filter(q => /^(sleep|wash|cook)$/.test(q.kind));
  for (const { room, piece, at } of targets) {
    const end = at.map(v => v / 1000), tag = id + '/' + room + ' ' + piece;
    assert.equal(w.free(...end, y, .24)?.room, room, tag);
    privateTrip(w, own, start, end, y, tag);
  }
}
console.log('Both bathroom corners now have three separate fixtures and private paths.');

// A private bedroom must never depend on someone leaving a bathroom
// unlocked. Walk the routes with the bathroom excluded from the path.
for (const [id, unit, room, wash] of [[1191, 4, 19, 18], [1191, 6, 28, 27], [1305, 3, 50, 49]]) {
  const house = layout(all[id], openings(all[id]), known[id]), { P, F } = house;
  const w = new Ways(ways(house)), own = i => P.zones[i]?.home === unit;
  const entry = w.doors.find(d => d.kind === 'front' && own(d.a));
  const start = side(entry, .34), y = entry.y;
  assert.deepEqual(P.lack, []);
  privateRooms(house, id, unit);
  if (id === 1191 && unit === 4) {
    liftStops(house, w, [335, 360, 380]);
    // A full-width leaf swinging into the lobby would clip the
    // visitor between the call button and the centre of the lift.
    const front = P.doors[35];
    assert(front.fit.leaf && (front.fit.into === front.a || front.fit.two));
  }
  const links = i => w.doors.filter(d => d.a === i || d.b === i);
  assert.equal(links(wash).length, 1);
  assert.equal(links(room).length, 1);
  const bath = links(wash)[0];
  assert(own(bath.b) && P.zones[bath.b].name === 'hall' && bath.w >= .77);
  const door = links(room)[0], to = door.a === room ? door.b : door.a;
  assert(own(to) && /^(living|hall)$/.test(P.zones[to].name));
  assert(door.w >= .77);
  const uses = F.uses.filter(u => u.unit === unit && /^(sleep|wash|cook)$/.test(u.kind));
  assert(uses.some(u => u.room === room && u.kind === 'sleep'));
  assert.equal(uses.filter(u => u.kind === 'sleep').reduce((n, u) => n + u.places, 0), 2);
  for (const options of [['tub', 'shower'], ['toilet'], ['basin', 'vanity']])
    assert(uses.some(u => u.room === wash && options.includes(u.piece)), id + ' lost ' + options[0]);
  const fridge = F.pieces.find(p => own(p.room) && p.kind === 'fridge');
  const at = [0, -120, 120].map(s => fridge.at.map((v, j) =>
    v + fridge.n[j] * (fridge.d / 2 + 320) + fridge.n[1 - j] * (j ? -s : s)))
    .find(([x, z]) => w.free(x / 1000, z / 1000, y, .24)?.room === fridge.room);
  assert(at, id + '/' + fridge.room + ' fridge');
  uses.push({ room: fridge.room, piece: 'fridge', at });
  for (const u of uses) {
    const point = u.at.map(v => v / 1000), tag = id + '/' + u.room + ' ' + u.piece;
    assert.equal(w.free(...point, y, .24)?.room, u.room, tag);
    privateTrip(w, i => own(i) && (u.room === wash ? i !== room : i !== wash), start, point, y, tag);
  }
}
console.log('Three bedrooms no longer require crossing a bathroom.');

// A glazed bay was too shallow for the toilet. Check the turn around
// the extended corner as well as both fixtures inside the room.
{
  const id = 1435, house = layout(all[id], openings(all[id]), known[id]), { P, F } = house;
  const w = new Ways(ways(house));
  assert.deepEqual(P.lack, []);
  assert.equal(P.homes.length, 3);
  for (const [unit, wc, bath, beds, residents] of [[0, 7, 40, 3, 3], [1, 15, 41, 5, 5], [2, 23, 43, 4, 3]]) {
    const own = i => P.zones[i]?.home === unit, room = P.zones[wc];
    const entry = w.doors.find(d => d.kind === 'front' && own(d.a));
    const start = side(entry, .34), y = entry.y, uses = F.uses.filter(u => u.unit === unit);
    privateRooms(house, id, unit);
    assert.equal(room.name, 'wc');
    assert.equal(room.wins.length, 3);
    assert.equal(P.tastes[unit].people, residents);
    assert.equal(uses.filter(u => u.kind === 'sleep').reduce((n, u) => n + u.places, 0), beds);
    assert(w.doors.some(d => d.a === wc && d.b === entry.a && d.w >= .77));
    assert.deepEqual(uses.filter(u => u.room === wc && u.kind === 'wash').map(u => u.piece).sort(), ['basin', 'toilet']);
    const door = w.doors.find(d => d.a === bath && d.b === entry.a);
    assert(door, id + '/' + bath + ' bathroom behind a bedroom');
    const wet = uses.filter(u => u.room === bath && u.kind === 'wash');
    assert.deepEqual(wet.map(u => u.piece).sort(), ['basin', 'toilet', 'tub']);
    const before = side(door, -.345), after = side(door, .28);
    privateTrip(w, i => i === entry.a, start, before, y, id + ' entrance hall');
    privateTrip(w, i => i === entry.a || i === bath, before, after, y, id + ' bath threshold');
    for (const u of wet)
      privateTrip(w, i => i === bath, after, u.at.map(v => v / 1000), y, id + '/' + bath + ' ' + u.piece);
    for (const u of uses.filter(u => u.room === wc || u.kind === 'sleep' || u.kind === 'cook')) {
      const end = u.at.map(v => v / 1000), tag = id + '/' + u.room + ' ' + u.piece;
      assert.equal(w.free(...end, y, .24)?.room, u.room, tag);
      privateTrip(w, i => own(i) && (i === u.room || P.zones[i].name !== 'wc'), start, end, y, tag);
    }
  }
}
console.log('Three bay WCs and three full bathrooms are accessible from private halls.');

// The lift used to leave just a 30 mm throat between the bedroom
// entrance and the bed on four floors. The lower hall also stopped
// at the core, leaving its second bedroom and rear bath unreachable.
function liftWing(house, w) {
  const { P, W, F } = house, { rect, levels } = P.lift;
  assert.equal(levels.length, 5);
  assert.equal(P.doors.filter(d => d.kind === 'front' || d.kind === 'street').length, 17);
  assert(rect[2] - rect[0] >= 1950 && rect[3] - rect[1] >= 1450);
  liftStops(house, w);
  for (const k of levels) {
    const stair = P.zones.find(z => z.k === k && z.home < 0 && z.use === 'stair');
    assert.equal(stair.b[3], rect[1]);
  }
  for (const [unit, people, wins, count] of [[2, 2, 13, 11], [5, 3, 10, 10], [8, 3, 11, 7], [11, 3, 12, 7], [14, 3, 9, 7]]) {
    privateRooms(house, 692, unit);
    const own = i => P.zones[i]?.home === unit, rooms = P.zones.filter(z => own(z.id));
    assert.equal(P.tastes[unit].people, people);
    assert(own(spotOf(house, { home: unit }, place, w).room));
    assert.equal(rooms.reduce((n, z) => n + z.wins.length, 0), wins);
    // The windowed court stays outside the shell on every floor.
    assert(rooms.every(z => overlap(z.loops, [-6970, 14010, -300, 17670]) < .001));
    const entry = w.doors.find(d => d.kind === 'front' && own(d.a)), start = side(entry, .345);
    const uses = F.uses.filter(u => u.unit === unit && !u.on && /^(wash|cook|sleep)$/.test(u.kind));
    assert(uses.length >= count);
    if (unit === 2) {
      assert(uses.some(u => u.piece === 'washer' && P.zones[u.room].name === 'laundry'));
      // The second bedroom now opens on the long side of the hall,
      // leaving the cross passage to the bath and family room clear.
      const back = rooms.find(z => z.name === 'bed' && z.b[1] >= 17670);
      const door = P.doors.find(d => d.a === back.id);
      assert(door.fit.leaf && door.p[0] === back.b[0] && door.q[0] === back.b[0] && door.w >= 820);
      const end = P.doors.find(d => own(d.a) && P.zones[d.a].name === 'family');
      assert(end.fit.leaf && end.fit.two && end.fit.into === end.a);
      const coat = rooms.find(z => z.name === 'closet');
      const storage = F.pieces.filter(p => p.room === coat.id && /^(rail|shelf)$/.test(p.kind));
      assert(storage.filter(p => p.kind === 'rail').length >= 2 && storage.some(p => p.kind === 'shelf'));
      for (const p of storage)
        uses.push({ room: coat.id, piece: p.kind, at: p.at.map((v, j) => v + p.n[j] * (p.d / 2 + 300)) });
    } else {
      // Check both shoulders in the return, even where a low radiator
      // fits below the window. This also checks the bend into the room.
      const bed = rooms.find(z => z.name === 'bed' && z.liftLane);
      const gate = w.doors.find(d => d.a === bed.id);
      assert(F.pieces.some(p => p.room === bed.id && p.kind === 'dresser'));
      const front = P.doors[entry.id];
      if (unit === 14) assert(front.fit.leaf && front.fit.two && front.fit.into === entry.a);
      const x = rect[2] / 1000 + .47, y = (rect[3] + 95 + 14010) / 2000;
      const bend = [[gate.at[0], y], [x, y], [x, y - .7]];
      for (const path of [bend, bend.slice().reverse()]) for (let j = 1; j < path.length; j++) {
        const [u, v] = path[j], p = w.walk(...path[j - 1], bed.y, u, v, .30);
        assert(Math.hypot(p.x - u, p.z - v) < .004, 'narrow return to bedroom ' + bed.id);
      }
      if (unit === 5) assert(F.pieces.some(p => p.room === bed.id && p.kind === 'radiator' && p.w >= 900));
    }
    assert.equal(uses.filter(u => u.kind === 'sleep').reduce((n, u) => n + u.places, 0), 4);
    for (const room of rooms.filter(z => z.name === 'bed' || z.name === 'hall'))
      assert.equal(W.get(room.id).loops.length, 1, 'room split by a shaft');
    const fridge = F.pieces.find(p => own(p.room) && p.kind === 'fridge');
    uses.push({ room: fridge.room, piece: 'fridge', at: fridge.at.map((v, j) => v + fridge.n[j] * (fridge.d / 2 + 320)) });
    for (const u of uses) {
      const tag = '692/' + u.room + ' ' + u.piece, end = u.at.map(v => v / 1000);
      const gate = w.doors.find(d => d.a === u.room);
      assert.equal(w.free(...end, entry.y, .24)?.room, u.room, tag);
      const path = gate?.b === entry.a ? [start, side(gate, -.32), side(gate, .28), end] : [start, end];
      // A single en suite is reached through the matching bedroom.
      const direct = i => own(i) && (i === entry.a || i === u.room || gate?.b === i && P.zones[u.room].name === 'bath');
      for (let j = 1; j < path.length; j++)
        privateTrip(w, direct, path[j - 1], path[j], entry.y, tag);
    }
  }
}

// In one flat the only bath wrapped around the stair. In the other
// its long return was too narrow even for the pantry it became.
for (const [id, unit, count, people, bath, sleeping] of [
  [246, 0, 2, 1, 5, [6]], [692, 12, 15, 2, 139, [140, 144, 152]]
]) {
  const house = layout(all[id], openings(all[id]), known[id]), { P, F } = house;
  const w = new Ways(ways(house)), own = i => P.zones[i]?.home === unit;
  privateRooms(house, id, unit);
  assert.deepEqual(P.lack, []);
  assert.equal(P.homes.length, count);
  assert.equal(P.tastes[unit].people, people);
  assert(own(spotOf(house, { home: unit }, place, w).room));
  const entry = w.doors.find(d => d.kind === 'front' && own(d.a)), start = side(entry, .34), y = entry.y;
  const uses = F.uses.filter(u => u.unit === unit && !u.on && /^(sleep|wash|cook)$/.test(u.kind));
  const beds = uses.filter(u => u.kind === 'sleep');
  assert.deepEqual(beds.map(u => u.room), sleeping);
  assert.equal(beds.reduce((n, u) => n + u.places, 0), 2 * sleeping.length);
  assert(w.doors.some(d => d.a === bath && d.b === entry.a && d.w >= .85));
  assert.deepEqual(uses.filter(u => u.room === bath).map(u => u.piece).sort(), ['toilet', 'tub', 'vanity']);
  const fridge = F.pieces.find(p => own(p.room) && p.kind === 'fridge');
  uses.push({ room: fridge.room, piece: 'fridge', at: fridge.at.map((v, j) => v + fridge.n[j] * (fridge.d / 2 + 320)) });
  if (id === 246) {
    assert(P.zones[6].area > 13 && P.zones[6].wins.length === 1);
    assert(w.doors.some(d => d.a === 6 && d.b === entry.a && d.w >= .85));
  } else {
    liftWing(house, w);
    const pantry = P.zones[194], shelves = F.pieces.filter(p => p.room === pantry.id && p.kind === 'shelf');
    assert(pantry.name === 'pantry' && shelves.length >= 2);
    assert(P.wets.get(pantry.k).includes(P.zones[bath]) && !P.wets.get(pantry.k).includes(pantry));
    for (const p of shelves) {
      const at = [300, 255, 340].map(d => p.at.map((v, j) => v + p.n[j] * (p.d / 2 + d)))
        .find(([x, z]) => w.free(x / 1000, z / 1000, y, .24)?.room === pantry.id);
      assert(at, 'blocked pantry shelf');
      uses.push({ room: pantry.id, piece: 'shelf', at });
    }
  }
  for (const u of uses) {
    const end = u.at.map(v => v / 1000), tag = id + '/' + u.room + ' ' + u.piece;
    assert.equal(w.free(...end, y, .24)?.room, u.room, tag);
    privateTrip(w, i => own(i) && (i === u.room || !/^(bed|guest|bath|pantry)$/.test(P.zones[i].name)), start, end, y, tag);
  }
}
console.log('Both private baths, four beds, pantry shelves and kitchen appliances passed.');

// Two halves of this bedroom met behind the shared stair, in a
// 316 mm strip under the back window. Use both bed approaches and
// the new laundry from inside the original apartment entrance.
{
  const id = 1925, house = layout(all[id], openings(all[id]), known[id]), { P, F } = house;
  const w = new Ways(ways(house)), own = i => P.zones[i]?.home === 0;
  privateRooms(house, id, 0);
  assert.equal(P.homes.length, 7);
  assert.equal(P.tastes[0].people, 4);
  assert(own(spotOf(house, { home: 0 }, place, w).room));
  const rooms = P.zones.filter(z => own(z.id));
  assert.equal(rooms.reduce((sum, z) => sum + z.wins.length, 0), 24);
  assert.deepEqual(rooms.filter(z => z.name === 'bed').map(z => z.wins.length), [4, 5]);
  const laundry = rooms.find(z => z.name === 'laundry');
  assert(laundry && F.pieces.some(p => p.room === laundry.id && p.kind === 'dryer'));
  const targets = F.uses.filter(u => u.unit === 0 && !u.on && /^(wash|cook|sleep)$/.test(u.kind));
  assert.equal(targets.length, 12);
  assert.deepEqual(targets.filter(u => u.kind === 'sleep').map(u => [u.room, u.places]), [[7, 2], [8, 2]]);
  assert(targets.some(u => u.room === laundry.id && u.piece === 'washer'));
  const entry = w.doors.find(d => d.kind === 'front' && own(d.a)), start = side(entry, .345);
  const first = w.doors.find(d => d.a === 7 && d.b === entry.a);
  const bend = [start[0], side(first, -.345)[1]];
  for (const u of targets) {
    const tag = id + '/' + u.room + ' ' + u.piece, end = u.at.map(v => v / 1000);
    const gate = w.doors.find(d => d.a === u.room && d.b === entry.a);
    assert(gate && (u.kind !== 'sleep' || gate.w >= .82), tag);
    assert.equal(w.free(...end, entry.y, .24)?.room, u.room, tag);
    const path = [start, ...(u.kind === 'sleep' ? [bend] : []), side(gate, -.345), side(gate, .28), end];
    for (let j = 1; j < path.length; j++)
      privateTrip(w, i => i === entry.a || i === u.room, path[j - 1], path[j], entry.y, tag);
  }
}
console.log('Both daylight bedrooms and all twelve private destinations around the shared stair passed.');
