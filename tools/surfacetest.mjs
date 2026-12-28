// Paint each tile once, keep both output arrays, release only temporary resources.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Pass } from '../src/engine/common.js';
import { surfaces, SURF_SIZE } from '../src/world/surfaces.js';
import { BARK, BARKS, bakeBark } from '../src/world/assets/trees/bark.js';
import { ArrayRT } from '../src/world/assets/trees/leaves.js';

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
console.log(`${SURF_SIZE.length} finishes and ${BARKS.length} kinds of bark painted once, both arrays complete, temporary resources released`);
