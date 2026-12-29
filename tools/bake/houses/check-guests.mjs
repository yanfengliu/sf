// node tools/bake/houses/check-guests.mjs
// Synthetic crossing. No city packs, schedule playback, renderer or clock.
import assert from 'node:assert/strict';
import { Doors, leaves } from '../../../src/world/buildings/swing.js';
import { Hinges, hinges } from '../../../src/world/interiors/hinges.js';
function add(street, i = 1, x = 0, opts = {}) {
  street.come('t' + i, { town: i }, [{
    no: 2, kind: 'home', a: [x - 0.475, 0], b: [x + 0.475, 0],
    n: [0, 1], w: 0.95, y0: 13, y1: 15.08, out: 1, hinge: 0, leaves: 1,
    gate: { a: [x - 0.61, 1.28], b: [x + 0.61, 1.28], y0: 13.05, y1: 15.54, leaves: 1 },
    ...opts,
  }]);
  return street.houses.get('t' + i)[0];
}
const street = new Doors(), d = add(street);
const hung = [{ door: 6, mark: 13, x: d.a[0], z: 0, y0: 13, y1: 15.08 }];
const h = { doors: new Map([[2, 6]]), rooms: new Map([[0, { slot: 1, hung }]]) };
const H = new Hinges({ stock: { of: () => 1 }, houses: new Map([[1, h]]) }, street);
const visit = (a, b) => street.guest(0.004, 12.99, 0.346, a, b);
const advance = () => { street.update(1 / 60); H.update(1 / 60); };
const flush = () => { if (street.endGuests()) H.syncStreet(); };
const near = (a, b) => assert(Math.abs(a - b) < 1e-6, a + ' != ' + b);
for (const [start, end, expected] of [[1, 4, 0], [0.475, 3, 0.5], [0, 3, 1], [-2, 1, 1], [-3.35, -0.35, 1], [-3.975, -0.975, 0.5], [-4.6, -1.6, 0], [-2, 1, 1]]) {
  advance();
  visit(start, end);
  flush();
  near(d.open, expected);
  assert(!street.mine.size && !d.to && !d.v);
  if (expected) {
    near(d.inner[13], d.parts[0][2] * expected);
    near(hinges.uHung.value[2], d.inner[13]);
    assert.equal(leaves.uLeaves.value, 2);
    for (let j = 0; j < 2; j++) near(leaves.uLeaf.value[j * 8 + 2], d.parts[j][2] * expected);
  }
}
for (let i = 0; i < 60; i++) {
  advance();
  visit(i % 2 ? 0.475 : -3, i % 2 ? 3 : 0);
  visit(i % 2 ? -3 : 0.475, i % 2 ? 0 : 3);
  flush();
  near(d.open, 1);
}
advance(); flush(); near(d.open, 0);
advance(); flush(); assert.equal(street.open_.size, 0);
for (const p of [[0, 13, 0], [0, 13.25, 0.35], [-0.12, 13, 0.35], [NaN, 13, 0.35]]) assert(!street.guest(...p, 0, 2));
for (const extra of [{ out: 0 }, { gate: null }, { kind: 'shop' }]) {
  add(street, 2, 3, extra);
  assert(!street.guest(3, 13, 0.35, 0, 2));
  street.gone('t2');
}
add(street, 2);
assert(!visit(0, 2));
street.gone('t2');
assert(visit(0, 2)); flush();
street.pass(0, 13, 0.6);
assert(street.mine.has(d));
advance(); flush(); near(d.open, 1);
street.pass(0, 13, 5);
advance(); flush();
assert(d.open > 0.99 && d.open < 1);
street.gone('t1');
assert(!d.open && !street.open_.size && !visit(0, 1));
// Crossing a second doorway after the player's tick must preserve the motion
// of a door inside the building, including both angles held by the shader.
add(street);
const inner = { door: 7, mark: 14, x: 1, z: 1, y0: 13, y1: 15, rest: 0, sense: 1, vx: 1, vz: 0 };
hung.push(inner);
assert(H.turn(1, 7, 1));
for (let i = 0; i < 18; i++) {
  advance();
  const before = H.open(1, 7), k = (hinges.uHungs.value - 1) * 12;
  const pose = hinges.uHung.value.slice(k, k + 12);
  assert.notEqual(pose[2], pose[3]);
  if (i % 3) visit(i % 3 === 1 ? .4 : .2, 1);
  flush();
  near(H.open(1, 7), before);
  const j = (hinges.uHungs.value - 1) * 12;
  assert.deepEqual(hinges.uHung.value.slice(j, j + 12), pose);
  if (i % 3) {
    near(hinges.uHung.value[2], leaves.uLeaf.value[2]);
    near(hinges.uHung.value[3], leaves.uLeaf.value[3]);
  }
}
// A player can operate another door after streaming but before the draw.
assert(street.open(add(street, 2, 3), 1, true));
visit(-1, 0);
flush();
assert(leaves.uLeaf.value.every(Number.isFinite));
street.gone('t2');
street.gone('t1');
// The player and guest approaching the same door in a single frame.
const shared = add(street);
street.open(shared);
advance();
const last = leaves.uLeaf.value[2];
advance();
visit(0.94, 3);
flush();
near(leaves.uLeaf.value[3], last);
near(hinges.uHung.value[3], last);
street.gone('t1');
const all = Array.from({ length: 9 }, (_, i) => add(street, i, i * 2));
for (let i = 0; i < 9; i++) assert.equal(street.guest(i * 2, 13, 0.35, 0, 2), i < 8);
flush();
assert.equal(leaves.uLeaves.value, 16);
assert(street.open(all[8]));
advance();
near(all[0].open, 0);
assert(all[8].open > 0);
assert.equal(leaves.uLeaves.value, 16);
assert(leaves.uLeaf.value.every(Number.isFinite));
const scrub = new Doors();
for (let i = 0; i < 35; i++) {
  add(scrub, i, i * 5);
  assert(scrub.guest(i * 5, 13, 0.35, -1, 2));
  scrub.endGuests();
  assert.equal(leaves.uLeaves.value, 2);
  assert.equal(scrub.open_.size, 1);
}
scrub.endGuests();
assert.equal(leaves.uLeaves.value, 0);
// A short private flight is the only point authorized to open its plain
// front door. Nearby homes, stacked flats and ordinary contacts stay shut.
const stepped = new Doors(), plain = { out: 0, gate: undefined };
const front = add(stepped, 1, 0, plain), other = add(stepped, 2, 0.9, plain);
add(stepped, 3, 0, { ...plain, y0: 16 });
const caller = (x, y = 13) => stepped.guest(x, y, 0.355, -0.5, 2, true);
assert(!stepped.guest(0, 13, 0.35, -0.5, 2));
assert(!caller(0.04) && !caller(0, 13.04));
for (const extra of [{ out: 1 }, { gate: d.gate }, { leaves: 2 }, { kind: 'shop' }]) {
  add(stepped, 4, 3, { ...plain, ...extra });
  assert(!caller(3));
  stepped.gone('t4');
}
add(stepped, 4, 0.01, plain);
assert(!caller(0.005));
stepped.gone('t4');
assert(caller(0.005, 13.01));
stepped.endGuests();
near(front.open, 1);
near(other.open, 0);
assert.equal(leaves.uLeaves.value, 1);
near(leaves.uLeaf.value[2], front.parts[0][2]);
stepped.endGuests();
near(front.open, 0);
stepped.gone('t1');
assert(!caller(0));
console.log('Marked flight, distinct sill, ambiguous and unrelated doors, unmarked entrances stay shut');
console.log('Simultaneous crossing, seek, hold, close, reload, visitor priority, both motion angles, 16 leaf slots');
