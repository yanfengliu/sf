// node tools/heavy.mjs gpu --as plants -- node tools/leafdepth.mjs [url]
// Draw a moving frame twice, once with the shared depth reduction and once without.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

async function verify([pose, noTarget]) {
  await sf.still({ ...pose, frames: 6 });
  const { THREE: T, engine: e } = sf, { r, w, h, gb } = e;
  const gl = r.getContext(), render = r.render, draw = r.renderBufferDirect;
  const before = new Uint32Array(5 * w * h), after = new Uint32Array(before.length);
  // WebGL cannot read depth directly. Transfer its bits into an integer target.
  const target = new T.WebGLRenderTarget(w, h, { format: T.RedIntegerFormat, type: T.UnsignedIntType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
  const scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geo = new T.PlaneGeometry(2, 2), mat = new T.RawShaderMaterial({
    glslVersion: T.GLSL3, uniforms: { t: { value: gb.depthTexture } }, depthTest: false, depthWrite: false,
    vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position, 1.0); }',
    fragmentShader: 'precision highp float; precision highp int; uniform highp sampler2D t; out uint bits; void main() { bits = floatBitsToUint(texelFetch(t, ivec2(gl_FragCoord.xy), 0).r); }'
  });
  const quad = new T.Mesh(geo, mat); quad.frustumCulled = false; scene.add(quad);
  function read(a) {
    gl.readPixels(0, 0, w, h, gl.RGBA_INTEGER, gl.UNSIGNED_INT, a.subarray(0, 4 * w * h));
    try {
      r.setRenderTarget(target); render.call(r, scene, cam);
      gl.readPixels(0, 0, w, h, gl.RED_INTEGER, gl.UNSIGNED_INT, a.subarray(4 * w * h));
    } finally { r.setRenderTarget(gb); }
    if (gl.getError() !== gl.NO_ERROR) throw Error('Cannot read surface and depth');
  }
  const originals = new Map(), sizes = [], cards = [0, 0];
  let replay = false, checked = 0;
  try {
    for (const s of e.sets) if (s.view?.far?.material?.defines?.FAR) {
      const o = s.view.far, prepare = o.onBeforeRender;
      originals.set(o, prepare);
      o.onBeforeRender = function (r, scene, camera, geometry, material, group) {
        // Either another camera or a driver without full-float color targets.
        const saved = s.lib.cover;
        if (replay && noTarget) s.lib.cover = null;
        try { prepare.call(this, r, scene, replay && !noTarget ? cam : camera, geometry, material, group); }
        finally { s.lib.cover = saved; }
      };
    }
    r.renderBufferDirect = function (camera, scene, geo, m) {
      if (m.name === 'tree-cover') {
        const t = r.getRenderTarget(); sizes.push([t.width, t.height]);
        if (m.uniforms.tSolid.value !== gb.depthTexture) throw Error('Reading stale depth');
      }
      if (scene === e.opaque && m.name === 'tree-leaf' && m.defines.FAR) {
        if (Boolean(m.uniforms.uBlock.value) === replay) throw Error('Wrong depth setting');
        cards[Number(replay)]++;
      }
      return draw.apply(this, arguments);
    };
    r.render = function (s, c) {
      const out = render.apply(this, arguments);
      if (s !== e.opaque || c !== e.camera || r.getRenderTarget() !== gb) return out;
      read(before);
      r.setClearColor(0, 0); r.clear(true, true, false); replay = true;
      try { render.apply(this, arguments); } finally { replay = false; }
      read(after);
      for (let i = 0; i < before.length; i++) if (before[i] !== after[i]) throw Error('Unequal ' + (i < 4 * w * h ? 'surface' : 'depth') + ' at word ' + i);
      checked += before.length;
      return out;
    };
    sf.stream(); sf.step(1, 1 / 120);
    if (!before.some(Boolean) || !before.subarray(4 * w * h).some(Boolean)) throw Error('Empty image');
    return { sizes, cards, checked, error: gl.getError(), missing: sf.dress.problems, gaps: [...sf.sheets.bad] };
  } finally {
    r.render = render; r.renderBufferDirect = draw;
    for (const [o, prepare] of originals) o.onBeforeRender = prepare;
    target.dispose(); geo.dispose(); mat.dispose();
  }
}

const url = new URL(process.argv[2] || process.env.SF_PAGE || 'http://127.0.0.1:5210/');
url.searchParams.set('still', '1'); url.searchParams.set('shaders', 'record');
const problems = [];
let browser, context, timer;
try {
  browser = await chromium.launch({ channel: 'chromium', headless: true, args: ['--sf-leaf-depth', '--use-angle=d3d11', '--ignore-gpu-blocklist'] });
  context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  const p = await context.newPage();
  p.setDefaultTimeout(180000);
  timer = setTimeout(() => { void p.close().catch(() => {}); }, 330000);
  p.on('pageerror', e => problems.push(e.message.slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error' || /GL_INVALID|INVALID_OPERATION|Shader Error/.test(m.text())) problems.push(m.text().slice(0, 200)); });
  await p.goto(url.href, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.sf?.soft || window.sf?.failed);
  assert(!await p.evaluate(() => sf.failed));
  const programs = await p.evaluate(() => sf.shaders().filter(x => x.n === 'tree-cover' || x.n === 'tree-leaf' && x.d.FAR && x.f.includes('uBlock')).map(x => x.n).sort());
  assert.deepEqual(programs, ['tree-cover', 'tree-leaf']);
  for (const [width, height, pose, noTarget = false] of [
    [1600, 900, { view: 'hyde', time: 10.4 }],
    [1183, 693, { pos: [30, { up: 1.8 }, -76], look: [-30, 82, -58], fov: 33, time: 21.6 }, true],
    [1600, 900, { view: 'drone', time: 15.4 }]
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForFunction(([w, h]) => sf.engine.w === w && sf.engine.h === h, [width, height]);
    const q = await p.evaluate(verify, [pose, noTarget]);
    assert.deepEqual(q.sizes, [[Math.ceil(width / 4), Math.ceil(height / 4)]]);
    assert(q.cards[0] > 0 && q.cards[0] === q.cards[1]); assert.equal(q.checked, width * height * 5);
    assert.equal(q.error, 0); assert.deepEqual(q.missing, []); assert.deepEqual(q.gaps, []);
    console.log(width, height, q.cards[0], 'far leaf groups, one reduction,', q.checked, 'surface and depth words match');
  }
  assert.deepEqual(problems, []);
} finally {
  clearTimeout(timer);
  try { await context?.close(); } finally { await browser?.close(); }
}
