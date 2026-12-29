// Shader preflight can overlap other requests or lose its context between polls.
import assert from 'node:assert/strict';
import { ahead } from '../src/engine/shaders.js';
import { setImmediate as turn } from 'node:timers/promises';
import { built, compiled } from '../src/engine/common.js';

// Only the first batch of one-use textures can be released. Garden
// paint and streamed materials may return at a later camera position.
{
  const painters = ['surfaces', 'surfaces-n', 'bark-paint', 'bark-relief', 'leaf-photo', 'shoot-photo', 'tree-capture'];
  const list = [...painters, 'garden-photo', 'garden-bake', 'house', 'grown-turn'].map(n => ({ n, d: {}, v: [0], f: [0] }));
  const freed = [], engine = { r: { compile(scene) {
    for (const o of scene.children) o.material.addEventListener('dispose', () => freed.push(o.material.name));
  } } };
  const batch = () => ahead(engine, { lines: ['void main() {}'], list }, () => true);
  const a = batch(), b = batch();
  assert.deepEqual(freed, []);
  a.painted(); a.painted();
  assert.deepEqual(freed, painters);
  b.painted();
  assert.deepEqual(freed, [...painters, ...painters]);
}

const native = setTimeout, polls = [];
const step = async () => {
  await turn();
  const todo = polls.splice(0);
  assert(todo.length, 'no fence pending');
  for (const run of todo) run();
  await turn();
};
function renderer() {
  const handles = new Set(), order = [];
  let lost = false, sent = 0;
  const gl = {
    SIGNALED: 1, SYNC_STATUS: 2, SYNC_GPU_COMMANDS_COMPLETE: 3,
    isContextLost: () => lost,
    fenceSync(what, flags) {
      assert.equal(what, this.SYNC_GPU_COMMANDS_COMPLETE); assert.equal(flags, 0); assert(!lost);
      handles.add(++sent); return sent;
    },
    flush() {},
    getSyncParameter(s, k) { assert(!lost && handles.has(s)); assert.equal(k, this.SYNC_STATUS); return this.SIGNALED; },
    deleteSync(s) { assert(handles.delete(s)); },
  };
  const r = { info: { render: { frame: 0 } }, properties: new Map(), getContext: () => gl, compile: scene => scene.mats };
  function give(m, name, retries = 0) {
    r.properties.set(m, { currentProgram: { isReady() { assert(!lost); order.push(name); return retries-- <= 0; } } });
    return m;
  }
  return { gl, r, handles, order, give, sent: () => sent, lose() { lost = true; },
    restore() { lost = false; handles.clear(); r.properties = new Map(); } };
}

try {
  globalThis.setTimeout = run => polls.push(run);
  const a = renderer(), b = renderer();
  const x = a.give({}, 'first'), y = a.give({}, 'last', 1), gone = a.give({}, 'removed');
  const requests = [compiled(a.r, { scene: { mats: [x, gone, y] } }),
    built(a.r, [a.give({}, 'other')]), built(b.r, [b.give({}, 'independent')])];
  a.r.properties.set(gone, {});
  await step();
  assert.deepEqual([a.sent(), b.sent()], [3, 1]); // two requests and one retry on a
  await step(); await Promise.all(requests);
  assert.deepEqual(a.order, ['last', 'other', 'last', 'first']);
  assert.deepEqual(b.order, ['independent']);

  const old = built(a.r, [x]);
  await turn(); a.lose(); a.restore(); a.give(x, 'returned');
  await step(); await old;
  assert.equal(a.order.at(-1), 'returned');
  const pending = built(a.r, [x]);
  a.lose(); await step(); a.restore(); a.give(x, 'back');
  await step(); await pending;
  assert.equal(a.order.at(-1), 'back');

  const failure = new Error('submission failed'), flush = a.gl.flush;
  a.gl.flush = () => { throw failure; };
  await assert.rejects(built(a.r, [x]), failure);
  a.gl.flush = flush;
  const retry = built(a.r, [x]); await step(); await retry;
  assert.equal(polls.length + a.handles.size + b.handles.size, 0);
} finally {
  globalThis.setTimeout = native;
}
console.log('Shader checks passed with retries, failed submissions and restored contexts.');
