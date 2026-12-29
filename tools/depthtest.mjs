// node tools/heavy.mjs gpu --as freeways -- node tools/depthtest.mjs
// Render one sheet beside a conventional target, then copy only its depth.
// Serve all modules in memory so no city download or permanent server is needed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

async function check() {
  const T = await import('three'), { depthSheet } = await import('/common.js');
  const r = new T.WebGLRenderer({ depth: false, reversedDepthBuffer: true }), gl = r.getContext();
  const w = 193, h = 127, near = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
  const bits = new T.WebGLRenderTarget(w, h, { ...near, depthBuffer: false, format: T.RedIntegerFormat, type: T.UnsignedIntType });
  const scene = new T.Scene(), cam = new T.OrthographicCamera(), plane = new T.PlaneGeometry(2, 2);
  const make = (fragmentShader, opts) => {
    const material = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position, 1.0); }', fragmentShader: 'precision highp float; precision highp int; ' + fragmentShader, ...opts });
    const mesh = new T.Mesh(plane, material); mesh.frustumCulled = false;
    return mesh;
  };
  const draw = make('out vec4 c; void main() { if (gl_FragCoord.x < 17.0) discard; gl_FragDepth = dot(gl_FragCoord.xy, vec2(0.003, 0.001)); c = vec4(1.0); }');
  const read = make('uniform highp sampler2D d; out uint c; void main() { c = floatBitsToUint(texelFetch(d, ivec2(gl_FragCoord.xy), 0).r); }', { depthTest: false, depthWrite: false, uniforms: { d: { value: null } } });
  // Distant landmarks ask for a linearly filtered comparison, including samples
  // between bright and shaded texels. Read the fractional result bit for bit.
  const filtered = make('uniform highp sampler2DShadow d; out uint c; void main() { vec2 p = gl_FragCoord.xy; c = floatBitsToUint(texture(d, vec3((p + vec2(0.25, 0.75)) / vec2(textureSize(d, 0)), dot(p, vec2(0.003, 0.001)) + 0.0015))); }', { depthTest: false, depthWrite: false, uniforms: { d: { value: null } } });
  const sheet = (type, shadow = false) => {
    const t = new T.WebGLRenderTarget(w, h, { ...near, format: T.RedFormat });
    t.depthTexture = new T.DepthTexture(w, h, type);
    if (shadow) {
      t.depthTexture.minFilter = t.depthTexture.magFilter = T.LinearFilter;
      t.depthTexture.compareFunction = T.GreaterEqualCompare;
    }
    return t;
  };
  const paints = (t, mesh) => { scene.add(mesh); r.setRenderTarget(t); r.render(scene, cam); scene.remove(mesh); };
  const sample = t => {
    const mesh = t.depthTexture.compareFunction ? filtered : read;
    mesh.material.uniforms.d.value = t.depthTexture;
    paints(bits, mesh);
    const a = new Uint32Array(w * h);
    gl.readPixels(0, 0, w, h, gl.RED_INTEGER, gl.UNSIGNED_INT, a);
    return a;
  };
  function expect(ok, message) { if (!ok) throw Error(message); }
  const fb = t => r.properties.get(t).__webglFramebuffer;
  const attr = (slot, name) => gl.getFramebufferAttachmentParameter(gl.FRAMEBUFFER, slot, name);
  function compare(type, fallback = false, shadow = false) {
    const a = sheet(type, shadow), b = sheet(type, shadow), set = r.setRenderTargetFramebuffer;
    try {
      paints(a, draw);
      r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(bits));
      try { if (fallback) r.setRenderTargetFramebuffer = undefined; depthSheet(r, b); }
      finally { r.setRenderTargetFramebuffer = set; }
      expect(gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) === fb(a) && gl.getParameter(gl.READ_FRAMEBUFFER_BINDING) === fb(bits), 'Lost the previous framebuffers');
      const handle = fb(b), depth = r.properties.get(b.depthTexture).__webglTexture;
      depthSheet(r, b); paints(b, draw);
      expect(fb(b) === handle && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE, 'Incomplete or replaced sheet');
      expect(attr(gl.COLOR_ATTACHMENT0, gl.FRAMEBUFFER_ATTACHMENT_OBJECT_TYPE) === (fallback ? gl.TEXTURE : gl.NONE), 'Wrong color attachment');
      expect(attr(gl.DEPTH_ATTACHMENT, gl.FRAMEBUFFER_ATTACHMENT_DEPTH_SIZE) === (type === T.FloatType ? 32 : 16), 'Wrong depth precision');
      const x = sample(a), y = sample(b);
      expect(x.some(v => v !== x[0]) && y.every((v, i) => v === x[i]), 'Shadow changed');
      if (shadow) expect(new Float32Array(x.buffer).some(v => v > 0 && v < 1), 'No filtered comparisons');
      r.setRenderTarget(a); r.clear(false, true, false);
      r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(b));
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
      r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(a));
      expect(sample(a).every((v, i) => v === x[i]), 'Depth copy changed');
      r.setRenderTarget(null); b.dispose();
      expect(!gl.isFramebuffer(handle) && !gl.isTexture(depth) && !r.properties.has(b), 'Sheet still allocated');
    } finally { r.setRenderTarget(null); a.dispose(); b.dispose(); }
  }
  const disposeProbe = () => { draw.material.dispose(); read.material.dispose(); filtered.material.dispose(); plane.dispose(); bits.dispose(); };
  const event = name => new Promise((ok, no) => {
    const timer = setTimeout(() => no(Error(name)), 10000);
    r.domElement.addEventListener(name, () => { clearTimeout(timer); ok(); }, { once: true });
  });
  try {
    r.setRenderTarget(bits); r.setRenderTarget(null);
    for (const type of [T.FloatType, T.UnsignedShortType]) for (const fallback of [false, true]) compare(type, fallback);
    for (const fallback of [false, true]) compare(T.FloatType, fallback, true);
    expect(r.info.memory.textures === 1 && gl.getError() === gl.NO_ERROR, 'Leaked resources or graphics error');
    const loss = gl.getExtension('WEBGL_lose_context');
    if (!loss) return false;
    const old = sheet(T.FloatType);
    try {
      depthSheet(r, old); paints(old, draw); const x = sample(old); r.setRenderTarget(null);
      // Keep the depth sheet across the loss. The test meshes and readback
      // target can be re-uploaded from their source data after restoration.
      disposeProbe();
      const lost = event('webglcontextlost'); loss.loseContext(); await lost;
      // Let the browser finish dispatching the loss before requesting restoration.
      await new Promise(ok => setTimeout(ok, 30));
      const restored = event('webglcontextrestored'); loss.restoreContext(); await restored;
      depthSheet(r, old); paints(old, draw);
      expect(sample(old).every((v, i) => v === x[i]), 'Restored sheet changed');
    } finally { r.setRenderTarget(null); old.dispose(); }
    expect(r.info.memory.textures === 1 && gl.getError() === gl.NO_ERROR, 'Could not release restored sheet');
    return true;
  } finally { disposeProbe(); r.dispose(); }
}

