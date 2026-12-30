import * as THREE from 'three';
import { compiled } from './common.js';

// Grouped drawing. In a browser a separate draw call costs about 15 microseconds, a piece inside a grouped call well under one.
// So nothing in the city that comes in numbers is drawn on its own:
//   Tiles   fixed pieces of one material (ground, terrain, houses, wires). Each camera draws the pieces it can see.
//   Pages   the same for pieces that come and go (houses near the camera).
//   Group   many models with many copies each (cars, signs, trees, plants). Each camera gets a list of copies and levels of detail.

// ---- culling: aim at a camera, then ask what it sees
const planes = new Float64Array(24), _f = new THREE.Frustum(), _m = new THREE.Matrix4();
export function aim(cam) { _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), cam.coordinateSystem, cam.reversedDepth); readPlanes(_f); }
function readPlanes(f) { f.planes.forEach((p, i) => { planes[i * 4] = p.normal.x; planes[i * 4 + 1] = p.normal.y; planes[i * 4 + 2] = p.normal.z; planes[i * 4 + 3] = p.constant; }); }
// A ball against the camera: -1 out of view, 0 partly in view, 1 wholly in view.
export function sees(x, y, z, r) { let s = 1; for (let i = 0; i < 24; i += 4) { const d = planes[i] * x + planes[i + 1] * y + planes[i + 2] * z + planes[i + 3]; if (d < -r) return -1; if (d < r) s = 0; } return s; }
// Rejection only. Keep precisely the same dot products as sees().
export function outside(x, y, z, r) {
  const p = planes;
  return p[0] * x + p[1] * y + p[2] * z + p[3] < -r ||
    p[4] * x + p[5] * y + p[6] * z + p[7] < -r ||
    p[8] * x + p[9] * y + p[10] * z + p[11] < -r ||
    p[12] * x + p[13] * y + p[14] * z + p[15] < -r ||
    p[16] * x + p[17] * y + p[18] * z + p[19] < -r ||
    p[20] * x + p[21] * y + p[22] * z + p[23] < -r;
}

// ---- three.js draws groups without copies only; this adds the version with copies, and a plain loop for browsers that have no grouped draws
// A restored context can return a new extension object. Wrap each instance just once.
const taught = new WeakSet();
export function teach(renderer) {
  if (!renderer.extensions.has('WEBGL_multi_draw')) return;
  const ext = renderer.extensions.get('WEBGL_multi_draw'); if (!ext || taught.has(ext)) return;
  taught.add(ext); const plain = ext.multiDrawElementsWEBGL;
  ext.multiDrawElementsWEBGL = function (mode, counts, a, type, starts, b, n) { if (starts.copies) ext.multiDrawElementsInstancedWEBGL(mode, counts, a, type, starts, b, starts.copies, 0, n); else plain.call(ext, mode, counts, a, type, starts, b, n); };
}
// The mesh three.js is handed: `_multiDraw*` say which index ranges to draw.
class Grouped extends THREE.Mesh {
  constructor(geo, mat, room) { super(geo, mat); geo.boundingSphere ??= new THREE.Sphere(new THREE.Vector3(), 1e6); this.isBatchedMesh = true; this._multiDrawInstances = this._matricesTexture = this._indirectTexture = this._colorsTexture = null; this._multiDrawCount = 0; this.frustumCulled = false; this.matrixAutoUpdate = false; this.room(room); }
  room(n) { this._multiDrawStarts = new Int32Array(n); this._multiDrawCounts = new Int32Array(n); }
}

// One stretch of a buffer as a mesh of its own. bytes: of one number in the index.
export function stretch(geo, mat, starts, counts, bytes = 4) { const o = new Grouped(geo, mat, starts.length); starts.forEach((s, i) => { o._multiDrawStarts[i] = s * bytes; o._multiDrawCounts[i] = counts[i]; }); o._multiDrawCount = starts.length; return o; }

// ---- many geometries into one buffer. All must have the same layout. Returns { geo, start, count } with one entry per part.
export const layoutOf = g => Object.entries(g.attributes).map(([k, a]) => `${k}:${a.array.constructor.name}x${a.itemSize}${a.normalized ? 'n' : ''}`).join(' ');
export function merge(list, engine = null) {
  const layout = layoutOf(list[0]), names = Object.keys(list[0].attributes), out = new THREE.BufferGeometry(), start = new Uint32Array(list.length), count = new Uint32Array(list.length); let nv = 0, ni = 0, v = 0;
  list.forEach((g, i) => { if (layoutOf(g) !== layout) throw new Error(`cannot group ${layoutOf(g)} with ${layout}`); start[i] = ni; ni += count[i] = g.index.count; nv += g.attributes[names[0]].count; });
  if (engine && ni > (1 << 20)) return staged(engine, list, out, names, start, count, nv, ni);
  // A 16-bit index of 65535 restarts the primitive in WebGL 2.
  const index = nv <= 65535 ? new Uint16Array(ni) : new Uint32Array(ni), at = names.map(k => { const a = list[0].attributes[k]; return { k, size: a.itemSize, norm: a.normalized, gpuType: a.gpuType, array: new a.array.constructor(nv * a.itemSize) }; });
  list.forEach((g, i) => { for (const o of at) o.array.set(g.attributes[o.k].array, v * o.size); const src = g.index.array, d = start[i]; for (let j = 0; j < src.length; j++) index[d + j] = src[j] + v; v += g.attributes[names[0]].count; });
  for (const o of at) { const a = new THREE.BufferAttribute(o.array, o.size, o.norm); if (o.gpuType) a.gpuType = o.gpuType; out.setAttribute(o.k, a); } out.setIndex(new THREE.BufferAttribute(index, 1)); return { geo: out, start, count };
}
// Once on the graphics card the copies in main memory are dead weight.
export function release(geo) { for (const a of [geo.index, ...Object.values(geo.attributes)]) a.onUpload(function () { this.elementSize = this.array.BYTES_PER_ELEMENT; this.array = null; }); return geo; }
const wide = index => index.elementSize ?? index.array.BYTES_PER_ELEMENT;
export function spend(tex) { tex.onUpdate = () => { tex.image.close?.(); if (tex.image.data) tex.image.data = null; tex.onUpdate = null; }; return tex; }
export const ballOf = g => { if (!g.boundingSphere) g.computeBoundingSphere(); const { center: c, radius: r } = g.boundingSphere; return [c.x, c.y, c.z, r]; };

