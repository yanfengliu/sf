// node tools/heavy.mjs bake --as life --gb 2 -- node tools/life/poses.mjs [all]
// The helper and the page (for a still, or if a helper cannot open) must put exactly the same values into the table.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import fs from 'node:fs';
import { Worker as Thread, isMainThread, parentPort } from 'node:worker_threads';
import { inflateRawSync } from 'node:zlib';
import { Vector3 } from 'three';
import { unpack } from '../bake/pack.mjs';
import { Crowd } from '../../src/world/assets/folk/crowd.js';
import { Clips } from '../../src/world/assets/folk/motion.js';
import { ROW } from '../../src/world/assets/folk/pose.js';
import { Acts, sizes } from '../../src/world/assets/folk/act/index.js';
import { THINGS } from '../../src/world/assets/folk/things.js';
import { Distant } from '../../src/world/life/distant.js';
import { FRAMES, PER, SECOND } from '../../src/world/life/poses.js';
import { MOVES } from '../../src/world/life/styles.js';

if (!isMainThread) {
  globalThis.postMessage = (value, transfer) => parentPort.postMessage(value, transfer);
  await import('../../src/world/life/poses.worker.js');
  parentPort.on('message', data => globalThis.onmessage({ data }));
} else {
  const read = f => fs.readFileSync(new URL('../../public/world/folk/' + f + '.bin', import.meta.url));
  // Just the cast list. No need to bring the meshes, the textures or a graphics card into this check.
  const b = read('cast'), { items } = JSON.parse(inflateRawSync(b.subarray(12, 12 + b.readUInt32LE(4))));
  const [home] = await unpack(read('moves')), [more] = await unpack(read('moves2')), n = items.length, K = MOVES.length;
  const bodies = process.argv.includes('all') ? [...items.keys()] : [0, n >> 1, n - 1];
  function make() {
    const engine = { camera: { position: new Vector3(-7.15, 90.19, -49) } };
    const people = items.map(({ data, ...item }, k) => {
      const it = structuredClone(item);
      it.shape = Object.fromEntries(it.shapes.map((q, i) => [q.name, i]));
      return { id: it.id, k, it };
    });
    const A = { people, by: Object.fromEntries(people.map(v => [v.id, v])), things: Object.fromEntries(Object.keys(THINGS).map(id => [id, { id }])) };
    const crowd = Object.assign(Object.create(Crowd.prototype), { engine, A, M: new Clips(structuredClone(home)) });
    const basic = crowd.M.list.length, extra = structuredClone(more);
    crowd.M.join(new Clips(extra)); crowd.acts = new Acts(crowd, sizes(extra));
    const F = Object.assign(Object.create(Distant.prototype), {
      engine, people, crowd, basic, sits: true, asked: new Map(), cursor: Infinity, // only the movements we ask for
      atlas: new Uint16Array(ROW * PER * n * 2), tAtlas: { source: { dataReady: false }, addUpdateRange() {} }, ready: new Uint8Array(n * K), support: new Uint8Array(n * 4), gait: new Float32Array(n * 2).fill(1.3),
      thing: new Uint8Array(2 * SECOND), mode: new Uint8Array(2 * SECOND), club: new Uint8Array(2 * SECOND), goods: new Array(2 * SECOND)
    });
    for (const body of bodies) for (let m = 0; m < K; m++) F.ask(body, m, 0, 0);
    return F;
  }
  const page = make(), assisted = make();
  // An unreadable first reply must let the page take over every pending request.
  globalThis.sf = { ready: true };
  let stopped = 0;
  globalThis.Worker = class extends EventTarget {
    postMessage({ jobs }) { assert.ok(jobs.length); }
    terminate() { stopped++; }
  };
  page.sample(2);
  assert.ok(page.busy && page.helper && !page.local);
  page.helper.dispatchEvent(new Event('messageerror'));
  assert.equal(stopped, 1);
  assert.ok(page.local && !page.helper && !page.busy);
  assert.equal(page.asked.size, bodies.length * K);
  page.sample(1e9);
  // Send the real messages and transfer the real buffers across a thread boundary.
  globalThis.Worker = class extends Thread {
    addEventListener(name, listener) { this.on(name, listener); }
    constructor(url) {
      assert.match(url.pathname, /\/life\/poses\.worker\.js$/);
      super(new URL(import.meta.url));
      this.on('message', data => this.onmessage({ data }));
    }
  };
  try {
    assisted.sample(2);
    assert.ok(assisted.busy && assisted.helper && !assisted.tAtlas.source.dataReady);
    while (assisted.busy) {
      const [data] = await once(assisted.helper, 'message');
      assert.equal(data.error, undefined);
      assisted.sample(2);
      assert.ok(assisted.tAtlas.source.dataReady && assisted.tAtlas.needsUpdate);
    }
    assert.ok(!assisted.local);
    assert.ok(page.tAtlas.source.dataReady && page.tAtlas.needsUpdate);
    assert.equal(assisted.ready.reduce((sum, v) => sum + v, 0), bodies.length * K);
    for (const k of ['ready', 'gait', 'support', 'thing', 'mode', 'club', 'goods']) assert.deepEqual(assisted[k], page[k], k);
    for (const i of bodies) assert.deepEqual(assisted.people[i].fists, page.people[i].fists, items[i].id);
    assert.ok(Buffer.from(assisted.atlas.buffer).equals(Buffer.from(page.atlas.buffer)), 'movement matrices differ');
    console.log(bodies.length, 'bodies,', K * bodies.length, 'movements,', bodies.length * FRAMES.reduce((sum, count) => sum + count, 0), 'rows agree');
  } finally { await assisted.helper?.terminate(); }
}
