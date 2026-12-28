// Both beaches draw the same program, with their own time, height and shore table.
import assert from 'node:assert/strict';
import { Surf } from '../src/world/surf.js';

const marks = [], r = {
  properties: new Map(),
  compile(scene) {
    const m = scene.children[0].material;
    this.properties.set(m, {});
    return [m];
  },
  getContext: () => ({ SIGNALED: 1, fenceSync() {}, flush() {}, getSyncParameter: () => 1, deleteSync() {} })
};
const camera = { position: { x: -540, z: 1032 } }, scene = { r, camera, water: { add(mesh) { marks.push(mesh); } } };
const water = { u: {}, beach(i, b) { marks.push([i, b.mesh.material.uniforms.uLastRow.value]); } };
function coast(n, high, place) {
  const at = new Float32Array(n * 4), bed = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) at.set([0, i * 8, -1, 0], i * 4);
  const data = { at: { array: at }, bed: { array: bed } };
  const b = new Surf(scene, water, { n, step: 8, high, data }, place);
  const { uLastRow, uAlong, uSurf, tRow } = b.mesh.material.uniforms;
  assert.equal(uLastRow.value, n - 1);
  assert.equal(b.mesh.material.uniforms.uSamples.value, 4);
  assert.equal(tRow.value.image.width, n);
  assert.equal(tRow.value.image.height, 2);
  assert.deepEqual(tRow.value.image.data.subarray(0, n * 4), at);
  assert.deepEqual(tRow.value.image.data.subarray(n * 4), bed);
  assert.deepEqual(uAlong.value.toArray().slice(2), [(n - 1) * 8, 8]);
  b.update(47103.75);
  assert.deepEqual(uSurf.value.toArray(), [-11.25, -11.25, 4095, high]);
  b.update(47104);
  assert.deepEqual(uSurf.value.toArray(), [0, .25, 0, high]);
  assert.equal(uAlong.value.y, 5.6);
  return b;
}
const long = coast(1035, 1, 0), short = coast(130, .58, 1);
const a = long.mesh.material, b = short.mesh.material;
assert.equal(a.vertexShader, b.vertexShader);
assert.equal(a.fragmentShader, b.fragmentShader);
assert.deepEqual(a.defines, b.defines);
assert.notEqual(a.uniforms.tRow.value, b.uniforms.tRow.value);
assert.notEqual(a.uniforms.uSurf.value, b.uniforms.uSurf.value);
await short.open();
await long.open();
assert.deepEqual(marks, [[1, 129], short.mesh, [0, 1034], long.mesh]);
if (process.argv.includes('--gpu')) await checkRows(short);
for (const q of [long, short]) {
  q.mesh.geometry.dispose();
  q.mat.main.dispose();
  q.mat.shadow.dispose();
  q.u.tRow.value.dispose();
}
console.log('One surf program for both beaches, separate tables and clocks across a reset.');

// node tools/heavy.mjs gpu --as lead -- node tools/surftest.mjs --gpu
async function checkRows(b) {
  const { chromium } = await import('playwright');
  let browser, context, timer;
  try {
    browser = await chromium.launch({ headless: true, channel: 'chromium', args: ['--sf-surf-test', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
    context = await browser.newContext();
    const page = await context.newPage();
    timer = setTimeout(() => { void page.close().catch(() => {}); }, 60000);
    const g = b.mesh.geometry, u = b.u;
    const result = await page.evaluate(({ vertex, table, at, along, surf, samples, rows }) => {
      const gl = document.createElement('canvas').getContext('webgl2');
      const p = gl.createProgram();
      function shader(type, source) {
        const s = gl.createShader(type);
        gl.shaderSource(s, '#version 300 es\n#define NOISE 1\n' + source);
        gl.compileShader(s);
        gl.attachShader(p, s);
        gl.deleteShader(s);
      }
      shader(gl.VERTEX_SHADER, vertex);
      shader(gl.FRAGMENT_SHADER, 'precision highp float; out vec4 color; void main() { color = vec4(1.0); }');
      gl.transformFeedbackVaryings(p, ['vWorld', 'vN', 'vA'], gl.INTERLEAVED_ATTRIBS);
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      gl.useProgram(p);
      const loc = k => gl.getUniformLocation(p, k);
      gl.uniform4fv(loc('uSurf'), surf);
      gl.uniform4fv(loc('uAlong'), along);
      gl.uniform3f(loc('uCam'), -540, 180, 1032);
      gl.uniform1i(loc('uSamples'), samples);
      gl.uniform1f(loc('uLastRow'), table.length / 8 - 1);
      gl.uniform1i(loc('tRow'), 1);
      for (const unit of [0, 1]) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        if (unit) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, table.length / 8, 2, 0, gl.RGBA, gl.FLOAT, new Float32Array(table));
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      const i = gl.getAttribLocation(p, 'aC');
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(at), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 0, 0);
      const count = at.length / 4, stride = 10, a = new Float32Array(rows * count * stride);
      const out = gl.createBuffer();
      gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, out);
      gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, a.byteLength, gl.DYNAMIC_READ);
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, out);
      gl.enable(gl.RASTERIZER_DISCARD);
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArraysInstanced(gl.POINTS, 0, count, rows);
      gl.endTransformFeedback();
      gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, a);
      let seams = 0, bad = 0, low = Infinity, high = -Infinity;
      for (let k = 0; k < a.length; k += stride) {
        const s = a[k + 7];
        low = Math.min(low, s);
        high = Math.max(high, s);
        if (!(Math.abs(Math.hypot(a[k + 3], a[k + 4], a[k + 5]) - 1) < .001)) bad++;
        if (k >= count * stride && k / stride % 2 === 0) {
          for (let j = 0; j < stride; j++) if (a[k + j] !== a[k + j - (count - 1) * stride]) seams++;
        }
      }
      return { gl: gl.getError(), finite: a.every(Number.isFinite), bad, seams, low, high };
    }, {
      vertex: b.mesh.material.vertexShader, table: Array.from(u.tRow.value.image.data), at: Array.from(g.attributes.aC.array),
      along: u.uAlong.value.toArray(), surf: u.uSurf.value.toArray(), samples: u.uSamples.value, rows: g.instanceCount
    });
    assert.deepEqual(result, { gl: 0, finite: true, bad: 0, seams: 0, low: 0, high: b.long });
    console.log('All Baker Beach normals are finite and adjoining strips meet at both ends.');
  } finally {
    clearTimeout(timer);
    try { await context?.close(); } finally { await browser?.close(); }
  }
}