// Which draw of a group this is. Before main(), after EXT at the very top.
const DRAW_ID_ONLY = `
#ifdef GL_ANGLE_multi_draw
#define DRAW gl_DrawID
#else
uniform int _gl_DrawID;
#define DRAW _gl_DrawID
#endif
`;
// The renderer has already extracted this camera's planes. Give it the list of visible pieces
// while it decides what to draw, so an empty mesh never makes the draw list.
function pieces(o, parts, w, hook) {
  let later = true;
  o.frustumCulled = true;
  o.intersectsFrustum = f => {
    later = !f.planes;
    if (later) return true; // an array of cameras supplies its own frusta
    readPlanes(f); parts.cull(o, w);
    return o._multiDrawCount > 0;
  };
  o.onBeforeRender = (r, s, cam) => {
    if (!o.frustumCulled || later) { aim(cam); parts.cull(o, w); } // includes the upload pass in Engine.send
    hook?.(cam, o, r);
  };
}

// ---- fixed pieces
// A distant block and the next usually lie on the same side of a shadow
// camera. Bound groups of consecutive centres and keep the largest radius.
// No extra rounding of a centre, an extent or a plane distance is needed.
const BLOCK = 16;
function boundsOf(ball, n) {
  const b = new Float64Array(Math.ceil(n / BLOCK) * 7);
  for (let i = 0, a = 0; i < n; i += BLOCK, a += 7) {
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, r = 0;
    for (let q = i * 4, end = Math.min(i + BLOCK, n) * 4; q < end; q += 4) {
      x0 = Math.min(x0, ball[q]); x1 = Math.max(x1, ball[q]);
      y0 = Math.min(y0, ball[q + 1]); y1 = Math.max(y1, ball[q + 1]);
      z0 = Math.min(z0, ball[q + 2]); z1 = Math.max(z1, ball[q + 2]);
      r = Math.max(r, ball[q + 3]);
    }
    b.set([x0, y0, z0, x1, y1, z1, r], a);
  }
  return b;
}
function behind(b, a) {
  for (let i = 0; i < 24; i += 4) {
    const x = planes[i], y = planes[i + 1], z = planes[i + 2];
    if (x * b[x < 0 ? a : a + 3] + y * b[y < 0 ? a + 1 : a + 4] + z * b[z < 0 ? a + 2 : a + 5] + planes[i + 3] < -b[a + 6]) return true;
  }
  return false;
}
export class Tiles {
  // ball: x, y, z, radius per piece. show: one byte per piece, 0 hides it. hook(camera, mesh) runs before each draw. blend: pieces may dissolve, see turn().
  // fixedBounds: only when the centres and radii never change. show and count may still change.
  constructor(engine, mat, { geo, start, count }, ball, { shadow = true, show = null, hook = null, name = '', order = 0, blend = false, fixedBounds = false } = {}) {
    if (blend) show ??= new Uint8Array(start.length).fill(1); Object.assign(this, { start, count, ball, show, n: start.length, limit: start.length }); this.meshes = []; const w = wide(geo.index); if (blend) this.soft = new Soft(engine, this, geo, mat, { shadow, name, order });
    this.bounds = fixedBounds && this.n >= BLOCK ? boundsOf(ball, this.n) : null;
    for (const [scene, m] of [[mat.through ? engine.forward : engine.opaque, mat.main], [engine.casters, mat.shadow]]) { if (scene === engine.casters && !shadow) continue; const o = new Grouped(geo, m, this.n); o.name = name; o.renderOrder = order; pieces(o, this, w, hook); scene.add(o); this.meshes.push(o); }
  }
  cull(o, w) {
    const mask = o.parent?.roomMask;
    const { start, count, ball, show, bounds, limit } = this, S = o._multiDrawStarts, C = o._multiDrawCounts;
    let k = -1, end = -1;
    for (let a = 0, p = 0, step = bounds ? BLOCK : limit; a < limit; a += step, p += 7) {
      if (bounds && behind(bounds, p)) continue;
      for (let i = a, n = Math.min(a + step, limit); i < n; i++) {
        if (show && !show[i] || !count[i]) continue;
        const q = i * 4;
        if (outside(ball[q], ball[q + 1], ball[q + 2], ball[q + 3])) continue;
        if (mask && mask.hides(ball[q], ball[q + 1], ball[q + 2], ball[q + 3])) continue;
        if (start[i] === end) C[k] += count[i]; // neighbours share a draw, even across a block boundary
        else { S[++k] = start[i] * w; C[k] = count[i]; }
        end = start[i] + count[i];
      }
    }
    o._multiDrawCount = k + 1;
  }
  set visible(v) { for (const m of this.meshes) m.visible = v; }
  // Lets piece i appear or disappear by dissolving. What takes its place must be told in the same frame: the two then share the pixels between them, so there is never a hole. done() runs when it is over.
  turn(i, on, done) { this.soft.turn(i, on, done); }
  busy(i) { return this.soft.turning.has(i); }
}

