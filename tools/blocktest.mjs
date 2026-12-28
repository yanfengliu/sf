// node tools/blocktest.mjs
import assert from 'node:assert/strict';
import { packPrograms } from '../src/engine/blocks.js';

function driver({ extension = true, lost = false, fail = null } = {}) {
  const gl = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, LINK_STATUS: 3,
    getExtension(name) { assert.equal(name, 'KHR_parallel_shader_compile'); return extension ? { COMPLETION_STATUS_KHR: 4 } : null; },
    linked: [], flushed: 0, checked: 0,
    createProgram() { return { shaders: [], pending: true }; },
    createShader(kind) { return { kind }; },
    shaderSource(h, text) { h.text = text; },
    compileShader(h) { h.compiled = true; },
    attachShader(p, h) { assert.ok(h.compiled); p.shaders.push(h); },
    linkProgram(p) { this.linked.push(p); },
    flush() { this.flushed++; },
    isContextLost() { return lost; },
    getProgramParameter(p, key) {
      assert.equal(this.linked.length, 3);
      if (key === 4) {
        assert.ok(extension); assert.equal(this.flushed, 1);
        if (p.pending) { p.pending = false; return false; }
        p.ready = true; return true;
      }
      assert.equal(key, this.LINK_STATUS);
      if (extension) assert.ok(this.linked.every(q => q.ready));
      this.checked++;
      return p.shaders[1].text !== fail;
    },
    getProgramInfoLog() { return ''; },
    getAttachedShaders(p) { return p.shaders; },
    getShaderInfoLog(h) { return h.text === fail ? 'bad fragment' : ''; },
  };
  return gl;
}

const pack = gl => packPrograms(gl, 'vertex', 'colour', 'grey', 'alpha');
for (const extension of [true, false]) {
  const gl = driver({ extension }), programs = await pack(gl);
  assert.equal(gl.checked, 3); assert.equal(gl.flushed, +extension);
  assert.deepEqual(programs, gl.linked);
  assert.deepEqual(programs.map(p => p.shaders.map(h => h.text)), [['vertex', 'colour'], ['vertex', 'grey'], ['vertex', 'alpha']]);
  await assert.rejects(pack(driver({ extension, fail: 'grey' })), /bad fragment/);
}
const lost = driver({ lost: true });
await assert.rejects(pack(lost), /lost graphics context/);
assert.equal(lost.checked, 0);
console.log('Picture programs wait for completion, with errors and missing extensions handled.');
