// node tools/streetloadtest.mjs — a packed street file can change helpers once.
import assert from 'node:assert/strict';
import { load } from '../src/world/load.js';

const idle = new Set(), jobs = [], workers = [], original = { Worker: globalThis.Worker, setTimeout, clearTimeout };
class Helper {
  constructor() { workers.push(this); }
  postMessage(message, transfer = []) {
    const data = structuredClone(message, { transfer });
    jobs.push({ worker: this, data });
  }
  answer(out, streets) {
    const id = jobs.findLast(j => j.worker === this).data.id;
    this.onmessage({ data: { id, out, streets } });
  }
  terminate() { this.retired = true; }
}
const street = () => load('streets.bin', 'streets'), yard = () => load('sheets/J3/yard.bin', 'lots'), rest = () => {
  for (const f of idle) f();
  idle.clear();
};
try {
  globalThis.Worker = Helper;
  globalThis.setTimeout = f => { idle.add(f); return f; };
  globalThis.clearTimeout = f => idle.delete(f);
  const bytes = Uint8Array.of(8, 13, 21).buffer, first = street();
  workers[0].answer(45, bytes);
  assert.equal(await first, 45);
  const other = load('lines.bin'), lots = yard();
  assert.equal(jobs[1].data.args, undefined);
  assert.equal(jobs[2].worker, workers[1]);
  assert.deepEqual([...new Uint8Array(jobs[2].data.args.streets)], [8, 13, 21]);
  assert.equal(bytes.byteLength, 0);
  workers[1].answer('yard'); workers[0].answer('lines');
  assert.deepEqual(await Promise.all([other, lots]), ['lines', 'yard']);
  const again = yard();
  assert.equal(jobs.at(-1).data.args?.streets, undefined);
  jobs.at(-1).worker.answer(null);
  await again;

  // Visiting another neighbourhood first must let the unused file go.
  const next = street();
  jobs.at(-1).worker.answer(46, Uint8Array.of(55).buffer);
  await next;
  rest();
  assert(workers.every(w => w.retired));
  const later = yard();
  assert.equal(jobs.at(-1).data.args?.streets, undefined);
  jobs.at(-1).worker.answer('after');
  assert.equal(await later, 'after');
} finally {
  rest();
  Object.assign(globalThis, original);
}
console.log('Street transfer, second visit and idle release passed.');