// ---- dissolves. A piece that is changing is drawn by a second mesh whose shader leaves out a changing share of the pixels; the frames are averaged over time, so this looks like a smooth blend.
// Everything else keeps the plain shader, which the graphics card can cull early.
export const TURN = 0.4; // seconds
const DITHER = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uFrameNo, vec2(0.06711056, 0.00583715))))', MAIN = 'void main() {';
export function softened(mat) {
  if (mat.soft) return mat.soft; const one = (m, shadow) => {
    let { vertexShader: v, fragmentShader: f } = m; if (!v.includes(MAIN) || !f.includes(MAIN)) throw new Error(`cannot dissolve ${m.name}`); const put = (s, t) => { const i = s.lastIndexOf(MAIN); return s.slice(0, i) + t + s.slice(i + MAIN.length); };
    v = EXT + put(v, `${DRAW_ID_ONLY} flat out float vTurn; uniform highp sampler2D tTurn; ${MAIN} vTurn = texelFetch(tTurn, ivec2(DRAW & 1023, DRAW >> 10), 0).r;`); f = put(f, `flat in float vTurn; ${/uniform[^;]*\buFrameNo\b/.test(f) ? '' : 'uniform float uFrameNo; '}${MAIN} { float n = ${DITHER}; if (vTurn > 0.0 ? n > vTurn : n < -vTurn) discard; }`);
    const o = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...m.uniforms, tTurn: { value: null } }, vertexShader: v, fragmentShader: f, defines: { ...m.defines }, side: m.side, colorWrite: m.colorWrite }); delete o.defines.LITE; /* built after the first picture, so whole at once (drafts.js) */ o.name = m.name + '-turn'; return o; };
  return mat.soft = { main: one(mat.main), shadow: one(mat.shadow, true) };
}
class Soft {
  constructor(engine, tiles, geo, mat, { shadow, name, order }) {
    Object.assign(this, { engine, tiles, turning: new Map(), live: null, ready: false }); this.opened = new Promise(ok => { this.ok = ok; });
    // The shader addresses 1024 entries per row. A smaller set never uses a second row.
    const m = softened(mat), n = Math.min(tiles.n, 4096), W = Math.max(1, Math.min(n, 1024)), H = Math.max(1, Math.ceil(n / 1024));
    const table = this.table = dataTexture(new Float32Array(W * H), W, H, THREE.RedFormat, THREE.FloatType, 'R32F'), w = wide(geo.index); this.meshes = [];
    for (const [scene, q] of [[engine.opaque, m.main], [engine.casters, m.shadow]]) { if (scene === engine.casters && !shadow) continue; const o = new Grouped(geo, q, n); o.name = name; o.renderOrder = order; o.visible = false; pieces(o, this, w, () => { q.uniforms.tTurn.value = table; q.uniformsNeedUpdate = true; }); this.meshes.push(o); o.scene = scene; }
    turns(engine).add(this);
  }
  cull(o, w) {
    // The same pieces pass several cameras in a frame. Keep their order
    // until one enters or leaves, and test visibility anew for each view.
    const list = this.live ??= Array.from(this.turning.values());
    const { start, count, ball } = this.tiles, S = o._multiDrawStarts, C = o._multiDrawCounts, F = this.table.image.data;
    let k = 0, changed = false;
    for (let j = 0; j < list.length && k < S.length; j++) {
      const t = list[j], i = t.i, q = i * 4;
      if (!count[i] || outside(ball[q], ball[q + 1], ball[q + 2], ball[q + 3])) continue;
      S[k] = start[i] * w; C[k] = count[i];
      const v = Math.fround(t.sign > 0 ? t.v : t.v - 1);
      if (!Object.is(F[k], v)) { F[k] = v; changed = true; }
      k++;
    }
    o._multiDrawCount = k;
    if (changed) this.table.needsUpdate = true;
  }
  open() { for (const o of this.meshes) o.scene.add(o); this.ready = true; this.ok(); }
  turn(i, on, done) { const T = this.tiles, t = this.turning.get(i); if (!this.ready) { T.show[i] = on ? 1 : 0; done?.(); return; } if (t) { t.on = on; t.done = done; return; } if (!!T.show[i] === on) { done?.(); return; } T.show[i] = 0; this.live = null; this.turning.set(i, { i, sign: on ? -1 : 1, v: on ? 0 : 1, on, done }); this.shown(); }
  shown() { for (const m of this.meshes) m.visible = this.turning.size > 0; }
  advance(dt) { if (!this.turning.size) return; for (const t of this.turning.values()) { t.v += (t.on ? 1 : -1) * dt / TURN; if (t.v > 0 && t.v < 1) continue; this.live = null; this.turning.delete(t.i); this.tiles.show[t.i] = t.on ? 1 : 0; t.done?.(); } this.shown(); }
}
// Moves all dissolves on once a frame. After a jump of the camera nothing dissolves: the new view is simply there.
// The shaders for it are built after the first picture, when open() is called, so that no visitor waits for them; until then pieces switch at once.
class Turns {
  constructor(engine) { this.engine = engine; this.list = []; this.wait = []; (engine.sets ??= []).push(this); }
  add(s) { this.list.push(s); if (this.wait) this.wait.push(s); else this.build([s]); }
  open() { const w = this.wait; this.wait = null; return w ? this.build(w) : Promise.resolve(); }
  dissolving() { return this.list.some(s => s.turning.size > 0); }
  // The programs of one Tiles ahead of the others.
  hurry(s) { const k = this.wait?.indexOf(s) ?? -1; if (k >= 0) this.build(this.wait.splice(k, 1)); return s.opened; }
  // A tile without a shadow mesh never needs the shadow program. Another
  // tile using the same material can still request both.
  build(list) { return Promise.all(list.map(s => compiled(this.engine.r, ...s.meshes.map(o => o.material)).then(() => s.open()))); }
  flush() { const dt = this.engine.first ? 1e9 : this.engine.dt || 0; for (const s of this.list) s.advance(dt); }
  main() {} shadow() {}
}
const dissolves = new WeakMap(); export const turns = engine => { let t = dissolves.get(engine); if (!t) dissolves.set(engine, t = new Turns(engine)); engine.finish = () => { for (const s of t.list) s.advance(1e9); }; return t; };
// Pieces handed in one by one while the scene is put together. Each material's pieces become one Tiles before the next frame.
class Heap {
  constructor(engine) { this.engine = engine; this.bins = new Map(); (engine.sets ??= []).push(this); }
  add(mat, geo, opt) { let b = this.bins.get(mat); if (!b) this.bins.set(mat, b = { geos: [], opt }); b.geos.push(geo); }
  flush() { for (const [mat, b] of this.bins) { const ball = new Float32Array(b.geos.length * 4); b.geos.forEach((g, i) => ball.set(ballOf(g), i * 4)); const m = merge(b.geos), t = new Tiles(this.engine, mat, m, ball, b.opt); release(m.geo); void t; } this.bins.clear(); }
  main() { this.flush(); } shadow() { this.flush(); }
}
const heaps = new WeakMap(); export const gather = (engine, mat, geo, opt = {}) => { let h = heaps.get(engine); if (!h) heaps.set(engine, h = new Heap(engine)); h.add(mat, geo, opt); };

