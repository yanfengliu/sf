// The whole freeway system fades in together, including its shadows.
import assert from 'node:assert/strict';
import * as T from 'three';
import { Tiles, turns } from '../src/engine/batch.js';
import { Arrival } from '../src/world/freeways/index.js';
import { freeHoles } from '../src/world/freeways/hole.js';

const gl = { fenceSync() {}, flush() {}, SIGNALED: 1, getSyncParameter: () => 1, deleteSync() {} };
const material = () => new T.RawShaderMaterial({ uniforms: { tTurn: { value: null } } });
const sheet = freeHoles.tFreeCell;
for (const mode of ['frame', 'jump', 'initial']) {
  const engine = { opaque: new T.Scene(), casters: new T.Scene(), r: { compile: () => [], getContext: () => gl } };
  const entry = new Arrival(), stream = turns(engine), canvas = new EventTarget(), prior = sheet.value;
  if (mode === 'jump') await stream.open();
  const fade = { main: material(), shadow: material() }, full = { main: material(), shadow: material() };
  let retired = 0, freed = 0;
  for (const m of [fade.main, fade.shadow]) m.addEventListener('dispose', () => retired++);
  const add = (n, shadow) => {
    const geo = new T.BufferGeometry().setIndex(new T.BufferAttribute(new Uint32Array(n * 3), 1));
    const spans = { geo, start: Uint32Array.from({ length: n }, (_, i) => i * 3), count: new Uint32Array(n).fill(3) };
    const t = new Tiles(engine, fade, spans, new Float32Array(n * 4), { shadow, fixedBounds: true });
    entry.add(t, full);
    return t.meshes;
  };
  const [road, shade] = add(1100, true), [wire] = add(3, false);
  stream.add(entry);
  await stream.hurry(entry);
  assert(!road.visible && !shade.visible && !wire.visible);
  const cell = new Uint16Array([7]), above = new Uint16Array([12]);
  entry.show({ cell, above, tile: new Uint8Array(1), roof: new Uint16Array(1), high: 1, h: 1 }, canvas);
  assert(road.visible && shade.visible && wire.visible && stream.dissolving());
  const table = road.material.uniforms.tTurn.value;
  for (const mesh of [shade, wire]) assert.equal(mesh.material.uniforms.tTurn.value, table);
  assert.equal(table.image.data.length, 2048);
  assert(table.image.data.every(x => x === -1));
  table.addEventListener('dispose', () => freed++);
  if (mode === 'initial') engine.first = true;
  else {
    engine.dt = 0.1; stream.flush();
    assert(table.image.data.every(x => x === -0.75));
    assert.equal(sheet.value, prior);
    canvas.dispatchEvent(new Event('webglcontextlost'));
    assert.equal(freed, 1);
  }
  if (mode === 'jump') engine.finish();
  else { engine.dt = 0.31; stream.flush(); }
  assert(!stream.dissolving());
  assert.equal(road.material, full.main);
  assert.equal(shade.material, full.shadow);
  assert.equal(wire.material, full.main);
  assert.deepEqual([...sheet.value.image.data], [7, 12]);
  const opened = sheet.value;
  engine.finish(); stream.flush(); canvas.dispatchEvent(new Event('webglcontextlost'));
  assert.equal(sheet.value, opened);
  assert.equal(freed, mode === 'initial' ? 1 : 2);
  assert.equal(retired, 2);
  assert.equal(fade.main.uniforms.tTurn.value, null);
  assert.equal(fade.shadow.uniforms.tTurn.value, null);
}
console.log('Road and shadow arrive together, jump and release with the ground open.');
