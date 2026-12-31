// node tools/bake/interiors/check-worker.mjs
// Replay a fast trip away and back while the same worker still has
// drawings in flight. A helper sends nothing for a drop.
import assert from 'node:assert/strict';
import { Interiors } from '../../../src/world/interiors/index.js';

const saved = globalThis.Worker;
globalThis.Worker = class {
  postMessage() {}
  reply(data) { this.onmessage({ data }); }
};
try {
  const I = Object.assign(Object.create(Interiors.prototype), {
    jobs: 0, houses: new Map(), queue: [], asks: new Map(),
    stock: { rec: () => ({ y: 1 }), known: () => null }, openings: { tell() {} }
  });
  const w = I.hire(), i = 3, id = 24;
  const request = { i, id, part: 0, lod: 1 };
  const plan = { i, rooms: [{ id, h: 3, parts: [[0, 1, 0, 2]], wins: [] }] };
  I.start(i, w);
  w.reply(plan);
  I.ask(w, request);
  w.postMessage({ i, drop: 1 });
  I.houses.delete(i);
  I.start(i, w);
  const h = I.houses.get(i);
  w.reply({ ...request, c: {} });
  assert.equal(h.rooms, null);
  assert.equal(I.queue.length, 0);
  // Discard an entire old plan as well. Its room numbers could agree.
  I.start(i, w);
  w.reply(plan);
  assert.equal(I.houses.get(i).rooms, null);
  w.reply(plan);
  const p = I.houses.get(i).rooms.get(id).parts[0], c = { lod: 1 };
  p.asked = 1;
  I.ask(w, request);
  w.reply({ ...request, c });
  assert.equal(p.asked, -1);
  assert.equal(I.queue.length, 1);
  assert.equal(I.queue[0][0], p);
  assert.equal(I.queue[0][1], c);

  let found;
  I.asks.set(7, s => { found = s; });
  I.ask(w, { i, ask: 7 });
  const other = I.hire();
  I.start(i, other);
  w.reply({ i, ask: 7, spot: {} });
  assert.equal(found, null);
  assert.equal(I.asks.size, 0);
  other.reply(plan);
  assert.equal(I.jobs + other.jobs + w.jobs + other.line.length + w.line.length, 0);
  console.log('Late parts, replacement plan, current drawing and helper change passed.');
} finally {
  if (saved === undefined) delete globalThis.Worker;
  else globalThis.Worker = saved;
}