let browser, context, timer;
try {
  browser = await chromium.launch({ headless: true, channel: 'chromium', args: ['--sf-depth-test', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  context = await browser.newContext();
  const p = await context.newPage(), errors = [];
  timer = setTimeout(() => { void p.close().catch(() => {}); }, 60000);
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' || /GL_INVALID|INVALID_OPERATION|Shader Error/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  const files = new Map([['/', '<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>'], ['/common.js', fs.readFileSync('src/engine/common.js', 'utf8')]]);
  for (const f of ['three.module.js', 'three.core.js']) files.set('/' + f, fs.readFileSync('node_modules/three/build/' + f, 'utf8'));
  await context.route('**/*', route => {
    const path = new URL(route.request().url()).pathname;
    return files.has(path) ? route.fulfill({ contentType: path === '/' ? 'text/html' : 'text/javascript', body: files.get(path) }) : route.abort();
  });
  await p.goto('http://depth.test/');
  const restored = await p.evaluate(check);
  assert.deepEqual(errors, []);
  console.log('16-bit and 32-bit shadows, filtered comparisons, copies, fallback and release passed.', restored ? 'Context restored.' : 'No context loss extension.');
} finally {
  clearTimeout(timer);
  try { await context?.close(); } finally { await browser?.close(); }
}
