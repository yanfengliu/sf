// node regions/soma/entrances/check-picks.mjs
// Keep the visible entrances selectable without claiming houses across
// the road. Replay the geometry sent to both levels of the renderer.
import assert from 'node:assert/strict';
import { Recorder } from '../../../src/world/assets/landmarks/recorder.js';
import { Works } from '../../../src/world/assets/landmarks/stream.js';
import entries from './entries.js';
import { LIFTS, STATIONS, place } from './plan.js';

const picker = list => Works.prototype.find.call({ list }, () => null, q => q);
const hit = picker(entries);
let vertices = 0, flights = 0, lifts = 0;
for (const [id, stairs] of Object.entries(STATIONS)) {
  const w = entries.find(e => e.id === 'station-' + id);
  const lift = LIFTS[id];
  assert.equal(w.picks.length, stairs.length + Number(!!lift));
  const check = ([x, z], y, part) => {
    const q = hit({ x, y, z });
    assert.equal(q?.title, w.name);
    assert.deepEqual(q.pin, [x, y, z]);
    assert.equal(q.ring, part.ring);
    assert.equal(q.y0, part.base);
    assert.equal(q.y1, part.top);
    assert.equal(hit({ x, y: part.top + 0.01, z }), null);
    assert.equal(hit({ x, y: part.base - 0.01, z }), null);
  };
  for (const [i, e] of stairs.entries()) {
    check(place(e)(3, 0), e.y, w.picks[i]);
    flights++;
  }
  if (lift) {
    check(lift, lift[2] + 1.62, w.picks.at(-1));
    lifts++;
  }
  const draw = (await w.open()).default;
  const scan = (p, stride) => {
    for (let i = 0; i < p.length; i += stride) {
      const x = p[i], y = p[i + 1], z = p[i + 2];
      const q = hit({ x, y, z });
      assert.equal(q?.title, w.name, `${id} at ${x}, ${y}, ${z}`);
      vertices++;
    }
  };
  for (const near of [true, false]) {
    const record = new Recorder(near);
    draw(record, near);
    const d = record.single();
    scan(d.position, 3);
    if (d.lines) {
      scan(d.lines.A, 4);
      scan(d.lines.B, 4);
    }
  }
}

// The old station radius stretched across the street at Ellis. The
// separate entrance, corner door and upper windows must stay clear.
for (const [x, y, z] of [
  [1167.642, 13, 1730.898], [1170.385, 14, 1728.243], [1171.34, 14, 1734.308],
  [1170.424, 17.16, 1730.558], [1170.431, 19.73, 1730.415],
  [1160.665, 19.6, 1738.087], [1169.054, 19.61, 1722.787],
]) assert.equal(hit({ x, y, z }), null);

// The two larger plazas keep their shared ground-level target.
for (const id of ['sixteenth', 'twentyfourth']) {
  const w = entries.find(e => e.id === 'station-' + id);
  const [x, z] = w.at;
  const q = hit({ x, y: w.ground, z });
  assert.equal(q.title, w.name);
  assert.deepEqual(q.round, [x, z, w.r]);
  assert.equal(q.pin, undefined);
}
assert.ok(vertices > 50000);
console.log(`${flights} stairways and ${lifts} lifts, ${vertices} vertices and line ends checked`);
