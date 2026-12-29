// node tools/townworkertest.mjs
// Exercise the real block planner, with empty geometry and a helper we can fail.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { setImmediate as tick } from 'node:timers/promises';
const hooks = registerHooks({ load(url, ctx, next) {
  if (url.endsWith('/world/regions.js')) return { shortCircuit: true, format: 'module', source: 'export const marker = async () => r => r;' };
  return next(url, ctx);
} });
const { Town } = await import(pathToFileURL('src/world/town/index.js')); hooks.deregister();

let fail, auto;
const sent = [], errors = [], helpers = new Set();
class Helper {
  constructor() { if (fail === 'creation') throw Error(fail); helpers.add(this); }
  postMessage(d, transfer = []) {
    if (fail === 'send') throw Error(fail);
    if (d.grid) return;
    const msg = structuredClone(d, { transfer }); // retry needs a fresh slice
    if (d.T) { assert.equal(d.T.o.byteLength, 0); assert.equal(msg.T.o[0], 17); }
    const item = { ...msg, w: this }; sent.push(item); auto?.(item);
  }
  terminate() { assert(helpers.delete(this)); }
}
const eye = { x: 0, y: 0, z: 0 }, reply = (m, data) => m.w.onmessage({ data: { job: m.job, ...data } });
const done = m => reply(m, { cell: m.cell, house: m.house, lod: m.lod, g: { pos: new Float32Array(3), house: Uint32Array.of(0) } });
class Blocks extends Town {
  async lot() {}
  constructor() {
    super({});
    this.K = this.most = 1; this.engine = { finish() {} }; this.ballOf = () => [0, 0, 0, 1];
    this.far = { busy: () => false, turn() {} }; this.pages = { put: () => ({}), busy: () => false, show() {}, drop() {} };
    this.runs = [[0, 1]]; this.fine = [1]; this.ball = [0, 0, 0, 1];
    this.T = { from: 0 };
    for (const k of 'start rs rb o y m year rc use gar lot rd wc p k rise'.split(' ')) this.T[k] = new Uint8Array(8);
    this.T.o[0] = 17;
  }
  clean() { assert.equal(this.asked.size + this.jobs.size + this.ready.length, 0); for (const w of this.workers) assert.equal(w.jobs, 0); }
}
const log = console.error, previous = globalThis.Worker;
const limit = setTimeout(() => assert.fail('settle is blocked'), 4000);
try {
  console.error = (...m) => errors.push(m); globalThis.Worker = Helper;
  // A failed block with key 0, a busy retry, duplicate replies, then a
  // repeatedly broken house with key -1. The coarse walls remain.
  const t = new Blocks();
  t.begin(eye); const m = sent.at(-1);
  reply(m, { trouble: 'one house' }); assert.equal(m.w.jobs, 1);
  reply(m, { error: 'block' }); await tick(); t.clean();
  t.begin(eye); const retry = sent.at(-1); assert.notEqual(m.job, retry.job);
  t.begin(eye); assert.equal(sent.at(-1), retry);
  done(m); done(retry); done(retry); await tick(); assert.equal(t.ready.length, 1);
  t.far.busy = () => true; t.fetch(eye, 10); assert(t.asked.has(0));
  t.far.busy = () => false; t.fetch(eye, 10); t.clean();
  auto = d => queueMicrotask(() => reply(d, { error: 'bad detail' }));
  await t.settle(eye); await t.settle(eye); t.clean();
  assert.equal(sent.length, 4); assert.equal(t.held.get(0).lod[0], 2);
  auto = d => queueMicrotask(() => done(d));
  await t.settle({ ...eye, x: 100 }); assert.equal(t.held.get(0).lod[0], 1);
  await t.settle(eye); assert.equal(t.held.get(0).lod[0], 0); t.clean();
  auto = undefined;

  // One crashed worker owes both a nearby block and a distant share.
  // The second worker can still report its own share, no other reply.
  const v = new Blocks(); v.begin(eye); const bad = sent.at(-1);
  const rejected = assert.rejects(v.ask({ sections: [2] }), /stopped/); v.most = 2;
  const good = v.ask({ sections: [3] }), other = sent.at(-1);
  bad.w.onerror({ message: 'stopped', preventDefault() {} }); await rejected;
  assert(!helpers.has(bad.w)); assert.equal(v.asked.size, 0);
  done(bad); reply(other, { works: true }); assert((await good).works); v.clean();
  v.begin(eye); other.w.onmessageerror(); await tick(); v.clean();
  assert.equal(v.workers.length, 0); v.begin(eye); assert(!v.asked.size);
  v.begin({ ...eye, x: 2000 }); v.begin(eye); done(sent.at(-1)); await tick(); v.fetch(eye, 10); v.clean(); assert(v.held.has(0));

  const unreadable = new Blocks(); unreadable.begin(eye);
  const lost = sent.at(-1).w; lost.onmessage({ data: { broken: 'unreadable request' } }); await tick();
  unreadable.clean(); assert(!helpers.has(lost));

  for (fail of ['creation', 'send']) {
    const b = new Blocks();
    await b.settle(eye); b.clean(); assert(!b.held.size);
    await assert.rejects(b.ask({}), new RegExp(fail)); b.clean();
    const c = new Blocks(); c.grid = {};
    await assert.rejects(c.ask({}), new RegExp(fail)); c.clean(); assert(!c.workers.length);
  }
  // Failed southern shares are optional. The real more() catches their
  // rejection, ends awaited() and keeps the original city available.
  fail = undefined;
  const south = new Blocks(); south.lot = Town.prototype.lot; south.T.n = 1;
  south.whole = Promise.resolve(); south.tick = 1;
  const start = sent.length; auto = d => queueMicrotask(() => reply(d, { error: 'southern share' }));
  await south.settle({ ...eye, y: 2000 }); await south.awaited(); south.clean();
  assert.equal(sent.length - start, 2); assert.equal(south.T.n, 1);
  assert.equal(errors.at(-1)[0], '[houses] south of the city');
  assert.equal(errors.length, 12);
  console.log('Block and house retries, retained walls, crashes, stale replies, startup, transfers and southern failure passed.');
} finally {
  clearTimeout(limit); for (const w of helpers) w.terminate();
  console.error = log;
  if (previous === undefined) delete globalThis.Worker; else globalThis.Worker = previous;
}
