// node tools/freewayworkertest.mjs
import assert from 'node:assert/strict';
import { grow } from '../src/world/freeways/index.js';

let failure, active, created = 0, stopped = 0;
const sent = [], oldDocument = globalThis.document, oldWorker = globalThis.Worker;
class Helper {
  constructor() {
    if (failure === 'create') throw Error(failure);
    assert(!active); active = this; created++;
  }
  postMessage({ url }) {
    if (failure === 'transfer') throw Error(failure);
    sent.push(url);
    queueMicrotask(() => {
      if (failure === 'lost') this.onmessageerror();
      else if (failure === 'script') this.onerror({ message: failure, preventDefault() {} });
      else this.onmessage({ data: failure === 'empty' ? {} : failure ? { error: failure } : { items: [], G: {} } });
      this.onmessage({ data: { error: 'late' } });
    });
  }
  terminate() { assert.equal(active, this); active = null; stopped++; }
}
try {
  globalThis.Worker = Helper; globalThis.document = { baseURI: 'https://sf.test/' };
  for (const [mode, reason] of [['create', /create/], ['transfer', /transfer/], ['lost', /unreadable/], ['script', /script/], ['empty', /incomplete/], ['file', /file/]]) {
    failure = mode;
    const early = grow(); assert.equal(grow(), early);
    await assert.rejects(early, reason);
    assert(!active); assert.equal(created, stopped);
  }
  failure = null;
  const ready = grow(); assert.equal(ready, grow());
  assert((await ready).G); assert.equal(grow(), ready);
  assert(!active); assert.equal(stopped, 6);
  assert.deepEqual(sent, Array(5).fill('https://sf.test/world/freeways.bin'));
  console.log('Freeway helper shared in-flight results, released every worker and retried failures on demand.');
} finally {
  if (oldWorker === undefined) delete globalThis.Worker; else globalThis.Worker = oldWorker;
  if (oldDocument === undefined) delete globalThis.document; else globalThis.document = oldDocument;
}
