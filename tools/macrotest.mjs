// node tools/heavy.mjs gpu --as engine -- node tools/macrotest.mjs
// Pictures from very near (src/engine/macro.js). A plate over a table throws its shade: is the edge where geometry puts it, as wide as the sun makes it, and the same at the far end of the city as in its middle?
// Brightness by region (src/engine/local.js): does a window get its own share right up to its frame, without a halo, and does it keep it while the picture moves?
// How many textures does every kind of light pass ask for? A shader may ask 16; one more and all it paints stays black. This part needs no browser: node tools/macrotest.mjs --count
// And where do corners land, in pixels of a picture 3840 wide, against the same sum in 64 bits? Modules are served from memory, so neither the city nor a page server is needed.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright';
import { Engine } from '../src/engine/renderer.js'; import { APPLY } from '../src/engine/bounce.js'; import { Sky } from '../src/engine/sky.js'; import { nearby } from '../src/engine/macro.js';

// The textures that main() can reach in a shader, by name. Macros count like functions; lines that #if leaves out do not count.
function textures(source) {
  const macros = new Map(), kept = [], on = [], num = e => { const v = e.replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, n) => +macros.has(n)).replace(/[A-Za-z_]\w*/g, n => (macros.has(n) ? `(${macros.get(n) || 0})` : '0')); return !!Function(`return ${/[A-Za-z_]/.test(v) ? num(v) : v}`)(); };
  for (const line of source.replace(/\/\*[^]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '').split('\n')) {
    const [, word, rest = ''] = /^\s*#\s*(\w+)\s*(.*)$/.exec(line) ?? [], live = on.every(s => s === 1);
    if (!word) { if (live) kept.push(line); }
    else if (word === 'ifdef' || word === 'ifndef') on.push(macros.has(rest.trim()) === (word === 'ifdef') ? 1 : 0); else if (word === 'if') on.push(live && num(rest) ? 1 : 0);
    else if (word === 'elif') on.push(on.pop() ? 2 : num(rest) ? 1 : 0); else if (word === 'else') on.push(on.pop() ? 2 : 1); else if (word === 'endif') on.pop();
    else if (live && word === 'define') { const [, name, body] = /^(\w+)(?:\([^)]*\))?\s*(.*)$/.exec(rest); macros.set(name, body); } else if (live && word === 'undef') macros.delete(rest.trim());
  }
  const text = kept.join('\n'), samplers = new Set(), parts = new Map([...macros].map(([n, b]) => [n, [b]])); let depth = 0, from = 0, name = null;
  for (const [, names] of text.matchAll(/uniform\s+(?:highp\s+|mediump\s+|lowp\s+)?[iu]?sampler\w+\s+([^;]+);/g)) for (const n of names.split(',')) samplers.add(n.trim());
  for (const { 0: c, index: i } of text.matchAll(/[{}]/g)) if (c === '{') { if (!depth++) { name = /(\w+)\s*\((?:[^()]|\([^()]*\))*\)\s*$/.exec(text.slice(from, i))?.[1] ?? null; from = i; } } else if (!--depth) { if (name) parts.set(name, [...parts.get(name) ?? [], text.slice(from, i)]); from = i + 1; }
  const seen = new Set(), found = new Set(), go = ['main']; while (go.length) { const n = go.pop(); if (seen.has(n)) continue; seen.add(n); if (samplers.has(n)) found.add(n); for (const b of parts.get(n) ?? []) for (const [w] of b.matchAll(/[A-Za-z_]\w*/g)) if (parts.has(w) || samplers.has(w)) go.push(w); }
  assert(parts.has('main') && found.size, 'the shader could not be read'); return [...found];
}
// Every kind of light pass, with and without the light that arrives by way of walls.
function count() {
  const { CLOUDS } = new Sky({ getContext: () => null }), most = [];
  for (const [where, hooks] of [['a stage', { lightDefs: 'vec4 mirror(vec3 p, vec3 n, vec3 d, float far, float ns) { return vec4(0.0); }\n', lightAmbient: '', uniforms: {} }], ['the city', { lightDefs: APPLY.defs, lightAmbient: APPLY.ambient, uniforms: {} }]]) {
    const light = Engine.prototype.lightPass.call({ hooks, sky: { CLOUDS, haze: {}, env: { texture: null } }, view: {}, g: {}, skyU: {}, shadows: { uniforms: {} }, ambient: {}, nearby: nearby() });
    for (const { material: m } of [...light.parts, ...light.near().slice(2)]) { const t = textures(m.fragmentShader); most.push(t.length); console.log(`${m.name} in ${where}: ${t.length} textures${t.length > 13 ? ` (${t.join(' ')})` : ''}`); assert(t.length <= (/near/.test(m.name) ? 15 : 16), `${m.name} asks ${t.length} textures`); }
  }
  assert.equal(most.length, 12); assert(Math.max(...most) > 14, 'the light of the city asks for more than that: they were not all found');
}