// ---- pieces that come and go. Buffers of fixed size on the graphics card, with no copy here, each with its own list of free room, so that sending one piece never touches the others.
const KIND = { Int8Array: 5120, Uint8Array: 5121, Int16Array: 5122, Uint16Array: 5123, Uint32Array: 5125, Float32Array: 5126 };
class Room { // first fit; gaps that touch are joined
  constructor(n) { this.free = [[0, n]]; }
  take(n) { for (let i = 0; i < this.free.length; i++) { const f = this.free[i]; if (f[1] < n) continue; const at = f[0]; f[0] += n; f[1] -= n; if (!f[1]) this.free.splice(i, 1); return at; } return -1; }
  give(at, n) { const F = this.free; let i = 0; while (i < F.length && F[i][0] < at) i++; F.splice(i, 0, [at, n]); if (i + 1 < F.length && F[i][0] + F[i][1] === F[i + 1][0]) { F[i][1] += F[i + 1][1]; F.splice(i + 1, 1); } if (i && F[i - 1][0] + F[i - 1][1] === F[i][0]) { F[i - 1][1] += F[i][1]; F.splice(i, 1); } }
}
// Data for a big buffer goes into a small one of its own and is copied from there on the card. Written straight into a buffer that is being drawn from, it would make the browser wait until the card has caught up: 30 to 70 ms on Windows.
function pass(gl, target, to, at, data) { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); gl.bindBuffer(gl.COPY_READ_BUFFER, b); gl.bindBuffer(gl.COPY_WRITE_BUFFER, to); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, at, data.byteLength); gl.bindBuffer(gl.COPY_READ_BUFFER, null); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); gl.bindBuffer(target, null); gl.deleteBuffer(b); }
// Put aside the list of buffers three.js has in force, or an index buffer would end up in it.
function raw(engine, f) {
  const gl = engine.r.getContext(), was = gl.getParameter(gl.VERTEX_ARRAY_BINDING); gl.bindVertexArray(null);
  try { f(gl); } finally { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindVertexArray(was); }
}
function reserve(gl, target, T, n, count, norm, gpuType) {
  // Even a page whose pieces come and go is static. On Windows a dynamic buffer is copied again for every draw.
  const b = gl.createBuffer(), B = T.BYTES_PER_ELEMENT;
  gl.bindBuffer(target, b); gl.bufferData(target, count * n * B, gl.STATIC_DRAW);
  const a = new THREE.GLBufferAttribute(b, KIND[T.name], n, B, count, norm); if (gpuType) a.gpuType = gpuType; return a;
}
// The shelves of parked cars and street furniture include many close views that the first
// picture never draws. Give each part the same range as merge, then fill that range once,
// just before the first draw that needs it. This includes shadows and both levels of a fade.
function staged(engine, list, geo, names, start, count, nv, ni) {
  const pending = list.slice(), base = new Uint32Array(pending.length + 1), todo = [];
  let stride = 0, largest = 0, left = pending.length, next = 0;
  raw(engine, gl => {
    for (const k of names) {
      const a = pending[0].attributes[k], T = a.array.constructor; stride += T.BYTES_PER_ELEMENT * a.itemSize;
      geo.setAttribute(k, reserve(gl, gl.ARRAY_BUFFER, T, a.itemSize, nv, a.normalized, a.gpuType));
    }
    geo.setIndex(reserve(gl, gl.ELEMENT_ARRAY_BUFFER, Uint32Array, 1, ni));
  });
  pending.forEach((g, i) => { base[i + 1] = base[i] + g.attributes[names[0]].count; largest = Math.max(largest, count[i]); });
  let index = new Uint32Array(largest);
  function supply(per, main) {
    if (!left) return;
    let bytes = 0;
    const add = i => { todo.push(i); bytes += count[i] * 4 + (base[i + 1] - base[i]) * stride; };
    for (let i = 0; i < per.length; i++) if (per[i] && pending[i]) add(i);
    // After the two opening frames, send a little of the rest each frame to free the source arrays.
    if (main && engine.frameNo > 2) while (next < pending.length && bytes < 700000) { const i = next++; if (!per[i] && pending[i]) add(i); }
    if (!todo.length) return;
    raw(engine, gl => {
      for (const k of names) {
        const a = geo.attributes[k], width = a.itemSize * a.elementSize;
        gl.bindBuffer(gl.ARRAY_BUFFER, a.buffer);
        for (const i of todo) { const src = pending[i].attributes[k].array; if (src.length) gl.bufferSubData(gl.ARRAY_BUFFER, base[i] * width, src); }
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, geo.index.buffer);
      for (const i of todo) {
        const src = pending[i].index.array, v = base[i];
        for (let j = 0; j < src.length; j++) index[j] = src[j] + v;
        if (src.length) gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, start[i] * 4, index, 0, src.length);
        pending[i] = null; left--;
      }
    });
    todo.length = 0; if (!left) index = null;
  }
  return { geo, start, count, supply };
}
// A close look can leave hundreds of megabytes of empty pages. Keep the
// pages and their place in the draw order, but release the buffers after
// a pause. put() and hold() restore the original capacity on first use.
const cooling = new WeakMap();
function storage(engine, p, keep) {
  const attributes = [p.g.index, ...Object.values(p.g.attributes)];
  if (keep) raw(engine, gl => {
    for (const a of attributes) {
      const target = a === p.g.index ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER;
      a.buffer = gl.createBuffer(); a.needsUpdate = true;
      gl.bindBuffer(target, a.buffer);
      gl.bufferData(target, a.count * a.itemSize * a.elementSize, gl.STATIC_DRAW);
    }
  });
  else {
    // Resizing a buffer to zero may keep all of its storage. Release the
    // renderer's bindings and any buffers it never had a reason to bind.
    const gl = engine.r.getContext();
    p.g.dispose();
    for (const a of attributes) { gl.deleteBuffer(a.buffer); a.buffer = null; }
  }
  p.cold = !keep;
}
function trim(engine, wait) {
  if (!wait.size) return;
  for (const [p, owner] of wait) {
    if (engine.frameNo < p.after) break;
    wait.delete(p);
    // Most pools need two spares for a quick return in addition to their
    // startup pages. A pool that prepares the next page ahead of each
    // arrival needs just one spare. An idle startup page counts for that.
    let spare = 0, last;
    for (const q of owner.list) {
      if (q.used || q.cold || wait.has(q)) continue;
      if (owner.prepares || !q.reserved) spare++;
      if (!q.reserved) last = q;
    }
    if (last && spare > (owner.prepares ? 1 : 2)) {
      storage(engine, last, false);
      return; // at most one release per frame across all the pools
    }
  }
}
function restPage(owner, p) {
  if (p.reserved && !owner.prepares) return;
  const engine = owner.engine;
  let wait = cooling.get(engine);
  if (!wait) {
    cooling.set(engine, wait = new Map());
    (engine.sets ??= []).push({ main() {}, shadow() {}, flush() { trim(engine, wait); } });
  }
  p.after = engine.frameNo + 240;
  wait.set(p, owner);
}
function wakePage(engine, p) {
  if (p.used) return;
  cooling.get(engine)?.delete(p);
  if (p.cold) storage(engine, p, true);
}
export class Pages {
  // layout: { name: [array type, items per vertex, normalized] }
  // indices sets a minimum for meshes with more than two indices per vertex.
  constructor(engine, mat, layout, { verts = 1 << 17, indices = 0, slots = 256, name = '', blend = true } = {}) { Object.assign(this, { engine, mat, layout, verts, indices, slots, name, blend, list: [] }); }
  // The makeup of a page changes. Each camera can stop at the last occupied slot.
  page(nv = 0, ni = 0, slots = 0) {
    const V = Math.max(this.verts, nv), I = Math.max(V * 2, this.indices, ni), S = Math.max(this.slots, slots), g = new THREE.BufferGeometry(); this.raw(gl => {
      for (const [k, [T, n, norm]] of Object.entries(this.layout)) g.setAttribute(k, reserve(gl, gl.ARRAY_BUFFER, T, n, V, norm)); g.setIndex(reserve(gl, gl.ELEMENT_ARRAY_BUFFER, Uint32Array, 1, I)); });
    // Keep the pages set aside before the first upload. Later, interiors
    // prepare extra pages just ahead of demand, sometimes without ever
    // using them. Give these the same grace period as an emptied page.
    const ahead = !nv && !ni && !slots;
    const p = { g, reserved: ahead && !this.started, v: new Room(V), i: new Room(I), spare: Array.from({ length: S }, (_, k) => S - 1 - k), used: 0 };
    p.tiles = new Tiles(this.engine, this.mat, { geo: g, start: new Uint32Array(S), count: new Uint32Array(S) }, new Float32Array(S * 4), { name: this.name, blend: this.blend }); p.tiles.show?.fill(0); p.tiles.limit = 0; p.tiles.visible = false; this.list.push(p);
    if (ahead && this.started) { this.prepares = true; restPage(this, p); }
    return p;
  }
  raw(f) { raw(this.engine, f); }
  // Room for a big piece whose data arrives bit by bit: hold() reserves it, fill() sends one stretch of one array, open() lets all its parts dissolve into view together.
  hold(nv, ni, ball, parts) {
    this.started = true;
    const m = parts.start.length; for (let k = 0; ; k++) { const p = this.list[k] ?? this.page(nv, ni, m); if (p.spare.length < m) continue; const v = p.v.take(nv); if (v < 0) continue; const i = p.i.take(ni); if (i < 0) { p.v.give(v, nv); continue; } wakePage(this.engine, p);
      const s = p.spare.splice(-m).reverse(), T = p.tiles; s.forEach((q, j) => { if (q >= T.limit) T.limit = q + 1; T.start[q] = i + parts.start[j]; T.count[q] = parts.count[j]; for (let c = 0; c < 4; c++) T.ball[q * 4 + c] = ball[j * 4 + c]; }); p.used++; T.visible = true; return { p, s, v, nv, i, ni, count: parts.count }; }
  }
  fill(h, name, from, data) { const { p } = h; if (name === 'index') { if (h.v) for (let j = 0; j < data.length; j++) data[j] += h.v; this.raw(gl => pass(gl, gl.ELEMENT_ARRAY_BUFFER, p.g.index.buffer, (h.i + from) * 4, data)); } else { const [T, size] = this.layout[name]; this.raw(gl => pass(gl, gl.ARRAY_BUFFER, p.g.attributes[name].buffer, (h.v * size + from) * T.BYTES_PER_ELEMENT, data)); } }
  open(h) { for (const q of h.s) h.p.tiles.turn(q, true); }
  // How far a piece has dissolved into view, 0 to 1.
  shown(h) { const T = h.p.tiles, t = T.soft?.turning.get(h.s[0]); return t ? t.v : T.show[h.s[0]] ? 1 : 0; }
  // arrays: { name: array, ..., index }, used up by the call. parts: { start, count } index ranges that are culled one by one and can be hidden; `ball` then has four numbers for each. The pieces dissolve into view. Returns a handle for drop() and show().
  put(arrays, nv, ball, parts = { start: [0], count: [arrays.index.length] }) {
    this.started = true;
    const ni = arrays.index.length, m = parts.start.length; for (let k = 0; ; k++) {
      const p = this.list[k] ?? this.page(nv, ni, m); if (p.spare.length < m) continue; const v = p.v.take(nv); if (v < 0) continue; const i = p.i.take(ni); if (i < 0) { p.v.give(v, nv); continue; } wakePage(this.engine, p);
      const s = p.spare.splice(-m).reverse(), T = p.tiles, X = arrays.index instanceof Uint32Array ? arrays.index : new Uint32Array(arrays.index); if (v) for (let j = 0; j < ni; j++) X[j] += v;
      this.raw(gl => { for (const [n, [T, size]] of Object.entries(this.layout)) { const a = arrays[n]; pass(gl, gl.ARRAY_BUFFER, p.g.attributes[n].buffer, v * size * T.BYTES_PER_ELEMENT, a instanceof T ? a : new T(a)); } pass(gl, gl.ELEMENT_ARRAY_BUFFER, p.g.index.buffer, i * 4, X); });
      s.forEach((q, j) => { if (q >= T.limit) T.limit = q + 1; T.start[q] = i + parts.start[j]; T.count[q] = parts.count[j]; for (let c = 0; c < 4; c++) T.ball[q * 4 + c] = ball[j * 4 + c]; if (this.blend) T.turn(q, true); }); p.used++; T.visible = true; return { p, s, v, nv, i, ni, count: parts.count };
    }
  }
  show(h, j, on) { const T = h.p.tiles; if (this.blend) T.turn(h.s[j], on); else { const q = h.s[j]; T.count[q] = on ? h.count[j] : 0; if (on && q >= T.limit) T.limit = q + 1; } }
  // Is any piece of it still dissolving? j: ask about one piece only.
  busy(h, j) { if (!this.blend) return false; const T = h.p.tiles; return j === undefined ? h.s.some(q => T.busy(q)) : T.busy(h.s[j]); }
  // Its room is free again once the last piece has dissolved.
  drop(h) {
    const { p, s } = h, T = p.tiles, free = () => { for (let j = s.length - 1; j >= 0; j--) { T.count[s[j]] = 0; p.spare.push(s[j]); } while (T.limit && !T.count[T.limit - 1]) T.limit--; p.v.give(h.v, h.nv); p.i.give(h.i, h.ni); if (!--p.used) { T.visible = false; restPage(this, p); } };
    if (!this.blend) { free(); return; } let left = s.length; for (const q of s) T.turn(q, false, () => { if (!--left) free(); });
  }
}

