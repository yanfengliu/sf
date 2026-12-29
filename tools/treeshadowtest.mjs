// node tools/heavy.mjs gpu --as lead -- node tools/treeshadowtest.mjs
// Compare real packed trees on a color-backed sheet and on a depth-only sheet.
// Include alpha cutouts, pruning, different light directions and a redraw after loss.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { gMaterial } from '../src/engine/materials.js';
import { EXT } from '../src/engine/batch.js';
import { IMP_V, IMP_S } from '../src/world/assets/trees/shaders.js';
import { pack } from '../src/world/assets/trees/table.js';

const shadow = gMaterial({ name: 'tree-impostor', vert: IMP_V, frag: 'void main() {}', shadowFrag: IMP_S }).shadow;
assert(!/\bout\s+vec4\s+\w+\s*;/.test(IMP_S), 'A color output forces a second compile on the depth-only atlas');
const words = new Uint32Array(24), floats = new Float32Array(words.buffer);
for (let i = 0; i < 3; i++) pack(words, floats, 8 * i, { x: (i - 1) * 0.75, y: 0, z: 0.2 * i, yaw: 0.4 * i, sx: 0.87, sy: 0.94, hue: 0.1, value: 1, model: 0, seed: 0.4, lopped: i * 0.12, lo: i ? 0x16fc5 : 0, hi: 0 });

