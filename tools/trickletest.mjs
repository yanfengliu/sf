// node tools/heavy.mjs gpu --as freeways -- node tools/trickletest.mjs
// Two house tables cross a frame boundary. Check their bytes on the card, the
// pending copy after an interrupted upload, and the renderer state callers see.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

async function check() {
  const T = await import('three'), { trickle } = await import('/trickle.js');
  const r = new T.WebGLRenderer(), gl = r.getContext();
  const need = (ok, why) => { if (!ok) throw Error(why); };
  const make = (w, h) => {
    const data = new Uint32Array(w * h * 4 + 7).subarray(7);
    for (let i = 0; i < data.length; i++) data[i] = Math.imul(i + 17, 0x9e3779b9);
    const t = new T.DataTexture(data, w, h, T.RGBAIntegerFormat, T.UnsignedIntType);
    t.internalFormat = 'RGBA32UI'; t.needsUpdate = true;
    return { t, data, w, h };
  };
  const read = ({ t, data, w, h }) => {
    const fb = gl.createFramebuffer(), was = r.state.getBoundFramebuffer(gl.READ_FRAMEBUFFER);
    try {
      r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, r.properties.get(t).__webglTexture, 0);
      const a = new Uint32Array(data.length);
      gl.readPixels(0, 0, w, h, gl.RGBA_INTEGER, gl.UNSIGNED_INT, a);
      need(!gl.getError() && a.every((v, i) => v === data[i]), 'table changed');
      need(t.image.data === null && t.source.dataReady, 'upload retained the source');
    } finally { r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, was); gl.deleteFramebuffer(fb); }
  };
  const unpack = [gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, gl.UNPACK_ALIGNMENT, gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.UNPACK_ROW_LENGTH, gl.UNPACK_IMAGE_HEIGHT, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_IMAGES];
  const original = gl.texSubImage2D, copies = [], a = make(4096, 47), b = make(5120, 41), q = trickle({ r });
  const ready = Promise.all([q.texture(a.t), q.texture(b.t)]);
  let fail = true;
  gl.texSubImage2D = function (...args) {
    if (fail) { fail = false; throw Error('interrupted'); }
    copies.push(args.slice(3, 6)); return original.apply(gl, args);
  };
  const once = type => new Promise(ok => r.domElement.addEventListener(type, ev => { ev.preventDefault(); ok(); }, { once: true }));
  try {
    const saved = [true, true, 8, gl.BROWSER_DEFAULT_WEBGL, 8192, 88, 3, 7, 1], other = gl.createTexture();
    r.state.activeTexture(gl.TEXTURE0); r.state.bindTexture(gl.TEXTURE_2D, other); r.state.activeTexture(gl.TEXTURE7);
    unpack.forEach((p, i) => r.state.pixelStorei(p, saved[i]));
    const intact = () => {
      need(gl.getParameter(gl.ACTIVE_TEXTURE) === gl.TEXTURE7, 'active unit');
      r.state.activeTexture(gl.TEXTURE0); need(gl.getParameter(gl.TEXTURE_BINDING_2D) === other, 'binding'); r.state.activeTexture(gl.TEXTURE7);
      unpack.forEach((p, i) => need(r.state.getParameter(p) === saved[i] && gl.getParameter(p) === saved[i], 'unpack ' + i));
      need(!gl.getError(), 'GL error');
    };
    let why;
    try { q.flush(); } catch (e) { why = e.message; }
    need(why === 'interrupted' && a.t.image.data === a.data, 'retry'); intact();
    q.flush(); intact(); need(a.t.image.data === a.data, 'early release');
    r.state.activeTexture(gl.TEXTURE0); r.state.unbindTexture(); gl.deleteTexture(other);
    const loss = gl.getExtension('WEBGL_lose_context');
    if (loss) {
      const lost = once('webglcontextlost'); loss.loseContext(); await lost;
      q.flush(); await new Promise(ok => setTimeout(ok, 100));
      const back = once('webglcontextrestored'); loss.restoreContext(); await back;
      copies.length = 0; q.flush();
    }
    q.flush(); q.flush(); await ready;
    need(JSON.stringify(copies) === '[[0,4096,46],[46,4096,1],[0,5120,36],[36,5120,5]]', 'unexpected regions ' + JSON.stringify(copies));
    read(a); read(b);
    return !!loss;
  } finally { gl.texSubImage2D = original; a.t.dispose(); b.t.dispose(); r.dispose(); }
}

let browser, context, timer;
try {
  browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--sf-trickle-test=' + process.pid] });
  context = await browser.newContext();
  const p = await context.newPage(), errors = [];
  timer = setTimeout(() => p.close().catch(() => {}), 60000);
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' || /INVALID_OPERATION|GL_INVALID/.test(m.text())) errors.push(m.text()); });
  const files = new Map([['/', '<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>'], ['/trickle.js', fs.readFileSync('src/engine/trickle.js', 'utf8')]]);
  for (const f of ['three.module.js', 'three.core.js']) files.set('/' + f, fs.readFileSync('node_modules/three/build/' + f, 'utf8'));
  await context.route('**/*', route => {
    const path = new URL(route.request().url()).pathname;
    return files.has(path) ? route.fulfill({ contentType: path === '/' ? 'text/html' : 'text/javascript', body: files.get(path) }) : route.abort();
  });
  await p.goto('http://trickle.test/');
  const restored = await p.evaluate(check);
  assert.deepEqual(errors, []);
  console.log('Both table sizes, upload boundaries, retries and GL state passed.', restored ? 'Context restored.' : 'No context loss extension.');
} finally {
  clearTimeout(timer);
  try { await context?.close(); } finally { await browser?.close(); }
}
