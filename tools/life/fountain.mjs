// node tools/life/fountain.mjs [--dir folder]   after lanes.mjs and bikes.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { again, pack, unpack } from '../bake/pack.mjs';
import { BYHAND } from '../bake/ground/byhand.mjs';
import { passFountain } from '../bake/life/fountain.mjs';
import { Roads, Paths, TURN } from '../../src/world/life/roads.js';

const k = process.argv.indexOf('--dir'), dir = k > 0 ? process.argv[k + 1] : 'public/world/life';
const bytes = fs.readFileSync(path.join(dir, 'roads.bin')), items = await unpack(bytes), R = new Roads(items), B = new Paths(items);
assert.equal(R.mark(), R.stamp);
assert.equal(B.mark(), R.stamp);
assert.ok(B.bikes);
const copy = await again(bytes), before = pack(copy);
passFountain(R, copy);
assert.ok(Buffer.from(pack(copy)).equals(before), 'the packed lanes still need the island correction');
passFountain(R, copy);
assert.ok(Buffer.from(pack(copy)).equals(before), 'the correction moved a lane twice');

// Distance to the actual curb, in metres. Crossing the island counts as negative.
const ring = BYHAND.find(q => q.as === 'walk' && q.why.includes('Lotta')).ring;
function clear(x, z) {
  let min = Infinity, inside = false;
  for (let i = 0; i < ring.length; i++) {
    const [u, v] = ring[i], [a, b] = ring[(i + 1) % ring.length], dx = a - u, dz = b - v;
    if ((v > z) !== (b > z) && x < (z - v) * dx / dz + u) inside = !inside;
    const t = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz || 1)));
    min = Math.min(min, Math.hypot(x - u - t * dx, z - v - t * dz));
  }
  return inside ? -min : min;
}
function clearance(p) {
  let min = Infinity;
  for (let i = 1; i < p.n; i++) {
    const x = p.x[i - 1], z = p.z[i - 1], dx = p.x[i] - x, dz = p.z[i] - z;
    const n = Math.max(1, Math.ceil(100 * Math.hypot(dx, dz)));
    for (let j = 0; j <= n; j++) min = Math.min(min, clear(x + j / n * dx, z + j / n * dz));
  }
  // The nearest sample along a straight segment is at most half a centimetre away.
  return min - 0.005;
}
for (const [roads, label, margin, expected] of [
  [R, 'cars', 0.9, [[32894, 0, -1.3], [14406, 3, 4.1]]],
  [B, 'bicycles', 0.6, [[32894, 0, -0.1], [14406, 0, 4.5], [27946, 0, 4.8]]]
]) {
  let lanes = 0, turns = 0, other = 0, least = Infinity;
  const test = (p, name) => {
    const room = clearance(p);
    assert.ok(Number.isFinite(room) && room >= margin, label + ' ' + name + ' clearance ' + room.toFixed(3));
    least = Math.min(least, room);
  };
  for (const [l, i, m] of expected) {
    assert.ok(roads.lanes(l) > i && Math.abs(roads.off(l, i) - m) < 0.02);
    test(roads.lane(l, i), l + '/' + i);
  }
  for (let l = 0; l < 2 * roads.m; l++) {
    if (!roads.lanes(l) || !roads.corners(l).some(([x, z]) => Math.hypot(x - 1440, z - 1500) < 30)) continue;
    for (let i = 0; i < roads.lanes(l); i++) {
      test(roads.lane(l, i), l + '/' + i);
      lanes++;
      for (const m of roads.exits(l)) {
        const turn = roads.turn(l, m);
        if (turn === TURN.back) continue;
        const j = roads.onto(l, i, m), joint = l + '/' + i + ' to ' + m + '/';
        test(roads.curve(l, i, m, j), joint + j);
        turns++;
        // A driver waiting at a turn may enter the next clear lane.
        if (roads === R && (turn === TURN.left || turn === TURN.right)) {
          const spare = j + (turn === TURN.left ? 1 : -1);
          if (spare >= 0 && spare < roads.lanes(m)) {
            test(roads.curve(l, i, m, spare), joint + spare);
            other++;
          }
        }
      }
    }
  }
  assert.ok(lanes && turns);
  console.log(label, lanes, 'lanes,', turns, 'turns,', other, 'alternate turns, at least', Math.floor(least * 1000) / 1000, 'm clear');
}
console.log('turn order', R.stamp, 'unchanged after two passes');