async function check() {
  const T = await import('three'), { Shadows } = await import('/src/engine/shadows.js'), { Macro, FINE } = await import('/src/engine/macro.js'), { gMaterial, GVERT, frame } = await import('/src/engine/materials.js'), { COMMON } = await import('/src/engine/common.js');
  const r = new T.WebGLRenderer({ depth: false, reversedDepthBuffer: true }), gl = r.getContext(), V = T.Vector3, SUN = 0.00465, L = new V(0.5, 0.8, 0.3).normalize(), out = { edges: [], corners: [] };
  r.autoClear = false; const near = { minFilter: T.NearestFilter, magFilter: T.NearestFilter }, far1 = new T.DataTexture(new Float32Array(4), 1, 1, T.RGBAFormat, T.FloatType); far1.needsUpdate = true;
  const quad = new T.PlaneGeometry(2, 2), cam2 = new T.OrthographicCamera(), read = (fragmentShader, uniforms, w, h, vertexShader = 'in vec3 position; void main() { gl_Position = vec4(position, 1.0); }', geometry = quad) => {
    const t = new T.WebGLRenderTarget(w, h, { ...near, format: T.RGBAFormat, type: T.FloatType, depthBuffer: false }), m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false }), s = new T.Scene(), o = geometry === quad ? new T.Mesh(quad, m) : new T.Points(geometry, m); o.frustumCulled = false; s.add(o);
    r.setRenderTarget(t); r.setClearColor(0, 0); r.clear(); r.render(s, cam2); const a = new Float32Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, a); r.setRenderTarget(null); t.dispose(); m.dispose(); return a; };
  // A plate of 30 by 30 cm whose edge runs along Z, h above a table; a second one stands 4 m nearer to the sun, beyond the fine maps, so that the ordinary ones have to bring its shade.
  const caster = gMaterial({ vert: 'in vec3 position; void main() { vec3 w = (modelMatrix * vec4(position, 1.0)).xyz; emit(w, w, vec3(0.0, 1.0, 0.0)); }', frag: 'void main() { writeG(vec3(0.5), vec3(0.0, 1.0, 0.0), 0.5, 0.0, 0.0, 0.0, 1.0); }', name: 'plate' });
  const N = 1024, shade = (x0, h, r0, wide, extra) => {
    const S = new Shadows(r, 1024, { tFar0: { value: far1 }, tFar1: { value: far1 }, uFar0: { value: new T.Vector4(0, 0, 1, 1) }, uFar1: { value: new T.Vector4(0, 0, 1, 1) }, uFarOn: { value: 0 } }), camera = new T.PerspectiveCamera(20, 16 / 9, 0.02, 100), P = new V(x0, 10.337, -65.41), plate = (p, w) => { const o = new T.Mesh(new T.BoxGeometry(w, 1e-5, w), caster.shadow); o.position.copy(p); o.frustumCulled = false; o.updateMatrixWorld(); return o; };
    // its left edge lies over P along the sunbeam
    const edge = P.clone().addScaledVector(L, h / L.y), list = [plate(edge.clone().add(new V(0.15, 5e-6, 0)), 0.3)]; if (extra) list.push(plate(P.clone().addScaledVector(L, 4).add(new V(-1, 0, 0)), 3)); const casters = { children: list }; camera.position.copy(P).add(new V(0.05, 0.3, 0.1)); camera.lookAt(P); camera.updateMatrixWorld();
    const e = { r, sky: { light: L }, shadows: S, casters, camera }, M = new Macro(e, 2048), U = { ...S.uniforms, ...M.u, uC: { value: new V() }, uWide: { value: wide } }; frame.uCam.value.copy(camera.position); frame.uCamLo.value.set(...camera.position.toArray().map(c => c - Math.fround(c)));
    S.update(casters, camera, L, true, 0); M.draw({ x: P.x, y: P.y, z: P.z, r: r0 }, null); U.uC.value.copy(P).sub(camera.position);
    const a = read(`${COMMON}\n${FINE}\nuniform vec3 uC; uniform float uWide; out vec4 o; void main() { vec3 rel = uC + vec3((gl_FragCoord.x / ${N}.0 - 0.5) * uWide, 0.0, 0.0); o = vec4(sunNear(rel, vec3(0.0), vec3(0.0, 1.0, 0.0), 0.0, false, uFineCam + rel, vec3(0.0, 1.0, 0.0), ${`vec3(${L.toArray().map(v => v.toFixed(8)).join(', ')})`}, fract(gl_FragCoord.y * 0.61803 + 0.137)), 1.0); }`, U, N, 64);
    M.dispose(); S.rt.dispose(); S.kept.dispose(); for (const o of list) o.geometry.dispose(); const mean = new Float64Array(N); for (let y = 0; y < 64; y++) for (let x = 0; x < N; x++) mean[x] += a[(y * N + x) * 4] / 64; return { mean, cell: M.u.uFineO.value[0].w }; };
  const cross = (m, v, wide) => { for (let i = 1; i < N; i++) if (m[i - 1] >= v && m[i] < v) return ((i - 1 + (m[i - 1] - v) / (m[i - 1] - m[i]) + 0.5) / N - 0.5) * wide; return NaN; };
  for (const x0 of [0, 97.3, 1230.4, 2200.7]) for (const h of [0.001, 0.01, 0.1, 0.8]) { const wide = Math.max(0.004, h * 0.06), { mean, cell } = shade(x0, h, 0.05, wide); out.edges.push({ x0, h, cell, lit: mean[4], dark: mean[N - 5], at: cross(mean, 0.5, wide), width: cross(mean, 0.1, wide) - cross(mean, 0.9, wide) }); }
  { const { mean } = shade(1230.4, 0.01, 0.05, 0.004, true); out.above = Math.max(...mean); }
  // Corners: emit() as it always was, emit() while a picture from very near is drawn, and emitRel() with the difference taken in 64 bits. Every corner of a small thing at the point in focus, a pixel for each.
  for (const [wide, x0, dist] of [[0.05, 97, 0.25], [0.60, -281, 0.8], [0.011, 1230, 0.06], [0.011, 2200, 0.06]]) {
    const n = 4096, C = new V(x0 + 0.1234567, 47.7654321, -65.4321987), camera = new T.PerspectiveCamera(2 * Math.atan(wide * 9 / 16 / 2 / dist) * 180 / Math.PI, 16 / 9, 0.002, 100); camera.position.copy(C).add(new V(0.61, 0.33, 0.72).normalize().multiplyScalar(dist)); camera.lookAt(C); camera.updateMatrixWorld();
    const p = new Float32Array(n * 3), slot = new Float32Array(n), B = camera.matrixWorldInverse, W = camera.projectionMatrix, exact = [], q = new V(); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) p[i * 3 + k] = (rnd() - 0.5) * wide * 0.5; slot[i] = i; q.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).add(C).applyMatrix4(B).applyMatrix4(W); exact.push([q.x * 1920, q.y * 1080]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('slot', new T.BufferAttribute(slot, 1)); frame.uCam.value.copy(camera.position); frame.uCamLo.value.set(...camera.position.toArray().map(c => c - Math.fround(c)));
    const U = { ...frame, uOrigin: { value: C }, uRel: { value: C.clone().sub(camera.position) }, uV: { value: B }, uP: { value: W } }, main = body => `#define SHADOW 1\n${GVERT.replace(/viewMatrix/g, 'uV').replace(/projectionMatrix/g, 'uP')}\nuniform vec3 uOrigin, uRel; in vec3 position; in float slot; flat out vec4 v; void main() { ${body} v = gl_Position; gl_PointSize = 1.0; gl_Position = vec4((mod(slot, 64.0) + 0.5) / 32.0 - 1.0, (floor(slot / 64.0) + 0.5) / 32.0 - 1.0, 0.0, 1.0); }`;
    const off = (body, on) => { frame.uMacro.value.set(0, 0, 0, on ? 1 : 0); const a = read('precision highp float; flat in vec4 v; out vec4 o; void main() { o = v; }', U, 64, 64, main(body), g), d = []; for (let i = 0; i < n; i++) d.push(Math.hypot(a[i * 4] / a[i * 4 + 3] * 1920 - exact[i][0], a[i * 4 + 1] / a[i * 4 + 3] * 1080 - exact[i][1])); frame.uMacro.value.set(0, 0, 0, 0); d.sort((x, y) => x - y); return { mean: d.reduce((x, y) => x + y) / n, max: d[n - 1] }; };
    const world = 'vec3 w = uOrigin + position; emit(w, w, vec3(0.0));'; out.corners.push({ wide, x: x0, old: off(world, false), near: off(world, true), rel: off('emitRel(uRel + position, uOrigin + position, vec3(0.0));', true) }); g.dispose();
  }
  // A room and a window five stops brighter, both with a fine pattern. What does either get, close to the edge and far from it, and how much does that change while the edge moves across the picture?
  { const { Local, LOCAL } = await import('/src/engine/local.js'), { Pass } = await import('/src/engine/common.js'), W = 1920, H = 1080, hdr = new T.WebGLRenderTarget(W, H, { minFilter: T.LinearFilter, magFilter: T.LinearFilter, type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false }), res = new T.WebGLRenderTarget(W, 1, { ...near, format: T.RGBAFormat, type: T.FloatType, depthBuffer: false }), uLocal = { value: new T.Vector2(0.8, 0.5) };
    const scene = new Pass('in vec2 vUv; out vec4 o; uniform float uX; void main() { float t = mod(floor(gl_FragCoord.x / 3.0) + floor(gl_FragCoord.y / 3.0), 2.0) - 0.5; o = vec4(vec3(0.02 * exp2((gl_FragCoord.x > uX ? 5.0 : 0.0) + 0.6 * t)), 1.0); }', { uX: { value: 900 } }), L = new Local({ r, exposure: { uLocal } }, u => new Pass(`in vec2 vUv; out vec4 o; uniform sampler2D tIn; ${LOCAL} void main() { vec3 c = texelFetch(tIn, ivec2(gl_FragCoord.x, 540), 0).rgb; o = vec4(local(c, 1.2), log2(lum(c)), 0.0, 1.0); }`, { tIn: { value: hdr.texture }, ...u })), gain = [], a = new Float32Array(W * 4);
    for (let x = 900; x < 960; x += 4) { scene.uniforms.uX.value = x; scene.render(r, hdr); L.measure(r, hdr.texture, W, H); L.pass.render(r, res); gl.readPixels(0, 0, W, 1, gl.RGBA, gl.FLOAT, a); const mean = (from, to) => { let s = 0; for (let i = from; i < to; i++) s += a[i * 4] / (to - from); return s; }; gain.push({ room: mean(x - 6, x), roomFar: mean(300, 306), window: mean(x, x + 6), windowFar: mean(1500, 1506) }); }
    const span = k => Math.max(...gain.map(g => g[k])) - Math.min(...gain.map(g => g[k])); out.local = { ...gain[0], moves: Math.max(span('room'), span('window')) }; { const px = new Float32Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, px); sync(); const t = performance.now(); for (let i = 0; i < 400; i++) L.measure(r, hdr.texture, W, H); r.setRenderTarget(res); sync(); out.local.ms = (performance.now() - t) / 400; } L.free(); hdr.dispose(); res.dispose(); }
  out.gl = gl.getError(); r.dispose(); return out;
}

