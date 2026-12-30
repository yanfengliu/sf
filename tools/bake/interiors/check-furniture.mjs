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
const stats = { sites: 0, beds: 0, places: 0, fixtures: 0, noSide: 0, noFront: 0, tight: 0, blocked: 0 };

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

for (const i of sites) {
  const house = layout(all[i], openings(all[i]), known[i]);
  const { P, F } = house, w = new Ways(ways(house));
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
      stats.places += p.places;
      if (!room) stats.noSide++;
    } else {
      stats.fixtures++;
      if (!room) stats.noFront++;
    }
    const tight = !free(...q.at), blocked = tight && !free(...q.at, BODY);
    if (tight) stats.tight++;
    if (blocked) stats.blocked++;
    if (details && (tight || !room)) console.log(label, { room, tight, blocked });
  }
  if (++stats.sites % 5 === 0) global.gc?.();
}
console.log(stats);
// Fixed sample. Track the unresolved cases, including those where
// turning the shoulders would still leave insufficient room.
assert.equal(stats.sites, 200);
assert(stats.beds > 2500 && stats.places > 5000 && stats.fixtures > 4700);
assert(stats.noSide <= 26 && stats.noFront <= 101, 'lost an approach');
assert(stats.tight <= 150 && stats.blocked <= 29, 'lost a standing position');