// ---- models with copies
export const COPY_BITS = 20, WIDE = 2048;
// Vertex shader side. `copyIn()` at the top of main() fills instanceMatrix, iTint (alpha: how far the level is dissolved) and, for things that move, iPrev.
export const DRAW_ID = /* glsl */`
${DRAW_ID_ONLY}uniform highp usampler2D tList;
uint drawn() { return texelFetch(tList, ivec2(DRAW & ${WIDE - 1}, DRAW >> ${Math.log2(WIDE)}), 0).r; } // first copy in the low bits, number of the part above them
uint listed() { uint k = (drawn() & 0xFFFFFu) + uint(gl_InstanceID); return texelFetch(tList, ivec2(int(k & ${WIDE - 1}u), 1 + int(k >> ${Math.log2(WIDE)})), 0).r; }
float fadeOf(uint e) { return float(int(e >> 20) - 2047) / 2047.0; }
`;
export const COPIES = DRAW_ID + /* glsl */`
uniform highp sampler2D tCopy; mat4 instanceMatrix; vec4 iTint;
mat4 copyAt(ivec2 q) { vec4 a = texelFetch(tCopy, q, 0), b = texelFetch(tCopy, q + ivec2(1, 0), 0), c = texelFetch(tCopy, q + ivec2(2, 0), 0); return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0); }
#ifdef MOVING
mat4 iPrev;
void copyIn() { uint e = listed(); int k = int(e & 0xFFFFFu); ivec2 q = ivec2((k & 511) * 8, k >> 9); instanceMatrix = copyAt(q); iPrev = copyAt(q + ivec2(4, 0)); iTint = vec4(texelFetch(tCopy, q + ivec2(3, 0), 0).rgb, fadeOf(e)); }
#else
void copyIn() { uint e = listed(); int k = int(e & 0xFFFFFu); ivec2 q = ivec2((k & 1023) * 4, k >> 10); instanceMatrix = copyAt(q); iTint = vec4(texelFetch(tCopy, q + ivec2(3, 0), 0).rgb, fadeOf(e)); }
#endif
`;
export const EXT = '#extension GL_ANGLE_multi_draw : enable\n'; // must come first in the shader
export const dataTexture = (a, w, h, format, type, internal) => { const t = new THREE.DataTexture(a, w, h, format, type); if (internal) t.internalFormat = internal; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };

// One grouped call: for each camera, begin(), any number of put(), then end(). The mesh reads its list from a texture of its own.
export class Group extends Grouped {
  // parts: { start, count } index ranges. uniforms: per mesh, set just before drawing (the material is shared between groups).
  constructor(engine, scene, geo, mat, { start, count, supply }, { uniforms = {}, name = '', table = null, room = start.length } = {}) {
    super(geo, mat, room); teach(engine.r); Object.assign(this, { name, parts: start.length, first: start, len: count, table, own: { tList: { value: null }, ...uniforms }, bytes: wide(geo.index), gl: engine.r.getContext(), loop: !engine.r.extensions.has('WEBGL_multi_draw') });
    this._multiDrawStarts.copies = this.num = new Int32Array(room); this.per = new Int32Array(start.length); this.at = new Int32Array(start.length); this.k = 0; this.visible = false; this.hold(128); scene.add(this);
    this.onBeforeRender = () => {
      if (supply && geo.drawRange.count) supply(this.per, scene === engine.opaque); // skip the empty upload pass
      const u = this.material.uniforms; for (const k in this.own) u[k].value = this.own[k].value; this.material.uniformsNeedUpdate = true; if (this.loop) { let i = 0; this.gl.drawElements = (m, c, t, o) => this.gl.drawElementsInstanced(m, c, t, o, this.num[i++]); }
    };
    if (this.loop) this.onAfterRender = () => { delete this.gl.drawElements; };
  }
  hold(n) { // room for n list entries
    // A changed list uploads the whole texture. Most groups fit in two
    // short rows, draws then copies. The shader wraps at WIDE, so reach
    // that width before either draws or copies can spill into another row.
    const { P, V } = this;
    if (P && n <= P.length) return;
    const room = 2 ** Math.ceil(Math.log2(n));
    const w = this.width = Math.min(room, WIDE), h = 1 + room / w;
    this.P = new Uint16Array(room); this.V = new Uint32Array(room);
    if (P) { this.P.set(P); this.V.set(V); }
    this.list = new Uint32Array(w * h);
    this.spanRoom = w < WIDE ? w : this.list.length;
    this.own.tList.value?.dispose();
    this.own.tList.value = dataTexture(this.list, w, h, THREE.RedIntegerFormat, THREE.UnsignedIntType, 'R32UI');
  }
  begin() { this.k = 0; this.per.fill(0); }
  put(part, copy, fade) { if (this.k >= this.P.length) this.hold(this.P.length * 2); this.P[this.k] = part; this.V[this.k++] = copy | (Math.round(fade * 2047) + 2047) << COPY_BITS; this.per[part]++; }
  run(part, a, b) { const n = b - a; if (this.k + n > this.P.length) this.hold(this.k + n); const { P, V } = this, solid = 4094 << COPY_BITS; let k = this.k; for (let i = a; i < b; i++) { P[k] = part; V[k++] = i | solid; } this.k = k; this.per[part] += n; }
  // Copies that lie side by side in the data need no list: span() names the first and how many. The shader then uses drawn() + gl_InstanceID.
  span(part, a, n) {
    const d = this._multiDrawCount;
    if (d && this.next === a && this.last === part) this.num[d - 1] += n;
    else {
      if (d >= this.num.length) this.more();
      if (d >= this.spanRoom) { const old = this.list; this.hold(d + 1); this.list.set(old); }
      this._multiDrawStarts[d] = this.first[part] * this.bytes; this._multiDrawCounts[d] = this.len[part]; this.num[d] = n;
      const v = a | part << COPY_BITS;
      this.changed |= this.list[d] ^ v; this.list[d] = v; this._multiDrawCount = d + 1;
    }
    this.next = a + n; this.last = part;
  }
  more() { const n = this.num.length * 2, big = a => { const b = new Int32Array(n); b.set(a); return b; }; this._multiDrawStarts = big(this._multiDrawStarts); this._multiDrawCounts = big(this._multiDrawCounts); this._multiDrawStarts.copies = this.num = big(this.num); } // a view over the whole city names thousands
  spans(on) {
    if (on) { this._multiDrawCount = 0; this.next = -1; this.changed = 0; }
    else { this.visible = this._multiDrawCount > 0; if (this.visible && this.changed) this.own.tList.value.needsUpdate = true; }
  }
  // Compare the words the shader will read. Two different lists can have the
  // same running sum. Once a bit differs it must stay marked until the upload.
  end() {
    if (!this.k) { this._multiDrawCount = 0; this.visible = false; return; }
    const { P, V, k, per, at, list, table } = this, S = this._multiDrawStarts, C = this._multiDrawCounts;
    let d = 0, o = 0, changed = 0;
    for (let p = 0; p < this.parts; p++) {
      const n = per[p]; if (!n) continue;
      at[p] = o; S[d] = this.first[p] * this.bytes; C[d] = this.len[p]; this.num[d] = n;
      const v = o | (table ? table[p] : p) << COPY_BITS;
      changed |= list[d] ^ v; list[d++] = v; o += n;
    }
    for (let i = 0; i < k; i++) {
      const v = V[i], j = this.width + at[P[i]]++;
      changed |= list[j] ^ v; list[j] = v;
    }
    this._multiDrawCount = d; this.visible = d > 0;
    if (d && changed) this.own.tList.value.needsUpdate = true;
  }
}
// Matrices and tints of copies in a texture. Things that move store last frame's matrix as well.
export class CopyData {
  constructor(n, moving = false) {
    this.moving = moving;
    // copyIn wraps at 4096 texels. A shorter table stays on its first
    // row, so moving a few objects only sends the matrices they need.
    const s = this.stride = moving ? 32 : 16, texels = Math.max(1, n) * s / 4;
    const w = Math.min(4096, texels), h = Math.ceil(texels / w);
    this.a = new Float32Array(w * h * 4);
    this.uniform = { value: dataTexture(this.a, w, h, THREE.RGBAFormat, THREE.FloatType) };
  }
  matrix(o, M, i) { const a = this.a; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) a[o + r * 4 + c] = M[i + c * 4 + r]; }
  set(k, M, i) { this.matrix(k * this.stride, M, i); } was(k, M, i) { this.matrix(k * this.stride + 16, M, i); }
  tint(k, T, i) { const o = k * this.stride + 12; this.a[o] = T[i]; this.a[o + 1] = T[i + 1]; this.a[o + 2] = T[i + 2]; this.a[o + 3] = 1; }
  send() { this.uniform.value.needsUpdate = true; }
}
