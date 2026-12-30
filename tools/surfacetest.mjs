// Paint each tile once, keep both output arrays, release only temporary resources.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Pass } from '../src/engine/common.js';
import { surfaces, SURF_SIZE } from '../src/world/surfaces.js';
import { BARK, BARKS, bakeBark } from '../src/world/assets/trees/bark.js';
import { ArrayRT, bakeLeaves } from '../src/world/assets/trees/leaves.js';
import { FOLIAGE } from '../src/world/assets/trees/foliage-specs.js';
import { TreeLib } from '../src/world/assets/trees/draw.js';

function recorder() {
  const draws = [], materials = new Set(), disposed = new Set(), mips = [];
  let target, layer, bound;
  const gl = {
    SIGNALED: 1, fenceSync() {}, flush() {}, getSyncParameter: () => 1, deleteSync() {},
    generateMipmap() { mips.push(bound); }
  };
  const engine = { r: {
    getContext: () => gl, properties: new Map(),
    state: { bindTexture(_, t) { bound = t; }, unbindTexture() { bound = null; } },
    compile(scene) {
      const m = scene.children[0].material;
      materials.add(m); this.properties.set(m, {});
      m.addEventListener('dispose', () => disposed.add(m));
      return [m];
    },
    setRenderTarget(t, z) {
      target = t; layer = z;
      if (!t || this.properties.has(t.texture)) return;
      t.addEventListener('dispose', () => disposed.add(t));
      for (const texture of t.textures) this.properties.set(texture, { __webglTexture: texture });
    },
    render(scene) {
      const m = scene.children[0].material, u = m.uniforms;
      if (m.name === 'bark-paint') assert.equal(u.uOctaves.value, 5);
      draws.push({ name: m.name, target, layer, mip: target.texture.generateMipmaps,
        tile: m.defines.LAYER, part: u.uOut?.value, style: m.defines.STYLE, seed: u.uSeed?.value, rough: u.uRough?.value });
    }
  } };
  const done = (tmp, count) => {
    assert.equal(target, null); assert.equal(materials.size, count);
    assert.deepEqual(disposed, new Set([tmp, ...materials])); assert.equal(Pass.all.size, 0);
  };
  return { engine, draws, mips, done };
}

{
  const { engine, draws, done } = recorder(), result = surfaces(engine), n = SURF_SIZE.length;
  await Promise.all(engine.baking);
  assert.equal(surfaces(engine), result); assert.equal(draws.length, 3 * n);
  const [tmp, a, b] = draws.slice(0, 3).map(q => q.target);
  assert.equal(tmp.texture.internalFormat, 'RGBA32UI'); assert.equal(tmp.texture.type, THREE.UnsignedIntType);
  for (const [t, map] of [[a, result.tSurfA], [b, result.tSurfN]]) {
    assert.equal(map.value, t.texture); assert.equal(t.depth, n);
    assert.equal(t.texture.type, THREE.UnsignedByteType);
  }
  for (let i = 0; i < n; i++) {
    const [paint, colour, normal] = draws.slice(3 * i, 3 * i + 3);
    assert.deepEqual([paint.name, paint.target, paint.tile], ['surfaces', tmp, i]);
    for (const [q, t, part] of [[colour, a, 0], [normal, b, 1]]) {
      assert.deepEqual([q.name, q.target, q.layer, q.part, q.mip], ['surfaces-n', t, i, part, i === n - 1]);
    }
  }
  done(tmp, n + 1); a.dispose(); b.dispose();
}