count(); if (process.argv.includes('--count')) process.exit(0);
let browser, context, timer;
try {
  browser = await chromium.launch({ headless: true, channel: 'chromium', args: ['--sf-macro-test', '--use-angle=d3d11', '--ignore-gpu-blocklist'] }); context = await browser.newContext(); const p = await context.newPage(), errors = []; timer = setTimeout(() => { void p.close().catch(() => {}); }, 90000);
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error' || /GL_INVALID|INVALID_OPERATION|Shader Error/.test(m.text())) errors.push(m.text().slice(0, 600)); });
  const three = Object.fromEntries(['three.module.js', 'three.core.js'].map(f => ['/' + f, 'node_modules/three/build/' + f]));
  await context.route('**/*', route => { const f = path.posix.normalize(new URL(route.request().url()).pathname); if (f === '/') return route.fulfill({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"three":"/three.module.js"}}</script>' }); const at = three[f] ?? (/^\/src\/[\w/.-]+\.js$/.test(f) ? f.slice(1) : null); return at && fs.existsSync(at) ? route.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(at, 'utf8') }) : route.abort(); });
  await p.goto('http://macro.test/'); const o = await p.evaluate(check); assert.deepEqual(errors, []); assert.equal(o.gl, 0); const mm = v => (v * 1000).toFixed(3) + ' mm';
  for (const { x0, h, cell, lit, dark, at, width } of o.edges) { // From a tenth to nine tenths of a round sun behind a straight edge lie 0.687 of its width.
    const sun = 0.687 * 2 * 0.00465 * (h / 0.8 * Math.hypot(0.5, 0.8, 0.3)) * Math.hypot(0.5, 0.8) / 0.8; console.log(`x ${x0}: a plate ${mm(h)} above: edge ${mm(at)} off, ${mm(width)} wide, the sun makes it ${mm(sun)}, cells ${mm(cell)}`);
    assert(lit > 0.98 && dark < 0.02, `x ${x0}, ${h}: lit ${lit}, dark ${dark}`); assert(Math.abs(at) < 2 * cell + sun * 0.12, `the edge lies ${mm(at)} beside its place`); assert(width > sun * 0.6 - cell && width < sun * 1.4 + 3 * cell, `the edge is ${mm(width)} wide`); }
  assert(o.above < 0.05, 'what stands beyond the fine maps throws no shade: ' + o.above);
  { const l = o.local; console.log(`a window five stops above the room: the room gets ${l.room.toFixed(2)} stops at the frame, ${l.roomFar.toFixed(2)} far from it, the window ${l.window.toFixed(2)} and ${l.windowFar.toFixed(2)}; while the picture moves that changes by ${l.moves.toFixed(3)}; ${l.ms.toFixed(3)} ms`); assert(Math.abs(l.room - l.roomFar) < 0.12 && Math.abs(l.window - l.windowFar) < 0.12, 'a halo along the frame'); assert(l.moves < 0.05, 'brightness pumps while the picture moves'); }
  for (const c of o.corners) { console.log(`${c.wide * 100} cm wide at x ${c.x}: corners are off by ${c.old.mean.toFixed(2)} px (${c.old.max.toFixed(2)} at most), ${c.near.mean.toFixed(2)} (${c.near.max.toFixed(2)}) in a picture from very near, ${c.rel.mean.toFixed(3)} (${c.rel.max.toFixed(3)}) with emitRel`); assert(c.rel.max < 0.1 && c.near.max <= c.old.max * 1.05); }
  console.log('macrotest passed');
} finally { clearTimeout(timer); try { await context?.close(); } finally { await browser?.close(); } }
