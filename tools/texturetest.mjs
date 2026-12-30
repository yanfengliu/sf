// node tools/texturetest.mjs — the sign and reed shaders share their tables after upload.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Engine } from '../src/engine/renderer.js';
import T from '../src/world/buildings/type/metrics.js';
import { letters, lettersReady } from '../src/world/buildings/type/sheet.js';
import { Reeds } from '../src/world/ponds/reeds.js';
import { WIDE } from '../src/world/ponds/belts.js';

const original = { fetch, createImageBitmap: globalThis.createImageBitmap, OffscreenCanvas: globalThis.OffscreenCanvas, Worker: globalThis.Worker };
let closed = 0, fetched = 0, jobs = 0, worker;
try {
  globalThis.fetch = async name => {
    assert.equal(name, '/world/letters.avif'); fetched++;
    return { ok: true, blob: () => ({}) };
  };
  globalThis.createImageBitmap = () => ({ width: T.W, height: T.H, close() { closed++; } });
  globalThis.OffscreenCanvas = class {
    getContext() { return this; }
    drawImage() {}
    getImageData() {
      const data = new Uint8ClampedArray(T.W * T.H * 4);
      data[4] = 128; data[8] = 255; return { data };
    }
  };

  // The blank first picture can reach the card before the fetch resolves.
  const type = letters(), first = type.version;
  let disposals = 0;
  type.addEventListener('dispose', () => disposals++);
  type.onUpdate?.(type);
  assert.deepEqual(type.image.data, Uint8Array.of(0, 0));
  await lettersReady();
  assert.equal(letters(), type);
  assert.equal(disposals, 1);
  assert.equal(type.version, first + 1);
  assert.equal(type.image.data.length, T.W * T.H * 2);
  assert.deepEqual(type.image.data.slice(0, 6), Uint8Array.of(0, 0, 128, 128, 255, 255));
  assert.equal(closed, 1);

  globalThis.Worker = class {
    postMessage({ id, name, job }) {
      worker = this; jobs++;
      assert.equal(name, 'ponds.bin'); assert.equal(job, 'reeds');
      const tufts = new Float32Array(WIDE * 8);
      tufts.set([0, 0, -7, 0, 2, 1, 0, 0]);
      const out = { tufts, cells: Float64Array.of(0, 1, 0, 0, -7, 2, 2), n: 1 };
      queueMicrotask(() => this.onmessage({ data: { id, out } }));
    }
    terminate() {}
  };
  const gl = { fenceSync() {}, flush() {}, getSyncParameter: () => 1, SIGNALED: 1, deleteSync() {} };
  const uploads = [], r = {
    getContext: () => gl, compile: () => [], extensions: { has: () => false },
    getRenderTarget() {}, setRenderTarget() {}, render() {},
    initTexture(t) { uploads.push(t); t.onUpdate?.(t); }
  };
  const cams = [12, 60, 240, 650].map(d => new THREE.OrthographicCamera(-d, d, d, -d, 0.1, 2000));
  const opaque = new THREE.Scene(), casters = new THREE.Scene(), engine = { r, opaque, casters, scenes: [opaque, casters], h: 1080, shadows: { cams } };
  opaque.add(new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.ShaderMaterial({ uniforms: { tType: { value: type } } })));
  const reeds = new Reeds(engine);
  await reeds.open();
  const tuft = reeds.u.tTuft.value;
  assert.equal(tuft.image.data[2], -7);
  assert.equal(reeds.view.material.uniforms.tTuft.value, tuft);
  for (const g of reeds.casts) assert.equal(g.material.uniforms.tTuft.value, tuft);

  // Only the upload completion callback may release either buffer. Ordinary
  // draws and new shadow passes still need each group's changing list.
  Engine.prototype.send.call(engine);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 300);
  for (const visible of [true, false, true]) {
    camera.lookAt(0, 0, visible ? -1 : 1); camera.updateMatrixWorld();
    reeds.main(camera);
    assert.equal(reeds.view.visible, visible);
    for (const [i, cam] of cams.entries()) {
      reeds.shadow(cam, camera.position);
      assert.equal(reeds.casts[i].visible, i < 3);
    }
  }
  await Promise.all([lettersReady(), reeds.open()]);
  Engine.prototype.send.call(engine);
  assert.equal(fetched, 1); assert.equal(jobs, 1);
  for (const t of [type, tuft]) {
    assert.equal(uploads.filter(x => x === t).length, 1);
    assert.equal(t.image.data, null); assert.equal(t.onUpdate, null);
  }
  for (const g of [reeds.view, ...reeds.casts]) assert.equal(g.own.tList.value.image.data, g.list);

  // A stale image should be closed without replacing the blank texture.
  const bad = await import('../src/world/buildings/type/sheet.js?mismatch');
  globalThis.createImageBitmap = () => ({ width: T.W + 1, height: T.H, close() { closed++; } });
  const log = console.error, errors = [];
  try {
    console.error = (...args) => errors.push(args.join(' '));
    await bad.lettersReady();
  } finally { console.error = log; }
  assert.equal(closed, 2);
  assert.match(errors.join(' '), /letters\.avif/);
  assert.deepEqual(bad.letters().image.data, Uint8Array.of(0, 0));
} finally {
  clearTimeout(worker?.rest);
  for (const [key, value] of Object.entries(original)) if (value === undefined) delete globalThis[key]; else globalThis[key] = value;
}
console.log('Lettering and reed tables released once after upload. Reused both, kept camera and shadow draw lists.');