async function compare({ vertex, fragment, extension, trees }) {
  const canvas = document.createElement('canvas'), gl = canvas.getContext('webgl2', { antialias: false, depth: false });
  const w = 203, h = 139, fb = gl.FRAMEBUFFER, flat = gl.TEXTURE_2D, layers = gl.TEXTURE_2D_ARRAY;
  const expect = (ok, reason) => { if (!ok) throw Error(reason); };
  const first = [];
  let compared = 0;
  function redraw() {
    const multi = gl.getExtension('WEBGL_multi_draw'), clip = gl.getExtension('EXT_clip_control');
    if (clip) clip.clipControlEXT(clip.LOWER_LEFT_EXT, clip.ZERO_TO_ONE_EXT);
    const program = (v, f) => {
      const p = gl.createProgram();
      for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, '#version 300 es\n' + text); gl.compileShader(s);
        expect(gl.getShaderParameter(s, gl.COMPILE_STATUS), gl.getShaderInfoLog(s));
        gl.attachShader(p, s); gl.deleteShader(s);
      }
      gl.linkProgram(p); expect(gl.getProgramParameter(p, gl.LINK_STATUS), gl.getProgramInfoLog(p));
      return p;
    };
    const define = '#define SHADOW 1\n', v = define + (multi ? extension : '') + vertex;
    const depth = program(v, define + fragment);
    const color = program(v, define + fragment.replace('void main()', 'out vec4 tint; void main()').replace(/}\s*$/, ' tint = vec4(1.0); }'));
    const read = program('void main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }',
      'precision highp float; precision highp int; uniform highp sampler2D tex; out uint bits; void main() { bits = floatBitsToUint(texelFetch(tex, ivec2(gl_FragCoord.xy), 0).r); }');
    function image(unit, target, width, height, internal, type, format, data = null) {
      const t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(target, t);
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, target === flat ? gl.NEAREST : gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, target === flat ? gl.NEAREST : gl.LINEAR);
      gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (target === flat) gl.texImage2D(target, 0, internal, width, height, 0, format, type, data);
      else { gl.texImage3D(target, 0, internal, width, height, 1, 0, format, type, data); gl.generateMipmap(target); }
      return t;
    }
    image(0, flat, 2, 1, gl.RGBA32F, gl.FLOAT, gl.RGBA, new Float32Array([0.05, 0.65, 0.74, 1, 0.7, -1, 1, 0.5]));
    image(1, flat, 6, 1, gl.RGBA32UI, gl.UNSIGNED_INT, gl.RGBA_INTEGER, new Uint32Array(trees));
    image(2, flat, 1, 1, gl.R32UI, gl.UNSIGNED_INT, gl.RED_INTEGER, new Uint32Array(1));
    const a = new Uint8Array(96 * 96 * 4), b = a.slice();
    for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) {
      const k = (y * 96 + x) * 4, alpha = Math.min(255, Math.max(0, 230 * (7.6 - Math.hypot(x % 16 - 7.5, y % 16 - 7.5))));
      a.set([35, 87, 34, alpha], k); b.set([0.36 * alpha, 0.75 * alpha, (0.38 + 0.2 * Math.sin(y)) * alpha, 0.3 * alpha], k);
    }
    for (const [unit, pixels] of [[3, a], [4, b]]) image(unit, layers, 96, 96, gl.RGBA8, gl.UNSIGNED_BYTE, gl.RGBA, pixels);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), gl.STATIC_DRAW);
    const atlas = gl.createFramebuffer(), out = gl.createFramebuffer();
    const d = image(5, flat, w, h, gl.DEPTH_COMPONENT16, gl.UNSIGNED_SHORT, gl.DEPTH_COMPONENT);
    const c = image(6, flat, w, h, gl.R8, gl.UNSIGNED_BYTE, gl.RED);
    gl.bindFramebuffer(fb, out);
    gl.framebufferTexture2D(fb, gl.COLOR_ATTACHMENT0, flat, image(7, flat, w, h, gl.R32UI, gl.UNSIGNED_INT, gl.RED_INTEGER), 0);
    gl.bindFramebuffer(fb, atlas); gl.framebufferTexture2D(fb, gl.DEPTH_ATTACHMENT, flat, d, 0);
    gl.viewport(0, 0, w, h); gl.clearDepth(0); gl.depthFunc(gl.GREATER);
    for (let i = 0; i < 3; i++) for (const [p, attachment] of [[color, c], [depth, null], [depth, c]]) {
      gl.bindFramebuffer(fb, atlas); gl.framebufferTexture2D(fb, gl.COLOR_ATTACHMENT0, flat, attachment, 0);
      const buffer = attachment ? gl.COLOR_ATTACHMENT0 : gl.NONE, on = p === color;
      gl.drawBuffers([buffer]); gl.readBuffer(buffer); gl.colorMask(on, on, on, on);
      expect(gl.checkFramebufferStatus(fb) === gl.FRAMEBUFFER_COMPLETE, 'Incomplete sheet');
      gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(p);
      const loc = key => gl.getUniformLocation(p, key);
      ['tImp', 'tTree', 'tList', 'tImpA', 'tImpB'].forEach((name, unit) => gl.uniform1i(loc(name), unit));
      gl.uniformMatrix4fv(loc('viewMatrix'), false, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
      gl.uniformMatrix4fv(loc('projectionMatrix'), false, [0.72, 0, 0, 0, 0, 1, 0, 0, 0, 0, -0.04, 0, 0, 0, 0.63, 1]);
      gl.uniform3f(loc('uCam'), 0, 0, 120); gl.uniform4f(loc('uBeam'), 0.5 - i * 0.36, 0.5, 0.708, 0);
      gl.uniform4f(loc('uLod'), 25, 80, 250, 0.1); gl.uniform1f(loc('uFarS'), i === 1 ? 70 : 0);
      gl.uniform1f(loc('uDeep'), 0.05); gl.uniform1f(loc('uPix'), 0.001);
      if (multi && i !== 2) multi.multiDrawElementsInstancedWEBGL(gl.TRIANGLES, new Int32Array([6]), 0, gl.UNSIGNED_SHORT, new Int32Array([0]), 0, new Int32Array([3]), 0, 1);
      else gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, 3);
      gl.bindFramebuffer(fb, out); gl.colorMask(true, true, true, true); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(read); gl.uniform1i(gl.getUniformLocation(read, 'tex'), 5); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const pixels = new Uint32Array(w * h);
      gl.readPixels(0, 0, w, h, gl.RED_INTEGER, gl.UNSIGNED_INT, pixels);
      expect(gl.getError() === gl.NO_ERROR, 'Tree draw failed');
      if (!first[i]) {
        expect(pixels.some(v => v) && pixels.some(v => !v), 'Missing trees or cutouts');
        first[i] = pixels;
      } else {
        expect(pixels.every((v, j) => v === first[i][j]), 'Tree shadow depth changed');
        compared += pixels.length;
      }
    }
  }
  redraw();
  const loss = gl.getExtension('WEBGL_lose_context');
  if (loss) {
    const event = type => new Promise(ok => canvas.addEventListener(type, e => { e.preventDefault(); ok(); }, { once: true }));
    const down = event('webglcontextlost'); loss.loseContext(); await down;
    await new Promise(ok => setTimeout(ok, 50));
    const back = event('webglcontextrestored'); loss.restoreContext(); await back; redraw();
  }
  return { restored: !!loss, compared };
}

let browser, context, timer;
try {
  browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--sf-fast-startup=treeshadow-' + process.pid] });
  context = await browser.newContext();
  const p = await context.newPage(), errors = [];
  timer = setTimeout(() => p.close().catch(() => {}), 60000);
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' || /GL_INVALID|INVALID_OPERATION/.test(m.text())) errors.push(m.text()); });
  const result = await p.evaluate(compare, { vertex: shadow.vertexShader, fragment: shadow.fragmentShader, extension: EXT, trees: [...words] });
  assert.deepEqual(errors, []);
  console.log('Tree shadows matched on both targets.', result);
} finally {
  clearTimeout(timer);
  try { await context?.close(); } finally { await browser?.close(); }
}
