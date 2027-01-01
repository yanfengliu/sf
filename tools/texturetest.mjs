// node tools/texturetest.mjs — the sign, reed and street lamp shaders share their tables after upload.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Engine } from '../src/engine/renderer.js';
import { Lamps } from '../src/engine/lamps.js';
import { lampU } from '../src/engine/lamps.near.js';
import { AROUND, GRID } from '../src/engine/lamps.table.js';
import { frame } from '../src/engine/materials.js';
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

  // Shared by bars, interiors and street lights. The first user can upload
  // any one table. Heads and shadow slots must still be available to choose().
  const forward = engine.forward = new THREE.Scene();
  engine.shadows.lamp = new THREE.PerspectiveCamera();
  engine.camera = camera; engine.sky = {}; engine.aoB = {};
  const head = new Float32Array(2048 * 4);
  head.set([0, 8, -14]);
  const lamps = await new Lamps(engine, {
    n: 1, head, cell: new Uint32Array(GRID.n), list: new Uint16Array(2048),
    walls: new Uint16Array(2048), around: new Uint8Array(AROUND.n * 4),
  }).build();
  const u = lamps.pass.uniforms, slots = lamps.shade.slots.image.data;
  assert.equal(lampU.tLampCell, u.tLampCell);
  assert.equal(lampU.tLampList, u.tLampList);
  const maps = ['tLampCell', 'tLampList', 'tWalls', 'tAround'];
  for (const name of maps) {
    assert.equal(lamps.points.material.uniforms[name], u[name]);
    assert(u[name].value.image.data);
  }
  // A rail in daylight only needs the first two textures.
  const bar = new THREE.ShaderMaterial({ uniforms: { tLampCell: lampU.tLampCell, tLampList: lampU.tLampList } });
  opaque.add(new THREE.Mesh(new THREE.PlaneGeometry(), bar));
  Engine.prototype.send.call(engine);
  assert.equal(u.tLampCell.value.image.data, null);
  assert.equal(u.tLampList.value.image.data, null);
  assert(u.tWalls.value.image.data && u.tAround.value.image.data);
  engine.scenes.push(forward);
  const before = frame.uDusk.value;
  for (const dusk of [12, -5, 5, -9]) {
    frame.uDusk.value = dusk;
    Engine.prototype.send.call(engine);
    lamps.render(r, null);
    assert.equal(lamps.points.visible, dusk < -2.2);
    const eye = new THREE.Vector3(dusk > 0 ? 1000 : 0, 0, 0);
    lamps.shade.choose(eye, new THREE.Vector3(0, 0, -1));
    assert.deepEqual(lamps.shade.wait, dusk > 0 ? [] : [[8, 0]]);
  }
  frame.uDusk.value = before;
  for (const name of maps) {
    const t = u[name].value;
    assert.equal(uploads.filter(x => x === t).length, 1);
    assert.equal(t.image.data, null); assert.equal(t.onUpdate, null);
  }
  assert.equal(u.tHead.value.image.data, head);
  assert.equal(lamps.shade.head, head);
  assert.equal(lamps.shade.slots.image.data, slots);
  assert(slots.length);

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
console.log('Sign, reed and street light tables released once after upload. Camera and shadow updates kept working.');

// The library remembers how the upload switches of the graphics card stand (row alignment, flipping) and only touches them when it believes that they change. Whoever sets one behind its back makes a later texture with odd rows arrive empty, without a word: that was the black patch under the cat of the showcase film. Only files with a graphics context of their own may do it.
{ const fs = await import('node:fs'), own = new Set(['world/assets/folk/pictures.card.js', 'world/photos.card.js']), root = new URL('../src/', import.meta.url), wrong = fs.readdirSync(root, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('.js') && !own.has(f) && /\bgl\.pixelStorei\(/.test(fs.readFileSync(new URL(f, root), 'utf8')));
  assert.deepEqual(wrong, [], 'set upload switches with state.pixelStorei of the renderer'); console.log('Nobody sets the upload switches of the card behind the back of the library.'); }