{
  const { engine, draws, mips, done } = recorder(), result = await bakeBark(engine, ArrayRT), tmp = draws[0].target;
  assert.equal(result.depth, BARKS.length); assert.equal(draws.length, 2 * BARKS.length);
  assert.deepEqual(mips, result.textures);
  for (const [i, name] of BARKS.entries()) {
    const [paint, relief] = draws.slice(2 * i, 2 * i + 2), { style, rough } = BARK[name];
    assert(rough >= 0 && rough <= 1);
    assert.deepEqual([paint.name, paint.target, paint.style, paint.seed], ['bark-paint', tmp, style, i]);
    assert.deepEqual([relief.name, relief.target, relief.layer, relief.rough], ['bark-relief', result, i, rough]);
  }
  done(tmp, 1 + new Set(BARKS.map(k => BARK[k].style)).size); result.dispose();
}
{
  const { engine, draws, mips, done } = recorder(), r = engine.r;
  Object.assign(r, { getClearColor: c => c, getClearAlpha: () => 0, setClearColor() {}, clear() {} });
  const { near, far, species } = await bakeLeaves(engine, { plane: FOLIAGE.plane });
  const tmp = draws[0].target, { sets, shoots } = species.plane;
  assert.equal(tmp.textures.length, 3);
  assert(sets[0].leaves.length && shoots[0].cards.length);
  for (const [name, target] of [['leaf-down', near], ['shoot-down', far]]) {
    const layers = draws.filter(d => d.name === name && d.target === target).map(d => d.layer);
    assert.deepEqual(layers, Array.from({ length: target.depth }, (_, i) => i));
  }
  assert.deepEqual(mips, [...near.textures, ...far.textures]);
  done(tmp, 4); near.dispose(); far.dispose();
}
{
  const { engine, draws, mips, done } = recorder(), lib = new TreeLib(engine), r = engine.r;
  lib.models = [[0, 1, 3], [1, 2, 3]].map((kinds, at) => ({
    at, id: 'plane', g: { low: 1 }, H: 8, R: 3, S: { fol: 'plain' },
    lods: kinds.map((kind, i) => ({ row: at * 3 + i, kind, quads: 1, count: kind ? 6 : 12 }))
  }));
  const bark = new THREE.BoxGeometry();
  lib.wood = { geo: bark, start: new Uint32Array(6), count: new Uint32Array(6).fill(bark.index.count) };
  lib.leaves = { species: { plain: { spec: { leaf: {} } } } };
  lib.many = options => options;
  const leaf = lib.shared().leaf.geo, render = r.render, before = [bark.index, bark.attributes.position, leaf.index];
  let retired = 0;
  Object.assign(r, { getClearColor: c => c, getClearAlpha: () => 0, setClearColor() {}, clear() {} });
  r.render = scene => {
    if (scene.children[0].material.name === 'tree-capture') {
      assert.deepEqual(scene.children.map(o => o.geometry.index), [bark.index, leaf.index]);
      for (const { geometry: g } of scene.children) {
        assert.equal(g.instanceCount, 36);
        g.addEventListener('dispose', () => {
          assert.equal(g.index, null);
          assert.deepEqual(Object.keys(g.attributes), ['aI0', 'aI1', 'aI2']);
          retired++;
        });
      }
    } else {
      const { tA, tB } = scene.children[0].material.uniforms;
      assert.deepEqual([tA.value, tB.value], draws[0].target.textures);
    }
    render.call(r, scene);
  };
  await lib.capture();
  const tmp = draws[0].target;
  assert.equal(tmp.textures.length, 2); assert.equal(retired, 4);
  assert.deepEqual(draws.map(d => d.target), [tmp, lib.imp, tmp, lib.imp]);
  assert.deepEqual([draws[1].layer, draws[3].layer], [0, 1]);
  assert.deepEqual(mips, lib.imp.textures);
  const { tImpA, tImpB } = lib.impMat.uniforms;
  assert.deepEqual([tImpA.value, tImpB.value], mips);
  assert.deepEqual([bark.index, bark.attributes.position, leaf.index], before);
  done(tmp, 4);
  lib.imp.dispose(); lib.tImp.dispose(); bark.dispose(); leaf.dispose();
}
console.log(`${SURF_SIZE.length} finishes and ${BARKS.length} kinds of bark painted once, two tree captures, both arrays complete, temporary resources released`);
