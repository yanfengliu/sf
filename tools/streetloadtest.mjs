// node tools/streetloadtest.mjs — ground files go straight to their helpers, and the packed street file changes hands once.
import assert from 'node:assert/strict';
import { load } from '../src/world/load.js';

const idle = new Set(), jobs = [], workers = [], original = { Worker: globalThis.Worker, fetch, setTimeout, clearTimeout };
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
  const downloaded = Uint8Array.of(8, 13, 21).buffer;
  let url;
  globalThis.fetch = async name => {
    url = name;
    return { ok: true, headers: new Headers(), arrayBuffer: async () => downloaded };
  };
  const first = street();
  assert.equal(url, '/world/streets.bin');
  assert.equal(workers.length, 1);
  await new Promise(setImmediate);
  assert.equal(downloaded.byteLength, 0);
  const bytes = jobs[0].data.packed;
  assert.deepEqual([...new Uint8Array(bytes)], [8, 13, 21]);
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

  // Hand the other two large files over once as well, without changing job arguments.
  const ground = [], paths = [];
  globalThis.fetch = async name => {
    paths.push(name);
    const data = Uint8Array.of(11, 15, paths.length).buffer;
    ground.push(data);
    return { ok: true, headers: new Headers(), arrayBuffer: async () => data };
  };
  const layers = ['land', 'roads'].map(job => load(job + '.bin', job, { args: { kind: job } }));
  assert.deepEqual(paths, ['/world/land.bin', '/world/roads.bin']);
  await new Promise(setImmediate);
  assert(ground.every(b => !b.byteLength));
  jobs.slice(-2).forEach(({ worker, data }, i) => {
    assert.deepEqual([...new Uint8Array(data.packed)], [11, 15, i + 1]);
    assert.deepEqual(data.args, { kind: data.job });
    worker.answer(data.job);
  });
  assert.deepEqual(await Promise.all(layers), ['land', 'roads']);
  const plain = load('roads.bin');
  assert.equal(jobs.at(-1).data.packed, undefined);
  jobs.at(-1).worker.answer('plain');
  assert.equal(await plain, 'plain');
  assert.equal(paths.length, 2);

  // Keep the opening lettering in the same queue and unpack it on the helper.
  const letters = load('decals.bin');
  await new Promise(setImmediate);
  assert.equal(paths.at(-1), '/world/decals.bin');
  assert.equal(ground.at(-1).byteLength, 0);
  assert.equal(jobs.at(-1).data.job, 'plain');
  assert.deepEqual([...new Uint8Array(jobs.at(-1).data.packed)], [11, 15, 3]);
  jobs.at(-1).worker.answer('lettering');
  assert.equal(await letters, 'lettering');
  globalThis.fetch = async () => new Response('<html>', { headers: { 'content-type': 'text/html' } });
  const retried = load('decals.bin');
  await new Promise(setImmediate);
  assert.equal(jobs.at(-1).data.packed, undefined);
  jobs.at(-1).worker.answer('retried');
  assert.equal(await retried, 'retried');

  // A failed early download goes through the helper's ordinary fetch.
  globalThis.fetch = async () => { throw new Error('connection interrupted'); };
  const next = street();
  await new Promise(setImmediate);
  assert.equal(jobs.at(-1).data.packed, undefined);
  jobs.at(-1).worker.answer(46, Uint8Array.of(55).buffer);
  await next;
  // Visiting another neighbourhood first must let the unused file go.
  rest();
  assert(workers.every(w => w.retired));

  // A late download may not reach a failed helper or start a second job.
  let finish;
  globalThis.fetch = () => new Promise(ok => { finish = ok; });
  const lost = assert.rejects(street(), /startup failure/), n = jobs.length;
  workers.at(-1).onerror({ message: 'startup failure' });
  await lost;
  finish(new Response(Uint8Array.of(76)));
  await new Promise(setImmediate);
  assert.equal(jobs.length, n);
  const later = yard();
  assert.equal(jobs.at(-1).data.args?.streets, undefined);
  jobs.at(-1).worker.answer('after');
  assert.equal(await later, 'after');
  rest();

  // Occupy every helper and leave one request waiting. A broken worker must
  // reject only its own request and a new one must start the waiting work.
  const from = jobs.length, batch = [];
  for (let i = 0; i < 32; i++) {
    batch.push(load('test-' + i + '.bin'));
    if (jobs.length === from + i) break;
  }
  assert.equal(jobs.length - from, batch.length - 1);
  const broken = jobs[from].worker, error = assert.rejects(batch[0], /intentional failure/);
  broken.onerror({ message: 'intentional failure' });
  await error;
  assert.equal(jobs.length - from, batch.length, 'a replacement helper should start immediately');
  assert(broken.retired);
  assert.notEqual(jobs.at(-1).worker, broken);
  broken.onmessage?.({ data: { id: jobs[from].data.id, out: 'late' } });
  jobs.slice(from + 1).forEach(({ worker }, i) => worker.answer(i));
  assert.deepEqual(await Promise.all(batch.slice(1)), batch.slice(1).map((_, i) => i));
  const idleWorker = jobs.at(-1).worker, before = idle.size;
  idleWorker.onerror({ message: 'idle failure' });
  assert(idleWorker.retired);
  assert.equal(idle.size, before - 1);
  rest();
  assert(workers.every(w => w.retired));
} finally {
  rest();
  Object.assign(globalThis, original);
}
console.log('Early street download, transfer, fallback, idle release and helper replacement passed.');
